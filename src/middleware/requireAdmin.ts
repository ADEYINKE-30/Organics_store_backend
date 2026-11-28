import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

export const requireAdmin: RequestHandler = (req, res, next) => {
  const [scheme, token, extra] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token || extra) {
    res.status(401).json({ error: 'Admin authentication is required.' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'Admin authentication is not configured.' });
    return;
  }

  try {
    const payload = jwt.verify(token, secret);
    if (
      typeof payload === 'string'
      || payload.sub !== 'admin'
      || payload.role !== 'admin'
    ) {
      res.status(401).json({ error: 'A valid admin token is required.' });
      return;
    }
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'A valid admin token is required.' });
      return;
    }
    next(error);
    return;
  }

  next();
};
