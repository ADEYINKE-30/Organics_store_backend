# Food Store API

TypeScript Express and MongoDB API for the Food Store application. It exposes a
public product catalog and protects product management with an administrator
login.

## Requirements

- Node.js 22.18+
- MongoDB running locally, or a MongoDB connection URI

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, `CLIENT_ORIGIN`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and `JWT_SECRET`.
3. Generate an admin password hash with `npm run hash-admin-password`, then
   paste the printed hash into `ADMIN_PASSWORD_HASH`. Set `JWT_SECRET` to a
   random value of at least 32 characters (for example, generate one with
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
4. The starter catalog lives in the sibling `FOOD_store` frontend folder. Run
   `npm run seed` once to add those products to MongoDB without overwriting
   existing products.
5. Use `npm run dev` for development. For production, run `npm run build` and
   then `npm start`.

The API listens on port `5000` by default. `CLIENT_ORIGIN` accepts a
comma-separated list of frontend origins; set it in the Render environment to
the public frontend origin. The frontend calls `http://localhost:5000` during
development and `https://organics-store-backend.onrender.com` in production by
default. Set `VITE_API_URL` in the frontend environment to override the API
origin.

`GET /api/products` and `GET /api/products/:slug` are public. Product creation,
updates, and deletion require the bearer token returned by
`POST /api/admin/auth/login`. The frontend admin login is at `/admin/login`.
Only catalog operations are connected; cart, checkout, orders, and customer
profiles remain browser-local demo features.

Run `npm test` for the API tests and `npm run typecheck` to check the TypeScript
sources.
