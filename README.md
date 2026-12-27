# VOID ESPORTS — website starter

A mobile-first React + Vite website for free BGMI scrim bookings. Public page: `/`. Admin page: `/admin`.

## Connected Supabase backend
The Supabase project and database are already created, and the `void-api` Edge Function is deployed.

- Project URL: `https://jdlkygrhoinguqgjucjg.supabase.co`
- Project ref: `jdlkygrhoinguqgjucjg`
- Region: Mumbai (`ap-south-1`)

The deployed backend is the source of truth. Do not redeploy an older local function file over it.

## Frontend setup
1. Install Node.js in a development environment that supports Vite.
2. Copy `.env.example` to `.env`.
3. In Supabase Dashboard → Project Settings → API Keys, copy the **publishable** key into `VITE_SUPABASE_ANON_KEY`.
4. Run `npm install`, then `npm run build`. The production site is generated in `dist/`.
5. Deploy the `dist/` folder to a static host. Cloudflare Pages supports static deployments; its free plan limits are listed in its official docs.

Never put a Supabase service-role or secret key in the frontend.

## First admin account
1. In Supabase Dashboard → Authentication → Users, create an admin user with an email and strong password.
2. Copy that user's UUID.
3. In Supabase SQL Editor, run:
   `insert into public.admins(user_id) values ('YOUR_AUTH_USER_UUID');`
4. Sign in at `/admin`. Only allowlisted accounts can use admin operations. Do not enable public admin registration.

## Before public launch
- All slots are disabled and bookings are paused initially.
- Email notifications need a transactional email provider. Until its API key and sender address are configured as Edge Function secrets, the dashboard will update booking status but email delivery is not enabled.
- Add CAPTCHA/rate limiting before promoting public booking submissions widely.
- This is a starter build, not a completed production security audit.
- The current admin UI covers slot enable/disable, add/delete slot, pause/resume, booking review and room credentials. More advanced features such as editing slot start/end values and ban management can be added next.
