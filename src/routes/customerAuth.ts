import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.ts';

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function publicCustomer(user: {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    deliveryAddress: user.deliveryAddress,
    city: user.city,
    postalCode: user.postalCode,
  };
}

function issueCustomerToken(userId: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }
  return jwt.sign({ role: 'customer' }, secret, { subject: userId, expiresIn: '1h' });
}

router.post('/register', async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || typeof body.name !== 'string'
    || body.name.trim().length < 2
    || body.name.trim().length > 120
    || typeof body.email !== 'string'
    || !emailPattern.test(body.email.trim())
    || typeof body.password !== 'string'
    || body.password.length < 12
    || body.password.length > 128
  ) {
    res.status(400).json({
      error: 'Provide a name, valid email, and password between 12 and 128 characters.',
    });
    return;
  }

  const { ADMIN_EMAIL, JWT_SECRET } = process.env;
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    res.status(503).json({ error: 'Customer authentication is not configured.' });
    return;
  }

  const email = body.email.trim().toLowerCase();
  if (ADMIN_EMAIL && email === ADMIN_EMAIL.trim().toLowerCase()) {
    res.status(409).json({ error: 'This email cannot be registered as a customer.' });
    return;
  }

  try {
    const user = await User.create({
      name: body.name.trim(),
      email,
      passwordHash: await bcrypt.hash(body.password, 12),
    });
    res.status(201).json({
      token: issueCustomerToken(user._id.toString()),
      customer: publicCustomer(user),
    });
  } catch (error) {
    if (
      typeof error === 'object'
      && error !== null
      && 'code' in error
      && error.code === 11000
    ) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    throw error;
  }
});

router.post('/login', async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || typeof body.email !== 'string'
    || typeof body.password !== 'string'
  ) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const { JWT_SECRET } = process.env;
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    res.status(503).json({ error: 'Customer authentication is not configured.' });
    return;
  }

  const user = await User.findOne({ email: body.email.trim().toLowerCase() })
    .select('+passwordHash');
  if (
    !user
    || user.status !== 'active'
    || !await bcrypt.compare(body.password, user.passwordHash)
  ) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  res.json({
    token: issueCustomerToken(user._id.toString()),
    customer: publicCustomer(user),
  });
});

export default router;
