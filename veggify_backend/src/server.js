import mongoose from 'mongoose';
import { app } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

await connectDB();

const server = app.listen(env.port, () => {
  console.log(`✓ Veggify API running on port ${env.port}`);
  console.log(`  Email: ${env.brevo.apiKey && env.brevo.senderEmail ? 'Brevo ✓' : 'disabled (set BREVO_SENDER_EMAIL)'} · Images: ${env.cloudinary.enabled ? 'Cloudinary' : 'MongoDB'}`);
});

// Render sends SIGTERM on every deploy and when a free instance spins down: finish in-flight requests, then close the DB.
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down…`);
  setTimeout(() => process.exit(1), 10_000).unref(); // never hang past Render's grace period
  server.close(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
  server.closeIdleConnections();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
