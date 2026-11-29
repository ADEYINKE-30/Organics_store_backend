import mongoose, { Schema } from 'mongoose';

export interface CartLineRecord {
  productId: string;
  quantity: number;
}

export interface UserRecord {
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
  role: 'customer';
  status: 'active' | 'disabled';
  cartItems: CartLineRecord[];
  wishlistIds: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<UserRecord>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, default: '', trim: true, maxlength: 40 },
  deliveryAddress: { type: String, default: '', trim: true, maxlength: 240 },
  city: { type: String, default: '', trim: true, maxlength: 100 },
  postalCode: { type: String, default: '', trim: true, maxlength: 24 },
  role: { type: String, enum: ['customer'], default: 'customer', required: true },
  status: { type: String, enum: ['active', 'disabled'], default: 'active', required: true },
  cartItems: {
    type: [{
      _id: false,
      productId: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    }],
    default: [],
  },
  wishlistIds: { type: [String], default: [] },
}, {
  timestamps: true,
  versionKey: false,
});

export const User = mongoose.model<UserRecord>('User', userSchema);
