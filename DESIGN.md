---
name: TabuTR
description: Calm, matte, high-legibility single-device Turkish party game arena for Tabu, Sessiz Sinema, and Kukla.
colors:
  arena-cobalt: "#2563eb"
  arena-cobalt-deep: "#1d4ed8"
  arena-cobalt-tint: "#eff6ff"
  buzzer-crimson: "#e11d48"
  buzzer-crimson-deep: "#be123c"
  buzzer-crimson-tint: "#fff1f2"
  score-emerald: "#15803d"
  golden-amber: "#b45309"
  mystery-violet: "#7c3aed"
  slate-ink: "#0f172a"
  slate-secondary: "#334155"
  slate-muted: "#64748b"
  paper-canvas: "#f7f9fc"
  card-white: "#ffffff"
  hairline-light: "rgba(15, 23, 42, 0.08)"
  midnight-stage: "#0e1930"
  night-card: "#162442"
  night-control: "#1f3156"
  night-ink: "#f1f5f9"
  night-muted: "#94a9c9"
  hairline-dark: "rgba(148, 184, 236, 0.16)"
  focus-sky: "#93c5fd"
typography:
  display:
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(3rem, 13vw, 4.4rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.75rem, 7.6vw, 2.45rem)"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.01em"
  timer-score:
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "2.35rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0em"
    fontFeature: '"tnum"'
  title:
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
  body:
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
  mono-code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
rounded:
  sm: "10px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-play:
    backgroundColor: "{colors.arena-cobalt}"
    textColor: "{colors.card-white}"
    rounded: "14px"
    padding: "12px 26px"
    height: "56px"
  button-primary:
    backgroundColor: "{colors.slate-ink}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: "46px"
  button-secondary:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
    height: "46px"
  button-correct:
    backgroundColor: "{colors.score-emerald}"
    textColor: "{colors.card-white}"
    rounded: "14px"
    padding: "10px 18px"
    height: "68px"
  button-taboo:
    backgroundColor: "{colors.buzzer-crimson}"
    textColor: "{colors.card-white}"
    rounded: "14px"
    padding: "10px 18px"
    height: "68px"
  button-pass:
    backgroundColor: "{colors.golden-amber}"
    textColor: "{colors.card-white}"
    rounded: "14px"
    padding: "10px 18px"
    height: "68px"
  card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  tabu-card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.xl}"
    padding: "0px"
  chip-difficulty:
    backgroundColor: "{colors.paper-canvas}"
    textColor: "{colors.slate-secondary}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
  input-field:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.sm}"
    padding: "9px 12px"
    height: "44px"
  topbar:
    backgroundColor: "{colors.paper-canvas}"
    textColor: "{colors.slate-ink}"
    padding: "8px 14px"
  modal:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.xl}"
    padding: "16px 20px"
---

# Design System: TabuTR

## Overview

**Creative North Star: "Masaüstü Parti Arenası"**

TabuTR is designed as a calm, modern tabletop party arena for a single shared smartphone. Following a deliberate `/impeccable quieter` refinement, all decorative gradients, colored glows, heavy drop shadows, frosted blurs, thick one-sided accent bars, and 3D push-button ledges were stripped away in favor of flat matte surfaces, crisp `1px` hairlines, generous breathing room, and clear typographic hierarchy.

Every visual choice prioritizes speed under a countdown clock and comfort across real living rooms, cafes, and dimly lit spaces. The main menu and utility screens shift unmistakably between bright off-white (`#ffffff` → `#f1f5fb`) in Light Mode and rich midnight navy (`#142548` → `#0e1a33` → `#091326`) in Dark Mode so players know the active theme at a glance.

Visual discipline is just as important as energy. TabuTR deliberately rejects childish or cartoonish game clutter, over-saturated neon glare that fatigues eyes in dim rooms, slow decorative animations that delay turns, and heavy multi-layer GPU effects that bog down entry-level Android hardware.

**Key Characteristics:**
- Clean, calm surfaces framed by crisp `1px` hairlines with color-matched glows reserved strictly for selected difficulty chips and word-set cards in Dark Mode.
- Instant-read team contrast (`#2563eb` Mavi vs `#e11d48` Kırmızı) and semantic action buttons (`DOĞRU`, `TABU`, `PAS`) with zero 3D ledge bulk.
- Clear Light and Dark theme parity across the whole app including the main menu (`#f7f9fc` / `#ffffff` vs midnight navy `#0e1930` → `#162442` → `#1f3156`).
- `Plus Jakarta Sans` with `tabular-nums` timers/scores, subtle `0.15s–0.16s` transitions, and `44px–68px` thumb-friendly controls tuned for budget Android devices.

