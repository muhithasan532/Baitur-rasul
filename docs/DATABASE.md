# Database, portability, backup

## Schema overview (`src/db/schema.ts`)
`roles`, `users`, `sessions` · `pages`, `page_translations`, `page_sections`, `section_translations` ·
`entries` + `entry_translations` (programs, news, notices, events share one table pair, distinguished by `type`) ·
`gallery_categories`, `gallery_images`, `documents`, `media` · `nav_items`, `site_settings` ·
`applications`, `application_notes` · `audit_logs`.

Deviations from the suggested entity list (deliberate, to keep the schema small): programs/news/notices/events are one
generic `entries` model; permissions are stored as an array on `roles` (no `user_roles` join table — one role per user);
menu/alt-text translations are `{bn,en,ar}` JSON; SEO fields live on the translation rows; UI-string overrides are in code dictionaries.

## Migrations
* Development: `npx drizzle-kit push` (diff schema → database).
* Production: `npx drizzle-kit generate` → commit the SQL in `drizzle/` → `npx drizzle-kit migrate` during deployment.
(`drizzle.config.json` currently contains only the dev connection; use an env-based config for CI/production.)

## Moving to MySQL or SQLite
1. Swap `drizzle-orm/pg-core` → `mysql-core` / `sqlite-core` in `src/db/schema.ts` (`serial` → `int().autoincrement()`, `jsonb` → `json`, `timestamp` stays) and the driver in `src/db/index.ts`.
2. The app talks to the DB only through Drizzle’s query builder in `src/server/*` and a few server actions. PostgreSQL-specific bits to review:
   `ilike` (use `like` with lower()), `count(*)::int` casts, `exists()` sub-selects (supported), `jsonb::text` search in `findMediaUsage`/media replacement (rewrite with `JSON_EXTRACT`/`json_each`), `onConflictDoUpdate` (→ `onDuplicateKeyUpdate` on MySQL).
3. Generate a fresh migration and run `scripts/seed.ts`. Data migration: export tables as CSV/JSON and import in dependency order (roles → users → pages → …).

## Backup & restore (PostgreSQL)
```bash
pg_dump --format=custom --no-owner "$DATABASE_URL" > backup-$(date +%F).dump      # backup
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" backup-YYYY-MM-DD.dump   # restore
```
Also back up uploaded files: the `./uploads` directory (local driver) or your R2/S3 bucket (enable bucket versioning).
Schedule nightly dumps and test a restore regularly. Applicant data is personal data — encrypt backups and restrict access.
