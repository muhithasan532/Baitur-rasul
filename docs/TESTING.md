# Test checklist

Automated gates: `npx next typegen`, `tsc --noEmit`, `npm run build`, `/api/health`.

Manual / scripted scenarios to run before launch
* **Languages:** switch bn/en/ar on Home, About, Admission, a notice, the application form — URL, `lang`, `dir`, fonts, hreflang and canonical change; fallback notice appears for untranslated content.
* **RTL (ar):** header & dropdowns open from the correct side, mobile drawer, breadcrumbs, forms, tables (admin), pagination arrows, gallery lightbox arrows, map controls.
* **Themes:** Light / Dark / System on public and admin; no flash on reload; changing the admin theme does not change the public theme.
* **Dates:** Settings → Dates & time: Gregorian/Hijri/Both, Hijri ±adjust, Asia/Dhaka vs UTC, Latin vs native numerals; DB values stay UTC.
* **Auth/RBAC:** unauthenticated `/admin` → login; Editor cannot open Applications/Users/Settings; Admission Manager only sees Applications.
* **CMS:** create/edit/delete page, reorder/disable sections, publish only one language, event with start/end, notice with image, nav edit, gallery, documents.
* **Applications:** complete the 5-step form in each language; reference number shown; appears in admin; status change, note, interview date, archive, CSV export, print/Save as PDF.
* **Media:** upload JPG/PDF; reject SVG/EXE/renamed files; alt text; replace file (references updated); delete blocked while in use.
* **Map:** with empty coordinates → address + links; with coordinates → Leaflet map, marker, zoom controls, dark mode tiles.
* **Devices:** 360 px phone, 768 px tablet, desktop.
