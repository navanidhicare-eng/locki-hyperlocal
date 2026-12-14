export type LineageRelation = 'SELF' | 'UPLINE' | 'DOWNLINE' | 'CROSS_LINE';

export interface LineageProfileNode {
  _id: { toString(): string } | string;
  ancestors: Array<{ toString(): string } | string>;
}

function toIdString(val: { toString(): string } | string): string {
  return typeof val === 'string' ? val : val.toString();
}

/**
 * Builds the root-to-parent ancestors array for a new profile.
 */
export function buildAncestorsArray(
  sponsorAncestors: Array<{ toString(): string } | string> | undefined,
  sponsorId: { toString(): string } | string | null
): string[] {
  const base = (sponsorAncestors || []).map(toIdString);
  if (sponsorId) {
    base.push(toIdString(sponsorId));
  }
  return base;
}

/**
 * Walks ancestors in reverse order: index length-1 is Level 1 (direct sponsor),
 * up to Level 5.
 */
export function getUplineChainFromAncestors(
  ancestors: Array<{ toString(): string } | string>,
  maxLevels = 5
): Array<{ level: 1 | 2 | 3 | 4 | 5; profileId: string }> {
  const ids = ancestors.map(toIdString);
  const chain: Array<{ level: 1 | 2 | 3 | 4 | 5; profileId: string }> = [];

  for (let depth = 1; depth <= maxLevels; depth++) {
    const idx = ids.length - depth;
    if (idx < 0) break;
    chain.push({
      level: depth as 1 | 2 | 3 | 4 | 5,
      profileId: ids[idx],
    });
  }

  return chain;
}

/**
 * Validates upline/downline relationship using the `ancestors` arrays:
 * - UPLINE: receiver._id is in sender.ancestors
 * - DOWNLINE: sender._id is in receiver.ancestors
 * - CROSS_LINE: neither (strictly blocked)
 */
export function classifyLineageRelationship(
  sender: LineageProfileNode,
  receiver: LineageProfileNode
): LineageRelation {
  const senderId = toIdString(sender._id);
  const receiverId = toIdString(receiver._id);

  if (senderId === receiverId) {
    return 'SELF';
  }

  const senderAncestors = new Set((sender.ancestors || []).map(toIdString));
  if (senderAncestors.has(receiverId)) {
    return 'UPLINE';
  }

  const receiverAncestors = new Set((receiver.ancestors || []).map(toIdString));
  if (receiverAncestors.has(senderId)) {
    return 'DOWNLINE';
  }

  return 'CROSS_LINE';
}

export function isUplineOrDownline(
  sender: LineageProfileNode,
  receiver: LineageProfileNode
): boolean {
  const rel = classifyLineageRelationship(sender, receiver);
  return rel === 'UPLINE' || rel === 'DOWNLINE';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_TEN_DIGIT_REGEX = /^[6-9]\d{9}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

/**
 * Extracts canonical 10-digit Indian mobile number from inputs like
 * "9876543210", "09876543210", "+91 98765-43210", or "919876543210".
 */
export function extractTenDigitIndianMobile(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  let ten = digits;
  if (digits.length === 12 && digits.startsWith('91')) {
    ten = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    ten = digits.slice(1);
  }
  if (!INDIAN_TEN_DIGIT_REGEX.test(ten)) {
    return null;
  }
  return ten;
}

/**
 * Normalizes Indian mobile numbers to canonical E.164 format (+91XXXXXXXXXX).
 * Returns null if the input is not a valid 10-digit Indian mobile number.
 */
export function normalizePhoneE164(phone: string): string | null {
  const ten = extractTenDigitIndianMobile(phone);
  return ten ? `+91${ten}` : null;
}

export function normalizePhone(phone: string): string {
  const ten = extractTenDigitIndianMobile(phone);
  if (ten) return ten;
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 && digits.startsWith('91') ? digits.slice(-10) : digits;
}

const SAFE_READABLE_SYLLABLES = [
  'BA',
  'DA',
  'DE',
  'KA',
  'KU',
  'MA',
  'ME',
  'MU',
  'NA',
  'NE',
  'PA',
  'RA',
  'RU',
  'SA',
  'SU',
  'TA',
  'TU',
  'VA',
  'VE',
] as const;

const SAFE_DIGITS = '23456789';

export function normalizeMemberId(raw: string): string {
  return (raw || '').trim().toUpperCase();
}

function generateMemorableCodeWithPrefix(
  fullName: string,
  prefix: 'LKI',
  digitCount = 2
): string {
  const safeNameLetters = (fullName || '')
    .toUpperCase()
    .replace(/I/g, 'E')
    .replace(/O/g, 'A')
    .replace(/L/g, 'R')
    .replace(/[^A-HJ-KMNP-Z]/g, '');

  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  let chunk = safeNameLetters.slice(0, 4);
  let byteIdx = 0;

  while (chunk.length < 4) {
    const syl = SAFE_READABLE_SYLLABLES[bytes[byteIdx % bytes.length] % SAFE_READABLE_SYLLABLES.length];
    chunk += syl;
    byteIdx++;
  }
  chunk = chunk.slice(0, 4);

  const count = digitCount >= 3 ? 3 : 2;
  let digits = '';
  for (let i = 0; i < count; i++) {
    digits += SAFE_DIGITS[bytes[(byteIdx + i) % bytes.length] % SAFE_DIGITS.length];
  }

  return `${prefix}${chunk}${digits}`;
}

/**
 * Generates a medium-readability, memorable Unique / Permanent ID (`LKIXXXXNN`)
 * with no hyphens, used exclusively for Wallet Transfers and Loki App / Business operations.
 */
export function generateMemorableMemberId(fullName: string, digitCount = 2): string {
  return generateMemorableCodeWithPrefix(fullName, 'LKI', digitCount);
}

/**
 * Generates a name-prefix Referral Code (e.g. `GAND4829`, `RAVI7392`)
 * used exclusively for Referrals and Invite links.
 */
export function generateMemorableReferralCode(fullName: string, digitCount = 4): string {
  const lettersOnly = (fullName || '').toUpperCase().replace(/[^A-Z]/g, '');
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);

  let namePrefix = lettersOnly.slice(0, 4);
  const padAlphabet = 'KMRSTVN';
  let idx = 0;
  while (namePrefix.length < 4) {
    namePrefix += padAlphabet[bytes[idx % bytes.length] % padAlphabet.length];
    idx++;
  }

  const count = digitCount >= 5 ? 5 : 4;
  let digits = '';
  for (let i = 0; i < count; i++) {
    digits += SAFE_DIGITS[bytes[(idx + i) % bytes.length] % SAFE_DIGITS.length];
  }

  return `${namePrefix}${digits}`;
}
