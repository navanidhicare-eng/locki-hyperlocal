import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { generateUserActivationCode } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const code = await generateUserActivationCode(session.id);
    return NextResponse.json(
      {
        success: true,
        message: `Generated Activation Code ${code.code} (₹1,000 deducted)`,
        activationCode: {
          id: code._id.toString(),
          code: code.code,
          amount: code.amount,
          status: code.status,
          createdAt: code.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
