import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';
import { generateBootstrapCodes } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminSession(req);
    const body = await req.json().catch(() => ({}));
    const count = Number(body.count || 1);
    const paymentNote = typeof body.paymentNote === 'string' ? body.paymentNote : '';
    const codes = await generateBootstrapCodes(admin.id, count, paymentNote);
    return NextResponse.json(
      {
        success: true,
        message: `Generated ${codes.length} bootstrap activation code(s)`,
        codes: codes.map((c) => ({
          id: c._id.toString(),
          code: c.code,
          status: c.status,
          amount: c.amount,
        })),
      },
      { status: 201 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
