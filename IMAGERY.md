# IMAGERY.md — novark Website Visual & Asset Specification

> **Status:** Draft for Jeremy's review & approval (Phase 1b). No API calls or spending have been executed.

---

## 1. Verified Nano Banana 3 (`gemini-nano-banana-3`) API Specification

Verified against current Gemini API / Google Gen AI documentation (released December 8, 2026):

- **Model ID:** `gemini-nano-banana-3` (via `google-genai` SDK `client.models.generate_content` or `client.interactions.create`).
- **True Alpha Transparency (RGBA PNG):**
  - Request `response_mime_type="image/png"` with `image_config.background="TRANSPARENT"` (or `response_format={"type": "image", "background": "transparent", "mime_type": "image/png"}`).
  - Produces RGBA PNGs with graded alpha (clean glass, soft contact shadows, anti-aliased edges).
  - **Hard API rules:**
    1. Never request JPEG with `background="TRANSPARENT"` (returns `INVALID_ARGUMENT` HTTP 400).
    2. Never mention `"checkerboard"`, `"transparent background"`, or solid background colors inside the prompt text.
    3. Post-process threshold: treat alpha `< 16` as empty to prevent invisible bounding-box artifacts and halo fringes.
- **Layer Decomposition (Pixel-Registered Parallax Stacks):**
  - Splits a composition into **3 to 6 full-canvas raster PNG layers** in a single call.
  - **Layer 0:** Opaque backdrop with areas behind foreground objects cleanly inpainted so shifting layers creates **zero holes or gaps** during scroll/pointer parallax.
  - **Layers 1..N:** Transparent RGBA PNGs, pixel-registered to the exact canvas dimensions.
- **Dense Perception (Depth Maps & Surface Normals):**
  - Generates pixel-aligned monocular metric depth maps and 3D surface-normal maps for WebGL 2.5D pointer/scroll tilt ("living photo" displacement).
- **Layered SVG (`task="SVG_LAYERING"`):**
  - Outputs self-contained `image/svg+xml` with named `<g>` groups and live editable `<text>`, plus a flattened preview PNG.
- **Upscaling:** Native 1K / 2K generation with direct upsampling to 4K / 8K when full-bleed sharpness is needed.
- **Verified Paid-Tier Pricing (no free tier; every returned layer bills as an output image):**
  - **1K:** `$0.0336` / image (`$0.0168` batch)
  - **2K:** `$0.0504` / image (`$0.0252` batch)
  - **4K:** `$0.1130` / image (`$0.0567` batch)
  - **8K:** `$0.3402` / image (`$0.1701` batch)
  - Input tokens: `$1.50` / 1M tokens.
  - *Example:* A 4-layer decomposition at 2K bills as 4 × `$0.0504` = **`$0.2016`** standard (or **`$0.1008`** batch).

---

## 2. Style, Honesty & Performance Rules

