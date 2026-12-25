# Build plan: from prototype to real product

Written 2026-12-24. **This replaces the week-by-week build order in `docs/plan.md` §6.** Everything else in `docs/plan.md` (decisions, markets, budget) and `docs/functional-requirements.md` (the rules) still holds.

## Are we on track?

Update this table at the end of every task. It is the one place to look.

| # | Section | What you can do when it's finished | Target | Status |
|---|---|---|---|---|
| – | Customer screens (prototype) | Click through the whole site with sample data | – | **Done** (2026-12-01) |
| 0 | Safe base | Trust that a change can't quietly break the site | 31 Dec | **Done** (2026-12-24) |
| 0b | The eight users | See the site through the people who'll use it, and fix what lets them down | before Section 1 | **Done** 2026-12-24, except the partner's corrections |
| 1 | Prove the files | Download a real image, reel and PDF of one design | 7 Jan | **Built** 2026-12-24. Waiting for the phone test (founder) and the print test (partner) |
| 2 | Database and admin | Log in and change a price or hide a design without code | 17 Jan | **Built** 2026-12-24, on our own machine. It goes online when the founder has chosen where the test site lives |
| 3 | Orders and payment | Place a real order and approve it from the admin | 31 Jan | **Built** 2026-12-25, on our own machine. Waiting for the partner's one-hour trial and the real GCash QR |
| 4 | Files for every design | Approve an order and get its files within 3 minutes | 14 Feb | **Built** 2026-12-25, on our own machine. The reel in Messenger and the print still wait for the founder's and partner's tests (Section 1) |
| 5 | Live Invitations and replies | Send a real link, get real replies in the dashboard | 28 Feb | Not started |
| 6 | Ready for strangers | Run on our own server, tested on real phones | 7 Mar | Not started |
| 7 | Launch | Friends and family first, then the ad test | soft launch 8 Mar, ads 22 Mar | Not started |
| 8 | After launch | Partner builds designs herself; automatic payments | later | Not started |

**The targets are goals, not promises.** They spread the original 11 part-time weeks over the new sections. Set them again after Section 1, because that section tells us how hard the file-making really is.

**How to read it**
- **On track:** the section's "done when" list is fully ticked by its target date.
- **Slipping:** up to one week late. Cut something from the "can wait" list; don't cut a quality check.
- **Off track:** more than one week late. Stop and decide together: move the launch or shrink it.
- A section with one unticked box is **not done**. "Nearly done" counts as not done.

## Where we really are

| Area | State |
|---|---|
| Screens | All customer pages built and checked at 390 px and 1440 px |
| Data | Designs, occasions, prices, orders, payments, photos, draft links and Custom Touch requests are in the database (when one is connected). Published invitations and replies are still only a sample in the browser |
| Payment | Real, checked by hand in `/admin/payments`. The GCash QR, account name and Viber number are placeholders |
| Files | Real: made by the file maker (`pnpm worker`) after the payment is confirmed, about 2 minutes for a set |
| Published links, replies | Pretend, on the sample order. A real order says its link “isn’t open for guests yet” until Section 5 |
| Admin | `/admin`: designs, occasions, prices, pictures, people, change log, payments, orders, Custom Touch requests |
| Automated tests | 288 rule tests, 364 browser tests and 47 admin tests (orders, payments and the real file maker included), on GitHub at every push. Type errors stop a build |
| Dashboard settings | Password, "RSVPs off", deadline, party limit and custom questions don't reach the guest page yet |
| Real phones | Not tested. All checks so far were in a desktop browser at phone size |

## How we build

1. **One working slice at a time.** Each section ends with something you can use, not a layer you can't see.
2. **Riskiest first.** Making the files is the biggest unknown, so it comes before the database.
3. **Keep the screens.** We connect them to real data; we don't redesign them.
4. **One place for the rules.** Prices, order states and permissions are decided on the server. The browser only shows them.
5. **No section starts until the one before it is ticked off**, unless the founder says so.

## Section 0: Safe base

Small, but it makes every later section faster.

- Fix Parol Nights: its sample date (19 Dec 2026) has passed, so customers can't continue. Make sample dates move forward by themselves so this can't happen to the other designs.
- Turn off `ignoreBuildErrors`, so type errors stop a build.
- Put the browser checks in the repo: every page at both sizes, every link, and the full journey from home to dashboard.
- Run them automatically on GitHub for every push.
- Add tests for the rules that cost money when wrong: prices, upgrades, free fixes, 24-hour expiry, link names.

**Done when**
- [x] A deliberate mistake is caught by GitHub before it goes live (2026-12-24: a wrong price on a side branch turned all three checks red)
- [x] All 9 designs go from editor to checkout untouched
- [x] The checks run with one command (`pnpm check`, about 5 minutes)

