# Verse of the Day (web): developer handoff

This is the build spec for the Verse of the Day redesign prototype. It is written for a web engineer and their coding agent. **Agents: read the whole file before writing code.** The tables are the values to implement, and "Rules" are behaviors to reproduce exactly.

- **Prototype (source of truth for anything not covered here):** `index.html` next to this file. It is a single static page with no build step: all CSS is in one `<style>`, all JS is in one `<script>`, and the data is `days.json`.
- **Live preview:** `/web/` on the `votd-web-prototype` Vercel deployment. Add `?layout=editorial&theme=dark&date=YYYY-MM-DD` to load an exact view.
- **This spec:** `/web/developers.md` (raw markdown, for agents) and `/web/developers.html` (rendered, for people).
- **Production target:** bible.com (Next.js + Tailwind). Map the values below to bible.com tokens where one exists; the "Design system" section gives the mapping.

---

## 1. Layouts

There are four layouts. **Editorial is the lead direction.** The others are alternates kept for comparison.

| Key (`?layout=`) | Name in UI | Class on `<html>` | Summary |
|---|---|---|---|
| `editorial` | Editorial | `layout-split layout-editorial` | A magazine story. Centered serif masthead, full-bleed cover art, then a two-column story grid: a metadata column and a text column. |
| `gallery` | Gallery | `layout-split layout-gallery` | A band colored from the art. The verse column sits beside the framed art, and the art has a thumbnail strip. Built on a strict 4px baseline grid. |
| `stacked` | Stacked | (none) | The original bible.com-style column. |
| `full` | Full | `layout-split layout-full` | The art fills the hero and the verse sits over it. |

Other `<html>` classes:
- `theme-light` / `panel-light`: light theme.
- `gal-over`: Gallery "On art" variant.
- `tidy3`: type hierarchy, always on.
- `pip-on`, `pip-docked`, `theater-on`: video states.
- `data-band="solid|strata|haze"`: Gallery band texture.

---

## 2. Design system

### 2.1 Fonts

| Role | Family | Source | Weights |
|---|---|---|---|
| Sans (UI, body, labels) | `aktiv-grotesk` | Adobe Fonts kit `https://use.typekit.net/wfn2tts.css` (bible.com's own kit) | **400, 500, 700 only** |
| Serif (verse, scripture, masthead) | `Source Serif 4` | Google Fonts, variable: `ital,opsz,wght@0,8..60,400..700;1,8..60,400..700` | 400–700, optical sizing on |

```css
--font-sans: "aktiv-grotesk", "Inter", -apple-system, "Helvetica Neue", Arial, sans-serif;
--font-serif: "Source Serif 4", Georgia, "Times New Roman", serif;
```

- Inter is a fallback only, for when the kit fails to load.
- **Weight 600:** some rules in the prototype ask for 600, and Aktiv renders them at 700. When porting, use **700**, or **500** where the text should be quieter (subheads), because the kit has no 600.
- Font features: `font-variant-numeric: tabular-nums` on every count, date and reference. LORD in scripture is `<span class="sc">` with `font-variant-caps: small-caps; letter-spacing: .03em`.
- Text wrapping:
  - `text-wrap: balance` on headings, subheads and plan names.
  - `text-wrap: pretty` on body paragraphs, the verse, prayer and comments.
  - Every verse also gets a non-breaking space between its last two words, so it never ends on a one-word line (`noWidow()`).

### 2.2 Baselines (measured)

These are the baseline positions of the two fonts:

| Font | Baseline position, from the line box's vertical center |
|---|---|
| Source Serif 4 | `+0.350em` |
| aktiv-grotesk | `+0.355em` |

So for any style: `baseline = lineHeight / 2 + k × fontSize`. The baseline grid (§4) uses this.

### 2.3 Color tokens (dark is the default)

```css
--canvas: #121212;            --surface-primary: #232121;   --surface-elevated: #232121;  --surface-secondary: #353333;
--text-primary: #ffffff;      --text-secondary: #bfbdbd;    --text-tertiary: #828080;
--border-subtle: rgba(255,255,255,.15);   --border-default: rgba(254,254,254,.25);   --active-selected: rgba(255,255,255,.15);
--btn-contrast-fill: #ffffff; --btn-contrast-text: #121212; --brand-red: #ff3d4d;
--radius-8: 8px; --radius-12: 12px; --radius-32: 32px;
```

Light theme overrides (`html.theme-light`). **Light mode is plain white: no tan panels.**

```css
--canvas: #ffffff; --surface-primary: #f5f3f3; --surface-elevated: #ffffff; --surface-secondary: #e9e7e7;
--text-primary: #121212; --text-secondary: #5f5d5d; --text-tertiary: #8c8a8a;
--border-subtle: rgba(18,18,18,.12); --border-default: rgba(18,18,18,.22); --active-selected: rgba(18,18,18,.07);
--btn-contrast-fill: #121212; --btn-contrast-text: #ffffff;
```

Anything that sits on an image keeps white ink in both themes: the video card, the Full overlay, the art buttons, and the On-art lockup.

Editorial uses its own ink tokens:

| Token | Dark | Light |
|---|---|---|
| `--ed-paper` | `#121212` | `#ffffff` |
| `--ed-ink` | `#f2efe9` | `#171615` |
| `--ed-ink2` | `rgba(242,239,233,.62)` | `rgba(23,22,21,.6)` |
| `--ed-line` | `rgba(242,239,233,.16)` | `rgba(23,22,21,.16)` |

**Day palette (Gallery, Stacked, Full).** Each day's art carries a theme computed offline from the image by `tools/palette.mjs`. Gallery uses `galleryDark` for the dark band (the image's darkest color) and `galleryLight` for the light band (its lightest). The keys are listed under `theme` in §9. The page applies them as `--t-*` custom properties on `.split`. Editorial does not use the day palette.

