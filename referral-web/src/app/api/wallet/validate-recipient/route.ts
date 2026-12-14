import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { validateTransferLineage } from '@/services/referralService';

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const identifier = req.nextUrl.searchParams.get('identifier') || '';
    const check = await validateTransferLineage(session.id, identifier);
    return NextResponse.json({ success: true, ...check });
  } catch (err) {
    return jsonError(err);
  }
}
