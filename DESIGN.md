# DESIGN.md — Back to Raw Design System (v2.2)

**Visual World:** `Mood 2-A · Dawn Mist & Soft Glass` — *Luminous Porcelain, Morning Eucalyptus Mist, Frosted Glass Precision*  
**Reference Benchmarks:** Luma · Apple Daylight  
**Principle:** *"Airy clarity over heavy chrome."* Replace dark sports aggression with serene porcelain daylight (`#FCFCFB`), subtle eucalyptus & morning peach ambient mist, frosted floating surfaces (`rgba(255,255,255,0.88)`), and crisp Pretendard × Plus Jakarta Sans typography.

---

## 1. Color & Material Tokens

| Token | Value | Role |
|---|---|---|
| `--bg-canvas` | `#FCFCFB` | Luminous Porcelain White — default site-wide canvas |
| `--bg-surface` | `#FFFFFF` | Pure Floating Surface — cards, tickets, timeline rows |
| `--bg-glass` | `rgba(255, 255, 255, 0.78)` | Frosted Glass (`backdrop-filter: blur(14px)`) |
| `--bg-subtle` | `#F4F5F4` | Secondary fill — inputs, subtle chips |
| `--ink-primary` | `#141618` | Deep Graphite — headlines, primary CTAs, active borders |
| `--ink-secondary` | `#5E646B` | Mist Slate — venues, metadata, subcopy (WCAG AA ≥ 4.5:1) |
| `--ink-muted` | `#8E949B` | Soft Gray — captions, secondary counters, placeholders |
| `--border-hairline` | `rgba(20, 22, 24, 0.08)` | Delicate structural hairline borders |
| `--border-control` | `rgba(20, 22, 24, 0.14)` | Crisp input & secondary button borders |
| `--accent-sage` | `#3B7A5E` | Eucalyptus Sage — brand dot, active wellness pillar, CTA hover, availability |
| `--accent-urgent` | `#D94F2B` | Warm Terracotta — urgent seats (≤4) & destructive warnings only |

### Dawn Mist Ambient Halo (`.dawn-mist-bg`)
Three ultra-soft `pointer-events: none` blurred radial orbs (`blur(88px)`):
- Top-left: `rgba(206, 232, 219, 0.60)` (Pale Eucalyptus Sage)
- Top-right: `rgba(249, 226, 204, 0.54)` (Warm Morning Peach-Cream)
- Center-bottom: `rgba(232, 241, 248, 0.34)` (Soft Daylight Sky)

### Soft Floating Elevation (`.soft-card`)
`background: rgba(255, 255, 255, 0.88); border: 1px solid rgba(20, 22, 24, 0.08); box-shadow: 0 12px 36px -14px rgba(20, 22, 24, 0.08), 0 1px 2px rgba(20, 22, 24, 0.04);`

---

## 2. Typography & Radical Copy Economy

- **Korean Display & Body:** `Pretendard Variable` (fallback `SUIT Variable`), headlines at refined `font-bold (700)` with `tracking-[-0.035em]`, `break-keep`, `[text-wrap:balance]`.
- **English Wordmark & 5 Wellness Pillars:** `Plus Jakarta Sans` (`font-jakarta`, weights `500/600/700/800`).
- **Numerals, Dates, Times & Prices:** `Space Grotesk` (`font-grotesk`, `tabular-nums` mandatory).
- **Radical Copy Economy:** Show through airiness, typography, and structured cards — never multi-line prose explanations, redundant English eyebrows, or input helper paragraphs.

---

## 3. Geometry & 5 Wellness Pillars

- **Cards, Tickets & Section Containers:** `rounded-[16px]` to `rounded-[20px]`
- **Primary CTAs (Hero, Header, Publish, Subscribe):** Soft pill `rounded-full`
- **Form Inputs & Secondary Controls:** `rounded-[10px]` to `rounded-[12px]`
- **4:3 Session Photos:** `rounded-[12px]`, **100% sticker-free** (zero badge overlays on photos).
- **5 Wellness Pillars (`WELLNESS_PILLARS`):**
  - `01 MOVE` — 움직이고 활동하기
  - `02 RECOVER` — 쉬고 회복하기
  - `03 MIND` — 마음 돌보기
  - `04 GROW` — 배우고 성장하기
  - `05 EXPLORE` — 새로운 경험하기

---

## 4. Guardrails

- ❌ Heavy black hero scrims or dark sports banners
- ❌ Neon lime (`#C8FF00`) or saturated rainbow gradients
- ❌ Stickers or glass pills overlaid onto 4:3 session card thumbnails
- ❌ `transition-all` or missing `focus-visible` rings
- ✅ `env(safe-area-inset-bottom)` + minimum `40px` touch targets on mobile
