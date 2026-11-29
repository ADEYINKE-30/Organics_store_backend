import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/requireAdmin.ts';
import { Product, type ProductRecord } from '../models/product.ts';

const router = Router();

interface ProductInput {
  name: string;
  slug: string;
  category: string;
  image: string;
  price: number;
  description: string;
  stock: number;
}

function isProductInput(value: unknown): value is ProductInput {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.name === 'string'
    && candidate.name.trim().length > 0
    && candidate.name.length <= 120
    && typeof candidate.slug === 'string'
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(candidate.slug)
    && candidate.slug.length <= 140
    && typeof candidate.category === 'string'
    && candidate.category.trim().length > 0
    && candidate.category.length <= 80
    && typeof candidate.image === 'string'
    && candidate.image.trim().length > 0
    && candidate.image.length <= 2048
    && typeof candidate.price === 'number'
    && Number.isFinite(candidate.price)
    && candidate.price >= 0
    && typeof candidate.description === 'string'
    && candidate.description.trim().length > 0
    && candidate.description.length <= 2000
    && typeof candidate.stock === 'number'
    && Number.isInteger(candidate.stock)
    && candidate.stock >= 0
  );
}

function toProduct(product: ProductRecord) {
  return {
    id: product._id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    image: product.image,
    price: product.price,
    description: product.description,
    stock: product.stock,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === 11000
  );
}

router.get('/', async (_req, res) => {
  const products = await Product.find().sort({ name: 1, _id: 1 }).lean();
  res.json({ products: products.map((product) => toProduct(product)) });
});

router.get('/:slug', async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).lean();
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: toProduct(product) });
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  if (!isProductInput(req.body)) {
    res.status(400).json({ error: 'Product details are invalid.' });
    return;
  }

  try {
    const product = await Product.create(req.body);
    res.status(201).json({ product: toProduct(product.toObject()) });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ error: 'A product with this slug already exists.' });
      return;
    }
    throw error;
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  if (!isProductInput(req.body)) {
    res.status(400).json({ error: 'Product details are invalid.' });
    return;
  }

  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true },
    );
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: toProduct(product.toObject()) });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ error: 'A product with this slug already exists.' });
      return;
    }
    throw error;
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.status(204).end();
});

export default router;
