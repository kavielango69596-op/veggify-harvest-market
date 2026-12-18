# Veggify — Frontend

Farmer-to-customer marketplace. React 19 + TypeScript + Vite + Tailwind CSS v4.

## Stack
| Concern | Library |
|---|---|
| Routing (lazy, role-guarded) | react-router-dom |
| Server state, caching, loading/error states | @tanstack/react-query |
| Auth / cart / confirm dialogs | React Context |
| HTTP | axios (JWT bearer interceptor) |
| Forms + validation | react-hook-form + zod |
| Animation | motion |
| Charts | recharts (loaded only on dashboards) |
| Toasts / icons | sonner / lucide-react |

## Run locally
```bash
cp .env.example .env      # set VITE_API_URL
npm install
npm run dev               # http://localhost:5173
npm run build             # type-check + production build to dist/
```

## Deploy to Vercel
1. Import the repo, set **Root Directory** to `veggify_frontend` (framework preset: Vite).
2. Add the env vars from `.env`: `VITE_API_URL=https://<your-render-service>.onrender.com/api` and the four `VITE_FIREBASE_*` values. The production build fails on purpose if `VITE_API_URL` is missing, so the site can never silently call `localhost`. Env vars are baked in at build time: after changing one, redeploy.
3. Deploy. `vercel.json` rewrites all routes to `index.html` for client-side routing, caches the hashed `/assets` files for a year, and adds basic security headers.
4. On Render, set `CLIENT_URL` to the Vercel URL (CORS + email links). In Firebase → Authentication → Authorized domains, add the Vercel domain.

> Render's free plan sleeps when idle, so the first request can take up to about a minute. The app pings the API as soon as it opens, waits up to 75 s per request, shows a "Waking up the server…" notice, and never signs anyone out just because the server was slow. Tabs left open across a redeploy reload themselves once to pick up the new build.

## Folder structure
```
src/
  types/          domain types = API contract
  lib/            api client, utils, constants, validation, firebase (Google sign-in)
  services/       one module per API domain (auth, catalog, orders, account, farmer, admin)
  context/        AuthContext, CartContext, ConfirmContext
  hooks/          useApiMutation, useWishlist, useDebounce
  components/
    ui/           Button, Field, Display, Feedback, Modal, Table, ImageUploader
    layout/       Store / Auth / Account / Dashboard layouts, Navbar, Footer, ProtectedRoute
    product/      ProductCard, ProductForm (shared farmer/admin)
    order/        OrderDetailView (shared by all roles), timeline, review/complaint dialogs
    common/       forms, charts, reviews, reveal animation
  pages/          store, auth, account (customer), farmer, admin, shared
```

## Business rules reflected in the UI
- One checkout is **split into one order per farmer**; the backend recalculates prices, validates stock and returns the created orders.
- Delivery is free (no delivery fee). Discounts are per product (`discountPercent`).
- The cart lives in `localStorage`; the quantity is capped at the product's stock. The server is the source of truth at checkout.
- Farmers can add products only when `farm.verificationStatus === 'approved'`. New and edited products start as `pending` until an admin approves them.
- Farmer order flow: `placed → accepted → preparing → out_for_delivery → delivered`. Rejecting an order means setting it to `cancelled` with a note.
- Customers can cancel orders in `placed` or `accepted`. Cancelling a paid online order should set the payment to `refund_requested`, which an admin approves or rejects.
- Reviews are offered only on delivered orders: per item (`item.reviewed`) and per farmer (`order.farmerReviewed`).

## API contract (base: `VITE_API_URL`, JSON, `Authorization: Bearer <jwt>`)
Error responses should be `{ "message": string }`. A `401` logs the user out. Types live in `src/types/index.ts`. Paginated responses are `{ items, total, page, pages }`.

**Auth**
| Method | Path | Body → Response |
|---|---|---|
| POST | /auth/register | `{name,email,phone,password,role:'customer'\|'farmer'}` → `{token,user}` |
| POST | /auth/google | `{idToken, role, mode:'login'\|'register'}` (Firebase ID token) → `{token,user}` |
| POST | /auth/login | `{email,password,role}` → `{token,user}` (admins pass any role) |
| GET | /auth/me | → `User` |
| POST | /auth/forgot-password | `{email}` → `{message}` (emails link to `/reset-password/:token`) |
| POST | /auth/reset-password/:token | `{password}` → `{message}` |
| PUT | /auth/password | `{currentPassword,newPassword}` → `{message, token}` |

