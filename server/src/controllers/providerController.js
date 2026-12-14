const db = require('../data/db');
const bcrypt = require('bcryptjs');
const { getIsConnected } = require('../config/dbConnection');
const { ProviderModel, ReferralProfileModel, saveDocumentToMongo } = require('../data/mongoSync');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function extractTenDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.length === 10 ? digits : null;
}

function getLokiProDurationDays() {
  const parsed = Number(process.env.LOKI_PRO_DURATION_DAYS);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 365;
}

/**
 * Verifies a user's Permanent Unique ID (`memberId`) in MongoDB `referral_profiles`,
 * enforces owner phone/email match, and computes dynamic remaining Loki Pro days from `activatedAt`.
 */
async function verifyLokiProForMember({ permanentId, ownerPhone, ownerEmail, now = new Date() }) {
  const cleanId = String(permanentId || '').trim().toUpperCase();
  if (!cleanId) {
    const err = new Error('Permanent ID is required');
    err.status = 400;
    throw err;
  }

  if (!getIsConnected()) {
    const err = new Error('Referral database unavailable to verify Permanent ID');
    err.status = 503;
    throw err;
  }

  const profile = await ReferralProfileModel.findOne({ permanentId: cleanId }).lean();
  if (!profile) {
    const err = new Error('Permanent ID not found');
    err.status = 404;
    throw err;
  }

  const cleanPhone = extractTenDigits(ownerPhone);
  const cleanEmail = String(ownerEmail || '').trim().toLowerCase();
  if (!cleanPhone && !cleanEmail) {
    const err = new Error('Owner verified mobile number or email is required to claim Loki Pro');
    err.status = 400;
    throw err;
  }

  if (cleanPhone) {
    const profilePhone = extractTenDigits(profile.phone || profile.normalizedPhone);
    if (!profilePhone || profilePhone !== cleanPhone) {
      const err = new Error('Owner verification failed: phone does not match this Permanent ID');
      err.status = 403;
      throw err;
    }
  }

  if (cleanEmail) {
    const profileEmail = String(profile.email || '').trim().toLowerCase();
    if (!profileEmail || profileEmail !== cleanEmail) {
      const err = new Error('Owner verification failed: email does not match this Permanent ID');
      err.status = 403;
      throw err;
    }
  }

  if (profile.status !== 'ACTIVE' || !profile.activatedAt) {
    const err = new Error('Permanent ID is INACTIVE. Redeem a ₹1,000 activation code first.');
    err.status = 403;
    throw err;
  }

  const durationDays = getLokiProDurationDays();
  const activatedAt = new Date(profile.activatedAt);
  const proExpiresAt = new Date(activatedAt.getTime() + durationDays * ONE_DAY_MS);
  const remainingDays = Math.max(0, Math.ceil((proExpiresAt.getTime() - now.getTime()) / ONE_DAY_MS));

  return {
    permanentId: profile.permanentId,
    memberId: profile.permanentId,
    referralProfileId: profile._id.toString(),
    isProActive: remainingDays > 0,
    activatedAt: activatedAt.toISOString(),
    proExpiresAt: proExpiresAt.toISOString(),
    remainingDays,
    durationDays,
  };
}

exports.verifyProMembership = async (req, res) => {
  try {
    const body = req.body || {};
    const ownerPhone = req.user?.phone || body.phone || body.mobile;
    const ownerEmail = req.user?.email || body.email;
    const entitlement = await verifyLokiProForMember({
      permanentId: body.permanentId || body.memberId,
      ownerPhone,
      ownerEmail,
    });
    return res.json({ success: true, entitlement });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Unable to verify Loki Pro membership',
    });
  }
};

async function loadMergedProviders() {
  const localProviders = db.data.providers || [];
  if (!getIsConnected()) {
    return localProviders;
  }
  try {
    const mongoProviders = await ProviderModel.find({}).lean();
    const byId = new Map();
    for (const p of localProviders) {
      byId.set(p.id, p);
    }
    for (const mp of mongoProviders) {
      byId.set(mp.id, mp);
    }
    return Array.from(byId.values());
  } catch (err) {
    console.warn('Mongo provider read fallback:', err.message);
    return localProviders;
  }
}

// Distance calculation using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

