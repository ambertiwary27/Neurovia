<USER_REQUEST>
# NEUROVIA — Master Refresh Prompt for Antigravity

Paste this whole file into Antigravity at the repo root, on branch `design/public-site`. It replaces all earlier design prompts. Read it fully before touching code. Do every item. Do not ask the owner questions; where a decision is needed, the default is written here.

---

## 0. Rules that never bend

1. **Do not delete or break any feature.** Every route, button, form, plan, game, reminder, vault item, safety zone, SOS, care circle, doctor flow, language and API call that exists today must still exist and work. You may move things, restyle them and re-lay them out. Start by writing `docs/feature-inventory.md` (update the existing one) and finish by proving each item still works.
2. **Work on a new branch** `design/global-refresh`, created from `design/public-site`. Commit per area. **Never push to `main`. Never deploy to production.** Do not change environment variables, Supabase data or Vercel settings. Database changes are written as migration files only and are not applied.
3. **Never print secrets.** No `.env` contents, keys or tokens in output, commits or reports.
4. **Be honest in the report.** Say what you actually ran and saw. Anything you could not run is "not tested". Do not write "0 violations" or "all pass" unless you ran the tool and paste its raw output.
5. Do not invent testimonials, user counts, statistics, awards, partners, doctors' names or medical/legal claims. Do not claim compliance with any law or standard.
6. Show screenshots (section 9) after each major step. Keep going unless something is broken.

---

## 1. The owner's palette, used everywhere, no exceptions

**The owner's exact brand colours (do not change these three values):**
- **Primary Blue, Sky Blue `#0099FF`:** gradient backgrounds, decorative highlights, visual accents, selected states, subtle background effects.
- **Base White, Cloudy White `#FDFDFE`:** the main page background, cards, sections and clean surfaces.
- **Primary Interaction Colour, Amber Red `#E8250E`:** buttons, primary actions and key interactive elements.

Because `#0099FF` is only 2.95:1 on Cloudy White and `#E8250E` is 4.39:1, three accessibility rules apply. They keep the exact brand colours while keeping the product readable for older people:
1. **Sky Blue is never used for text, thin icons, input borders or focus rings.** It is for fills, gradients, glows, illustrations and selected backgrounds. Where a blue is needed for text or a border, use the darker companions below.
2. **Amber Red button labels are white (`#FFFFFF`), bold (700) and at least 19 px.** At that size the text counts as large text and the 4.47:1 contrast passes AA (3:1 needed). Smaller text on red is not allowed. Red is never used as small body text.
3. Red means "do this" (the primary action), so **errors and SOS must not rely on colour alone**: errors get an icon, a bold lead word and `--alert` text; SOS gets its own shape, siren icon, the word "SOS" and a darker red fill.

Create or replace `app/tokens.css` as the single source of truth. Define each colour once as a CSS variable and map it into Tailwind 4 with `@theme inline`. **No hex, rgb or hsl colour may appear anywhere else in the code** (enforcement below).

