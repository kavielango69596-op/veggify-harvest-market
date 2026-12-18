// In production CLIENT_URL is required too: without it CORS would silently block the deployed frontend
const required = ['MONGODB_URI', 'JWT_SECRET', ...(process.env.NODE_ENV === 'production' ? ['CLIENT_URL'] : [])];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error(`Missing required env vars: ${missing.join(', ')}`);

const e = process.env;
const port = Number(e.PORT) || 5000;
const clientUrls = (e.CLIENT_URL || 'http://localhost:5173').split(',').map((u) => u.trim().replace(/\/$/, ''));

export const env = {
  isProd: e.NODE_ENV === 'production',
  port,
  clientUrls,
  clientUrl: clientUrls.find((u) => !u.includes('*')) ?? 'http://localhost:5173', // used in email links
  // Render injects RENDER_EXTERNAL_URL automatically
  serverUrl: (e.SERVER_URL || e.RENDER_EXTERNAL_URL || `http://localhost:${port}`).replace(/\/$/, ''),
  jwtSecret: e.JWT_SECRET,
  jwtExpiresIn: e.JWT_EXPIRES_IN || '7d',
  mongoUri: e.MONGODB_URI,
  firebaseProjectId: e.FIREBASE_PROJECT_ID,
  brevo: { apiKey: e.BREVO_API_KEY, senderEmail: e.BREVO_SENDER_EMAIL, senderName: e.BREVO_SENDER_NAME || 'Veggify' },
  admin: { name: e.ADMIN_NAME || 'Veggify Admin', email: e.ADMIN_EMAIL, password: e.ADMIN_PASSWORD },
  cloudinary: {
    enabled: Boolean(e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET),
    cloudName: e.CLOUDINARY_CLOUD_NAME, apiKey: e.CLOUDINARY_API_KEY, apiSecret: e.CLOUDINARY_API_SECRET,
  },
};
