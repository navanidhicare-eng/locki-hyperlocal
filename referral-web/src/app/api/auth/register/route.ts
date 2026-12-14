import { NextRequest, NextResponse } from 'next/server';
import { signSessionToken, TOKEN_COOKIE } from '@/lib/auth';
import { jsonError } from '@/lib/apiResponse';
import { registerUser } from '@/services/referralService';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const profile = await registerUser({
      name: body.name || body.fullName || '',
      phone: body.phone || '',
      email: body.email || '',
      password: body.password || '',
      sponsorCode: body.sponsorCode || body.ref,
    });

    const profileId = profile._id.toString();
    const token = signSessionToken({
      id: profileId,
      role: profile.role,
      phone: profile.phone,
      name: profile.fullName,
    });

    const res = NextResponse.json(
      {
        success: true,
        message: 'Account registered (INACTIVE until ₹1,000 Activation Code is redeemed)',
        user: {
          id: profileId,
          name: profile.fullName,
          phone: profile.phone,
          email: profile.email,
          role: profile.role,
          permanentId: profile.permanentId,
          memberId: profile.permanentId,
          referralCode: profile.referralCode,
          accountStatus: profile.status,
          walletBalance: profile.walletBalance,
        },
        token,
      },
      { status: 201 }
    );

    res.cookies.set(TOKEN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    return jsonError(err);
  }
}