| Token | Value | Use | Checked contrast |
|---|---|---|---|
| `--sky` | `#0099FF` | gradients, glows, decorative highlights, selected-state fills | decorative only |
| `--sky-deep` | `#008CF0` | top stop of the hero gradient, the only blue that carries white large text | white on it 3.5:1 (large text only) |
| `--sky-50` | `#F0F9FF` | soft section backgrounds, hover tint | |
| `--sky-100` | `#DFF2FF` | selected rows, locked-tile background, hero band | ink 12+:1 |
| `--sky-200` | `#BFE6FF` | gradient stops, chart fills (never text) | ink 11.1:1 |
| `--bg`, `--surface` | `#FDFDFE` | page background, cards, dialogs, inputs | |
| `--accent` | `#E8250E` | primary buttons, key actions | white bold 19px+ on it 4.47:1 (large text) |
| `--accent-hover` | `#C81E0A` | hover | white on it 5.8:1 |
| `--accent-pressed` | `#B01808` | pressed | white on it 7.1:1 |
| `--on-accent` | `#FFFFFF` | label colour on red | |
| `--ink` | `#0F2A44` | headings and body text | 14.4:1 on bg |
| `--ink-soft` | `#41566B` | secondary text | 7.5:1 on bg, 6.6:1 on sky-100 |
| `--link` | `#005FA3` | text links, active nav text | 6.5:1 on bg, 5.8:1 on sky-100 |
| `--focus` | `#0073BF` | focus ring, selected-state borders | 4.9:1 on bg |
| `--line` | `#D5E3EF` | decorative dividers and card borders | decorative only |
| `--control-border` | `#5F7185` | input, select and checkbox borders | 4.9:1 |
| `--alert` | `#B3261E` | error text, SOS fill, destructive actions | 6.4:1 on bg, white on it 6.5:1 |
| `--success` | `#1E7A4D` | confirmations | 5.2:1 |
| `--warning` | `#8A5A00` | warnings | 5.3:1 on bg |
| `--navy` | `#0F2A44` | footer band and one dark band | cloudy white on it 14.4:1 |

**Gradients and effects are allowed now**, built only from the tokens above: for example `linear-gradient(180deg, var(--sky-100) 0%, var(--bg) 70%)` behind hero and section tops, a soft radial `--sky` glow at low opacity behind the product visual, a `--sky` to `--sky-200` accent line. Rules: body text never sits directly on a saturated gradient; text sits on `--bg`, `--sky-50` or `--sky-100` and is checked at the worst point of the gradient (4.5:1). No more than two gradient areas visible per screen. Gradients must not cause layout shift or jank.

### Remove every other colour from every file
These old colours must disappear everywhere: purple and lavender (`#6558f5`, `#5c52e8`, `#7168f3`, `#ebe9ff`, `#695bf6`, any `purple`/`violet`/`indigo` utility class), the old teal and green (`#0d6f65`, `#198f83`, `#14796f`, `#0f5c5a`, `#153f45`, `#123f45`, `#0e4547`, `#1F5F8B`), the old cream and beige (`#f4f0e8`, `#faf8f3`, `#F3EBDD`, `#FBF7EF`, `#ddd8ce`, `#f4faf8`), the dark gradients (`#101522`, `#22203d`, `#101827`, `#111827`, `#14263A`, `#16324F`) and any other colour not in the table above.

Cover **every** place colour lives, not only the marketing pages:
- `app/globals.css` (5,500+ lines), `app/dashboard-legacy.css`, `app/tokens.css`, `vendor/shadcn-tailwind-*.css`, all component CSS and inline styles, Tailwind classes and arbitrary values like `bg-[#...]`.
- Dashboard (`app/neurovia-app.tsx`, `components/dashboard`, `components/ui`), all 12 games in `components/games`, dialogs and toasts, the pricing page and Razorpay modal theme colour, the Leaflet safety-zone map (circles, markers), charts and trend graphs, the cognitive-analysis views, error and 404 pages.
- Generated and exported things: the jsPDF doctor summary, any email or SMS template styling, the OG image, favicons, apple-touch icons, `manifest` `theme_color` and `background_color`, `<meta name="theme-color">` (use `#FDFDFE`), `sw.js` offline page, Capacitor splash and status-bar colours in `capacitor.config.ts`, and `public/*.svg` icons (recolour or redraw any SVG containing old colours).
- Dark mode: either rebuild it from the same token names with checked contrast, or remove dark-mode code paths containing old colours and say so. Do not leave half-themed screens.

### Enforce it so it cannot come back
1. Run and paste the output of: `grep -rEni "#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(" app components lib public content --include=*.ts --include=*.tsx --include=*.css --include=*.svg | grep -v "app/tokens.css"`. Target: **zero lines**. Any exception must be listed with a reason (for example third-party map tiles).
2. Add a stylelint or ESLint rule (or a small script `scripts/check-colors.mjs` run in CI) that fails when a colour literal appears outside `app/tokens.css`. Add it to `package.json` scripts and CI.
3. Add a contrast test (`scripts/check-contrast.mjs`) that reads the token pairs above and fails if any text pair is under 4.5:1 (3:1 for text 19px bold or larger), any control border or focus ring under 3:1, or if any code path puts `--sky` under text.
4. Run axe on every route and every dashboard tab in all states (section 9). Paste raw results.

