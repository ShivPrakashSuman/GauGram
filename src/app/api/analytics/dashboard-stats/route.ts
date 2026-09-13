import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { auth } from '@/lib/auth';
import { ADMIN_ROLES, MANAGER_ROLES } from '@/lib/constants';
import { allCustomerBalances } from '@/lib/customer-ledger';
import {
  Customer,
  Employee,
  Expense,
  Farmer,
  FarmerPayment,
  MilkCollection,
  Order,
  Product,
} from '@/lib/models';

const MONTHS_ON_CHART = 6;

const LIVE_ORDERS = { isDeleted: { $ne: true }, status: { $ne: 'Cancelled' } };
const round2 = (n: number) => Math.round(n * 100) / 100;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfMonth(offset = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfMonth(offset = 0) {
  const d = startOfMonth(offset + 1);
  return new Date(d.getTime() - 1);
}

function startOfChartWindow() {
  return startOfMonth(-(MONTHS_ON_CHART - 1));
}

const sum = (rows: { total?: number }[]) => round2(rows[0]?.total ?? 0);

/** Revenue, spending and profit for one window. */
async function periodMoney(start: Date, end: Date) {
  const [orders, expenses, milk] = await Promise.all([
    Order.aggregate([
      { $match: { ...LIVE_ORDERS, createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      { $match: { isDeleted: { $ne: true }, expenseDate: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    MilkCollection.aggregate([
      { $match: { collectionDate: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, litres: { $sum: '$quantity' } } },
    ]),
  ]);

  const revenue = sum(orders);
  const expenseTotal = sum(expenses);
  // Milk bought from farmers is a cost of goods, not an expense row.
  const milkProcurement = sum(milk);
  const profit = round2(revenue - expenseTotal - milkProcurement);

  return {
    revenue,
    orders: orders[0]?.orders ?? 0,
    expenses: expenseTotal,
    milkProcurement,
    milkLitres: round2(milk[0]?.litres ?? 0),
    profit,
    margin: revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0,
  };
}

/**
 * What is owed in each direction.
 *
 * Both sides are derived from the entries behind them rather than a running
 * field, so a corrected bill or a deleted payment cannot leave the headline
 * disagreeing with the ledger it links to.
 */
async function outstanding() {
  const [customerBalances, milkByFarmer, paidByFarmer] = await Promise.all([
    allCustomerBalances(),
    MilkCollection.aggregate([
      { $group: { _id: '$farmer', earned: { $sum: '$totalAmount' } } },
    ]),
    FarmerPayment.aggregate([{ $group: { _id: '$farmer', paid: { $sum: '$amount' } } }]),
  ]);

  const owedToUs = customerBalances.filter((b) => b.outstanding > 0);
  const paidMap = new Map(paidByFarmer.map((r: any) => [String(r._id), r.paid as number]));
  const farmerDues = milkByFarmer
    .map((r: any) => round2((r.earned ?? 0) - (paidMap.get(String(r._id)) ?? 0)))
    .filter((due) => due > 0);

  return {
    receivables: {
      total: round2(owedToUs.reduce((s, b) => s + b.outstanding, 0)),
      customers: owedToUs.length,
    },
    payables: {
      total: round2(farmerDues.reduce((s, due) => s + due, 0)),
      farmers: farmerDues.length,
    },
  };
}

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    const role = (session?.user as { role?: string } | undefined)?.role;
    if (!session || !ADMIN_ROLES.includes(role as never)) {
      return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 403 });
    }

    await connectDB();

    // An employee runs the till, so today's takings are theirs to see; the books
    // — expenses, profit, what the shop owes and is owed — are not. Hiding the
    // cards would not have been enough: this endpoint was handing an employee
    // the whole month's profit while /analytics/profit-loss refused them.
    const canSeeMoney = MANAGER_ROLES.includes(role as never);

    const today = startOfToday();
    const now = new Date();
    const chartStart = startOfChartWindow();

    const [
      totalCustomers,
      totalProducts,
      totalOrders,
      totalFarmers,
      totalEmployees,
      pendingOrders,
      unpaidOrders,
      lowStockItems,
      outOfStockProducts,
      milkTotals,
      todayMoney,
      revenueByMonth,
      salesByCategory,
      recentOrders,
      recentCustomers,
      recentMilk,
    ] = await Promise.all([
      Customer.countDocuments({ status: { $ne: 'inactive' } }),
      Product.countDocuments({ isDeleted: { $ne: true } }),
      Order.countDocuments(LIVE_ORDERS),
      Farmer.countDocuments({ isDeleted: { $ne: true }, status: 'active' }),
      Employee.countDocuments({ status: { $ne: 'inactive' } }),
      Order.countDocuments({ ...LIVE_ORDERS, status: 'Pending' }),
      Order.countDocuments({ ...LIVE_ORDERS, paymentStatus: 'pending' }),
      // Named, so the alert can say *what* is running out instead of just "3".
      Product.find({
        isDeleted: { $ne: true },
        status: { $ne: 'inactive' },
        $expr: { $lte: ['$stockQty', { $ifNull: ['$lowStockAlert', 5] }] },
      })
        .select('name stockQty unit lowStockAlert')
        .sort({ stockQty: 1 })
        .limit(6)
        .lean(),
      Product.countDocuments({
        isDeleted: { $ne: true },
        status: { $ne: 'inactive' },
        stockQty: { $lte: 0 },
      }),
      MilkCollection.aggregate([{ $group: { _id: null, total: { $sum: '$quantity' } } }]),
      periodMoney(today, now),
      Order.aggregate([
        { $match: { ...LIVE_ORDERS, createdAt: { $gte: chartStart } } },
        {
          $group: {
            _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
            revenue: { $sum: '$total' },
            // Shown as context in the chart's tooltip, never as a second plotted
            // series: bills (tens) and rupees (thousands) on one plot would need
            // a second y-scale, and the alignment between two scales is
            // arbitrary — it invents a correlation the data does not contain.
            orders: { $sum: 1 },
          },
        },
      ]),

      // Orders carry an embedded snapshot of each line, so the category has to be
      // resolved back through the product it was bought from. Scoped to the same
      // months as the chart beside it — it used to be every sale ever made.
      Order.aggregate([
        { $match: { ...LIVE_ORDERS, createdAt: { $gte: chartStart } } },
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
            // A quick daily-takings entry has no product behind it, so it fell
            // into "Uncategorised" — which reads like a data problem rather than
            // what it is. Such a line names itself instead.
            _id: {
              $ifNull: [
                '$category.name',
                { $ifNull: ['$product.categoryName', { $ifNull: ['$items.name', 'Uncategorised'] }] },
              ],
            },
            value: { $sum: { $ifNull: ['$items.amount', 0] } },
          },
        },
        { $project: { _id: 0, name: '$_id', value: 1 } },
        { $sort: { value: -1 } },
      ]),

      Order.find(LIVE_ORDERS)
        .select('orderNumber status paymentStatus total createdAt customer user channel')
        .populate('customer', 'name')
        .populate('user', 'name')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Customer.find({ status: { $ne: 'inactive' } })
        .select('name phone createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      MilkCollection.find({})
        .select('collectionNumber quantity totalAmount farmer collectionDate')
        .populate('farmer', 'name')
        .sort({ collectionDate: -1, createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    // Fill the chart window month by month so a month with no sales still plots a
    // zero instead of collapsing the axis.
    const byMonth = new Map(
      revenueByMonth.map(
        (r: { _id: { y: number; m: number }; revenue: number; orders: number }) => [
          `${r._id.y}-${r._id.m}`,
          { revenue: r.revenue, orders: r.orders },
        ]
      )
    );
    const revenueTrends = Array.from({ length: MONTHS_ON_CHART }, (_, i) => {
      const d = new Date(chartStart);
      d.setMonth(d.getMonth() + i);
      const cell = byMonth.get(`${d.getFullYear()}-${d.getMonth() + 1}`);
      return {
        label: d.toLocaleString('en-IN', { month: 'short' }),
        // The tooltip names the year, so the axis can stay at "Jan".
        monthLabel: d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
        revenue: round2(cell?.revenue ?? 0),
        orders: cell?.orders ?? 0,
      };
    });

    const counts = {
      totalCustomers,
      totalProducts,
      totalOrders,
      totalFarmers,
      totalEmployees,
      totalMilkCollected: sum(milkTotals),
      pendingOrders,
      unpaidOrders,
      lowStockProducts: lowStockItems.length,
      outOfStockProducts,
    };

    const base = {
      canSeeMoney,
      counts,
      today: { ...todayMoney, ...(canSeeMoney ? {} : { expenses: 0, profit: 0, margin: 0 }) },
      lowStockItems,
      revenueTrends,
      salesByCategory,
      recentOrders,
      recentCustomers,
      recentMilk,
      generatedAt: new Date().toISOString(),
      monthLabel: now.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
    };

    if (!canSeeMoney) {
      return NextResponse.json({ status: true, message: 'Dashboard stats fetched', data: base });
    }

    const [month, previousMonth, dues] = await Promise.all([
      periodMoney(startOfMonth(), now),
      periodMoney(startOfMonth(-1), endOfMonth(-1)),
      outstanding(),
    ]);

    return NextResponse.json({
      status: true,
      message: 'Dashboard stats fetched',
      data: {
        ...base,
        month,
        previousMonth,
        ...dues,
        // Kept so anything still reading the old shape does not break.
        profitMonth: {
          revenue: month.revenue,
          expenses: month.expenses,
          milkProcurement: month.milkProcurement,
          profit: month.profit,
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json({ status: false, message: error.message }, { status: 500 });
  }
}
