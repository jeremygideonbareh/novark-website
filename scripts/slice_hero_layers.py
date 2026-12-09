"""
Extract pixel-registered RGBA parallax layers from Nano Banana 3 hero plates,
convert editorial studio photography to responsive WebP (+ -s mobile),
and update og-cover.png with the va-dot monogram.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS = Path(r"C:\Users\cloud\.gemini\antigravity\brain\b286f159-11d1-4515-8d74-d76bcac163f0")

SRC_DAY = ARTIFACTS / "hero_day_1796834169114.jpg"
SRC_DUSK = ARTIFACTS / "hero_twilight_bluehour_1796834319585.jpg"
SRC_BG = ARTIFACTS / "hero_day_backdrop_plate_1796834277729.jpg"
SRC_MASK = ARTIFACTS / "hero_mask_3zone_1796834292424.jpg"

SRC_ANCHOR = ARTIFACTS / "studio_anchor_1796834170775.jpg"
SRC_SRV_WEB = ARTIFACTS / "srv_websites_1796834170376.jpg"
SRC_SRV_CHAT = ARTIFACTS / "srv_chatbots_1796834170605.jpg"
SRC_SRV_STORE = ARTIFACTS / "srv_stores_1796834172098.jpg"
SRC_ABOUT = ARTIFACTS / "about_studio_1796834176803.jpg"
SRC_ABOUT_DEPTH = ARTIFACTS / "about_studio_depth_map_v2_1796834305446.jpg"

HERO_DIR = ROOT / "assets" / "img" / "hero"
SRV_DIR = ROOT / "assets" / "img" / "services"
ABOUT_DIR = ROOT / "assets" / "img" / "about"
FONT_DIR = ROOT / "assets" / "fonts"
for d in (HERO_DIR, SRV_DIR, ABOUT_DIR):
    d.mkdir(parents=True, exist_ok=True)


def save_webp_pair(im: Image.Image, out_path: Path, desktop_w: int, phone_w: int, quality: int = 86):
    if im.width != desktop_w:
        dh = int(round(im.height * (desktop_w / im.width)))
        d_im = im.resize((desktop_w, dh), Image.Resampling.LANCZOS)
    else:
        d_im = im
    d_im.save(out_path, "WEBP", quality=quality, method=5)
    sh = int(round(d_im.height * (phone_w / d_im.width)))
    s_im = d_im.resize((phone_w, sh), Image.Resampling.LANCZOS)
    s_im.save(out_path.parent / f"{out_path.stem}-s.webp", "WEBP", quality=max(78, quality - 4), method=5)


def build_hero_layers():
    W, H = 1920, 1080
    day = cv2.resize(cv2.imread(str(SRC_DAY), cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_LANCZOS4)
    dusk = cv2.resize(cv2.imread(str(SRC_DUSK), cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_LANCZOS4)
    bg_day = cv2.resize(cv2.imread(str(SRC_BG), cv2.IMREAD_COLOR), (W, H), interpolation=cv2.INTER_LANCZOS4)
    mask_raw = cv2.resize(cv2.imread(str(SRC_MASK), cv2.IMREAD_GRAYSCALE), (W, H), interpolation=cv2.INTER_NEAREST)

    # Clean L3 (foreground rocks/pines): keep only major lower-left & lower-right components
    l3_bin = (mask_raw >= 195).astype(np.uint8)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(l3_bin, connectivity=8)
    l3_clean = np.zeros_like(l3_bin)
    for idx in range(1, num_labels):
        area = stats[idx, cv2.CC_STAT_AREA]
        bottom = stats[idx, cv2.CC_STAT_TOP] + stats[idx, cv2.CC_STAT_HEIGHT]
        if area > (W * H * 0.015) or bottom >= H - 4:
            l3_clean[labels == idx] = 1

    # L2 covers L2 + L3 so scrolling L3 faster never exposes a gap under L3
    l2_and_l3 = ((mask_raw >= 64) | (l3_clean == 1)).astype(np.uint8)
    # Erode 1px to strip sky fringe around concrete pavilion & ridge, then tight 3x3 AA edge
    l2_eroded = cv2.erode(l2_and_l3, np.ones((3, 3), np.uint8), iterations=1)

    # Smooth feathered alpha channels; zero out alpha < 16/255
    alpha_fg = cv2.GaussianBlur(l3_clean.astype(np.float32) * 255.0, (5, 5), 1.4)
    alpha_fg[alpha_fg < 16] = 0
    alpha_fg = np.clip(alpha_fg, 0, 255).astype(np.uint8)

    alpha_studio = cv2.GaussianBlur(l2_eroded.astype(np.float32) * 255.0, (3, 3), 0.75)
    pavilion_box = cv2.erode((mask_raw >= 115).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1)
    alpha_studio[pavilion_box > 0] = 255
    alpha_studio[alpha_studio < 16] = 0
    alpha_studio = np.clip(alpha_studio, 0, 255).astype(np.uint8)

    # Create dusk version of clean inpainted L0 by matching blue-hour sky/valley color statistics
    sky_mask = mask_raw < 40
    bg_dusk = bg_day.astype(np.float32)
    for c in range(3):
        src_vals = bg_dusk[:, :, c][sky_mask]
        ref_vals = dusk[:, :, c][sky_mask].astype(np.float32)
        gain = (ref_vals.std() + 1e-5) / (src_vals.std() + 1e-5)
        bg_dusk[:, :, c] = (bg_dusk[:, :, c] - src_vals.mean()) * gain + ref_vals.mean()
    bg_dusk = np.clip(bg_dusk, 0, 255).astype(np.uint8)
    # Blend only upper clean sky (above pavilion roofline y < 400) to avoid baking pavilion silhouette into L0
    upper_sky = np.clip((400.0 - np.arange(H, dtype=np.float32)) / 80.0, 0.0, 1.0)[:, None, None]
    bg_dusk = np.clip(dusk * upper_sky + bg_dusk * (1.0 - upper_sky), 0, 255).astype(np.uint8)

    # Save L0 Day & Dusk (RGB)
    save_webp_pair(Image.fromarray(cv2.cvtColor(bg_day, cv2.COLOR_BGR2RGB)), HERO_DIR / "l0-day.webp", 1920, 960, quality=85)
    save_webp_pair(Image.fromarray(cv2.cvtColor(bg_dusk, cv2.COLOR_BGR2RGB)), HERO_DIR / "l0-dusk.webp", 1920, 960, quality=85)

    # Save L2 Studio & Ridge Day & Dusk (RGBA)
    for tag, src in (("day", day), ("dusk", dusk)):
        rgba = np.dstack([cv2.cvtColor(src, cv2.COLOR_BGR2RGB), alpha_studio])
        save_webp_pair(Image.fromarray(rgba, "RGBA"), HERO_DIR / f"l2-studio-{tag}.webp", 1920, 960, quality=86)

    # Save L3 Foreground Rocks & Pines Day & Dusk (RGBA)
    for tag, src in (("day", day), ("dusk", dusk)):
        rgba = np.dstack([cv2.cvtColor(src, cv2.COLOR_BGR2RGB), alpha_fg])
        save_webp_pair(Image.fromarray(rgba, "RGBA"), HERO_DIR / f"l3-fg-{tag}.webp", 1920, 960, quality=86)

    print("Hero 4-plane layers extracted OK.")


def convert_editorial_photos():
    # Clean old Blender multi-layer renders from services
    for old in SRV_DIR.glob("*-l*"):
        old.unlink()

    save_webp_pair(Image.open(SRC_ANCHOR).convert("RGB"), ROOT / "assets" / "img" / "studio-anchor.webp", 1080, 640, quality=86)
    save_webp_pair(Image.open(SRC_SRV_WEB).convert("RGB"), SRV_DIR / "srv-websites.webp", 1200, 700, quality=86)
    save_webp_pair(Image.open(SRC_SRV_CHAT).convert("RGB"), SRV_DIR / "srv-chatbots.webp", 1200, 700, quality=86)
    save_webp_pair(Image.open(SRC_SRV_STORE).convert("RGB"), SRV_DIR / "srv-stores.webp", 1200, 700, quality=86)

    # About 3:4 portrait + aligned depth map
    ab_im = Image.open(SRC_ABOUT).convert("RGB")
    save_webp_pair(ab_im, ABOUT_DIR / "studio.webp", 960, 600, quality=86)
    depth_im = Image.open(SRC_ABOUT_DEPTH).convert("L").resize((960, int(round(ab_im.height * (960 / ab_im.width)))), Image.Resampling.LANCZOS)
    depth_im.save(ABOUT_DIR / "studio-depth.png", "PNG", optimize=True)
    print("Editorial photos converted OK.")


def update_og_cover():
    w, h = 1200, 630
    im = Image.new("RGB", (w, h), (13, 13, 12))
    d = ImageDraw.Draw(im)
    d.rectangle([48, 48, w - 48, h - 48], outline=(42, 40, 38), width=1)
    f_big = ImageFont.truetype(str(FONT_DIR / "BarlowCondensed-ExtraBold.ttf"), 74)
    f_tag = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Regular.ttf"), 24)
    f_sub = ImageFont.truetype(str(FONT_DIR / "PlusJakartaSans-Medium.ttf"), 18)

    # va• monogram centered at (600, 200)
    cx, cy, s = 600, 200, 1.85
    def pt(x, y):
        return (cx + (x - 427.5) * s, cy + (y - 130) * s)
    d.polygon([pt(366, 84), pt(381, 84), pt(412.4, 146), pt(412.4, 176)], fill=(242, 242, 238))
    d.polygon([pt(412, 146), pt(412, 176), pt(443.4, 114), pt(443.4, 84)], fill=(242, 242, 238))
    d.polygon([pt(442.8, 84), pt(442.8, 114), pt(474, 176), pt(489, 176)], fill=(242, 242, 238))
    dx, dy = pt(443, 158)
    r = 9.5 * s
    d.ellipse([dx - r, dy - r, dx + r, dy + r], fill=(217, 67, 38))

    d.text((w // 2, 355), "NOVARK STUDIO", fill=(242, 242, 238), font=f_big, anchor="mm")
    d.text((w // 2, 428), "We build what brings customers.", fill=(200, 196, 188), font=f_tag, anchor="mm")
    d.text((w // 2, 526), "WEBSITES  ·  AI CHATBOTS  ·  ONLINE STORES", fill=(140, 136, 128), font=f_sub, anchor="mm")
    im.save(ROOT / "assets" / "img" / "og-cover.png", "PNG", optimize=True)


def _center_crop_resize(im: Image.Image, target_w: int, target_h: int) -> Image.Image:
    src_ratio = im.width / im.height
    dst_ratio = target_w / target_h
    if src_ratio > dst_ratio:
        crop_w = int(round(im.height * dst_ratio))
        left = (im.width - crop_w) // 2
        box = (left, 0, left + crop_w, im.height)
    else:
        crop_h = int(round(im.width / dst_ratio))
        top = (im.height - crop_h) // 2
        box = (0, top, im.width, top + crop_h)
    return im.crop(box).resize((target_w, target_h), Image.Resampling.LANCZOS)


def build_prototype_work_plates():
    work_dir = ROOT / "assets" / "img" / "work"
    work_dir.mkdir(parents=True, exist_ok=True)
    specs = [
        ("chatbot", SRC_SRV_CHAT),
        ("store", SRC_SRV_STORE),
    ]
    for slug, src in specs:
        im = Image.open(src).convert("RGB")
        _center_crop_resize(im, 1280, 800).save(work_dir / f"{slug}-desktop.webp", "WEBP", quality=86, method=5)
        _center_crop_resize(im, 720, 450).save(work_dir / f"{slug}-desktop-s.webp", "WEBP", quality=82, method=5)
        _center_crop_resize(im, 420, 910).save(work_dir / f"{slug}-mobile.webp", "WEBP", quality=84, method=5)
        _center_crop_resize(im, 280, 606).save(work_dir / f"{slug}-mobile-s.webp", "WEBP", quality=80, method=5)
    print("Prototype work plates extracted OK.")


if __name__ == "__main__":
    build_hero_layers()
    convert_editorial_photos()
    build_prototype_work_plates()
    update_og_cover()
