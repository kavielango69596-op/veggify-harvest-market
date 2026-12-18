<div align="center">

# 🥬 Veggify

### Farm-to-door marketplace where farmers sell directly to customers, with no middlemen.

**[🌐 Live Demo](https://veggify-harvest-market.vercel.app/)** &nbsp;·&nbsp; React 19 · TypeScript · Node 22 · Express 5 · MongoDB

<br>

<img src="docs/screenshots/home.png" alt="Veggify home page" width="100%">

</div>

<br>

## The idea in 30 seconds

Local farmers grow great produce but lose most of the price to middlemen. **Veggify** lets a farmer list harvest-dated produce, gets the farm verified by an admin, and delivers straight to the customer.

This is a full production system, not a UI demo: **three role-based apps** (Customer, Farmer, Admin) share one backend with **73 secured REST endpoints**. It runs live on Vercel + Render + MongoDB Atlas.

<br>

## One platform, three experiences

| 🛒 Customer | 🌾 Farmer | 🛡️ Admin |
|---|---|---|
| Browse, search and filter by category, price, location, organic, seasonal or on offer | Register a farm and submit it for verification | Dashboard with revenue charts and live marketplace stats |
| Product pages with harvest date, origin and farm rating | Add and edit products with image upload | Verify or reject farms, with the reason emailed to the farmer |
| Basket, saved addresses, Cash on Delivery or online payment | Manage orders through every stage up to delivery | Approve every new or edited product before it goes live |
| Live order timeline, cancellation and refunds | Earnings and transaction history | Handle complaints, refunds and payments |
| Wishlist, reviews (delivered orders only), complaints | Customer reviews of the farm and products | Reports: product, farmer and order analytics |
| Email + Google sign-in, in-app notifications | Stock control and an availability toggle | **Admin team with permission scopes**, run by a super admin |

<br>

## A look inside

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/shop.png" alt="Shop with filters"><p align="center"><b>Shop</b>: filters for category, price, location, organic and offers</p></td>
    <td width="50%"><img src="docs/screenshots/product.png" alt="Product detail"><p align="center"><b>Product</b>: harvest date, stock, origin and farm rating</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/admin-dashboard.png" alt="Admin dashboard"><p align="center"><b>Admin dashboard</b>: approvals queue, revenue, live counts</p></td>
    <td width="50%"><img src="docs/screenshots/admin-reports.png" alt="Admin reports"><p align="center"><b>Reports</b>: monthly revenue, order pipeline, top farmers</p></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Mobile home" width="230">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/mobile-shop.png" alt="Mobile shop" width="230">
  <br><b>Mobile-first</b>, with a native-style bottom navigation bar
</p>

<br>

## How an order flows

One basket with items from three farms becomes **three separate orders**, one per farmer. Each farmer then fulfils their own order.

```mermaid
flowchart LR
    A([🛒 Basket]) -->|checkout| B{Split by farmer}
    B --> P[Placed]
    P --> AC[Accepted] --> PR[Preparing] --> OD[Out for delivery] --> D([✅ Delivered])
    P -. customer cancels / farmer rejects .-> C([❌ Cancelled])
    AC -. customer cancels .-> C
    C -. if paid online .-> R[Refund requested] --> RA{Admin}
    RA --> RF([💸 Refunded])
    RA --> RD([Declined])
    D --> RV[⭐ Review unlocked]
```

<br>

## Engineering highlights

The hard problems, and how I solved them:

| Problem | Solution |
|---|---|
| **Overselling**: two customers buying the last item at the same moment | Stock is reserved with **atomic conditional updates** in MongoDB, so stock can never go below zero. Cancelling or rejecting an order puts the stock back. |
| **Price tampering**: a user edits prices in the browser | The client sends only product IDs and quantities. The **server recalculates** every price, discount and total. |
| **Fake or unchecked sellers** | Only **verified, active farmers** can list products. Every new *or edited* listing waits for admin approval before going public. |
| **One admin shouldn't control everything** | **Permission-scoped admin roles** (users, farmers, products, orders, payments, reports…). A super admin manages the team. Every route is guarded on the server. |
| **Brute-force login** | bcrypt (12 rounds), **5 failed logins lock the account for 15 minutes**, rate-limited auth routes. Changing a password signs out every other session. |
| **Google sign-in without a service account** | Firebase ID tokens are **verified against Google's public keys** with `jose`, with no admin SDK and no secret file. |
| **Free hosting sleeps after 15 min idle** | The frontend **pings the API as soon as the page opens**, shows a "Waking up the server…" notice, and never logs a user out just because the server was slow. |
| **Fake reviews** | Reviews are allowed only on **delivered** orders, once per product and once per farmer. |
| **Bad input reaching the database** | Every request body is validated with **Zod schemas** before it reaches a controller. Helmet, CORS allow-list, request compression. |

<br>

## Tech stack

```
Frontend   React 19 · TypeScript · Vite · Tailwind CSS v4 · TanStack Query · React Router 7
           React Hook Form + Zod · Motion (animations) · Recharts · Axios · Firebase Auth

Backend    Node.js 22 · Express 5 · MongoDB Atlas + Mongoose · JWT (jose) · bcrypt · Zod
           Helmet · express-rate-limit · Multer · Cloudinary (images) · Brevo (email)

Hosting    Vercel (frontend) · Render (API + health checks) · MongoDB Atlas (Mumbai)
```

<br>

## Architecture

```mermaid
flowchart LR
    U((User)) --> FE[React SPA<br/>Vercel]
    FE -- REST + JWT --> API[Express API<br/>Render]
    FE -. Google sign-in .-> FB[Firebase Auth]
    API -- verify ID token --> FB
    API --> DB[(MongoDB Atlas)]
    API --> CL[Cloudinary<br/>images]
    API --> BR[Brevo<br/>emails]
```

<details>
<summary><b>📁 Project structure</b></summary>

```
VEGGIFY/
├── veggify_backend/
│   └── src/
│       ├── config/        env validation + DB connection
│       ├── models/        User · Catalog (Category/Product/Review) · Order (Order/Transaction/Complaint/Notification)
│       ├── routes/        all 73 endpoints, each with its auth guard + validator
│       ├── controllers/   auth · catalog · account · orders · farmer · admin
│       ├── services/      order logic · stats · storage · email templates · notifications
│       ├── middleware/    JWT + role/permission guards · validation · uploads · errors
│       └── validators/    Zod request schemas
│
└── veggify_frontend/
    └── src/
        ├── pages/         35 pages: store · auth · account · farmer · admin
        ├── components/    ui kit · layouts · product · order timeline · charts
        ├── services/      one API module per domain
        ├── context/       auth · cart · confirm dialogs
        ├── hooks/         useApiMutation · useWishlist · useDebounce
        └── types/         shared domain types (the API contract)
```

</details>

<details>
<summary><b>📧 Automated emails</b></summary>

| Email | Sent when |
|---|---|
| Welcome | A customer or farmer registers |
| Password reset | Forgot password (the link is valid for 30 minutes) |
| Order confirmed / New order | A customer places an order (one email to the customer, one to the farmer) |
| Order cancelled | An order is cancelled or rejected |
| Farm verification result | An admin approves or rejects a farm |
| Refund update | An admin approves or declines a refund |

Every email also creates an in-app notification.

</details>

<br>

## Run it locally

**Prerequisites:** Node.js 22+, a MongoDB Atlas connection string

```bash
git clone https://github.com/kavielango69596-op/veggify-harvest-market.git
cd veggify-harvest-market

# Backend: http://localhost:5000/api
cd veggify_backend
cp .env.example .env        # fill in MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run seed                # creates the admin account + starter categories (safe to re-run)
npm run dev

# Frontend: http://localhost:5173 (in a second terminal)
cd veggify_frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api + Firebase keys
npm install
npm run dev
```

Every environment variable is documented in each folder's `.env.example`. Cloudinary and Brevo are optional locally: without Cloudinary, images are stored in MongoDB, and without Brevo, emails are skipped.

<br>

## Deployment

| Part | Platform | Key settings |
|---|---|---|
| API | **Render** | Root `veggify_backend` · build `npm ci` · start `npm start` · health check `/api/health` |
| Web app | **Vercel** | Root `veggify_frontend` · Vite preset · `VITE_API_URL` = Render URL + `/api` |
| Database | **MongoDB Atlas** | Network access `0.0.0.0/0` (Render's free plan has no fixed IP) |

A push to `main` redeploys both automatically.

<br>

<div align="center">

**Built from scratch by [@kavielango69596-op](https://github.com/kavielango69596-op)**

If this project interests you, I'd be happy to walk you through the code. ⭐

</div>
