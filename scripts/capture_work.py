"""
Capture fresh desktop (1440x900) and phone (390x844) screenshots of Jeremy's
confirmed live client websites, plus generate editorial prototype plates for
AI Chatbot & Online Store filters and the Open Graph cover card.
"""
import asyncio
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
WORK_DIR = ROOT / "assets" / "img" / "work"
IMG_DIR = ROOT / "assets" / "img"
FONT_DIR = ROOT / "assets" / "fonts"
WORK_DIR.mkdir(parents=True, exist_ok=True)

SITES = [
    ("robertjunior", "https://robertjunior.in", "Robert Junior Patisserie"),
    ("savorbydee", "https://savorbydee.in", "Savor by Dee"),
    ("meghalayamun", "https://meghalayamun.in", "Meghalaya MUN"),
    ("aidenstore", "https://aidenstore.in", "Aiden Store"),
]


def save_webp_variants(png_path: Path, out_base: Path, desktop_w: int, phone_w: int = 700):
    with Image.open(png_path) as im:
        rgb = im.convert("RGB")
        # Full desktop
        if rgb.width > desktop_w:
            h = int(rgb.height * (desktop_w / rgb.width))
            d_img = rgb.resize((desktop_w, h), Image.Resampling.LANCZOS)
        else:
            d_img = rgb
        d_img.save(out_base.with_suffix(".webp"), "WEBP", quality=86, method=6)
        # -s phone variant
        sh = int(rgb.height * (phone_w / rgb.width))
        s_img = rgb.resize((phone_w, sh), Image.Resampling.LANCZOS)
        s_img.save(out_base.parent / f"{out_base.name}-s.webp", "WEBP", quality=82, method=6)
    png_path.unlink(missing_ok=True)


def make_fallback_card(out_base: Path, title: str, url: str, mobile: bool = False):
    w, h = (390, 844) if mobile else (1440, 900)
    img = Image.new("RGB", (w, h), (243, 242, 238))
    draw = ImageDraw.Draw(img)
    f_lg = ImageFont.truetype(str(FONT_DIR / "Outfit-Bold.ttf"), 34 if mobile else 64)
    f_sm = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Regular.ttf"), 16 if mobile else 22)
    draw.rectangle([28, 28, w - 28, h - 28], outline=(17, 17, 16), width=2)
    draw.text((56, 72), "LIVE CLIENT PREVIEW", fill=(217, 67, 38), font=f_sm)
    draw.text((56, 120), title, fill=(17, 17, 16), font=f_lg)
    draw.text((56, h - 96), url, fill=(87, 85, 79), font=f_sm)
    tmp = out_base.with_suffix(".png")
    img.save(tmp)
    save_webp_variants(tmp, out_base, w, 390 if mobile else 700)


