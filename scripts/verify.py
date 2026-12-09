"""
Real-GPU Playwright verification + contact-sheet generator for novark-website.
Runs at:
  1. Desktop 1440x900
  2. Tablet Touch 1024x768 (has_touch=True)
  3. Mobile 390x844 (is_mobile=True, has_touch=True, 4x CPU throttle)
"""
import asyncio
import functools
import http.server
import json
import socketserver
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS = Path(r"C:\Users\cloud\.gemini\antigravity\brain\b286f159-11d1-4515-8d74-d76bcac163f0")
SHOTS = ARTIFACTS / "scratch" / "verify_shots"
SHOTS.mkdir(parents=True, exist_ok=True)
FONT_PATH = ROOT / "assets" / "fonts" / "PlusJakartaSans-SemiBold.ttf"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def make_contact_sheet(items, out_path: Path, cols: int = 3, thumb_w: int = 640):
    if not items:
        return
    font = ImageFont.truetype(str(FONT_PATH), 18)
    thumbs = []
    for label, path in items:
        im = Image.open(path).convert("RGB")
        th = int(im.height * (thumb_w / im.width))
        resized = im.resize((thumb_w, th), Image.Resampling.LANCZOS)
        bar_h = 36
        tile = Image.new("RGB", (thumb_w, th + bar_h), (18, 18, 17))
        tile.paste(resized, (0, bar_h))
        d = ImageDraw.Draw(tile)
        d.text((12, 8), label, fill=(243, 242, 238), font=font)
        thumbs.append(tile)

    rows = (len(thumbs) + cols - 1) // cols
    cell_h = max(t.height for t in thumbs)
    sheet = Image.new("RGB", (cols * thumb_w, rows * cell_h), (10, 10, 10))
    for i, t in enumerate(thumbs):
        r = i // cols
        c = i % cols
        sheet.paste(t, (c * thumb_w, r * cell_h))
    sheet.save(out_path, "PNG", optimize=True)


async def measure_scroll_fps(page, total_steps=16):
    # Measure rAF frame intervals while stepping scroll smoothly
    await page.evaluate(
        """() => {
          window.__fpsFrames = [];
          window.__fpsActive = true;
          let last = performance.now();
          function tick(now) {
            window.__fpsFrames.push(now - last);
            last = now;
            if (window.__fpsActive) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }"""
    )
    max_y = await page.evaluate("document.documentElement.scrollHeight - window.innerHeight")
    for i in range(1, total_steps + 1):
        y = int(max_y * (i / total_steps))
        await page.evaluate(f"window.scrollTo(0, {y})")
        await page.wait_for_timeout(85)
    deltas = await page.evaluate(
        """() => {
          window.__fpsActive = false;
          return window.__fpsFrames.slice(1);
        }"""
    )
    if not deltas:
        return {"avg_fps": 0, "slow_frames_34ms": 0}
    avg_dt = sum(deltas) / len(deltas)
    slow = sum(1 for d in deltas if d > 34.0)
    return {"avg_fps": round(1000.0 / max(1.0, avg_dt), 1), "slow_frames_34ms": slow, "samples": len(deltas)}


