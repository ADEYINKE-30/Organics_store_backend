import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.ts';

export interface AuthenticatedUser {
  userId: string;
  role: 'admin' | 'customer';
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUser;
    }
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const [scheme, token, extra] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token || extra) {
    res.status(401).json({ error: 'Authentication is required.' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'Authentication is not configured.' });
    return;
  }

  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      res.status(401).json({ error: 'A valid access token is required.' });
      return;
    }

    if (payload.sub === 'admin' && payload.role === 'admin') {
      req.auth = { userId: payload.sub, role: 'admin' };
      next();
      return;
    }

    if (payload.role !== 'customer') {
      res.status(401).json({ error: 'A valid access token is required.' });
      return;
    }

    const user = await User.findById(payload.sub).select('_id role status').lean();
    if (!user || user.status !== 'active') {
      res.status(401).json({ error: 'This account is unavailable.' });
      return;
    }

    req.auth = { userId: user._id.toString(), role: 'customer' };
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'A valid access token is required.' });
      return;
    }
    next(error);
    return;
  }

  next();
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication is required.' });
    return;
  }
  if (req.auth.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access is required.' });
    return;
  }
  next();
};

export const requireCustomer: RequestHandler = (req, res, next) => {
  if (!req.auth) {
    res.status(401).json({ error: 'Authentication is required.' });
    return;
  }
  if (req.auth.role !== 'customer') {
    res.status(403).json({ error: 'Customer access is required.' });
    return;
  }
  next();
};