---

## 2. Fix the cramped, glued-together text (the problem in the owner's screenshot)

The dashboard "Today" screen currently shows text running together: the plan label, the title and the detail line sit on one line with no space ("REQUIRES PRO PLAN" is glued to "View my progress", "Doctor & appointments" is glued to "Nikhil", "Sharing is active" runs into "My safety zone", "85/100 recent average" runs into the title). The tiny blue all-caps labels, the 01 to 06 numbering, the dark navy cards with small badges and the uneven grid (card 06 alone on the last row) all look crowded. Fix this class of defect **everywhere in the app**, not just on this screen.

### Card anatomy (use for every dashboard tile and every similar card)
Build one reusable `FeatureTile` component. Structure, in a vertical flex column with `gap: var(--space-3)`:
1. **Top row:** the icon in a 48 px rounded square on the left; the plan badge (for example "Pro plan", "Lite plan") as a separate pill on the right. Never put the badge inside the title line.
2. **Title:** its own line, 20 to 22 px, weight 600, normal sentence case, wraps naturally, never truncated mid-word.
3. **Detail line:** its own line below the title, 16 px, `--ink-soft` (for example "85/100 recent average", "Sharing is active", "1 upcoming, 4 completed"). Always a separate block element, never an inline span next to the title.
4. **Action row** at the bottom: a clear text action ("Open", "View progress") with an arrow icon, aligned to the bottom edge with `margin-top: auto`.
- Padding 24 px, minimum height 176 px, equal heights per row, 16 to 24 px gaps. No absolute positioning for text.
- Remove the numbers 01 to 06. The tiles are not a sequence.
- Remove small all-caps tracked labels ("REQUIRES PRO PLAN", "BRAIN GARDEN", "TODAY", "1-TAP EMERGENCY"). Use normal-case text at 14 px minimum if a label is needed.
- **Locked (plan-gated) tiles:** do not use dark navy cards. Use a `--sky-100` background with a `--focus` border, a lock icon and a "Pro plan" pill, and an "Upgrade" action in `--link` text or a red button. They must be visibly different from active tiles but just as readable (4.5:1 text).
- Grid: 3 columns on large screens, 2 on tablets, 1 on phones (`grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))`). Nothing is left orphaned: make the SOS tile a full-width band of its own (`--alert` fill, white siren icon and the word "SOS", different in shape from the red primary buttons), always visible and reachable from every screen.
- Body text at least 16 px (18 px for patient-facing screens). Line height at least 1.5 (1.7 for Hindi, Assamese, Bengali and Meitei). Spacing from a token scale (`--space-1..8` on an 8 px grid). No letter-spacing hacks.

### Find every other place with this defect
- Search JSX for adjacent text with no separation: `{a}{b}`, two `<span>` siblings that should be separate lines, template strings joining a label and a value, `display:inline` where `block` or flex column is needed.
- Fix badges, chips, table cells, list items, reminders rows, appointment rows, games menu, memory cards, caregiver overview, doctor portal, pricing cards and dialogs the same way.
- Write `scripts/check-layout.mjs` (Playwright) that visits every route and every dashboard tab, dialog and game menu at **360, 390, 768, 1024, 1280 and 1920 px** and fails when: any two visible text elements' bounding boxes overlap, any element overflows the viewport horizontally, any text is clipped by `overflow:hidden`, any tap target is under 48 px, or any text is under 14 px. Paste the raw output, fix everything it finds, and run it until it is clean.

---

## 3. Language change must apply everywhere

