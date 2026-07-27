# Canteen Backend — RC1 — Hostinger Deployment

Express + MySQL/MariaDB API. Two roles:

- **admin** — approves cash payments, sees dashboard/reports, manages
  the menu/categories, controls store settings, manages users, and
  can download a database backup.
- **kitchen** — sees only paid, active orders and advances them
  through New → Preparing → Ready → Delivered.

## 1. Database setup

- **Fresh install**: hPanel → phpMyAdmin → SQL tab → run `schema.sql`
  (already includes everything through RC1).
- **Upgrading from V2**: run `migration_v2_to_v3.sql`, then
  `migration_v3_to_rc1.sql`.
- **Upgrading from V3**: run `migration_v3_to_rc1.sql` only.

All migrations are additive — nothing existing is deleted or altered
destructively.

## 2. Node.js app (hPanel)

**Advanced → Node.js** → create the app pointing at `server.js`,
upload this folder (minus `node_modules`), fill in **Environment
Variables** from `.env.example`, run **NPM Install**, then start.

### Production checklist (RC1)

- Set `NODE_ENV=production` — this disables stack traces in API error
  responses and just logs a request id server-side instead.
- Set `CORS_ORIGIN` to your real frontend URL(s), comma-separated. In
  production, leaving this blank logs a warning and falls back to
  allowing any origin — don't ship that way.
- Set `FRONTEND_URL` to your deployed frontend's URL (used as a
  fallback return URL for payments if the frontend doesn't send its
  own origin).
- Hostinger terminates HTTPS in front of your Node app; `server.js`
  already sets `trust proxy` so this works correctly out of the box.
- `compression` (gzip) is enabled globally — no config needed.
- Uploaded images are served with a 7-day cache header — safe because
  filenames are timestamped/unique, so nothing ever needs invalidating.

## 3. Seed / update accounts

```
npm run seed
```

Creates categories, menu items, default settings, and the admin +
kitchen accounts (`SEED_ADMIN_USERNAME` etc. in `.env`; defaults are
`admin`/`admin123` and `kitchen`/`kitchen123` — **change these**).
Safe to re-run.

## Payment Gateway (PhonePe)

Payments go through a provider abstraction (`services/paymentService.js`)
so the gateway can be swapped later without touching any route or the
frontend. The active provider is picked by `PAYMENT_PROVIDER` in
`.env` (currently only `phonepe` is implemented, in
`services/providers/phonepeProvider.js`).

**Setup:**
1. Register at business.phonepe.com, get your Client ID and Client
   Secret (sandbox first, then production).
2. Set `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`,
   `PHONEPE_CLIENT_VERSION`, `PHONEPE_ENV` in `.env`.
3. In the PhonePe dashboard's webhook settings, add:
   `https://api.yourdomain.com/api/payments/webhook`, plus a
   username/password **you choose** — put the same values in
   `PHONEPE_WEBHOOK_USERNAME` / `PHONEPE_WEBHOOK_PASSWORD`. This is
   not your PhonePe login; it's just how PhonePe authenticates its
   webhook calls to you.
4. `npm install` pulls in `@phonepe-pg/pg-sdk-node`. **Before going
   live**, run:
   ```
   node -e "console.log(Object.keys(require('@phonepe-pg/pg-sdk-node')))"
   ```
   and confirm the exports still match what
   `services/providers/phonepeProvider.js` expects
   (`StandardCheckoutClient`, `StandardCheckoutPayRequest`, `Env`) —
   PhonePe's own docs have been inconsistent across SDK versions, so
   this is a five-second sanity check worth doing on every deploy.

**Flow:** customer places order (status `pending`) → frontend calls
`POST /api/payments/initiate` → redirected to PhonePe → PhonePe
redirects back to the frontend with `?payment_order=...` → frontend
polls `GET /api/payments/status/:orderNumber` while PhonePe's webhook
independently calls `POST /api/payments/webhook` — whichever arrives
first marks the order paid. If payment fails or times out, the
frontend offers **Retry**, which calls `POST /api/payments/retry`
(same as initiate, for the same still-pending order).

