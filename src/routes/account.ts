import { Router } from 'express';
import { requireAuth, requireCustomer } from '../middleware/requireAdmin.ts';
import { Product } from '../models/product.ts';
import { User, type CartLineRecord } from '../models/user.ts';

const router = Router();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function publicAccount(user: {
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

router.use(requireAuth, requireCustomer);

router.get('/', async (req, res) => {
  const user = await User.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ error: 'Customer account not found.' });
    return;
  }
  res.json({
    customer: publicAccount(user),
    cartItems: user.cartItems,
    wishlistIds: user.wishlistIds,
  });
});

router.patch('/', async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || typeof body.name !== 'string'
    || body.name.trim().length < 2
    || body.name.trim().length > 120
    || typeof body.phone !== 'string'
    || body.phone.length > 40
    || typeof body.deliveryAddress !== 'string'
    || body.deliveryAddress.length > 240
    || typeof body.city !== 'string'
    || body.city.length > 100
    || typeof body.postalCode !== 'string'
    || body.postalCode.length > 24
  ) {
    res.status(400).json({ error: 'Profile details are invalid.' });
    return;
  }

  const user = await User.findByIdAndUpdate(
    req.auth!.userId,
    {
      name: body.name.trim(),
      phone: body.phone.trim(),
      deliveryAddress: body.deliveryAddress.trim(),
      city: body.city.trim(),
      postalCode: body.postalCode.trim(),
    },
    { new: true, runValidators: true },
  );
  if (!user) {
    res.status(404).json({ error: 'Customer account not found.' });
    return;
  }
  res.json({ customer: publicAccount(user) });
});

router.put('/cart', async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || !Array.isArray(body.items)
    || body.items.length > 100
    || !body.items.every((item) =>
      isRecord(item)
      && typeof item.productId === 'string'
      && typeof item.quantity === 'number'
      && Number.isInteger(item.quantity)
      && item.quantity >= 1
      && item.quantity <= 99
    )
  ) {
    res.status(400).json({ error: 'Cart details are invalid.' });
    return;
  }

  const items = body.items as CartLineRecord[];
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    res.status(400).json({ error: 'Cart items must not contain duplicates.' });
    return;
  }

  const products = await Product.find({ _id: { $in: items.map((item) => item.productId) } })
    .select('_id stock')
    .lean();
  const byId = new Map(products.map((product) => [product._id.toString(), product]));
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) {
      res.status(404).json({ error: 'A cart product is no longer available.' });
      return;
    }
    if (item.quantity > product.stock) {
      res.status(409).json({ error: 'A cart quantity exceeds current stock.' });
      return;
    }
  }

  const user = await User.findByIdAndUpdate(
    req.auth!.userId,
    { cartItems: items },
    { new: true, runValidators: true },
  );
  if (!user) {
    res.status(404).json({ error: 'Customer account not found.' });
    return;
  }
  res.json({ cartItems: user.cartItems });
});

router.put('/wishlist', async (req, res) => {
  const body: unknown = req.body;
  if (
    !isRecord(body)
    || !Array.isArray(body.productIds)
    || body.productIds.length > 200
    || !body.productIds.every((id) => typeof id === 'string')
  ) {
    res.status(400).json({ error: 'Wishlist details are invalid.' });
    return;
  }

  const productIds = [...new Set(body.productIds as string[])];
  const productCount = await Product.countDocuments({ _id: { $in: productIds } });
  if (productCount !== productIds.length) {
    res.status(404).json({ error: 'A wishlist product is no longer available.' });
    return;
  }

  const user = await User.findByIdAndUpdate(
    req.auth!.userId,
    { wishlistIds: productIds },
    { new: true, runValidators: true },
  );
  if (!user) {
    res.status(404).json({ error: 'Customer account not found.' });
    return;
  }
  res.json({ wishlistIds: user.wishlistIds });
});

router.delete('/wishlist/:productId', async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.auth!.userId,
    { $pull: { wishlistIds: req.params.productId } },
    { new: true },
  );
  if (!user) {
    res.status(404).json({ error: 'Customer account not found.' });
    return;
  }
  res.json({ wishlistIds: user.wishlistIds });
});

export default router;