If the user changes the language, **every visible string** changes, on every page, with no flash and no mixed languages: header, footer, login and sign-up (labels, placeholders, helper text, errors, password-rules text, buttons), forgot-password, overview / how it works / "how to use", pricing (plan names, features, FAQ, billing text), contact, privacy, terms, refund, 404 and error pages, cookie notice, dashboard (all tabs, tiles, dialogs, toasts, empty and error states, validation messages), all 12 games (instructions, buttons, feedback), reminders, memory vault, safety zones, care circle, doctor portal, assistant, PDF export, page titles and meta descriptions, `aria-label`s, alt text, and the `<html lang>` attribute.

Implementation:
1. Create one typed i18n module `lib/i18n/` with a dictionary per language (`en, hi, as, bn, kha, mni, nag, ta, mr`, matching what the app already supports; reuse the nine dictionaries already in `app/neurovia-app.tsx` and move them out). Keys are shared by server and client.
2. The selected language is stored in a cookie (`neurovia-lang`) and in the user profile when logged in. The server reads the cookie so server-rendered marketing pages, `/auth` and metadata render in the right language on first paint. The switcher updates the cookie and refreshes. The same switcher component appears in the header on every public page, on `/auth`, and in the dashboard.
3. Move all marketing copy from `content/marketing.en.ts` into the per-language dictionaries, and do the same for `/auth`, pricing, legal pages and error pages. No hard-coded English in components. Plan names and feature lists in `lib/pricing.ts` must be translatable through keys.
4. **Do not machine-translate and present it as final.** Reuse existing human translations. For new strings, add the English text and mark the key `needsReview` in `i18n/review-needed.json`; show the English fallback for that key. List counts per language in the report.
5. Script fonts: load Noto Sans for Devanagari, Bengali (also used for Assamese), Meetei Mayek and Tamil only when that language is active (`next/font`, `display: swap`). Check no clipped vowel marks and no tofu boxes.
6. Layout must survive longer text: translated strings can be up to 40 percent longer. No fixed widths on buttons, tabs or badges; labels wrap instead of clipping.
7. Add `scripts/check-i18n.mjs` that (a) lists keys missing per language, (b) scans `.tsx` files for hard-coded English text nodes, attributes (`placeholder`, `aria-label`, `title`, `alt`) and toast strings, and fails on any outside an allowlist. Add a Playwright test that switches to each language on every public route, `/auth` and every dashboard tab and checks the page contains none of the known English-only strings and has no overflow.

---

## 4. Home page: make it global, not regional

- **Remove** the line "ASSAM · MEGHALAYA · NER CARE" and every other region-only wording on the public site: search `app`, `components`, `content`, `lib`, `public`, metadata, Open Graph tags, `manifest`, `sitemap`, `robots`, JSON-LD and the README for `Assam`, `Meghalaya`, `NER`, `North East`, `North Eastern`, `Northeast`, `NE India`, `across India`. Replace with worldwide positioning, for example "for families everywhere".
- The site no longer presents itself as a regional product. Keep the language support as a feature ("Available in 9 languages, including English, Hindi, Assamese, Bengali, Khasi, Meitei, Nagamese, Tamil and Marathi") without implying it is only for one region.
- Update the page `<title>`, meta description, OG and Twitter text to the global wording.
- **Currency:** prices are in INR through Razorpay. Do not change payment logic. Show the currency symbol clearly with each price. Add "Suggested, not done: multi-currency payments" to the report.
- Legal pages mention Indian law only where the product actually operates under it. Flag any wording that implies worldwide compliance for the owner and a lawyer. Do not invent compliance claims.

---

## 5. Make it feel like a big, original, professional website

Original means its own identity. Do not copy another site's layout, wording, imagery or code. Use Apple-style hierarchy, whitespace and large product imagery with Neurovia's own palette and type.

