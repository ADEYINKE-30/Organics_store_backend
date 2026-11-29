import mongoose, { Schema } from 'mongoose';

export const orderStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export interface OrderItemRecord {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderRecord {
  customerId: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
  items: OrderItemRecord[];
  total: number;
  status: OrderStatus;
  paymentMethod: 'cash_on_delivery';
  paymentStatus: 'unpaid' | 'paid';
  placedAt: Date;
}

const orderSchema = new Schema<OrderRecord>({
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  phone: { type: String, required: true },
  deliveryAddress: { type: String, required: true },
  city: { type: String, required: true },
  postalCode: { type: String, required: true },
  items: {
    type: [{
      _id: false,
      productId: { type: String, required: true },
      name: { type: String, required: true },
      unitPrice: { type: Number, required: true, min: 0 },
      quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    }],
    required: true,
  },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: orderStatuses, default: 'pending', required: true },
  paymentMethod: { type: String, enum: ['cash_on_delivery'], default: 'cash_on_delivery', required: true },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid', required: true },
  placedAt: { type: Date, default: Date.now, required: true },
}, {
  versionKey: false,
});

export const Order = mongoose.model<OrderRecord>('Order', orderSchema);