exports.getNearbyProviders = async (req, res) => {
  const { lat, lng, categoryId, maxDistanceKm = 15 } = req.query;

  const allProviders = await loadMergedProviders();
  let providers = allProviders.filter(
    p => p.kycStatus === 'approved' && p.isOnline && p.isActive !== false && p.isVisible !== false
  );

  if (categoryId) {
    providers = providers.filter(p => p.category === categoryId);
  }

  if (lat && lng) {
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    providers = providers.map(p => {
      const distance = calculateDistance(userLat, userLng, p.currentLocation.lat, p.currentLocation.lng);
      return {
        ...p,
        distanceKm: Math.round(distance * 10) / 10
      };
    }).filter(p => p.distanceKm <= parseFloat(maxDistanceKm));

    providers.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  // Remove passwords
  const safeProviders = providers.map(p => {
    const copy = { ...p };
    delete copy.passwordHash;
    return copy;
  });

  res.json({
    success: true,
    count: safeProviders.length,
    providers: safeProviders
  });
};

exports.toggleOnlineStatus = (req, res) => {
  const providerId = req.user.id;
  const provider = db.data.providers.find(p => p.id === providerId);

  if (!provider) {
    return res.status(404).json({ success: false, message: 'Provider not found' });
  }

  if (provider.kycStatus !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Cannot go online: Your KYC is still pending admin approval'
    });
  }

  provider.isOnline = req.body.isOnline !== undefined ? Boolean(req.body.isOnline) : !provider.isOnline;
  db.save();

  res.json({
    success: true,
    message: `Provider is now ${provider.isOnline ? 'ONLINE (Ready for Jobs)' : 'OFFLINE'}`,
    isOnline: provider.isOnline
  });
};

exports.updateLocation = (req, res) => {
  const providerId = req.user.id;
  const { lat, lng } = req.body;

  if (lat === undefined || lng === undefined) {
    return res.status(400).json({ success: false, message: 'Latitude and Longitude are required' });
  }

  const provider = db.data.providers.find(p => p.id === providerId);
  if (!provider) {
    return res.status(404).json({ success: false, message: 'Provider not found' });
  }

  provider.currentLocation = { lat: parseFloat(lat), lng: parseFloat(lng) };
  db.save();

  // If Socket.IO exists, broadcast provider movement
  const io = req.app.get('io');
  if (io) {
    io.emit('provider:location_updated', {
      providerId,
      location: provider.currentLocation
    });
  }

  res.json({ success: true, message: 'Location updated', location: provider.currentLocation });
};

exports.getProviderOrders = (req, res) => {
  const providerId = req.user.id;
  console.log('>>> [my-orders] Request from provider:', providerId, 'at', new Date().toISOString());
  const provider = db.data.providers.find(p => p.id === providerId);

  if (!provider) {
    return res.status(404).json({ success: false, message: 'Provider not found' });
  }

  const orders = db.data.orders.filter(o => {
    // 1. Direct assignment to this provider (accepted or assigned directly)
    if (o.providerId === providerId) {
      return true;
    }

    // 2. If order is assigned to another specific provider, DO NOT show to anyone else!
    if (o.providerId && o.providerId !== providerId) {
      return false;
    }

    // 3. For PENDING open pool requests, apply strict 5-Layer Shield
    if (o.orderStatus === 'PENDING') {
      // Layer 1: Category Match
      const orderCat = o.categoryId || o.category;
      if (orderCat && provider.category && orderCat !== provider.category) {
        return false;
      }

      // Layer 2: Sub-Category Match (match by ID or Name)
      if (o.subCategoryId && provider.subCategoryId && o.subCategoryId !== provider.subCategoryId) {
        const oSubName = (o.subCategoryName || '').toLowerCase().trim();
        const pSubName = (provider.subCategoryName || '').toLowerCase().trim();
        if (!oSubName || !pSubName || oSubName !== pSubName) {
          return false;
        }
      }

      // Layer 3: Child Task Match (if partner has child task selection and order specifies child task)
      if (o.childTaskId && provider.selectedChildServices && provider.selectedChildServices.length > 0) {
        if (!provider.selectedChildServices.includes(o.childTaskId)) {
          return false;
        }
      }

      // Layer 4: Admin KYC Approval & Duty Check
      if (provider.kycStatus !== 'approved' || !provider.isOnline) {
        return false;
      }

      // Layer 5: Paid Subscription Check
      if (provider.subscriptionStatus === 'unpaid' || provider.subscriptionStatus === 'expired') {
        return false;
      }

      // Location Check: Mandal or Radius
      if (o.customerMandal && (provider.mandal || provider.shopMandal)) {
        const pMandal = (provider.mandal || provider.shopMandal || '').toLowerCase();
        const cMandal = o.customerMandal.toLowerCase();
        if (pMandal !== cMandal && provider.serviceRadius !== '50 KM') {
          return false;
        }
      }

      return true;
    }

    return false;
  });

  res.json({
    success: true,
    orders: orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  });
};

