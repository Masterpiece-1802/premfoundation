# Prem Foundation Nashik — Official Website

[![Site Integrity & SEO CI](https://github.com/Masterpiece-1802/premfoundation/actions/workflows/ci.yml/badge.svg)](https://github.com/Masterpiece-1802/premfoundation/actions/workflows/ci.yml)
[Visit Website](https://premfoundation.co.in/) · [Security Policy](SECURITY.md) · [LLMs Guide](llms.txt)

Official website for **Prem Foundation Nashik** (registered 21 February 2012, Public Trust `F/13525/NASHIK`), dedicated to elderly care (**Premangan Old Age Home**), tribal women's livelihoods, education, healthcare, environmental conservation, and social dignity across Maharashtra. Crafted by [Rupraj](https://rupraj.co.in).

## Key Highlights
- **3 Languages:** English, Hindi, and Marathi (with lazy-loaded `js/i18n-pages.js` so English visitors skip downloading `210 KB` of translation packs).
- **Light & Dark Themes:** Persistent theme switcher with responsive glassmorphic UI, dynamic motion effects, and mobile fast-scroll thumb (`MobileScrollThumb`).
- **Performance & Offline PWA:** Self-hosted variable WOFF2 fonts (`css/fonts.css`), `462` generated `480w`/`320w` WebP thumbnails, `logo-128.webp` (`4.5 KB`), non-blocking Font Awesome, `content-visibility: auto`, read-only service worker (`sw.js`), and root `manifest.webmanifest`.
- **Technical SEO & Security:** Branded `1200×630` Open Graph cards, `JSON-LD` (`NGO`, `LocalBusiness`, `FAQPage`, `VideoObject`, `BreadcrumbList`), `llms.txt`, `sitemap.xml`, `404.html`, HSTS + security headers (`_headers`), and zero hardcoded admin PINs.
- **Cloudflare Pages + D1 Backend (`functions/api/`):**
  - `/api/visitors` — Atomic Cloudflare D1 visitor counter (Firebase fallback)
  - `/api/contact` — Free D1 inquiry archive (`inquiries` table) + Cloudflare Email Service hook (with FormSubmit AJAX fallback until Email Sending binding is verified)
  - `/api/admin/auth` — Constant-time SHA-256 secret check (`ADMIN_PIN_HASH` encrypted Cloudflare secret) + `HttpOnly; Secure; SameSite=Strict` D1 session cookies
  - `/api/updates` — D1-backed updates CRUD API (session-protected writes)
- **Live Payments & Compliance:** Razorpay Live INR donations, auto-generated PDF receipts (`thank-you.html`), and renewed 80G (`AACTP1680M26PN02`), 12A (`AACTP1680M26PN01`), CSR-1 (`CSR00000768`), and NITI Aayog Darpan (`MH/2017/0118695`) certificates.

## Key Pages
- **Home (`/`):** Overview, hero KPIs, flagship gallery (305 photos & 16 videos), regions of impact, national recognition, and D1 visitor counter.
- **About (`/about`):** 9-milestone timeline, 24 press outlets + Free Press Journal feature, 54 searchable/filterable press clippings, Annual Reports (2018–26), Audit Reports (2019–26), 8 statutory certificates, 2018 archival photos, and Resource Library with inline PDF/DOCX/PPTX previews.
- **Team (`/team`):** Founder Raju Shirsath (32+ years since 1994), trustees, staff, and 24 expert advisors.
- **Initiatives (`/projects`):** 6 focus pillars, Igatpuri Phase 1 & 2 deep-dive, NARI Paddy Harvester video, 6 photo-illustrated Yashogatha stories, regional clusters, and 44 filterable cards.
- **Recent Updates (`/updates`):** 19 verified milestones & field highlights + session-protected admin publishing panel.
- **Premangan (`/premangan`):** Old Age Home details, rooms & transparent pricing, 103-photo gallery, 4.9/5 Google showcase & QR, 12 resident testimonials, admission/enquiry forms, Igatpuri sanctuary preview, and FAQs.
- **Donate (`/donate`):** Interactive donation flow, bank transfer details, 8 compliance certificates, CSR strip, and donation query form.
- **Volunteer (`/volunteer`):** Unpaid volunteer opportunities & application form.
- **Contact (`/contact`):** Offices, maps, leadership profile, FAQ, and AJAX contact form.
- **Legal (`/legal`):** Terms, Privacy, Refund & Cancellation, and Shipping policies.

## Local Verification (CI)
```bash
python3 tests/verify_site.py
```
Verifies JS syntax (`js/`, `functions/`, `sw.js`), HTML tag balance, case-sensitive asset paths, JSON-LD, `sitemap.xml`, `HI`/`MR` i18n completeness, absence of hardcoded admin secrets, and `projects.html` filter counts. Runs automatically on every push via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Production Bindings (`wrangler.jsonc`)
- **D1 Database:** `premfoundation-db` (`DB` binding, schema in [`migrations/0001_init.sql`](migrations/0001_init.sql))
- **Cloudflare Pages Secrets (never commit):** `ADMIN_PIN_HASH`

## Contact
- **Head Office:** 4th Floor, Sitaram Chambers, Opp. Shweta Gas Agency, Peth Naka, Panchavati, Nashik, Maharashtra 422003
- **Premangan Old Age Home:** Sanit Bunglow, Near Bhujbal Farm Road, Behind Deccan Petrol Pump, Sunderban Colony, Lekha Nagar, Nashik, Maharashtra 422009
- **Phone / WhatsApp:** +91 99705 59373 · **Email:** premfoundation2012@gmail.com
