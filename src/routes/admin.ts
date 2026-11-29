import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/requireAdmin.ts';
import { orderStatuses, Order, type OrderStatus } from '../models/order.ts';
import { User } from '../models/user.ts';
import { serializeOrder } from './orders.ts';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/orders', async (_req, res) => {
  const orders = await Order.find().sort({ placedAt: -1 }).lean();
  res.json({ orders: orders.map((order) => serializeOrder(order)) });
});

router.patch('/orders/:id/status', async (req, res) => {
  const status: unknown = isRecord(req.body) ? req.body.status : undefined;
  if (!isOrderStatus(status)) {
    res.status(400).json({ error: 'Order status is invalid.' });
    return;
  }

  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true },
  );
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: serializeOrder(order.toObject()) });
});

router.get('/users', async (_req, res) => {
  const users = await User.find().select('name email phone status createdAt').sort({ createdAt: -1 }).lean();
  res.json({
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      createdAt: user.createdAt,
    })),
  });
});

router.patch('/users/:id/status', async (req, res) => {
  const status: unknown = isRecord(req.body) ? req.body.status : undefined;
  if (status !== 'active' && status !== 'disabled') {
    res.status(400).json({ error: 'User status is invalid.' });
    return;
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true },
  );
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      createdAt: user.createdAt?.toISOString() ?? '',
    },
  });
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isOrderStatus(status: unknown): status is OrderStatus {
  return typeof status === 'string' && orderStatuses.some((value) => value === status);
}

export default router;
