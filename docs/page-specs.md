# v0 Page Prompts: Starlit Invites (match the existing v0 design)

Source design: `~/Downloads/project_new` (live at https://invity-navy.vercel.app/). Each new page must look like it belongs to that site.
Details, prices and flows come from `docs/functional-requirements.md` and `docs/plan.md`.

## How to use (one page per fresh v0 chat)
1. Open a new v0 chat (any account).
2. **Attach** (strongly recommended, so the look matches):
   - two screenshots of https://invity-navy.vercel.app/: phone width (390 px) and desktop (1440 px), full page;
   - these files from `project_new`: `app/(site)/globals.css`, `app/(site)/layout.tsx`, `components/motifs.tsx`, `components/create-sheet.tsx`, `components/bottom-sheet.tsx`, `components/section-heading.tsx`, `components/site-header.tsx`, `components/site-footer.tsx`.
3. Paste **Block A (Shared brief)**, then **one page prompt** from Block B, in the same message.
4. Ask for everything in one go. Each follow-up costs credits, so the prompts are written to be complete.
5. Download the code. Copy the new `app/...` route folder and any new components into `project_new`. Keep the shared components from the original project, not the regenerated copies.

**Suggested order (most important first):** B1 Home refresh → B2 Live Invitation → B3 Editor → B4 Checkout → B5 Pay → B6 Order page → B7 Gallery → B8 Template detail → B9 Category landing → B10 Host dashboard → B11 Small pages → B12 Custom Touch.

---

## Block A: Shared brief (paste at the top of EVERY prompt)

```
You are designing ONE page of an existing website. Match the existing design system below (and the attached screenshots/files) exactly. Do not invent a new look, palette or fonts.

PRODUCT
Starlit Invites (starlitinvites.com): digital invitations for Filipino celebrations: Debut (18th birthday), Binyag/Christening, 1st & 7th birthdays, Weddings. The hero product is the LIVE INVITATION: an animated, scrollable invitation website guests open from one link (one-tap opener, scratch-to-reveal, scroll animations, background music, RSVP with confetti). Customers can also get a matching invitation image, a vertical reel (MP4) and a print-ready PDF.

TECH
Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui, lucide-react icons, next/image. Light mode only. Sample content lives in lib/site-data.ts. Reuse these shared components (create them only if missing, matching the attached files): SiteHeader, SiteFooter, StickyCta, CreateButton, SectionHeading, BottomSheet, Banderitas, CapizWindow, CapizMark.

MOBILE FIRST, THEN DESKTOP
- Design at 360–390 px first: thumb-reach layout, tap targets ≥ 44 px, bottom sheets instead of modals, horizontal snap carousels (no visible scrollbar), sticky bottom action bar with safe-area padding, no horizontal page scroll.
- Then a real desktop layout at 1280–1440 px (max-w-7xl, px-5 mobile / px-8 desktop, multi-column grids, side-by-side panels), not a stretched phone layout.
- Must feel fast on low-end Android and inside the Messenger in-app browser.

LANGUAGE & VOICE
All UI copy in English. Lowercase headlines. Warm, playful, family-centred voice with light Filipino touches (lola, tita, ninong & ninang, the family GC, kape, debut, binyag). No full Tagalog sentences.

DESIGN SYSTEM (use exactly)
Fonts (next/font/google):
- Fraunces (variable; axes SOFT, WONK, opsz; normal + italic) as --font-serif for all headings, prices, the logo. Display headings and the logo use font-variation-settings: "SOFT" 100, "WONK" 1.
- Hanken Grotesk as --font-sans for body and UI.
Colors (CSS variables, oklch):
- --paper oklch(0.952 0.019 82): warm cream page background
- --ink oklch(0.23 0.028 20): text and dark sections
- --foil oklch(0.7 0.105 74): gold accent
- --leaf oklch(0.43 0.065 148): green checks and status dots
- --kraft oklch(0.89 0.035 75): alternate section background (used at 60%)
- --primary oklch(0.53 0.165 32): terracotta red for main buttons, links and the italic word in headings
- --card oklch(0.978 0.011 85); --muted oklch(0.915 0.024 80); --muted-foreground oklch(0.44 0.035 40); --border oklch(0.85 0.03 72); --radius 0.75rem
Texture: the body has a subtle warm paper grain (inline SVG feTurbulence fractal noise, ~9% opacity, brown tint).
Signature motifs:
- Banderitas: a row of small triangle flags (clip-path triangle) hanging from a thin ink line along the top of the sticky header and the footer. Flag colors cycle primary, foil, leaf, a muted blue, a soft pink.
- Capiz window: a grid of small pearly squares (radial gradient white → cream) in a brown frame. The 2×2 version is the logo mark; a 5×4 tilted one sits in the footer.
- Banig weave: two-tone diagonal woven pattern (envelope liners, accents).
- Scalloped edges above and below dark ink sections (radial-gradient scallops).
- Dotted vertical connector lines between steps; a small four-point star (✦) bullet in eyebrows.
Typography patterns:
- Headlines: lowercase Fraunces, leading 0.95–1.05, tight tracking, text-balance. One key word in italic in primary (on dark: foil), e.g. "the party starts the moment they *open it.*"
- Eyebrow above every section title: tiny uppercase, tracking 0.22em, semibold, primary color, a small four-point star (✦) bullet.
- Prices: big Fraunces number with a smaller "₱" before it.
Components:
- Primary button: pill (rounded-full), min-height 52 px, bg primary, cream text, semibold, hard 3 px ink offset shadow (shadow-[0_3px_0_0_var(--ink)]), lifts 2 px on hover, scale 0.98 on press, arrow-right icon that nudges right on hover. On dark sections: cream button with a foil shadow.
- Secondary: text link with a 2 px foil underline (offset 6 px), or an outlined pill (border-2 ink) that fills ink on hover.
- Cards: images rounded-[1.25rem], 4:5 ratio, slow hover zoom (scale-105, 700 ms); small cream pill badge top-left; gold foil pill badge for "foil finish" or "best value".
- Chips: rounded-full, border ink/15, px-2.5, text-xs.
- Highlight card: ink background, cream text, a tilted primary sticker (e.g. "most loved").
- Polaroids: white card with a deeper bottom border, slight rotation (-2°, 1.5°, -1°), serif italic caption.
- Bottom sheet: native <dialog>; on mobile it slides up from the bottom (rounded top 1.75rem, grab handle, max 88dvh); on desktop it is a centered modal; ink/55 blurred backdrop.
- FAQ: <details> accordions, serif questions, a round "+" that rotates 45° and turns primary when open.
- Sticky header: cream 90% with backdrop blur, banderitas strip on top (restored 2026-12-01) and a hairline bottom border, logo left, lowercase nav links (desktop), "start yours" pill, round menu button on mobile that opens a bottom-sheet nav.
- Footer: ink background, banderitas strip, huge serif closing line ("let's make it *memorable.*"), primary CTA + outlined "chat with us on Messenger" pill, tilted capiz window, socials, small print.
- Mobile sticky bottom bar: price on the left ("complete set ₱499" in serif), primary button filling the rest. It appears only after the page's main button has scrolled away, and hides over the footer, so a phone never shows two "create" buttons at once.
Motion: gentle and premium. Rise-in (opacity + 12 px translate, 0.7 s), Ken Burns on reel images, a slow sway on hanging items, Instagram-story-style progress bars on 9:16 reel frames. Transform/opacity only. Respect prefers-reduced-motion.
Imagery: warm editorial photos in natural window light (linen, sampaguita, capiz shell, piña fabric, gold-foil letterpress, wax seals, banig) and real Filipino families. Show invitations as physical stationery or inside a phone/reel frame.
Logo (since 2026-11-30): a foil four-point star mark with a small companion star, then "starlit" in lowercase italic Fraunces over "INVITES" in small, widely spaced capitals. The capiz window is a decorative motif, not the logo.

BUSINESS FACTS (must be correct everywhere)
- COMPLETE BUNDLE ₱499 = Live Invitation + invitation image (feed 4:5 + story 9:16) + vertical reel (15–30 s, music) + print-ready 5×7 PDF. Separately ₱647, so "save ₱148". It is ALWAYS the hero offer and the default CTA: "create your complete set · ₱499". Label prices "launch prices".
- Single items appear only as smaller secondary options at checkout: Live Invitation ₱399, Image ₱49 (file only), Reel ₱199 (file only). File-only items get no invitation page or RSVP, and carry a small "made with starlitinvites.com" credit instead of a QR code.
- Add-ons: RSVP Plus +₱99 at checkout (₱149 later; only with the Live Invitation). Custom Touch from ₱999 (arranged on Messenger). Extra re-render ₱49 (two free fixes within 48 h).
- Payment at launch: GCash only. Scan our GCash QR, type the order code in the GCash message, then tap "I've paid: send screenshot on Messenger". Confirmed usually within 1 hour, 8am–10pm PH time. Never mention Maya, cards, VAT, subscriptions, sign-up, login or email.
- No accounts: each order gets a private order link. Guests never need an app or account, and the RSVP is never blocked.
- Occasion groups (2026-11-30): Debut (18 roses, 18 candles, 18 treasures); Weddings (entourage, principal sponsors; save the date, engagement party, bridal shower, despedida de soltera, anniversary); Baby & binyag (ninong & ninang; baby shower, gender reveal); Birthdays (1st, 7th, kids', milestone); Parties & holidays (housewarming & house blessing, barkada night, Christmas party, Noche Buena, Media Noche, Kris Kringle, despedida, balikbayan welcome home, reunions, fiesta, graduation, retirement). Later: greeting cards, thank-you cards.
- URLs: customer pages under /ph/...; Live Invitations at starlitinvites.com/<slug>; Messenger m.me/starlitinvites.

REFERENCES (borrow patterns only; the look is defined above)
Partiful create flow (fast, playful, inline editing; the event page is the product) · Paperless Post (premium catalog, envelope reveal) · Greetings Island (occasion-first catalog, one-tap RSVP) · Renderforest Invitation Maker (reel templates and editor) · Paper Source wedding collection (range of wedding designs) · InviteReel invitation websites (the bar for Live Invitation openers and sections). Findings with screenshots-based notes: docs/references.md.

Use realistic Filipino sample data (e.g. Bea Santos's debut, 14 Feb 2027, The Manila Hotel; Baby Eli's binyag, Basilica del Santo Niño, Cebu; Lucas turns 7, Pampanga; Kat & Jomar's wedding, Davao).
```

---

## Block B: Page prompts (paste one after Block A)

### B1. Home page refresh (fix the existing home to match our decisions)
```
PAGE: Home page "/" (refresh of the attached existing home page: keep every section, layout and animation; change only what is listed).
Changes:
1. Brand: "paanyaya" → "starlit invites" everywhere (logo, title, footer, socials @starlitinvites, hello@starlitinvites.com). Envelope seal letter "s".
2. Copy: all English (remove Tagalog sentences like "gawa sa Maynila", "saan tayo?", "para sa bawat handaan", "malapit na", "presyo", "kwento ng pamilya", "mga tanong", "Pwede pa ba i-edit"). Keep light Filipino words (lola, tita, GC, kape, binyag, debut).
3. Hero: lead with the Live Invitation. Show a phone mockup of a Live Invitation (opener → scrolling page) beside the existing reel card. Subtext: "One design, the whole set: a Live Invitation your guests open from one link, plus the image, a reel for Messenger and Viber, and a print-ready PDF for lola." Main CTA "create your complete set · ₱499"; small line "launch price · save ₱148 · pay with GCash".
4. Formats section: add the Live Invitation as the FIRST and largest card (opener, scratch-to-reveal heart, music, RSVP with confetti), then image, reel, print PDF.
5. Pricing section, replacing the 3 plans:
   - One big ink highlight card: "complete set ₱499" (strike-through ₱647, "best value · save ₱148"), listing the 4 pieces + RSVP page + QR on every file + two free fixes within 48 h. CTA "create your complete set".
   - A small row underneath: "or just one piece: Live Invitation ₱399 · Image ₱49 · Reel ₱199 (files only, no RSVP page)".
   - Add-ons line: "RSVP Plus +₱99 · Custom Touch from ₱999 on Messenger".
   - Note: "launch prices · pay with GCash · no subscription".
6. How it works: steps "choose → personalize → pay with GCash → share"; the pay step says "scan, then send the screenshot on Messenger · usually confirmed within 1 hour".
7. FAQ: fix the payment answer (GCash QR + Messenger screenshot, confirmed within ~1 hour 8am–10pm, no cards yet). Edits: "two free fixes within 48 hours; the Live Invitation details can be edited anytime." Remove "VAT included", Maya and cards.
8. Occasions: Debut, Binyag/Christening, 1st & 7th birthdays, Weddings. Coming soon: graduation, Christmas parties, baby showers. Replace "200+ designs" with honest counts.
9. Sticky mobile bar: "complete set ₱499" + "create yours".
```

### B2. Live Invitation: guest page (the hero product)
```
PAGE: Live Invitation guest page "/[slug]" (e.g. /bea-debut-2027). This is what GUESTS see. It is the product we sell, so it must feel magical, premium and personal. Mobile is the priority (opened from Messenger/Viber); on desktop it shows as a centered ~430 px "phone column" on a softly blurred, textured backdrop of the same theme, with event details in a side card.
No site header/footer/nav. Only the invitation, plus a tiny footer credit.
Flow and sections (each section animates in on scroll; transform/opacity only; a skip/reduce-motion fallback shows everything instantly):
1. OPENER (full screen, one tap): a cream envelope with a banig liner and a primary wax seal with the monogram "B". A soft "tap to open" hint pulses. On tap: the seal cracks, the flap opens in 3D, the card slides up, and gold star particles drift. The tap also starts background music. Then a floating round mute/unmute button stays bottom-right. Include a small "skip" link.
2. SCRATCH-TO-REVEAL: "scratch the gold heart" over a foil heart (canvas scratch with finger/mouse, gold dust as you scratch). Underneath: "Bea Santos" in big italic Fraunces + "is turning eighteen". After ~60% scratched, the rest fades away and confetti pops.
3. HERO: celebrant photo with a gentle parallax / Ken Burns, date "saturday · 14 february 2027", venue, and a short calligraphy write-on of "you're invited".
4. COUNTDOWN: days / hours / minutes / seconds in serif numerals on kraft cards.
5. MESSAGE: a short note from the family in serif italic, with a sway-animated sampaguita garland.
6. PHOTO GALLERY: 4–6 photos revealed through shaped masks (arch, circle, capiz-window grid), as a swipeable carousel on mobile.
7. 18 ROSES / 18 CANDLES / 18 TREASURES: three tabs. Each is a list of names with a tiny icon; the items stagger in.
8. SCHEDULE TIMELINE: dotted vertical line (as in "how it works"): 5:00pm arrival, 6:00pm grand entrance, 7:00pm dinner, 8:00pm 18 roses, 9:00pm party.
9. VENUE: map card + "open in Google Maps" and "open in Waze" buttons.
10. DRESS CODE: "blush & gold" with motif color swatches and do/don't chips.
11. GIFT NOTES (optional) and a mini FAQ (parking, kids, plus-ones).
12. RSVP (updated 2026-12-01): "save you a seat?". The guest's name comes FIRST ("first, who's replying?"), then three joyful animated reply cards ("count me in!" with confetti, "I'll try my best" with sparkles, "sending love" with floating hearts), then number of guests (stepper), an optional note with one-tap suggestions, privacy consent checkbox. Submit → big confetti burst + "salamat! see you there" card + "add to Google / Apple calendar" buttons + "change my reply" link. Show a "RSVP closes 31 January" note.
13. CLOSING: "see you there!" big serif line on an ink section with scallop edges and drifting stars.
14. FOOTER CREDIT: tiny "made with starlit invites · create your own" link + "report this page" text link.
States to include (toggle in a small dev menu): password gate (elegant card asking for the page password), "RSVP closed", "thank you for celebrating with us" after-event mode, and a PREVIEW mode (a fixed diagonal "PREVIEW" ribbon and the RSVP disabled).
Performance: lazy-load photos, music and the scratch canvas; first load light; cap particles.
Also make the section order and visibility come from one config object in lib/site-data.ts (opener type, reveal type, sections[] with type/order/visible, particles: stars|petals|snow, music on/off), so other templates can reuse this page.
```

### B3. Editor (customize a template)
```
PAGE: Template editor "/ph/create/[templateSlug]" (example: "Capiz at Dusk", a debut template). Inspired by Partiful's create flow: fast, playful, tap-to-edit.
MOBILE: a live preview fills the top (tabs: Live Invitation · Image · Reel · Print). Controls live in a draggable bottom sheet with 3 snap heights. Bottom sticky bar: "preview & continue" primary button + autosave status "saved on this device".
DESKTOP: a large preview on the left (~60%), a scrolling controls panel on the right with step sections, and a sticky continue button.
CONTROLS (stepper chips at the top of the sheet/panel: details · photos · look · music · extras):
1. Details: celebrant name, "turning 18" line, date (date picker, future dates only), time, venue (search field + map link), short message, RSVP deadline, dress code. Each field shows a character counter (e.g. 18/24) and turns primary when the limit is near.
2. Tap-to-edit: tapping any text on the preview opens its field (focus ring on the matching text in the preview).
3. Photos: 1–5 photo frames. Upload (JPG/PNG/HEIC), then crop/zoom/position inside each frame shape. "compressing…" state and a friendly error state.
4. Look: 4 color palettes as round swatch trios (blush & gold, sage & cream, lavender & pearl, midnight & foil). The preview recolors instantly.
5. Music: 4 curated tracks as cards with a 10-second play button + "no music".
6. Extras (debut field group): 18 roses, 18 candles, 18 treasures, all optional (updated 2026-12-01): the whole section and each list can be switched off and renamed; names are optional (no names → "names revealed on the night"); add/remove/reorder and quick-paste of many names.
7. Dress code (updated 2026-12-01): free text plus colours the host picks freely (named colours + their own), not tied to the design palette.
8. Dates and times use our own animated picker (bottom sheet on phones, modal on desktop), not the browser's.
Preview shows a diagonal "PREVIEW" watermark across the center on image/reel, and a "PREVIEW" ribbon on the Live Invitation.
Small "want it more personal? Custom Touch from ₱999" link. "copy draft link" button (resume on another device).
Validation: when you tap continue with missing required fields, open the right step and highlight them in primary.
Continue goes to checkout. The sticky bar on mobile also shows "complete set ₱499".
```

### B4. Checkout: choose product + details
```
PAGE: Checkout "/ph/checkout" (after the editor). Mobile-first single column. On desktop, two columns: choices on the left, a sticky order summary card on the right with a thumbnail of the customer's design.
1. PRODUCT PICKER:
   - The COMPLETE SET (₱499) is shown FIRST, LARGE and PRE-SELECTED: an ink highlight card with a tilted foil "best value · save ₱148" sticker, a strike-through ₱647, and the 4 pieces with small thumbnails (Live Invitation, image, reel, print PDF) plus "RSVP page + QR code on every file".
   - Below, a smaller "or just one piece" group of radio rows: Live Invitation ₱399 · Image ₱49 · Reel ₱199. Selecting Image or Reel shows a soft note: "file only, no invitation page or RSVP. Get everything for ₱499" with a "switch to complete set" link.
2. ORDER BUMP (only when the Live Invitation is included): a dashed-border checkbox card "add RSVP Plus +₱99: headcounts per event, reminder messages, custom questions, guest list export".
3. YOUR INVITATION LINK: an editable slug field "starlitinvites.com/bea-debut-2027" with live "available ✓" / "taken, try bea-debut-2027-k3" states. Reserved words show an error.
4. YOUR DETAILS: name and mobile number (+63 format, required), email (optional, "for future updates"). Terms/refund/privacy consent checkbox with links.
5. ORDER SUMMARY: order code chip "INV-7K3Q", items, total in big serif ₱, "launch price".
Sticky mobile bottom bar: total + "continue to GCash" primary button.
Trust line: "pay with GCash · confirmed within about 1 hour (8am–10pm) · two free fixes within 48 hours".
```

### B5. Pay with GCash + Messenger (and waiting state)
```
PAGE: Payment "/ph/pay/[orderId]". It must make a manual payment feel simple, safe and premium. Mobile-first; desktop shows the QR card and the steps side by side.
1. Header card: order code "INV-7K3Q" (copy button), amount "₱499" big serif (a "copy amount" button), a small items summary.
2. GCASH QR CARD: a cream card with a foil border, a large QR code (placeholder), account name "M. R. • GCash", and "download QR" (to scan from the gallery on the same phone).
3. NUMBERED STEPS (dotted connector style):
   1) open GCash → scan the QR (or upload it from your gallery)
   2) enter exactly ₱499
   3) type INV-7K3Q in the message field
   4) pay, then take a screenshot of the receipt.
   Small illustrated hints for each step.
4. MAIN BUTTON: "I've paid: send screenshot on Messenger" (opens m.me/starlitinvites with a pre-filled message: order code, amount, order link, "attaching my GCash screenshot"). Secondary: "copy message" (copies it, then shows a toast "copied! paste it in Messenger"). Fallback line: "no Messenger? text us on Viber at 09xx…".
5. After tapping, switch the page to a WAITING state: a calm animated envelope "confirming your payment… usually within 1 hour (8am–10pm PH time)", auto-refresh indicator, "bookmark this page: it's your private order link" with a copy-link button. Outside hours: "we'll confirm after 8am".
Also show states (switchable): REJECTED (reason card: "amount didn't match", with "pay the difference" and "message us" buttons) and EXPIRED ("this order expired after 24 hours. Your design is saved." + "start payment again").
Warning chip: "please don't close this page until you send the screenshot."
```

### B6. Private order page: downloads + share kit
```
PAGE: Private order page "/o/[orderId]-[token]" (no login; reached from the Messenger chat). Celebratory but practical. Mobile-first; on desktop, the share kit on the left and the files on the right.
1. Top: confetti-light hero "your set is ready, Bea's debut!" + status chips (paid ✓, delivered ✓) + "bookmark this page" note with copy link.
2. SHARE KIT (first, because the link is the main thing): a big card with the Live Invitation link starlitinvites.com/bea-debut-2027, "copy link", a ready-to-paste message ("You're invited to Bea's 18th! Open your invitation: …") with copy, and share buttons: Messenger, Viber, WhatsApp, SMS, more (native share sheet). Rich-preview mock of how the link looks in Messenger.
3. FILES: cards for the image (feed + story), the reel MP4 (play inline, "send as a video, not a link" tip), and the print PDF (5×7 with bleed, "printing tips for lola's copy" accordion). Each has a download button and its size.
4. DASHBOARD shortcut card: "track RSVPs: 12 going, 3 maybe" → host dashboard.
5. "Free fix available for 47 hours" card (fix a typo → back to the editor). After that: "re-render ₱49".
6. Messenger-browser hint banner: "downloads not working? open this page in Chrome or Safari" + copy link.
7. Upsell for file-only orders (switchable state): "get the Live Invitation and print PDF too: upgrade to the complete set for just the difference" (₱450 after an image order, ₱300 after a reel order).
Also show the RENDERING state ("making your files… about 3 minutes", with animated progress for each file) and a "taking longer than usual, we'll message you on Messenger" state.
```

### B7. Template gallery
```
PAGE: Template gallery "/ph/templates" (Paperless Post-style catalog, Greetings Island occasion-first).
1. Title area: eyebrow "the collection", headline "find the one that feels like you."
2. Occasion tabs as big chips with tiny images: all · debut · binyag · 1st & 7th birthdays · weddings · (seasonal) graduation.
3. Filters: on mobile a "filters" pill opens a bottom sheet (style: elegant, modern, floral, playful, foil · color swatches · format: Live Invitation, reel, image · sort: featured, newest). On desktop a sticky left sidebar.
4. Grid: 2 columns on mobile, 3–4 on desktop, with a staggered offset like the "featured collections" section. Each card: 4:5 image that plays a muted reel sample on hover/in view (lazy), "new" or "foil finish" badge, template name in italic serif, occasion eyebrow, piece chips (live · image · reel · print), and the price line "complete set ₱499". Tapping a card opens the template detail page.
5. An empty-filter state ("no designs match yet, try another color") and a "coming soon: Christmas parties" dashed card.
6. A mid-grid banner: "every design comes as a complete set: Live Invitation, image, reel and print PDF for ₱499".
Sticky mobile bottom bar: "complete set ₱499 · pick a design".
```

### B8. Template detail
```
PAGE: Template detail "/ph/templates/[slug]" (example "Capiz at Dusk", debut).
MOBILE: swipeable media carousel at the top (Live Invitation phone preview that auto-scrolls, the reel playing in a 9:16 frame with story bars, the image, the print card on linen), then details. DESKTOP: a big media area on the left, a sticky info card on the right.
Info: occasion eyebrow, italic serif name, a short description, palette swatches (tap to recolor the previews), a "what's in the complete set" list with icons (Live Invitation with opener + scratch reveal + RSVP, image feed + story, 15–30 s reel with music, 5×7 print PDF, QR on every file), the opener/reveal used ("wax-seal envelope · scratch the gold heart"), the music choices.
Price block: "complete set ₱499" with "save ₱148", small "single pieces from ₱49 at checkout".
Primary CTA "customize this design" + secondary "see the live invitation demo" (opens the B2 page in PREVIEW mode). Custom Touch link "want changes? from ₱999".
Below: "families also loved" carousel of 4 similar templates, then 3 FAQ items.
```

### B9. Category landing page (for ads)
```
PAGE: Category landing page "/ph/debut" (ads link here; the same layout serves /ph/christening, /ph/birthday, /ph/wedding using data from lib/site-data.ts). The ONLY call to action on the page is "create your complete invitation set · ₱499".
1. Hero: headline "an 18th birthday invitation as grand as her entrance." The Live Invitation phone demo (opener → scratch heart → scroll) autoplays beside a reel card. Bullets for the 4 pieces. CTA + "launch price · save ₱148 · pay with GCash".
2. "made for debuts": 18 roses, 18 candles, 18 treasures, entourage, cotillion schedule, all built into the invitation (show mini UI cards).
3. 4–6 debut templates (cards as in the gallery), with "see all debut designs".
4. How it works (4 steps, dotted line).
5. "every guest, every format": Live Invitation for the GC, a print PDF for lola, the reel for stories.
6. Two testimonials as tilted polaroids.
7. Mini FAQ (5 items) focused on debuts and paying with GCash.
8. Ink closing section with scallops and the same CTA.
Sticky mobile bar with the same single CTA. Meta/OG-friendly hero image.
```

### B10. Host dashboard
```
PAGE: Host dashboard "/o/[orderId]-[token]/dashboard" (no login; Partiful-like friendliness, not a dull admin panel). Mobile-first; on desktop, a left sidebar (overview · guests · edit page · settings · RSVP Plus) and a wide content area.
1. OVERVIEW: countdown to the event, big serif stats (going 42 · maybe 6 · can't 4 · total headcount 58), "latest replies" feed with avatars/initials and messages, a "view my invitation" button and "copy link".
2. GUESTS: searchable, filterable list (going/maybe/can't), party size, message, date. "add a reply manually" (e.g. lola replied by phone). On mobile, rows are cards with swipe actions.
3. EDIT PAGE: edit time, venue, map, schedule, entourage/18 roses lists, message, photos, music on/off. Changes go live instantly ("saved · live now"). A warning chip when a change makes printed files out of date, with "re-render files ₱49".
4. SETTINGS: password on/off, show "who's coming" to guests (default off), RSVP deadline, RSVP on/off.
5. RSVP PLUS: if not bought, show the features locked with a soft blur and an "upgrade ₱149" card (pay with GCash + Messenger). If bought: per-function headcounts (ceremony vs reception), custom questions builder, a "who hasn't replied" list, reminder message generator ("copy reminder for Messenger") and CSV/Excel export.
6. "create another invitation" card (thank-you card, next family event).
```

### B11. Small pages: Find my order, FAQ, legal
```
PAGES (one shared layout, three routes):
1. "/ph/find-my-order": a centered card with "order code" + "mobile number" fields → "open my order". Error state "we couldn't find that order" + "message us on Messenger". A help illustration of where the order code is (Messenger message / GCash note).
2. "/ph/faq": a searchable FAQ grouped by topic chips (prices & bundle, paying with GCash, delivery & downloads, edits & fixes, RSVP & guests, printing, privacy). Use the existing <details> accordion style. Include answers: complete set ₱499 contents; GCash + Messenger steps; confirmation within ~1 hour 8am–10pm; files ready in ~3 minutes after confirmation; two free fixes within 48 h, then ₱49; no refunds after download except a failed render or no delivery within 24 h; downloads for 90 days; the invitation page archives 60 days after the event; guests never need an app.
3. "/ph/legal/terms", "/ph/legal/refunds", "/ph/legal/privacy": a readable long-form layout (max-w-2xl, serif headings, a sticky table of contents on desktop and a "jump to" bottom sheet on mobile). Placeholder text with the headings only; mention the Philippine Data Privacy Act (RA 10173) in the privacy page.
All three end with the ink footer and a "still stuck? chat with us on Messenger" card.
```

### B12. Custom Touch request
```
PAGE: Custom Touch "/ph/custom" (premium, personal, from ₱999). Mobile-first form; on desktop a two-column page (story/examples left, form right).
1. Hero: "make it unmistakably yours." Before/after examples of a template customized (extra entourage page, family colors, a lola's favorite flower). "from ₱999 · usually 2–3 days · 2 revision rounds".
2. Form: the template you started from (auto-filled card with a thumbnail of the draft, or "pick a template"), what you'd like changed (chips: colors, extra pages, layout, wording, something special + a text area), event date, reference images upload (up to 5).
3. Submit → a confirmation "we'll reply on Messenger within 1 business day with a quote" + an "open Messenger" button. Alternative CTA at the top: "rather chat? message us on Messenger".
4. A "this week's slots are full, next available: Monday 8 March" state.
5. How it works in 4 steps: request → quote → pay with GCash → proof & revisions → delivered.
```