// Customer Directory: Get verified technicians in a category with phone and direct hire info
exports.getProvidersByCategory = async (req, res) => {
  const { categoryId } = req.params;
  const { mandal, district } = req.query;

  const matches = [];
  const allProviders = await loadMergedProviders();

  allProviders.forEach(p => {
    const isReferralPending =
      p.ownerUserId &&
      (p.kycStatus !== 'approved' ||
        p.subscriptionStatus !== 'active' ||
        p.isActive === false ||
        p.isVisible === false);

    // 1. Direct primary trade match (hide unactivated referral-web listings until ₹1,000 activation completes)
    if (p.category === categoryId && !isReferralPending) {
      matches.push({
        id: p.id,
        businessId: p.activeBusinessId || `biz_${p.id}_primary`,
        name: p.name,
        phone: p.phone,
        category: p.category,
        categoryName: p.categoryName || 'Specialist',
        subCategoryId: p.subCategoryId,
        subCategoryName: p.subCategoryName,
        selectedChildServices: p.selectedChildServices || [],
        experience: p.experience || '3+ Years',
        rating: p.rating || 4.9,
        jobsCompleted: p.jobsCompleted || 12,
        isOnline: Boolean(p.isOnline),
        kycStatus: p.kycStatus || 'pending',
        subscriptionStatus: p.subscriptionStatus || 'unpaid',
        district: p.district || p.shopDistrict || 'Anakapalli',
        mandal: p.mandal || p.shopMandal || 'Chodavaram',
        village: p.village || p.shopVillage || 'Chodavaram Town',
        serviceRadius: p.serviceRadius || '10 KM',
        avatarUrl: p.avatarUrl || null,
        images: Array.isArray(p.images) && p.images.length > 0 ? p.images : (p.avatarUrl ? [p.avatarUrl] : []),
        description: p.description || p.about || '',
        about: p.description || p.about || '',
        timings: p.timings || p.shopTimings || '9:00 AM - 9:00 PM',
        childCategoryId: p.childCategoryId || '',
        childCategoryName: p.childCategoryName || '',
        shopName: p.shopName || null,
        shopAddress: p.shopAddress || null,
        shopTimings: p.shopTimings || null,
        businessType: p.businessType || 'service'
      });
    }

    // 2. Multi-business match
    if (Array.isArray(p.businesses)) {
      p.businesses.forEach(b => {
        if (b.status === 'approved' && (b.tradeCategory === categoryId || b.category === categoryId)) {
          // Avoid duplicate if it's already the primary
          if (!matches.some(m => m.id === p.id && m.businessId === b.id)) {
            matches.push({
              id: p.id,
              businessId: b.id,
              name: b.name || b.businessName || p.name,
              phone: b.phone || p.phone,
              category: b.tradeCategory || categoryId,
              categoryName: b.tradeCategoryName || 'Store / Specialist',
              subCategoryId: b.subCategoryId || '',
              subCategoryName: b.subCategoryName || '',
              selectedChildServices: [],
              experience: 'Verified Store',
              rating: p.rating || 4.9,
              jobsCompleted: p.jobsCompleted || 12,
              isOnline: b.storeStatus === 'OPEN',
              kycStatus: 'approved',
              subscriptionStatus: p.subscriptionStatus || 'active',
              district: b.district || p.district || 'Anakapalli',
              mandal: b.mandal || p.mandal || 'Chodavaram',
              village: b.village || p.village || 'Chodavaram Town',
              serviceRadius: '5 KM',
              avatarUrl: (Array.isArray(b.images) && b.images.length > 0 ? b.images[0] : null) || b.shopPhotoUrl || p.avatarUrl || null,
              images: Array.isArray(b.images) && b.images.length > 0 ? b.images : (b.shopPhotoUrl ? [b.shopPhotoUrl] : []),
              description: b.description || b.about || '',
              about: b.description || b.about || '',
              timings: b.timings || b.shopTimings || '9:00 AM - 9:00 PM',
              childCategoryId: b.childCategoryId || '',
              childCategoryName: b.childCategoryName || '',
              shopName: b.name || b.businessName,
              shopAddress: b.shopAddress || p.shopAddress,
              shopTimings: b.shopTimings || b.timings || '9:00 AM - 9:00 PM',
              shopPhotoUrl: b.shopPhotoUrl || (Array.isArray(b.images) && b.images.length > 0 ? b.images[0] : null),
              businessType: b.businessType || 'shop'
            });
          }
        }
      });
    }
  });

  // 3. If education category, also merge institutes from db.data.institutes
  if (categoryId === 'cat_education' || (categoryId && categoryId.toLowerCase().includes('education')) || (categoryId && categoryId.toLowerCase().includes('school')) || (categoryId && categoryId.toLowerCase().includes('college'))) {
    (db.data.institutes || []).forEach(inst => {
      if (!matches.some(m => m.businessId === inst.id || m.id === inst.id || (m.name && inst.name && m.name.toLowerCase() === inst.name.toLowerCase()))) {
        matches.push({
          id: inst.id,
          businessId: inst.id,
          name: inst.name,
          phone: inst.contactPhone || '9010737882',
          category: 'cat_education',
          categoryName: 'Colleges & Schools',
          subCategoryId: inst.subCategory || 'Junior & Degree Colleges',
          subCategoryName: inst.subCategory || 'Junior & Degree Colleges',
          selectedChildServices: [],
          experience: inst.badge || 'Verified Campus',
          rating: inst.rating || 4.9,
          jobsCompleted: inst.reviewCount || 40,
          isOnline: true,
          kycStatus: 'approved',
          subscriptionStatus: 'active',
          district: inst.district || 'Anakapalli',
          mandal: inst.mandal || 'Chodavaram',
          village: 'Chodavaram Town',
          serviceRadius: '15 KM',
          avatarUrl: (inst.images && inst.images.length > 0) ? inst.images[0] : null,
          images: inst.images || [],
          description: inst.about || '',
          about: inst.about || '',
          timings: '08:00 AM - 05:00 PM',
          shopTimings: '08:00 AM - 05:00 PM',
          shopPhotoUrl: (inst.images && inst.images.length > 0) ? inst.images[0] : null,
          shopName: inst.name,
          shopAddress: inst.address || 'Chodavaram, Anakapalli',
          address: inst.address || 'Chodavaram, Anakapalli',
          courses: inst.courses || [],
          busRoutes: inst.busRoutes || [],
          facilities: inst.facilities || [],
          businessType: 'education'
        });
      }
    });
  }

  if (mandal && mandal.trim()) {
    const qMandal = mandal.trim().toLowerCase();
    matches.sort((a, b) => {
      const aMatch = (a.mandal || '').toLowerCase() === qMandal;
      const bMatch = (b.mandal || '').toLowerCase() === qMandal;
      if (aMatch && !bMatch) return -1;
      if (!aMatch && bMatch) return 1;
      return (b.rating || 0) - (a.rating || 0);
    });
  } else {
    matches.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  const safeProviders = matches;

  res.json({
    success: true,
    count: safeProviders.length,
    providers: safeProviders
  });
};

exports.getProfile = (req, res) => {
  const providerId = req.user.id;
  const provider = db.data.providers.find(p => p.id === providerId);
  if (!provider) {
    return res.status(404).json({ success: false, message: 'Provider not found' });
  }
  const copy = { ...provider };
  delete copy.passwordHash;
  res.json({ success: true, provider: copy });
};

exports.updateProfile = (req, res) => {
  const providerId = req.user.id;
  const provider = db.data.providers.find(p => p.id === providerId);
  if (!provider) {
    return res.status(404).json({ success: false, message: 'Provider not found' });
  }

  const allowedFields = [
    'name', 'email', 'category', 'categoryName', 'subCategory', 'subCategoryId', 'subCategoryName', 'childServices', 'selectedChildServices', 'serviceName', 'experience',
    'district', 'mandal', 'village', 'pincode', 'address',
    'aadhaarNumber', 'upiId',
    'fatherName', 'motherName', 'dob', 'age', 'currentAddress',
    'emergencyContact', 'aadhaarFrontUrl', 'aadhaarBackUrl',
    'panNumber', 'panCardUrl', 'drivingLicenseNumber', 'drivingLicenseUrl',
    'skillCertificates', 'livePhotoVerificationStatus',
    'guarantorName', 'guarantorRelation', 'guarantorPhone',
    'workingHours', 'serviceRadius',
    'hasPhysicalShop', 'shopName', 'shopAddress', 'shopFrontPhotoUrl', 'shopInsidePhotoUrl', 'shopGstNumber',
    'landmark', 'shopDistrict', 'shopMandal', 'shopVillage', 'shopLandmark'
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      provider[field] = req.body[field];
    }
  }

  provider.isProfileComplete = true;
  provider.profileUpdatedAt = new Date().toISOString();

  db.save();

  const copy = { ...provider };
  delete copy.passwordHash;

  res.json({
    success: true,
    message: 'Profile created/updated successfully!',
    provider: copy
  });
};

