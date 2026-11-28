import { randomUUID } from 'node:crypto';
import mongoose, { Schema } from 'mongoose';

export interface ProductRecord {
  _id: string;
  name: string;
  slug: string;
  category: string;
  image: string;
  price: number;
  description: string;
  stock: number;
}

const productSchema = new Schema<ProductRecord>({
  _id: { type: String, default: () => String(randomUUID()) },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, trim: true, maxlength: 140 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  image: { type: String, required: true, trim: true, maxlength: 2048 },
  price: { type: Number, required: true, min: 0 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
}, {
  versionKey: false,
});

productSchema.index({ slug: 1 }, { unique: true });

export const Product = mongoose.model<ProductRecord>('Product', productSchema);
