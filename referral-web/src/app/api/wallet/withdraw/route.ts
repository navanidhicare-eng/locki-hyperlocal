import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { createWithdrawalRequest } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const withdrawal = await createWithdrawalRequest({
      profileId: session.id,
      amount: Number(body.amount),
      payoutMethod: body.payoutMethod || 'UPI',
      payoutDetails: body.payoutDetails || '',
    });
    return NextResponse.json(
      {
        success: true,
        message: `Withdrawal request of ₹${withdrawal.amount} submitted for Super Admin review`,
        withdrawal: {
          id: withdrawal._id.toString(),
          amount: withdrawal.amount,
          payoutMethod: withdrawal.payoutMethod,
          payoutDetails: withdrawal.payoutDetails,
          status: withdrawal.status,
          createdAt: withdrawal.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
