# Functional Requirements & Customer Journeys: Digital Invitation & Reel Platform (Philippines MVP)

## 0. About this document
- **Purpose:** defines *what* the product offers and *how* each type of user moves through it, as numbered functional requirements (FR-xx).
- **Companion to:** the main build plan (`docs/plan.md`), which covers tech stack, architecture, build order, budget and markets.
- **Works with any AI tool:** self-contained, plain Markdown, no chat history needed.
- **Status labels:**
  - **DECIDED:** confirmed by the founder.
  - **REC:** recommendation awaiting confirmation.
  - **TO TEST:** settle with real data.
  - **OPEN:** unresolved.
- **Scope:** Philippines launch (`/ph`), whole site in English. Other markets reuse the same flows with different categories, prices and payment methods.

---

## 1. What we offer

### 1.1 Free (no payment, no account)
| Offer | Details |
|---|---|
| Browse templates | Gallery by occasion group, each with sub-types (founder, 2026-11-30): **Debut** · **Weddings** (wedding, save the date, engagement party, bridal shower, despedida de soltera, anniversary & vow renewal) · **Baby & binyag** (christening, baby shower, gender reveal, baby dedication) · **Birthdays** (1st, 7th, kids' party, milestone) · **Parties & holidays** (housewarming & house blessing, barkada night, Christmas party, Noche Buena, New Year / Media Noche, Kris Kringle, despedida, welcome home / balikbayan, reunions, fiesta, graduation, retirement). Groups without designs yet show "new". **Each design belongs to one occasion** (founder, 2026-12-01): its own wording, lists and art; no design is cross-listed under two occasions. The catalog is `/ph/templates` with occasion tabs. |
| Customize | Fill in event details. Every photo frame starts with the design's **animated artwork** (founder, 2026-12-01): keep it, or swap in your own photo frame by frame; **no photo is required**. Upload photos, pick a color palette and reel music |
| Watermarked preview | Live preview of the image and the reel (watermark across the center) **and of the full Live Invitation** (with a "PREVIEW" ribbon and the RSVP disabled) |
| Invitation page + RSVP | Included with **orders that include the Live Invitation** (Live Invitation or Complete bundle): one page at `starlitinvites.com/<slug>` with details, map and RSVP. The host sees the RSVP list and totals. Image-only / reel-only orders are **files only** (no page, no RSVP). |

### 1.2 Paid products (one-time; DECIDED launch prices, TO TEST; shown on the site as "launch prices")
| Product | What the customer gets | Starting price |
|---|---|---|
| **Live Invitation** (hero product, DECIDED) | A premium, animated, scrollable invitation website guests open from one link (§4):<br>- one-tap opener (envelope, starry sky, curtain…),<br>- scratch-to-reveal / calligraphy / unwrap effects,<br>- scroll-animated sections, background music, RSVP with confetti. | **₱399** |
| **Image** (file only) | High-res invitation image in 2 sizes: feed 1080×1350 (4:5) + story 1080×1920 (9:16). No invitation page or RSVP. Carries a small "Made with starlitinvites.com" credit (no QR) | **₱49** |
| **Reel** (file only) | MP4 video invitation 1080×1920, 15–30 s, with music, under 25 MB (plays inline in Messenger/Viber) + a cover image. No invitation page or RSVP. Carries the small credit (no QR) | **₱199** |
| **Complete bundle** (default, highlighted) | **Live Invitation** + Image (both sizes) + Reel + **print-ready PDF** (5×7 in, 300 DPI, with bleed) for printed copies for elders/sponsors. All files carry the QR code + short link to the Live Invitation | **₱499** (separately ₱647) |
| **RSVP Plus** (add-on; only with the Live Invitation) | Advanced guest features (see §1.3) | ₱99 at checkout (order bump); ₱149 if bought later |
| **Custom Touch** (premium) | The partner personalizes the design: colors, extra pages (e.g. full entourage), layout tweaks, special requests | From ₱999, quoted per request |
| Extra re-render | Change details on finished files after the free 48 h fix window | ₱49 per re-render |

Files from orders that include the Live Invitation carry a small QR code and short link (`starlitinvites.com/<slug>`) to it. Guests can be sent the link instead of, or alongside, the files. Image-only and reel-only files carry only a small "Made with starlitinvites.com" credit.

**Promotion rule (DECIDED): always promote the Complete bundle (₱499).** Ads, posts, landing pages, the home page, template cards and Messenger replies lead with it. Single items appear only as secondary options: on the checkout product picker, and (founder, 2026-11-30) as clear, readable cards **under** the complete set in the home pricing section, each showing what it includes, "file only" where it applies, and the price difference to the complete set. The complete set stays first, biggest and the default CTA. ⚠ Each ₱49 order still takes the partner 1–2 min to verify.

### 1.3 Free vs RSVP Plus
| Feature | Basic (included with the Live Invitation / bundle) | RSVP Plus |
|---|---|---|
| Live Invitation page with details, map, schedule, entourage, photos | ✅ | ✅ |
| Guests RSVP (never blocked, no guest limit) | ✅ | ✅ |
| RSVP list + totals (attending / maybe / not attending / headcount) | ✅ | ✅ |
| Edit invitation page details anytime | ✅ | ✅ |
| Per-function headcounts (e.g. ceremony vs reception) | — | ✅ |
| Custom RSVP questions (meal choice, song request, etc.) | — | ✅ |
| RSVP deadline + plus-one limits | Deadline only | ✅ Both |
| Reminder messages (ready-to-copy text + link for Messenger/Viber) | — | ✅ |
| Guest list import + "who hasn't replied" tracking | — | ✅ |
| CSV / Excel export | — | ✅ |
| Password-protected page | ✅ | ✅ |
| Hide "Made with Starlit Invites" footer | — | — (never removed; it's our growth loop) |

---

## 2. Users & roles
| Role | Who | Needs an account? |
|---|---|---|
| **Visitor** | Anyone browsing | No |
| **Host / Customer** | Person creating and paying for an invitation (often a parent for debuts/christenings) | No account at launch; access via a private order link (§3.8) |
| **Guest** | Receives the invite, views the invitation page, RSVPs | Never |
| **Admin** | The partner: payments, templates, categories, custom tier, support | Yes (admin panel) |
| **Owner** | The founder: everything, including prices, markets and users | Yes |
| **Editor** | A future helper: templates and categories only | Yes |

---

## 3. Host / customer journey (end to end)

```mermaid
flowchart TD
  A[Sees ad / shared invite / search] --> B[Lands on category page]
  B --> C[Browses gallery & picks template]
  C --> D[Customizes: details, photos, palette, music]
  D --> E[Watermarked live preview]
  E -->|edit| D
  E --> F[Chooses product + optional RSVP Plus]
  F --> G[Enters name + mobile, email optional]
  G --> H[Pays via GCash QR on the website]
  H --> H2[Taps 'Send screenshot on Messenger': chat opens with pre-filled order message, attaches GCash screenshot]
  H2 --> I[Awaiting verification: partner checks GCash app]
  I -->|approved in admin| J[Files render]
  I -->|rejected, reason in chat| H
  J --> K[Private order page shows downloads + partner replies in chat]
  K --> L[Shares the Live Invitation link on Messenger/Viber + prints PDF]
  L --> M[Live Invitation live, guests RSVP]
  M --> N[Host dashboard: track RSVPs, edit page, upgrade]
  N --> O[After event: archive, come back for next event]
  E -.->|wants personal design| P[Custom Touch via Messenger]
```

### 3.1 Discover
- **What happens:** the customer finds us through:
  - a Facebook/Instagram/TikTok ad or post (a sample reel),
  - an invite someone sent them (invitation page footer: "Made with Starlit Invites"),
  - search.
- **FR-01:** Each ad links to a category landing page (`/ph/debut`, `/ph/christening`, `/ph/birthday`, `/ph/wedding`, `/ph/parties` (added 2026-12-01)…) built automatically from the category's admin record (hero reel, benefits, sample templates, FAQ snippet). The **only call to action is the Complete bundle**: "Create your complete invitation set: ₱499", showing all 4 pieces and the saving.
- **FR-02:** Store incoming tracking on the visitor (utm_*, fbclid, `ref=<slug>` from the invitation page footer) for the whole session and attach it to the order.
- **FR-03:** Home page: autoplaying reel hero, category cards, "how it works" in 3 steps, featured templates, sample outputs, "Pay with GCash" badge, trust signals (testimonials when available).

### 3.2 Browse & choose a template
- **FR-04:** Filter the gallery by category, style (elegant/modern/floral/playful…), format (image, reel) and color. Sort by featured or newest. *(UI, 2026-12-01: no format filter, since every design comes in every format; the gallery filters by how the invitation opens instead.)*
- **FR-05:** Each template card autoplays a short muted reel sample (lazy-loaded) and shows **"Complete set ₱499"** (single-item prices appear only at checkout).
- **FR-06:** The template detail page shows:
  - full preview of the image, reel and print layout,
  - available palettes,
  - what's included in each product,
  - a "Customize this" button.
- **FR-07:** Only published templates show, and only for the current market and inside their category's seasonal window.

### 3.3 Customize (the editor)
- **Layout:** on phones, the preview is on top and the controls are in a bottom sheet. On desktop, preview and controls sit side by side.
- **FR-08:** The form is generated from the template's slots + the category's field groups.
  - **Common fields:** celebrant/host names, date, time, venue, map link (or search), message, RSVP deadline, dress code/motif colors.
  - **Category field groups:**
    - Debut: 18 roses, 18 candles, 18 treasures/bills.
    - Christening: ninong/ninang list.
    - Wedding: entourage, principal sponsors.
    - Kids' birthday: theme, age.
- **FR-09:** Tap any text on the preview to jump to its field (inline editing). Changes show in the preview instantly.
- **FR-10:** Photo upload, 1–5 depending on the template:
  - compress on the phone before upload,
  - crop/position/zoom inside each photo frame,
  - accept JPG, PNG and HEIC (iPhone).
- **FR-11:** Pick 1 of 3–4 color palettes per template.
- **FR-12:** Reel music: choose 1 of 3–5 curated tracks or mute, with a 10-second listen.
- **FR-13:** Show a character counter and enforce limits on each text field, so text never overflows the design.
- **FR-14:** The draft autosaves on the device. A "Copy draft link" button lets the customer resume on another device. No email at launch.
- **FR-15a (2026-12-24):** Before checkout, every sample word still on the invitation is listed; the host changes it, removes it (optional ones) or says it's right. Checkout refuses an order until none is left.
- **FR-15b (2026-12-24):** Optional details for every occasion: who's inviting, an end time, a second place (name, time, venue, map), a program (up to 10 items) and "good to know" notes (140 characters each).
- **FR-15:** Validate before preview/checkout: required fields, a date in the future, and a valid photo for each required frame.

### 3.4 Preview
- **FR-16:** Live in-browser preview with tabs for **Live Invitation** (the full animated page with a fixed "PREVIEW" ribbon and the RSVP disabled), image, reel and print. The image and reel show the **watermark across the center**.
- **FR-17:** For products that include the Live Invitation, the preview shows the QR code + short link placeholder exactly where it will appear. For image-only / reel-only, it shows the small credit instead.
- **FR-18:** "Share preview" link (watermarked) so the host can ask family for an opinion before paying. This is also a growth channel.
- **FR-19:** "Want it more personal?" link to Custom Touch (§5).

### 3.5 Choose product & checkout
- **FR-20:** Product picker:
  - The **Complete bundle (₱499) is shown first, large and pre-selected**, labelled "Best value · save ₱148", with its 4 pieces.
  - Live Invitation, Image and Reel appear below as smaller secondary options, each with what it includes. Image or Reel alone shows a note: "File only, no invitation page or RSVP. Get everything (Live Invitation + image + reel + print PDF) for ₱499."
- **FR-21:** Order bump checkbox, shown only when the cart includes the Live Invitation: "Add RSVP Plus: track headcounts, send reminders, export guest list (+₱99)".
- **FR-22:** Customer details:
  - Name and mobile number (required, for payment problems and order recovery).
  - Email (optional at launch; saved for future email features).
  - Terms/refund/privacy consent checkbox with links.
- **FR-23:** Event link: auto-suggest a short slug (e.g. `maria-debut-2027`). The host can edit it.
  - Reserved words are blocked (market codes, `admin`, `api`, etc.).
  - A random suffix is added if the slug is easy to guess or already taken.
- **FR-24:** Order summary with:
  - the order code (e.g. `INV-7K3Q`),
  - the total at the product's **standard price** (e.g. ₱499). Payments are matched by the order code in the GCash message, the Messenger message and the screenshot.
  - the **private order link** (`starlitinvites.com/o/<orderId>-<token>`, unguessable). The order page is created at this point.

### 3.6 Pay (Phase A: manual GCash + Messenger, DECIDED; ₱0, no business registration)
- **FR-25:** The pay screen shows:
  - the GCash QR (the partner's personal account) and account name,
  - the **exact amount** (standard price) with a "Copy amount" button,
  - the order code, with "Type this in the GCash message",
  - short step-by-step help with screenshots.
- **FR-26:** After paying, the customer taps **"I've paid: send screenshot on Messenger"**:
  - It opens the FB page's chat via `m.me/<page>?text=<pre-filled message>`. The message contains the order code, name, what was ordered, amount, order link, and "Attaching my GCash screenshot".
  - **"Copy message" fallback:** copies the text first, then opens Messenger, in case the pre-fill doesn't appear on some devices.
  - The customer attaches the GCash screenshot in the chat and sends.
  - Tapping the button moves the order to **awaiting verification**.
- **FR-27:** The order page shows "Confirming your payment, usually within 1 hour (8am–10pm PH time)" and refreshes itself.
  - Outside those hours, it shows the next confirmation time.
  - No emails or push alerts at launch: Messenger's own notification is the partner's alert.
- **FR-28:** Orders with no "I've paid" tap expire after 24 h. The draft is kept so the customer can try again. Expired orders don't block the slug for more than 24 h.
- **FR-29:** Partner verification (see FR-66):
  - **Approve:** the files render and the order page unlocks downloads.
  - **Reject** (amount wrong or payment not found in GCash): the order page shows the reason with a "pay again / message us" option, and the partner explains in chat.
- **Phase B (PayMongo, future plan, after business registration):** GCash, QR Ph, Maya and card checkout, confirmed automatically by webhook. The Messenger step is removed; the rest of the journey is unchanged.

### 3.7 Delivery
- **FR-30:** On approval, render the files for the purchased product without a watermark: with the QR + short link if the order includes the Live Invitation, otherwise with the small credit. Publish the Live Invitation page if bought. Target: ready within 3 minutes.
- **FR-31:** The **private order page** becomes the download page. It's reached from the link in the customer's own Messenger message, the partner's chat reply, or "Find my order". It has:
  - download buttons per file,
  - "How to send on Messenger/Viber" tips: **send the MP4 as a file/video, not a link**,
  - printing tips for the PDF,
  - the **Live Invitation link** (the main thing to share) and the dashboard link, if bought.
  - Image-only / reel-only orders: downloads + tips only, plus "Upgrade to the Complete bundle" for the price difference.
- **FR-32:** After approving, the partner replies in chat with a saved reply: "Confirmed! Your files are ready: [order link]". No emails at launch. Future: automatic emails (order received → payment confirmed → files ready).
- **FR-33:** Files stay downloadable for 90 days and can be regenerated after that if the order still exists.
- **FR-34:** Free fix: **two free re-renders within 48 h** of delivery to correct typos or details. After that, re-renders cost ₱49.
- **FR-35:** A render failure retries automatically twice, then alerts the admin. The order page says "Taking longer than usual, we'll message you on Messenger". If files aren't delivered within 24 h, the order is refunded in full.

### 3.8 Account & login
- **FR-36 (launch):** No accounts and no login. The **private order link** gives access to the order page, downloads and the host dashboard (§3.10).
  - The link is long and unguessable.
  - The page tells the customer: "Bookmark this page. It's also in your Messenger chat with us."
- **FR-37 (launch):** Lost link → the customer messages the page; the partner finds the order (by name, mobile or order code) and resends the link.
- **FR-38 (future, with emails):** email magic-link login, "Continue with Facebook" (REC), and "My invitations" listing every order and event.
- **FR-39:** "Find my order" without contacting support: order code + mobile number → order page.

### 3.9 Share
- **FR-40:** Share kit on the order page. When the order includes the Live Invitation, it **leads with the link**: "Send this link to your guests". For file-only orders it shows the download tips.
  - copy the invitation link (with a ready-to-paste message),
  - download the MP4/images as extras,
  - share buttons for Messenger, Viber, WhatsApp, SMS and copy-link (on phones, through the native share sheet).
- **FR-41:** When the invitation link is pasted in Messenger/Viber/Facebook, it shows a rich preview (invitation image, title and date via Open Graph tags). This preview card is what makes guests tap, so it must look premium.

### 3.10 Manage the event (host dashboard; only for orders that include the Live Invitation)
- **FR-42:** Overview: event date countdown, RSVP totals (attending, maybe, not attending, total headcount), latest responses.
- **FR-43:** RSVP list with name, response, party size, message and date; search and filter.
- **FR-44:** Edit the invitation page details (time, venue, map, schedule, entourage, message, photos, music on/off) **anytime, with no re-render**. Changes appear on the Live Invitation instantly. Show a note when the edit makes printed or downloaded files out of date (e.g. a time change), with an offer to re-render.
- **FR-45:** Page settings:
  - optional password,
  - show/hide the "who's coming" list to guests (default: hidden, for privacy),
  - RSVP deadline,
  - turn RSVP on or off.
- **FR-46:** RSVP Plus features when purchased (§1.3). If not purchased, show them locked with an "Upgrade ₱149" button. Upgrades (including image/reel → Complete bundle for the price difference) are paid through the same GCash + Messenger flow.
- **FR-47:** Manual add/edit of an RSVP by the host (e.g. a lola replied by phone).
- **FR-48:** "Create another invitation" shortcut (e.g. reception card, thank-you card, or the next family event).

### 3.11 After the event
- **FR-49:** On the day after the event, the page switches to "Thank you for celebrating with us" mode (optional host message + photos); RSVP closes.
- **FR-50:** The page auto-archives **60 days after the event**: no longer public; photos removed. The host keeps their RSVP export (RSVP Plus) and downloads until expiry.
- **FR-51 (future, needs emails):** Follow-up email ~1 week after the event: thank-you, ask for a review/testimonial, and a returning-customer discount for the next event (REC, e.g. 10%).

---

## 4. Guest journey

```mermaid
flowchart LR
  A[Receives the invitation link in Messenger/Viber, or a reel/image/printed card with QR] --> B[Taps link or scans QR]
  B --> C[Live Invitation: tap the opener, music starts]
  C --> C2[Scratches the gold heart to reveal the name]
  C2 --> D[Scrolls: countdown, photos, 18 roses/entourage, schedule, venue, dress code]
  D --> E[RSVP: Yes / Maybe / No, confetti]
  E --> F[Confirmation + add to calendar]
  F --> G[Sees 'Made with Starlit Invites' → may become a customer]
```

- **FR-52:** The invitation page opens fast on low-end phones and in the Messenger/Viber in-app browsers. No login, no app.
  - Performance budget: first load under ~1.5 MB before the opener.
  - Photos, video and music lazy-load.
  - Animations stay smooth (transform/opacity only, capped particles).
  - "Reduce motion" gets a calm fallback.
- **FR-53 (Live Invitation, DECIDED):** the full animated experience, all configured per template in admin with no code:
  - **Opener (one tap; skippable):** occasion-specific animation (wax-seal envelope, starlit sky → rose curtain, clouds + dove, gift-wrap tear). The tap starts the **background music** (floating mute button). Launch library: 3–4 openers.
  - **Reveal effects:** scratch-to-reveal a gold heart/star to uncover the celebrant's name or the date (finger/mouse; light vibration on Android), calligraphy write-on of the name, tap-to-unwrap a ribbon. Launch library: these 3.
  - **Scroll sections** (animate in as the guest scrolls; order and visibility per template):
    - hero (photo with depth, or the reel as a cover video), countdown, message/story,
    - photo gallery with shaped reveals, **18 roses / 18 candles / 18 treasures**, entourage, ninong/ninang cards,
    - schedule timeline, venue ("Open in Google Maps/Waze"), dress code with motif swatches, gift notes, FAQ (optional),
    - RSVP, add-to-calendar, closing "See you there!".
  - **Ambient particles:** stars, petals or snow (3 styles at launch).
- **FR-53b (file-only orders):** image-only and reel-only orders create **no invitation page and no RSVP**. Their files carry a small, elegant "Made with starlitinvites.com" credit in a corner instead of a QR code.
- **FR-54a (2026-12-24):** The party size is asked as grown-ups and kids, within the same limit. "Grown-ups only" (set by the host) asks for guests only.
- **FR-54:** RSVP form (submitting plays a confetti burst + thank-you on the Live Invitation):
  - name,
  - response (Yes / Maybe / No),
  - number of guests (up to the host's limit, if set),
  - optional message,
  - custom questions (RSVP Plus),
  - consent checkbox (privacy).
  - Spam protection: honeypot field + rate limiting.
- **FR-55:** After submitting, the guest sees a confirmation with "Add to calendar" (Google/Apple), and can change their reply later from the same device or from an edit link.
- **FR-56:** The RSVP is never blocked by limits on our side. After the RSVP deadline, the form shows "RSVP closed, please contact the host".
- **FR-57:** Password-protected pages ask for the password first; it is remembered on that device.
- **FR-58:** Footer: "Made with Starlit Invites: create your own invitation", linking to the matching category page with `?ref=<slug>`.
- **FR-59:** ~~Small "Report this page" link (abuse or misuse) that feeds the admin queue.~~ **Removed from the guest page by the founder (2026-12-01)**; misuse is reported through Messenger for now.
- **FR-60:** The page is hidden from search engines (`noindex`) by default.

---

## 5. Custom Touch journey (premium, the only manual workflow)
1. **FR-61:** The customer taps "Want it more personal?" (on the preview or a template page). A short request form collects:
   - the template they started from (their draft is attached automatically),
   - what they want changed,
   - the event date,
   - optional reference images.
   - Or they can choose "Chat with us on Messenger" (opens `m.me/<page>` with the draft code prefilled).
2. **FR-62:** The request appears in the admin queue. The partner replies within 1 business day with a quote and turnaround, typically 2–3 days (TO TEST).
3. **FR-63:** The customer accepts → pays (same GCash flow, amount set by the admin) → the partner applies the changes in admin and sends a watermarked proof link.
4. **FR-64:** Up to **2 revision rounds** included. After approval, the final files render and deliver through the normal delivery page, invitation page and dashboard.
5. **FR-65:** The admin can cap Custom Touch slots per week. When full, the form shows the next available date.

---

## 6. Admin journeys (partner/founder)
- **Payment approval (FR-66):**
  1. The customer's Messenger message (order code + amount + link + screenshot) arrives in the page inbox. Messenger's notification is the alert; there are no separate alerts at launch.
  2. The partner opens her **GCash app** and confirms the money actually arrived (amount + sender + reference no.). **Never approve on a screenshot alone.**
  3. In admin she opens the order (search by order code from the chat message, or pick it from the awaiting-verification list), enters the GCash reference number, and taps **Approve** → files render. Or she taps **Reject** with a reason.
  4. She replies in chat with a saved reply: confirmed + order link, or the rejection reason.
  5. Duplicate reference numbers are rejected automatically. An approval only goes through if the amount matches; any mismatch must be edited deliberately.
  6. The awaiting-verification list shows how long each order has been waiting.
- **Templates & categories (FR-67):** create, edit, publish and archive categories, field groups and templates in the no-code template builder (main plan §3.9). Changes go live within a minute, with no code changes.
- **Orders (FR-68):** search by order code, mobile number, name, amount or slug; copy the private order link to resend in chat; view details; re-render; mark refunded (refund done manually via GCash in Phase A); resend emails.
- **Custom Touch (FR-69):** request queue → quote → payment → edit props/overrides → send proof → revisions → deliver.
- **Reports & moderation (FR-70):** reported pages queue → review → unpublish or dismiss.
- **Support (FR-71):** Messenger is the single help channel, with saved replies. The FAQ and "Find my order" pages handle common questions without the partner.
- **Insights (FR-72):** dashboard with orders/revenue per day, per category and per template; bump take rate; approval time; conversion funnel (from analytics).

---

## 7. Order lifecycle (states)
```
draft → pending_payment → awaiting_verification → paid → rendering → delivered
                        ↘ expired (24 h, no payment)      ↘ render_failed → (retry) → delivered | refunded
          awaiting_verification → rejected → (resubmit) → awaiting_verification
delivered → (re-render) → rendering → delivered
any paid state → refunded
```
- **FR-73:** Every state change is logged with the time and the person or system that made it.
- **FR-74:** An unwatermarked render happens **only** in `paid` or later states.

---

## 8. Notifications
**Launch (DECIDED): no emails and no push alerts.** Messenger chat and on-screen status carry everything.

| Trigger | To | Channel at launch | Future |
|---|---|---|---|
| Order created, waiting for payment | Host | Order page (screen) | Email |
| Customer says "I've paid" | Partner (admin) | **Customer's Messenger message** (Messenger notification) | Automatic via PayMongo webhook |
| Payment approved / rejected | Host | Order page refreshes itself + partner's chat reply | Email |
| Files ready | Host | Order page + chat reply with link | Email |
| Render failed after retries | Admin | Shown in admin's order list | Admin alert |
| New RSVPs | Host | Dashboard (opened via the order link) | Email digest |
| RSVP deadline in 3 days (RSVP Plus) | Host | Dashboard banner with ready-to-copy reminder text | Email |
| Custom Touch request / proof ready | Partner / Host | Messenger chat | — |
| Page reported | Admin | Admin reports queue | Admin alert |
| 1 week after event | Host | — | Email (thank-you, review, return discount) |

All customer messages are in English.

---

## 9. Business rules (summary)
| Rule | Value |
|---|---|
| Watermark | Always on image/reel previews, removed only after payment is confirmed. The Live Invitation preview has a "PREVIEW" ribbon with the RSVP disabled, and is published at the real slug only after approval |
| Free fix window | 2 re-renders within 48 h of delivery; then ₱49 |
| Refunds | None after download, except a failed render or no delivery within 24 h → full refund |
| Download availability | 90 days (regenerable afterwards) |
| Original photo uploads | Deleted 30 days after delivery |
| Invitation page | Only for orders that include the Live Invitation; live until the event, "thank you" mode after, archived 60 days after the event |
| RSVP | Never blocked by our limits; the host can set a deadline and plus-one limits (Plus) |
| Payment window | Unpaid orders expire after 24 h; drafts kept |
| Payment confirmation SLA | Usually within 1 h, 8am–10pm PH time |
| Payment check | Approve only after the money is seen in the GCash app; a screenshot alone is never enough |
| Payment amount | Same standard price for everyone (e.g. ₱499); matched by order code + Messenger message + GCash reference no. |
| Order access (launch) | Private, unguessable order link; no accounts |
| Slugs | Unique, reserved words blocked, random suffix if guessable |
| Privacy | Invitation pages `noindex`; optional password; guest list hidden by default; consent on RSVP |
| Content | No trademarked characters in templates; reported pages can be unpublished |

---

## 10. Edge cases to handle
- **Customer pays the wrong amount:**
  - Underpaid: reject with the reason; the customer pays the difference and resubmits.
  - Overpaid: approve, and the admin refunds the difference.
- **Customer pays but never messages the page:** the partner sees money arrive in GCash with no chat. In admin she finds the order by the order code in the GCash message, or by the sender's name and payment time (the awaiting-verification list shows the customer's name and when they checked out), and approves it. If no order can be identified, she waits for the customer to message. The customer's open order page unlocks by itself.
- **Customer messages "I've paid" but no money arrived:** don't approve; reply in chat asking them to check GCash. The order expires after 24 h if nothing arrives.
- **Fake or edited screenshot:** the money isn't in the GCash app, so reject it. Never approve from the screenshot alone.
- **Pre-filled message doesn't appear** (some devices/app versions): the customer uses "Copy message" and pastes it. If they type their own message without the order code, the partner matches by the customer's name and screenshot, or asks for the order code in chat.
- **Customer has no Messenger / Facebook:** show the partner's mobile number for SMS/Viber as a fallback (REC).
- Same person orders two invitations for the same event (e.g. invite + save-the-date): the admin can link both orders to the **same invitation page** (self-serve linking comes with accounts in the future).
- Event date or venue changes after printing: the invitation page updates instantly; offer a paid re-render for the files.
- **Messenger in-app browser quirks:**
  - Downloads can fail: show an "Open in Chrome/Safari" hint and a "copy order link" button.
  - Uploads can fail: allow a retry.
- Very large/HEIC photos from iPhones: convert and compress on the device; show a friendly error if it fails.
- Host loses the private order link: they use "Find my order" (order code + mobile), or message the page and the partner resends it.
- Guest submits an RSVP twice: deduplicate by device + name; the host can merge or delete.

---

## 11. Not in the MVP
**Future Live Invitation features:** personal guest links ("Dear Tita Cora & Family…", with remembered RSVP; fits RSVP Plus), wishes wall (guest messages, host-moderated), keepsake mode (permanent memory page after the event; paid upgrade), more openers/reveals/sections via admin.

**Future plan (after seeing how the business runs):** PH business registration (DTI + BIR, ~₱500–1,000) + automatic PayMongo payments (GCash, QR Ph, Maya, cards); automatic emails; accounts with login; push/admin alerts.

Also not in the MVP: full guest management (seating, check-in), bulk sending to guests (SMS/WhatsApp/Messenger broadcast), Messenger bots/automated notifications, languages other than English, greeting cards (separate product line), native mobile apps, gift registry/payments, live US/CA/EU markets (planned for Q1 2027+).

## 12. Open questions
| # | Question | Status |
|---|---|---|
| 1 | Final prices for each product, RSVP Plus (bump vs later) and paid re-renders | TO TEST |
| 2 | Accounts/login (email magic link, "Continue with Facebook") | Future (launch uses private order links) |
| 3 | Returning-customer discount size | REC 10%, TO TEST |
| 4 | Custom Touch turnaround and weekly slot cap | TO TEST |
| 5 | Should guests see a "who's coming" list by default for kids' parties/birthdays? | OPEN (REC: hidden by default, host can enable) |
| 6 | When to register the business and automate payments | Future: when ~15–20 orders/day, approval delays hurt sales, GCash limits are near, or cards/Maya are wanted (main plan §1) |
