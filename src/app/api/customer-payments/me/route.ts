import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/db';
import { Customer, CustomerPayment } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { customerLedger } from '@/lib/customer-ledger';
import { paymentConfig } from '@/lib/app-settings';
import { createRazorpayOrder } from '@/lib/razorpay';

async function ownCustomer(userId: string) {
  return Customer.findOne({ $or: [{ user: userId }, { userId }] }).select('_id name').lean();
}

/** The customer's own payment history. */
export async function GET(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const customer: any = await ownCustomer(user!.id);
    if (!customer) return fail('No customer profile is linked to this account', 404);

    const payments = await CustomerPayment.find({ customer: customer._id })
      .sort({ paidAt: -1 })
      .lean();

    return ok(payments, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}

/**
 * A customer paying their own bill.
 *
 * The row is created as `pending`: until a gateway confirms the money, counting
 * it against the balance would let anyone clear their khata by pressing a
 * button. `/api/customer-payments/verify` flips it to `success`.
 */
export async function POST(request: Request) {
  try {
    const { user, res } = await requireUser(request, []);
    if (res) return res;
    await connectDB();

    const customer: any = await ownCustomer(user!.id);
    if (!customer) return fail('No customer profile is linked to this account', 404);

    const body = await request.json();
    const { summary } = await customerLedger(customer._id);

    const amount = Number(body.amount ?? summary.outstanding);
    if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount greater than 0', 400);
    if (amount > summary.outstanding + 0.01) {
      return fail(`You only owe ₹${summary.outstanding}`, 400);
    }

    const pay = await paymentConfig();
    const configured = pay.ready;

    const payment = await CustomerPayment.create({
      customer: customer._id,
      amount,
      monthKey: body.monthKey || undefined,
      method: 'online',
      status: 'pending',
      selfPaid: true,
      notes: body.notes,
      createdBy: user!.id,
    });

    let gateway;
    if (configured) {
      try {
        const rzp = await createRazorpayOrder({
          amountInRupees: amount,
          receipt: `KHATA-${String(payment._id).slice(-10)}`,
          notes: { customer: String(customer._id), paymentId: String(payment._id) },
        });
        // Stored so verification can prove the signature belongs to this row.
        await CustomerPayment.updateOne({ _id: payment._id }, { razorpayOrderId: rzp.id });
        gateway = { key: pay.keyId, orderId: rzp.id, amount: rzp.amount, currency: rzp.currency };
      } catch (err: any) {
        console.error('Razorpay khata order failed:', err?.message);
      }
    }

    return NextResponse.json(
      {
        status: true,
        message: gateway
          ? 'Payment started'
          : 'Online payment is unavailable right now — please pay at the store',
        data: {
          paymentId: String(payment._id),
          amount,
          outstanding: summary.outstanding,
          gatewayReady: Boolean(gateway),
          ...gateway,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
