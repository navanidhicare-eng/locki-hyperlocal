import mongoose, { Schema, Model, Types } from 'mongoose';

export interface IActivationCode {
  _id: Types.ObjectId;
  code: string;
  generatedBy: Types.ObjectId;
  usedBy?: Types.ObjectId | null;
  isBootstrap: boolean;
  paymentNote?: string;
  amount: number;
  status: 'UNUSED' | 'USED' | 'REVOKED';
  usedAt?: Date | null;
  createdAt?: Date;
}

const ActivationCodeSchema = new Schema<IActivationCode>(
  {
    code: { type: String, required: true, unique: true, index: true },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', required: true, index: true },
    usedBy: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', default: null },
    isBootstrap: { type: Boolean, default: false },
    paymentNote: { type: String, default: '' },
    amount: { type: Number, default: 1000 },
    status: { type: String, enum: ['UNUSED', 'USED', 'REVOKED'], default: 'UNUSED', index: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'activation_codes' }
);

export const ActivationCodeModel: Model<IActivationCode> =
  mongoose.models.ActivationCode ||
  mongoose.model<IActivationCode>('ActivationCode', ActivationCodeSchema);
