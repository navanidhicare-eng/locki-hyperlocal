import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest, isSuperAdminRole, SessionPayload } from '@/lib/auth';
import { DomainError } from '@/services/referralService';

interface MongoDuplicateError {
  code?: number;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
  message?: string;
}

export function mapMongoDuplicateError(err: unknown): DomainError | null {
  if (!err || typeof err !== 'object') return null;
  const mongoErr = err as MongoDuplicateError;
  if (mongoErr.code !== 11000) return null;

  const keys = [
    ...Object.keys(mongoErr.keyPattern || {}),
    ...Object.keys(mongoErr.keyValue || {}),
  ].join(' ');
  const msg = `${keys} ${mongoErr.message || ''}`.toLowerCase();

  if (msg.includes('email')) {
    return new DomainError('Email address is already registered. Please sign in.', 409);
  }
  if (msg.includes('phone')) {
    return new DomainError('Phone number is already registered. Please sign in.', 409);
  }
  return new DomainError('Account already exists with these details.', 409);
}

export function isUniqueCodeDuplicateError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const mongoErr = err as MongoDuplicateError;
  if (mongoErr.code !== 11000) return false;
  const keys = [
    ...Object.keys(mongoErr.keyPattern || {}),
    ...Object.keys(mongoErr.keyValue || {}),
  ].join(' ');
  const msg = `${keys} ${mongoErr.message || ''}`.toLowerCase();
  return msg.includes('referralcode') || msg.includes('permanentid');
}

export function jsonError(err: unknown) {
  if (err instanceof DomainError) {
    return NextResponse.json({ success: false, message: err.message }, { status: err.status });
  }
  const dup = mapMongoDuplicateError(err);
  if (dup) {
    return NextResponse.json({ success: false, message: dup.message }, { status: dup.status });
  }
  const message = err instanceof Error ? err.message : 'Internal Server Error';
  console.error('[Referral API Error]', err);
  return NextResponse.json({ success: false, message }, { status: 500 });
}

export async function requireSession(req: NextRequest): Promise<SessionPayload> {
  const session = await getSessionFromRequest(req);
  if (!session) {
    throw new DomainError('Authentication required', 401);
  }
  return session;
}

export async function requireAdminSession(req: NextRequest): Promise<SessionPayload> {
  const session = await requireSession(req);
  if (!isSuperAdminRole(session.role)) {
    throw new DomainError('Forbidden: Super Admin role required', 403);
  }
  return session;
}