def make_prototype_plates():
    """Create crisp editorial UI mockup plates for AI Chatbot & Online Store prototype entries."""
    f_display = ImageFont.truetype(str(FONT_DIR / "Outfit-SemiBold.ttf"), 42)
    f_title = ImageFont.truetype(str(FONT_DIR / "Outfit-Bold.ttf"), 26)
    f_body = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Regular.ttf"), 20)
    f_mono = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Medium.ttf"), 15)

    # 1. AI Chatbot Desktop + Mobile
    w, h = 1440, 900
    im = Image.new("RGB", (w, h), (234, 232, 224))
    d = ImageDraw.Draw(im)
    # Minimal studio frame
    d.rectangle([120, 72, 1320, 828], fill=(250, 249, 246), outline=(210, 207, 198), width=2)
    d.rectangle([120, 72, 1320, 140], fill=(17, 17, 16))
    d.text((160, 95), "CONCIERGE ASSISTANT  ·  24/7 WHATSAPP & WEB BOOKING", fill=(243, 242, 238), font=f_mono)
    d.text((160, 188), "Automated order triage & instant replies", fill=(17, 17, 16), font=f_display)
    # Chat thread bubbles
    d.rectangle([160, 280, 680, 360], fill=(238, 236, 228))
    d.text((186, 306), "Hi, can I order a 2kg custom cake for Friday?", fill=(17, 17, 16), font=f_body)
    d.rectangle([480, 396, 1260, 520], fill=(17, 17, 16))
    d.text((512, 422), "Yes — Friday slots are open. Pick sponge, filling,", fill=(243, 242, 238), font=f_body)
    d.text((512, 456), "and delivery pin below to lock your booking.", fill=(243, 242, 238), font=f_body)
    d.rectangle([160, 560, 620, 636], fill=(238, 236, 228))
    d.text((186, 585), "Belgian dark chocolate · Laitumkhrah · 4 PM", fill=(17, 17, 16), font=f_body)
    d.rectangle([560, 672, 1260, 770], fill=(217, 67, 38))
    d.text((592, 706), "Slot reserved  ·  Summary sent to studio WhatsApp", fill=(250, 249, 246), font=f_title)
    tmp = WORK_DIR / "chatbot-desktop.png"
    im.save(tmp)
    save_webp_variants(tmp, WORK_DIR / "chatbot-desktop", 1440, 700)

    # Mobile version
    mw, mh = 390, 844
    mim = Image.new("RGB", (mw, mh), (250, 249, 246))
    md = ImageDraw.Draw(mim)
    f_mb = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Regular.ttf"), 15)
    f_mt = ImageFont.truetype(str(FONT_DIR / "Outfit-SemiBold.ttf"), 20)
    md.rectangle([0, 0, mw, 76], fill=(17, 17, 16))
    md.text((24, 28), "CONCIERGE CHATBOT", fill=(243, 242, 238), font=f_mt)
    md.rectangle([24, 120, 310, 195], fill=(234, 232, 224))
    md.text((40, 146), "Available slots for Friday?", fill=(17, 17, 16), font=f_mb)
    md.rectangle([60, 220, 366, 330], fill=(17, 17, 16))
    md.text((78, 244), "Open at 11 AM, 2 PM, 4 PM.", fill=(243, 242, 238), font=f_mb)
    md.text((78, 274), "Tap a slot to confirm.", fill=(243, 242, 238), font=f_mb)
    md.rectangle([24, 360, 366, 440], fill=(217, 67, 38))
    md.text((44, 388), "Confirmed · 4 PM Slot", fill=(250, 249, 246), font=f_mt)
    tmp_m = WORK_DIR / "chatbot-mobile.png"
    mim.save(tmp_m)
    save_webp_variants(tmp_m, WORK_DIR / "chatbot-mobile", 390, 390)

    # 2. Online Store Desktop + Mobile
    sim = Image.new("RGB", (w, h), (226, 223, 213))
    sd = ImageDraw.Draw(sim)
    sd.rectangle([100, 64, 1340, 836], fill=(250, 249, 246), outline=(190, 186, 176), width=2)
    sd.text((148, 108), "LOCAL COMMERCE ENGINE  ·  CATALOG, UPI & WHATSAPP DISPATCH", fill=(87, 85, 79), font=f_mono)
    sd.text((148, 152), "Frictionless mobile checkout for local retail", fill=(17, 17, 16), font=f_display)
    # 3 crisp product slots
    cols = [(148, 496), (540, 888), (932, 1280)]
    labels = [("01  Single-Origin Roast", "Rs 480"), ("02  Ceramic Pour-Over", "Rs 1,250"), ("03  Linen Gift Box", "Rs 1,890")]
    for (x1, x2), (lbl, price) in zip(cols, labels):
        sd.rectangle([x1, 260, x2, 620], fill=(234, 232, 224))
        sd.rectangle([x1 + 28, 290, x2 - 28, 590], fill=(212, 208, 198))
        sd.text((x1, 644), lbl, fill=(17, 17, 16), font=f_title)
        sd.text((x1, 684), price, fill=(87, 85, 79), font=f_body)
        sd.rectangle([x1, 730, x1 + 176, 778], fill=(17, 17, 16))
        sd.text((x1 + 26, 742), "+ ADD TO BAG", fill=(250, 249, 246), font=f_mono)
    tmp_s = WORK_DIR / "store-desktop.png"
    sim.save(tmp_s)
    save_webp_variants(tmp_s, WORK_DIR / "store-desktop", 1440, 700)

    smim = Image.new("RGB", (mw, mh), (250, 249, 246))
    smd = ImageDraw.Draw(smim)
    smd.text((24, 36), "ONLINE STOREFRONT", fill=(87, 85, 79), font=f_mb)
    smd.rectangle([24, 84, 366, 440], fill=(234, 232, 224))
    smd.text((24, 466), "Ceramic Pour-Over Set", fill=(17, 17, 16), font=f_mt)
    smd.text((24, 502), "In stock · Same-day local dispatch", fill=(87, 85, 79), font=f_mb)
    smd.rectangle([24, 560, 366, 616], fill=(17, 17, 16))
    smd.text((88, 578), "CHECKOUT VIA UPI", fill=(250, 249, 246), font=f_mb)
    tmp_sm = WORK_DIR / "store-mobile.png"
    smim.save(tmp_sm)
    save_webp_variants(tmp_sm, WORK_DIR / "store-mobile", 390, 390)


