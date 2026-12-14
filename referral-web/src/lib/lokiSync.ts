import { randomUUID } from 'node:crypto';
import { ClientSession } from 'mongoose';
import { BusinessListingModel, IBusinessListing } from './models/BusinessListing';
import { ProviderModel, IProviderBusiness } from './models/Provider';
import { IReferralProfile, ReferralProfileModel } from './models/ReferralProfile';
import { calculateLokiProEntitlement } from './constants';
import { extractTenDigitIndianMobile, normalizeEmail, normalizePhone } from './lineage';

export interface CreateListingInput {
  businessName: string;
  businessType: 'shop' | 'service' | 'rental' | 'education' | 'jobs';
  categoryId: string;
  categoryName: string;
  subCategoryId?: string;
  subCategoryName?: string;
  phone?: string;
  district?: string;
  mandal?: string;
  village?: string;
  address: string;
  timings?: string;
  description?: string;
}

function buildProviderBusinessPayload(
  listing: {
    lokiBusinessId: string;
    businessType: string;
    businessName: string;
    categoryId: string;
    categoryName: string;
    subCategoryId: string;
    subCategoryName: string;
    district: string;
    mandal: string;
    village: string;
    address: string;
    phone: string;
    description: string;
    timings: string;
  },
  isApproved: boolean
): IProviderBusiness & { isVisible: boolean } {
  const nowIso = new Date().toISOString();
  return {
    id: listing.lokiBusinessId,
    businessType: listing.businessType,
    name: listing.businessName,
    businessName: listing.businessName,
    tradeCategory: listing.categoryId,
    tradeCategoryName: listing.categoryName,
    subCategoryId: listing.subCategoryId || '',
    subCategoryName: listing.subCategoryName || '',
    district: listing.district || 'Anakapalli',
    mandal: listing.mandal || 'Chodavaram',
    village: listing.village || '',
    shopAddress: listing.address,
    address: listing.address,
    phone: listing.phone,
    description: listing.description || '',
    about: listing.description || '',
    timings: listing.timings || '9:00 AM to 9:00 PM',
    shopTimings: listing.timings || '9:00 AM to 9:00 PM',
    images: [],
    shopPhotoUrl: '',
    status: isApproved ? 'approved' : 'pending_activation',
    isActive: isApproved,
    isVisible: isApproved,
    dutyStatus: isApproved ? 'ON DUTY' : 'OFF DUTY',
    storeStatus: 'OPEN',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

async function findMatchingLokiProviders(
  profile: IReferralProfile,
  session: ClientSession
) {
  const profileTenDigits = extractTenDigitIndianMobile(profile.phone || '');
  const profileEmail = normalizeEmail(profile.email || '');
  const allProviders = await ProviderModel.find({}).session(session);

  return allProviders.filter((p) => {
    if (profile.lokiProviderId && p.id === profile.lokiProviderId) return true;
    if (p.ownerUserId && p.ownerUserId === profile.lokiUserId) return true;
    const pTen = extractTenDigitIndianMobile(p.phone || '');
    if (profileTenDigits && pTen && pTen === profileTenDigits) return true;
    if (profileEmail && p.email && normalizeEmail(p.email) === profileEmail) return true;
    return false;
  });
}

/**
 * Creates or attaches a business listing for a referral profile and mirrors it into Loki's
 * shared `providers` collection. Visibility in the Loki mobile app is strictly gated on
 * `profile.status === 'ACTIVE'` (`isActive: true`, `isVisible: true`, `kycStatus: 'approved'`).
 */
export async function upsertBusinessListingInSession(
  profile: IReferralProfile,
  input: CreateListingInput,
  session: ClientSession
): Promise<IBusinessListing> {
  const isApproved = profile.status === 'ACTIVE';
  const listingPhone = normalizePhone(input.phone || profile.phone) || profile.phone;

  const matchedProviders = await findMatchingLokiProviders(profile, session);
  const provider = matchedProviders[0] || null;

  const providerId = provider?.id || `prv_${randomUUID().slice(0, 8)}`;
  const lokiBusinessId = `biz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const [createdListing] = await BusinessListingModel.create(
    [
      {
        profileId: profile._id,
        lokiProviderId: providerId,
        lokiBusinessId,
        businessName: input.businessName.trim(),
        businessType: input.businessType,
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        subCategoryId: input.subCategoryId || '',
        subCategoryName: input.subCategoryName || '',
        phone: listingPhone,
        district: input.district || 'Anakapalli',
        mandal: input.mandal || 'Chodavaram',
        village: input.village || '',
        address: input.address.trim(),
        timings: input.timings || '9:00 AM to 9:00 PM',
        description: input.description?.trim() || '',
        isActive: isApproved,
        isVisible: isApproved,
        status: isApproved ? 'ACTIVE' : 'PENDING_ACTIVATION',
        activatedAt: isApproved ? new Date() : null,
      },
    ],
    { session }
  );

  const bizEntry = buildProviderBusinessPayload(createdListing, isApproved);

  if (!provider) {
    await ProviderModel.create(
      [
        {
          id: providerId,
          ownerUserId: profile.lokiUserId,
          referralProfileId: profile._id.toString(),
          name: createdListing.businessName,
          phone: listingPhone,
          email: profile.email,
          passwordHash: profile.passwordHash,
          role: 'provider',
          category: createdListing.categoryId,
          categoryName: createdListing.categoryName,
          subCategoryId: createdListing.subCategoryId,
          subCategoryName: createdListing.subCategoryName,
          serviceName: createdListing.businessName,
          rating: 5.0,
          jobsCompleted: 0,
          isOnline: isApproved,
          isActive: isApproved,
          isVisible: isApproved,
          kycStatus: isApproved ? 'approved' : 'pending',
          subscriptionStatus: isApproved ? 'active' : 'unpaid',
          isProfileComplete: true,
          district: createdListing.district,
          mandal: createdListing.mandal,
          village: createdListing.village,
          shopName: createdListing.businessName,
          shopAddress: createdListing.address,
          address: createdListing.address,
          timings: createdListing.timings,
          description: createdListing.description,
          about: createdListing.description,
          businessType: createdListing.businessType,
          walletBalance: profile.walletBalance,
          currentLocation: { lat: 17.8286, lng: 82.9372 },
          activeBusinessId: lokiBusinessId,
          businesses: [bizEntry],
        },
      ],
      { session }
    );
  } else {
    const existingBusinesses = Array.isArray(provider.businesses) ? [...provider.businesses] : [];
    existingBusinesses.push(bizEntry);
    await ProviderModel.updateOne(
      { id: provider.id },
      {
        $set: {
          ownerUserId: profile.lokiUserId,
          referralProfileId: profile._id.toString(),
          businesses: existingBusinesses,
          ...(isApproved
            ? {
                isActive: true,
                isVisible: true,
                kycStatus: 'approved',
                subscriptionStatus: 'active',
                isOnline: true,
                activeBusinessId: provider.activeBusinessId || lokiBusinessId,
              }
            : {}),
        },
      },
      { session }
    );
  }

  if (profile.lokiProviderId !== providerId) {
    await ReferralProfileModel.updateOne(
      { _id: profile._id },
      { $set: { lokiProviderId: providerId } },
      { session }
    );
  }

  return createdListing.toObject();
}

/**
 * Transitions all PENDING_ACTIVATION listings and any matching Loki `providers` documents
 * (by lokiProviderId, ownerUserId, normalized phone, or normalized email) to ACTIVE / visible.
 */
export async function activateUserListingsInSession(
  profile: IReferralProfile,
  session: ClientSession
): Promise<number> {
  const now = new Date();
  const pendingListings = await BusinessListingModel.find({
    profileId: profile._id,
    status: 'PENDING_ACTIVATION',
  }).session(session);

  if (pendingListings.length > 0) {
    await BusinessListingModel.updateMany(
      { profileId: profile._id, status: 'PENDING_ACTIVATION' },
      { $set: { status: 'ACTIVE', isActive: true, isVisible: true, activatedAt: now } },
      { session }
    );
  }

  const matchedProviders = await findMatchingLokiProviders(profile, session);
  const providerById = new Map(matchedProviders.map((p) => [p.id, p]));

  for (const lst of pendingListings) {
    if (lst.lokiProviderId && !providerById.has(lst.lokiProviderId)) {
      const p = await ProviderModel.findOne({ id: lst.lokiProviderId }).session(session);
      if (p) providerById.set(p.id, p);
    }
  }

  let updatedProvidersCount = 0;
  let primaryProviderId = profile.lokiProviderId || null;

  for (const [prvId, provider] of providerById.entries()) {
    if (!primaryProviderId) primaryProviderId = prvId;

    const updatedBusinesses = (provider.businesses || []).map((b) => ({
      ...b,
      status: 'approved' as const,
      isActive: true,
      isVisible: true,
      dutyStatus: 'ON DUTY',
      updatedAt: now.toISOString(),
    }));

    await ProviderModel.updateOne(
      { id: prvId },
      {
        $set: {
          ownerUserId: provider.ownerUserId || profile.lokiUserId,
          referralProfileId: profile._id.toString(),
          permanentId: profile.permanentId,
          memberId: profile.permanentId,
          isActive: true,
          isVisible: true,
          kycStatus: 'approved',
          subscriptionStatus: 'active',
          isPro: true,
          proTier: 'LOKI_PRO',
          proActivatedAt: profile.activatedAt || now,
          proExpiresAt: calculateLokiProEntitlement({ status: 'ACTIVE', activatedAt: profile.activatedAt || now }).proExpiresAt,
          subscriptionExpiresAt:
            calculateLokiProEntitlement({ status: 'ACTIVE', activatedAt: profile.activatedAt || now }).proExpiresAt?.toISOString() ?? null,
          subscriptionPlanName: 'Loki Pro (Referral Activated)',
          isOnline: true,
          businesses: updatedBusinesses,
        },
      },
      { session }
    );
    updatedProvidersCount++;
  }

  if (primaryProviderId && profile.lokiProviderId !== primaryProviderId) {
    await ReferralProfileModel.updateOne(
      { _id: profile._id },
      { $set: { lokiProviderId: primaryProviderId } },
      { session }
    );
  }

  return Math.max(pendingListings.length, updatedProvidersCount);
}