**Cash orders** are unaffected — still pending until an admin taps
**Confirm Payment Received**.

**Adding a second gateway later:** write a new file under
`services/providers/` implementing `initiatePayment`, `checkStatus`,
and `verifyWebhook` the same way `phonepeProvider.js` does, then
change `PAYMENT_PROVIDER`. Nothing in `routes/payments.js` needs to
change.

## Database Backups

**Manual:** Admin → Settings → **Download Backup** (or
`GET /api/backup/download` with an admin token) streams a `.sql` file
of every table's current data. It's a pure-Node dump (no `mysqldump`
binary required, since many Node hosts — including Hostinger's Node
App hosting — don't give you shell access to one). To restore: apply
`schema.sql` (or the migration files) to a fresh database first, then
run the downloaded `.sql` file against it.

**Daily automated backups (recommended):** Hostinger's hPanel has a
**Cron Jobs** section. Add a daily job that calls the backup endpoint
and saves the result, e.g.:

```
curl -s -H "Authorization: Bearer <a long-lived admin token>" \
  https://api.yourdomain.com/api/backup/download \
  -o /home/youruser/backups/canteen-$(date +\%Y-\%m-\%d).sql
```

A few notes on this:
- Generate a token by logging in as admin via `POST /api/auth/login`
  and using that JWT — but note it expires after 12h. For a truly
  unattended cron job, the more robust approach is a small Node
  script placed on the server that calls the backup logic directly
  (reusing `routes/backup.js`'s query logic against the DB) rather
  than going through HTTP with a token — ask if you'd like that
  script built out.
- Keep at least 7-14 days of backups, and periodically copy them
  somewhere off-server (e.g. download locally, or sync to cloud
  storage) — backups sitting only on the same server as the database
  don't protect you if that server has a problem.

## Image Optimization

`POST /api/upload` resizes to max 1000px wide and re-encodes to WebP
(quality 78) using `sharp`, replacing the original — this is what
backs menu photos, category icons, the restaurant logo, and staff
profile pictures. The frontend also lazy-loads all images
(`loading="lazy"`) so off-screen photos don't block initial page load.

## API summary

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/login | public | login, returns JWT + role |
| GET | /api/menu | public | available menu items |
| GET | /api/menu/all | admin | all items incl. unavailable |
| POST /PATCH /DELETE | /api/menu(/:id) | admin | manage items |
| GET /POST /PATCH /DELETE | /api/categories(/:id) | public read / admin write | manage categories |
| POST | /api/upload | admin | upload + optimize an image, returns a URL |
| GET | /api/settings | public | all store settings |
| PATCH | /api/settings | admin | update settings |
| POST | /api/orders | public | place an order (always starts pending) |
| GET | /api/orders/:orderNumber | public | track one order |
| GET | /api/orders | admin, kitchen | kitchen queue |
| PATCH | /api/orders/:id/status | admin, kitchen | advance kitchen status |
| PATCH | /api/orders/:id/approve-payment | admin | confirm a cash order's payment |
| GET | /api/orders/admin/all | admin | search/paginate all orders |
| GET | /api/orders/admin/stats/today | admin | dashboard cards data |
| POST | /api/payments/initiate | public | start a gateway payment for a pending UPI order |
| POST | /api/payments/retry | public | re-initiate payment for a still-pending order |
| GET | /api/payments/status/:orderNumber | public | check + sync payment status |
| POST | /api/payments/webhook | gateway only | server-to-server payment confirmation |
| GET | /api/reports | admin | period or from/to range |
| GET | /api/reports/export | admin | CSV download |
| GET | /api/users | admin | list users |
| POST /PATCH /DELETE | /api/users(/:id) | admin | manage users |
| GET | /api/backup/download | admin | full database backup as .sql |

All protected routes expect `Authorization: Bearer <token>`.
