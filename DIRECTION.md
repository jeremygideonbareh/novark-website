# DIRECTION.md — novark v2 (Duo Studio × Scrollcraft 4-Plane Parallax Hero)

**One-line Design Read:** *Duo Studio's editorial architectural restraint, AM/PM polarity, kinetic mark, and full-bleed alternating bands recreated 100% for **novark**, anchored by a HALDE/Scrollcraft 4-plane photorealistic Nano Banana parallax 3D hero.*

**Visual Thesis:** *"We build what brings customers."*

---

## 1. Exact Brand Geometry

- **Monogram (`va•` — uploaded emblem & `NovarkLogoScene.tsx`):** `viewBox="360 78 135 104"`
  - Left half (`V` + shared `/`): `366,84 381,84 412.4,146 412.4,176` + `412,146 412,176 443.4,114 443.4,84`
  - Right half (`A` right `\` + dot): `442.8,84 442.8,114 474,176 489,176` + circle `cx="443" cy="158" r="9.5"`
- **Full Wordmark (`novark`):** `viewBox="156 32 512 152"`
- **Legacy rule:** Never mention the previous name on Home or Work. One understated origin line on `about.html` only.

---

## 2. Design Tokens (Duo Studio Polarity System)

| Token | AM Mode (Default) | PM Mode (`html.theme-pm`) | Role |
|---|---|---|---|
| `--bg` | `#F2F2EE` | `#1B1716` | Primary warm alabaster / espresso-charcoal ground |
| `--surface` | `#FAF9F6` | `#241F1E` | Drawers, modals, floating pills |
| `--stone` | `#D8D7D2` | `#2B2523` | Duo alternating Services band surface |
| `--ink` | `#111110` | `#F2F2EE` | Primary typography & hairlines |
| `--ink-muted` | `#56534D` | `#A7A299` | Secondary labels & metadata |
| `--rule` | `rgba(17, 17, 16, 0.14)` | `rgba(242, 242, 238, 0.16)` | `1px` architectural hairlines |
| `--accent` | `#D94326` | `#D94326` | Signature vermilion (dot, alternating Service band, hover bars, focus ring) |
| `--dark` | `#0D0D0C` | `#0A0A09` | Preloader, Menu overlay, Footer anchor |

**Typography (Self-Hosted, Zero CDN):**
- **Display:** `'Barlow Condensed'` (`700`, `800`; all-caps architectural poster scale; tracking `-0.015em`; line-height `0.88–0.94`)
- **Body / UI:** `'Plus Jakarta Sans'` (`400`, `500`, `600`, `700`; `16px` min on inputs)

---

## 3. Page Architecture & 4-Plane Hero Contract

### Home (`index.html`)
1. **Duo Preloader:** `#0D0D0C` curtain with centered **`va•`** monogram flanking two editorial frames + `0%–100%` counter.
2. **HALDE / Scrollcraft 4-Plane Parallax Hero (`#hero`, `220vh` sticky `100vh` desktop / `150vh` touch):**
   - `Layer 0` (`l0-day` → `l0-dusk`): distant misty Shillong sky & valleys (`-6%` travel, `1.0 → 1.07` scale)
   - **Sandwiched Display Headline (`z-index: 2`):** `"WE BUILD WHAT BRINGS CUSTOMERS."` sits *between* `Layer 0` sky and `Layer 2` studio pavilion, sliding gently downward (`yPercent: 0 → 44%`) behind the cantilevered glass studio while shifting from charcoal ink to warm alabaster at blue hour
   - `Layer 2` (`l2-studio-day` → `l2-studio-dusk`): concrete-and-glass studio pavilion + ridge (`-16%` travel, `1.0 → 1.09` scale; warm golden interior lights glow on across scroll!)
   - `Layer 3` (`l3-fg-day` → `l3-fg-dusk`): foreground basalt boulders & pine silhouettes (`-32%` travel, `1.0 → 1.15` scale)
   - Restrained HUD: top-left coordinates (`SHILLONG · 25.57° N, 91.89° E`), bottom-left CTA (`Start a project`), bottom-right live time readout (`14:15 · OVERCAST DAY` → `17:40 · BLUE HOUR`)
3. **Duo Kinetic `va•` Logo Anchor (`#studio-anchor`):** Giant condensed `A STUDIO FOR BUILDING GROWTH` above a sharp `0px` square `studio-anchor.webp` flanked by split halves of **`va•`** that part diagonally and shift to vermilion on scroll.
4. **Duo Selected Work (`#selected-work`):** Asymmetric 2-column staggered editorial grid of 4 real client launches + giant condensed `ALL WORK 06`.
5. **Duo Manifesto & Proof (`#about-teaser`):** Scrubbed word-by-word statement + 2 asymmetric columns (`WHAT WE BUILD` / `WHO WE BUILD FOR`) + proof counters (`20+` clients / `6` months).
6. **Duo Stacked Full-Bleed Services (`#services`):** Giant `SERVICES` heading + 3 full-bleed alternating Warm Stone & Vermilion horizontal bands (`Websites`, `AI Chatbots`, `Online Stores`) with photorealistic `0px` editorial images.
7. **Duo Outlined `va•` Process & Numbered Client Wall (`#clients`):** Whisper-thin vermilion outlined `va•` backdrop + 4-step self-drawing SVG process + Duo hover-sweep Client Roster (`01`–`10`).
8. **Duo Obsidian Footer (`#footer`):** `NOVARK STUDIO`, `va•`, vermilion `START A CONVERSATION` CTA, clean contact grid, `AM / PM` & `Motion: On / Off` switches (no marquees!).

### Work (`work.html`) & About (`about.html`)
- **Work:** Duo `/work` view switcher (`Grid` 2-col full-bleed · `Gallery` full-width desktop+phone · `List` minimal table + cursor preview) + discipline filters + inspection modal.
- **About:** Duo `/studio` layout — `A STUDIO SHAPED BY CRAFT`, solid+ghost vermilion `va•` centerpiece, 2.5D WebGL depth-displacement studio photograph (`studio.webp` + `studio-depth.png`), Launch Reel showcase with `.vtt` captions, and Duo full-width Client List.