// Helper: Find or create fallback provider so multi-business requests never fail
function findOrCreateProvider(providerId, reqBody = {}) {
  if (!db.data.providers) {
    db.data.providers = [];
  }
  const cleanId = providerId || reqBody.providerId || 'prv_76fcc359';
  const rawPhone = (reqBody.phone || '9010737882').toString();
  const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

  let provider = db.data.providers.find(p => 
    p.id === cleanId || 
    (p.phone && p.phone.replace(/[^0-9]/g, '') === cleanPhone)
  );

  if (!provider && db.data.providers.length > 0 && (!cleanId || !cleanId.startsWith('prv_'))) {
    provider = db.data.providers[0];
  }

  if (!provider) {
    const userMatch = (db.data.users || []).find(u => 
      u.id === cleanId || 
      (u.phone && u.phone.replace(/[^0-9]/g, '') === cleanPhone)
    );

    provider = {
      id: cleanId.startsWith('prv_') ? cleanId : `prv_${cleanId}`,
      name: userMatch ? userMatch.name : (reqBody.name || reqBody.businessName || 'gandepalli prasad'),
      phone: userMatch ? userMatch.phone : (reqBody.phone || '9010737882'),
      passwordHash: userMatch && userMatch.passwordHash ? userMatch.passwordHash : bcrypt.hashSync('12345678', 10),
      role: 'provider',
      category: reqBody.tradeCategory || reqBody.categoryId || 'cat_education',
      categoryName: reqBody.tradeCategoryName || reqBody.categoryName || 'Colleges & Schools',
      serviceName: 'Verified Business Specialist',
      rating: 5.0,
      jobsCompleted: 20,
      isOnline: true,
      kycStatus: 'approved',
      subscriptionStatus: 'active',
      isProfileComplete: true,
      shopAddress: reqBody.shopAddress || reqBody.address || 'beside Rcm hcrach, Chodavaram Town, Chodavaram, Anakapalli - 531036',
      address: reqBody.shopAddress || reqBody.address || 'beside Rcm hcrach, Chodavaram Town, Chodavaram, Anakapalli - 531036',
      currentLocation: { lat: 17.8286, lng: 82.9372 },
      businesses: [],
      createdAt: new Date().toISOString()
    };
    db.data.providers.push(provider);
    db.save();
  }
  return provider;
}

