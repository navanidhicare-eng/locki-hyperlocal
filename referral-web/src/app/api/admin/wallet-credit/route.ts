import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';
import { adminCreditWallet } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession(req);
    const body = await req.json();
    const updatedProfile = await adminCreditWallet({
      adminProfileId: admin.id,
      targetProfileId: body.targetUserId || body.targetProfileId || '',
      amount: Number(body.amount),
      note: body.note,
    });
    return NextResponse.json({
      success: true,
      message: `Credited ₹${body.amount} to ${updatedProfile.fullName}`,
      walletBalance: updatedProfile.walletBalance,
    });
  } catch (err) {
    return jsonError(err);
  }
}