**What was built:** see "Checks" in `CLAUDE.md`. They test the prototype; every later section adds its own (real payments, files, replies).

## Section 0b: The eight users (added 2026-12-24)

The founder asked to test as real people, per event, for the Philippines, and to fix problems before customers meet them. Who they are and what each event needs: `docs/users.md`. What they found: `docs/user-review.md`.

- [x] The users and event checklists are written down (the partner still has to correct them)
- [x] Every journey walked as each person, phone and computer, and scored
- [x] One ranked list, small things fixed, date hidden on the openings
- [x] The founder approved the six must-fixes; the five smaller ideas are still open
- [x] Built, the changed screens walked again, scores compared (`docs/user-review.md`)
- [x] No "must" missing for any event (event fit 4 or higher for every host)
- [ ] The partner has corrected the checklists

Their journeys run on GitHub at every push (`tests/e2e/users.spec.ts`). Each later section moves the same users onto the real thing: Section 3 Kat orders and the partner approves; Section 4 Kat gets her files; Section 5 Lola replies on one phone and Kat sees it on another.

## Section 1: Prove the files

Take one design, **Capiz at Dusk**, and make the real files a customer would get.

- Image: 1080×1350 and 1080×1920 PNG.
- Reel: 1080×1920 MP4, 15–30 seconds, music, under 25 MB.
- Print: 5×7 PDF, 300 DPI, with bleed.
- Test with a long name, a short name, and the customer's own photo.

**Why it was risky:** our artwork moves with browser (CSS) animations, and video tools need every frame calculated. We expected to rebuild the movement for each design. **We don't have to:** the browser can hold every animation at an exact moment, so the file maker uses the same drawing as the editor.

**How it works:** `components/files/` draws the image, reel and print. The editor, the quick look, the order page and the file maker (`files/`, run with `pnpm files`) all use it. `pnpm files --draft my-draft.json` makes the four files for any saved draft.

**Done when**
- [x] The files match the editor preview side by side (same code; compared 2026-12-24)
- [ ] The reel plays inline when sent in Messenger and Viber
- [ ] The partner prints the PDF at a local shop and is happy with it
- [x] The QR code scans: two separate QR readers read it from the image, story and PDF (try it again on the printed card)
- [x] We know how long one order takes to make: **about 1 min 40 s** on a 4-core machine (reel 90 s, each image and the PDF under 1 s, plus 3–15 s to start, once per release). The promise is 3 minutes
- [x] Long name, short name, two places and the customer's own photo all fit, on all 9 designs

**What we learned, for the decisions after this section:**
- **The other 8 designs already make files**, with their own colours, artwork, lettering and opening. Section 4 is mostly the waiting line, storage and downloads now.
- **How designs are stored:** proposed: a design stays code (artwork, opening) plus settings (words, colours, lists) that Section 2 moves into the database.
- **Dates:** Section 4 looks smaller than planned, so the target dates can stay as they are.
- **Music:** `files/public/waltz.mp3` is our own tune (`scripts/make-music.mjs`), so there are no rights to buy. Real tracks per mood can replace it. All reels use this one until then.
- **Remotion** is free for a company of up to 3 people. Check the licence again before a fourth person joins.
- **Still to polish:** the house on Open Doors sits low, so the words cover it in the reel; the PDF is RGB (fine for a digital print shop, ask the shop if they want CMYK).

## Section 2: Database and admin

- Set up Payload CMS (admin), Postgres (database) and Cloudflare R2 (files). First check that Payload works with our Next.js version.
- Store designs, occasions, prices, orders, invitations and replies.
- Move the 9 designs and all prices in. The site reads them from there.
- Logins for owner and admin, with two-step login and a log of who changed what.

**Done when**
- [x] The partner changes a price in the admin and the site shows it within a minute (in the tests: about a second)
- [x] A hidden design disappears from the site, but old orders keep it
- [x] Occasions can hide by season (Christmas designs only from September)
- [x] An admin can't do owner-only things
- [x] The Section 0 checks still pass

Each of these is a permanent test (`tests/admin/admin.spec.ts`).

