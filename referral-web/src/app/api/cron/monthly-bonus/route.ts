import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest, isSuperAdminRole } from '@/lib/auth';
import { jsonError } from '@/lib/apiResponse';
import { processDueMilestoneInstallments } from '@/services/milestoneWorker';

export async function POST(req: NextRequest) {
  try {
    const configuredSecret = process.env.CRON_SECRET || 'loki_milestone_cron_secret_2026';
    const cronHeader = req.headers.get('x-cron-secret');
    const authHeader = req.headers.get('authorization');
    const bearerSecret = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const session = await getSessionFromRequest(req);

    const authorized =
      (cronHeader && cronHeader === configuredSecret) ||
      (bearerSecret && bearerSecret === configuredSecret) ||
      (session && isSuperAdminRole(session.role));

    if (!authorized) {
      return NextResponse.json({ success: false, message: 'Unauthorized cron trigger' }, { status: 401 });
    }

    let asOfDate = new Date();
    try {
      const body = await req.json();
      if (body?.asOfDate) {
        const parsed = new Date(body.asOfDate);
        if (!Number.isNaN(parsed.getTime())) {
          asOfDate = parsed;
        }
      }
    } catch {
      // Optional JSON body
    }

    const summary = await processDueMilestoneInstallments(asOfDate);
    return NextResponse.json({ success: true, ...summary });
  } catch (err) {
    return jsonError(err);
  }
}
