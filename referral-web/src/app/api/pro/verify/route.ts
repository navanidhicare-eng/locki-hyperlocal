import { NextRequest, NextResponse } from 'next/server';
import { jsonError } from '@/lib/apiResponse';
import { verifyMemberLokiProEntitlement } from '@/services/referralService';

/**
 * Verifies a Permanent Unique ID (`memberId`) + verified owner contact (`phone` or `email`)
 * and returns the dynamic Loki Pro entitlement window calculated from `activatedAt`.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await verifyMemberLokiProEntitlement({
      permanentId: body.permanentId || body.memberId || '',
      phone: body.phone,
      email: body.email,
    });

    return NextResponse.json({
      success: true,
      entitlement: {
        profileId: result.profileId,
        permanentId: result.permanentId,
        memberId: result.permanentId,
        referralCode: result.referralCode,
        fullName: result.fullName,
        isProActive: result.isProActive,
        status: result.status,
        activatedAt: result.activatedAt,
        proExpiresAt: result.proExpiresAt,
        remainingDays: result.remainingDays,
        durationDays: result.durationDays,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
