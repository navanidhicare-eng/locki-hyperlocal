import mongoose, { Schema, Model, Types } from 'mongoose';

export type WalletTxType =
  | 'CODE_GEN'
  | 'CODE_SALE'
  | 'INSTANT_REF'
  | 'COMMISSION_OUT'
  | 'MONTHLY_BONUS'
  | 'BONUS_OUT'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'ADMIN_BOOTSTRAP'
  | 'WITHDRAWAL'
  | 'WITHDRAWAL_REFUND';

export interface IWalletTransaction {
  _id: Types.ObjectId;
  profileId: Types.ObjectId;
  type: WalletTxType;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  relatedProfileId?: Types.ObjectId | null;
  levelDepth?: number | null;
  referenceId?: string | null;
  idempotencyKey?: string;
  note: string;
  createdAt?: Date;
}

const WalletTransactionSchema = new Schema<IWalletTransaction>(
  {
    profileId: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', required: true, index: true },
    type: {
      type: String,
      enum: [
        'CODE_GEN',
        'CODE_SALE',
        'INSTANT_REF',
        'COMMISSION_OUT',
        'MONTHLY_BONUS',
        'BONUS_OUT',
        'TRANSFER_OUT',
        'TRANSFER_IN',
        'ADMIN_BOOTSTRAP',
        'WITHDRAWAL',
        'WITHDRAWAL_REFUND',
      ],
      required: true,
      index: true,
    },
    direction: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
    amount: { type: Number, required: true, min: 1 },
    balanceBefore: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    relatedProfileId: { type: Schema.Types.ObjectId, ref: 'ReferralProfile', default: null },
    levelDepth: { type: Number, default: null },
    referenceId: { type: String, default: null },
    idempotencyKey: { type: String, unique: true, sparse: true },
    note: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'wallet_transactions' }
);

WalletTransactionSchema.index({ profileId: 1, createdAt: -1 });

export const WalletTransactionModel: Model<IWalletTransaction> =
  mongoose.models.WalletTransaction ||
  mongoose.model<IWalletTransaction>('WalletTransaction', WalletTransactionSchema);
