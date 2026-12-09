# Build brief for Neon: the novark website

You are building the official website for **novark**, Jeremy's digital agency. novark builds websites, AI chatbots and online stores for local businesses. (The agency used to be called *Bridging Beyond*. Never use that name. If you find it in old files, treat it as novark.)

The site must feel **clean, modern and calm, but full of motion**: high-quality 2D and 3D animation that never overwhelms. Think premium tech studio, not a template. Jeremy will give you the **logo files and colour palette**. Use them exactly.

Work through the phases below in order. Finish each phase's checks before moving on, and show Jeremy what you made at the points marked **[show Jeremy]**.

---

## 0. Before anything: fix and load the `scroll-story-3d-site` skill

Jeremy's skill `scroll-story-3d-site` (https://github.com/jeremygideonbareh/scroll-story-3d-site, file `SKILL.md`) gave you trouble last time. A likely cause has been found: **its YAML frontmatter is invalid**. The `description:` and `version:` values contain an unquoted `: ` (for example "…Claude Code or ChatGPT: everything needed…"). Strict YAML parsers fail with *"mapping values are not allowed here"*, so stricter skill loaders reject the whole skill. Also, `version` is not a standard top-level skill field.

1. Fix the frontmatter so it parses. Quote the description and move the version into `metadata`:
   ```yaml
   ---
   name: scroll-story-3d-site
   description: "Build a 3D scroll story client demo site: one Blender-made hero object … (keep the existing text, but put it inside double quotes and escape any inner double quotes as \")"
   metadata:
     version: "1.3 (2026-11-29) …"
   ---
   ```
   Verify it with a real YAML parser (for example `python -c "import yaml; yaml.safe_load(open('SKILL.md').read().split('---')[1])"`) and check the description is ≤ 1024 characters.
2. Then load the skill and tell Jeremy plainly **anything else in it you cannot do** in your environment: no Blender, no headless browser, can't fetch the companion skills from GitHub, can't run `gh`, and so on. For each, say what you'll do instead. Don't silently skip steps.
3. Don't push changes to Jeremy's skill repo without asking him first.

Use the skill for its craft rules: the shared progress object `P`, sticky sections instead of pins, the mobile and performance rules, the bugs table, the review loop and publishing. novark's site is *not* a client demo, so ignore its client-research, WhatsApp-tray and Instagram-photo parts. Also load and use any other skills you have for GSAP, Three.js, scroll animation, anti-template design and accessibility.

---

## 1. Research (do this first, keep it short)