**Catalog (public)**
| Method | Path | Notes |
|---|---|---|
| GET | /products | query: `search, category, minPrice, maxPrice, location, organic, seasonal, offers, farmer, sort(newest\|popular\|rating\|price_asc\|price_desc), page, limit` → `Paginated<Product>`. Only approved and available products from approved farmers. |
| GET | /products/:id | → `Product` |
| GET | /products/:id/reviews | → `Review[]` |
| GET | /categories | → `Category[]` (with `productCount`) |
| GET | /farmers | query: `city, limit` → `FarmerSummary[]` (approved only) |
| GET | /farmers/:id · /farmers/:id/reviews | → `FarmerSummary` · `Review[]` |

**Customer** (role: customer)
| Method | Path | Notes |
|---|---|---|
| PUT | /users/me | multipart `name, phone, avatar?` → `User` (any role) |
| POST/PUT/DELETE | /users/me/addresses[/:id] | `Address` body → updated `User` |
| GET · POST · DELETE | /wishlist · /wishlist/:productId | → `Product[]` |
| POST | /orders | `{items:[{product,quantity}], addressId, paymentMethod:'cod'\|'online'}` → `{orders: Order[]}` (online = confirmed & paid at checkout) |
| GET | /orders?status= | `status`: `active` \| `delivered` \| `cancelled` \| empty → `Order[]` |
| GET | /orders/:id | owner customer, owning farmer, or admin → `Order` |
| PATCH | /orders/:id/cancel | `{reason}` |
| POST | /reviews | `{targetType:'product'\|'farmer', target, order, rating, comment}` |
| GET · POST | /complaints | `{order, subject, message}` |

**Any signed-in user:** `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`. The `link` field is a role-appropriate frontend path, e.g. `/account/orders/:id` or `/farmer/orders/:id`.

**Farmer** (role: farmer)
| Method | Path | Notes |
|---|---|---|
| PUT | /users/me/farm | farm fields → `User`. Sets status to `pending` unless already approved. |
| GET | /farmer/stats | → `FarmerStats` |
| GET/POST | /farmer/products | POST multipart: fields + `existingImages` (JSON) + `images[]` files (Cloudinary) |
| GET/PUT/DELETE | /farmer/products/:id | own products only |
| PATCH | /farmer/products/:id/availability | `{isAvailable}` |
| GET | /farmer/orders?status= | → `Order[]` |
| PATCH | /farmer/orders/:id/status | `{status, note?}` — enforce valid transitions |
| GET | /farmer/transactions · /farmer/reviews | → `Transaction[]` · `Review[]` |

**Admin** (role: admin)
| Method | Path | Notes |
|---|---|---|
| GET | /admin/stats · /admin/reports | → `AdminStats` · `AdminReports` |
| GET | /admin/users | query `role, status (farm verification), search, page` → `Paginated<User>` |
| GET | /admin/users/:id | → `User & {stats}` |
| PATCH | /admin/users/:id/status | `{isActive}` |
| PATCH | /admin/farmers/:id/verification | `{status:'approved'\|'rejected', reason?}` |
| GET | /admin/products | query `status, search, farmer, page` → `Paginated<Product>` |
| GET/PUT/DELETE | /admin/products/:id | PUT multipart, same as farmer |
| PATCH | /admin/products/:id/status | `{status, reason?}` |
| GET | /admin/orders | query `status, search, page` → `Paginated<Order>` |
| GET · PATCH | /admin/complaints[/:id] | PATCH `{status, adminNote}` |
| GET | /admin/payments | query `status, page` → `Paginated<Transaction>` |
| PATCH | /admin/payments/:id/refund | `{action:'approve'\|'reject'}` |
| POST/PUT/DELETE | /categories[/:id] | multipart `name, image?, removeImage?` |

Admin accounts are not self-registered. Seed them in the backend.
