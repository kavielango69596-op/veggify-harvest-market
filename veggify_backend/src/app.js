import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';
import routes from './routes/index.js';

export const app = express();

app.set('trust proxy', 1); // Render sits behind a proxy (needed for rate limiting & HTTPS URLs)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// CLIENT_URL entries may use * for one subdomain label, e.g. https://veggify-*.vercel.app for Vercel previews
const origins = env.clientUrls.map((u) => (u.includes('*') ? new RegExp(`^${u.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+')}$`) : u));
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || origins.some((o) => (typeof o === 'string' ? o === origin : o.test(origin)))),
  maxAge: 86_400, // let browsers cache preflights instead of an extra round-trip before every authenticated call
}));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.isProd ? 'tiny' : 'dev'));

app.get('/', (_req, res) => res.json({ name: 'Veggify API', status: 'ok' }));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);
