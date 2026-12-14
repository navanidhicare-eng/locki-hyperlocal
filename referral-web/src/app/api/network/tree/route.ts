import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { getScopedNetworkTree } from '@/services/referralService';

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const focusId = req.nextUrl.searchParams.get('focusId') || undefined;
    const tree = await getScopedNetworkTree(session.id, focusId);
    return NextResponse.json({
      success: true,
      ...tree,
    });
  } catch (err) {
    return jsonError(err);
  }
}
