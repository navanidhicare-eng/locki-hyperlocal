import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

const TOKEN_COOKIE = 'loki_ref_token';

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'loki_super_secure_jwt_secret_key_999!';
}

export interface SessionPayload {
  id: string;
  role: 'user' | 'super_admin' | 'admin' | 'customer' | 'provider';
  phone: string;
  name: string;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string | undefined): boolean {
  if (!hash) return false;
  return bcrypt.compareSync(password, hash);
}

export function signSessionToken(payload: SessionPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSessionFromRequest(req?: NextRequest): Promise<SessionPayload | null> {
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const payload = verifySessionToken(authHeader.slice(7).trim());
      if (payload) return payload;
    }
    const cookieVal = req.cookies.get(TOKEN_COOKIE)?.value;
    if (cookieVal) {
      return verifySessionToken(cookieVal);
    }
    return null;
  }

  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(TOKEN_COOKIE)?.value;
  if (!cookieVal) return null;
  return verifySessionToken(cookieVal);
}

export function isSuperAdminRole(role: string | undefined): boolean {
  return role === 'super_admin' || role === 'admin';
}

export { TOKEN_COOKIE };
