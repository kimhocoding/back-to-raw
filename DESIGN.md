# DESIGN.md — Back to Raw Design System (v2.1)

**Visual World:** `Obsidian & Daylight` — *Minimal Modern Luxury, Architectural Contrast, Radical Copy Economy*  
**Reference Benchmarks:** On Running · Apple · Luma  
**Principle:** *"Contrast creates presence; restraint creates clarity."* Anchor hero, ticket headers, host hub banners, and command mastheads in deep Obsidian Black (`#0B0C0B`) with full-bleed high-contrast photography and dark glass; open browsing, creating, and managing onto warm Daylight Canvas (`#FAF9F7`) with elevated Pure Surface (`#FFFFFF`) cards.

---

## 1. Color & Material Tokens

| Token | Value | Role |
|---|---|---|
| `--bg-canvas` | `#FAF9F7` | Warm Daylight Canvas — primary canvas across all pages |
| `--bg-surface` | `#FFFFFF` | Pure Surface — elevated cards, inputs on stone, timeline rows |
| `--bg-stone` | `#F1EFEA` | Warm Stone — secondary surfaces, subtle fills, footer, chips |
| `--bg-obsidian` | `#0B0C0B` | Obsidian Anchor — full-bleed hero, manage masthead, host hub banner, ticket card header, mobile dark RSVP bar |
| `--bg-obsidian-elevated` | `#161716` | Elevated dark surfaces inside Obsidian bands |
| `--border-dark` | `rgba(255, 255, 255, 0.12)` | Crisp 1px divider & control borders inside Obsidian bands |
| `--ink-primary` | `#0E0F10` | Primary ink — headlines, titles, prices, active states |
| `--ink-secondary` | `#5A5D62` | Secondary ink — venues, specs, metadata (WCAG AA ≥ 4.5:1) |
| `--ink-muted` | `#8E9298` | Muted ink — dates, secondary counts, placeholders |
| `--border-hairline` | `#E6E3DC` | 1px daylight hairline dividers & card borders |
| `--border-control` | `#D8D4CA` | 1px control outline for buttons, segmented bars, inputs |
| `--border-strong` | `#0E0F10` | Active underline, focus ring, strong emphasis |
| `--signal` | `#E8451E` | Single Signal Accent — wordmark 5px square, Today dot, urgent seats (≤4), CTA hover |

Dark Glass material inside Obsidian anchors: `bg-white/10 backdrop-blur-md border border-white/20`.

---

## 2. Typography & Radical Copy Economy

- **Display / Headings / Prices:** `Bricolage Grotesque` + `SUIT Variable` (`font-display`, bold/extrabold, tracking `-0.03em` to `-0.04em`, `[text-wrap:balance]`, `break-keep`).
- **Kinetic Numerals & Times:** `Space Grotesk` (`font-grotesk`, `tabular-nums` mandatory on dates, times, prices, seat counts, attendance metrics).
- **Technical Specs & Handles:** `font-mono` (`tabular-nums`, used strictly for measured data like `12.26`, `07:00`, `/@handle`).
- **Body / Korean Copy:** `SUIT Variable` (`word-break: keep-all`).
- **Radical Copy Economy:** Show through photography, contrast, typography, and numbers rather than prose. No redundant English eyebrows above Korean titles, no multi-line subtitle paragraphs, no helper paragraphs below inputs. Max 1 concise line (~20–25 Korean characters) for supporting copy.

---

## 3. Geometry & Elevation

- **Containers, Cards, Hero Media & Ticket Cards:** `rounded-[10px]` to `rounded-[12px]`
- **Buttons, Inputs & Segmented Controls:** `rounded-[8px]`
- **Compact Status Tags & Micro Chips:** `rounded-[5px]` (avoid blanket `rounded-full` pills)
- **Architectural Elevation:** Communicate depth through Warm Daylight (`#FAF9F7`) vs Pure Surface (`#FFFFFF`) vs Obsidian (`#0B0C0B`) contrast and crisp `1px solid #E6E3DC` borders — never blurry cloud shadows or nested box-in-box clutter.
- **Photography Rule:** All `4:3` session thumbnails are **100% sticker-free** — never paste pills or badges on top of session card photos.

---

## 4. Map Language (OpenFreeMap Positron)

- **Vector Style:** `https://tiles.openfreemap.org/styles/positron` with subtle warm architectural filter.
- **Beacon Pins:** `#0E0F10` dot + `2px` white ring; active/hover `#E8451E` signal dot + crisp tooltip.

---

## 5. Anti-AI Ban List (Strictly Prohibited)

- ❌ Top radial gradient ambient fog (`.luma-page-bg`)
- ❌ Pulsing green-dot live status pills above headlines
- ❌ Highlighter marker spans (`.volt-highlight`) or multi-color gradient text
- ❌ Neon lime (`#C8FF00`, `#D8FF33`) badges, pills, or buttons
- ❌ Dark glass spec stickers pasted on top of 4:3 session card thumbnails
- ❌ Floating rounded-full mobile dock pills (use solid full-width flat 4-tab bar)
- ❌ Blanket `rounded-full` pill styling on buttons, prices, and filter chips
- ❌ `transition-all` or `outline-none` without `focus-visible` replacement

---

## 6. Interaction & Accessibility Floor

- `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]` (or `ring-white` on Obsidian surfaces).
- Explicit transition properties (`transition-colors`, `transition-transform`, `transition-opacity`) with `cubic-bezier(0.22, 1, 0.36, 1)`.
- Respect `@media (prefers-reduced-motion: reduce)`.
- Minimum `40px` touch target height on mobile controls; `env(safe-area-inset-bottom)` on fixed bottom bars.