def make_og_cover():
    w, h = 1200, 630
    im = Image.new("RGB", (w, h), (10, 10, 10))
    d = ImageDraw.Draw(im)
    # Subtle rule frame
    d.rectangle([48, 48, w - 48, h - 48], outline=(38, 38, 36), width=1)
    f_tag = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Regular.ttf"), 24)
    f_big = ImageFont.truetype(str(FONT_DIR / "Outfit-Bold.ttf"), 72)
    f_sub = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Medium.ttf"), 20)
    # Draw scaled novark peak + dot vector mark cleanly
    # Peak coords around center (600, 210)
    cx, cy = 600, 210
    s = 2.0
    def pt(x, y):
        return (cx + (x - 443) * s, cy + (y - 130) * s)
    d.polygon([pt(397, 176), pt(412, 176), pt(443.4, 114), pt(443.4, 84)], fill=(255, 255, 255))
    d.polygon([pt(442.8, 84), pt(442.8, 114), pt(474, 176), pt(489, 176)], fill=(255, 255, 255))
    dx, dy = pt(443, 158)
    r = 9.5 * s
    d.ellipse([dx - r, dy - r, dx + r, dy + r], fill=(217, 67, 38))
    d.text((w // 2, 370), "novark", fill=(255, 255, 255), font=f_big, anchor="mm")
    d.text((w // 2, 445), "We build what brings customers.", fill=(214, 212, 204), font=f_tag, anchor="mm")
    d.text((w // 2, 536), "WEBSITES  ·  AI CHATBOTS  ·  ONLINE STORES", fill=(140, 138, 132), font=f_sub, anchor="mm")
    im.save(IMG_DIR / "og-cover.png", "PNG", optimize=True)


async def capture_all():
    make_prototype_plates()
    make_og_cover()

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
        )
        for slug, url, title in SITES:
            print(f"Capturing {slug} ({url})...")
            # Desktop 1440x900
            ctx = await browser.new_context(
                viewport={"width": 1440, "height": 900},
                reduced_motion="no-preference",
            )
            page = await ctx.new_page()
            try:
                resp = await page.goto(url, wait_until="networkidle", timeout=25000)
                await page.wait_for_timeout(2800)
                if resp and resp.status < 400:
                    tmp = WORK_DIR / f"{slug}-desktop.png"
                    await page.screenshot(path=str(tmp))
                    save_webp_variants(tmp, WORK_DIR / f"{slug}-desktop", 1440, 700)
                    print(f"  OK desktop {slug} (status {resp.status})")
                else:
                    raise RuntimeError(f"HTTP {resp.status if resp else 'none'}")
            except Exception as e:
                print(f"  WARN desktop {slug}: {e} -> fallback plate")
                make_fallback_card(WORK_DIR / f"{slug}-desktop", title, url, mobile=False)
            await ctx.close()

            # Phone 390x844
            mctx = await browser.new_context(
                viewport={"width": 390, "height": 844},
                is_mobile=True,
                has_touch=True,
                reduced_motion="no-preference",
            )
            mpage = await mctx.new_page()
            try:
                resp = await mpage.goto(url, wait_until="networkidle", timeout=25000)
                await mpage.wait_for_timeout(2800)
                if resp and resp.status < 400:
                    tmp = WORK_DIR / f"{slug}-mobile.png"
                    await mpage.screenshot(path=str(tmp))
                    save_webp_variants(tmp, WORK_DIR / f"{slug}-mobile", 390, 390)
                    print(f"  OK mobile {slug} (status {resp.status})")
                else:
                    raise RuntimeError(f"HTTP {resp.status if resp else 'none'}")
            except Exception as e:
                print(f"  WARN mobile {slug}: {e} -> fallback plate")
                make_fallback_card(WORK_DIR / f"{slug}-mobile", title, url, mobile=True)
            await mctx.close()

        await browser.close()


if __name__ == "__main__":
    asyncio.run(capture_all())