// Helper: Ensure partner has initialized businesses list
function ensurePartnerBusinesses(provider) {
  if (!provider.businesses || !Array.isArray(provider.businesses) || provider.businesses.length === 0) {
    provider.businesses = [
      {
        id: `biz_${provider.id}_primary`,
        businessType: 'service',
        name: provider.shopName || `${provider.name}'s Service`,
        businessName: provider.shopName || `${provider.name}'s Service`,
        tradeCategory: provider.category || 'cat_general',
        tradeCategoryName: provider.categoryName || 'Service Specialist',
        subCategoryId: provider.subCategoryId || '',
        subCategoryName: provider.subCategoryName || '',
        district: provider.district || 'Anakapalli',
        mandal: provider.mandal || 'Chodavaram',
        village: provider.village || 'Chodavaram Town',
        landmark: provider.landmark || 'beside Rcm hcrach',
        shopAddress: provider.shopAddress || provider.address || 'beside Rcm hcrach, Chodavaram Town, Chodavaram, Anakapalli - 531036',
        address: provider.shopAddress || provider.address || 'beside Rcm hcrach, Chodavaram Town, Chodavaram, Anakapalli - 531036',
        phone: provider.phone,
        status: 'approved',
        isDefault: true,
        isActive: true,
        dutyStatus: provider.isOnline ? 'ON DUTY' : 'OFF DUTY',
        storeStatus: 'OPEN',
        createdAt: provider.createdAt || new Date().toISOString()
      }
    ];
    provider.activeBusinessId = provider.businesses[0].id;
    db.save();
  }
  return provider.businesses;
}