### 2.4 Spacing, page gutter and breakpoints (aligned to bible.com)

| Token | Value | bible.com equivalent |
|---|---|---|
| `--page-x` (page gutter, left and right) | `24px` below 640px, `40px` from 640px | `px-6 md:px-10` (md = 640px) |
| Top bar height | `72px` | `--spacing-topbar: 72px` |
| Side nav width | `220px` open, `64px` collapsed, hidden ≤900px | `--rail-w: 220px / 64px / 0` |
| Section gap (page column) | `64px` | |
| Bottom padding after the last section | `64px` | |

- **Rule:** every content column's outer edge equals `--page-x`, measured from the main area (after the side nav). The top bar, hero text, story and footer all share that edge.
- **Rule:** compute column widths from `100cqi` of the page container (`.stage` is `container-type: inline-size`). Never use `100vw`, which counts the scrollbar and the side nav and skews the gutter by about 7px.
- Breakpoints used: 520, 600, 640 (gutter), 900 (side nav hides; Editorial and Gallery go to one column), 1100, 1180 (Stacked and Full hero). bible.com's own are md 640 and lg 992. Porting to bible.com breakpoints is an open item (§12).

---

## 3. Editorial: the lead layout

### 3.1 Grid

The hero, verse and metadata sit on one CSS grid with named lines:

```css
--ed-meta: 200px;  --ed-gap: 56px;  --ed-text: 600px;
--ed-w: calc(var(--ed-meta) + var(--ed-gap) + var(--ed-text));   /* 856px story width */

.split {
  grid-template-columns:
    var(--page-x) [wide-start] 1fr [meta-start] minmax(0, var(--ed-meta)) [meta-end]
    var(--ed-gap) [text-start] minmax(0, var(--ed-text)) [text-end] 1fr [wide-end] var(--page-x);
  padding: 72px 0 96px;   /* desktop; 40px on top at ≤900px */
  margin-top: 72px;       /* under the fixed top bar */
}
```

- **Meta column (200px):** small labels over values: Reference, the speaker poster, plan facts.
- **Text column (600px):** the verse (standfirst), the devotional and sections.
- The story below the hero (`.col`) is `width: min(var(--ed-w), 100cqi - 2 × var(--page-x))`, centered, so it lines up with the meta and text lines above.
- At ≤900px it becomes one column: `var(--page-x) [wide meta text] 1fr var(--page-x)`.

### 3.2 Hero, top to bottom (desktop ≥901px)

