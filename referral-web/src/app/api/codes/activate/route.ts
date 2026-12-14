import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { activateProfileWithCode } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const result = await activateProfileWithCode(session.id, body.code || '');
    return NextResponse.json({
      success: true,
      message:
        'Account activated! Start sharing your referral code to grow your team and unlock monthly bonuses.',
      ...result,
    });
  } catch (err) {
    return jsonError(err);
  }
}
