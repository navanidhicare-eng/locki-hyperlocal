import mongoose, { Schema, Model, Types } from 'mongoose';

export interface IMonthlyBonusPlan {
  _id: Types.ObjectId;
  profileId: Types.ObjectId;
  levelReached: 1 | 2 | 3 | 4 | 5;
  monthlyAmount: number;
  monthsTotal: number;
  monthsPaid: number;
  nextPayoutDate: Date | null;
  lastPayoutAt: Date | null;
  status: 'ACTIVE' | 'COMPLETED' | 'SUPERSEDED';
  unlockedAt: Date;
  supersededAt?: Date | null;
  supersededByLevel?: number | null;
}

const MonthlyBonusPlanSchema = new Schema<IMonthlyBonusPlan>(
  {
    profileId: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', required: true, index: true },
    levelReached: { type: Number, required: true, min: 1, max: 5 },
    monthlyAmount: { type: Number, required: true },
    monthsTotal: { type: Number, default: 12 },
    monthsPaid: { type: Number, default: 0, min: 0, max: 12 },
    nextPayoutDate: { type: Date, default: null, index: true },
    lastPayoutAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'SUPERSEDED'],
      default: 'ACTIVE',
      index: true,
    },
    unlockedAt: { type: Date, required: true },
    supersededAt: { type: Date, default: null },
    supersededByLevel: { type: Number, default: null },
  },
  { timestamps: true, collection: 'monthly_bonus_plans' }
);

// Guarantees each (profileId, levelReached) milestone unlocks at most once
MonthlyBonusPlanSchema.index({ profileId: 1, levelReached: 1 }, { unique: true });

// Guarantees at most one ACTIVE milestone plan exists per partner across all levels (L1-L5)
MonthlyBonusPlanSchema.index(
  { profileId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'ACTIVE' },
    name: 'uniq_active_bonus_per_profile',
  }
);

export const MonthlyBonusPlanModel: Model<IMonthlyBonusPlan> =
  mongoose.models.MonthlyBonusPlan ||
  mongoose.model<IMonthlyBonusPlan>('MonthlyBonusPlan', MonthlyBonusPlanSchema);
