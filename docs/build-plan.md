# Build plan: from prototype to real product

Written 2026-12-24. **This replaces the week-by-week build order in `docs/plan.md` §6.** Everything else in `docs/plan.md` (decisions, markets, budget) and `docs/functional-requirements.md` (the rules) still holds.

## Are we on track?

Update this table at the end of every task. It is the one place to look.

| # | Section | What you can do when it's finished | Target | Status |
|---|---|---|---|---|
| – | Customer screens (prototype) | Click through the whole site with sample data | – | **Done** (2026-12-01) |
| 0 | Safe base | Trust that a change can't quietly break the site | 31 Dec | **Done** (2026-12-24) |
| 0b | The eight users | See the site through the people who'll use it, and fix what lets them down | before Section 1 | **Done** 2026-12-24, except the partner's corrections |
| 1 | Prove the files | Download a real image, reel and PDF of one design | 7 Jan | Not started |
| 2 | Database and admin | Log in and change a price or hide a design without code | 17 Jan | Not started |
| 3 | Orders and payment | Place a real order and approve it from the admin | 31 Jan | Not started |
| 4 | Files for every design | Approve an order and get its files within 3 minutes | 14 Feb | Not started |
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
| Data | None is real. 12 files keep it only in the visitor's browser |
| Payment, files, links, replies | Pretend. Downloads show a message instead of a file |
| Admin | Doesn't exist |
| Automated tests | 199 rule tests and 328 browser tests, on GitHub at every push. Type errors stop a build |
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

**Why it's risky:** our artwork moves with browser (CSS) animations. Video tools need every frame calculated, so the movement has to be rebuilt. Better to learn this on one design than on nine.

**Done when**
- [ ] The files match the editor preview side by side
- [ ] The reel plays inline when sent in Messenger and Viber
- [ ] The partner prints the PDF at a local shop and is happy with it
- [ ] The QR code on the print scans
- [ ] We know how long one order takes to make

**Then decide:** how designs are stored, how long the other 8 will take, and whether the target dates still hold.

**Needs from the founder:** OK to add Remotion; one music track we have the rights to.

## Section 2: Database and admin

- Set up Payload CMS (admin), Postgres (database) and Cloudflare R2 (files). First check that Payload works with our Next.js version.
- Store designs, occasions, prices, orders, invitations and replies.
- Move the 9 designs and all prices in. The site reads them from there.
- Logins for owner and admin, with two-step login and a log of who changed what.

**Done when**
- [ ] The partner changes a price in the admin and the site shows it within a minute
- [ ] A hidden design disappears from the site, but old orders keep it
- [ ] Occasions can hide by season (Christmas designs only from September)
- [ ] An admin can't do owner-only things
- [ ] The Section 0 checks still pass

**Needs from the founder:** Cloudflare and R2 accounts; where the test site should live (it needs a database too).

## Section 3: Orders and payment

- Save drafts and photos on the server. Draft links then work on another phone, photos included.
- Real order codes, private links and link-name checks.
- The order follows the states in the FR doc §7. Every change is logged.
- Admin screen for the partner: waiting orders with how long they've waited, search, GCash reference number, approve, reject with a reason.
- Expire unpaid orders after 24 hours. Make "find my order" and Custom Touch requests real.
- Remember which ad or invitation the customer came from.

**Done when**
- [ ] An order placed on one phone opens on another through its private link
- [ ] The total comes from the server; changing it in the browser does nothing
- [ ] The same GCash reference can't be used twice, and approving twice does nothing extra
- [ ] A wrong amount can't be approved by accident
- [ ] Nobody can guess an order link, or try many codes in "find my order"
- [ ] The partner approves an order on her phone without help

**Needs from the founder:** GCash QR and account name, Viber number, and the partner for a one-hour trial.

## Section 4: Files for every design

- Approval puts the order in a queue; a separate worker makes the files.
- Bring the other 8 designs over.
- Watermark before payment, none after. QR code with a Live Invitation, small credit without.
- Real downloads, the two free fixes, the ₱49 re-render, upgrades.
- Retry twice on failure, then show it to the admin.

**Done when**
- [ ] All 9 designs, all palettes, long names and photos come out right
- [ ] Files are ready within 3 minutes while the site stays fast
- [ ] Clean files can't be downloaded without a paid order
- [ ] Stopping the worker halfway doesn't lose the order
- [ ] A re-made old order still looks the same after the design changes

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
- Security check of private links, uploads and the admin.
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
| 2 | OK to add packages: Playwright, Vitest (0), Remotion (1), Payload, Postgres and storage tools (2)? | **Playwright and Vitest approved 2026-12-24.** **Remotion approved the same day, for Section 1** (not installed yet). Ask for the others when their section starts. | Section 0 |
| 3 | Bring back "Report this page"? The founder removed the link, but the plan needs a way to handle harmful pages. | Keep the link off invitations. Let people report through Messenger and give the admin a take-down button. | Section 5 |
| 4 | US and Canada in Q1 2027? | Move until after the Philippine launch has real numbers. | Section 6 |
| 5 | Site text in translation files from day one? It's written directly in the pages now. | Wait until the first non-English market. | Section 2 |
| 6 | How many designs at launch? | The 9 we have, or 6 if Section 1 shows they're slow to convert. | Section 4 |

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
