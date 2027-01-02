# CEAL Calendar Version History & Commit Guide

## Current Versions

- **Frontend (`FE`)**: `1.6.5` — defined in [`frontend/src/components/Footer.jsx`](frontend/src/components/Footer.jsx) (`FRONTEND_VERSION`)
- **Backend (`BE`)**: `1.3.4` — defined in [`backend/ceal_calendar/settings.py`](backend/ceal_calendar/settings.py) (`APP_VERSION`)

---

## Versioning & Commit Logic

Frontend and Backend are versioned independently and committed separately so each release history stays clear:

- **Commit Format**
  - Frontend: `FE v<MAJOR>.<MINOR>.<PATCH> --> <Short description of changes>`
  - Backend: `BE v<MAJOR>.<MINOR>.<PATCH> --> <Short description of changes>`
  - Documentation-only updates: `Updated <files> for v<BE> / v<FE>` (no version bump required)

- **Version Bump Rules**
  - **`MAJOR` (`X.0.0`)**: Breaking architectural or API changes.
  - **`MINOR` (`0.X.0`)**: New features, major UI/theme overhauls, or new endpoints/caching layers.
  - **`PATCH` (`0.0.X`)**: Bug fixes, minor UI/UX adjustments, dependency updates, or copy/logo tweaks.

- **Where to Update Versions**
  - Frontend: Update `FRONTEND_VERSION` in `frontend/src/components/Footer.jsx`.
  - Backend: Update `APP_VERSION` in `backend/ceal_calendar/settings.py` (served via `/api/auth/version/`).

---

## Frontend Changelog (`FE`)

| Version | Commit | Summary |
| --- | --- | --- |
| `v1.6.5` | `55eece2` | Redesigned read-only Event Details popup for desktop and mobile with centered metadata icons and responsive action buttons |
| `v1.6.4` | `a192a3c` | Added optional Website Link and Registration Link inputs to EventModal and Register Now / Visit Website buttons in read-only and public event views |
| `v1.6.3` | `1aba504` | Redesigned Home, Events, 404, Navbar, and Footer in Calendar UI pill-capsule style for desktop and mobile |
| `v1.6.2` | `7628c81` | Added `/llms.txt`, `/.well-known/ard.json` ARD manifest, HTML discovery links, and explicit Nginx `Content-Type` routing |
| `v1.6.1` | `ac96c4a` | Updated the pagination dropdown options to include `96` |
| `v1.6.0` | `2ed82f0` | Added public homepage (`/`), events directory (`/events`) with pagination, event detail pages (`/events/:slug`), 404 page, and full technical SEO (`robots.txt`, OG image, JSON-LD, route code splitting) |
| `v1.5.1` | `3c5961c` | Updated mobile/landscape responsiveness, pill-capsule calendar toolbar, compact copy Share icon, and mobile toast margins |
| `v1.5.0` | `c98a9cf` | Implemented shareable `year`/`month`/`week`/`day` links, optimized 12-month `YearView`, guest fallback, URL reset to `/calendar`, and bitfield club filter encoding (`?filters=`) |
| `v1.4.1` | `3578829` | Updated logos in login, sign up, forgot password, and reset password pages |
| `v1.4.0` | `f161fbc` | Major theme changes and frontend structure changes |
| `v1.3.3` | `7854cc0` | Updated the UI |
| `v1.3.2` | `69a5d7b` | Added new logo variants and implemented them with favicon update |
| `v1.3.1` | `aa9e867` | Updated the dark theme for the whole website |
| `v1.3.0` | `8f13dea` | Guest mode |
| `v1.2.3` | `968f5cf` | Prevented accidental drag on mobile devices |
| `v1.2.2` | `d0e748c` | Updated the UI and drag logic |
| `v1.2.1` | `7ef891a` | Single-date click shows day view while month-view drag still opens event creation |
| `v1.2.0` | `d1f29b5` | Renamed CampusCalendar to CEAL Calendar |
| `v1.1.8` | `7840625`, `967fa4a` | Minor fix; restricted club email credential inputs to main clubs |
| `v1.1.7` | `6aa2f61` | Added inputs for club email and password |
| `v1.1.6` | `31d8d72` | Improved search logic for the admin dashboard |
| `v1.1.5` | `92800b0` | Implemented search for Admin Dashboard & Clubs Dashboard |
| `v1.1.4` | `4829cc4` | Added `momentTimezone` support in the frontend |
| `v1.1.3` | `8cba862` | Fixed frontend displaying system time instead of user-selected timezone |
| `v1.1.2` | `4dd3779` | Removed drag & resize on mobile to avoid accidental changes |
| `v1.1.1` | `4144313` | Fixed mobile scrolling in calendar view |
| `v1.1.0` | `7c3080c` | Implemented 12h/24h time format choice across the frontend |
| `v1.0.6` | `8194288` | Fixed PDF export issue |

---

## Backend Changelog (`BE`)

| Version | Commit | Summary |
| --- | --- | --- |
| `v1.3.4` | `8c4f646` | Fixed CRLF line endings in `backend/entrypoint.sh`, added `.gitattributes` (`*.sh text eol=lf`), and added `sed` LF normalization in `backend/Dockerfile` |
| `v1.3.3` | `38f464f` | Optimised Django ORM queries, DB connection health checks, Celery worker/result retention, Redis namespacing/timeouts, and slim backend Dockerfile |
| `v1.3.2` | `dcc4440` | Prevented email digest notifications when updating only `website_url`, `registration_url`, or `collaborating_clubs` |
| `v1.3.1` | `8a65556` | Added optional `website_url` and `registration_url` fields and migration to `Event` model and serializers |
| `v1.3.0` | `86d22a3` | Added public event APIs (`/api/events/public/`, `/api/events/public/<slug>/`) with pagination, dynamic XML sitemap (`/sitemap.xml`), `m2m_changed` cache invalidation, and Redis-backed public rate limiting |
| `v1.2.0` | `8e182e8` | Implemented bitfield club filter decoding (`?filters=<int>`) with Redis-cached club ID ordering and event list cache keys |
| `v1.1.2` | `9d6a9ba` | Updated `requirements.txt` to include `kombu` for Celery |
| `v1.1.1` | `54a834a` | Implemented Redis caching for event management |
| `v1.1.0` | `bbde3e4` | Guest mode support |
| `v1.0.9` | `d32f204` | Hardened `send_digest_email` against unexpected decryption errors |
| `v1.0.8` | `6559125` | Added `.strip()` normalization |
| `v1.0.7` | `28a8134` | Minor fix |
| `v1.0.6` | `9a516da` | Sub-clubs inherit main club sender email |
| `v1.0.5` | `9773ada` | Implemented club email and encrypted password handling |
| `v1.0.4` | `795c7f9` | Included event author in emails and added Audit Logging |
| `v1.0.3` | `cb0b29d` | Fixed instant email bug, added 12h/24h email formatting, and added cancelled event notifications |
| `v1.0.2` | `695c402` | Implemented time format choices for backend |