1. **Photographic Realism (Jeremy's Rule):** Every generated visual must look tactile, daylight-lit, and physically real—never like a glossy "AI render." No studio fog-and-rim-light clichés, no neon gradients, no plastic reflections. Use natural architectural window light, honest matte materials (anodized aluminum, cotton rag paper, travertine, oak, unbleached linen, brushed steel), subtle 35mm grain, and believable micro-imperfection.
2. **Honesty & Attribution:** Every AI-generated image/depth map must be clearly labeled as AI-assisted studio imagery in the site credits/metadata. Client project showcases must use fresh real screenshots of Jeremy's live websites.
3. **Web Delivery Budget:**
   - Convert approved PNG layers into **WebP** (and optional AVIF) at two responsive widths:
     - Desktop: max `1600px` wide (cropped tightly per layer to only the pixels it needs where possible, or aligned bounding boxes for pixel-registered parallax).
     - Phone (`-s` suffix): max `700px` wide.
   - Keep `loading="lazy" decoding="async"` on all below-the-fold images.
   - Zero absolute `/assets/...` paths; use relative `assets/img/...` everywhere for GitHub Pages compatibility.

---

## 3. Master Asset Inventory

| ID | Page & Section | Source / Method | Layers / Format | Target Shipped Size |
|---|---|---|---|---|
| `hero-3d-mark` | Home — Hero & 3D Scroll Story | Procedural Three.js extrusion of official `novark` peak + dot SVG paths | Real-time Three.js `ExtrudeGeometry` + WebP poster fallback (`1600px`) | Poster `≤ 80 KB` |
| `srv-websites` | Home — Services 01 (Websites) | Nano Banana 3 (4-layer decomposition @ 2K, 4:3) | 1 opaque backdrop + 3 transparent RGBA layers → WebP + `-s` WebP | `≤ 280 KB` total stack |
| `srv-chatbots` | Home — Services 02 (AI Chatbots) | Nano Banana 3 (4-layer decomposition @ 2K, 4:3) | 1 opaque backdrop + 3 transparent RGBA layers → WebP + `-s` WebP | `≤ 280 KB` total stack |
| `srv-stores` | Home — Services 03 (Online Stores) | Nano Banana 3 (4-layer decomposition @ 2K, 4:3) | 1 opaque backdrop + 3 transparent RGBA layers → WebP + `-s` WebP | `≤ 280 KB` total stack |
| `process-steps.svg` | Home — Process (4 Steps) | Hand-authored inline SVG (recommended, `$0`) OR Nano Banana 3 `SVG_LAYERING` @ 1K | Named `<g>` groups (`discover`, `design`, `build`, `launch`) | `≤ 12 KB` inline/SVG |
| `work-captures` | Home (3 teasers) & Work Page | Fresh Playwright screenshots of confirmed live client sites | Desktop (`1440×900` → WebP) + Phone (`390×844` → `-s` WebP) | `≤ 140 KB` per shot |
| `client-logos` | Home — Featured Clients Wall | Official SVG/PNG logos confirmed by Jeremy | Monochrome vector / crisp PNGs | `≤ 15 KB` each |
| `about-studio` + `about-studio-depth` | About — 2.5D Living Photo | **Option A:** Jeremy's real photo + Nano Banana 3 depth map @ 2K<br>**Option B:** Generated daylight workspace photo + depth map @ 2K | Color WebP (`3:4` or `4:5`) + grayscale metric depth PNG/WebP for WebGL displacement | `≤ 220 KB` pair |
| `launch-reel` | About — Optional Studio Reel | Existing `novark-launch-film/output/novark-launch-film-reels-1080x1920-24fps.mp4` | Transcoded H.264 `+faststart`, WebP poster, WebVTT captions | `≤ 2.0 MB` video |
| `og-*` & `favicon.svg` | All Pages — SEO & Browser Icon | Derived from official `novark` peak + dot vector geometry | `favicon.svg` + `og-home.png`, `og-work.png`, `og-about.png` (`1200×630`) | `≤ 150 KB` each |

---

## 4. Exact Nano Banana 3 Prompts & Layer Specifications

> **Prompt hygiene check:** None of the prompts below mention transparency, checkerboards, or background colors for cutout layers. Transparency is handled strictly via `response_mime_type="image/png"` and `image_config.background="TRANSPARENT"`.

### 4.1 `srv-websites` — Services 01: Websites (4-Layer Decomposition, 2K, 4:3)
- **Where used:** Home → Services section, Websites panel (scroll + pointer multi-plane parallax).
- **API Config:** `model="gemini-nano-banana-3"`, `resolution="2K"`, `aspect_ratio="4:3"`, `response_mime_type="image/png"`, `layer_decomposition=4` (or separate Layer 0 opaque + Layers 1–3 with `background="TRANSPARENT"`).
- **Layer breakdown:**
  - **Layer 0 (Opaque inpainted backdrop):** Sunlit architectural studio desk surface in pale honed limestone against a warm plaster wall, soft natural afternoon window light casting faint botanical shadow patterns, areas behind foreground objects seamlessly inpainted.
  - **Layer 1 (Mid-back transparent PNG):** Slim brushed anodized aluminum laptop open at a gentle 105-degree angle facing slightly toward the viewer, displaying a calm minimal editorial typography layout on a matte anti-glare screen, soft natural desk contact shadow.
  - **Layer 2 (Mid-front transparent PNG):** Heavy cream cotton-rag notebook lying flat with crisp pencil wireframe margins and a machined brushed-steel architectural scale ruler resting beside it.
  - **Layer 3 (Foreground transparent PNG):** Subtle edge of a matte stoneware espresso cup and a soft-focus olive branch stem crossing the bottom-right corner for foreground depth parallax.
- **Master / Decomposition Prompt (copy-paste ready):**
  > Create a 4-layer pixel-registered composition in a 4:3 editorial studio frame, photographed on 35mm medium-format film in natural afternoon daylight from a side window, with subtle film grain and authentic material textures. Layer 0 (opaque backdrop with all areas behind foreground objects cleanly inpainted): a calm pale honed limestone architectural desk against a matte warm limewash wall with soft window shadow geometry. Layer 1 (mid-back cutout): a slim brushed silver-aluminum laptop open at 105 degrees with a matte anti-glare screen showing a quiet, minimal black-and-off-white editorial web grid layout, subtle real dust and soft grounded shadow. Layer 2 (mid-front cutout): an open heavy cream cotton-paper sketchbook with neat graphite layout wireframes and a brushed stainless-steel ruler beside it. Layer 3 (foreground edge cutout): the rim of a matte unglazed stoneware cup and a softly out-of-focus green leaf edge at the lower right corner. Real physical materials, restrained color palette, no artificial studio glow, no plastic reflections.

---

### 4.2 `srv-chatbots` — Services 02: AI Chatbots (4-Layer Decomposition, 2K, 4:3)
- **Where used:** Home → Services section, AI Chatbots panel (scroll + pointer multi-plane parallax).
- **API Config:** `model="gemini-nano-banana-3"`, `resolution="2K"`, `aspect_ratio="4:3"`, `response_mime_type="image/png"`, `layer_decomposition=4`.
- **Layer breakdown:**
  - **Layer 0 (Opaque inpainted backdrop):** Natural light-oak boutique counter in front of a textured warm plaster wall, soft diffused daylight, clean inpainted wall and wood grain behind objects.
  - **Layer 1 (Mid-back transparent PNG):** Matte dark-slate smartphone resting upright on a small honed-stone dock, screen showing a clean monochrome customer conversation interface with subtle rounded reply bubbles (no legible brand logos or fake names).
  - **Layer 2 (Mid-front transparent PNG):** Small tactile brushed-brass counter bell and a neatly folded kraft paper order slip with a matte black rollerball pen.
  - **Layer 3 (Foreground transparent PNG):** Soft-focus edge of a ribbed clear glass carafe resting near the lower-left edge to create subtle foreground glass refraction/parallax.
- **Master / Decomposition Prompt (copy-paste ready):**
  > Create a 4-layer pixel-registered composition in a 4:3 architectural photography frame, shot in soft natural morning window light with fine 35mm grain and realistic tactile surfaces. Layer 0 (opaque backdrop with areas behind objects completely inpainted): a quiet natural light-oak retail counter against a textured matte warm-gray plaster wall with gentle directional daylight. Layer 1 (mid-back cutout): a matte charcoal smartphone resting on a minimal solid travertine desk stand, screen displaying a calm, clean minimalist chat conversation silhouette in crisp off-white and charcoal tones with subtle contact shadow. Layer 2 (mid-front cutout): a small matte brushed-brass counter detail and a neatly folded unbleached paper receipt card beside a matte black pen. Layer 3 (foreground edge cutout): the softly blurred edge of a fluted clear glass water carafe near the bottom-left frame edge. Believable real-world photography, quiet tone, zero neon glow, zero synthetic gloss.

---

### 4.3 `srv-stores` — Services 03: Online Stores (4-Layer Decomposition, 2K, 4:3)
- **Where used:** Home → Services section, Online Stores panel (scroll + pointer multi-plane parallax).
- **API Config:** `model="gemini-nano-banana-3"`, `resolution="2K"`, `aspect_ratio="4:3"`, `response_mime_type="image/png"`, `layer_decomposition=4`.
- **Layer breakdown:**
  - **Layer 0 (Opaque inpainted backdrop):** Honed travertine packing table and soft plaster studio wall in warm overcast daylight, seamlessly inpainted behind objects.
  - **Layer 1 (Mid-back transparent PNG):** Unbleached natural linen-textured boutique shipping box slightly open with crisp black tissue paper folds and a blank heavy cardstock hang-tag.
  - **Layer 2 (Mid-front transparent PNG):** Minimalist matte white handheld card/checkout terminal resting beside a small wheel-thrown matte ceramic vessel.
  - **Layer 3 (Foreground transparent PNG):** A loose curl of natural woven cotton twill ribbon and a delicate dried botanical stem in the lower-right foreground.
- **Master / Decomposition Prompt (copy-paste ready):**
  > Create a 4-layer pixel-registered composition in a 4:3 editorial still-life frame, photographed in soft overcast daylight with subtle natural film grain and honest material imperfections. Layer 0 (opaque backdrop with areas behind objects seamlessly inpainted): a pale honed travertine studio worktable against a soft matte plaster wall with subtle natural light falloff. Layer 1 (mid-back cutout): a clean unbleached kraft-linen boutique parcel box open at an angle, lined with crisp matte charcoal tissue paper and an unprinted heavy cotton hang-tag, natural grounded shadow. Layer 2 (mid-front cutout): a compact matte-white modern payment terminal beside a small handcrafted matte stoneware vessel. Layer 3 (foreground edge cutout): a soft-focus loop of raw woven cotton ribbon and a thin dried eucalyptus stem crossing the lower-right foreground. Real materials, calm editorial restraint, no artificial rim lighting, no CGI sheen.

---

### 4.4 `process-steps.svg` — Home: 4-Step Process Icons (Optional `SVG_LAYERING`, 1K)
- **Recommendation:** Hand-author crisp monochrome inline SVG icons directly in code (`$0` API cost, exact stroke width matching the `novark` peak geometry and GSAP stroke-draw animation).
- **Optional Nano Banana 3 Prompt (if Jeremy wants AI-generated vector art via `task="SVG_LAYERING"`):**
  > Four minimalist single-weight geometric line-art icons arranged in separate named vector groups (`discover`, `design`, `build`, `launch`) on a clean 1:1 artboard: (1) an architectural compass/loupe aperture, (2) overlapping wireframe grid planes, (3) interlocking modular brackets forming an upward peak, (4) a crisp directional signal arrow rising from a baseline dot. Uniform 2px crisp charcoal stroke, no fills, no gradients, clean editable SVG paths.

---

### 4.5 `about-studio` + `about-studio-depth` — About Page 2.5D Living Photo (2K, 3:4)
- **Preferred Path (Option A — `$0.0504` standard / `$0.0252` batch):** Jeremy supplies a real portrait or studio desk photograph, and Nano Banana 3 generates **only** the pixel-aligned monocular metric depth map (`depth_map`) for WebGL 2.5D displacement.
- **Fallback Path (Option B — `$0.1008` standard / `$0.0504` batch):** Generate a candid daylight studio workspace photograph (`about-studio.png`) + its metric depth map (`about-studio-depth.png`).
- **Fallback Image Prompt (copy-paste ready):**
  > Candid editorial 35mm photograph in 3:4 portrait framing of a quiet independent digital design studio desk by a tall daylight window: a minimal laptop on an oak table, architectural grid sketches, ceramic mug, natural window blinds casting soft daylight lines across a matte plaster wall, understated monochrome-leaning warm neutrals, authentic lived-in stillness, fine film grain, no people's faces, no glossy studio lighting.
- **Depth Map Prompt / Config (paired with the exact image input):**
  > Generate a pixel-aligned grayscale monocular metric depth map matching this input image (`white = closest foreground`, `black = farthest background`), smooth continuous depth gradients around edges for clean WebGL parallax displacement.

---

## 5. Cost Breakdown & Generation Options (Requires Jeremy's Approval)

| Option | Included Assets | Total Output Images | Estimated Cost |
|---|---|---|---|
| **Option 1 — Jeremy Generates in Gemini App / AI Studio** *(Recommended if already subscribed)* | Prompts 4.1, 4.2, 4.3, and 4.5 depth map run manually by Jeremy; PNGs dropped into `assets/img/` | 13–14 layers | **`$0.00` API spend** |
| **Option 2A — Gemini API Batch Tier** *(API key required, explicit approval first)* | `srv-websites` (4×2K), `srv-chatbots` (4×2K), `srv-stores` (4×2K), `about-studio-depth` (1×2K) [+ optional `about-studio` 1×2K] | 13–14 layers @ 2K | **`~$0.33 – $0.35`** |
| **Option 2B — Gemini API Standard Tier** *(API key required, explicit approval first)* | Same as 2A, synchronous standard endpoint | 13–14 layers @ 2K | **`~$0.66 – $0.71`** |

*(Adding `process-steps.svg` via `SVG_LAYERING` @ 1K adds `$0.0336` standard / `$0.0168` batch; hand-coding the SVG icons costs `$0.00`.)*
