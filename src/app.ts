import 'dotenv/config';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import accountRouter from './routes/account.ts';
import adminRouter from './routes/admin.ts';
import adminAuthRouter from './routes/adminAuth.ts';
import customerAuthRouter from './routes/customerAuth.ts';
import healthRouter from './routes/health.ts';
import ordersRouter from './routes/orders.ts';
import productsRouter from './routes/products.ts';

const app = express();
const defaultOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'https://organicsapp.netlify.app',
];
const configuredOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : defaultOrigins;
const allowedOrigins = [...new Set([...configuredOrigins, 'https://organicsapp.netlify.app'])];

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api/health', healthRouter);
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/auth', customerAuthRouter);
app.use('/api/account', accountRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);
app.use('/api/products', productsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  const status = getErrorStatus(error);

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    error: status >= 500 ? 'Internal server error.' : getErrorMessage(error),
  });
};

app.use(errorHandler);

function getErrorStatus(error: unknown): number {
  if (
    typeof error === 'object'
    && error !== null
    && 'status' in error
    && typeof error.status === 'number'
    && Number.isInteger(error.status)
    && error.status >= 400
    && error.status <= 599
  ) {
    return error.status;
  }

  return 500;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Request failed.';
}

export default app;
