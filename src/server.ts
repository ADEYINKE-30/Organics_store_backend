import 'dotenv/config';
import app from './app.ts';
import { connectDatabase } from './config/database.ts';

const port = Number(process.env.PORT || 5000);

async function startServer(): Promise<void> {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  await connectDatabase();

  app.listen(port, () => {
    console.log(`API listening on port ${port}.`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start API:', error);
  process.exitCode = 1;
});
