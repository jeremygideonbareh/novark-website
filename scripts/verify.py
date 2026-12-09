"""
Real-GPU Playwright verification + contact-sheet generator for novark v2
(HALDE/Scrollcraft 4-plane hero + Duo Studio recreation).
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
SHOTS = ARTIFACTS / "scratch" / "verify_v2"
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
        tile = Image.new("RGB", (thumb_w, th + 36), (18, 18, 17))
        tile.paste(resized, (0, 36))
        d = ImageDraw.Draw(tile)
        d.text((12, 8), label, fill=(242, 242, 238), font=font)
        thumbs.append(tile)

    rows = (len(thumbs) + cols - 1) // cols
    cell_h = max(t.height for t in thumbs)
    sheet = Image.new("RGB", (cols * thumb_w, rows * cell_h), (10, 10, 10))
    for i, t in enumerate(thumbs):
        sheet.paste(t, ((i % cols) * thumb_w, (i // cols) * cell_h))
    sheet.save(out_path, "PNG", optimize=True)


async def measure_scroll_fps(page, total_steps=16):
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
        await page.wait_for_timeout(80)
    deltas = await page.evaluate("() => { window.__fpsActive = false; return window.__fpsFrames.slice(1); }")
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
        await page.wait_for_load_state("networkidle")
        await page.wait_for_timeout(350)

        d_overflow = await page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        home_shots = []

        async def snap(name, label):
            fp = SHOTS / f"{name}.png"
            await page.screenshot(path=str(fp))
            home_shots.append((label, fp))

        await snap("d_01_hero_day", f"Hero Day 0% ({loader_ms}ms)")

        targets = [
            ("d_02_hero_mid", "Hero Mid-Tuck 48%", "#hero", 0.48),
            ("d_03_hero_dusk", "Hero Blue Hour 92%", "#hero", 0.92),
            ("d_04_anchor_open", "Duo VA Open (0%)", "#studio-anchor", "anchor_0"),
            ("d_04b_anchor_closing", "Duo VA Closing (30%)", "#anchor-collapse-spacer", "anchor_30"),
            ("d_04c_anchor_red", "Duo VA Red Wipe (85%)", "#anchor-collapse-spacer", "anchor_85"),
            ("d_05_work", "Selected Work Over VA", "#selected-work", "work_mid"),
            ("d_06_manifesto", "Manifesto & Proof", "#about-teaser", 0.45),
            ("d_07_srv_stone", "Services: Stone Band", "#services", 0.28),
            ("d_08_srv_red", "Services: Vermilion Band", "#services", 0.56),
            ("d_09_clients", "Process & Client Wall", "#clients", 0.35),
            ("d_10_footer", "Footer 4-Plane Parallax", "#footer", "footer_mid"),
        ]
        for fname, lbl, sel, frac in targets:
            if isinstance(frac, str):
                await page.evaluate(
                    f"""() => {{
                      const anchor = document.querySelector('#studio-anchor');
                      const spacer = document.querySelector('#anchor-collapse-spacer');
                      const work = document.querySelector('#selected-work');
                      if (!anchor) return;
                      const anchorTop = anchor.getBoundingClientRect().top + window.scrollY;
                      const sh = spacer ? spacer.offsetHeight : window.innerHeight * 1.15;
                      if ('{frac}' === 'anchor_0') window.scrollTo(0, anchorTop);
                      else if ('{frac}' === 'anchor_30') window.scrollTo(0, anchorTop + sh * 0.30);
                      else if ('{frac}' === 'anchor_85') window.scrollTo(0, anchorTop + sh * 0.85);
                      else if ('{frac}' === 'work_mid' && work) {{
                        const wt = work.getBoundingClientRect().top + window.scrollY;
                        window.scrollTo(0, wt + window.innerHeight * 0.08);
                      }}
                      else if ('{frac}' === 'footer_mid') {{
                        const fs = document.querySelector('#footer .footer-scene');
                        if (fs) {{
                          const ftop = fs.getBoundingClientRect().top + window.scrollY;
                          window.scrollTo(0, ftop + Math.max(1, fs.offsetHeight - window.innerHeight) * 0.82);
                        }}
                      }}
                    }}"""
                )
            else:
                await page.evaluate(
                    f"""() => {{
                      const el = document.querySelector('{sel}');
                      if (!el) return;
                      const top = el.getBoundingClientRect().top + window.scrollY;
                      const h = Math.max(1, el.offsetHeight - window.innerHeight);
                      window.scrollTo(0, top + (el.offsetHeight > window.innerHeight ? h * {frac} : el.offsetHeight * {frac * 0.6}));
                    }}"""
                )
            await page.wait_for_timeout(720 if sel == "#about-teaser" else 420)
            await snap(fname, lbl)

        await page.evaluate("window.scrollTo(0, 0)")
        await page.wait_for_timeout(250)
        d_fps = await measure_scroll_fps(page)

        # Test AM/PM Theme Toggle + Menu + Drawer + Tab
        await page.evaluate("window.scrollTo(0, 0)")
        await page.wait_for_timeout(150)
        await page.keyboard.press("Tab")
        tab_first = await page.evaluate("document.activeElement?.className")
        await page.keyboard.press("Tab")
        tab_second = await page.evaluate("document.activeElement?.textContent?.trim()")

        await page.click("[data-open-enquiry]")
        await page.wait_for_timeout(200)
        drawer_open = await page.evaluate("!document.getElementById('project-drawer').hidden")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(180)
        drawer_closed = await page.evaluate("document.getElementById('project-drawer').hidden")

        # PM mode screenshot
        pages_shots = []
        await page.click("[data-theme-toggle]")
        await page.evaluate("document.querySelector('#studio-anchor')?.scrollIntoView()")
        await page.wait_for_timeout(350)
        pm_active = await page.evaluate("document.documentElement.classList.contains('theme-pm')")
        fp = SHOTS / "d_pm_mode.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Home: PM Dark Mode", fp))
        await page.evaluate("localStorage.setItem('novark_theme', 'am')")

        # Interactive PC / Mobile Device Viewer test right from Home Selected Work!
        await page.evaluate("document.querySelector('#work-teaser [data-inspect]')?.scrollIntoView({block: 'center'})")
        await page.wait_for_timeout(300)
        await page.click("#work-teaser [data-inspect='savor-by-dee']")
        await page.wait_for_timeout(450)
        home_viewer_pc = await page.evaluate("!document.getElementById('site-viewer')?.hidden")
        fp = SHOTS / "d_home_viewer_pc.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Home: Viewer (PC)", fp))

        await page.click("[data-viewer-mode='mobile']")
        await page.wait_for_timeout(400)
        fp = SHOTS / "d_home_viewer_mob.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Home: Viewer (Mobile)", fp))
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(180)

        # Work page (Grid / Gallery / Viewer Both / List)
        await page.goto(f"{base}/work.html", wait_until="networkidle")
        await page.wait_for_timeout(400)
        fp = SHOTS / "d_work_grid.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: Duo Grid", fp))

        await page.click("[data-view-btn='gallery']")
        await page.wait_for_timeout(400)
        fp = SHOTS / "d_work_gallery.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: Gallery", fp))

        await page.click("#view-gallery [data-inspect='robert-junior']")
        await page.wait_for_timeout(450)
        await page.click("[data-viewer-mode='both']")
        await page.wait_for_timeout(400)
        modal_open = await page.evaluate("!document.getElementById('site-viewer').hidden") and home_viewer_pc
        fp = SHOTS / "d_work_modal.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: Viewer (Both)", fp))
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(180)

        await page.click("[data-view-btn='list']")
        await page.wait_for_timeout(350)
        fp = SHOTS / "d_work_list.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("Work: List", fp))

        # About page
        await page.goto(f"{base}/about.html", wait_until="networkidle")
        await page.wait_for_timeout(500)
        fp = SHOTS / "d_about_hero.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: 2.5D Depth", fp))

        await page.evaluate("document.querySelector('.studio-centerpiece')?.scrollIntoView()")
        await page.wait_for_timeout(350)
        fp = SHOTS / "d_about_trio.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: VA Trio", fp))

        await page.evaluate("document.querySelector('.reel-section')?.scrollIntoView()")
        await page.wait_for_timeout(450)
        fp = SHOTS / "d_about_reel.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: Launch Reel", fp))

        await page.evaluate("document.querySelector('#footer .footer-base')?.scrollIntoView({block: 'end'})")
        await page.wait_for_timeout(250)
        await page.click("[data-motion-toggle]")
        await page.wait_for_load_state("networkidle")
        await page.evaluate("document.getElementById('footer')?.scrollIntoView()")
        await page.wait_for_timeout(280)
        motion_off_persisted = await page.evaluate("document.documentElement.classList.contains('motion-off')")
        fp = SHOTS / "d_motion_off.png"
        await page.screenshot(path=str(fp))
        pages_shots.append(("About: Motion Off", fp))
        await page.evaluate("localStorage.setItem('novark_motion', 'on')")

        report["desktop"] = {
            "loader_ms": loader_ms,
            "overflow_x": d_overflow,
            "fps": d_fps,
            "pm_mode": pm_active,
            "drawer_open_esc": drawer_open and drawer_closed,
            "modal_open": modal_open,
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
        await tpage.wait_for_load_state("networkidle")
        await tpage.wait_for_timeout(350)
        t_touch = await tpage.evaluate("document.documentElement.classList.contains('touch')")
        t_overflow_home = await tpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")

        mt_shots = []
        fp = SHOTS / "t_home.png"
        await tpage.screenshot(path=str(fp))
        mt_shots.append(("Tablet 1024 Hero", fp))

        await tpage.goto(f"{base}/work.html", wait_until="networkidle")
        await tpage.wait_for_timeout(300)
        t_overflow_work = await tpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        fp = SHOTS / "t_work.png"
        await tpage.screenshot(path=str(fp))
        mt_shots.append(("Tablet 1024 Work Grid", fp))
        report["tablet"] = {"html_touch": t_touch, "overflow_home": t_overflow_home, "overflow_work": t_overflow_work}
        await tctx.close()

        # 3. MOBILE 390x844 (4x CPU Throttled)
        mctx = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, reduced_motion="no-preference")
        mpage = await mctx.new_page()
        cdp = await mctx.new_cdp_session(mpage)
        await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        mpage.on("pageerror", lambda e: report["errors"].append(f"mobile pageerror: {e}"))
        mpage.on("response", lambda r: report["failed_requests"].append(f"mobile {r.status} {r.url}") if r.status >= 400 else None)

        mt0 = time.perf_counter()
        await mpage.goto(f"{base}/index.html", wait_until="domcontentloaded")
        await mpage.wait_for_selector("#loader", state="hidden", timeout=9000)
        m_loader_ms = round((time.perf_counter() - mt0) * 1000)
        await mpage.wait_for_load_state("networkidle")
        await mpage.wait_for_timeout(400)
        m_overflow = await mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")

        fp = SHOTS / "m_01_hero.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append((f"Mobile 390 Hero ({m_loader_ms}ms)", fp))

        await mpage.evaluate("window.scrollTo(0, document.querySelector('#hero').offsetHeight * 0.45)")
        await mpage.wait_for_timeout(350)
        fp = SHOTS / "m_02_dusk.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append(("Mobile 390 Hero Dusk", fp))

        await mpage.evaluate("document.querySelector('#services')?.scrollIntoView()")
        await mpage.wait_for_timeout(350)
        fp = SHOTS / "m_03_services.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append(("Mobile 390 Services", fp))

        await mpage.evaluate("window.scrollTo(0, 0)")
        m_fps = await measure_scroll_fps(mpage, total_steps=12)

        await mpage.goto(f"{base}/work.html", wait_until="networkidle")
        await mpage.wait_for_timeout(300)
        fp = SHOTS / "m_04_work.png"
        await mpage.screenshot(path=str(fp))
        mt_shots.append(("Mobile 390 Work", fp))

        report["mobile"] = {"loader_4x_ms": m_loader_ms, "overflow_x": m_overflow, "fps_4x": m_fps}
        await mctx.close()
        await browser.close()

    make_contact_sheet(home_shots, ARTIFACTS / "verify_v2_home.png", cols=3)
    make_contact_sheet(pages_shots, ARTIFACTS / "verify_v2_pages.png", cols=3)
    make_contact_sheet(mt_shots, ARTIFACTS / "verify_v2_mobile.png", cols=3)

    httpd.shutdown()
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
