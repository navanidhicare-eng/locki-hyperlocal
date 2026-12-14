export const ACTIVATION_FEE_INR = 1000;

export const DEFAULT_LOKI_PRO_DURATION_DAYS = 365;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface LokiProEntitlement {
  isProActive: boolean;
  status: 'INACTIVE' | 'ACTIVE' | 'SUSPENDED' | string;
  activatedAt: Date | null;
  proExpiresAt: Date | null;
  remainingDays: number;
  durationDays: number;
}

export function getLokiProDurationDays(): number {
  const parsed = Number(process.env.LOKI_PRO_DURATION_DAYS);
  if (Number.isFinite(parsed) && parsed >= 1) {
    return Math.floor(parsed);
  }
  return DEFAULT_LOKI_PRO_DURATION_DAYS;
}

/**
 * Calculates remaining Loki Pro subscription window dynamically from `activatedAt`.
 * `proExpiresAt = activatedAt + durationDays`, `remainingDays = max(0, ceil((proExpiresAt - now) / 1 day))`.
 */
export function calculateLokiProEntitlement(
  profile: { status: string; activatedAt?: Date | string | null } | null | undefined,
  now = new Date(),
  durationDays = getLokiProDurationDays()
): LokiProEntitlement {
  if (!profile || profile.status !== 'ACTIVE' || !profile.activatedAt) {
    return {
      isProActive: false,
      status: profile?.status || 'INACTIVE',
      activatedAt: null,
      proExpiresAt: null,
      remainingDays: 0,
      durationDays,
    };
  }

  const activatedAt =
    profile.activatedAt instanceof Date ? profile.activatedAt : new Date(profile.activatedAt);
  if (Number.isNaN(activatedAt.getTime())) {
    return {
      isProActive: false,
      status: profile.status,
      activatedAt: null,
      proExpiresAt: null,
      remainingDays: 0,
      durationDays,
    };
  }

  const proExpiresAt = new Date(activatedAt.getTime() + durationDays * ONE_DAY_MS);
  const remainingMs = Math.max(0, proExpiresAt.getTime() - now.getTime());
  const remainingDays = Math.max(0, Math.ceil(remainingMs / ONE_DAY_MS));

  return {
    isProActive: remainingDays > 0,
    status: profile.status,
    activatedAt,
    proExpiresAt,
    remainingDays,
    durationDays,
  };
}

export const INSTANT_PAYOUT_BY_LEVEL: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 200,
  2: 50,
  3: 30,
  4: 20,
  5: 10,
};

export interface MilestoneLevelRule {
  level: 1 | 2 | 3 | 4 | 5;
  targetActive: number;
  monthlyAmount: number;
  totalMonths: number;
}

export const MILESTONE_RULES: Record<1 | 2 | 3 | 4 | 5, MilestoneLevelRule> = {
  1: { level: 1, targetActive: 25, monthlyAmount: 1000, totalMonths: 12 },
  2: { level: 2, targetActive: 625, monthlyAmount: 2000, totalMonths: 12 },
  3: { level: 3, targetActive: 15625, monthlyAmount: 5000, totalMonths: 12 },
  4: { level: 4, targetActive: 390625, monthlyAmount: 10000, totalMonths: 12 },
  5: { level: 5, targetActive: 9765625, monthlyAmount: 50000, totalMonths: 12 },
};

export const MILESTONE_LEVELS = [1, 2, 3, 4, 5] as const;

export interface LokiCategoryOption {
  categoryId: string;
  categoryName: string;
  businessType: 'shop' | 'service' | 'rental' | 'education' | 'jobs';
  subCategories: { id: string; name: string }[];
}

export const LOKI_LISTING_CATEGORIES: LokiCategoryOption[] = [
  {
    categoryId: 'cat_shops',
    categoryName: 'Local Shops & Kirana',
    businessType: 'shop',
    subCategories: [
      { id: 'sub_kirana', name: 'Daily Essentials & Groceries' },
      { id: 'sub_bakery_sweets', name: 'Bakery, Sweets & Dairy' },
      { id: 'sub_hardware_paint', name: 'Hardware, Paints & Electrical Shop' },
      { id: 'sub_clothing_retail', name: 'Clothing, Footwear & Retail Shop' },
    ],
  },
  {
    categoryId: 'cat_services',
    categoryName: 'Services',
    businessType: 'service',
    subCategories: [
      { id: 'sub_554c90e8', name: 'Plumbing Work' },
      { id: 'sub_electrician', name: 'Electricians & Wiring' },
      { id: 'sub_0da89169', name: 'Tv & Appliance Services' },
      { id: 'sub_serv_deliv', name: 'Instant Delivery & Courier' },
      { id: 'sub_skilled_labor', name: 'Skilled Laborers, Masons & Carpenters' },
      { id: 'sub_auto_taxi', name: 'Autos, Taxis & Local Transport' },
    ],
  },
  {
    categoryId: 'cat_ab5c5cd1',
    categoryName: 'Lease & Rental',
    businessType: 'rental',
    subCategories: [
      { id: 'sub_422fa86a', name: 'Vehicle Rentals (Auto / Taxi / Car)' },
      { id: 'sub_dcab1be7', name: 'Property & Real Estate Rentals' },
      { id: 'sub_7e99c1f8', name: 'Event & Party Supplies' },
    ],
  },
  {
    categoryId: 'cat_health',
    categoryName: 'Health & Medical',
    businessType: 'shop',
    subCategories: [
      { id: 'sub_health_pharmacy', name: 'Medical Stores & Pharmacy' },
      { id: 'sub_health_clinic', name: 'Clinics & General Physicians' },
      { id: 'sub_health_lab', name: 'Diagnostic Labs & Blood Tests' },
      { id: 'sub_health_dental', name: 'Dental Care & Tooth Fix' },
    ],
  },
  {
    categoryId: 'cat_education',
    categoryName: 'Colleges & Schools',
    businessType: 'education',
    subCategories: [
      { id: 'sub_edu_coaching', name: 'Coaching & Computer Institutes' },
      { id: 'sub_edu_technical', name: 'Technical & Professional' },
      { id: 'sub_edu_schools', name: 'Schools (State & CBSE)' },
      { id: 'sub_edu_colleges', name: 'Junior & Degree Colleges' },
    ],
  },
];

export const ANAKAPALLI_MANDALS = [
  'Anakapalli',
  'Chodavaram',
  'Atchutapuram',
  'Butchayyapeta',
  'Cheedikada',
  'Devarapalli',
  'Elamanchili',
  'Golugonda',
  'K.Kotapadu',
  'Kasimkota',
  'Kotauratla',
  'Madugula',
  'Makavarapalem',
  'Munagapaka',
  'Nakkapalli',
  'Narsipatnam',
  'Nathavaram',
  'Paravada',
  'Payakaraopeta',
  'Rambilli',
  'Ravikamatham',
  'Rolugunta',
  'S.Rayavaram',
  'Sabbavaram',
];
