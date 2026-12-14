import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { transferWalletFunds } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const result = await transferWalletFunds({
      senderProfileId: session.id,
      recipientIdentifier: body.recipientCode || body.recipientIdentifier || '',
      amount: Number(body.amount),
      note: body.note,
    });
    return NextResponse.json({
      success: true,
      message: `Transferred ₹${result.amount} to ${result.relation} successfully`,
      ...result,
    });
  } catch (err) {
    return jsonError(err);
  }
}