### 1a. Award-winning references
Look at current **Awwwards Site of the Day / Developer Award** sites for **digital agencies and studios**, especially ones that are *clean but motion-rich* and use WebGL/3D sparingly. Starting points (check them live; don't trust lists):
- Awwwards WebGL and Agency listings: https://www.awwwards.com/websites/webgl/ and https://www.awwwards.com/inspiration_search/design-agencies/
- Studios known for this balance: Locomotive, Immersive Garden, Obys (a film strip of projects down the middle of a white page, with an index at the side), Noomo, aino.agency, KVS Studio, Studio375, Hobro Digital.

**[show Jeremy]** 4–6 references, each with the 3–5 traits worth borrowing (layout, type, a motion idea, how they keep it uncluttered). Borrow **traits only**, never assets or code. Let Jeremy pick before you design.

### 1b. Nano Banana 3 for layered, parallax-ready imagery
Google released **Nano Banana 3** on 8 Dec 2026 (Gemini API model ID reported as `gemini-nano-banana-3`). Confirm the details against the official docs before relying on them. What makes it useful here:
- **True transparent PNGs:** request `response_format={"type":"image","background":"transparent","mime_type":"image/png", …}`. The output is RGBA with graded alpha, so glass and soft shadows work. Don't mention a checkerboard or background colour in the prompt, never use JPEG for transparency, and treat alpha < 16 as empty.
- **Layered output:** ask in the prompt for "Layer 0" (opaque backdrop, with the area behind objects inpainted) and "Layers 1..N" (transparent, full-canvas, pixel-registered PNGs: objects, graphics, text). Because the layers line up pixel for pixel and the hidden areas are filled in, you can **move each layer at a different depth for real parallax** without holes appearing.
- **Depth maps and surface normals** from the same model: use them for **depth-displacement parallax** in WebGL (one image + its depth map → a 2.5D "living photo" that tilts with the pointer and scroll).
- **Layered SVG** (`image_config.task = "svg_layering"`): named `<g>` groups and live `<text>`. Use it for icons and illustrations you can animate as vectors.
- **Upscale** to 4K/8K when a layer needs to stay sharp at full screen. Keep the shipped web files small anyway (see the budgets below).
- **Cost and keys:** the API is paid tier only (reported at about $0.03 per 1K image and $0.05 per 2K image). **Ask Jeremy before using any API key or spending money.** If he prefers, write the exact prompts and he'll generate the images in the Gemini app or AI Studio and hand you the files.

Write `IMAGERY.md`: every image the site needs, its layers, the exact prompt, size, and where it's used.

**Image style (Jeremy's rule):** generated images must look **real and premium, never glossy "AI render"**. No fog-and-rim-light studio clichés or perfect plastic reflections. Natural light, real materials, slight grain, believable imperfection. Label AI-generated images honestly in the credits. Use Jeremy's real project screenshots wherever possible.

---

## 2. Art direction: write `DIRECTION.md` before any code

- **One-line thesis**, rooted in what novark does. For example: *"We build what brings customers."*, novark's own tagline, used in its launch reel.
- **Tokens:** Jeremy's palette and logo, at most 2 type families (a characterful display face + a clean sans), a spacing scale, and one motion easing family (e.g. `expo.out` for reveals, a softer ease for scrubs).
- **Energy curve** across each page: calm → accent → flow → crescendo → hush → resolution. Calm sections breathe, and one accent per section snaps.
- **Restraint rules** (this is what keeps "high motion" clean):
  - lots of negative space, one idea per screen, and the eye always finds one thing;
  - at most **one "wow" moment per section**, and everything else supports it quietly;
  - **no text marquees or carousels** (Jeremy removes them every time), no confetti or floating clutter;
  - **no colour flashes** between sections: keep one family of lightness, or interpolate the background on scroll;
  - motion must explain or guide (reveal, connect, focus), never decorate for its own sake.

**[show Jeremy]** DIRECTION.md + a few static key-frame mockups before building.

---

## 3. The site: 3 pages

### Page 1: Home
1. **Loader → hero.** A short, elegant loader built from the novark mark. The logo's **upward peak and dot** assemble, matching the launch reel: two strokes slide in and lock into the peak, the dot drops in with a soft bounce, and the letters slide in. Then the hero: a big, calm headline, one line of what novark does, and one CTA ("Start a project" / "Book a call").
2. **The 3D moment (the scroll story).** One 3D object carries the story as you scroll. Recommended: the **novark peak + dot as a sculpted 3D mark**, built in Three.js by extruding the logo's own SVG paths (SVGLoader + ExtrudeGeometry, soft bevels, physical materials). That way it needs no Blender and stays true to the brand. Possible beats:
   - the mark turns and catches the light;
   - it opens out into the three services, each a facet or card orbiting it: **Websites · AI chatbots · Online stores**;
   - it re-forms;
   - it settles as the page moves on.

   Drive it with the skill's **shared progress object `P`** (ScrollTriggers only write numbers; the render loop reads them). Use sticky sections, not GSAP pins. Keep each chapter ≤ 300vh, and make sure every 10% of scroll changes something.
3. **Featured clients, inside the scroll animation.** A section of the scroll story that reveals the client wall and the proof numbers with counters, for example **"20+ clients in the last 6 months"** and "happy clients across Shillong & beyond". You write the wording; keep it confident and warm, not salesy. **Use only numbers and client names Jeremy confirms.** Never invent reviews, ratings or stats. Ask him for:
   - the final client list and logos;
   - the exact count and time window;
   - any real testimonials he has permission to use.

   Candidates from his past work include Robert Junior Pâtisserie, Savor by Dee, Meghalaya MUN, Aiden Store, The Roots Shillong, Rosie's Boutique, B for Baking, Bloom Box, Imprint Studio and Lifetouch Photography. Confirm every one with him.
4. **Services**, each with a layered Nano Banana 3 visual that parallaxes on scroll and pointer.
5. **Process** (4 short steps), with an SVG line that draws itself between the steps.
6. **Selected work teaser:** 3 projects as clip-path reveals with inner parallax, linking to the Work page.
7. **CTA + footer:** a giant novark wordmark rising in, contact links (WhatsApp, email, Instagram), and a "Motion: On/Off" switch.

### Page 2: Work (previous projects)
- An index of projects that **isn't a grid of cards**. For example: a centred film strip with an index rail (Obys-like), or a list with hover-reveal previews that follow the cursor. Pick what the references support.
- Each project: client, type (website / chatbot / store), one line on the outcome, a live link, and real screenshots or screen recordings. Optional: one short case-study page template with the same motion language.
- Use Jeremy's real live sites (robertjunior.in, savorbydee.in, meghalayamun.in, aidenstore.in and others he confirms). Take fresh screenshots of the live sites at desktop and phone sizes.

### Page 3: About
- Who novark is: founder Jeremy, the story (Bridging Beyond → novark, in one line at most), values, and how a project works.
- A depth-parallax portrait or studio image (Nano Banana 3 depth map, or Jeremy's real photo plus a generated depth map), and the reel video if Jeremy wants it here.
- A closing CTA.

**Page transitions:** a smooth shared transition between pages, for example the novark peak wiping across, or a FLIP of the clicked project image into its page. There should be no white flash, and the scroll position should be restored on back navigation.

---

## 4. Motion system (high motion, still clean)

Use about **15+ distinct, authored motions**, each with a job:
- **Smooth scroll:** Lenis + GSAP ScrollTrigger (self-host the libraries, no CDN at runtime).
- **Type:** split-line reveals (`yPercent 115 → 0`, small stagger), and statement words scrubbing from dim to full.
- **Images:** clip-path reveals with inner parallax, plus layered Nano Banana 3 images where each layer moves at its own depth (scroll and pointer). Use WebGL depth-displacement only where it earns its place.
- **3D:** the mark scroll story, a gentle idle turn, pointer tilt on desktop, and physical materials with soft environment light (ACES tone mapping, RoomEnvironment, a contact shadow).
- **Micro:** a magnetic CTA, a custom cursor on fine pointers only, a nav that hides on scroll down, counters, and an SVG line-draw.
- **Craft:** anticipation, overshoot and settle on accents, overlapping fades between sections, and no dead frames.
- **Reduced motion:** keep motion on by default (Jeremy's choice), with the footer "Motion: On/Off" switch saved in localStorage.

---

## 5. Build rules (from the skill: follow them)

- Static site, no build step: `index.html`, `work.html`, `about.html`, `css/`, `js/`, `vendor/`, `assets/`. **Relative paths only** (GitHub Pages).
- **Phones first-class:** one `html.touch` flag used by both CSS and JS, no pins on touch, `overflow-x: clip`, canvas DPR ≤ 1 on touch and ≤ 1.5 on desktop, no `backdrop-filter` over WebGL.
- **Performance budget:**
  - laptop loader gone in ≤ 3 s;
  - throttled phone ≤ 5 s;
  - 60 fps scroll on laptop and ≥ 30 fps on a 4×-throttled phone;
  - WebP/AVIF images with phone-size versions;
  - each parallax layer only as big as it needs to be;
  - 3D models ≤ 600 KB;
  - never read layout inside a ticker; measure once, on refresh.
- **Accessibility:** semantic headings, alt text, visible focus, keyboard-reachable menus, sufficient contrast, and captions on video.
- **SEO basics:** titles, meta descriptions, Open Graph images, favicon from the logo, and `sitemap.xml`.

---

## 6. Verify, review, publish

1. **Verify yourself** in a headless browser at 1440×900, 1024×768 touch and 390×844 phone, with real GPU flags and `reducedMotion: 'no-preference'`. Screenshot every section at 0/30/60/90% of its scroll, look at the contact sheets for collisions, overflow and dead frames, and fix anything you find. The console must show zero errors and zero failed requests. If you can't run a browser, give Jeremy a checklist and ask for screenshots.
2. **Scored review rounds:** an independent review scored /10 (visual design and type, motion quality, 3D integration, clarity/uncluttered, mobile, performance and accessibility, conversion). The pass mark is **8.5**. Fix all High and Medium issues between rounds, run at most 2 extra rounds, and report every score honestly, without rounding up.
3. **Publish to GitHub Pages:** a public repo (suggested name `novark-website`) under Jeremy's account `jeremygideonbareh`, with Pages from `main` root and a `.nojekyll` file. If the push returns 403, the default gh account is a fine-grained token; use `gh auth token --user jeremygideonbareh` as the skill's bugs table shows. **Ask Jeremy before creating the repo or pushing.** Then load the live URL once and confirm there are no errors and the loader clears.
4. **Hand back:** the live link first; the concept in one sentence; the review scores per round; what's AI-generated; what Jeremy still needs to confirm (client list, numbers, testimonials, contact details); and the skill fixes you made or still need.
5. **Improve the skill:** append what you learned to the Lessons log at the bottom of `scroll-story-3d-site/SKILL.md`, as that file describes.

## What Jeremy will give you
- The logo (SVG/PNG) and the colour palette.
- The confirmed featured-client list, logos and numbers ("20+ clients in the last 6 months").
- Real project screenshots and links, and any testimonials he can use.
- Contact details: WhatsApp, email, Instagram, location.
- Approval for any API key / spending and for the GitHub repo.

Ask for anything missing instead of inventing it.
