# Deployment

The live instance runs on **Vercel** (Next.js) with **Supabase** (Postgres, Auth, Realtime) at https://pocketpot.vercel.app. No separate WebSocket server is needed: Supabase sends version notifications, and Next.js API routes serve filtered room snapshots.

## 1. Supabase

1. Create a Supabase project.
2. Apply every file in `supabase/migrations/` **in filename order**:
   1. `20260911004100_pocketpot.sql`: schema, private-data policies, atomic commits, Realtime, retention.
   2. `20260911004402_optimize_membership_policies.sql`: membership index and per-query identity evaluation.
   3. `20260911005157_allow_cleanup_with_safeupdate.sql`: keeps cleanup compatible with hosted safe-update enforcement.
3. In **Authentication**:
   - Enable **anonymous sign-ins** so guests don’t need to register.
   - Optionally enable Google OAuth and email OTP/magic links.
   - Set the Site URL and redirect URLs to your local and production URLs.
   - Set anonymous sign-in rate limits (for example, 30 per hour per IP) and configure email delivery.

All six tables have RLS enabled. Only the server role can run room commits, and authenticated clients can’t read private room state. The Supabase security advisor reports informational notices for the three intentionally server-only tables that have no client policies ([explanation](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy)).

## 2. Environment variables

Copy `.env.example` to `.env.local` and set:

| Variable                        | Notes                                                              |
| ------------------------------- | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`      | Turns on Supabase mode. Set all three Supabase variables together. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable (anon) key.                                            |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-only secret key. **Never** give it a `NEXT_PUBLIC_` prefix. |
| `CRON_SECRET`                   | Random value of at least 32 bytes. Protects `/api/cleanup`.        |

A build succeeds without these variables, but that build is only for local preview. On Vercel, requests fail closed when persistence isn’t configured.

## 3. Vercel

1. Link a Vercel Next.js project and add the four variables to the Production environment. `scripts/configure-vercel-env.mjs` uploads them through stdin. Store server credentials as sensitive values.
2. Deploy with Git integration, or from the CLI:
   ```sh
   npx vercel deploy --prod
   ```
3. `vercel.json` schedules `/api/cleanup` daily at 03:17 UTC. Vercel sends `Authorization: Bearer <CRON_SECRET>`. Check the cron logs to confirm it actually ran.

Apply new database migrations **before** deploying application code that depends on them.

## 4. Verify a deployment

Put the project’s Supabase URL, public key, and `CRON_SECRET` in `.env.local`, then run the end-to-end suite against the deployed URL:

```sh
PLAYWRIGHT_BASE_URL=https://your-app.vercel.app npm run test:e2e
```

These tests create real test rooms and guests and call the cleanup endpoint, so run them only against a deployment you control. Each simulated device gets its own anonymous Supabase identity. Traces are turned off so authentication headers aren’t recorded. The hosted suite also turns off polling to prove that Realtime notifications arrive over WebSocket.

For a PWA smoke test of a local production build:

```sh
npm run build
npm run start -- -p 3001
node scripts/verify-pwa.mjs
```

This checks the manifest, icons, static-only service-worker cache, offline navigation, and reconnection.

## Status of the live instance

- Verified: anonymous guest auth, multiplayer gameplay and persistence, Realtime delivery with polling off, privacy and recovery controls, authenticated cleanup, and production PWA offline/reconnect behavior.
- Not yet enabled: Google OAuth and email sign-in.
- Not yet tested: PWA installation and vibration on physical devices, which vary by browser.
