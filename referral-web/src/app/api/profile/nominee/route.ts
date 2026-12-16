import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { updateMemberNominee } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const nominee = await updateMemberNominee(session.id, {
      name: body.name || '',
      relation: body.relation || '',
      phone: body.phone || '',
    });
    return NextResponse.json({
      success: true,
      message: 'Nominee details saved successfully.',
      nominee,
    });
  } catch (err) {
    return jsonError(err);
  }
}

export const PUT = POST;
