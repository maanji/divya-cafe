# Running the Canteen App Locally (VS Code)

**RC1 update:** this release adds a real payment gateway (PhonePe),
database backups, admin notification sounds, and production
hardening (env-based URLs, compression, image optimization). No UI
or folder structure changes — everything below still applies.

**Database migration path:**
- Fresh install (empty database): run `canteen-backend/schema.sql` —
  it already includes everything through RC1.
- Coming from V2: run `migration_v2_to_v3.sql`, then
  `migration_v3_to_rc1.sql`.
- Coming from V3: run `migration_v3_to_rc1.sql` only.

All migrations are additive — nothing existing gets deleted.

**Frontend config is now environment-based**, not hardcoded. Two
files control the API URL:
- `canteen-frontend/.env.development` — used by `npm run dev`,
  already points at `http://localhost:4000/api`.
- `canteen-frontend/.env.production` — used by `npm run build`. Set
  `VITE_API_BASE` in this file to your deployed backend's URL
  **before** building for Hostinger.

This zip has two folders:

- `canteen-frontend/` — the React app (what customers and staff see)
- `canteen-backend/` — the Express + MySQL API

You'll run both at the same time: backend on port 4000, frontend on
port 5173. Do this once to get set up, then you can just re-run the
`npm run dev` / `npm start` commands each time.

## 0. Install prerequisites (one-time)

- **Node.js** (v18+): https://nodejs.org — installing this also gives you `npm`
- **VS Code**: https://code.visualstudio.com
- **MySQL** running locally. Easiest option on Windows: install
  **XAMPP** (https://www.apachefriends.org) and start MySQL from its
  control panel — it also comes with phpMyAdmin at
  `http://localhost/phpmyadmin` to run the schema. On Mac, `brew
  install mysql` works well too.

## 1. Open the project

In VS Code: **File → Open Folder** → select the unzipped folder
containing both `canteen-frontend` and `canteen-backend`. Open a
terminal in VS Code with `` Ctrl+` `` (backtick) — you'll use two
terminal tabs, one per project.

## 2. Set up the backend

In a VS Code terminal:

```
cd canteen-backend
npm install
copy .env.example .env        (Windows)
cp .env.example .env           (Mac/Linux)
```

Open `.env` and fill in your local MySQL details, e.g.:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=canteen
DB_PORT=3306
JWT_SECRET=any_long_random_string_for_local_testing
CORS_ORIGIN=http://localhost:5173
```

Create the database, then load the schema:

1. In phpMyAdmin (or MySQL Workbench / `mysql` CLI), create a database
   named `canteen`.
2. Open `schema.sql` from this folder, copy its contents, and run it
   against the `canteen` database.

Seed the menu and create your two staff logins (admin + kitchen):

```
npm run seed
```

This prints both accounts it created. Defaults if you don't set your
own in `.env` first:

- Admin: `admin` / `admin123`
- Kitchen: `kitchen` / `kitchen123`

To set your own, add to `.env` before seeding:
```
SEED_ADMIN_USERNAME=youradmin
SEED_ADMIN_PASSWORD=yourpassword
SEED_KITCHEN_USERNAME=yourkitchen
SEED_KITCHEN_PASSWORD=yourpassword
```

Start the API:

```
npm start
```

You should see `Canteen API running on port 4000`. Leave this
terminal running.

## 3. Set up the frontend

Open a **second** terminal in VS Code:

```
cd canteen-frontend
npm install
npm run dev
```

Vite will print a local URL, typically `http://localhost:5173`. Open
that in your browser — you should see the app, with the menu loaded
live from your local backend.

The frontend is already pointed at `http://localhost:4000/api` for
local testing (see the `API_BASE` constant near the top of
`src/App.jsx`). When you deploy the backend to Hostinger, change that
one line to your live API URL before rebuilding.

## 4. Try it end to end

1. Add items to the cart. If you try **Delivery** with a cart under
   ₹100 (the default minimum), checkout will block you with a
   message — add more items or switch to Pickup.
2. Add an optional note in **Special Instructions**, then checkout.
   - **UPI**: redirects you to PhonePe's checkout (sandbox, unless
     you've switched to production credentials). Complete or cancel
     the test payment — you're redirected back to a confirmation
     screen that polls until the payment is confirmed, with a
     **Retry Payment** button if it fails or times out.
   - **Cash**: lands on "Order Received" and stays invisible to the
     kitchen until an admin confirms the cash was received.
   - The order number looks like `20072026-001` and resets to `-001`
     each new day.
3. Go to Home → **Staff Login**:
   - Log in as **admin** → six tabs:
     - **Overview**: today's sales/orders, status counts, cash vs
       UPI split, a weekly sales chart, top sellers, recent orders.
     - **Orders**: search by order number/name/phone, filter by
       date, approve pending cash payments, print a bill. A beep
       plays once when a genuinely new order arrives on this default
       view (not on every refresh, and not while a search/date filter
       is active).
     - **Reports**: daily/weekly/monthly or a custom date range,
       charts for sales/popular food, CSV and Excel export.
     - **Menu**: add/edit/delete items and categories, toggle
       availability, mark best seller, upload images (auto-resized
       and converted to WebP).
     - **Users**: create admin/kitchen accounts, reset passwords,
       rename, upload a profile picture, activate/deactivate.
     - **Settings**: restaurant name/logo, support number, UPI ID,
       store open/closed, delivery on/off + charge + minimum order,
       cash on/off, estimated prep time, notification sound on/off,
       and **Download Backup**.
   - Log in as **kitchen** → orders grouped into New / Preparing /
     Ready / Delivered columns, color-coded, auto-refreshing every 10
     seconds. A beep plays once per genuinely new order (never on a
     plain refresh) — both this and the admin beep respect the
     Settings → Notification Sound toggle.  A kitchen account can't
     change its own password — only an admin can.
4. Back on the customer side, open **Track** — shows order time,
   estimated ready time, and payment amount, refreshing every 10
   seconds. Cash orders show "awaiting confirmation" until approved.
   This flow is unchanged from V3.
5. Try turning **Settings → Restaurant Open** off as admin — the
   customer app immediately shows "Restaurant is currently closed"
   and blocks checkout (menu stays browsable). Turn **Delivery
   Enabled** off and the Delivery option greys out instead of
   disappearing.
6. As admin, Settings → **Download Backup** downloads a `.sql` file
   of everything currently in the database.

## Troubleshooting

- **"Could not reach the server"** banner in the app → the backend
  isn't running, or `API_BASE` doesn't match its port/URL, or MySQL
  isn't started.
- **CORS error in the browser console** → make sure `CORS_ORIGIN` in
  the backend's `.env` matches the frontend URL exactly (including
  `http://` and the port), then restart the backend.
- **500 errors on `/api/menu`** → the schema probably wasn't loaded
  or the seed script wasn't run — check the backend terminal for the
  actual MySQL error.
