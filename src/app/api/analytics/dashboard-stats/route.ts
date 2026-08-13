import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { auth } from '@/lib/auth';
import { ADMIN_ROLES } from '@/lib/constants';
import {
  Customer,
  Employee,
  Expense,
  Farmer,
  MilkCollection,
  Order,
  Product,
} from '@/lib/models';

const MONTHS_ON_CHART = 6;

const LIVE_ORDERS = { isDeleted: { $ne: true }, status: { $ne: 'Cancelled' } };

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfChartWindow() {
  const d = startOfMonth();
  d.setMonth(d.getMonth() - (MONTHS_ON_CHART - 1));
  return d;
}

function sum(rows: { total?: number }[]) {
  return rows[0]?.total ?? 0;
}

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session || !ADMIN_ROLES.includes((session.user as { role?: string }).role as never)) {
      return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 403 });
    }

    await connectDB();

    const today = startOfToday();
    const monthStart = startOfMonth();
    const chartStart = startOfChartWindow();

    const [
      totalCustomers,
      totalProducts,
      totalOrders,
      totalFarmers,
      totalEmployees,
      pendingOrders,
      lowStockProducts,
      milkTotals,
      todayRevenueRows,
      todayExpenseRows,
      todayMilkRows,
      monthRevenueRows,
      monthExpenseRows,
      monthMilkRows,
      revenueByMonth,
      salesByCategory,
      recentOrders,
      recentCustomers,
      recentMilk,
    ] = await Promise.all([
      Customer.countDocuments({ status: { $ne: 'inactive' } }),
      Product.countDocuments({ isDeleted: { $ne: true } }),
      Order.countDocuments({ isDeleted: { $ne: true } }),
      Farmer.countDocuments({ isDeleted: { $ne: true }, status: 'active' }),
      Employee.countDocuments({ status: { $ne: 'inactive' } }),
      Order.countDocuments({ isDeleted: { $ne: true }, status: 'Pending' }),
      // A product is low on stock when it has fallen to its own alert threshold.
      Product.countDocuments({
        isDeleted: { $ne: true },
        $expr: { $lte: ['$stockQty', { $ifNull: ['$lowStockAlert', 5] }] },
      }),
      MilkCollection.aggregate([{ $group: { _id: null, total: { $sum: '$quantity' } } }]),

      Order.aggregate([
        { $match: { ...LIVE_ORDERS, createdAt: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Expense.aggregate([
        { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      MilkCollection.aggregate([
        { $match: { collectionDate: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$quantity' } } },
      ]),

      Order.aggregate([
        { $match: { ...LIVE_ORDERS, createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Expense.aggregate([
        { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      MilkCollection.aggregate([
        { $match: { collectionDate: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),

      Order.aggregate([
        { $match: { ...LIVE_ORDERS, createdAt: { $gte: chartStart } } },
        {
          $group: {
            _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
            revenue: { $sum: '$total' },
          },
        },
      ]),

      // Orders carry an embedded snapshot of each line, so the category has to be
      // resolved back through the product it was bought from.
      Order.aggregate([
        { $match: LIVE_ORDERS },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.product',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'categories',
            localField: 'product.category',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$category.name', 'Uncategorised'] },
            value: { $sum: { $ifNull: ['$items.amount', 0] } },
          },
        },
        { $project: { _id: 0, name: '$_id', value: 1 } },
        { $sort: { value: -1 } },
      ]),

      Order.find({ isDeleted: { $ne: true } })
        .select('orderNumber status total createdAt customer user')
        .populate('customer', 'name')
        .populate('user', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Customer.find({ status: { $ne: 'inactive' } })
        .select('name phone createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      MilkCollection.find({})
        .select('collectionNumber quantity farmer collectionDate')
        .populate('farmer', 'name')
        .sort({ collectionDate: -1, createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    // Fill the chart window month by month so a month with no sales still plots a
    // zero instead of collapsing the axis.
    const byMonth = new Map(
      revenueByMonth.map((r: { _id: { y: number; m: number }; revenue: number }) => [
        `${r._id.y}-${r._id.m}`,
        r.revenue,
      ])
    );
    const revenueTrends = Array.from({ length: MONTHS_ON_CHART }, (_, i) => {
      const d = new Date(chartStart);
      d.setMonth(d.getMonth() + i);
      return {
        label: d.toLocaleString('en-IN', { month: 'short' }),
        revenue: byMonth.get(`${d.getFullYear()}-${d.getMonth() + 1}`) ?? 0,
      };
    });

    const revenue = sum(monthRevenueRows);
    const expenses = sum(monthExpenseRows);
    const milkProcurement = sum(monthMilkRows);

    return NextResponse.json({
      status: true,
      message: 'Dashboard stats fetched',
      data: {
        counts: {
          totalCustomers,
          totalProducts,
          totalOrders,
          totalFarmers,
          totalEmployees,
          totalMilkCollected: sum(milkTotals),
          pendingOrders,
          lowStockProducts,
          todayRevenue: sum(todayRevenueRows),
          todayExpenses: sum(todayExpenseRows),
          todayMilkQty: sum(todayMilkRows),
        },
        profitMonth: {
          revenue,
          expenses,
          milkProcurement,
          // Milk bought from farmers is a cost of goods, not an expense row.
          profit: revenue - expenses - milkProcurement,
        },
        revenueTrends,
        salesByCategory,
        recentOrders,
        recentCustomers,
        recentMilk,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