- **Header:** logo, a few main links (How it works, For families, For doctors, Pricing, Languages), language switcher, "Sign in" text link, one filled red "Get started" button. Mobile: menu button opening a full-height sheet with large tap targets.
- **Home page order:** 1) hero with headline, one sentence, "Get started" and a text link, and the two-device product view; 2) a short strip of what Neurovia does (reminders, memory activities, vault, safety, care circle) as plain text rows, not identical cards; 3) one large feature section per capability with a real screenshot and two sentences; 4) "How it works" as a real three-step sequence (this is the one place numbered steps are correct); 5) for families / for doctors split; 6) languages and accessibility; 7) privacy and data handling in plain words with links; 8) pricing summary linking to `/pricing`; 9) FAQ written from facts already in the app; 10) closing band with the single "Get started". A full footer with columns (Product, For you, Company, Legal, Language) and a Manage cookies link.
- Real screenshots only: regenerate all of `public/screenshots/*` from a staging or local account with obviously fake data, using the new palette, at 2x, compressed under 150 KB each, with specific alt text. Caption sample screens "Sample data". No real faces, names, phone numbers or locations.
- Type: keep Newsreader for headlines and Atkinson Hyperlegible Next for body with Noto fallbacks. Body at least 18 px on the public site. No all-caps labels, no eyebrow above every heading, no numbered markers except the real sequence.
- Motion: see section 5.1.
- Remove the mobile sticky bar if it covers content or the consent notice; otherwise keep it above the safe area and hide it near the closing CTA.
- Do the same restyle for `/auth`: a clean two-column layout on large screens (short product statement on a `--sky-100` gradient panel, form on `--surface`), single column on phones. Keep every existing field and behaviour: sign in, sign up, patient/caregiver versus doctor, password show/hide, reset, rate-limit and error messages, with large inputs (52 px), visible labels, inline errors tied with `aria-describedby`, and the language switcher visible at the top.

---

## 5.1 Animation and scroll effects (owner request: make it feel alive and responsive)

Add polished motion to the **public site and `/auth`**, built with CSS first (`transition`, `@keyframes`, `animation-timeline: scroll()` or `view()` where supported) and a tiny `IntersectionObserver` fallback. Use the Motion library only if CSS cannot do it. Animate only `transform` and `opacity` (never width, height, top or left), so it stays at 60 fps on a low-end Android phone. Keep added JavaScript for motion under 8 KB gzipped.

**Buttons (all buttons, consistent):**
- Hover: background to `--accent-hover`, lift 1 to 2 px, soft red-tinted shadow, 150 to 200 ms ease-out. Press: scale 0.98 and `--accent-pressed`, 90 ms.
- Primary "Get started": a gentle arrow nudge to the right on hover, and a one-time soft shine sweep across the button when it first scrolls into view (once, not looping).
- Focus: the `--focus` ring animates in (outline offset 0 to 2 px, 120 ms). Loading state: the label fades and a small spinner appears, width does not change. Success: a brief check icon.
- Secondary and text links: underline grows from left to right on hover.
- Touch devices have no hover-only effects; use the pressed state instead.

**Scroll effects (public pages):**
- Sticky header: transparent over the hero, then a `--bg` fill with a thin `--line` border and slight shadow once the page scrolls 8 px. A thin `--sky` to `--sky-200` scroll-progress line under the header on long pages.
- Section reveal: elements fade in and rise 16 px, 450 ms, once, with a 60 ms stagger inside a group. Do this for headings, feature rows and screenshots, but **not** for every card and not repeatedly; reveal each element once.
- Hero: a slow, subtle parallax on the two-device image (at most 24 px of travel) and a soft `--sky` glow that moves slightly with scroll. Disable parallax on touch devices and when the viewport is under 768 px.
- Feature sections: the screenshot slides and scales from 0.97 to 1 as it enters; a coloured sky-blue accent line draws across the top of each section as it enters.
- Numbers or progress visuals only count up if they are real data; never animate invented statistics.
- The mobile menu sheet slides in from the right with a backdrop fade; accordion (FAQ) panels open with a height-safe transition.
- Page transitions: a quick 150 ms fade between routes, no blocking.

