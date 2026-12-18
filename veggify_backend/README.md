# Veggify — Backend API

Node 22 · Express 5 · MongoDB Atlas (Mongoose) · JWT · Firebase Google sign-in · Brevo email · Cloudinary

## Run locally
```bash
npm install
npm run seed     # creates the admin account + starter categories (safe to re-run)
npm run dev      # http://localhost:5000/api
```
Environment variables are documented in `.env.example`. `.env` is git-ignored.

## Structure
```
src/
  server.js            boot: DB connection + HTTP server
  app.js               security (helmet, CORS, rate limiting), routes, errors
  config/              env + MongoDB connection
  models/              User, Catalog (Category/Product/Review), Order (Order/Transaction/Complaint/Notification/Image)
  routes/index.js      every endpoint with its auth guard + validator
  controllers/         auth, catalog (public), account (customer), orders, farmer, admin
  services/            orders, stats, products, storage, email + templates, notify
  validators/          zod request schemas
  middleware/          auth (JWT + roles), validate, upload, error
```

## Security & business rules
- Passwords hashed with bcrypt (12 rounds). JWT bearer auth. Role guards on every protected route.
- Google sign-in: the frontend gets a Firebase ID token, and the API verifies it against Google's public keys (no service account needed).
- Only verified, active farmers can list products. New and edited listings need admin approval.
- The marketplace shows only approved, available products from verified farmers.
- Checkout prices, discounts and totals are computed on the server. Stock is reserved atomically, so customers can never buy more than what's in stock.
- One basket becomes one order per farmer. Cancelling or rejecting an order restores stock. Paid online orders move to `refund_requested` for an admin to process.
- Reviews are allowed only for delivered orders, once per product and once per farmer.
- Online payment is confirmed by the customer at checkout ("Pay ₹X"), so online orders are created as paid with a `VPAY-…` reference.
- Sign-in is role-aware (Customer / Farmer tabs; admins can sign in from either). Google sign-in has separate sign-in and sign-up modes.
- Strong passwords are required. 5 failed logins lock the account for 15 minutes. A password change or reset signs out all other sessions.

## Emails sent through Brevo
| Email | Sent to | When |
|---|---|---|
| Welcome | New customer / farmer | Registration (email or Google) |
| Password reset | User | Forgot password (link valid 30 min) |
| Order confirmed | Customer | Order placed |
| New order | Farmer | Customer places an order with their farm |
| Order cancelled | Customer (always) · Farmer (when the customer cancels) | Order cancelled or rejected |
| Farm verification result | Farmer | Admin approves / rejects the farm |
| Refund update | Customer | Admin approves / declines a refund |

Everything else (order accepted / preparing / out for delivery / delivered, product review, complaint and account status updates) is an in-app notification only. Every email also creates an in-app notification; sign-up rejects email domains that cannot receive mail. If Brevo is not configured, emails are skipped and nothing breaks.

## Deploy on Render (free)
1. Push the repo to GitHub, then in Render choose **New → Blueprint** (uses `render.yaml`: free plan, Singapore region next to the Atlas cluster in Mumbai, health check `/api/health`). You can also create a Web Service manually with root `veggify_backend`, build `npm ci`, start `npm start`, health check path `/api/health`.
2. Fill in the env vars marked *sync: false* (same values as your local `.env`, including the Cloudinary keys). Set `CLIENT_URL` to your Vercel URL, e.g. `https://veggify.vercel.app` — the server refuses to start in production without it. Add `https://veggify-*.vercel.app` (comma-separated) if Vercel preview deployments should work too.
3. MongoDB Atlas → Network Access → allow `0.0.0.0/0` (Render free has no static IP).
4. Seeding: not needed if you point Render at the database you already use locally. For a fresh database, run `npm run seed` **from your own machine** with that database's `MONGODB_URI` and `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` (Render's free plan has no Shell). The seed sets the admin's password to `ADMIN_PASSWORD` and ensures the starter categories.
5. Firebase console → Authentication → Settings → **Authorized domains** → add your Vercel domain.
6. Brevo → **Senders** → verify the address you put in `BREVO_SENDER_EMAIL`.
7. Check `https://<service>.onrender.com/api/health` → `{"status":"ok","db":"connected"}`.

Free instances sleep after ~15 minutes idle; the first request after that takes up to about a minute. The frontend starts waking the API as soon as the page opens and shows a "Waking up the server…" notice meanwhile.
Images: set the Cloudinary keys for production. Without them, images are stored in MongoDB and served from `/api/images/:id`, which works but uses Atlas storage.
