import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';
import { reviewWithdrawalRequest } from '@/services/referralService';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession(req);
    const { id } = await context.params;
    const body = await req.json();
    const decision = body.decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';

    const withdrawal = await reviewWithdrawalRequest({
      adminProfileId: admin.id,
      withdrawalId: id,
      decision,
      note: body.note,
    });

    return NextResponse.json({
      success: true,
      message: `Withdrawal ${id} marked ${decision}`,
      withdrawal: {
        id: withdrawal._id.toString(),
        status: withdrawal.status,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
