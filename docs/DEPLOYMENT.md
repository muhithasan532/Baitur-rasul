# Deployment

## Environment variables
See `.env.example`. Required: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`. Recommended: `ADMIN_SETUP_TOKEN`.
Optional R2/S3: `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL`.

## Vercel
1. Provision PostgreSQL (Neon, Supabase, Vercel Postgres…) and set `DATABASE_URL`.
2. **Use S3/R2 storage** — Vercel’s filesystem is read-only/ephemeral, so the local `./uploads` driver must not be used there.
3. Set `NEXT_PUBLIC_SITE_URL` and `ADMIN_SETUP_TOKEN`; deploy; run `npx drizzle-kit push` (or `migrate`) against the production DB once.
4. Open `/admin/setup` with the token, create the Super Admin.
5. Replace the in-memory rate limiter with a shared store if you run many instances.

## Self-hosted (Node / Docker / VPS)
`npm ci && npx drizzle-kit push && npm run build && npm start` behind Nginx/Caddy with HTTPS (the session cookie becomes `Secure` when `X-Forwarded-Proto: https`).
Persist `./uploads` (or use R2) and back up PostgreSQL (see DATABASE.md). Make sure the proxy forwards `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`.

## Go-live checklist
* Enter verified map coordinates, real logo/favicon, social links, contact details.
* Review and publish the English/Arabic translations (*Admin → Translations* shows what is missing).
* Replace demo gallery photos with real ones (untick “Demo”).
* Publish Vision/Mission and History pages when approved by the institution.
* Set the Hijri adjustment to match local moon sighting.
* Check `/sitemap.xml`, `/robots.txt`, hreflang tags and the Lighthouse scores.
