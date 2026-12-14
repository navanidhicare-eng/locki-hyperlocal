import mongoose, { Schema, Model, Types } from 'mongoose';

export interface IBusinessListing {
  _id: Types.ObjectId;
  profileId: Types.ObjectId;
  lokiProviderId: string;
  lokiBusinessId: string;
  businessName: string;
  businessType: 'shop' | 'service' | 'rental' | 'education' | 'jobs';
  categoryId: string;
  categoryName: string;
  subCategoryId: string;
  subCategoryName: string;
  phone: string;
  district: string;
  mandal: string;
  village: string;
  address: string;
  timings: string;
  description: string;
  isActive: boolean;
  isVisible: boolean;
  status: 'PENDING_ACTIVATION' | 'ACTIVE';
  activatedAt?: Date | null;
  createdAt?: Date;
}

const BusinessListingSchema = new Schema<IBusinessListing>(
  {
    profileId: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', required: true, index: true },
    lokiProviderId: { type: String, required: true, index: true },
    lokiBusinessId: { type: String, required: true, unique: true },
    businessName: { type: String, required: true },
    businessType: { type: String, required: true },
    categoryId: { type: String, required: true, index: true },
    categoryName: { type: String, required: true },
    subCategoryId: { type: String, default: '' },
    subCategoryName: { type: String, default: '' },
    phone: { type: String, required: true },
    district: { type: String, default: 'Anakapalli' },
    mandal: { type: String, default: 'Chodavaram' },
    village: { type: String, default: '' },
    address: { type: String, required: true },
    timings: { type: String, default: '9:00 AM to 9:00 PM' },
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: false, index: true },
    isVisible: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['PENDING_ACTIVATION', 'ACTIVE'],
      default: 'PENDING_ACTIVATION',
      index: true,
    },
    activatedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'business_listings' }
);

export const BusinessListingModel: Model<IBusinessListing> =
  mongoose.models.BusinessListing ||
  mongoose.model<IBusinessListing>('BusinessListing', BusinessListingSchema);
