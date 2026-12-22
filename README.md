# AFMORA STORES — Spin & Win

## Supabase setup

1. Create a Supabase project.
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. Install and run:

```bash
npm install
npm run dev
```

The database stores customers, the global counter, spins and coupons. `create_spin()` locks the single counter row, increments it atomically, applies the 15th-spin FREE GIFT and 20th-spin 50% OFF rules, and creates the coupon in the same transaction. Duplicate mobile numbers are rejected by both the function and the unique database constraint.

Before going live, create a Supabase Auth staff user and add authenticated-only RLS policies for dashboard `SELECT` and coupon `UPDATE`; do not expose the demo admin credentials in production. The current UI demo login is `admin` / `AFMORA2025`.

## Deployment

Run `npm run build` and deploy `dist/` to Vercel, Netlify, or another static host. Add the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in the host settings.
