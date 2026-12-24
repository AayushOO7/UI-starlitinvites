# Plan: Digital Invitation & Reel Platform — PH MVP requirements & build plan

## 0. Instructions for any AI assistant reading this
- This document is self-contained and tool-agnostic. Use it with any AI model or coding assistant (ChatGPT, Gemini, Claude, Copilot, etc.). It assumes no prior chat history.
- **Status labels:** **DECIDED** = confirmed by the founder; don't change it without asking. **REC** = recommendation awaiting confirmation. **TO TEST** = settle with real market data. **OPEN** = unresolved.
- **Priority order when helping:** (1) ship the full Philippines website (quality over speed; a late launch is acceptable), (2) conversion and pricing tests, (3) the RSVP-link upsell loop, (4) expansion.
- **Always flag** any suggestion that adds manual work for the founder (full-time job, part-time builder) or the partner.
- Cost and fee figures are estimates from late 2026; verify before relying on them. Nothing here is legal or tax advice.
- **Team:** Aayush, the founder, is a software engineer (~5 yrs, JS/Java) based in India who builds the product himself. His Filipina partner handles sales, client chats (Tagalog/English), cultural guidance and payment verification.

### Decision log
| Item | Status | Decision |
|---|---|---|
| Templates per occasion + artwork (2026-12-01) | DECIDED | One design = one occasion (no cross-listing), each with occasion-specific wording and lists. Designs ship with animated, themed artwork in every photo frame instead of stock photos; the customer keeps it or swaps in their own photos. No photo is required. |
| Product concept (template → form → watermarked preview → pay → download, with QR/short link to a hosted RSVP page) | DECIDED | — |
| **Live Invitation** (hero product) | DECIDED | A premium, animated, scrollable invitation website at `starlitinvites.com/<slug>`. Guests share and open the link instead of a downloaded image:<br>- **Opener:** envelope, starry sky, curtain, clouds, gift wrap…<br>- **Reveals:** scratch-to-reveal names/dates, calligraphy write-on, tap-to-unwrap.<br>- **Scroll sections:** animated sections in order (countdown, gallery, 18 roses/entourage, schedule, venue, dress code, gifts).<br>- **RSVP with confetti; background music.**<br>It **replaces the previously planned basic event page**: one link = invitation + details + RSVP. Only orders that include the Live Invitation (Live Invitation or Complete bundle) get a page and RSVP. Image, reel and print PDF remain as downloads and bundle items (§3.6). |
| Image-only / reel-only orders | DECIDED | **Files only:** no invitation page, no RSVP, no QR code. Instead, each file carries a small, elegant **"Made with starlitinvites.com"** credit in a corner, which keeps some free marketing. This changes the brief's original "QR on every file" rule. QR codes now appear only on files from orders that include the Live Invitation. |
| Live Invitation extras at launch | DECIDED | **Background music only.** Personal guest links ("Dear Tita Cora & Family"), wishes wall and keepsake mode are future features. |
| Admin content management | DECIDED | Templates, categories, prices and what each market shows are added, edited and removed **in the admin panel, with no code change or redeploy** (§3.9). Only brand-new animation styles or effects need code. |
| Site language | DECIDED | The Philippines site is **fully in English**. Countries differ by categories, templates and events, not by language. Customers can still type any language into their own invitations. |
| Launch market | DECIDED | Philippines first (full launch ~early Mar 2027); USA + Canada in Q1 2027; then the UK; then Spain/Italy with a native-speaking partner; India later (§10) |
| Domain structure | DECIDED | One global `.com` with country folders (`/ph`, `/us`, `/ca`, `/uk`, `/es`…); only `/ph` live at launch (§10) |
| Christmas 2026 season | DECIDED | Skip the rush. No concierge or "lite" shortcut; build the full PH website properly even if launch is late. Holiday invitations are built for the 2027 season (§10.4). |
| Devices | DECIDED | Responsive website that works and looks great on phone and desktop. Native apps stay out of the MVP. |
| Greeting cards | DECIDED: separate | A separate product line from invitations, not in the MVP. **OPEN:** separate website vs. a later section of the same site. The engine supports both. |
| Payments at launch | DECIDED | **Manual, ₱0, no business registration:**<br>1. The customer pays the partner's GCash QR on the website.<br>2. They tap a button that opens the FB page's Messenger chat with a pre-filled message (order ID, amount, order link) and attach the GCash screenshot.<br>3. The partner checks her GCash app, then taps Approve in admin.<br>4. Files unlock on the order page.<br>No emails or push alerts at launch (§3.4). |
| Business registration + automatic payments | DECIDED: **future** | Run the business manually first and see how it performs. Register (DTI + BIR, ~₱500–1,000) and switch to automatic PayMongo payments only when volume justifies it (§1). |
| Rendering + app stack | DECIDED | Next.js/TypeScript (UI generated with v0) + Payload CMS + Postgres + Remotion, all self-hosted on one VPS via Coolify, with Cloudflare R2 for files. No PHP. (§2) |
| Hosting | DECIDED | **Contabo Cloud VPS 4, Singapore** (4 vCPU / 8 GB / 100 GB), 12-month term (no setup fee). Buy ~2 weeks before launch. Cloudflare free plan in front (CDN, SSL, DNS). (§13) |
| Domain registrar | DECIDED | **Cloudflare Registrar** for `starlitinvites.com` (at-cost pricing; we use Cloudflare DNS anyway). `.ph` skipped for now. |
| Basic RSVP free forever | REC | Yes; gate host-side features, never guest responses |
| Promotion focus | DECIDED | **Always promote the Complete bundle (₱499)** in ads, posts, landing pages, template cards, home page and Messenger replies. It is pre-selected at checkout and labelled "Best value". The Live Invitation, image and reel alone are shown only as secondary options on the product picker. |
| Prices | DECIDED as launch prices (TO TEST) | Live Invitation ₱399 · Image ₱49 · Reel ₱199 · Complete bundle ₱499 (§2) |
| Brand name | DECIDED | **Starlit Invites** (`starlitinvites.com`). Before committing: confirm the .com is still available and register it, check the IG/FB/TikTok handles, and run a trademark search (IPOPHL, USPTO, EUIPO). |
| Template production | DECIDED | Two parallel tracks, both publishing through the admin template builder (§9.3): (A) the founder builds the template engine + animation presets and creates templates with AI/free assets; (B) the partner designs in Canva and uploads the layers herself. No paid freelancers for now. |
| Site & brand style | DECIDED | Elegant premium + playful touches (§9) |
| Occasion groups & party types | DECIDED (2026-11-30) | Catalog grouped like Greetings Island: Debut, Weddings, Baby & binyag, Birthdays, Parties & holidays, each with sub-types (§10.4). |
| Home pricing display | DECIDED (2026-11-30) | Complete set stays the hero; single pieces are also shown as clear cards under it (what's included, file-only note, difference to the set). |
| Brand mark | DECIDED (2026-11-30) | Foil four-point star + "starlit / INVITES" wordmark; capiz window stays a motif. Banderitas stay on top of the header (restored 2026-12-01); the footer graphic is the star mark. |
| Design references | DECIDED (2026-11-30) | Reviewed with screenshots; findings in `docs/references.md`. InviteReel added as the Live Invitation bar. |
| Free fixes | DECIDED (2026-12-01) | **Two free fixes (re-renders) within 48 h** of delivery, then ₱49 each (was one). |
| Image optimisation | DECIDED (2026-12-01) | Next.js image optimisation on (`images.qualities: [85]`, WebP). Home page first load ~1.3 MB instead of 15–27 MB. |
| Template content & references | DECIDED | The founder creates template content and owns all IP/licensing decisions. Competitor sites are used as design references (§9). |

## Context
Aayush is building a side business with his partner. Customers pick an invitation or reel template, fill in a form, see a watermarked preview, pay (GCash at launch), and download an image, a reel and a print PDF. Each file carries a QR code / short link to a hosted invitation page with free basic RSVP. That page drives upsells, word of mouth and repeat customers. The launch market is the Philippines (debut, christening, 1st/7th birthday, wedding). The site is built as one global brand with country "markets", so the USA, Canada and Europe can follow in 2027 with configuration rather than a rebuild. This plan turns the brief into concrete MVP requirements, recommends answers to the brief's open questions and gives a build order for a solo, part-time founder. Decided items from the brief stay as they are. Anything marked **REC** is a recommendation that needs approval.

---

## 1. Prerequisites (run alongside the build; none block coding)
**Payments now (DECIDED: manual via GCash QR + Messenger, ₱0, no registration):**
- Launch runs on the partner's **personal GCash QR**. Customers confirm payment by sending their GCash screenshot to the FB page on Messenger, and the partner approves each order in admin (full flow in §3.4).
- No business registration, payment gateway, emails or push alerts at launch. Messenger's own notifications are the partner's alert.
- Risks:
  - GCash personal wallet limits (verify the current caps).
  - Many business receipts landing in a personal wallet may be flagged.
  - Fake screenshots (handled by the "check the GCash app first" rule in §3.4).
  - Income is taxable either way.

**Future plan (DECIDED: later, after seeing how the business runs): register + automate payments**
- **When to do it:** any one of these triggers:
  - ~15–20 orders/day, or
  - the partner's approval time hurts sales (customers waiting hours), or
  - volume nearing personal GCash limits, or
  - wanting card/Maya payments.
- **What's actually required** (researched Nov 2026 from BIR's official checklist of July 2025 and its online-seller guide, all in the partner's name; verify at her BIR district office):

| Step | What | Cost |
|---|---|---|
| 1 | **DTI business name** (online, same day). PayMongo needs it. | ₱200 + ₱30 stamp (barangay scope); ₱500 for city scope |
| 2 | **BIR registration** on ORUS (Form 1901: sole proprietor, online seller, **choose the 8% option**). Requires ID + selfie + DTI certificate. Mayor's permit not on BIR's checklist. The ₱500 annual fee was abolished in Jan 2024. | ₱30 stamp |
| 3 | **Invoices:** BIR Printed Invoices bought at her district office, or own printed invoices via an accredited printer (Authority to Print is free) | BPI price not published (ask the office); printer ~₱1,000–2,500 for 10 booklets |
| 4 | **Books of accounts:** register on ORUS (free QR stamp); use simple journal notebooks | ~₱100–300 |
| 5 | **PayMongo:** sign up (starts as Individual), then upgrade to Sole Proprietor within 30 days with DTI + Form 2303 + ID. Unlocks GCash, QR Ph, Maya and cards with automatic confirmation. | ₱0 setup; ~1.34% (QR Ph) to ~2.23% (GCash) per payment |
| 6 | **Sworn declaration** (yearly sales ≤ ₱500k) to PayMongo, so the 0.5% withholding isn't deducted | Notarization ~₱100–300 |
| Optional | Barangay clearance + mayor's permit. Required by local law, not by BIR or PayMongo; some cities waive fees for micro/home-based businesses. BMBE certificate is free. | Varies by city, ~₱500–5,000 |
| Not needed | SSS/PhilHealth/Pag-IBIG as an employer (no employees), SEC, NPC registration (below thresholds), mandatory e-invoicing (micro e-commerce sellers exempt) | — |

- **Total:** ~₱500–1,000 one-time (or ~₱1.5k–6k with city permits). **₱0/month** if the partner files herself.
- **8% option:** the first ₱250k of yearly sales is tax-free.
- **Filing:** 3× Form 1701Q (May 15, Aug 15, Nov 15) + 1× Form 1701A (Apr 15), all free on eBIRForms, even when ₱0 is due.
- **New manual task after registering:** a BIR invoice for each sale of ₱500 or more. Write the day's invoices in one batch, ~5–10 min/day. Fully electronic invoices need extra BIR system approval; not worth it early.
- **Code impact:** add a `paymongo` adapter behind the existing `PaymentProvider` interface (~1 week). The customer journey stays the same except the Messenger step disappears.
- Not recommended: a PayMongo account from India (needs a registered Indian entity, apostilled documents and weeks of review). International sales use a merchant of record instead (§10.3).

**Other:**
- **Founder's employment contract:** check the moonlighting/outside-business and IP-assignment clauses before building. Build only on personal devices and in personal time.
- **Written partner agreement:** a 1–3 page document covering roles, revenue split, who owns the code/brand/templates, what happens to the merchant account and money if you split up, and the exit terms. DIY draft in 1–3 evenings (free). Notarize in PH (~₱200–500) and optionally have a lawyer review it (~₱5k–15k PH / ₹5k–20k IN, estimate, 1–2 weeks).
- **Brand name + domain (DECIDED: Starlit Invites, `starlitinvites.com` via Cloudflare Registrar, ~₹1,050/yr).** The name was chosen against these rules:
  - Works globally (PH, US, Canada, Europe).
  - Not tied to one occasion (no "wedding" or "debut"), since categories will grow.
  - Easy to say in English, Tagalog and Spanish; avoid a Tagalog-only word.
  - Short enough for QR/short links (`starlitinvites.com/maria-debut`).
  - **`.com` available.** Optionally buy `starlitinvites.ph` and redirect it to `/ph` for local trust and to protect the name.
  - No trademark conflicts in the PH (IPOPHL), US (USPTO) and EU (EUIPO).
  - Check the FB/IG/TikTok handles at the same time.
- **Template assets:** handled by the founder (DECIDED).
- **Privacy:** the PH Data Privacy Act (RA 10173) applies from day one. You need a privacy policy, consent text on the RSVP form and a deletion path. Christening and kids' birthday pages contain **photos of minors**, so see §3.6.

**Rough total to start (launch):** domain (~₱1k–3k/year) + optional partner-agreement notarization (~₱200–500), plus ₱5k–15k if a lawyer reviews the agreement. **No registration costs at launch.** The future registration is ~₱500–1,000 one-time and ₱0/month (see above). This excludes ad spend, hosting and template assets.

## 2. Recommended answers to the open questions (REC)
| Open item | Recommendation |
|---|---|
| Payment gateway | **Phase A (DECIDED, launch):** manual GCash QR + screenshot sent via Messenger + admin approval (§3.4). **Phase B (future, after registration):** **PayMongo** Checkout Sessions + webhooks (GCash, Maya, cards, QR Ph), with Xendit as the fallback. Code sits behind a `PaymentProvider` interface (`manual_gcash`, `paymongo`), so switching is config. |
| Rendering tech | **Remotion**: a few generic compositions render every template from its admin-managed JSON definition (§5), producing the image (`renderStill`), the MP4 (`renderMedia`) and a still for the PDF. **Remotion Player** gives a live in-browser preview at no server cost. Final renders run on a **render worker on the same VPS** (headless Chromium + ffmpeg, a job queue such as pg-boss, one render at a time, ~1–3 min per reel) at no extra cost. If peak-season queues get long, upgrade the VPS or send overflow to Remotion Lambda (pay per render). Check the Remotion license (currently free for small companies of ≤3 people). |
| App stack (DECIDED) | Next.js (TypeScript; UI pages generated with v0) + Payload CMS + Postgres, **self-hosted on one Contabo VPS (Singapore) via Coolify** (free, Docker-based, Git-push deploys). Nightly Postgres backups to Cloudflare R2. Cloudflare free plan in front (CDN, SSL, DNS, Email Routing for `hello@starlitinvites.com`). Cloudflare R2 for uploads and outputs (no egress fees on video downloads); Resend for email; PostHog for the product funnel; Meta Pixel + Conversions API for ad optimization. Vercel's free Hobby plan only for preview links during development (not commercial). **No PHP/shared hosting:** it can't run video rendering, the Node-based admin or the Next.js server. |
| Launch template count | **Prototype has 9** (2026-12-01): debut 2, wedding 2, christening 2, birthday 1, parties & holidays 2 (Christmas, house blessing). Original plan: **6 at launch** (debut 2, christening 2, 1st/7th birthday 1, wedding 1), then **+1–2 per week** up to 9–10 and beyond. This protects the launch date. Each template yields an image, a reel and a print PDF. |
| Who designs | DECIDED: see §9 (founder track + partner Canva track), both via the admin template builder. |
| Admin / CMS | **Payload CMS** (REC): open source, installs inside the same Next.js app, uses the same Postgres, stores uploads in R2. It provides the admin panel, login, roles, media library, drafts/versions and audit history out of the box. A custom "template builder" screen is added inside it. It is free (self-hosted) and saves weeks versus building admin screens by hand. |
| Basic RSVP free forever? | **Yes. Never block guests from RSVPing**, because blocking embarrasses the host. Charge for host-side features instead: per-function headcounts, reminders, CSV export, guest list import, custom questions. |
| Prices (DECIDED launch prices, TO TEST) | Shown on the site as **"launch prices"** so they can rise later:<br>- **Live Invitation ₱399** (hero product).<br>- **Image ₱49** (file only).<br>- **Reel ₱199** (file only).<br>- **Complete bundle ₱499** (Live Invitation + image + reel + print PDF; separately ₱647), the default/anchor.<br>- RSVP Plus order bump ₱99 (₱149 if bought later; only with the Live Invitation).<br>- Custom Touch from ₱999.<br>- Extra re-render ₱49 (two free fixes within 48 h).<br>**Always promote the Complete bundle** (see decision log); single items appear only as secondary options at checkout. ⚠ Each ₱49 order still takes the partner 1–2 min to verify. Test one price change at a time, in sequence. Traffic is too low for A/B tests. |

## 3. MVP functional requirements

### 3.1 Browse
- Landing page per category under the market folder (`/ph/debut`, `/ph/christening`, `/ph/birthday`, `/ph/wedding`), each matched to an ad. **Pages are generated automatically from the category records in admin**, so a new category gets its page with no code.
- Template gallery filtered by occasion. Each card autoplays a short muted reel sample and shows **"Complete set ₱499"** (bundle price; single-item prices appear only at checkout).
- No account needed to browse or build.

### 3.2 Customize (mobile-first)
- The form is **generated automatically from the template's slots and its category's field groups** (both defined in admin). Common fields: names, date/time, venue, map link, message, RSVP deadline, dress code, color palette (2–4 presets per template).
- Occasion-specific sections are reusable **field groups** created in admin and attached to categories, e.g. **entourage list** (wedding), **18 roses / 18 candles / 18 treasures** (debut), **ninong/ninang** (christening/wedding), wish list (Kris Kringle).
- Photo upload (1–5 photos): compress and resize on the client before upload, upload to R2 via signed URL, crop/position in the browser.
- **Reel music:** each template offers 3–5 curated tracks from the founder's library, plus a mute option. The track is trimmed and faded to the reel length.
- Save the draft to localStorage, with a "copy draft link" button to resume on another device (no email at launch).

### 3.3 Preview
- Live Remotion Player preview of the reel and the still. The watermark is a layer inside the composition (`watermark=true`).
- The watermark sits across the center, not in a corner, to discourage screen recording. Accept some leakage.
- **Live Invitation preview:** the full animated page (opener, reveals, music, sections) with a fixed "PREVIEW" ribbon and the RSVP disabled. It is not published at the real slug until payment is approved.

### 3.4 Checkout
- Products: **Live Invitation ₱399 / Image ₱49 / Reel ₱199 / Complete bundle ₱499** (pre-selected). The **RSVP Plus order bump (₱99)** appears only when the cart includes the Live Invitation.
- Collect a mobile number (required, for problem cases). Email is optional (saved for future features; not used at launch).
- **Phase A, manual GCash + Messenger (DECIDED, launch):**
  1. **Pay screen:**
     - The partner's GCash QR and account name.
     - The **exact amount at the standard price** (e.g. ₱499; same for every customer) and a "copy amount" button.
     - The order ID (e.g. `INV-7K3Q`), with "Type this in the GCash message".
     - Short step-by-step help.
  2. **"I've paid: send screenshot on Messenger" button:**
     - Opens `m.me/<page>?text=<pre-filled message>`, e.g. "Hi! I paid for order INV-7K3Q (₱499). Attaching my GCash screenshot. My order link: starlitinvites.com/o/INV-7K3Q-…".
     - Also a **"Copy message"** fallback: copy first, then open Messenger, in case the pre-fill doesn't appear on some devices (Meta documents the `text` parameter, but test on Android, iPhone and desktop).
     - The customer attaches the screenshot and sends.
     - Tapping the button moves the order to `awaiting_verification`. The order page shows "Confirming your payment, usually within 1 hour (8am–10pm PH time)".
  3. **Partner:**
     - Messenger notifies her (Meta Business Suite app). This is the only alert, by design.
     - She opens her **GCash app and confirms the amount and reference number actually arrived.** **Never approve on a screenshot alone** (fake screenshots are common).
     - Then she searches the order ID in admin, enters the GCash reference number, and taps **Approve**, which triggers the render. Or she taps **Reject** and replies in chat with the reason.
     - Duplicate reference numbers are rejected automatically.
  4. **Delivery:**
     - The order page (the link in the customer's own chat message) refreshes itself and shows the download buttons.
     - The partner replies in chat: "Confirmed! Your files are ready: [link]".
  - No card payments, emails or push alerts in Phase A (accepted trade-off).
- **Phase B, PayMongo (future, after registration, §1):** hosted checkout (GCash, QR Ph, Maya, card) confirmed automatically by webhook. The Messenger step is removed. Webhooks must be idempotent.
- Only a confirmed payment (admin approval in Phase A, webhook in Phase B) triggers an unwatermarked render.
- Capture UTM / fbclid / `ref` (event slug that referred the buyer) on the order.

### 3.5 Render & delivery
- After payment, queue render jobs: PNG 1080×1350 (feed) + 1080×1920 (story), MP4 1080×1920 H.264 15–30 s **under 25 MB** (Messenger attachment limit), print PDF 5×7 in at 300 DPI with bleed. Confirm the size the partner prefers locally.
- Orders that include the Live Invitation: the QR code + short link to the invitation page is baked into every output. **Image-only / reel-only orders:** no QR; a small "Made with starlitinvites.com" credit instead.
- Delivery via the **private order page** (`starlitinvites.com/o/<orderId>-<token>`) with download links, plus the partner's Messenger reply. No email at launch. Target: files ready within 3 minutes of approval. Two free re-renders for typo fixes within 48 h (cuts support load).
- Automatic retry on render failure (×2), then an admin alert.

### 3.6 Live Invitation page (`starlitinvites.com/<slug>`, global, not under a market folder; market codes are reserved slugs) (DECIDED)
The hero product, and the **single page** behind every QR code and short link (it replaces the previously planned basic event page).

- **Opener (one tap):**
  - Occasion-specific animation: wax-seal envelope (wedding), starlit sky → rose curtain (debut), clouds parting with a dove (christening), gift-wrap tear (kids' birthday).
  - The tap also starts the background music (browsers only allow sound after a tap).
  - Launch library: **3–4 openers**.
- **Reveal effects:**
  - **Scratch-to-reveal** a gold heart or star to uncover the name or date (canvas; light vibration on Android).
  - **Calligraphy write-on** of the celebrant's name.
  - **Tap-to-unwrap** (ribbon) for a surprise line or the venue.
  - Launch library: these 3.
- **Scroll sections** (animate in on scroll; order and visibility set per template in admin; ~12 types at launch):
  - hero (photo with depth or the reel as cover video), countdown,
  - message/story, photo gallery with shaped reveals,
  - **18 roses / 18 candles / 18 treasures**, entourage, ninong/ninang cards,
  - schedule timeline, venue (map + Waze), dress code with motif swatches, gift notes,
  - RSVP, add-to-calendar, closing "See you there!".
- **Ambient:**
  - Particles: stars, petals or snow (3 styles at launch).
  - **Background music** with a floating mute button (curated tracks shared with reels).
- **RSVP:** submitting triggers a confetti burst and a thank-you.
- **Version by product:**
  - Only orders that include the Live Invitation (Live Invitation or Complete bundle) get a page.
  - **Image-only / reel-only orders get no page and no RSVP.** Their order page offers "Upgrade to the Complete bundle" for the price difference.
- **Performance budget:** must run smoothly on low-end Android inside Messenger's in-app browser:
  - first load under ~1.5 MB before the opener,
  - lazy-load photos, video and music,
  - animate only cheap properties (transform/opacity), cap particle counts,
  - honor "reduce motion" with a calm fallback.
- **Tech:** Motion and/or GSAP ScrollTrigger for scroll animations, canvas for scratch, Lottie for animated decorations. Everything renders from the template's `web` definition (§5).
- Footer: "Made with Starlit Invites", carrying `?ref=<slug>`.
- Open Graph tags: `og:image` = the invitation image, title and description, so Messenger/Viber link previews look good.
- **`noindex` by default. Slugs get a random suffix when guessable. The host can set an optional page password** (minors' photos). Auto-archive 60 days after the event.
- RSVP form: name, attending yes/no, party size, short message, consent checkbox. Honeypot + rate limit, no guest login.

### 3.7 Host dashboard
- **Launch:** no accounts. The private order link (in the customer's Messenger message) opens the dashboard. If the link is lost, the partner resends it in chat. **Future:** email magic-link login + "My invitations" once emails are switched on.
- Free tier: RSVP list + totals. RSVP Plus: per-function headcounts, reminder messages (generates a copyable message + link for Messenger/Viber; no bulk sending in the MVP), CSV export.
- Edit invitation page details (time, venue) without re-rendering.

### 3.8 Custom-touch tier (the only manual workflow)
- "Want it personalized?" CTA opens `m.me/<page>` with the order/draft reference prefilled.
- Admin page: the partner edits the order's props/overrides (colors, extra entourage pages, text), re-renders, then sends the payment link and delivers.

### 3.9 Admin panel (no-code content management, DECIDED)
Built on Payload CMS (§2) at `/admin`. **Rule: adding, editing or removing templates, categories, field groups, prices or market catalogs never needs a code change or redeploy.**

**Access & roles**
- **Owner** (founder): everything, including markets and people's logins.
- **Admin** (partner): templates, categories, **prices** (2026-12-24, `docs/build-plan.md` Section 2), orders, payments approval, custom tier, reports.
- **Editor** (future helper): templates and categories only, with drafts sent for approval.
- Login with email + password and 2FA. An audit log records who changed what.

**Categories** (occasions)
- Create, edit, reorder, hide or archive.
- Fields:
  - Basics: name, URL slug, description, hero image/reel.
  - SEO: title and description.
  - Parent category, for sub-categories (e.g. Birthday → 1st birthday, 7th birthday).
  - Which markets show it, and its sort order per market.
  - Field groups to include (e.g. entourage).
  - **Seasonal window:** auto-show/hide dates, e.g. Christmas party from Sep 1 to Dec 31.
- Saving a category creates its landing page automatically (§3.1).

**Templates**
- Create, edit, duplicate, publish/unpublish, or archive.
- Fields:
  - Name, categories (one template can sit in several), markets, style tags (elegant/modern/floral…), colors.
  - Formats: image, reel, print PDF.
  - Price tier, featured flag, sort order.
- **Template builder screen (custom Payload view):**
  1. Upload layers: background image/video loop, decorations (PNG/SVG), frames/masks, Lottie animations, fonts, music tracks. These come from the media library.
  2. Place **slots** by dragging boxes on a live 1080×1920 preview: text slots (field key, label, font, size, color, alignment, max length) and photo slots (shape/mask, frame). Exact numbers can also be typed in.
  3. Pick **animation presets** per layer/slot (fade, slide, zoom, typewriter, sparkle…) and set the scene timing.
  4. Define 3–4 **palettes** (color sets) and the music choices.
  5. Live preview with sample data and the watermark, then **Publish**.
- **Versioning:**
  - Editing a published template creates a new version. Orders stay tied to the version they were made with, so re-renders always match.
  - "Remove" means **archive**: hidden from customers, but kept for existing orders. Hard delete is only allowed if a template has never been ordered.

**Prices & markets**
- Owner edits the price list per market and tier, and the order bump price.
- Owner sets each market's category order and featured templates on its home page.
- Turning on a brand-new market still needs one-time setup (payment provider, legal pages).

**Operations**
- Orders list with status, re-render, refund link (via the payment dashboard), per-template and per-category sales.
- Manual GCash approval queue (§3.4).
- Custom-tier edits (§3.8).
- Reported invitation pages queue with an "unpublish" action (§3.12).

### 3.10 Legal pages (required before payment providers approve the site)
- **Terms of Service.**
- **Refund policy for digital goods:**
  - No refund after files are downloaded.
  - Full refund if a render fails, or if files aren't delivered within 24 h of payment confirmation.
  - Two free typo re-renders within 48 h (§3.5).
- **Privacy policy** under the PH Data Privacy Act: what data is collected, why, how long it's kept (§3.12), and a contact for deletion requests.
- Linked in the footer and on checkout. Start from a reputable template and adapt it; a lawyer review is optional.
- A cookie-consent banner is added only when EU/UK markets launch.

### 3.11 Customer support (keeps the partner's workload low)
- **FAQ page:** prices, how payment works, delivery time, edits/typos, refunds, printing tips, RSVP.
- **"Find my order" page:** order code + mobile number → order page with download links, without contacting support.
- **Messenger is the single help and payment-confirmation channel.** The partner uses saved replies for the top FAQs and for "payment confirmed".
- **No automatic emails at launch** (future: order received, payment confirmed, files ready).

### 3.12 Uploaded photos & public pages
- Delete original uploaded photos **30 days after delivery**. Rendered files stay downloadable for 90 days. Invitation page photos are removed when the page auto-archives (60 days after the event).
- Each invitation page has a small **"Report this page"** link that feeds the admin queue (offensive content, misuse).

## 4. Non-functional requirements
- **Responsive on phone and desktop:** design mobile first, then a proper desktop layout (e.g. editor with preview and controls side by side). Not a stretched phone layout.
- Must perform on low-end Android over slow mobile data: gallery under 2 s on 4G, lazy-loaded video samples, compressed uploads.
- Shareability: the reel plays inline when **sent as a file** in Messenger/Viber; the event link shows an image preview (validate with the Facebook Sharing Debugger).
- Payments are idempotent; renders are reproducible from stored props.
- Low, flat running cost: ~₹875–1,030/month all-in at launch (§13).
- **The PH site is fully in English** (DECIDED). Keep all UI text in translation files from day one, so later markets (Spain, Italy, Quebec) can add languages without code changes. Currency and locale are config.
- No trademarked characters in templates.

## 5. Architecture (one engine, config-driven)
```
Market   = { code (ph|us|ca|uk|es…), live, locales[], currency, priceList, paymentProviders[], occasions[] (shown + order),
             printSize, defaultShareApps[], legalPages, seasonalCalendar }
Category = { id, name, slug, parentId?, description, heroMedia, seo, markets[{code, sortOrder}], fieldGroupIds[],
             seasonalWindow{start,end}?, status: draft|live|archived }
FieldGroup = { id, name (e.g. Entourage, 18 Roses), fields[{key, label, type: text|longtext|date|time|list|photo, required, max}] }
Template = { id, productType (invitation|greeting_card later), categoryIds[], markets[], styleTags[], formats[],
             priceTier, featured, sortOrder, status: draft|published|archived, currentVersionId }
TemplateVersion = { id, templateId, version, engine: "layered_v1" | "custom:<compositionId>",
             definition(JSON: canvas sizes, layers[], slots[], animations[], scenes/timing, palettes[], musicTrackIds[],
                        web: { opener, reveals[{type: scratch|writeOn|unwrap, targetSlot}], sections[{type, order, visible}],
                               particles, musicTrackId }),
             createdBy, createdAt }   ← immutable once published; orders reference this
Asset    = { id, kind: image|video|lottie|font|music, file (R2), source/notes }
Order    = { id, market, templateVersionId, props(JSON), status: draft→pending_payment→paid→rendering→delivered|failed|refunded,
             products[], bumpRsvpPlus, amount, currency, contact, utm, refSlug }
             (status adds awaiting_verification between pending_payment and paid)
Payment  = { orderId, provider: manual_gcash|paymongo, providerRef (GCash ref no., unique; entered by admin at approval),
             messengerSentAt, status, amount, verifiedBy, verifiedAt }
RenderJob= { orderId, format, status, outputKey, attempts }
Event    = { slug, orderId, hostId, details(JSON), visibility, password?, rsvpTier, archiveAt }
Rsvp     = { eventId, name, attending, partySize, message, consentAt }
Host     = { email, phone }
```
- Next.js app (pages + API routes) → Postgres. Uploads go to R2 → render job queued → render worker on the VPS (Remotion) → outputs to R2.
- Payment confirmed (admin approval now; PayMongo webhook in future) → mark paid → enqueue renders → files appear on the private order page (email delivery in future).
- Adding an occasion, language or currency means adding template + config records. No new product code (principle: ONE invitation engine; templates, languages, occasions and currencies are configuration).
- **How templates work without code:**
  - The founder writes a generic Remotion composition (`layered_v1`) plus a library of animation presets once.
  - Every template is just data (a `TemplateVersion.definition`) that this composition reads, both for the in-browser preview and for server renders.
  - The engine field allows a hand-coded `custom:<compositionId>` template for rare special designs.
  - **Code is needed only for new animation presets or new engine capabilities, never for a new template or category.**
- Catalog pages are cached and refreshed on publish (Next.js on-demand revalidation), so admin changes go live within seconds.

## 6. Build order (~11 weeks part-time; PH full launch ~early Mar 2027)
> **Replaced on 2026-12-24 by `docs/build-plan.md`** (sections, checks and targets, starting from the finished screens). The table below is kept for reference.

The admin template builder adds about a week, and the Live Invitation adds about two. After launch, the partner can add templates (including their Live Invitation setup) without the founder.

| Week | Deliverable |
|---|---|
| 0 | Prerequisites (§1) running in parallel; **register `starlitinvites.com` on Cloudflare** and claim the social handles; partner collects ~20 reference invites per occasion. Develop locally, with Vercel free previews (₹0 hosting until launch). |
| 1 | Repo + Next.js + **Payload CMS** (Postgres, R2 uploads, roles) + Market/Category/FieldGroup/Template collections + `/[market]` routing (only `ph` live) |
| 2 | **Generic layered template engine** (`layered_v1`) reading a JSON definition, with 4–6 animation presets and the watermark layer; Remotion Player preview; first debut template entered as data |
| 3 | **Admin template builder** (layer upload, drag-to-place slots, presets, palettes, music, live preview, publish + versioning); customer form generated from slots + field groups; photo upload |
| 4 | Render worker + job queue (PNG/MP4/PDF) + QR/short link; GCash pay page (standard price + order code) + "send screenshot on Messenger" button (pre-filled `m.me` link + copy fallback) + admin approve/reject → render → private order page with downloads (`PaymentProvider` interface ready for PayMongo) |
| 5 | **Live Invitation core:** page renderer from the template's `web` definition, ~12 section types, 3–4 openers, scroll animations, RSVP (+ confetti) + basic host dashboard, OG link previews; image/reel-only outputs get the small credit instead of a QR |
| 6 | **Live Invitation effects + admin:** scratch / write-on / unwrap reveals, 3 particle styles, background music; `web` block in the admin template builder (opener, reveals, section order, particles, music); preview mode (PREVIEW ribbon, RSVP disabled); **performance pass on low-end Android + Messenger in-app browser** |
| 7 | **Buy the Contabo VPS, install Coolify, deploy production + nightly backups**; **soft launch to friends/family**; fixes |
| 8 | **6 launch templates added through admin** (founder + partner); category landing pages from admin; legal pages + FAQ + "find my order" (§3.10–3.11); PostHog funnel, Pixel + CAPI; **start the 2-week ad test** (₱5–10k, §11) |
| 9–10 | RSVP Plus bump + dashboard features, custom-tier flow, report-page queue + photo cleanup job (§3.12), fixes from ad-test data; +1–2 templates/week via admin |
| 11 | Review the metrics in §8 and decide on prices/templates for scaling; review the manual payment load (orders/day, approval time); registration + PayMongo stays in the **future plan** until a trigger in §1 is hit |

Not in the MVP (DECIDED): full guest management, bulk sending, languages other than English, live US/CA/EU markets (the architecture is ready; launch per §10.5), greeting cards, native mobile apps, Etsy.

## 7. ⚠ Founder manual-work flags
- **Manual GCash + Messenger verification (Phase A):**
  - The partner handles every order in Messenger → GCash app → admin, ~1–2 min each.
  - Slow approval hurts sales, so track time-to-approve.
  - It stops scaling at roughly 15–20 orders/day, which is the trigger to register and automate (§1).
- **New templates are added in the admin builder, by the founder or the partner, with no code.** It is still creative time: plan ~1–3 h per template. Only new animation presets need the founder's dev time. Palettes give each template several looks.
- Custom tier: the partner handles it; cap weekly slots so it doesn't grow without limit.
- Refunds/disputes and typo re-renders: the self-serve 48 h re-render keeps these down.
- Render failures: automatic retry + alert, never silent.

## 8. Metrics instrumentation
PostHog events: `landing_view → template_select → form_start → preview_view → checkout_start → paid`. Also track Live Invitation opens per event (guest views, opener taps, scroll depth, RSVP rate), share-link vs download usage, AOV, bump take rate, `% events with ≥1 RSVP`, `% orders with refSlug` (viral loop), and custom inquiries/conversions (logged by the partner in admin).

## 9. Design, references & template production

### 9.1 Reference sites (design references)
**Founder-selected references:**

| Site | Link | Use as reference for | Patterns to adapt |
|---|---|---|---|
| Paperless Post | [paperlesspost.com](https://www.paperlesspost.com/) | Template designs, catalog, premium feel | Catalog by occasion → theme → style (elegant/modern/floral); invitation page built from blocks (schedule, directions, photos); envelope-reveal animation |
| Paper Source (Paperless Post wedding collection) | [papersource.com – wedding collection](https://www.papersource.com/collections/wedding-paperless-post) | Wedding invitation collection and range | Range and variety of wedding designs; collection layout (blocked automated fetch; review manually) |
| Renderforest Invitation Maker | [renderforest.com/invitation-maker](https://www.renderforest.com/invitation-maker) | Reel/video invitation templates and editor | Reel editor (text/colors/music); aspect-ratio filter (9:16 / 4:5) |
| Greetings Island | [greetingsisland.com](https://www.greetingsisland.com/) | Large occasion catalog; future product expansion (more invitation and card types in one place) | Occasion-first catalog including baptism/christening; one-tap Yes/Maybe/No RSVP without sign-up; RSVP deadline + guest cap; AI "describe your event" design (later feature) |
| Partiful (create flow) | [partiful.com/create](https://partiful.com/create?referrer=landing) | Website style, design and user experience (founder's favorite) | The invitation page is the product; "who's coming" social proof; fun RSVP questions (song request); playful microcopy; fast create flow; inline editing |

**Additional references:**
- [Minted](https://www.minted.com/): premium invites plus a matching site
- [Joy](https://withjoy.com/) and [Zola](https://www.zola.com/): RSVP dashboards
- [Canva](https://www.canva.com/): the quality bar to beat in the Philippines

Template content and IP are the founder's responsibility (DECIDED).

### 9.2 Website style (DECIDED: elegant premium + playful touches)
- Elegant serif display type + clean sans-serif body; soft palettes per occasion; warm, playful microcopy (English).
- Tech: Next.js + Tailwind + shadcn/ui + Motion (animation library). Design key screens in Figma (free) first.
- Key screens:
  - Home: hero with autoplaying sample reels.
  - Occasion landing pages.
  - Gallery with filters (occasion, style, format, color).
  - Mobile editor: live preview on top, tap text on the preview to edit it (Partiful-style), bottom-sheet controls.
  - Checkout.
  - **Live Invitation page** (the guest-facing hero): opener, scratch/write-on/unwrap reveals, scroll-animated sections, music, RSVP with confetti (§3.6).
- Catalog data model supports any future occasion or product (greeting cards, save-the-dates, thank-you cards) with no new code.

### 9.3 Template production: two parallel tracks
- **Track A (founder):**
  - Builds the generic engine and the animation presets once.
  - Creates templates in the admin builder like anyone else.
  - Assets: founder's choice (AI-generated images, fonts, Lottie animations, background video loops, etc.).
  - Writes a hand-coded `custom:` template only for rare special designs.
- **Track B (partner, Canva):**
  - She designs invitation layouts in Canva.
  - She exports the background, decorations and frames as separate PNG/SVG layers, **with no text baked in**.
  - **She uploads them herself in the admin template builder,** places the text/photo slots, picks animations, palettes and music, previews, then publishes. No handoff to the founder is needed.
- **Template kit spec (shared by both tracks):**
  - Canvas 1080×1920 (reel/story) + 1080×1350 (feed); 5×7 in at 300 DPI for print.
  - Safe zones; named slots (`title`, `date`, `venue`, `photo1`…); 3–4 palette variants.
- **Variety multiplier:** 10 base templates × palettes × 2 layouts ≈ 50+ looks.
- **Art direction:** a moodboard per occasion (debut: gowns, roses, gold/pastel; christening: soft whites, doves, florals; kids: playful themes with no trademarked characters).
- ⚠ Ongoing creative work for both people; plan 2–4 new templates/month in peak season.

## 10. Markets, categories & roadmap

### 10.1 Domain & routing (DECIDED)
- One global `.com` with a folder per market: `/ph` (launch), then `/us`, `/ca`, `/uk`, `/es`, `/it`…
- Europe is **several markets, one per country/language**, not one `/eu`.
- Canada launches in English; Quebec/French comes later (Quebec has French-language rules for businesses).
- Detect the visitor's country (Cloudflare `CF-IPCountry` header) and **suggest** the right market with a banner. Never force a redirect. Remember the choice in a cookie.
- Tell Google which folder serves which country/language (`hreflang` tags).
- Invitation pages and QR codes stay global and short (`starlitinvites.com/<slug>`); all market codes are reserved slugs.

### 10.2 What a market controls
| | Philippines (launch) | USA / Canada (Q1 2027) | Europe (UK first, then Spain/Italy) |
|---|---|---|---|
| Language | English (whole site) | English (French for Quebec later) | Local language per country |
| Categories & templates | PH-specific catalog, managed in admin | US/CA catalog, managed in admin | Per-country catalog, managed in admin |
| Currency / pricing | PHP, priced locally (§2) | USD / CAD, priced locally (TO TEST; US custom video invites sell ~$20–70) | GBP / EUR (TO TEST) |
| Payments | Manual GCash → PayMongo (§1) | Merchant of record (see §10.3) | Merchant of record |
| Sharing apps | Messenger, Viber | iMessage/SMS, email | WhatsApp |
| Print size | 5×7 in | 5×7 in / US Letter | A5 / A6 |
| Local wording | ninong/ninang, entourage, debut | godparents, wedding party | local equivalents |
| Privacy | PH Data Privacy Act (RA 10173) | US state laws, Canada PIPEDA | GDPR + cookie consent |

### 10.3 Payments & tax outside the Philippines (REC)
- Use a **merchant of record** (e.g. Paddle or Lemon Squeezy). It sells on our behalf, handles US sales tax, Canadian GST/HST and EU/UK VAT, and **pays out to the founder's Indian bank account in his name**.
- Fees are roughly 5% + a small fixed fee per sale. Verify the current rates and that Indian sellers are accepted.
- Alternative: our own Stripe account + registering for VAT/sales tax ourselves. ⚠ Heavy recurring admin; not recommended.
- Code: add a `merchant_of_record` adapter behind the existing `PaymentProvider` interface.

### 10.4 Template categories per market (invitations only)
All of these are category records created in admin (§3.9) and switched on per market. The lists below are the starting catalog, not code.

- **Philippines launch:** debut, christening, 1st/7th birthday, wedding. **Plus (founder, 2026-11-30) a "Parties & holidays" group** in the catalog: housewarming & house blessing, barkada night, Christmas party, Noche Buena, New Year / Media Noche, Kris Kringle, despedida, welcome home / balikbayan, family & class reunion, fiesta, graduation, retirement. Weddings, baby and birthday groups also gain sub-types (save the date, engagement party, bridal shower, baby shower, gender reveal, milestone birthdays). Templates for the new types are added through admin as they're made (launch count still REC: 6).
- **Philippines seasonal, near launch (fill slow months):** graduation parties (Mar–Jun 2027). Valentine's parties and Lunar New Year (~Feb 6, 2027; Chinese-Filipino community) only if their templates are ready by mid-January; otherwise target 2028.
- **Philippines holiday invitations, built for the 2027 season** (the PH Christmas season starts in September):
  - Christmas party: office/company, family reunion, school/class, friend group.
  - Noche Buena dinner.
  - Kris Kringle / Monito-Monita exchange-gift party (wish list section).
  - New Year's Eve / Media Noche party.
  - Filipino motifs such as the *parol* star lantern.
- **USA / Canada:** birthdays, baby shower, wedding, quinceañera, Filipino-American debut, Indian-American wedding. Seasonal: holiday parties, Secret Santa / White Elephant, Hanukkah, New Year's Eve, Halloween, Thanksgiving/Friendsgiving.
- **Europe:** wedding, baptism, **First Communion** (big in Spain, Italy, Portugal). Seasonal: Christmas, New Year's Eve (Nochevieja), Three Kings (Reyes Magos, Jan 6).
- **Year-round seasonal calendar** (lives in market config): Lunar New Year, Valentine's, graduation, Mother's Day, Halloween, Thanksgiving, Christmas, New Year. Launch each season's templates and ads 4–8 weeks before the date.
- **Greeting cards** (Christmas cards, holiday photo cards, New Year greetings): separate product line, not in the MVP (see the decision log).

### 10.5 Expansion roadmap
| When | Step |
|---|---|
| ~Early Mar 2027 | PH full launch (`/ph`): core occasions with Live Invitations; graduation templates added via admin by ~mid-Mar |
| Q1 2027 | `/us` + `/ca` (English): merchant of record, US/CA categories, US/Letter print size; marketing via Instagram/TikTok content + optional Etsy listings for niche custom invites (US Facebook ads are expensive) |
| After US/CA | `/uk` (English, GBP, GDPR + cookie consent) |
| Later | `/es` or `/it` with a native-speaking partner; India |
| Sep 2027 | PH holiday invitations live for the Christmas/New Year season |

## 11. Market insights & go-to-market

### 11.1 Philippines (launch market)
- Registered marriages are declining: 414,213 (2023) → 371,825 (2024), per the Philippine Statistics Authority. **Non-wedding occasions (debut, christening, kids' birthdays) matter.**
- Invitations carry social weight. Older relatives and principal sponsors (ninong/ninang) expect printed cards. Most hosts mix print for elders with digital for everyone else → **always offer the print PDF.**
- Filipino wedding invites often include extras: entourage list, RSVP card, directions.
- Default Canva templates are seen as low-effort; custom/premium design is valued.
- **Messenger is used by ~90.6% of online Filipinos; WhatsApp ~37.6%** (Digital 2026). Viber is also big. → Outputs must share well on Messenger and Viber.
- Heavy social media use (~33h50m/week, including video). **GCash holds ~89% of domestic wallet share.**
- Competition: Canva, small Facebook/Raket.ph sellers, Fiverr freelancers, Etsy templates. Few branded businesses with a fast, clear process.
- **Our gap:** one design delivered as image + reel + print PDF + hosted page with RSVP and entourage.

### 11.2 USA / Canada and Europe (later markets)
- **USA:** a very crowded DIY market (Partiful, Evite, Paperless Post, Apple Invites, Greenvelope, Joy, Canva).
  - Etsy has ~2.29M "invitation template" listings at a median ~$3.29, and searches are down ~20% YoY → **don't compete on generic templates.**
  - Gaps: done-for-you custom video invites ($20–70 on Etsy) and cultural niches (bilingual quinceañera, Filipino-American debut, Indian-American wedding).
  - Facebook CPM is ~$16+, so lead with Instagram/TikTok content and Etsy.
- **Europe:** fragmented by language and WhatsApp-first.
  - Price points seen: ~£14.50 per WhatsApp invite design; ~€149 for a digital wedding invitation package.
  - Southern Europe has 30–40% lower ad CPMs than the UK/Germany.
  - Needs a native-language partner; GDPR applies.

### 11.3 Go-to-market (Philippines)
- **Channels:** Facebook page + Messenger inbox (primary), Instagram, TikTok.
- **The product's own reels are the ad creatives.** Every ad, post and landing page **promotes the Complete bundle (₱499)**, showing all 4 pieces (Live Invitation, image, reel, print PDF) and the "save ₱148" value. Never advertise single items.
- **First ad test (2 weeks, from build week 8):**
  - ~6–10 sample designs and 3–4 sample reels.
  - ₱5,000–10,000 Meta ad spend targeting Filipino parents planning debuts and christenings.
  - The partner handles every inquiry.
- **One landing page per occasion**, matched to its ad, with the Complete bundle as the only call to action ("Create your complete invitation set: ₱499").
- **Built-in growth loop:** every invite's QR/short link → invitation page with "Made with Starlit Invites" → new customers (tracked via `refSlug`).
- **Later:** Etsy for US diaspora niches; organic content per season (§10.4).

## 12. Risks & mitigations
| Risk | Mitigation |
|---|---|
| Seasonality (wedding/debut peaks, slow months) | Seasonal calendar per market (§10.4); graduation and holiday categories |
| Volatile PH ad costs; possible Meta ad account restrictions | Small tests before scaling; keep organic TikTok/IG content; add a second admin on the ad account |
| Digital-only invites feel disrespectful to older guests | Print-ready PDF in every bundle |
| Founder's limited time (full-time job) | Self-serve flows, FAQ + "find my order", custom tier is the only manual work; launch with 6 templates |
| Manual GCash verification load and personal wallet limits/flags | Order codes in the GCash message and Messenger message for fast matching; posted confirmation hours; register + PayMongo when a §1 trigger is hit |
| Fake GCash screenshots | Approve only after seeing the money in the GCash app; duplicate reference numbers rejected |
| Launch date slips | 6-template launch; cut scope, not quality |
| Guest data and minors' photos | `noindex`, optional password, photo deletion (§3.12), privacy policy (§3.10) |
| Trademarked characters in templates | Not allowed |
| Render queue backlog in peak season | Show customers an honest ETA; upgrade the VPS plan or send overflow renders to Remotion Lambda |
| Single server goes down or is lost | Nightly Postgres backups + all files in R2; Coolify redeploy onto a new VPS within hours; uptime alert (free monitor) |
| Contabo CPUs slower than expected (shared/oversold) | Benchmark one reel render in week 7; if over ~3 min, switch to OVHcloud VPS-2 Singapore (~₹939/mo, daily backups included) |

## 13. Budget overview (researched 27 Nov 2026; confirm final price and tax at checkout)
FX used: ₹94/USD, ₹109/EUR. Indian cards add ~1.5–3.5% forex markup on USD/EUR charges.

| Item | When | Cost |
|---|---|---|
| `starlitinvites.com` on Cloudflare Registrar (at cost; free WHOIS privacy) | Now | **~$11.17/yr ≈ ₹1,050** (renewals at cost; .com wholesale may rise up to 7%/yr through 2029) |
| Development hosting (local + Vercel free previews) | Until launch | ₹0 |
| **Contabo Cloud VPS 4, Singapore** (4 vCPU / 8 GB / 100 GB, fair-use traffic), 12-month term | ~2 weeks before launch | **~$8.38/mo incl. Singapore fee ≈ ₹790/mo (~₹9,450/yr)**, + up to 18% GST if charged. The price is from a third-party listing; confirm at checkout. Paid backups add-on optional (we back up to R2 instead). |
| Coolify, Payload CMS, Next.js, Postgres, GitHub | — | ₹0 (open source / free) |
| Cloudflare CDN, SSL, DNS, Email Routing | — | ₹0 |
| Cloudflare R2 (10 GB free, no egress fees), Resend (3,000 emails/mo free), PostHog (1M events/mo free) | — | ₹0 at launch volumes |
| Remotion license | — | ₹0 for companies of ≤3 people (verify the current terms) |
| First ad test | Build week 8 | ₱5,000–10,000 |
| Partner agreement (notarization; optional lawyer review) | Anytime | ₱200–500 (+ ₱5k–15k) |
| PH business registration + PayMongo (**future plan**): DTI + BIR + invoices + books + notarization; city permits optional (§1) | When a §1 trigger is hit | ~₱500–1,000 one-time (~₱1.5k–6k with city permits); ₱0/month (partner files herself) |
| Fallback server if Contabo is too slow: OVHcloud VPS-2 Singapore (4 vCPU / 8 GB, daily backups included) | Only if needed | $9.99/mo on a 12-month term ≈ ₹939/mo (or $11.75 monthly) |

**Tech running cost:** domain ₹1,050/yr + VPS ~₹9,450/yr ≈ **~₹10,500–12,400 in year 1 (~₹875–1,030/month all-in)**, excluding ads.

## 14. Verification (MVP acceptance)
1. On a throttled low-end Android, go from landing page to "send screenshot on Messenger" in under 5 minutes.
2. The `m.me` button opens the page chat with the pre-filled message (order ID, amount, order link) on Android, iPhone and desktop. Where the pre-fill doesn't appear, "Copy message" + paste works.
3. After admin approval, the order page shows downloads within 3 minutes with no watermark. The preview always shows the watermark. A duplicate GCash reference is rejected. Approving twice doesn't double-render. A wrong-amount payment can't be approved without the admin editing the amount.
4. The MP4 is under 25 MB and plays inline when sent in Messenger and Viber; the PNG looks sharp in both.
5. The event link pasted into Messenger shows the invitation image (Sharing Debugger clean).
6. The QR code on a printed 5×7 PDF scans and opens the invitation page.
7. A guest RSVP appears in the host dashboard; RSVP Plus features appear only when bought.
8. A password-protected invitation page blocks access without the password; the page is `noindex`.
9. Ad-sourced orders show UTM/fbclid; the Purchase event reaches Meta via CAPI.
10. Every customer screen (home, gallery, editor, checkout, invitation page, dashboard) works and looks right on a phone (360 px wide) and on a desktop (1440 px).
11. `/ph/...` pages load; non-live market folders (e.g. `/us`) are hidden or show "coming soon". A visitor from outside the PH sees the country-suggestion banner, not a forced redirect. A host can't create an event slug that matches a market code.
12. Terms, refund and privacy pages are linked from the footer and checkout. "Find my order" returns the order page for a valid order code + mobile number.
13. Reel music can be chosen or muted, and the exported MP4 keeps the choice. Original uploads are deleted 30 days after delivery. "Report this page" creates an admin queue item, and unpublishing hides the page.
14. **No-code admin:** with no deploy, the partner (Admin role) creates a new category with a seasonal window and a field group, then builds and publishes a template from uploaded Canva layers. Both appear live on `/ph` within a minute, with an auto-generated landing page and form. The category hides itself outside its seasonal window.
15. Editing a published template creates a new version, and re-rendering an old order still produces the original design. Archiving a template hides it from customers, but its existing orders still re-render. An Editor-role user can't change prices or markets.
16. The entire PH site UI is in English.
17. **Hosting:**
    - Production runs on the Contabo VPS via Coolify behind Cloudflare, and a Git push deploys automatically.
    - A test reel renders on the VPS in ≤3 min while the site stays responsive.
    - A nightly Postgres backup appears in R2, and restoring it to a fresh server works.
    - `starlitinvites.com` and `www` load over HTTPS.
18. **Live Invitation:**
    - On a low-end Android inside Messenger's in-app browser, the opener plays smoothly. The tap starts the music, and the mute button works.
    - Scroll animations don't stutter, and the scratch-to-reveal works by finger.
    - With "reduce motion" turned on, the page shows the calm fallback.
    - The first load before the opener is under ~1.5 MB.
    - The paid page publishes at the real slug only after approval. The preview shows the "PREVIEW" ribbon with the RSVP disabled.
    - An image-only or reel-only order creates no invitation page. Its files show the small "Made with starlitinvites.com" credit and no QR.
    - The partner can change a template's opener, reveal, section order, particles and music in admin with no code, and it goes live within a minute.