## Colors

A disciplined competition palette pairing two unmistakable team anchors with three restrained gameplay signals over cool matte slate neutrals in both light and dark modes.

### Primary
- **Arena Kobaltı** (`#2563eb`, `--blue`): Blue team identity, solid matte Play CTA button on the dark menu stage, active input focus borders, medium-difficulty active chip, and blue play-card header fill.
- **Arena Kobaltı Derin** (`#1d4ed8`, `--blue-dark`): Hover state for the Play CTA and high-contrast blue team name text in Light Mode.
- **Arena Kobaltı Sis** (`#eff6ff` light / `rgba(37, 99, 235, 0.16)` dark, `--blue-light`): Quiet active highlight for the Blue Team scoreboard card and subtle selection tint.

### Secondary
- **Buzzer Kırmızısı** (`#e11d48`, `--red`): Red team identity, `TABU` / foul action button, destructive confirmation actions, invalid input border, and final-10-second timer warning stroke and subtle edge cue.
- **Buzzer Kırmızısı Derin** (`#be123c`, `--red-dark`): Hover state for `TABU` / danger buttons, error toast fill, and high-contrast red team name/tag text in Light Mode.
- **Buzzer Kırmızısı Sis** (`#fff1f2` light / `rgba(225, 29, 72, 0.16)` dark, `--red-light`): Quiet active highlight for the Red Team scoreboard card, taboo-word pills, and danger icon hover states.

### Tertiary
- **Skor Zümrüdü** (`#15803d`, `--green`): Flat matte `DOĞRU` action button (`#166534` hover), active toggle switches, Easy difficulty active chip, secret-task completion toggle, and positive badges (`#dcfce7` / `#166534`).
- **Altın Kart Kehribarı** (`#b45309`, `--amber`): Flat matte `PAS` action button (`#92400e` hover), Golden Card (`+2 puan`) solid header/border (`#d97706` border, `#fef3c7` / `#78350f` badge), and urgent Bomba fuse state.
- **Gizli Görev Moru** (`#7c3aed`, `--purple`): Very Hard difficulty active chip, Sessiz Sinema Secret Task box accent (`#f6f4ff` light; translucent violet in dark), and Draw result border tint.

### Neutral
- **Mürekkep Laciverti** (`#0f172a`, `--ink`): Light Mode primary copy, Light Mode `.btn-primary` fill, and default toast surface.
- **Kayrak İkincil** (`#334155`, `--ink-2`): Secondary body copy, inactive segmented controls, and ghost button text in Light Mode.
- **Sakin Gri** (`#64748b`, `--muted`): Captions, section kickers, helper text, and completed timer digits.
- **Kâğıt Zemin** (`#f7f9fc`, `--bg`): Bright off-white Light Mode canvas (`#ffffff` → `#f1f5fb` on main menu) that clearly distinguishes Light Mode from Dark Mode.
- **Kart Beyazı** (`#ffffff`, `--card`): Light Mode cards, modals, tabu card body, inputs, and secondary buttons.
- **İnce Çizgi** (`rgba(15, 23, 42, 0.08)` light / `rgba(148, 184, 236, 0.16)` dark, `--line`): Hairline card edges, dividers, list separators, and neutral control outlines.
- **Gece Sahnesi** (`#0e1930`, dark `--bg`): Rich saturated midnight-navy Dark Mode canvas (`#122140` → `#0b1529` body, `#142548` → `#0e1a33` → `#091326` menu).
- **Gece Kartı** (`#162442`, dark `--card`): Elevated midnight-navy Dark Mode card, modal, menu row, and active play-card body surface.
- **Gece Kontrol** (`#1f3156`): Elevated Dark Mode secondary buttons, active segmented/tab pills, stepper buttons, and hover states (`#283e6b` hover).
- **Gece Mürekkebi & Soluk** (`#f1f5f9` primary / `#cbd5e1` secondary / `#94a9c9` muted): Dark Mode text ladder calibrated for crisp readability against midnight navy without glare.
- **Odak Gökyüzü** (`#93c5fd`): Keyboard `:focus-visible` outline (`3px solid`, `2px` offset) across interactive controls.

### Named Rules

