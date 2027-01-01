# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Turkish-speaking friend groups playing pass-and-play together on a single smartphone at home gatherings, cafes, and trips.
- **Confirmed additional audiences:**
  - Families and multi-age groups at family gatherings.
  - School, club, team-building, and community event groups.
  - Regular players who author, import, and share custom word sets with friends over WhatsApp or direct links.

## Product Purpose

TabuTR lets people in the same room start and play Turkish two-team party games (**Tabu**, **Sessiz Sinema**, and **Kukla**) on one shared device without accounts, servers, or an internet connection—while supporting flexible rules, shareable custom word sets, and local game history.

Success means:
- Starting a fair match in seconds with zero sign-up or setup friction.
- Effortless one-handed operation and unmistakable readability during timed rounds in noisy or dimly lit rooms.
- Smooth, dependable responsiveness on entry-level Android phones.
- Staying ready for future Google Play Store distribution alongside the current PWA and Android APK channels.

## Positioning

An offline-first, account-free Turkish multi-game party suite anchored by the most comprehensive Turkish Tabu experience—**5,000** zero-root-overlap cards across four difficulties plus **Bomba (Sıcak Patates)** and **Az Kelime** modes—paired with **Sessiz Sinema** and **Kukla (Yönlendir & Bil)**, serverless custom word-set creation/bulk import/WhatsApp sharing (`T2:`/`T1:` codes and `#import=` links), and fast single-device rule customization.

Currently free and ad-free; optional ads may be introduced in the future when launching on Google Play Store.

## Operating Context

- **Device & distribution:** Single shared phone passed between players (primarily Android APK packaged via Capacitor 6 from GitHub Releases, plus mobile/desktop browser PWA hosted on GitHub Pages).
- **Physical setting:** Living rooms, cafes, trips, family tables, classrooms, and group gatherings—often noisy, dimly lit, or fast-paced under 30–120 second countdown timers, with rapid handoffs (especially in Bomba mode) and Wake Lock keeping the screen awake during active turns.
- **Content & sharing workflow:** Players paste text/CSV/Excel/JSON lists to build custom sets and exchange them via WhatsApp messages, Android's native share sheet, clipboard code extraction, or `.json` files.

## Capabilities and Constraints

### Confirmed Capabilities
- **Two-team alternating play** (defaulting to `Mavi Takım` and `Kırmızı Takım`, user-editable names, fair per-team rotation including uneven team sizes such as 3v2).
- **Tabu** (`Klasik Tabu`, `Bomba / Sıcak Patates`, `Az Kelime`): 5,000 built-in Turkish cards with weighted difficulty selection (`Kolay %35`, `Orta %35`, `Zor %20`, `Çok Zor %10`), no repeats within a game, priority to unseen cards across games, optional Golden Cards (`+2 puan`), 3 pass modes (`Oyun Boyunca`, `Tur Başına`, `Sınırsız`), configurable taboo penalty (`0 / −1 / −2`), and win by rounds (`1–20`) or target score (`10–100`).
- **Sessiz Sinema** (`Klasik`, `Gizli Görevli`, `Sahne & Hikâye`, single or mixed): 1,140 editable built-in cards (900 words across 9 categories, 120 secret tasks, 120 scenes) with speech foul penalty (`KONUŞTU`) and full card management.
- **Kukla (Yönlendir & Bil):** 2 players per active team per turn (`Yönlendirici` gives strictly physical movement commands without naming objects/places/clues; `Kukla` acts without viewing the screen while Kukla and teammates guess), backed by 240 editable action cards (6 categories, `<=3` words each).
- **Custom sets & serverless sharing:** Unlimited custom Tabu sets, bulk text/CSV/JSON import, compressed `T2:`/`T1:` codes, `#import=` hash URLs, automatic code extraction from pasted WhatsApp messages, and `.json` export/import.
- **Core utilities:** LocalStorage persistence with schema migration, game history & leaderboard (`Günün Yıldızı`, top guessers, top taboo committers, top team scores), synthesized Web Audio API sound effects + haptic vibration, Wake Lock, Light/Dark/System themes, in-game bad-card reporting, `Nasıl Oynanır?` rules guide, and in-app feedback (`tabu.destek@gmail.com` via FormSubmit with `mailto:` fallback).

### Confirmed Constraints
- **Language:** Turkish-only product (`lang="tr"`).
- **Offline reliability:** Core gameplay, sound effects, card pools, and local state must work offline (Service Worker `sw.js`, LocalStorage, Web Audio synthesis without external audio files) and remain compatible with Capacitor Android APK packaging (Android back button, safe-area insets).
- **Usability & hardware:** Must remain fast and responsive on entry-level Android devices and clearly readable / easy to operate one-handed in noisy or dimly lit rooms.
- **Technical baseline (flexible):** Currently built with zero-build vanilla HTML/CSS/ES modules and no backend; these were not locked as immutable forever-constraints, so confirm before introducing build steps or SDKs (e.g., Play Store / ad SDKs).

