import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1']);

export async function connectDatabase(): Promise<void> {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is required to start the API.');
  }

  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB.');
}
