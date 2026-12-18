# DESIGN.md — Back to Raw Design System

**Visual World:** Swiss Track Editorial — *Raw Asphalt, Limestone Paper, International Track Signal*  
**Reference Benchmarks:** On Running · Tracksmith · 29CM Editorial Select Shop  
**Principle:** *"Refinement preserves; redesign replaces."* Zero AI-template chrome, zero pill addiction, zero decorative blur or gradient fog. Every pixel encodes real athletic information through typography, photography, 1px Swiss hairlines, and one restrained signal accent.

---

## 1. Color Tokens

| Token | Hex | Role |
|---|---|---|
| `--bg-canvas` | `#FFFFFF` | Pure Gallery White — primary canvas across all pages |
| `--bg-stone` | `#F5F4F0` | Matte Raw Limestone — secondary surfaces, search inputs, hover washes, footers |
| `--ink-primary` | `#0E0F10` | Raw Asphalt Black — display headlines, titles, prices, primary CTAs, active tabs |
| `--ink-secondary` | `#5A5D62` | Slate Stone — venues, specs, body copy (WCAG AA ≥ 4.5:1) |
| `--ink-muted` | `#8E9298` | Mist Gray — secondary metadata, host names, dates |
| `--signal` | `#E8451E` | Track Signal Red-Orange — **single restrained accent**: wordmark 5px square, Today date dot, active map beacon, urgent seats (≤4), CTA hover |
| `--border-hairline` | `#E6E5E0` | 1px Swiss structural hairline dividers & card outlines |
| `--border-control` | `#DCDAD3` | Crisp 1px control outline for buttons, segmented bars, and map frame |
| `--border-strong` | `#0E0F10` | Masthead baseline rule, active tab underline, focus ring |

---

## 2. Typography

- **Display / Headings / Prices:** `Bricolage Grotesque` + `SUIT Variable` (`font-display`, bold/extrabold, tracking `-0.025em` to `-0.04em`, `[text-wrap:balance]`, `break-keep`).
- **Kinetic Numerals & Times:** `Space Grotesk` (`font-grotesk`, `tabular-nums` mandatory on all dates, times, prices, counts, distances, and attendance metrics).
- **Technical Specs & Coordinates:** `font-mono` (`tabular-nums`, used strictly for measured athletic data like `12KM · +820M`, `INDOOR · 90MIN`, `12.18 FRI`, `/@handle`).
- **Body / Korean Copy:** `SUIT Variable` (`word-break: keep-all`).

---

## 3. Geometry & Elevation

- **No Pill Addiction:** Buttons, inputs, segmented controls, and filter tags use **`rounded-[6px]`**; compact badges and map tooltips use **`rounded-[4px]`**.
- **Media & Containers:** `4:3` athletic photography, map frame, and editorial cards use **`rounded-[6px]`** to **`rounded-[8px]`**.
- **Flat Architectural Elevation:** Communicate hierarchy with **`1px solid #E6E5E0`** hairlines and surface contrast (`#FFFFFF` vs `#F5F4F0`), never heavy blurry cloud shadows (`shadow-[0_14px_38px...]`) or nested card-in-card boxes.
- **Photography Rule:** All session photography is strictly **`4:3`** (host banners `3:1` / `16:9`) and **100% sticker-free** — never overlay dark glass pills or badges onto session photos.

---

## 4. Map Language (OpenFreeMap Positron)

- **Vector Style:** `https://tiles.openfreemap.org/styles/positron` (clean monochrome architectural map with subtle `contrast(1.02) sepia(0.05)` tone).
- **Progressive Rendering:** Never cover the map with an opaque loading veil; tiles and pins stream directly over `#F2F1EC`.
- **Beacon Pins:**
  - Default: `12px × 12px` `#0E0F10` dot + `2px` white ring.
  - Active / Hover: `#E8451E` signal dot + subtle `#E8451E` pulse ring + crisp `rounded-[4px]` `#0E0F10` tooltip with leading `#E8451E` dot.
- **Controls:** Unified top-left segmented hub bar (`rounded-[6px] border border-[#DCDAD3] bg-white/95 p-0.5`), matching `rounded-[6px]` zoom / expand / GPS controls, and collapsed `(i)` attribution.

---

## 5. Anti-AI Ban List (Strictly Prohibited)

- ❌ Top radial gradient ambient fog (`.luma-page-bg` gradients)
- ❌ Pulsing green-dot live status pills above headlines
- ❌ Highlighter marker spans (`.volt-highlight`) or multi-color gradient text
- ❌ Neon lime (`#C8FF00`, `#D8FF33`) badges, pills, or buttons
- ❌ Circular neon `✦` icon badges next to the brand wordmark
- ❌ Dark glass spec stickers pasted on top of session photography
- ❌ Floating rounded-full mobile dock pills (use a solid full-width flat bottom bar)
- ❌ Blanket `rounded-full` pill styling on buttons, prices, and filter chips
- ❌ `transition: all` or `outline-none` without `focus-visible` replacement

---

## 6. Interaction & Accessibility Floor

- `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]` on all interactive controls.
- Explicit transition properties (`transition-colors`, `transition-transform`) with `cubic-bezier(0.22, 1, 0.36, 1)`.
- Respect `@media (prefers-reduced-motion: reduce)`.
- Minimum `40px` touch target height on mobile navigation and filter tabs; `env(safe-area-inset-bottom)` on fixed bottom bars.
- Selection themed in Raw Asphalt (`#0E0F10` bg, `#FFFFFF` ink); `touch-action: manipulation` on controls.