1. **Masthead:** "Verse of the Day" centered across `meta-start / text-end`. Source Serif 4, 400, `clamp(32px, 3.4vw, 48px)`, line-height 1.2, letter-spacing −.025em. The date sits under it: Aktiv 400, `clamp(14px, 1.1vw, 17px)`, line-height 1.4, `--ed-ink2`, margin-top 10px, long form ("Friday, December 11"). The block has 56px below it.
2. **Cover art:** full bleed, edge to edge of the main area (`grid-column: 1 / -1`), with no gutter.
   - Height `clamp(320px, 34vw, 54vh)`, `object-fit: cover`, focal point `center 40%`, 72px below.
   - Source: the day's textless background (§9 `bg`), or the team's saved pick (§10).
3. **Speaker poster:** sits in the meta column and **overlaps the bottom of the cover** by `72px + 160px` (`margin-top: calc(-72px - var(--ed-hang, 160px))`, `z-index: 3`).
   - 9:16, full meta width, `max-height: 62vh`, radius 10px, shadow `0 18px 40px rgba(0,0,0,.35)`.
   - A 44px white play disc sits bottom-left at 14px.
   - Under it: the label "Watch" (11/16, 500, `--ed-ink2`) and the speaker or partner name (15/22, 500).
   - It fades out while the video plays in the hero, keeping its space.
4. **Verse (standfirst):** text column, row 3. Source Serif 4, 400, `clamp(24px, 2.05vw × s, 30px × s)`, line-height 1.3, letter-spacing −.012em, margin-top −6px. `s` = `--vs`, set by verse length (§7.1).
5. **Reference:** under the verse in the text column, 20px gap. The label "Reference" (11/16, 500, `--ed-ink2`) sits over "Philippians 2:13 · NIV" (15/22, 500; the "· NIV" is `--ed-ink2`).
6. **Actions:** on the same row as the reference, right-aligned (`justify-self: end`, margin-top 22px). Three icon-only circles (like, comment, share): 34px, 1px `--ed-line` border, 16px icons, 8px gap.
7. **Comments preview:** in the text column, 28px below.
   - A hairline on top (`--border-subtle`) with 20px padding, then the link "26.1K Global Comments ›" (13px, 500, secondary).
   - Then one comment: 32px avatar, name 13px/500, time 11px, text 15px / 1.45 at 80% ink.

### 3.3 Phones (≤900px)

The grid becomes one column, in this order:
1. Masthead (32px bottom margin).
2. Cover: **3:2, max-height 52vh**, full bleed, 40px below.
3. Verse (24px below): full column width with `text-wrap: pretty` (not balance), Source Serif 4 at `max(24px, clamp(26px, 6.6vw, 34px) × s)`, line-height 1.24, −.015em.
4. Reference.
5. Speaker poster: no longer overlapping. 72×128px, radius 8px, 16px gap; the name is 17/24.
6. Actions.
7. Comments.

All text sits at `--page-x` (24px below 640px).

### 3.4 The story (devotional) below the hero

`.sec.devo` is indented to the text column (`padding-left: calc(var(--ed-meta) + var(--ed-gap))`). The meta column is left empty for the pull quote.

| Element | Spec |
|---|---|
| Eyebrow ("Devotional") | Aktiv 11/16, 500, `--ed-ink2`; 8px above the title |
| Title | Aktiv `clamp(28px, 2.4vw, 36px)`, 700 (600 in the prototype, see §2.1), line-height 1.12, −.028em; 28px below the head |
| Body | Aktiv 17/26, 400, −.006em, `--ed-ink`; paragraph spacing 14px; last child margin 0 (§3.5) |
| Subhead (`p.dv-h`) | Aktiv 13/20, 700 (600 in the prototype); margin `32px 0 6px` (`20px` when it follows another subhead; 0 when first) |
| Scripture block (`p.dv-scr`) | Source Serif 4 18px, −.003em; 20px left padding; 1px `--ed-line` left rule; margin-bottom 18px. Reference label above it: Aktiv 12/16, 500, `--ed-ink2`, tabular, 4px below |
| Links | Inherit color, 1px underline, offset 3px |
| Verse images row (`.dv-pair`) | Bleeds left across the meta column (`margin-left: −(meta + gap)`), `repeat(n, 1fr)`, gap 16px, 40px above and below, square images, no radius. A share button (36px) shows on hover, and always on touch. Click opens the lightbox (§7.6) |
| Pull quote (`.dv-pull`) | Meta column, `position: absolute; left: 0; width: 200px`. Aktiv 22/28, 500, −.02em, hanging punctuation (`text-indent: −.4em`). **Its last line sits on the story's last line (§3.5).** On phones: static, 24/30, 32px margin |

