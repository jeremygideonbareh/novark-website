# DIRECTION.md — Art Direction & Motion Contract for novark

**One-line Design Read:** *Digital agency showcase for local business owners and founders, blending architectural restraint with sculptural 3D scroll storytelling, tactile studio imagery, and effortless conversion.*

**Visual Thesis:** *"We build what brings customers."*

---

## 1. Brand Identity & Exact SVG Geometry

Derived verbatim from Jeremy's `novark` wordmark and `NovarkLogoScene.tsx`:
- **Wordmark SVG (`viewBox="0 0 900 240"`):** Lowercase geometric `n o v a r k` where `v` and `a` share the diagonal rising stroke, and `a` forms an upward architectural peak sheltering a centered solid dot (`cx="443" cy="158" r="9.5"`).
- **Peak + Dot Emblem (`viewBox="390 78 106 106"`):**
  - `Peak_Left` (shared `/` stroke): polygon `397,176 412,176 443.4,114 443.4,84`
  - `Peak_Right` (right `\` arm of `a`): polygon `442.8,84 442.8,114 474,176 489,176`
  - `Peak_Dot` (focal center): circle `cx="443" cy="158" r="9.5"`
- **Legacy rule:** Never use the previous agency name on Home or Work. On `about.html`, allow at most one understated origin line noting the evolution to `novark`.

---

## 2. Design Tokens

### Colour Palette (Single Lightness Family + Obsidian Anchor, Zero Hard Flashes)
| Token | Hex | Role |
|---|---|---|
| `--bg` | `#F3F2EE` | Primary warm alabaster ground |
| `--bg-alt` | `#EAE8E0` | Warm stone ground (interpolated smoothly on `body` via scroll, never toggled abruptly) |
| `--bg-band` | `#E2DFD5` | Limestone band tint for Services horizontal depth |
| `--surface` | `#FAF9F6` | Elevated paper surface (drawers, modals, floating pills) |
| `--ink` | `#111110` | Primary obsidian ink (>16:1 contrast on `--bg`) |
| `--ink-muted` | `#57554F` | Secondary slate ink (~6.5:1 contrast on `--bg`) |
| `--rule` | `rgba(17, 17, 16, 0.14)` | Crisp `1px` architectural hairlines |
| `--dark` | `#0A0A0A` | Obsidian anchor (Loader curtain, 3D peak core, Closing Footer) |
| `--dark-ink` | `#F3F2EE` | Primary ink on `--dark` |
| `--accent` | `#D94326` | Architectural Vermilion (focal dot, active index, hover bars, `:focus-visible`, CTA hover) |

### Typography (Self-Hosted, Zero CDN)
- **Display:** `'Outfit'` (Weights `500`, `600`, `700`; tracking `-0.04em`; line-height `0.94–1.04`; `font-variant-numeric: tabular-nums`)
- **Body & UI:** `'Plus Jakarta Sans'` (Weights `400`, `500`, `600`, `700`; `16px` minimum on form controls to prevent mobile zoom)

### Spacing & Geometry
- Sharp `0px` architectural corners on editorial frames and service bands; subtle `2px` or `999px` pill geometry strictly for small interactive index/filter chips.
- Zero drop shadows on content cards; hierarchy relies on negative space, `1px` hairlines, and tonal separation.
- Easing family: `expo.out` (`cubic-bezier(0.16, 1, 0.3, 1)`) for reveals and snaps; damped `0.12` lerp for scroll-driven 3D poses.

---

## 3. Energy Curve & Page Architecture

| Page | Energy Arc |
|---|---|
| **Home (`index.html`)** | **Hush** (peak+dot loader) → **Calm** (Hero split) → **Flow** (3D Mark Turn) → **Crescendo** (3D Peak Opens into 3 Service Monoliths + Orbiting Chips) → **Resonance** (Re-form & Clients Manifesto + Numbered Wall) → **Precision** (Services 4-layer parallax bands + SVG Process draw) → **Proof** (Selected Work asymmetric teaser) → **Resolution** (Obsidian CTA + Giant Wordmark Footer) |
| **Work (`work.html`)** | **Calm** (Header + Discipline Filter) → **Precision** (Sticky `Gallery` / `Filmstrip` / `List` switcher) → **Proof** (Desktop + Phone showcase / Obys-inspired Filmstrip / Duo-style hover List) → **Resolution** |
| **About (`about.html`)** | **Calm** (Studio Thesis & Jeremy intro) → **Tactile Depth** (2.5D WebGL Depth-Displacement Studio Visual) → **Clarity** (3 Principles + 4-Week Cadence) → **Crescendo** (Launch Reel Showcase) → **Resolution** |

---

## 4. Hero 3D Object Contract (`js/scene.js` ↔ `js/home.js`)

Built procedurally in Three.js directly from the exact `novark` peak + dot SVG geometry (`ExtrudeGeometry` with 6-segment bevels, `ACESFilmicToneMapping`, `RoomEnvironment` PMREM, custom `onBeforeCompile` brushed titanium grain, and soft radial contact shadow):

| Object Name | Role in Story |
|---|---|
| `Peak_Left` | Shared `/` stroke — rotates, parts left during `#story-open`, snaps flush back in `#story-reform` |
| `Peak_Right` | Right `\` arm — rotates, parts right during `#story-open`, snaps flush back in `#story-reform` |
| `Peak_Dot` | Vermilion architectural center dot — subtle bob, glows/lifts smoothly into orbit hub during `#story-open`, settles home on re-form |
| `Facet_Websites` | Monolith 01 — unfolds from center, orbits with depth badge `(01 Websites)` |
| `Facet_Chatbots` | Monolith 02 — unfolds from center, orbits with depth badge `(02 AI Chatbots)` |
| `Facet_Stores` | Monolith 03 — unfolds from center, orbits with depth badge `(03 Online Stores)` |

**Shared Progress Object `window.NOVARK_P`:**
`{ hero: 0, turn: 0, open: 0, reform: 0, exit: 0 }` — ScrollTriggers write numbers only; Three.js reads `NOVARK_P` with `smooth(a, b, v)` and `0.12` frame damping, pausing automatically once `exit >= 0.99`.

| Chapter | Scroll Height (Desktop) | 3D Action | Headline / Copy Placement |
|---|---|---|---|
| `#hero` | `100vh` | Mark breathes gently at right, responds to desktop pointer tilt | Left column: kicker, split H1, 1-line value prop, CTAs |
| `#story-turn` | `200vh` (sticky `100vh`) | Mark sweeps 210° catching studio key & rim light | Top-left `01 / CRAFT` + Bottom-right statement (corners clear center) |
| `#story-open` | `250vh` (sticky `100vh`) | `Peak_Left`/`Right` part; 3 monoliths unfold; back/front depth badges orbit | Top-left active service counter + Bottom-left dynamic service readout |
| `#story-reform` | `190vh` (sticky `100vh`) | Monoliths retract, peak locks shut, headline fades at `0..0.35`, mark glides upward-out | Corner title clears early; smooth opacity handoff to `#clients` |

---

## 5. Art-Direction & Craft Table

| Layer | Reference | Implementation |
|---|---|---|
| Overall Restraint | Duo Studio (`duo-studio.co`) | Sharp `0px` frames, generous whitespace, numbered client hover sweep, zero card shadows |
| Work Index | Obys (`obys.agency`) + Duo | Multi-mode switcher (`Gallery` / `Filmstrip` / `List`), bracketed centered filmstrip + index rail |
| 3D Materiality | Dieter Rams / Anodized Aluminum | Brushed dark obsidian metal (`onBeforeCompile` grain) + satin vermilion focal jewel |
| Studio Photography | Medium-format daylight film | Warm limestone, oak, travertine, cotton paper — zero neon glow or plastic gloss |
| Motion Discipline | `scroll-story-3d-site` + GSAP | Shared `P` object, sticky chapters, `overflow-x: clip`, `html.touch` parity, `15+` authored motions |

---

## 6. Motion Inventory (17 Distinct Authored Motions)

1. Peak-stroke + dot-bounce SVG loader matching launch reel timing
2. Angled curtain wipe exit & cross-page transition (`sessionStorage` instant handoff)
3. Custom fine-pointer cursor with contextual state label (hidden until first `pointermove`)
4. Magnetic CTA pointer pull on desktop fine pointers
5. Scroll-direction hiding outer `.nav` + animated `.nav__inner` entrance
6. Word/line split hero reveal (`yPercent: 115 → 0`, `expo.out`)
7. 3D `novark` peak idle breathing & desktop pointer tilt
8. Scroll-driven 3D mark turn & light-sweep (`#story-turn`)
9. 3D peak split + 3 monolith orbit with two-layer z-swapped depth badges (`#story-open`)
10. 3D peak re-form & headline-first exit glide (`#story-reform`)
11. Smooth `body` background tone interpolation on scroll (zero colour flashes)
12. Scrubbed word-by-word opacity manifesto (`0.16 → 1`) + animated proof counters (`#clients`)
13. Full-width hover highlight sweep on numbered Client Wall rows (`#clients`)
14. 4-layer Nano Banana 3-style parallax stacks reacting to scroll + damped pointer (`#services`)
15. Self-drawing architectural SVG process path + node illumination (`#process`)
16. Clip-path editorial reveals + inner image parallax (`#selected-work`)
17. Custom 2.5D WebGL metric depth-displacement portrait/studio shader (`about.html`) + Footer giant rising wordmark

---

## 7. Honesty & Confirmation Checklist

| Item | Current State | Action Needed from Jeremy |
|---|---|---|
| Brand Name, Tagline, Logo SVG | **Real** (`novark`, `"We build what brings customers."`, exact SVG from `NovarkLogoScene.tsx`) | Finalize any spacing tweaks if desired |
| WhatsApp Number | **Real** (`+91 92334 85873` → `https://wa.me/919233485873`) | Confirmed |
| Live Client Sites | **Real Screenshots** (`robertjunior.in`, `savorbydee.in`, `meghalayamun.in`, `aidenstore.in`) | Confirm outcomes & any extra URLs |
| Client List & Proof Count | **Placeholder** (`20+ clients in 6 months`, 10 candidate names from brief) | Confirm exact final list, logos, count, and any testimonials |
| Contact Email & Socials | **Placeholder** (`hello@novark.studio`, `@novark.studio`) | Supply real email & Instagram handle |
| Services Parallax Stacks & About 2.5D Photo | **Temp Blender 5.2 Daylight Renders** (exact drop-in paths from `IMAGERY.md`) | Swap in Nano Banana 3 PNGs (via AI Studio or API approval) + real studio portrait |
| Launch Reel Video | **Real** (transcoded from `novark-launch-film`) | Confirm placement on `about.html` |
