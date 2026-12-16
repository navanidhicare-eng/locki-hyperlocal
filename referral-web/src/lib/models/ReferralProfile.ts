import mongoose, { Schema, Model, Types } from 'mongoose';

export interface ILevelCounts {
  l1: number;
  l2: number;
  l3: number;
  l4: number;
  l5: number;
}

export interface INominee {
  name: string;
  relation: string;
  phone: string;
}

export interface IReferralProfile {
  _id: Types.ObjectId;
  lokiUserId: string;
  lokiProviderId?: string | null;
  fullName: string;
  phone: string;
  normalizedPhone: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'super_admin';
  permanentId: string;
  referralCode: string;
  legacyReferralCodes?: string[];
  sponsorId: Types.ObjectId | null;
  ancestors: Types.ObjectId[];
  status: 'INACTIVE' | 'ACTIVE' | 'SUSPENDED';
  walletBalance: number;
  lockVersion: number;
  levelCounts: ILevelCounts;
  maxQualifiedLevel: number;
  nominee?: INominee | null;
  activatedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const ReferralProfileSchema = new Schema<IReferralProfile>(
  {
    lokiUserId: { type: String, required: true, index: true },
    lokiProviderId: { type: String, default: null },
    fullName: { type: String, required: true },
    phone: { type: String, required: true, unique: true, index: true },
    normalizedPhone: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'super_admin'], default: 'user' },
    permanentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      immutable: true,
      uppercase: true,
      trim: true,
    },
    referralCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      immutable: true,
      uppercase: true,
      trim: true,
    },
    legacyReferralCodes: { type: [String], default: [], index: true },
    sponsorId: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', default: null, index: true },
    ancestors: { type: [Schema.Types.ObjectId], default: [], index: true },
    status: {
      type: String,
      enum: ['INACTIVE', 'ACTIVE', 'SUSPENDED'],
      default: 'INACTIVE',
      index: true,
    },
    walletBalance: { type: Number, default: 0, min: 0 },
    lockVersion: { type: Number, default: 0 },
    levelCounts: {
      l1: { type: Number, default: 0 },
      l2: { type: Number, default: 0 },
      l3: { type: Number, default: 0 },
      l4: { type: Number, default: 0 },
      l5: { type: Number, default: 0 },
    },
    maxQualifiedLevel: { type: Number, default: 0, min: 0, max: 5, index: true },
    nominee: {
      type: {
        name: { type: String, trim: true, default: '' },
        relation: { type: String, trim: true, default: '' },
        phone: { type: String, trim: true, default: '' },
      },
      default: null,
    },
    activatedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'referral_profiles' }
);

ReferralProfileSchema.index({ sponsorId: 1, status: 1, maxQualifiedLevel: 1 });

if (
  mongoose.models.ReferralProfile &&
  (!mongoose.models.ReferralProfile.schema.path('permanentId') ||
    !mongoose.models.ReferralProfile.schema.path('legacyReferralCodes') ||
    !mongoose.models.ReferralProfile.schema.path('maxQualifiedLevel') ||
    !mongoose.models.ReferralProfile.schema.path('nominee'))
) {
  mongoose.deleteModel('ReferralProfile');
}

export const ReferralProfileModel: Model<IReferralProfile> =
  mongoose.models.ReferralProfile ||
  mongoose.model<IReferralProfile>('ReferralProfile', ReferralProfileSchema);