**How it works**
- The artwork, opening and movement of a design stay code. Its name, words, colours to pick from, badges, order, season and visibility live in the database, and so do the occasions and prices. Without a database the site simply shows what is in the code, and there is no `/admin`.
- **First time on a new database:** `pnpm db:setup` (tables + the 9 designs, 5 occasions and prices), then `pnpm admin:owner` (the founder's login). `db:setup` runs again at every release; it never overwrites what was changed in the admin.
- **Two-step login** with an authenticator app is required for everyone. Lost phone: an owner ticks "lost phone" on that person. An owner who lost theirs runs `pnpm admin:owner` again.
- Every save on designs, occasions and prices keeps the older versions, so a mistake can be undone.

**Not in this section, on purpose**
- Making a **new** design or occasion in the admin, or new colours: that is the no-code builder, after launch (decision 1).
- Orders, invitations and replies have their tables, but nothing fills them before Sections 3 and 5.
- The "editor" role and markets of `docs/plan.md` §3.9: nobody needs them yet.

**Needs from the founder (parked):** Cloudflare and R2 accounts (until then uploaded pictures stay on the server's own disk); where the test site should live (it needs a database too).

## Section 3: Orders and payment

**Built 2026-12-25.** Every box below is an automatic test (`tests/admin/orders.spec.ts`), except the last one: that needs the partner herself.

- Save drafts and photos on the server. Draft links then work on another phone, photos included.
- Real order codes, private links and link-name checks.
- The order follows the states in the FR doc §7. Every change is logged.
- Admin screen for the partner: waiting orders with how long they've waited, search, GCash reference number, approve, reject with a reason.
- Expire unpaid orders after 24 hours. Make "find my order" and Custom Touch requests real.
- Remember which ad or invitation the customer came from.

**Done when**
- [x] An order placed on one phone opens on another through its private link
- [x] The total comes from the server; changing it in the browser does nothing
- [x] The same GCash reference can't be used twice, and approving twice does nothing extra
- [x] A wrong amount can't be approved by accident
- [x] Nobody can guess an order link, or try many codes in "find my order"
- [ ] The partner approves an order on her phone without help (a test does it at phone size; the partner's own trial is parked)

**How it works**
- An order's address is its private link (4 letters of the code + 16 random ones), for paying too. The code alone opens nothing.
- “I've paid” stops the 24-hour clock. A payment that was refused with no money received gets a new 24 hours. Money that arrives after an order expired can still be confirmed.
- Going back to checkout updates the same unpaid order instead of making a second one.
- Too little money: the partner records what arrived, the customer pays the rest. Too much: the partner has to say so on purpose.
- Limits per hour: 5 tries per code and per mobile number in “find my order”, and a limit per visitor on every form.
- Customers' photos and draft links that no order uses are deleted after 60 days.
- Custom Touch: 6 requests a week, then the page offers the next free week. The number is in the admin.

**Left for later sections:** the sample order (`INV-7K3Q`) still works for looking around and for tests; **close it at launch (Section 7)**. Upgrades, RSVP Plus bought later and re-renders of real orders come with Sections 4 and 5; the dashboard link of a real order leads to its order page until Section 5.

**Needs from the founder:** GCash QR and account name, Viber number, and the partner for a one-hour trial.

## Section 4: Files for every design

- Approval puts the order in a queue; a separate worker makes the files.
- Bring the other 8 designs over.
- Watermark before payment, none after. QR code with a Live Invitation, small credit without.
- Real downloads, the two free fixes, the ₱49 re-render, upgrades.
- Retry twice on failure, then show it to the admin.

**Done when**
- [x] All 9 designs, all palettes, long names and photos come out right (all 36 colour versions as feed, story and print, and the longest words each box takes; two overfull prints fixed)
- [x] Files are ready within 3 minutes while the site stays fast (a full set in 78 s with visitors on the site; pages answered in 18 ms, as fast as when idle)
- [x] Clean files can't be downloaded without a paid order
- [x] Stopping the worker halfway doesn't lose the order (tested by pulling the plug on it)
- [x] A re-made old order still looks the same after the design changes (byte for byte)

**What was built (2026-12-25):** see "Files for real orders" in `CLAUDE.md`. A real server may be slower than our machine: measure again in Section 6.

## Section 5: Live Invitations and replies

- Publish at the chosen link after approval, with a proper preview card in Messenger.
- Save replies. The dashboard shows the real ones, and edits go live.
- Make every setting work on the guest page: password, RSVPs off, deadline, "who's coming", party limit, custom questions.
- RSVP Plus tools with real data.
- Thank-you page after the event, private after 60 days, photos deleted on schedule.
- A way to take down a harmful page.

**Done when**
- [ ] Ten people reply from their own phones and the host sees all ten correctly
- [ ] The password is checked on the server; the page's details aren't sent before it
- [ ] A reply after the deadline is refused
- [ ] A changed venue shows for guests within a minute
- [ ] The link preview looks right in Messenger and Viber

## Section 6: Ready for strangers

- Our own server, automatic publishing (only after the GitHub checks are green; a red check must stop it), nightly backups, and an alert when the site is down.
- Test on a cheap Android and an iPhone, inside Messenger's browser.
- Security check of private links, uploads and the admin. Only Cloudflare may reach the server directly: our limits per visitor trust the address it passes on.
- Real legal text and content. Remove made-up reviews.
- Visitor statistics and ad tracking.

**Done when**
- [ ] A backup has been restored on an empty server, not just made
- [ ] The Live Invitation opens smoothly on the cheap Android (under 1.5 MB before the tap)
- [ ] A new person orders in under 5 minutes without help
- [ ] No placeholder is left anywhere on the site
- [ ] The full acceptance list in `docs/plan.md` §14 passes, apart from what we agreed can wait

**Needs from the founder:** domain, server, legal wording, privacy contact, real reviews or none, music rights.

## Section 7: Launch

Before the first real order: close the sample order pages (`INV-7K3Q`).

1. **Friends and family:** about 10 real orders at full price or free. The partner approves each one. Fix what they trip over.
2. **Ad test:** two weeks, ₱5,000–10,000, one landing page per occasion.
3. **Review:** visitors → orders, time to approve, support questions, which designs sell.

**Go to ads only when**
- [ ] 10 orders in a row were delivered without the founder stepping in
- [ ] Every customer question has an answer on the site

## Section 8: After launch

In this order, unless real customers tell us otherwise:
1. The no-code design builder, so the partner adds designs herself
2. New designs for the occasions that sell; graduation designs early, since the season starts in March
3. Automatic payments, when one of the triggers in `docs/plan.md` §1 is hit
4. US and Canada

## The quality bar

Every task is checked against this before it counts as done.

**Front end**
- Works at 390 px and 1440 px: nothing cut off, tap targets at least 44 px
- Loading, empty, error and slow-connection states all exist
- Usable by keyboard and with reduced motion
- Reviewed as the customer, guest, partner, designer and product manager (`CLAUDE.md`)

**Back end**
- The server checks every input, price and permission
- Doing the same thing twice is safe (approve, pay, reply)
- Failures are logged and visible, never silent
- Personal data is deleted on the dates we promise
- Passwords and keys never go into the code

**Every change**
- Types, tests and the browser checks pass
- `CLAUDE.md` and the table above are updated
- One clear commit, pushed

## What can wait if we slip

Cut from the top. Never cut backups, security, payment checks or phone testing.
1. Extra palettes (start with two per design)
2. "Who hasn't replied" and reminder tones in RSVP Plus
3. Custom Touch form (Messenger works without it)
4. Landing pages beyond debut and christening
5. Launch with 6 designs instead of 9

## Decisions needed

| # | Question | Recommendation | Needed before |
|---|---|---|---|
| 1 | Launch with the 9 coded designs and build the no-code builder afterwards? This changes a decided rule. | **Approved 2026-12-24.** The partner can still edit prices, order and visibility. | Section 1 |
| 2 | OK to add packages: Playwright, Vitest (0), Remotion (1), Payload, Postgres and storage tools (2)? | **Playwright and Vitest approved 2026-12-24.** **Remotion approved the same day, for Section 1** (not installed yet). **Payload, its Postgres and R2 connectors, and graphql approved 2026-12-24 (Section 2).** | Section 0 |
| 3 | Bring back "Report this page"? The founder removed the link, but the plan needs a way to handle harmful pages. | Keep the link off invitations. Let people report through Messenger and give the admin a take-down button. | Section 5 |
| 4 | US and Canada in Q1 2027? | Move until after the Philippine launch has real numbers. | Section 6 |
| 5 | Site text in translation files from day one? It's written directly in the pages now. | Wait until the first non-English market. | Section 2 |
| 6 | How many designs at launch? | The 9 we have, or 6 if Section 1 shows they're slow to convert. | Section 4 |

## Parked for the founder and partner

Parked on 2026-12-24: the founder has no time to test right now. Building goes on; nothing here is ticked until they've done it. **All of it must be done before launch.**
- [ ] **Founder:** send the reel in Messenger and Viber. Does it play right in the chat? (Section 1)
- [ ] **Partner:** print the PDF at a local shop at 100% size. Does it look good, and does the QR code scan? (Section 1)
- [ ] **Partner:** correct the event checklists in `docs/users.md` (Section 0b)
- [ ] **Founder:** yes or no to the five smaller ideas in `docs/user-review.md`, items 7–11

## Founder checklist (runs alongside)

Status unknown: tick what's already done.
- [ ] `starlitinvites.com` registered
- [ ] Facebook, Instagram and TikTok names claimed
- [ ] Facebook page and `m.me/starlitinvites` working
- [ ] Employment contract checked for side-business and ownership clauses
- [ ] Written partner agreement
- [ ] Partner's GCash limits checked
- [ ] Music with commercial rights
- [ ] Legal wording and a named privacy contact
