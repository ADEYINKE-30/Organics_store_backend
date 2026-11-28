import 'dotenv/config';
import mongoose from 'mongoose';
import { catalogProducts } from '../../FOOD_store/src/data/homeData.ts';
import { connectDatabase } from '../src/config/database.ts';
import { Product } from '../src/models/product.ts';

async function seedCatalog(): Promise<void> {
  await connectDatabase();
  const result = await Product.bulkWrite(catalogProducts.map((product) => ({
    updateOne: {
      filter: { _id: product.id },
      update: {
        $setOnInsert: {
          _id: product.id,
          name: product.name,
          slug: product.slug,
          category: product.category,
          image: product.image,
          price: product.price,
          description: product.description,
          stock: product.stock,
        },
      },
      upsert: true,
    },
  })));
  console.log(`Seeded ${result.upsertedCount} new products; existing products were left unchanged.`);
}

seedCatalog()
  .catch((error: unknown) => {
    console.error('Failed to seed the product catalog:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