async def main():
    httpd, port = start_server()
    base = f"http://127.0.0.1:{port}"
    report = {"errors": [], "failed_requests": [], "desktop": {}, "tablet": {}, "mobile": {}}

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
        )

        # 1. DESKTOP 1440x900
        dctx = await browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="no-preference")
        page = await dctx.new_page()
        page.on("pageerror", lambda e: report["errors"].append(f"desktop pageerror: {e}"))
        page.on("console", lambda m: report["errors"].append(f"desktop console.error: {m.text}") if m.type == "error" else None)
        page.on("response", lambda r: report["failed_requests"].append(f"desktop {r.status} {r.url}") if r.status >= 400 else None)

        t0 = time.perf_counter()
        await page.goto(f"{base}/index.html", wait_until="domcontentloaded")
        await page.wait_for_selector("#loader", state="hidden", timeout=8000)
        loader_ms = round((time.perf_counter() - t0) * 1000)
        await page.wait_for_timeout(450)

        stage_ready = await page.evaluate("document.getElementById('stage')?.classList.contains('is-ready')")
        poster_hidden = await page.evaluate("document.getElementById('scene-poster')?.classList.contains('is-hidden')")
        d_overflow = await page.evaluate("document.documentElement.scrollWidth > window.innerWidth")

        home_shots = []
        async def snap(name, label):
            fp = SHOTS / f"{name}.png"
            await page.screenshot(path=str(fp))
            home_shots.append((label, fp))

        await snap("d_01_hero", f"Hero ({loader_ms}ms)")
        # Scroll through 3D chapters & sections
        scroll_targets = [
            ("d_02_turn_30", "Turn 30%", "#story-turn", 0.3),
            ("d_03_turn_80", "Turn 80%", "#story-turn", 0.8),
            ("d_04_open_25", "Open 25%", "#story-open", 0.25),
            ("d_05_open_60", "Open 60%", "#story-open", 0.6),
            ("d_06_open_90", "Open 90%", "#story-open", 0.9),
            ("d_07_reform_50", "Reform 50%", "#story-reform", 0.5),
            ("d_08_clients", "Clients & Proof", "#clients", 0.15),
            ("d_09_services", "Services 4-Layer", "#services", 0.18),
            ("d_10_process", "Process SVG", "#process", 0.25),
            ("d_11_selected_work", "Selected Work", "#selected-work", 0.25),
            ("d_12_footer", "Footer", "#footer", 0.3),
        ]
        for fname, lbl, sel, frac in scroll_targets:
            await page.evaluate(
                f"""() => {{
                  const el = document.querySelector('{sel}');
                  if (!el) return;
                  const top = el.getBoundingClientRect().top + window.scrollY;
                  const h = Math.max(1, el.offsetHeight - window.innerHeight);
                  window.scrollTo(0, top + h * {frac});
                }}"""
            )
            await page.wait_for_timeout(780 if sel == "#clients" else 420)
            await snap(fname, lbl)

        await page.evaluate("window.scrollTo(0, 0)")
        await page.wait_for_timeout(300)
        d_fps = await measure_scroll_fps(page)

        # Keyboard Tab audit + Drawer Escape check
        await page.evaluate("window.scrollTo(0, 0)")
        await page.wait_for_timeout(200)
        await page.keyboard.press("Tab")
        tab_first = await page.evaluate("document.activeElement?.className || document.activeElement?.tagName")
        await page.keyboard.press("Tab")
        tab_second = await page.evaluate("document.activeElement?.textContent?.trim()")
        await page.click("[data-open-enquiry]")
        await page.wait_for_timeout(250)
        drawer_open = await page.evaluate("!document.getElementById('project-drawer').hidden")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(200)
        drawer_closed = await page.evaluate("document.getElementById('project-drawer').hidden")

        # Work & About pages desktop shots
        pages_shots = []
        await page.goto(f"{base}/work.html", wait_until="networkidle")
        await page.wait_for_timeout(450)
        fp = SHOTS / "d_work_gallery.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: Gallery", fp))

        await page.click("[data-view-btn='filmstrip']")
        await page.wait_for_timeout(350)
        await page.click("#film-next")
        await page.evaluate("window.scrollTo(0, 0)")
        await page.wait_for_timeout(450)
        fp = SHOTS / "d_work_filmstrip.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: Filmstrip", fp))

        await page.click("[data-view-btn='list']")
        await page.wait_for_timeout(350)
        fp = SHOTS / "d_work_list.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: List", fp))

        await page.goto(f"{base}/about.html", wait_until="networkidle")
        await page.wait_for_timeout(550)
        fp = SHOTS / "d_about_hero.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: 2.5D Depth", fp))

        await page.evaluate("document.querySelector('.reel-section')?.scrollIntoView()")
        await page.wait_for_timeout(500)
        fp = SHOTS / "d_about_reel.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: Launch Reel", fp))

        # Motion Off toggle check
        await page.evaluate("document.getElementById('footer')?.scrollIntoView()")
        await page.wait_for_timeout(300)
        await page.click("[data-motion-toggle]")
        await page.wait_for_load_state("networkidle")
        await page.wait_for_timeout(280)
        motion_off_persisted = await page.evaluate("document.documentElement.classList.contains('motion-off')")
        fp = SHOTS / "d_motion_off.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: Motion Off", fp))
        # Reset back to Motion On
        await page.evaluate("localStorage.setItem('novark_motion', 'on')")

        report["desktop"] = {
            "loader_ms": loader_ms,
            "stage_ready": stage_ready,
            "poster_hidden": poster_hidden,
            "overflow_x": d_overflow,
            "fps": d_fps,
            "drawer_open_esc": drawer_open and drawer_closed,
            "tab_audit": [tab_first, tab_second],
            "motion_off_persisted": motion_off_persisted,
        }
        await dctx.close()

        # 2. TABLET TOUCH 1024x768
        tctx = await browser.new_context(viewport={"width": 1024, "height": 768}, has_touch=True, reduced_motion="no-preference")
        tpage = await tctx.new_page()
        tpage.on("pageerror", lambda e: report["errors"].append(f"tablet pageerror: {e}"))
        await tpage.goto(f"{base}/index.html", wait_until="domcontentloaded")
        await tpage.wait_for_selector("#loader", state="hidden", timeout=8000)
        await tpage.wait_for_timeout(400)
        t_touch_flag = await tpage.evaluate("document.documentElement.classList.contains('touch')")
        t_overflow_home = await tpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")

        mt_shots = []
        fp = SHOTS / "t_home.png"
        await tpage.screenshot(path=str(fp))
        mt_shots.append(("Tablet 1024 Home", fp))

        await tpage.goto(f"{base}/work.html", wait_until="networkidle")
        await tpage.click("[data-view-btn='filmstrip']")
        await tpage.wait_for_timeout(350)
        await tpage.click("#film-next")
        await tpage.evaluate("window.scrollTo(0, 0)")
        await tpage.wait_for_timeout(550)
        t_film_scroll = await tpage.evaluate("document.querySelector('.filmstrip-stage')?.scrollLeft || 0")
        t_overflow_work = await tpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        fp = SHOTS / "t_work_film.png"
        await tpage.screenshot(path=str(fp))
        mt_shots.append(("Tablet 1024 Filmstrip", fp))
        report["tablet"] = {"html_touch": t_touch_flag, "overflow_home": t_overflow_home, "overflow_work": t_overflow_work, "filmstrip_touch_scroll_left": t_film_scroll}
        await tctx.close()

        # 3. MOBILE 390x844 (4x CPU Throttled)
        mctx = await browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            reduced_motion="no-preference",
        )
        mpage = await mctx.new_page()
        cdp = await mctx.new_cdp_session(mpage)
        await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        mpage.on("pageerror", lambda e: report["errors"].append(f"mobile pageerror: {e}"))
        mpage.on("response", lambda r: report["failed_requests"].append(f"mobile {r.status} {r.url}") if r.status >= 400 else None)

        mt0 = time.perf_counter()
        await mpage.goto(f"{base}/index.html", wait_until="domcontentloaded")
        await mpage.wait_for_selector("#loader", state="hidden", timeout=9000)
        m_loader_ms = round((time.perf_counter() - mt0) * 1000)
        await mpage.wait_for_timeout(500)

        m_overflow = await mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        m_poster_hidden = await mpage.evaluate("document.getElementById('scene-poster')?.classList.contains('is-hidden')")
        fp = SHOTS / "m_01_hero.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append((f"Mobile 390 Hero ({m_loader_ms}ms)", fp))

        await mpage.evaluate("""() => {
          const el = document.querySelector('#story-open');
          if (!el) return;
          const top = el.getBoundingClientRect().top + window.scrollY;
          const h = Math.max(1, el.offsetHeight - window.innerHeight);
          window.scrollTo(0, top + h * 0.45);
        }""")
        await mpage.wait_for_timeout(450)
        fp = SHOTS / "m_02_open.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append(("Mobile 390 Story Open", fp))

        await mpage.evaluate("document.querySelector('#services')?.scrollIntoView()")
        await mpage.wait_for_timeout(400)
        fp = SHOTS / "m_03_services.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append(("Mobile 390 Services", fp))

        await mpage.evaluate("window.scrollTo(0, 0)")
        m_fps = await measure_scroll_fps(mpage, total_steps=12)

        await mpage.goto(f"{base}/work.html", wait_until="networkidle")
        await mpage.wait_for_timeout(350)
        fp = SHOTS / "m_04_work.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append(("Mobile 390 Work", fp))

        report["mobile"] = {
            "loader_4x_ms": m_loader_ms,
            "overflow_x": m_overflow,
            "poster_hidden": m_poster_hidden,
            "fps_4x": m_fps,
        }
        await mctx.close()
        await browser.close()

    make_contact_sheet(home_shots, ARTIFACTS / "verify_home_desktop.png", cols=3)
    make_contact_sheet(pages_shots, ARTIFACTS / "verify_pages_desktop.png", cols=3)
    make_contact_sheet(mt_shots, ARTIFACTS / "verify_mobile_tablet.png", cols=3)

    httpd.shutdown()
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