**The Team Stage Rule.** During active gameplay and turn handoffs, `--team` binds exclusively to the active side (`#2563eb` or `#e11d48`) and colors the card header, subtle card border, timer ring, and active scoreboard highlight together. Never mix opposing team colors inside the same play card; reserve `#15803d`, `#b45309`, and `#e11d48` at the bottom exclusively for the three gameplay actions.

**The Semantic Action Rule.** Green (`#15803d`) always means score/confirm, crimson (`#e11d48`) always means foul/taboo/danger, and amber (`#b45309`) always means pass/bonus/caution. Do not repurpose these three hues for decorative chrome or unrelated status tags.

**The Dim-Room Contrast Rule.** Dark Mode surfaces step gently through rich midnight navy from `#0e1930` (canvas) to `#162442` (card) to `#1f3156` (interactive control) with soft off-white ink (`#f1f5f9`) rather than flat pure black. Every text-surface pair must remain instantly scannable at arm's length in a low-light room.

## Typography

**Display, Body & Label Font:** `'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif` (weights `500`, `600`, `700`, `800`). Geometric apertures and clean weights keep uppercase Turkish words (including diacritics `Ç, Ğ, İ, Ö, Ş, Ü`) legible at glance speed.
**Monospace Font:** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, reserved strictly for serverless share code boxes (`.share-code-box`) and inline bulk-import syntax examples.

### Hierarchy
- **Display** (`800`, `clamp(3rem, 13vw, 4.4rem)`, line-height `1`, tracking `-0.04em`): Main menu `TabuTR` split-color wordmark (`.logo`) and turn-intro player callout (`.intro-player` up to `3.6rem`).
- **Headline** (`800`, `clamp(1.75rem, 7.6vw, 2.45rem)`, line-height `1.2`, tracking `0.01em`, uppercase): The target word atop `.tabu-card` (`.tabu-word`) and the end-of-game winner title (`.results-title`, up to `2.6rem`).
- **Timer & Score** (`700`–`800`, `2.35rem` timer / `2.8rem` final score / `1.9rem` live scoreboard, line-height `1.1`, `font-variant-numeric: tabular-nums`): Zero-jitter countdown numbers (`.timer-value`, `.minwords-num`) and team scores so digits never shift horizontally.
- **Title** (`700`, `1.08rem`–`1.15rem`, line-height `1.2`): Sticky topbar headings (`.topbar-title`, truncated with ellipsis at `55vw`), modal titles, game-select card titles, and word-set headings.
- **Body** (`500`–`600`, `1rem`, line-height `1.45`; active taboo list items `600`, `clamp(1.06rem, 4.6vw, 1.3rem)`): General descriptions, rules lists, modal copy, and the five forbidden words inside `.tabu-list`.
- **Label** (`600`–`700`, `0.72rem`–`0.86rem`, uppercase `0.08em` tracking for `.section-title` and `.set-kicker`): Section kickers, difficulty badges, pill counters, character counters, and compact metadata.
- **Monospace Code** (`500`, `0.78rem`, line-height `1.45`): Encoded `T2:`/`T1:` set sharing payloads and bulk-parser format snippets.

## Layout

- **Full-viewport mobile-first shell:** `#app` and `.screen` span `min-height: 100dvh` with automatic notch and gesture-bar protection via `--safe-top` (`env(safe-area-inset-top, 0px)`) and `--safe-bottom` (`env(safe-area-inset-bottom, 0px)`).
- **Container widths:** Standard `.container` caps at `980px` (`padding: 16px`, vertical `gap: 16px`); focused flows (`.container.narrow`) cap at `680px`; active play columns (`.play > *`) center within `580px` (`560px` on viewports `>= 900px`).
- **Responsive grids:** Setup team panels (`minmax(280px, 1fr)`), word lists (`minmax(280px, 1fr)`), multi-set selectors (`minmax(240px, 1fr)`), mode cards (`minmax(210px, 1fr)`), and leaderboards (`minmax(260px, 1fr)`) adapt automatically with CSS Grid `auto-fit`/`auto-fill`.
- **Sticky chrome:** `.topbar` pins to `top: 0` with a three-column grid (`1fr auto 1fr`) keeping titles optically centered; `.sticky-actions` pins primary bottom CTAs above a soft fade (`linear-gradient(to top, var(--bg) 76%, transparent)`).
- **Spacing rhythm:** Tight inline groups use `6px`–`8px`; action button grids and mobile padding use `10px`–`12px`; screen containers and grids use `16px`; cards use `20px` padding (`16px` on `<= 420px`); modals and turn-over sheets use `20px`–`24px`.
- **Observed breakpoints:**
  - `max-width: 360px`: Kukla dual role cards stack from 2 columns to 1 column.
  - `max-width: 420px`: Container padding tightens to `12px`, card padding to `16px`, timer shrinks from `96px` to `86px` (`2.05rem` digits), action buttons drop to `64px`, and result actions stack vertically.
  - `max-width: 520px`: Centered modals transform into full-width bottom sheets (`max-height: 92dvh`, top corners `20px`, bottom corners `0`).
  - `max-height: 700px` and `max-width: 600px`: Short-viewport play compaction shrinks the timer to `76px` (`1.85rem`), compresses `.tabu-word` and `.tabu-list li` padding (`6px 0`), and drops action buttons to `58px`.
  - `min-width: 900px`: Active play card and answer buttons lock to `max-width: 560px`.

