"""
Capture full-page scrollable desktop (1440w -> 1200w) and mobile (390w -> 420w) WebPs
for all live client sites so the interactive PC/Mobile Device Viewer can scroll every launch.
"""
import asyncio
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
WORK_DIR = ROOT / "assets" / "img" / "work"
WORK_DIR.mkdir(parents=True, exist_ok=True)

SITES = [
    ("robertjunior", "https://robertjunior.in"),
    ("savorbydee", "https://savorbydee.in"),
    ("meghalayamun", "https://meghalayamun.in"),
    ("aidenstore", "https://aidenstore.in"),
]


async def capture_one(context_args, browser, slug, url, tag, target_w, max_h, quality):
    ctx = await browser.new_context(**context_args)
    page = await ctx.new_page()
    out_path = WORK_DIR / f"{slug}-full-{tag}.webp"
    try:
        await page.goto(url, wait_until="domcontentloaded", timeout=18000)
        try:
            await page.wait_for_load_state("networkidle", timeout=8000)
        except Exception:
            pass
        await page.wait_for_timeout(900)
        # Scroll cleanly down once so lazy images/sections hydrate, then return to top
        await page.evaluate(
            """async () => {
              const h = Math.min(document.body.scrollHeight, 3600);
              for (let y = 0; y <= h; y += 520) {
                window.scrollTo(0, y);
                await new Promise(r => setTimeout(r, 120));
              }
              window.scrollTo(0, 0);
            }"""
        )
        await page.wait_for_timeout(450)
        raw = await page.screenshot(full_page=True, type="png")
        im = Image.open(BytesIO(raw)).convert("RGB")
        if im.height > max_h:
            im = im.crop((0, 0, im.width, max_h))
        th = int(round(im.height * (target_w / im.width)))
        im = im.resize((target_w, th), Image.Resampling.LANCZOS)
        im.save(out_path, "WEBP", quality=quality, method=5)
        print(f"OK {out_path.name} ({im.width}x{im.height}, {out_path.stat().st_size // 1024}KB)")
    except Exception as exc:
        print(f"WARN {slug}-{tag}: {exc}")
    finally:
        await ctx.close()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
        )
        for slug, url in SITES:
            await capture_one(
                {"viewport": {"width": 1440, "height": 900}, "reduced_motion": "no-preference"},
                browser, slug, url, "desktop", 1200, 3400, 82,
            )
            await capture_one(
                {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True, "reduced_motion": "no-preference"},
                browser, slug, url, "mobile", 420, 3800, 80,
            )
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