**Guardrails (not optional):**
- Respect `prefers-reduced-motion: reduce`: no parallax, no reveal movement (content simply appears), no shine, no scroll-linked animation; keep only instant colour changes and focus rings.
- No flashing or pulsing faster than 3 times per second anywhere. No auto-playing carousels. No scroll hijacking, no snap scrolling that traps the user, no animation that moves text while a person is reading it.
- **Inside the logged-in app (patient, caregiver, doctor), motion stays calm and minimal:** button press feedback, dialog and sheet transitions, and tab changes only. No parallax, no scroll reveals, no looping animations, because some users have dementia or vestibular sensitivity. SOS is never animated in a way that delays pressing it.
- Content must be fully readable and usable with JavaScript animation off. Animations must not cause layout shift (CLS 0.1 or less) and must not delay the largest contentful paint: the hero image and headline load immediately and animate only after first paint.
- Test with CPU throttled 4x on a mobile profile and report the frame behaviour honestly; if a effect drops frames, remove it.

---

## 5.2 Hero and page style reference (from the owner's reel; style only, never a copy)

The owner supplied a screenshot from a reel showing a website with these traits. I could only see one still frame, not the motion, so the animation list below is a proposal in the same spirit, not a copy of what that site does. **Do not copy that site's name, logo, wording, layout or code.** Take the feel only.

What the frame shows: a full-screen vertical gradient that goes from Sky Blue at the top into Cloudy White at the bottom; a very large, heavy, condensed headline centred in white at the top; a tiny one-line subtitle under it; a slim top bar with the logo on the left, small text navigation in the middle and one white button on the right; lots of empty space; and nothing else competing with the headline.

Build the Neurovia hero in that spirit:
- **Gradient:** full-bleed, top to bottom: `--sky-deep` at 0 percent, `--sky` (`#0099FF`) at 35 percent, `--sky-200` at 70 percent, `--bg` (`#FDFDFE`) at 100 percent, so the hero melts into the page with no hard edge. Section transitions further down reuse the same blue-to-white fade, not hard colour blocks.
- **Headline:** very large (clamp 44 to 112 px), weight 800, tight leading (0.95 to 1.05), centred on large screens, left-aligned on phones. Use a heavy condensed display face for Latin script (for example Barlow Condensed or Archivo Narrow, loaded with `next/font`) and the matching bold Noto face for Devanagari, Bengali, Meetei Mayek and Tamil, which have no condensed Latin-style variant. **Sentence case, not all caps**: all-caps is harder for older readers and does not exist in Indic scripts. Put a single `--display-case` token (`none` by default) in `tokens.css` so the owner can try uppercase for English only.
- **Contrast rule for this look:** white text is allowed only on the top part of the gradient (0 to 35 percent), only at 56 px or larger and bold (large text, 3:1), measured on the actual rendered pixels. A Playwright step samples the background colour behind every white headline and fails below 3:1. All smaller text sits on `--bg`, `--sky-50` or `--sky-100` in `--ink`. The subtitle is 20 px or larger in `--ink` (not white) placed on the lighter part of the gradient, or on a `--bg` panel.
- **Top bar:** logo left, 4 to 5 plain text links in the middle, language switcher and one button on the right. The button is a pill: Amber Red fill, white bold label (19 px or larger), as in section 1. Links stay normal-case text with a small animated underline. No parentheses decoration if it harms screen readers; if used, hide the brackets from assistive tech with `aria-hidden`.
- **Below the headline:** the two-device product view rises up through the gradient (the phone and the laptop partly overlapping the fade into white), so the page feels like one continuous scene.
- **Motion in this style (public site only, with the guardrails in 5.1):**
  1. Headline reveal: each line slides up from a mask (clip) with a 70 ms stagger on first paint, 600 ms, ease-out. The text is in the HTML from the start (no layout shift, indexable, readable with JavaScript off).
  2. The gradient is alive but slow: the blue slightly shifts position on scroll (the white fade moves up as the page scrolls), a few percent only.
  3. The top bar shrinks a little and gains a `--bg` fill after the hero is scrolled past.
  4. The product view lifts and scales from 0.96 to 1 as it enters, with a soft `--sky` glow behind it.
  5. Sections below fade in with the blue-to-white transition between them; accent lines draw in.
  6. The red pill button gets the hover, press and one-time shine effects from 5.1.
  7. A smooth route fade between pages.
