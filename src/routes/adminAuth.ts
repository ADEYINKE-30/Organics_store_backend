import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = Router();

router.post('/login', async (req, res) => {
  const body: unknown = req.body;
  if (
    typeof body !== 'object'
    || body === null
    || !('email' in body)
    || typeof body.email !== 'string'
    || !('password' in body)
    || typeof body.password !== 'string'
  ) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, JWT_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !JWT_SECRET || JWT_SECRET.length < 32) {
    res.status(503).json({ error: 'Admin authentication is not configured.' });
    return;
  }

  const passwordMatches = await bcrypt.compare(body.password, ADMIN_PASSWORD_HASH);
  const emailMatches = body.email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();
  if (!emailMatches || !passwordMatches) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const expiresIn = 60 * 60;
  const token = jwt.sign(
    { role: 'admin' },
    JWT_SECRET,
    { subject: 'admin', expiresIn },
  );
  res.json({ token, expiresIn });
});

export default router;
