import mongoose, { Schema, Model } from 'mongoose';

export interface IProviderBusiness {
  id: string;
  businessType: string;
  name: string;
  businessName: string;
  tradeCategory: string;
  tradeCategoryName: string;
  subCategoryId: string;
  subCategoryName: string;
  district: string;
  mandal: string;
  village: string;
  shopAddress: string;
  address: string;
  phone: string;
  description: string;
  about: string;
  timings: string;
  shopTimings: string;
  images: string[];
  shopPhotoUrl: string;
  status: 'pending_activation' | 'approved' | 'rejected';
  isActive: boolean;
  isVisible?: boolean;
  dutyStatus: string;
  storeStatus: string;
  createdAt: string;
  updatedAt?: string;
}

export interface IProvider {
  id: string;
  ownerUserId?: string;
  name: string;
  phone: string;
  email?: string;
  passwordHash?: string;
  role: string;
  category: string;
  categoryName?: string;
  subCategoryId?: string;
  subCategoryName?: string;
  serviceName?: string;
  rating?: number;
  jobsCompleted?: number;
  isOnline: boolean;
  isActive?: boolean;
  isVisible?: boolean;
  kycStatus: string;
  subscriptionStatus: string;
  isProfileComplete?: boolean;
  district?: string;
  mandal?: string;
  village?: string;
  shopName?: string;
  shopAddress?: string;
  address?: string;
  timings?: string;
  description?: string;
  walletBalance?: number;
  currentLocation?: { lat: number; lng: number };
  activeBusinessId?: string;
  businesses?: IProviderBusiness[];
}

const ProviderSchema = new Schema<IProvider>(
  {
    id: { type: String, required: true, unique: true, index: true },
    ownerUserId: { type: String, index: true },
    name: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    role: { type: String, default: 'provider' },
    category: { type: String, index: true },
    categoryName: { type: String },
    subCategoryId: { type: String },
    subCategoryName: { type: String },
    isOnline: { type: Boolean, default: false },
    kycStatus: { type: String, default: 'pending', index: true },
    subscriptionStatus: { type: String, default: 'unpaid', index: true },
    walletBalance: { type: Number, default: 0 },
    currentLocation: {
      lat: { type: Number, default: 17.8286 },
      lng: { type: Number, default: 82.9372 },
    },
    businesses: { type: [Schema.Types.Mixed], default: [] },
  },
  { strict: false, timestamps: true, collection: 'providers' }
);

export const ProviderModel: Model<IProvider> =
  mongoose.models.Provider || mongoose.model<IProvider>('Provider', ProviderSchema);
