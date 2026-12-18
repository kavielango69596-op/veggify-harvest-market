/**
 * Idempotent seed: syncs the admin account from env and ensures the starter categories.
 * Run with: npm run seed
 */
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { Category } from './models/Catalog.js';
import { User } from './models/User.js';
import { slugify } from './utils/helpers.js';

const CATEGORIES = [
  ['Vegetables', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=70'],
  ['Fruits', 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400&q=70'],
  ['Leafy Greens', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&q=70'],
  ['Grains & Millets', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=70'],
  ['Pulses', 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=400&q=70'],
  ['Dairy & Eggs', 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400&q=70'],
  ['Honey & Oils', 'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=400&q=70'],
  ['Spices & Herbs', 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=70'],
];

await connectDB();

// Keep the super admin account in sync with ADMIN_EMAIL / ADMIN_PASSWORD
if (env.admin.email && env.admin.password) {
  const email = env.admin.email.toLowerCase();
  const admin = (await User.findOne({ email })) ?? new User({ email });
  const isNew = admin.isNew;
  Object.assign(admin, { name: admin.name ?? env.admin.name, role: 'admin', isSuperAdmin: true, isActive: true, password: env.admin.password, farm: undefined });
  await admin.save();
  console.log(`✓ Admin ${isNew ? 'created' : 'updated'}: ${email}`);
} else console.warn('! ADMIN_EMAIL / ADMIN_PASSWORD not set — admin not synced');

for (const [name, image] of CATEGORIES) {
  await Category.updateOne({ slug: slugify(name) }, { $setOnInsert: { name, slug: slugify(name), image } }, { upsert: true });
}
console.log(`✓ ${CATEGORIES.length} categories ensured`);

await mongoose.disconnect();