### Explicitly Undecided Decisions
- **Google Play Store & monetization:** Future publication on Google Play Store is planned, and ads may be added then. Ad formats, placements, frequency, and any ad-free purchase option are undecided—do not bake "permanently ad-free" claims into durable copy, and plan any future ad surfaces so they do not disrupt timed rounds.
- **Additional languages:** Not confirmed; Turkish remains the sole supported language for now.

## Brand Commitments

- **Name:** `TabuTR` (manifest title: `TabuTR – Türkçe Tabu Oyunu`).
- **Existing assets:** App icons in `icons/icon.svg`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png` (split blue/red icon with white `T` monogram).
- **Voice & terminology:** Friendly, energetic, concise Turkish copy suited to social in-person play (e.g., *"Anlat, bil, kazan! Yasaklı kelimelere dikkat."*). Established product terms: `Mavi Takım`, `Kırmızı Takım`, `Klasik Tabu`, `Bomba Modu`, `Az Kelime Modu`, `Sessiz Sinema`, `Gizli Görevli`, `Sahne & Hikâye`, `Kukla`, `Yönlendirici`, `Altın Kart`, `Kelime Setleri`, `Günün Yıldızı`.
- **Identity note:** Team names are editable and the user did not lock the current Mavi/Kırmızı identity as an immutable constraint; treat existing assets and team conventions as the incumbent baseline unless explicitly changed.

## Evidence on Hand

- **Built-in card datasets in source:**
  - Tabu: 5,000 unique Turkish cards with 0 root/substring overlap (`js/data/defaultWords.js`, `js/data/wordsEasy.js` [1,500], `js/data/wordsMedium.js` [1,500], `js/data/wordsHard.js` [1,000], `js/data/wordsVeryHard.js` [1,000]).
  - Sessiz Sinema: 1,140 editable cards (`js/data/charadesData.js`: 900 words across 9 categories, 120 secret tasks, 120 scenes).
  - Kukla: 240 editable action cards (`js/data/puppetData.js`: 6 categories × 40 cards).
- **Automated tests:** Browser-based unit and UI-flow test suite (`tests/index.html`, `tests/tests.js`).
- **Build & release pipelines:** GitHub Pages deployment (`.github/workflows/pages.yml`) and Capacitor 6 signed Android APK build + GitHub Release (`.github/workflows/build-apk.yml`).
- **Support channel:** `tabu.destek@gmail.com` (`js/config.js`, `js/screens/feedback.js`).
- **Doc note:** `README.md` currently lags behind the codebase (lists older Sessiz Sinema counts and omits Kukla); source files are authoritative.
- **Absences not to fabricate:** No user testimonials, store ratings/reviews, download figures, Play Store listing URL, press quotes, or pricing/ad-free tiers exist—never invent them.

## Product Principles

1. **Zero-Friction Room Start:** Any group of friends, family, or classmates can open one phone and begin a fair round in seconds—no accounts, server setup, or internet required.
2. **Room-Ready Under Pressure:** Timed turns must work one-handed at a glance in noisy, dim, or crowded spaces, with unmistakable turn state and reliable speed on entry-level Android phones.
3. **Clean, Deep Turkish Content:** Maintain large, balanced, root-overlap-free Turkish card pools while making custom set creation, bulk import, and WhatsApp sharing effortless.
4. **Flexible Rules for Every Group:** Accommodate uneven team sizes, mixed ages, and varied play styles across three distinct party games with transparent per-game rule controls.
5. **Scale Distribution Without Breaking Flow:** Keep the architecture and UX ready for Google Play Store distribution and potential future ads without sacrificing offline reliability or interrupting active rounds.

## Accessibility & Inclusion

- **Confirmed user priorities:** Clear legibility and effortless one-handed use in noisy or dimly lit rooms, plus smooth performance on entry-level Android hardware.
- **Existing baseline in codebase:** `prefers-reduced-motion` support, `aria-live` announcements (`#app`, `#toast-root`), keyboard `focus-visible` outlines, Light/Dark/System themes, and combined visual + audio + haptic (vibration) turn warnings so cues still land when sound is muted or drowned out.
- **Open gap:** Formal WCAG conformance level and non-color-only team differentiation (for colorblind players beyond Mavi/Kırmızı) are not yet formally specified.