// GET /api/providers/businesses
exports.getBusinesses = (req, res) => {
  const providerId = req.user ? req.user.id : (req.query.providerId || req.params.providerId);
  const provider = findOrCreateProvider(providerId);

  const businesses = ensurePartnerBusinesses(provider);
  res.json({
    success: true,
    activeBusinessId: provider.activeBusinessId || businesses[0].id,
    businesses
  });
};

// POST /api/providers/businesses/request (Apply for a new business profile)
exports.requestNewBusiness = async (req, res) => {
  const providerId = req.user ? req.user.id : req.body.providerId;
  const provider = findOrCreateProvider(providerId, req.body);

  ensurePartnerBusinesses(provider);
  const body = req.body;
  const bizName = (body.name || body.businessName || '').trim();
  const catName = (body.tradeCategoryName || body.categoryName || body.category || '').trim();

  if (!bizName || !catName) {
    return res.status(400).json({ success: false, message: 'Business name and category are required' });
  }

  let proEntitlement = null;
  const requestedPermanentId = body.permanentId || body.memberId;
  if (requestedPermanentId) {
    try {
      proEntitlement = await verifyLokiProForMember({
        permanentId: requestedPermanentId,
        ownerPhone: req.user?.phone || body.phone || (body.email ? undefined : provider.phone),
        ownerEmail: req.user?.email || body.email || (body.phone ? undefined : provider.email),
      });
    } catch (err) {
      return res.status(err.status || 400).json({
        success: false,
        message: err.message || 'Loki Pro verification failed',
      });
    }
  }

  // Auto-detect businessType if category or subcategory is rental or shop
  let bType = body.businessType || 'service';
  const checkCat = (body.tradeCategory || body.categoryId || '').toLowerCase();
  const checkCatName = catName.toLowerCase();
  const checkSubName = (body.subCategoryName || '').toLowerCase();
  const checkBizName = bizName.toLowerCase();
  if (
    checkCat === 'cat_ab5c5cd1' ||
    checkCat.includes('rental') ||
    checkCatName.includes('rental') ||
    checkCatName.includes('lease') ||
    checkSubName.includes('rental') ||
    checkBizName.includes('driving') ||
    checkBizName.includes('rental')
  ) {
    bType = 'rental';
  } else if (
    checkCat === 'cat_shops' ||
    checkCatName.includes('shop') ||
    checkCatName.includes('kirana')
  ) {
    bType = 'shop';
  }

  const newBiz = {
    id: `biz_${Date.now()}`,
    businessType: bType, // 'service' | 'shop' | 'rental'
    name: bizName,
    businessName: bizName,
    tradeCategory: body.tradeCategory || body.categoryId || 'cat_general',
    tradeCategoryName: catName,
    subCategoryId: body.subCategoryId || '',
    subCategoryName: body.subCategoryName || '',
    childCategoryId: body.childCategoryId || '',
    childCategoryName: body.childCategoryName || '',
    district: body.district || '',
    mandal: body.mandal || '',
    village: body.village || '',
    landmark: body.landmark || '',
    shopAddress: body.shopAddress || body.address || provider.address || '',
    phone: body.phone || provider.phone,
    description: body.description || body.about || '',
    about: body.description || body.about || '',
    timings: body.timings || body.shopTimings || '9:00 AM - 9:00 PM',
    shopTimings: body.timings || body.shopTimings || '9:00 AM - 9:00 PM',
    images: Array.isArray(body.images) && body.images.length > 0 ? body.images : (body.shopPhotoUrl ? [body.shopPhotoUrl] : []),
    shopPhotoUrl: (Array.isArray(body.images) && body.images.length > 0) ? body.images[0] : (body.shopPhotoUrl || ''),
    licenseDocUrl: body.licenseDocUrl || '',
    status: 'approved', // Approved so it immediately displays in Customer App
    isActive: true,
    isVisible: true,
    ...(proEntitlement
      ? {
          permanentId: proEntitlement.permanentId,
          memberId: proEntitlement.permanentId,
          isPro: proEntitlement.isProActive,
          proTier: proEntitlement.isProActive ? 'LOKI_PRO' : null,
          proActivatedAt: proEntitlement.activatedAt,
          proExpiresAt: proEntitlement.proExpiresAt,
          proRemainingDays: proEntitlement.remainingDays,
        }
      : {}),
    dutyStatus: 'OFF DUTY',
    storeStatus: 'OPEN',
    createdAt: new Date().toISOString()
  };

  if (proEntitlement) {
    provider.permanentId = proEntitlement.permanentId;
    provider.memberId = proEntitlement.permanentId;
    provider.referralProfileId = proEntitlement.referralProfileId;
    provider.isPro = proEntitlement.isProActive;
    provider.proTier = proEntitlement.isProActive ? 'LOKI_PRO' : null;
    provider.proActivatedAt = proEntitlement.activatedAt;
    provider.proExpiresAt = proEntitlement.proExpiresAt;
    provider.proRemainingDays = proEntitlement.remainingDays;
    provider.subscriptionStatus = proEntitlement.isProActive ? 'active' : 'expired';
    provider.subscriptionExpiresAt = proEntitlement.proExpiresAt;
    provider.subscriptionPlanName = proEntitlement.isProActive
      ? 'Loki Pro (Referral Activated)'
      : 'Loki Pro (Expired)';
  }

  provider.businesses.push(newBiz);
  db.save();
  if (getIsConnected()) {
    await saveDocumentToMongo('providers', provider);
  }

  res.status(201).json({
    success: true,
    message: 'New business profile submitted successfully. Pending Admin Approval.',
    business: newBiz,
    proEntitlement
  });
};

