import mongoose, { Schema, Model, Types } from 'mongoose';

export interface IWithdrawalRequest {
  _id: Types.ObjectId;
  profileId: Types.ObjectId;
  amount: number;
  taxAmount?: number;
  netPayableAmount?: number;
  payoutMethod: string;
  payoutDetails: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  reviewNote?: string;
  createdAt?: Date;
}

const WithdrawalRequestSchema = new Schema<IWithdrawalRequest>(
  {
    profileId: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    taxAmount: { type: Number, default: 0 },
    netPayableAmount: { type: Number, default: 0 },
    payoutMethod: { type: String, default: 'UPI' },
    payoutDetails: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: '' },
  },
  { timestamps: true, collection: 'withdrawal_requests' }
);

export const WithdrawalRequestModel: Model<IWithdrawalRequest> =
  mongoose.models.WithdrawalRequest ||
  mongoose.model<IWithdrawalRequest>('WithdrawalRequest', WithdrawalRequestSchema);
