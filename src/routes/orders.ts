import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth, requireCustomer } from '../middleware/requireAdmin.ts';
import { Order, type OrderRecord } from '../models/order.ts';
import { Product } from '../models/product.ts';
import { User } from '../models/user.ts';

const router = Router();

class OrderRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDeliveryAddress(value: unknown): value is {
  phone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
} {
  return (
    isRecord(value)
    && typeof value.phone === 'string'
    && value.phone.trim().length >= 5
    && value.phone.length <= 40
    && typeof value.deliveryAddress === 'string'
    && value.deliveryAddress.trim().length >= 5
    && value.deliveryAddress.length <= 240
    && typeof value.city === 'string'
    && value.city.trim().length >= 2
    && value.city.length <= 100
    && typeof value.postalCode === 'string'
    && value.postalCode.trim().length >= 2
    && value.postalCode.length <= 24
  );
}

export function serializeOrder(order: OrderRecord & { _id: unknown }) {
  return {
    id: String(order._id),
    placedAt: order.placedAt.toISOString(),
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
    total: order.total,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    phone: order.phone,
    deliveryAddress: order.deliveryAddress,
    city: order.city,
    postalCode: order.postalCode,
  };
}

router.use(requireAuth, requireCustomer);

router.get('/', async (req, res) => {
  const orders = await Order.find({ customerId: req.auth!.userId })
    .sort({ placedAt: -1 })
    .lean();
  res.json({ orders: orders.map((order) => serializeOrder(order)) });
});

router.get('/:id', async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    customerId: req.auth!.userId,
  }).lean();
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: serializeOrder(order) });
});

router.post('/', async (req, res) => {
  if (!isRecord(req.body) || !isDeliveryAddress(req.body.deliveryAddress)) {
    res.status(400).json({ error: 'A complete delivery address is required.' });
    return;
  }

  const session = await mongoose.startSession();
  let orderId: string | undefined;
  try {
    await session.withTransaction(async () => {
      const user = await User.findById(req.auth!.userId).session(session);
      if (!user) throw new OrderRequestError('Customer account not found.', 404);
      if (user.cartItems.length === 0) {
        throw new OrderRequestError('Your cart is empty.', 400);
      }

      const items = [];
      let totalCents = 0;
      for (const line of user.cartItems) {
        const product = await Product.findById(line.productId).session(session);
        if (!product) {
          throw new OrderRequestError('A cart product is no longer available.', 409);
        }

        const stockUpdate = await Product.updateOne(
          { _id: product._id, stock: { $gte: line.quantity } },
          { $inc: { stock: -line.quantity } },
          { session },
        );
        if (stockUpdate.modifiedCount !== 1) {
          throw new OrderRequestError(`${product.name} no longer has enough stock.`, 409);
        }

        items.push({
          productId: product._id,
          name: product.name,
          unitPrice: product.price,
          quantity: line.quantity,
        });
        totalCents += Math.round(product.price * 100) * line.quantity;
      }

      const [order] = await Order.create([{
        customerId: user._id,
        customerName: user.name,
        customerEmail: user.email,
        phone: req.body.deliveryAddress.phone.trim(),
        deliveryAddress: req.body.deliveryAddress.deliveryAddress.trim(),
        city: req.body.deliveryAddress.city.trim(),
        postalCode: req.body.deliveryAddress.postalCode.trim(),
        items,
        total: totalCents / 100,
        paymentMethod: 'cash_on_delivery',
        paymentStatus: 'unpaid',
      }], { session });
      if (!order) throw new Error('Order creation returned no document.');

      user.cartItems = [];
      await user.save({ session });
      orderId = order._id.toString();
    });

    if (!orderId) throw new Error('Order transaction completed without creating an order.');
    const order = await Order.findById(orderId).lean();
    if (!order) throw new Error('Created order could not be reloaded.');
    res.status(201).json({ order: serializeOrder(order) });
  } catch (error) {
    if (error instanceof OrderRequestError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    throw error;
  } finally {
    await session.endSession();
  }
});

export default router;
