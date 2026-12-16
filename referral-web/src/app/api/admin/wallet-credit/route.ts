import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';

export async function POST(req: NextRequest) {
  try {
    await requireAdminSession(req);
    return NextResponse.json(
      {
        success: false,
        message:
          'Manual arbitrary wallet credits are disabled to protect accounting integrity. Use Activation Codes or P2P transfers.',
      },
      { status: 403 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