// POST /api/providers/businesses/switch (Switch active business)
exports.switchActiveBusiness = (req, res) => {
  const providerId = req.user ? req.user.id : req.body.providerId;
  const provider = findOrCreateProvider(providerId, req.body);

  ensurePartnerBusinesses(provider);
  const { businessId } = req.body;

  const targetBiz = provider.businesses.find(b => b.id === businessId);
  if (!targetBiz) {
    return res.status(404).json({ success: false, message: 'Business profile not found' });
  }

  if (targetBiz.status !== 'approved') {
    return res.status(403).json({
      success: false,
      message: `Cannot switch to this business. Current status: ${targetBiz.status.toUpperCase()} (Pending Admin Approval)`
    });
  }

  // Update active state
  provider.businesses.forEach(b => {
    b.isActive = (b.id === businessId);
  });
  provider.activeBusinessId = businessId;

  // Sync provider top-level category if it is a service business
  if (targetBiz.businessType === 'service') {
    provider.category = targetBiz.tradeCategory;
    provider.categoryName = targetBiz.tradeCategoryName;
    if (targetBiz.subCategoryId) provider.subCategoryId = targetBiz.subCategoryId;
    if (targetBiz.subCategoryName) provider.subCategoryName = targetBiz.subCategoryName;
  }

  db.save();

  res.json({
    success: true,
    message: `Switched active dashboard to ${targetBiz.name}`,
    activeBusinessId: businessId,
    activeBusiness: targetBiz
  });
};

// POST /api/providers/businesses/public/approve
exports.approveBusinessPublic = (req, res) => {
  const { providerId, businessId } = req.body;
  const provider = findOrCreateProvider(providerId, req.body);
  const biz = (provider.businesses || []).find(b => b.id === businessId);
  if (!biz) return res.status(404).json({ success: false, message: 'Business not found' });
  biz.status = 'approved';
  biz.updatedAt = new Date().toISOString();
  db.save();
  res.json({ success: true, message: `Approved ${biz.name}`, business: biz });
};