**Sections after the story** (Share Your Faith, Prayer). These are `.xcard` rows on the same grid:
- Columns `200px | 1fr`, gap 56px, `align-items: baseline`.
- A 1px `--ed-line` rule on top, then 32px padding.
- Label: 11/16, 500, `--ed-ink2`.
- Text: Aktiv 22/30, 500, −.018em.

Editorial hides two sections:
- The Scripture card, because the verse already leads the story.
- The separate "share image" wall, because the images live in the story.

**Get the App** (QR strip): 72px margin, a 1px top rule, then 120px padding (40px and 72px at ≤900px). The QR code is static, with no shine or sparkle animation.

### 3.5 Rules: the pull quote's baseline

- The story section ends on its last line of text: `.dv-body > :last-child { margin-bottom: 0 }`.
- JS (`pullClash()` in the prototype) then sets the quote's `bottom` so that **the bottom of its last glyph equals the bottom of the story's last glyph.** The target is the last body paragraph, or the plan card's name when a plan card shows.
  - Formula: `bottom = (quoteBox.bottom − quoteLastGlyph.bottom) + (section.bottom − targetLastGlyph.bottom)`.
  - Measure glyph bottoms with a `Range` over the last non-space character.
- Run it on insert, on resize, and on `document.fonts.ready`.
- If the quote would collide with the image row (top < images.bottom + 40px), hide it (class `clash`).

### 3.6 More devotionals (partner plans): mock

bible.com runs a partner plan's devotional after the day's story (today: World Vision, "Put Your Faith Into Action", Day 1). Build it as a **list** (`.xdevos` > `.xdv`), one item per partner devotional. Items are 72px apart (56px on phones). Each item has two columns, `200px | 1fr`, gap 56px, and a 1px top rule with 32px padding.

- **Meta column (sticky, `top: 104px`):**
  - The label "Devotional".
  - Partner logo (32px circle) and name (15/20, 500).
  - Plan cover at 16:9 with the plan name (15/20, 500), then "6-day plan · Day 1" (13/18, `--ed-ink2`).
  - A "Start Plan" pill: 40px tall, 20px radius, `--ed-ink` fill, `--ed-paper` text, 14px/700.
- **Text column:**
  - The partner photo at 16:9, 28px below.
  - The day title: same style as the story title, 700.
  - The body: same type as the story.
- **Collapsed by default:** the body is cut at `max-height: 300px` with a 120px fade to `--ed-paper`. The "Continue reading ⌄" button (14px/700) expands it in place and becomes "Show less". Collapsing scrolls back to the item's top if it is above the viewport.
- **Phones:**
  - The meta column becomes one row: logo and name on the left, Start Plan on the right.
  - The cover goes edge to edge (negative `--page-x` margins).
  - A closing plan card shows under the text: 72px square thumbnail, label "From Day 1 of the Plan", name 17/22.
- **Data:** the plan view and plan day from the reading-plans API (§9). The prototype content is static (plan 75965, day 1).

---

## 4. Gallery: the 4px baseline grid

Every line box and vertical gap in the Gallery verse column is a multiple of `--bl: 4px`, and every baseline lands on the grid. This is measured: all styles sit at 0.0px off the grid, the comments link at 0.5px (button text snaps to whole pixels), and the verse within 0.3px.

**Rules:**
1. Line heights are multiples of 4: eyebrow 16, reference 20, comment name and meta 16, comment text 20, Watch label 16, speaker 24, caption 16.
2. Gaps are multiples of 4: eyebrow → verse 12, verse → reference 16, reference → actions 32, actions → comments 28, and 19px padding on comments plus a 1px rule (= 20).
3. The verse's line height is snapped to the grid: `--vlh: round(nearest, 1.26em, 4px)`.
4. Baseline nudge for the serif verse, valid at any fluid size: `top: calc(round(nearest, var(--vlh)/2 + .35em, 4px) − var(--vlh)/2 − .35em)`. The `.35em` is Source Serif 4's baseline constant (§2.2).
5. The art height is snapped down to the grid: `height: round(down, min((100cqi − 64px) × .632, (100vh − 220px) × .75) × 4/3, 4px)`. On phones: `round(down, 100cqi × 4/3, 4px)`, or a square `round(down, 100cqi, 4px)` at ≤600px.
6. The caption row is 40px: 34px thumbnails + 3px padding.
7. Aktiv styles need no baseline nudge at 13/16, 15/20 or 14/20. Earlier half-pixel nudges were tuned for Inter and were removed when the sans changed to Aktiv.