## Elevation & Depth

TabuTR uses a **flat, matte hierarchy** across the entire application. Instead of stacking 13 shadow layers, radial gradients, glows, or frosted blur passes, depth is expressed through clean tonal contrast (`#f5f7fa` canvas vs `#ffffff` cards; `#0b1120` → `#121a2b` → `#1a2438` in Dark Mode) and crisp `1px` borders. Only two whisper-quiet structural shadows remain.

### Shadow Vocabulary
- **Subtle Surface (`--shadow`):** `0 1px 2px rgba(15, 23, 42, 0.04)` light / `0 1px 2px rgba(0, 0, 0, 0.25)` dark — quiet separation for `.card`, `.tabu-card`, `.btn-secondary`, active `.seg`/`.tab`, and `.answer-buttons`.
- **Overlay Lift (`--shadow-lg`):** `0 8px 24px rgba(15, 23, 42, 0.08)` light / `0 10px 28px rgba(0, 0, 0, 0.36)` dark — reserved strictly for floating overlays (`.modal`, `.turn-over-box`, `.toast`).
- **Focus Ring:** `outline: 3px solid #93c5fd; outline-offset: 2px;` — keyboard accessibility indicator across interactive controls.
- **Urgent Screen Edge (`.warning-edge`):** `inset 0 0 0 3px rgba(225, 29, 72, 0.55)` pulsing softly to `0.2` during the last 10 seconds.

### Named Rules

**The Flat Matte Depth Rule.** Keep structural surfaces, action buttons, and chrome free of multi-layer shadows, frosted `backdrop-filter` blur, or 3D `0 6px 0` push-button ledges. Separate surfaces with tonal steps (`#f7f9fc` / `#ffffff` or `#0e1930` / `#162442` / `#1f3156`) and crisp `1px` borders; reserve subtle color-matched outer glows strictly for active difficulty chips and selected word-set cards so selection state is unmistakable in Dark Mode.

**The Dark-Room Elevation Rule.** In Dark Mode (`[data-theme="dark"]`), never rely on drop shadows alone to separate stacked surfaces. Pair `--shadow` with explicit midnight-navy tonal steps (`#0e1930` → `#162442` → `#1f3156`) and `1px` `rgba(148, 184, 236, 0.16)` borders so card boundaries stay crisp on budget OLED and LCD screens.

## Shapes

Corner geometry follows a restrained five-step ladder:
- **Small controls (`10px`):** Compact `.btn-sm`, `.icon-btn`, `.player` rows, and `.field input` / `select` controls.
- **Standard controls (`12px`, `--radius-sm`):** Default `.btn`, `.word-item`, `.segmented` / `.tabs` tracks (inner `.seg` / `.tab` pills use `9px`), `.search`, `.toast`, and `.fb-cat-btn`.
- **Action buttons & sub-cards (`14px`):** Menu rows (`.btn-menu`, `.btn-play`), `.answer-buttons .btn`, `.scoreboard .score`, `.set-select-card`, `.mode-card`, `.secret-task-box`, `.scene-answer-box`, and `.puppet-role-card`.
- **Primary surfaces (`16px`, `--radius`):** `.card`, `.team-panel`, `.gameselect-card`, `.minwords-counter`, and `.final` score tiles.
- **Hero containers (`20px`):** `.tabu-card`, `.turn-over-box`, and `.modal` (`20px 20px 0 0` bottom sheets on `<= 520px`).
- **Pills & circles (`999px` / `50%`):** `.badge`, `.diff-chip`, `.diff-badge`, `.round-pill`, `.bomb-badge`, `.switch`, `.theme-quick-btn`, `.swatch`, and the `96px` slim SVG countdown ring.

