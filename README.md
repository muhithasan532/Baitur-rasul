# Baitur Rasul — Multilingual Institutional Web Platform & CMS

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL + Drizzle ORM · Leaflet/OpenStreetMap.
Public site in **বাংলা / English / العربية** (real RTL), light/dark/system themes, Gregorian + Hijri dates,
section-based page builder, multilingual CMS, admission/interview application workflow, media library and RBAC admin at `/admin`.

> Source material: <https://baiturrasul.com> (about, contact, admission pages) and the official PDFs
> (`/media/visit_forms/form.pdf`, `/pdf/admission/12/`). Copies are stored in `public/documents/`.
> Design reference (not copied): <https://iu.edu.sa>.

## Quick start

This copy on this computer is already set up: `.env` points to a local database, tables exist and the site was seeded.

```bash
npm run db     # start the local PostgreSQL (data in ./data/db), keep it open
npm run dev    # second terminal: http://127.0.0.1:3000
```

Create the first admin at <http://127.0.0.1:3000/admin/setup>.

Generic setup (any machine):

```bash
cp .env.example .env            # set DATABASE_URL (and optionally the rest)
npm install
npx drizzle-kit push            # create tables from src/db/schema.ts
npm run build && npm start      # or: npm run dev
```

On first request a fresh database is **seeded automatically** (roles, settings, starter content from the existing
website). You can also run `npx tsx scripts/seed.ts`.

### First administrator
1. Open `/admin` → you are redirected to `/admin/setup` while no user exists.
2. Create the Super Admin (password ≥ 12 chars). On public servers set `ADMIN_SETUP_TOKEN` first; the token is then required.
3. Create further users under **Admin → Users** (roles: Super Admin, Administrator, Editor, Admission Manager).
No credentials are hard-coded anywhere.

## What is where

| Area | Location |
| --- | --- |
| Public site (`/bn`, `/en`, `/ar`) | `src/app/(site)/[locale]/…` |
| Admin panel | `src/app/admin/…` (server actions in `src/app/admin/actions.ts`) |
| i18n config, UI dictionaries | `src/i18n/` |
| Date/time/Hijri system | `src/lib/datetime.ts` |
| Page-builder section registry | `src/lib/sections.ts` |
| DB schema | `src/db/schema.ts` |
| Repositories / services | `src/server/*` (content, applications, settings, auth, storage, seed…) |
| Application form schema (shared client+server) | `src/lib/application-schema.ts` |

More: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/DATABASE.md](docs/DATABASE.md) · [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · [docs/TESTING.md](docs/TESTING.md)

## Content notes (please verify)
* **Map coordinates are intentionally empty** — they were not published by the institution and must never be guessed.
  Enter verified latitude/longitude in *Admin → Settings → Map*; until then the site shows the address with Google Maps / OSM search links.
* The existing website says the Madani Nesab runs “first to fifth year”, while the admission PDF says **7 years**
  (second to seventh year). The seeded content follows the admission PDF; please confirm with the institution.
* Vision/Mission and a detailed History page are seeded as **unpublished drafts** — the institution has not published that text.
* English/Arabic versions of official admission information are seeded with status **Under review** and are not shown
  publicly until an administrator publishes them. Nothing is machine-translated or auto-published.
* Gallery images are **stock demo photographs** (Pexels) and are labelled “Demo image” on the site.