**Other Gallery specs:**
- Grid: `minmax(0,1fr) | min((100% − 64px) × .632, (100vh − 220px) × .75)`, column gap 64px.
- Band padding: `56px var(--g-edge) 76px`, where `--g-edge: max(var(--page-x), (100% − var(--g-wrap)) / 2)` and `--g-wrap: clamp(880px, 100vw − side − 2 × page-x, 1600px)`.
- Verse: Source Serif 4, `clamp(18px, 1.75vw × s, 30px × s)`, max-width 24em.
- Art: 3:4, radius 2px, shadow `0 18px 50px rgba(0,0,0,.22)`.
- Art strip: square thumbnails (34px, radius 5px, 50% opacity, 100% when active). The active one draws a ring around its edge over 7s, then advances. Hovering pauses it. **The "Beside" variant leads with the verse images and hides the textless art. "On art" keeps it, because the verse lockup sits on it.**
- Watch block: 72×128 poster, label 16px line, speaker 14px/24 (600 in the prototype → 700).
- Band texture (`data-band`):
  - Solid.
  - Strata: one vertical slice of the art stretched to 4000% and blurred 18px.
  - Haze: the art blurred 70px.
  - All three get the band color washed over them (86%, 72% and 48% across) and film grain at 22% opacity with overlay blending.
- Side column (container ≥1120px): prayer at the top and the verse at the bottom, as pull quotes beside the story.

---

## 5. Stacked and Full (alternates)

- **Stacked:** the original column. Width `min(clamp(900px, 72vw, 1400px), 100cqi − 2 × page-x)`; type is set by `tidy3`.
- **Full:** the art fills a hero of `clamp(560px, 100vh − 72px, 900px)`. Overlay text is left-aligned to the column (`--full-pad: max(page-x, (100% − var(--wrap))/2)`), with a 480px verse measure and comments pinned to the right.

Treat both as reference only.

---

## 6. Shared components

| Component | Spec |
|---|---|
| Top bar | Fixed, 72px tall, padding `16px var(--page-x)`. Search (max 320px, 40px tall, radius 20px, `--surface-primary`), "Get The App" (hidden ≤520px), the day picker, a 40px avatar |
| Side nav | 220px (`--surface-primary`); collapses to 64px; hidden ≤900px. Items 40px tall, radius 12px, 13px/500 |
| Phone and tablet header (≤900px) | bible.com's header: logo left, then search (folds to an icon below 600px and takes the whole bar when tapped), the day picker icon, Bible and language (hidden below 600 and 720px), the menu button, then the avatar |
| Menu drawer (≤900px) | The side nav becomes a drawer that **slides in from the right**, as on bible.com. `width: min(300px, 84vw)`, full height, `--surface-primary`, shadow `0 0 40px rgba(0,0,0,.35)`, `transform: translateX(102%)` → `none` over .3s `cubic-bezier(.3,.7,.2,1)`. A scrim (`rgba(0,0,0,.5)`) fades in behind it; tapping the scrim, a nav item or Esc closes it; the page doesn't scroll while it's open |
| Video card | 9:16; height set by `--vh` per context. Controls, captions, a creator row and a menu |
| Comments panel | Modal, `min(560px, 100vw − 32px) × min(760px, 100vh − 64px)`, radius 24px |
| Toast | Bottom center, white pill, 13px/700, slides in over .25s |

---

## 7. Behavior rules

### 7.1 Verse length scale

`--vs` scales the verse size by text length:

| Characters | Scale |
|---|---|
| under 80 | 1.15 |
| under 140 | 1 |
| under 200 | .86 |
| under 280 | .75 |
| otherwise | .64 |

### 7.2 Devotional text parsing (`paras()`)