Borders stay uniform around all four edges—thick one-sided accent bars (`border-top: 5px`, `border-left: 6px`) are intentionally removed.

## Components

### Buttons (Standard & Navigation)
*Calm, thumb-sized triggers with crisp borders and subtle `scale(0.98)` press feedback.*
- **Anatomy:** Inline-flex centered, `min-height: 46px` (`54px` `.btn-lg`, `38px` `.btn-sm`, `56px` menu `.btn-play`, `52px` `.btn-menu`), `padding: 10px 18px`, `12px` radius (`14px` on menu rows), `600`–`700` weight.
- **Variants:**
  - `.btn-play`: Solid matte `#2563eb` (`#1d4ed8` hover), `#ffffff` text, no gradient or glow.
  - `.btn-primary`: `#0f172a` fill (`#1e293b` hover); Dark Mode `#3b82f6` (`#2563eb` hover).
  - `.btn-secondary`: `--card` fill (`#1a2438` dark), `1px` `--line` border, `--shadow`.
  - `.btn-danger`: `#e11d48` fill (`#be123c` hover), `#ffffff` text.
  - `.btn-ghost` / `.btn-ghost-light`: Subtle transparent hover tint for topbar back links and dark handoff screens.
  - `.btn-menu`: Flat matte `#121a2b`, `1px` `rgba(148, 163, 184, 0.16)` border, `#f1f5f9` text, left-aligned (`padding-left: 20px`).
- **States:** `:active:not(:disabled)` scales `0.98`; `:focus-visible` shows `3px solid #93c5fd` with `2px` offset; `:disabled` drops to `opacity: 0.45`.

### Matte Gameplay Action Buttons
*Clean, flat, single-hand thumb pads for rapid tapping without chunky 3D ledges.*
- **Anatomy:** 3-column grid (`1fr 0.85fr 1fr`, `10px` gap) placing `TABU` (`#e11d48`), `PAS` (`#b45309`), and `DOĞRU` (`#15803d`) across the bottom of the play stage; `min-height: 68px` (`64px` on `<= 420px`, `58px` on short viewports), `14px` radius, stacked `1.05rem` `700`-weight label + `0.74rem` sub-caption, `1px solid rgba(255,255,255,0.08)`, and `--shadow`.
- **States:** Hover darkens slightly to the deep stop (`#166534`, `#be123c`, `#92400e`); `:active:not(:disabled)` scales `0.98` with `brightness(0.94)`—no vertical drop ledge.

### Cards & Team Panels
*Flat neutral containers separated by crisp `1px` borders and gentle tonal shifts.*
- **Anatomy:** `.card` uses `--card` fill, `16px` radius, `20px` padding (`16px` on `<= 420px`), `1px solid var(--line)`, `--shadow`.
- **Team Panels (`.team-panel`):** Flat `--card` surface with a subtle `1.5px` team-colored border (`rgba(37, 99, 235, 0.35)` / `rgba(225, 29, 72, 0.35)`)—no top gradient wash.

### Signature Component: Tabu / Sessiz Sinema / Kukla Play Card
*A clean, distraction-free card pairing a solid matte team header band over a crisp word/task body.*
- **Anatomy:** `.tabu-card` (`20px` radius, `1.5px` subtle team border, `--shadow`, `overflow: hidden`) splits into a solid matte header (`.tabu-word` in `--team`, `padding: 48px 18px 26px`, uppercase `clamp(1.75rem, 7.6vw, 2.45rem)` `800`-weight) and a clean list body (`.tabu-list`, five centered `600`-weight words separated by `1px solid var(--line)`). Top-corner metadata pills (`.card-diff`, `.card-cat`, `.card-mode-pill`, `.report-btn`) use a quiet uniform scrim (`rgba(15, 23, 42, 0.24)`).
- **Mode & Special Variants:**
  - `.tabu-card.golden`: Solid `#b45309` header, `#d97706` border, flat `#fef3c7` / `#78350f` badge—no outer halo.
  - `.charades-card` / `.secret-task-box` / `.scene-answer-box`: Clean violet-tinted secret task panel (flat `#15803d` when active) or matte `--bg` scene answer panel.
  - `.puppet-role-card`: Flat translucent matte cards (`rgba(255,255,255,0.08)`, `1px` border) pairing `Yönlendirici` and `Kukla` on the turn-intro stage.
- **Motion:** Card swaps use a quick `0.15s` vertical fade (`4px` rise, no scale bounce).

