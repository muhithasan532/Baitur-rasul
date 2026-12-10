# Architecture

## Multilingual content
* Routing: `/{bn|en|ar}/…`. `src/proxy.ts` redirects unprefixed URLs using the `br-locale` cookie, then `Accept-Language`, then the default (`bn`).
* UI strings: typed dictionaries (`src/i18n/dictionaries`) — `bn.ts` and `ar.ts` must satisfy the type of `en.ts`, so a missing key fails the build.
* CMS content: **one row per language** (`page_translations`, `entry_translations`, `section_translations`) with a status
  `draft | review | published` (a missing row = *not translated*). Small labels (menu, alt text, gallery captions) use `{bn,en,ar}` JSON.
* Fallback: requested language → default (bn) → en → ar, **published translations only**. When a fallback is used the page shows a notice.
* SEO: canonical per language, `hreflang` only for languages that have a published translation (+ `x-default`), multilingual `sitemap.xml`, `robots.txt`, JSON-LD on the home page.
* Language switcher keeps path, query and hash and stores the choice in a cookie.

## RTL
`<html lang dir>` is set per language. Components use logical utilities (`ms-*`, `ps-*`, `start-*`, `end-*`, `border-s`, `text-start`) and `rtl:rotate-180` for directional icons.
Phone numbers, e-mail addresses, URLs and reference numbers are wrapped in `<bdi dir="ltr">` (`Ltr` component). Arabic uses Noto Sans Arabic / Noto Naskh Arabic with a taller line-height.

## Themes
CSS variables (`:root` and `.dark`) are tuned separately for light and dark. A blocking inline script applies the saved mode before paint (no flash).
Public key: `br-theme`; admin key: `br-admin-theme` — independent by design. Site-wide defaults/brand colours come from *Settings → Public theme*.

## Dates
All timestamps are UTC. `src/lib/datetime.ts` formats with `Intl` (Gregorian or Umm al-Qura Hijri), with a configurable Hijri day-adjustment, time zone (default `Asia/Dhaka`) and numeral system.
Admin date inputs are converted with `zonedToUtc()` before saving.

## Auth & security
* scrypt password hashes; random 256-bit session tokens, only their SHA-256 is stored; `HttpOnly`, `SameSite=Lax` cookie.
* Permissions per role (`src/server/permissions.ts`), enforced in every server action / route handler (`assertPermission`) and in pages (`requireUser`).
* Server actions get Next.js’ built-in Origin check; route handlers use `isSameOrigin`.
* Zod validation on every write. Uploads: MIME allow-list + magic-byte sniffing, 12 MB limit, random file names, no SVG, served with `nosniff` and a sandbox CSP.
* Rate limiting (login, setup, application submit) is in-memory (`src/server/security.ts`); replace with Redis/Upstash for multi-instance deployments.
* Audit log for logins, content changes, exports, user management.

## Layers
`src/db` (schema) → `src/server/*` (repositories/services: content, applications, settings, storage, auth) → server actions / route handlers → React components.
Pages never build SQL themselves for public content; they call `src/server/content.ts`.

## Page builder
A page = ordered `page_sections` (type, enabled, language-neutral `config`) + per-language `section_translations.content`.
Section types and their editable fields live in `src/lib/sections.ts`; adding a type = one registry entry + one `case` in `components/site/Sections.tsx`.
Rich text is a safe mini-syntax (`## h2`, `- list`, `**bold**`, `[link](url)`, `| table |`) rendered without raw HTML.