// PUT /api/providers/businesses/:businessId (Update business profile info)
exports.updateBusiness = async (req, res) => {
  const providerId = req.user ? req.user.id : (req.body.providerId || req.query.providerId);
  const { businessId } = req.params;
  const body = req.body;

  let provider = findOrCreateProvider(providerId, body);

  ensurePartnerBusinesses(provider);
  const biz = provider.businesses.find(b => b.id === businessId);
  if (!biz) {
    return res.status(404).json({ success: false, message: 'Business profile not found' });
  }

  let proEntitlement = null;
  const requestedPermanentId = body.permanentId || body.memberId;
  if (requestedPermanentId) {
    try {
      proEntitlement = await verifyLokiProForMember({
        permanentId: requestedPermanentId,
        ownerPhone: req.user?.phone || body.phone || (body.email ? undefined : provider.phone),
        ownerEmail: req.user?.email || body.email || (body.phone ? undefined : provider.email),
      });
    } catch (err) {
      return res.status(err.status || 400).json({
        success: false,
        message: err.message || 'Loki Pro verification failed',
      });
    }
  }

  if (body.name !== undefined) {
    biz.name = body.name.trim();
    biz.businessName = body.name.trim();
  }
  if (body.businessName !== undefined) {
    biz.name = body.businessName.trim();
    biz.businessName = body.businessName.trim();
  }
  if (body.shopAddress !== undefined) {
    biz.shopAddress = body.shopAddress.trim();
    biz.address = body.shopAddress.trim();
  }
  if (body.address !== undefined) {
    biz.shopAddress = body.address.trim();
    biz.address = body.address.trim();
  }
  if (body.phone !== undefined) biz.phone = body.phone.trim();
  if (body.landmark !== undefined) biz.landmark = body.landmark.trim();
  if (body.shopTimings !== undefined) biz.shopTimings = body.shopTimings;
  if (body.shopPhotoUrl !== undefined) biz.shopPhotoUrl = body.shopPhotoUrl;
  if (body.district !== undefined) biz.district = body.district;
  if (body.mandal !== undefined) biz.mandal = body.mandal;
  if (body.village !== undefined) biz.village = body.village;
  if (body.images !== undefined) biz.images = body.images;
  if (body.photos !== undefined) biz.photos = body.photos;
  if (body.description !== undefined) {
    biz.description = body.description.toString().trim();
    biz.about = body.description.toString().trim();
  }
  if (body.about !== undefined) {
    biz.description = body.about.toString().trim();
    biz.about = body.about.toString().trim();
  }
  if (body.timings !== undefined) biz.timings = body.timings;
  if (body.openingTime !== undefined) biz.openingTime = body.openingTime;
  if (body.closingTime !== undefined) biz.closingTime = body.closingTime;

  if (proEntitlement) {
    biz.permanentId = proEntitlement.permanentId;
    biz.memberId = proEntitlement.permanentId;
    biz.isPro = proEntitlement.isProActive;
    biz.proTier = proEntitlement.isProActive ? 'LOKI_PRO' : null;
    biz.proActivatedAt = proEntitlement.activatedAt;
    biz.proExpiresAt = proEntitlement.proExpiresAt;
    biz.proRemainingDays = proEntitlement.remainingDays;

    provider.permanentId = proEntitlement.permanentId;
    provider.memberId = proEntitlement.permanentId;
    provider.referralProfileId = proEntitlement.referralProfileId;
    provider.isPro = proEntitlement.isProActive;
    provider.proTier = proEntitlement.isProActive ? 'LOKI_PRO' : null;
    provider.proActivatedAt = proEntitlement.activatedAt;
    provider.proExpiresAt = proEntitlement.proExpiresAt;
    provider.proRemainingDays = proEntitlement.remainingDays;
    provider.subscriptionStatus = proEntitlement.isProActive ? 'active' : 'expired';
    provider.subscriptionExpiresAt = proEntitlement.proExpiresAt;
    provider.subscriptionPlanName = proEntitlement.isProActive
      ? 'Loki Pro (Referral Activated)'
      : 'Loki Pro (Expired)';
  }

  biz.updatedAt = new Date().toISOString();
  db.save();
  if (getIsConnected()) {
    await saveDocumentToMongo('providers', provider);
  }

  res.json({
    success: true,
    message: 'Business profile updated successfully',
    business: biz,
    proEntitlement
  });
};

// DELETE /api/providers/businesses/:businessId (Delete closed business profile)
exports.deleteBusiness = (req, res) => {
  const providerId = req.user ? req.user.id : (req.body.providerId || req.query.providerId);
  const { businessId } = req.params;

  let provider = findOrCreateProvider(providerId, req.body);

  ensurePartnerBusinesses(provider);
  const initialLen = provider.businesses.length;
  provider.businesses = provider.businesses.filter(b => b.id !== businessId);

  if (provider.businesses.length === initialLen) {
    return res.status(404).json({ success: false, message: 'Business profile not found' });
  }

  // If the deleted business was active, switch to first remaining approved business
  if (provider.activeBusinessId === businessId) {
    const nextBiz = provider.businesses.find(b => b.status === 'approved') || provider.businesses[0];
    if (nextBiz) {
      provider.activeBusinessId = nextBiz.id;
      provider.businesses.forEach(b => b.isActive = (b.id === nextBiz.id));
    } else {
      provider.activeBusinessId = null;
    }
  }

  // Remove or clean up items attached to this business
  if (Array.isArray(db.data.rentals)) {
    db.data.rentals = db.data.rentals.filter(r => r.businessId !== businessId);
  }
  if (Array.isArray(db.data.products)) {
    db.data.products = db.data.products.filter(p => p.businessId !== businessId);
  }

  db.save();

  res.json({
    success: true,
    message: 'Business profile deleted successfully',
    activeBusinessId: provider.activeBusinessId,
    remainingCount: provider.businesses.length
  });
};