- Everything else on the page stays quiet and spacious: one idea per screen, generous empty space, one filled red button per viewport.

---

## 6. Fix all bugs and issues (strictly)

Fix each of these and list it in the report with the file and the proof it is fixed.

1. **Plan prices are wrong on the branch.** `lib/pricing.ts` shows Lite 2/4 and Pro 3/6 rupees, which came from the phase-6 fix branch; `main` had Lite 199 and 1,999 per year and Pro 599 and 5,999 per year. Restore the `main` values for Lite and Pro. For the Normal plan keep the value found on `main`. Update `tests/pricing.test.mjs`, the pricing page, the inventory file and any text that quotes prices. Do not touch payment verification logic. Add a test that fails if any paid plan price is under 50.
2. **Contrast failures** from the last redesign (red button 4.39:1, `#0099FF` 2.95:1): replaced by the tokens above. Confirm with the contrast script.
3. **Hard-coded colours** throughout `(marketing)` files and the dashboard: converted to tokens (section 1).
4. **Logged-in `/` behaviour.** `/` used to render the whole app. Verify and fix: a logged-out visitor sees the public home page; a logged-in user opening `/` is routed to `/dashboard`; Capacitor deep links and the PWA start URL still open the right screen. Add a Playwright test for all three.
5. **Content cut during the move.** `/overview` went from 500 to 174 lines and `/pricing` from 820 to 502. Compare against `main` (`git diff main -- app/overview app/pricing`), restore any feature, FAQ item, plan detail or comparison row that was lost, and list what you restored.
6. **Capacitor:** `capacitor.config.ts` must point to the real production URL (https), `cleartext: false`, and restrict `allowNavigation` to the app domain. Update status-bar and splash colours to the tokens.
7. **Service worker** (`public/sw.js`): bump the cache version so old palettes are not served; make sure it never caches HTML, API or auth routes.
8. **Duplicate font loading and conflicting inline style blocks** in `app/layout.tsx` and leftover legacy CSS: remove dead rules, load fonts only through `next/font`.
9. **Console errors and warnings:** run every route and fix all React warnings, hydration mismatches, missing keys, 404 asset requests and CSP violations. Paste the console output before and after.
10. **Database advisories (migration files only, not applied):** write one migration `supabase/migrations/<timestamp>_advisor_fixes.sql` that (a) replaces `auth.uid()` and `current_setting()` calls in the RLS policies on `caregiver_burnout_assessments`, `speech_analysis_logs`, `payments` and `subscriptions` with `(select auth.uid())` form, (b) adds indexes for the four unindexed foreign keys (`reminder_history.actor_id`, `reminder_history.reminder_id`, `storage_cleanup.user_id`, `subscriptions.payment_id`), (c) drops one of the two identical indexes on `family_members`, (d) merges the two SELECT policies on `patient_cognitive_baselines`. Each statement needs a short comment. Do not apply it.
11. **Migration history mismatch:** the live database has only `20260912175927` recorded although the repo has three later migrations whose tables exist. Write `docs/migration-reconciliation.md` explaining how to mark them as applied safely, without running anything.
12. **Manual items for the owner** (write them in `docs/launch-manual-steps.md`, do not attempt them): set `RAZORPAY_WEBHOOK_SECRET`; set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (without them rate limiting runs in memory and is weak on Vercel); use Razorpay **test** keys for Preview and Development environments; enable leaked-password protection in Supabase Auth; confirm the Normal plan price; custom domain.
13. Run `npm run typecheck`, `lint`, all tests and `next build`. Fix every failure. Paste the summary lines.

---

