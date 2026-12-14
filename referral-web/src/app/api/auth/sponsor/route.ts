import { NextRequest, NextResponse } from 'next/server';
import { jsonError } from '@/lib/apiResponse';
import { ensureSuperAdminSeeded, lookupSponsorByCode } from '@/services/referralService';

export async function GET(req: NextRequest) {
  try {
    await ensureSuperAdminSeeded();
    const code = req.nextUrl.searchParams.get('code') || '';
    const sponsor = await lookupSponsorByCode(code);
    if (!sponsor) {
      return NextResponse.json(
        { success: false, message: 'Sponsor referral code not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, sponsor });
  } catch (err) {
    return jsonError(err);
  }
}
