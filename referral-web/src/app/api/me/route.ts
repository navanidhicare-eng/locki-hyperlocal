import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { getUserDashboardData } from '@/services/referralService';

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const data = await getUserDashboardData(session.id);
    return NextResponse.json({
      success: true,
      profile: data.user,
      sponsor: data.sponsor,
      levelProgress: data.levelProgress,
      bonusPlans: data.bonusPlans,
      listings: data.listings,
    });
  } catch (err) {
    return jsonError(err);
  }
}