## 7. Accessibility floor (never traded for looks)

Body 16 px minimum (18 px public and patient screens); contrast 4.5:1 text and 3:1 controls; tap targets 48 px; visible focus ring (2 px `--focus`, offset 2 px) on every interactive element; skip link; works at 320 px and 200 percent zoom; reduced-motion respected; every image has meaningful alt text or `alt=""`; every icon-only button has an `aria-label`; forms have visible labels and `aria-describedby` errors; page language set per selection. The patient-facing screens stay simple: one main action per screen and SOS always reachable.

---

## 8. Responsive: every device and shape

Design from the smallest screen up. Fluid layout (`clamp()`, grid, flex, container queries), `dvh` instead of `vh`, safe-area insets, `aspect-ratio` for images. Cover 320 to 360 px phones, 390 to 430 px phones, phones in landscape (short height), foldables (about 700 to 900 px), iPad portrait and landscape including split view, laptops 1280 to 1440 px, 1920 px desktops and 2560 px ultrawide (content centred, max width about 1240 px on public pages). Navigation by space: bottom bar on phones, rail on tablets, sidebar on laptops (logged-in app). Touch targets and hover/focus states appropriate to each input type. No horizontal scroll anywhere.

---

## 9. Verify, then show the owner

Capture screenshots at 2x with Playwright, using a staging or local account with fake data only, at **390, 768, 1280 and 1920 px**, for: Home (full page), How it works, Pricing, Contact, Privacy, Terms, Refund, 404, `/auth` (sign in, sign up, doctor, reset, an error state), and the dashboard in patient, caregiver and doctor modes (Today, Activities, Memories, Safety, Care circle, Billing, Settings, a game, a dialog, the locked-plan tile state). Repeat Home, `/auth` and the dashboard Today screen in **Hindi, Assamese and Bengali** to prove the language switch and the layout with longer text. Save to `docs/review-screenshots/`.

Run and paste raw output of: colour grep (zero old colours), `check-colors`, `check-contrast`, `check-layout` (overlap, overflow, clipping, tap target, font size), `check-i18n`, axe on every route and tab, Lighthouse mobile for `/`, `/pricing`, `/auth` (targets: performance 85+, accessibility 95+, LCP 2.5 s or less, CLS 0.1 or less), link check, typecheck, lint, tests, build, console errors.

Then **start the dev server on localhost and stop for review**. Do not push. Tell the owner which URLs to open: `/`, `/overview`, `/pricing`, `/auth`, `/dashboard`. Only after the owner approves, push the branch `design/global-refresh` (not `main`) and open a pull request.

---

## 10. Final report (plain, evidence only)

1. What changed, by area, with file names.
2. **Feature check:** the updated inventory with pass or fail per item, plus a table of everything moved (old place, new place, reason) and everything added.
3. Proof the old palette is gone (grep output) and the new tokens in use (contrast results).
4. Proof of the layout fix (overlap script before and after, screenshots of the dashboard Today screen before and after).
5. Language coverage per language (keys translated, keys marked needs review) and the hard-coded English that remains, if any.
6. Bugs fixed with proof, and bugs found but not fixed with the reason.
7. What was actually tested, what was not, and what needs a human: prices confirmed, Razorpay test keys, webhook secret, Upstash, Supabase password protection and migration, legal review, human translations, domain.
8. Suggested but not done: multi-currency payments, anything else that would add or remove a feature.
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-23T15:42:11+05:30.

The user's current state is as follows:
Active Document: user is viewing tab browser__1795427839040_4 (http://localhost:3000/, "Neurovia — Cognitive Care Platform | Neurovia") (LANGUAGE_UNSPECIFIED)

The user has uploaded 1 image(s):
- /Users/amberkumartiwary/.gemini/antigravity/brain/67b75553-9ce9-46e1-bfaf-da1c72308cca/.user_uploaded/media_1795427904410_23cbaa18.jpg
You can embed this image in an artifact if you need the USER to review it.
</ADDITIONAL_METADATA>