Split the text on blank lines, then classify each paragraph:
1. A markdown heading (`# …`) → subhead.
2. 40 characters or fewer, one line, ending in `:` → subhead, with the colon dropped ("Reflection:").
3. 40 characters or fewer, one line, ending in `. . .`, `...` or `…` → subhead, with the dots dropped ("Prayer . . .").
4. Exactly "Prayer", "Pause to Pray" or "Let's Pray" (optionally `**bold**`) → subhead.
5. Starts with a scripture citation ("Isaiah 43:18–19 (NIV) – …") → scripture block with a reference label.
6. Anything else → paragraph. Markdown links become `<a target=_blank>`. Single newlines become `<br>`.

### 7.3 Story extras (`storyExtras()`)

Candidates are paragraphs over 120 characters that are not subheads and contain no bold or italic.

- **Pull quote:**
  - Pick sentences of 50–130 characters from candidate paragraphs after the first.
  - Take the middle one of that pool.
  - Insert the quote two paragraphs after its source.
  - Never insert it between a subhead and its paragraph: step back over subheads.
- **Image row** (the day's verse images, 2–4):
  - Needs at least 3 candidate paragraphs.
  - Insert at about 60% of the story, never before the third paragraph, stepping back over subheads.
  - **Never after the prayer:** if that spot falls after a Prayer, Pause to Pray or Let's Pray subhead, insert it just before that subhead.

### 7.4 Prayer

Use the day's prayer when the data has one. Otherwise take it from the devotional:
- Find a Prayer, Pause to Pray or Let's Pray section.
- Accept it only if it ends in "Amen" or addresses God.

### 7.5 Day change

- Text elements with the class `.day-swap` fade out over 180ms, swap, then fade in. The art crossfades.
- The URL is kept in sync: `?layout=&theme=&verse=&band=&date=`.
- Arrow keys step through days.

### 7.6 Video theater and image lightbox

This is Editorial on desktop.
- Tapping the poster animates the video card up into a centered theater (FLIP, Web Animations API, 520ms open / 380ms close, `cubic-bezier(.2,.8,.2,1)`) over a backdrop of `rgba(8,8,8,.88)` with a 20px blur. Player height is `min(100vh − 48px, 92vw × 16/9)`.
- Scrolling more than 24px docks the playing video into a corner mini player (`#pip`, bottom-right 24px, 18px radius). "Back" reopens the theater.
- Verse images open in the same theater: `min(84vh, 88vw)` square, with prev/next (48px), a count and a share button.

### 7.7 Motion

- Layout transitions: `.5s cubic-bezier(.3,.7,.2,1)`.
- Hovers: .15–.2s.
- The mini player enters over .35s with `cubic-bezier(.2,.8,.2,1)`.
- App Store rating stars: they fill one by one the first time the rating is at least 60% in view, then stay filled. They play once per page load and do not replay when scrolled back into view.
- Respect `prefers-reduced-motion`: no animations or transitions.

---

## 8. URL and stored state

| URL param | Values | Stored key (`localStorage`) |
|---|---|---|
| `layout` | `editorial` \| `gallery` \| `stacked` \| `full` | `votd-layout` |
| `theme` | `dark` \| `light` | `votd-theme` |
| `verse` | `beside` \| `over` (Gallery) | `votd-galtext` |
| `band` | `solid` \| `strata` \| `haze` (Gallery) | `votd-band-v2` |
| `date` | `YYYY-MM-DD` (also read from `#YYYY-MM-DD`) | none |

---

## 9. Data (`days.json`)

`days.json` is an array of days. It is built by `tools/fetch-days.mjs` (`node tools/fetch-days.mjs ../days.json`), and `tools/add-bgs.mjs` adds the alternate backgrounds.

```jsonc
{
  "date": "2026-12-11", "usfm": "PHP.2.13", "ref": "Philippians 2:13", "chapter": "Philippians 2",
  "text": "for it is God who works in you…",        // NIV, plain text
  "imageId": 63511,                                 // official VOTD image
  "bg": "https://imageproxy.youversionapi.com/1449x2576/…",   // textless hero art (portrait 9:16)
  "theme": { "panelDark", "accentDark", "panelLight", "inkLight", "accentLight", "galleryDark", "galleryAccentDark", "galleryLight", "galleryInk", "galleryAccent", "barDark", "barAccent" },
  "bgs": [ { "url": "…", "theme": {…}, "official": true }, { "id": 91927, "url": "…", "theme": {…} } ],   // alternates, official first, max 8
  "images": [ { "id", "square": "800x800", "tile": "240x240", "phone": "640x1138|null", "blur": "blur25,400x400" } ],
  "video": { "id", "title", "description", "runtime", "webm", "hls", "preview", "poster", "speaker": { "name", "logo" } },
  "devotional": { "title", "fromPlan", "fromVerse", "blocks": [ { "header_text", "body_text" } ] },
  "plan": { "id", "day", "name", "cover", "url", "publisher": { "name", "logo" } },
  "prayer": "…"                                     // when the lesson has one
}
```

Sources (YouVersion APIs):

| Data | Endpoint |
|---|---|
| VOTD calendar | `moments.youversionapi.com/3.1/votd.json` |
| Verse text | bible API (NIV, version 111) |
| Day's lesson (bg, video, devotional, prayer, plan) | `stories.youversionapi.com/4.0/lessons?status=live&live_date=…`, then `/modules?lesson=` |
| Lesson image | `images.youversionapi.com/3.2/view.json?id=` |
| Alternate textless backgrounds | `images.youversionapi.com/3.2/items.json?category=prerendered_bg&usfm[]=` |
| Verse images | `images.youversionapi.com/3.2/items.json?category=prerendered&usfm[]=` (NIV) |
| Video | `videos.youversionapi.com/5.0/videos/{id}` |
| Plan, plan day | `reading-plans.youversionapi.com/3.1/view.json?id=` and `references.json?id=&day=` |
| Partner or speaker | `content.youversionapi.com/4.0/content/{VIDEOS\|PLANS}/{id}/relationships`, then `organizations.youversionapi.com/4.0/organizations/{id}` |

Lessons are published only about 5 days ahead. Prayer and lesson art for later days are missing until then. This is a data limit, not a bug.

---

## 10. Hero background picks (shared)

- Each day has 1–16 textless backgrounds for its verse, usually 2.
- In the prototype's day picker, **Hero image** shows them all. Click one to preview it, then press **Save for everyone**.
- The red dot marks the saved image.

API (Express route in `server.js`, stored as one JSON file in Vercel Blob, store `votd-picks`):

```http
GET  /api/bg-picks              → 200 { "YYYY-MM-DD": "https://imageproxy.youversionapi.com/…" }
POST /api/bg-picks {date, url}  → 200 (all picks)  ·  400 if date isn't YYYY-MM-DD or url isn't imageproxy.youversionapi.com
```

To apply a pick: when a day loads, if `picks[date]` matches one of `day.bgs[].url`, use that `url` as `bg` and its `theme` as `theme`.

**For production:** replace this with a CMS field on the VOTD entry (for example a background image ID). Use the official lesson image when the field is empty.

---

## 11. Accessibility

- Every icon button has an `aria-label`.
- The day picker is a `role="dialog"`. Hero image thumbnails are a `radiogroup` with `aria-checked`.
- Continue reading sets `aria-expanded` and `aria-controls`.
- Focus: `outline: 2px solid` in the current ink with a 2px offset.
- The pull quote is `aria-hidden`, because it repeats body text.
- Text over art meets contrast through the shade gradients: Full `rgba(0,0,0,.62)` → 0; On art `.8 → 0`.

---

## 12. Open items and known gaps against bible.com

1. **Column width:** bible.com's VOTD content caps at 900px, and its `container-xl` is about 1200px. Stacked grows to 1400px and the Gallery band to 1600px. Editorial's story is 856px, which fits.
2. **Weight 600:** use 700 or 500 when porting (§2.1).
3. **Breakpoints:** the prototype uses 600/900/1100/1180, and bible.com uses md 640 / lg 992. Gutters already follow 640.
4. **Serif:** bible.com uses Untitled Serif for scripture. This design deliberately uses Source Serif 4.
5. **Portrait art in a wide hero:** the backgrounds are 9:16. The Editorial cover crops a horizontal band (focal point `center 40%`). Consider a per-image focal point in the CMS.
6. **Partner devotionals:** the content is mocked. The data script does not yet fetch the day's partner plans.

---

_Generated from the prototype source and measured in the browser. Where this file and `index.html` disagree, `index.html` wins. Tell the designer so this file can be fixed._
