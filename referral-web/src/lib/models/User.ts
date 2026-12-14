import mongoose, { Schema, Model } from 'mongoose';

export interface ILokiUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  passwordHash?: string;
  role: string;
  walletBalance?: number;
  createdAt?: string;
}

const UserSchema = new Schema<ILokiUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    email: { type: String },
    passwordHash: { type: String },
    role: { type: String, default: 'customer' },
    walletBalance: { type: Number, default: 0 },
  },
  { strict: false, timestamps: true, collection: 'users' }
);

export const UserModel: Model<ILokiUser> =
  mongoose.models.User || mongoose.model<ILokiUser>('User', UserSchema);