### Signature Component: Slim Countdown Timer & Scoreboard
*Quiet, zero-jitter live game state that communicates urgency cleanly.*
- **Timer (`.timer`):** `96px` circular SVG ring (`86px` on `<= 420px`, `76px` on short viewports), slim `5px` rounded stroke in `--team`, centered `2.35rem` `700`-weight `tabular-nums` counter. Under 10 seconds, `.warning` turns stroke and digits `#e11d48` with a gentle `1.05` pulse and `3px` inset `.warning-edge`.
- **Play Scoreboard (`.play .scoreboard .score`):** Matte `--card` tiles (`1px` `--line`, `opacity: 0.8`); active team lifts to `opacity: 1`, tinted surface (`--blue-light` / `--red-light`), and `1.5px` team border.
- **Bomb Badge (`.bomb-badge`):** Flat matte pill (`1.5px` border, no shadow) with gentle `1.08` beat accelerating to `0.55s` amber `.bomb-urgent` and `0.28s` crimson `.bomb-critical`.

### Chips, Badges, Inputs & Chrome
- **Difficulty Chips (`.diff-chip`):** `999px` pill, `8px 14px` padding, `1px` border; active states switch to semantic fills (`#16a34a` Easy, `#2563eb` Medium, `#ea580c` Hard, `#7c3aed` Very Hard in Dark Mode) with a matching colored outer glow (`0 0 0 2px` + `0 0 12px–16px`) so selected difficulties stand out unmistakably during setup and word-set filtering.
- **Word-Set Selector Cards (`.set-select-card`):** Active cards display their `--set-accent` border, filled circular checkmark, and in Dark Mode a subtle accent-tinted outer glow (`color-mix` 34% transparent).
- **Segmented Controls & Tabs:** `12px` track (`#edf0f5` light / `#0f172a` dark, `4px` padding) with `9px` inner pills (`min-height: 44px`/`42px`).
- **Inputs & Forms:** `44px`–`46px` tap height, `1px` neutral border (`rgba(15, 23, 42, 0.14)` light / `rgba(148, 163, 184, 0.2)` dark), `10px`–`12px` radius, cobalt `:focus` border, crimson `.invalid` state.
- **Topbar (`.topbar`):** Sticky `3-column` header (`rgba(245,247,250,0.94)` light / `rgba(11,17,32,0.94)` dark, `1px solid var(--line)` bottom edge, no blur).
- **Modal (`.modal`):** `560px` max-width (`430px` `.modal-sm`), `20px` radius, matte `rgba(15, 23, 42, 0.56)` scrim (no blur), converting to a `92dvh` bottom sheet at `max-width: 520px`.
- **Toast (`.toast`):** Centered bottom pill (`12px` radius, `11px 18px` padding, `#0f172a` / `#15803d` / `#be123c`).

## Do's and Don'ts

### Do:
- **Do** keep every interactive button, chip, segment, and input at `min-height: 44px` or taller (`58px`–`68px` for in-round action buttons) with `touch-action: manipulation` so single-handed thumb play never misfires.
- **Do** apply `font-variant-numeric: tabular-nums` to all timers, scores, word counters, steppers, and character counters so live updates never jitter.
- **Do** maintain flat matte surfaces with crisp `1px` borders and gentle tonal steps (`#f5f7fa` / `#ffffff` in Light Mode; `#0b1120` / `#121a2b` / `#1a2438` in Dark Mode).
- **Do** preserve `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` padding and `@media (prefers-reduced-motion: reduce)` across all screens.
- **Do** pair visual, audio, and haptic cues during timed play (e.g., `#e11d48` slim warning ring + `3px` `.warning-edge` + sound/vibration) so turns remain clear in noisy rooms.

### Don't:
- **Don't** reintroduce multi-layer shadows, colored glows, radial background gradients, frosted `backdrop-filter` chrome, or thick one-sided accent bars.
- **Don't** bring back `0 6px 0` 3D push-button ledges on action buttons; use flat matte fills with subtle `scale(0.98)` press feedback.
- **Don't** slow down screen transitions or card swaps beyond `0.16s`—players under a 30–120s timer need instant word visibility.
- **Don't** mix Blue (`#2563eb`) and Red (`#e11d48`) team styling inside a single team's active play card, or reuse semantic green/amber/crimson action colors for unrelated decorative elements.
- **Don't** let active play cards or answer button rows exceed `560px` on desktop viewports (`>= 900px`) or force vertical scrolling on `max-height: 700px` mobile screens during a round.
