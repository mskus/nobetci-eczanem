#!/usr/bin/env python3
"""
Studio-grade Google Play Store graphic renderer using Playwright Chromium + AI studio backdrops.
Reuses the 15-language locale definitions from scripts/generate-play-store-assets.py
and renders publication-grade PNGs (Icon 512x512, Feature Graphic 1024x500,
5 Phone Screenshots 1080x1920, 7-inch & 10-inch Tablet 1920x1200) for all 15 languages
(9 PNGs x 15 = 135 PNGs) + updates Android launcher icons.
"""

import base64
import html
import importlib.util
import os
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = "/home/antigravity/mskus/nobetci-eczanem"
META_ROOT = os.path.join(ROOT, "play-store-assets", "metadata", "android")
STUDIO_DIR = os.path.join(ROOT, "play-store-assets", "studio-base")
ANDROID_RES = os.path.join(ROOT, "android", "app", "src", "main", "res")

# Load LOCALES from generate-play-store-assets.py
spec = importlib.util.spec_from_file_location(
    "gen_assets", os.path.join(ROOT, "scripts", "generate-play-store-assets.py")
)
gen_mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen_mod)
LOCALES = gen_mod.LOCALES


def esc(val: str) -> str:
    return html.escape(str(val), quote=True)


def to_data_uri(path: str, mime: str = "image/jpeg") -> str:
    with open(path, "rb") as f:
        return f"data:{mime};base64,{base64.b64encode(f.read()).decode('ascii')}"


ICON_URI = to_data_uri(os.path.join(STUDIO_DIR, "app-icon.jpg"), "image/jpeg")
FEATURE_BG_URI = to_data_uri(os.path.join(STUDIO_DIR, "feature-bg.jpg"), "image/jpeg")
SCREEN_BG_URI = to_data_uri(os.path.join(STUDIO_DIR, "screen-bg.jpg"), "image/jpeg")


def font_stack_for(loc: dict) -> str:
    if loc["cjk"]:
        return "'Noto Sans CJK SC', 'DejaVu Sans', sans-serif"
    # Keep DejaVu Sans first for Latin/Cyrillic/Arabic/Georgian so Turkish uppercase İ renders crisply.
    return "'DejaVu Sans', 'Liberation Sans', system-ui, -apple-system, sans-serif"


def update_android_icons():
    icon_img = Image.open(os.path.join(STUDIO_DIR, "app-icon.jpg")).convert("RGBA")
    icon_512 = icon_img.resize((512, 512), Image.Resampling.LANCZOS)
    icon_512.save(
        os.path.join(ROOT, "play-store-assets", "app-icon-512x512.png"),
        format="PNG",
        optimize=True,
    )

    densities = {
        "mdpi": (48, 108),
        "hdpi": (72, 162),
        "xhdpi": (96, 216),
        "xxhdpi": (144, 324),
        "xxxhdpi": (192, 432),
    }

    def make_round(img, size):
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(resized, (0, 0), mask)
        return out

    for d, (legacy_sz, fg_sz) in densities.items():
        d_dir = os.path.join(ANDROID_RES, f"mipmap-{d}")
        os.makedirs(d_dir, exist_ok=True)
        icon_img.resize((legacy_sz, legacy_sz), Image.Resampling.LANCZOS).save(
            os.path.join(d_dir, "ic_launcher.png")
        )
        make_round(icon_img, legacy_sz).save(os.path.join(d_dir, "ic_launcher_round.png"))
        fg = Image.new("RGBA", (fg_sz, fg_sz), (0, 0, 0, 0))
        inner = int(fg_sz * 0.72)
        resized_inner = icon_img.resize((inner, inner), Image.Resampling.LANCZOS)
        offset = (fg_sz - inner) // 2
        fg.paste(resized_inner, (offset, offset), resized_inner)
        fg.save(os.path.join(d_dir, "ic_launcher_foreground.png"))

    return icon_512


def feature_graphic_html(loc: dict) -> str:
    rtl = loc["rtl"]
    dir_attr = "rtl" if rtl else "ltr"
    bg_flip = "transform: scaleX(-1);" if rtl else ""
    align = "right" if rtl else "left"
    pad_side = (
        "padding: 48px 52px 48px 360px;" if rtl else "padding: 48px 360px 48px 52px;"
    )
    title_text = loc["title"]
    if loc["cjk"]:
        # Keep 16-char CJK title on one crisp balanced line without mid-word breaks.
        title_size = "34px"
        title_lh = "1.24"
    elif len(title_text) >= 28:
        title_size = "35px"
        title_lh = "1.18"
    elif len(title_text) >= 24:
        title_size = "39px"
        title_lh = "1.16"
    else:
        title_size = "43px"
        title_lh = "1.15"
    ui = loc["ui"]

    return f"""<!doctype html>
<html dir="{dir_attr}">
<head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1024px; height: 500px; overflow: hidden;
  font-family: {font_stack_for(loc)};
  position: relative; color: #fff;
}}
.bg {{
  position: absolute; inset: 0;
  background: url('{FEATURE_BG_URI}') center/cover no-repeat;
  {bg_flip}
}}
.scrim {{
  position: absolute; inset: 0;
  background: linear-gradient({'270deg' if rtl else '90deg'}, rgba(78,5,11,0.91) 0%, rgba(118,9,17,0.74) 58%, rgba(0,0,0,0.06) 100%);
}}
.content {{
  position: relative; z-index: 2; height: 100%;
  display: flex; flex-direction: column; justify-content: center;
  text-align: {align}; {pad_side} gap: 18px;
}}
.brand-row {{
  display: flex; align-items: center; gap: 16px;
}}
.app-icon {{
  width: 78px; height: 78px; border-radius: 20px;
  box-shadow: 0 14px 32px rgba(0,0,0,0.45), 0 0 0 2px rgba(255,255,255,0.28);
  object-fit: cover; flex-shrink: 0;
}}
.pill {{
  display: inline-flex; align-items: center; gap: 8px;
  background: rgba(255,255,255,0.16); backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.32);
  padding: 8px 18px; border-radius: 999px;
  font-size: 15px; font-weight: 800; letter-spacing: 0.4px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.2);
}}
.dot {{ width: 10px; height: 10px; border-radius: 50%; background: #34d399; box-shadow: 0 0 12px #34d399; flex-shrink: 0; }}
h1 {{
  font-size: {title_size}; font-weight: 900; line-height: {title_lh};
  text-shadow: 0 6px 24px rgba(0,0,0,0.4);
  text-wrap: balance; word-break: keep-all; overflow-wrap: break-word;
  max-width: 610px;
}}
p {{
  font-size: 19px; font-weight: 500; color: rgba(255,238,240,0.94); line-height: 1.38;
  text-shadow: 0 2px 10px rgba(0,0,0,0.35);
  text-wrap: balance; max-width: 590px;
}}
.chips {{ display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }}
.chip {{
  background: #ffffff; color: #9f1219; font-size: 14px; font-weight: 800;
  padding: 9px 14px; border-radius: 12px; white-space: nowrap;
  box-shadow: 0 8px 20px rgba(0,0,0,0.25);
}}
</style></head>
<body>
  <div class="bg"></div>
  <div class="scrim"></div>
  <div class="content">
    <div class="brand-row">
      <img class="app-icon" src="{ICON_URI}" />
      <div class="pill"><span class="dot"></span><span>{esc(loc['badge'])}</span></div>
    </div>
    <h1>{esc(title_text)}</h1>
    <p>{esc(loc['fg_sub'])}</p>
    <div class="chips">
      <span class="chip">{esc(ui['chip1'])}</span>
      <span class="chip">{esc(ui['chip2'])}</span>
      <span class="chip">{esc(ui['chip3'])}</span>
    </div>
  </div>
</body></html>"""


def bottom_nav_html(ui: dict, active_idx: int) -> str:
    tabs = ui["tabs"]
    icons = [
        '<path d="M12 3v18M3 12h18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" stroke-width="2.2" fill="none"/>',
        '<path d="M12 20.5s-7.5-4.6-9.1-8.8C1.7 8.4 3.8 5 7.4 5c2 0 3.5 1.1 4.6 2.6C13.1 6.1 14.6 5 16.6 5c3.6 0 5.7 3.4 4.5 6.7-1.6 4.2-9.1 8.8-9.1 8.8Z" stroke="currentColor" stroke-width="2.1" fill="none" stroke-linejoin="round"/><path d="M12 9.5v5M9.5 12h5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
        '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
        '<path d="M12 2 4 5v6c0 5.5 3.8 9.9 8 11 4.2-1.1 8-5.5 8-11V5l-8-3Z" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
        '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
    ]
    items = []
    for i, label in enumerate(tabs):
        cls = "nav-item active" if i == active_idx else "nav-item"
        items.append(
            f'<div class="{cls}">'
            f'<div class="nav-pill"><svg width="26" height="26" viewBox="0 0 24 24" fill="none">{icons[i]}</svg></div>'
            f'<span class="nav-label">{esc(label)}</span>'
            f'</div>'
        )
    return f'<div class="bottom-nav">{"".join(items)}</div>'


def screen_body_html(loc: dict, idx: int) -> str:
    ui = loc["ui"]
    if idx == 0:
        return f"""
        <div class="search-bar">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span class="search-text">{esc(ui['searchCity'])}</span>
          <span class="gps-tag">GPS</span>
        </div>
        <div class="card featured">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{esc(ui['open'])}</span>
            <span class="badge-dist">{esc(ui['dist1'])} · {esc(ui['eta'])}</span>
          </div>
          <div class="card-title">{esc(ui['ph1'])}</div>
          <div class="card-addr">{esc(ui['ph1Addr'])}</div>
          <div class="card-actions">
            <div class="btn-primary">{esc(ui['route'])}</div>
            <div class="btn-secondary">{esc(ui['call'])}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{esc(ui['open'])}</span>
            <span class="badge-dist">{esc(ui['dist2'])}</span>
          </div>
          <div class="card-title">{esc(ui['ph2'])}</div>
          <div class="card-addr">{esc(ui['ph2Addr'])}</div>
          <div class="card-actions">
            <div class="btn-primary">{esc(ui['route'])}</div>
            <div class="btn-secondary">{esc(ui['call'])}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{esc(ui['open'])}</span>
            <span class="badge-dist">{esc(ui['dist3'])}</span>
          </div>
          <div class="card-title">{esc(ui['ph3'])}</div>
          <div class="card-addr">{esc(ui['ph3Addr'])}</div>
          <div class="card-actions">
            <div class="btn-primary">{esc(ui['route'])}</div>
            <div class="btn-secondary">{esc(ui['call'])}</div>
          </div>
        </div>
        <div class="shield-strip">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.4"><path d="M12 2 4 5v6c0 5.5 3.8 9.9 8 11 4.2-1.1 8-5.5 8-11V5l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>
          <span>{esc(ui['toolCard3Title'])}</span>
        </div>
        """
    if idx == 1:
        return f"""
        <div class="search-bar compact">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span class="search-text">{esc(ui['searchCity'])}</span>
          <span class="gps-tag">GPS</span>
        </div>
        <div class="map-box">
          <svg viewBox="0 0 700 660" class="map-svg" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="water" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#7dd3fc"/></linearGradient>
            </defs>
            <rect width="700" height="660" fill="#f1f5f9"/>
            <path d="M0 500 Q180 440 340 550 T700 480 L700 660 L0 660 Z" fill="url(#water)" opacity="0.72"/>
            <rect x="46" y="48" width="180" height="126" rx="24" fill="#dcfce7"/>
            <rect x="476" y="84" width="170" height="148" rx="24" fill="#dcfce7"/>
            <path d="M-20 210 L720 170 M-20 370 L720 420 M180 -20 L220 680 M450 -20 L410 680" stroke="#ffffff" stroke-width="24" fill="none"/>
            <path d="M-20 480 Q260 300 720 110" stroke="#fde047" stroke-width="28" fill="none" stroke-linecap="round"/>
            <path d="M350 340 L430 205" stroke="#dc2626" stroke-width="10" stroke-dasharray="14 10" fill="none" stroke-linecap="round"/>
            <circle cx="350" cy="340" r="68" fill="#3b82f6" opacity="0.22"/>
            <circle cx="350" cy="340" r="22" fill="#2563eb" stroke="#ffffff" stroke-width="7"/>
            <g transform="translate(430,192)">
              <circle r="36" fill="#d71920" stroke="#ffffff" stroke-width="6"/>
              <text y="12" text-anchor="middle" fill="#fff" font-size="36" font-weight="900">E</text>
            </g>
            <g transform="translate(185,228)">
              <circle r="28" fill="#d71920" stroke="#ffffff" stroke-width="5"/>
              <text y="9" text-anchor="middle" fill="#fff" font-size="26" font-weight="900">E</text>
            </g>
            <g transform="translate(555,372)">
              <circle r="28" fill="#d71920" stroke="#ffffff" stroke-width="5"/>
              <text y="9" text-anchor="middle" fill="#fff" font-size="26" font-weight="900">E</text>
            </g>
          </svg>
        </div>
        <div class="card featured map-sheet">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{esc(ui['open'])}</span>
            <span class="badge-dist">{esc(ui['dist1'])} · {esc(ui['eta'])}</span>
          </div>
          <div class="card-title">{esc(ui['mapPh'])}</div>
          <div class="card-addr">{esc(ui['mapAddr'])}</div>
          <div class="card-actions">
            <div class="btn-primary">{esc(ui['route'])}</div>
            <div class="btn-secondary">{esc(ui['call'])}</div>
          </div>
        </div>
        """
    if idx == 2:
        return f"""
        <div class="sos-banner">
          <div class="sos-badge">112</div>
          <div class="sos-copy">
            <div class="sos-title">{esc(ui['emergency'])}</div>
            <div class="sos-sub">{esc(ui['sosSub'])}</div>
          </div>
        </div>
        <div class="card hosp">
          <div class="card-top">
            <span class="badge-er">H · 24/7</span>
            <span class="badge-dist">{esc(ui['dist1'])}</span>
          </div>
          <div class="card-title">{esc(ui['hosp1'])}</div>
          <div class="card-addr">{esc(ui['hosp1Sub'])}</div>
          <div class="card-actions"><div class="btn-dark">{esc(ui['route'])}</div><div class="btn-secondary">{esc(ui['call'])}</div></div>
        </div>
        <div class="card hosp">
          <div class="card-top">
            <span class="badge-er">H · 24/7</span>
            <span class="badge-dist">{esc(ui['dist2'])}</span>
          </div>
          <div class="card-title">{esc(ui['hosp2'])}</div>
          <div class="card-addr">{esc(ui['hosp2Sub'])}</div>
          <div class="card-actions"><div class="btn-dark">{esc(ui['route'])}</div><div class="btn-secondary">{esc(ui['call'])}</div></div>
        </div>
        <div class="card hosp">
          <div class="card-top">
            <span class="badge-er">H · 24/7</span>
            <span class="badge-dist">{esc(ui['dist3'])}</span>
          </div>
          <div class="card-title">{esc(ui['hosp3'])}</div>
          <div class="card-addr">{esc(ui['hosp3Sub'])}</div>
          <div class="card-actions"><div class="btn-dark">{esc(ui['route'])}</div><div class="btn-secondary">{esc(ui['call'])}</div></div>
        </div>
        <div class="shield-strip">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.4"><path d="M12 2 4 5v6c0 5.5 3.8 9.9 8 11 4.2-1.1 8-5.5 8-11V5l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>
          <span>{esc(ui['toolCard3Title'])}</span>
        </div>
        """
    if idx == 3:
        langs = [
            "TR", "EN", "DE", "AR", "RU",
            "FR", "FA", "NL", "PL", "UK",
            "RO", "IT", "ES", "ZH", "KA",
        ]
        lang_html = "".join(
            f'<span class="lang-chip {"active" if c.lower() == loc["code"] else ""}">{c}</span>'
            for c in langs
        )
        return f"""
        <div class="search-bar">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span class="search-text">{esc(ui['search'])}</span>
        </div>
        <div class="lang-grid">{lang_html}</div>
        <div class="card med featured">
          <div class="card-top"><span class="badge-med">{esc(ui['medTag1'])}</span><span class="badge-price">₺89.50</span></div>
          <div class="card-title">Parol 500 mg (20 Tablet)</div>
          <div class="card-addr">{esc(ui['medSub1'])}</div>
        </div>
        <div class="card med">
          <div class="card-top"><span class="badge-med">{esc(ui['medTag2'])}</span><span class="badge-price">₺142.00</span></div>
          <div class="card-title">Majezik 100 mg (15 Tablet)</div>
          <div class="card-addr">{esc(ui['medSub2'])}</div>
        </div>
        <div class="card med">
          <div class="card-top"><span class="badge-med">{esc(ui['medTag3'])}</span><span class="badge-price">₺118.40</span></div>
          <div class="card-title">Nurofen / Dolorex</div>
          <div class="card-addr">{esc(ui['medSub3'])}</div>
        </div>
        <div class="shield-strip">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.4"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg>
          <span>{esc(ui['toolBadge'])} · 15/15</span>
        </div>
        """

    # idx == 4: 5th Screen — Show to Pharmacist Card + Health Tools + Privacy Shield
    return f"""
    <div class="tool-hero">
      <div class="tool-badge-row">
        <span class="tool-badge">{esc(ui['toolBadge'])}</span>
        <span class="tool-lang-tag">{esc(loc['code'].upper())} ↔ TR</span>
      </div>
      <div class="tool-title">{esc(ui['toolTitle'])}</div>
      <div class="tool-quote">{esc(ui['toolPhrase'])}</div>
      <div class="tool-hero-footer">
        <span class="tool-chip">✓ {esc(ui['open'])}</span>
        <span class="tool-chip">✓ 15/15</span>
      </div>
    </div>
    <div class="card featured">
      <div class="tool-row">
        <div class="tool-icon red">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.3"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        </div>
        <div class="tool-info">
          <div class="card-title">{esc(ui['toolCard2Title'])}</div>
          <div class="card-addr">{esc(ui['toolCard2Sub'])}</div>
        </div>
      </div>
      <div class="mini-pills">
        <span class="mini-pill">AQI</span>
        <span class="mini-pill">112</span>
        <span class="mini-pill">114</span>
        <span class="mini-pill">184</span>
      </div>
    </div>
    <div class="card privacy-card">
      <div class="tool-row">
        <div class="tool-icon green">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.4"><path d="M12 2 4 5v6c0 5.5 3.8 9.9 8 11 4.2-1.1 8-5.5 8-11V5l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>
        </div>
        <div class="tool-info">
          <div class="card-title">{esc(ui['toolCard3Title'])}</div>
          <div class="card-addr">{esc(ui['toolCard3Sub'])}</div>
        </div>
      </div>
    </div>
    <div class="card offline-banner">
      <div class="card-top">
        <span class="badge-open"><span class="live-dot"></span>{esc(ui['open'])}</span>
        <span class="badge-dist">{esc(ui['emergency'])}</span>
      </div>
      <div class="card-actions">
        <div class="btn-primary">{esc(ui['route'])}</div>
        <div class="btn-secondary">{esc(ui['call'])}</div>
      </div>
    </div>
    """


def phone_screenshot_html(loc: dict, idx: int) -> str:
    rtl = loc["rtl"]
    dir_attr = "rtl" if rtl else "ltr"
    ui = loc["ui"]
    headline, subtitle = loc["screens"][idx]
    if loc["cjk"]:
        h_size = "44px"
    elif len(headline) <= 22:
        h_size = "52px"
    elif len(headline) <= 28:
        h_size = "45px"
    else:
        h_size = "40px"

    active_tab_map = {0: 0, 1: 0, 2: 1, 3: 2, 4: 3}
    active_tab = active_tab_map[idx]

    return f"""<!doctype html>
<html dir="{dir_attr}">
<head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1080px; height: 1920px; overflow: hidden;
  font-family: {font_stack_for(loc)};
  background: url('{SCREEN_BG_URI}') center/cover no-repeat;
  display: flex; flex-direction: column; align-items: center;
  padding-top: 62px; color: #fff;
}}
.top-pill {{
  display: inline-flex; align-items: center; gap: 10px;
  background: rgba(255,255,255,0.16); backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.34);
  padding: 11px 28px; border-radius: 999px;
  font-size: 21px; font-weight: 800; letter-spacing: 0.4px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.2);
}}
.top-pill .dot {{ width: 12px; height: 12px; border-radius: 50%; background: #34d399; box-shadow: 0 0 14px #34d399; flex-shrink: 0; }}
h1 {{
  margin-top: 24px; padding: 0 54px; text-align: center;
  font-size: {h_size}; font-weight: 900; line-height: 1.18;
  text-shadow: 0 8px 28px rgba(0,0,0,0.35);
  text-wrap: balance; word-break: keep-all;
}}
.subtitle {{
  margin-top: 14px; padding: 0 68px; text-align: center;
  font-size: 27px; font-weight: 500; color: rgba(255,235,238,0.94); line-height: 1.35;
  text-wrap: balance;
}}
.phone-wrap {{
  margin-top: 38px; width: 840px; height: 1495px;
  background: linear-gradient(145deg, #334155 0%, #0f172a 45%, #1e293b 100%);
  border-radius: 74px; padding: 18px;
  box-shadow: 0 40px 90px rgba(0,0,0,0.58), 0 0 0 2px rgba(255,255,255,0.16);
}}
.phone-screen {{
  width: 100%; height: 100%; background: #f8fafc;
  border-radius: 58px; overflow: hidden; display: flex; flex-direction: column;
  color: #0f172a;
}}
.app-bar {{
  background: linear-gradient(135deg, #d71920 0%, #b51218 100%);
  padding: 20px 30px 24px; color: #fff; flex-shrink: 0;
}}
.status-row {{
  display: flex; justify-content: space-between; align-items: center;
  font-size: 18px; font-weight: 700; opacity: 0.92; margin-bottom: 16px;
}}
.camera {{ width: 22px; height: 22px; border-radius: 50%; background: #0f172a; }}
.header-title {{
  display: flex; align-items: center; gap: 14px; font-size: 28px; font-weight: 900;
}}
.mini-icon {{ width: 46px; height: 46px; border-radius: 13px; box-shadow: 0 4px 12px rgba(0,0,0,0.25); }}
.screen-body {{
  flex: 1; padding: 26px 26px 22px; display: flex; flex-direction: column;
  justify-content: space-between; gap: 18px; overflow: hidden;
}}
.search-bar {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 20px;
  padding: 18px 22px; display: flex; align-items: center; gap: 14px;
  font-size: 21px; font-weight: 700; color: #334155; flex-shrink: 0;
  box-shadow: 0 6px 16px rgba(15,23,42,0.05);
}}
.search-bar.compact {{ padding: 14px 20px; }}
.search-text {{ white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
.gps-tag {{
  margin-inline-start: auto; background: #fee2e2; color: #b91c1c;
  font-size: 16px; font-weight: 900; padding: 7px 14px; border-radius: 10px; flex-shrink: 0;
}}
.card {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 28px;
  padding: 24px 26px; box-shadow: 0 12px 28px rgba(15,23,42,0.06);
  display: flex; flex-direction: column; gap: 12px;
}}
.card.featured {{ border-color: #fca5a5; box-shadow: 0 16px 36px rgba(215,25,32,0.12); }}
.card.privacy-card {{ border-color: #86efac; background: linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%); }}
.card.offline-banner {{ background: #fff7ed; border-color: #fed7aa; }}
.card-top {{ display: flex; justify-content: space-between; align-items: center; gap: 10px; }}
.badge-open {{
  display: inline-flex; align-items: center; gap: 8px;
  background: #dcfce7; color: #166534; font-size: 16px; font-weight: 800;
  padding: 7px 14px; border-radius: 10px; white-space: nowrap;
}}
.live-dot {{ width: 9px; height: 9px; border-radius: 50%; background: #16a34a; flex-shrink: 0; }}
.badge-dist {{
  background: #fee2e2; color: #b91c1c; font-size: 17px; font-weight: 900;
  padding: 7px 14px; border-radius: 10px; white-space: nowrap;
}}
.badge-er {{ background: #b91c1c; color: #fff; font-size: 16px; font-weight: 900; padding: 7px 14px; border-radius: 10px; white-space: nowrap; }}
.badge-med {{ background: #fef3c7; color: #92400e; font-size: 16px; font-weight: 900; padding: 7px 14px; border-radius: 10px; white-space: nowrap; }}
.badge-price {{ color: #059669; font-size: 24px; font-weight: 900; white-space: nowrap; }}
.card-title {{ font-size: 26px; font-weight: 900; color: #0f172a; line-height: 1.24; }}
.card-addr {{ font-size: 19px; color: #64748b; font-weight: 500; line-height: 1.36; }}
.card-actions {{ display: flex; gap: 12px; margin-top: 6px; }}
.btn-primary {{
  flex: 1.3; background: linear-gradient(135deg, #d71920, #b51218); color: #fff;
  text-align: center; padding: 16px 12px; border-radius: 16px; font-size: 20px; font-weight: 800;
  box-shadow: 0 6px 16px rgba(215,25,32,0.26); white-space: nowrap;
}}
.btn-dark {{
  flex: 1.3; background: #0f172a; color: #fff;
  text-align: center; padding: 16px 12px; border-radius: 16px; font-size: 20px; font-weight: 800;
  white-space: nowrap;
}}
.btn-secondary {{
  flex: 1; background: #f1f5f9; color: #0f172a; border: 1.5px solid #cbd5e1;
  text-align: center; padding: 16px 12px; border-radius: 16px; font-size: 20px; font-weight: 800;
  white-space: nowrap;
}}
.map-box {{
  border-radius: 28px; overflow: hidden; border: 3px solid #e2e8f0;
  flex: 1; min-height: 680px; box-shadow: inset 0 0 20px rgba(0,0,0,0.06);
}}
.map-svg {{ width: 100%; height: 100%; display: block; }}
.sos-banner {{
  background: linear-gradient(135deg, #b91c1c, #7f1d1d); color: #fff;
  border-radius: 26px; padding: 22px 26px; display: flex; align-items: center; gap: 20px;
  box-shadow: 0 12px 28px rgba(185,28,28,0.32); flex-shrink: 0;
}}
.sos-badge {{
  background: #fff; color: #b91c1c; font-size: 34px; font-weight: 900;
  padding: 12px 22px; border-radius: 18px; flex-shrink: 0;
}}
.sos-copy {{ min-width: 0; }}
.sos-title {{ font-size: 26px; font-weight: 900; line-height: 1.2; }}
.sos-sub {{ font-size: 18px; opacity: 0.92; margin-top: 4px; line-height: 1.3; }}
.lang-grid {{
  display: grid; grid-template-columns: repeat(5, 1fr); gap: 11px; flex-shrink: 0;
}}
.lang-chip {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 14px;
  text-align: center; padding: 13px 0; font-size: 19px; font-weight: 800; color: #334155;
}}
.lang-chip.active {{ background: #d71920; border-color: #d71920; color: #fff; box-shadow: 0 6px 14px rgba(215,25,32,0.3); }}
.shield-strip {{
  display: flex; align-items: center; justify-content: center; gap: 10px;
  background: #ecfdf5; border: 1.5px solid #a7f3d0; color: #065f46;
  padding: 14px 20px; border-radius: 18px; font-size: 19px; font-weight: 800; flex-shrink: 0;
}}
.tool-hero {{
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #7f1d1d 100%);
  color: #fff; border-radius: 30px; padding: 30px 28px;
  display: flex; flex-direction: column; gap: 18px;
  box-shadow: 0 18px 40px rgba(15,23,42,0.28);
}}
.tool-badge-row {{ display: flex; justify-content: space-between; align-items: center; gap: 10px; }}
.tool-badge {{
  background: #dc2626; color: #fff; font-size: 16px; font-weight: 900;
  padding: 8px 16px; border-radius: 999px; letter-spacing: 0.4px;
}}
.tool-lang-tag {{
  background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.3);
  padding: 7px 14px; border-radius: 999px; font-size: 16px; font-weight: 800;
}}
.tool-title {{ font-size: 28px; font-weight: 900; line-height: 1.24; }}
.tool-quote {{
  background: #ffffff; color: #0f172a; border-radius: 22px;
  padding: 26px 24px; font-size: 27px; font-weight: 800; line-height: 1.38;
  box-shadow: 0 10px 24px rgba(0,0,0,0.22);
}}
.tool-hero-footer {{ display: flex; gap: 12px; flex-wrap: wrap; }}
.tool-chip {{
  background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.24);
  border-radius: 12px; padding: 8px 14px; font-size: 17px; font-weight: 800;
}}
.tool-row {{ display: flex; align-items: center; gap: 18px; }}
.tool-icon {{
  width: 68px; height: 68px; border-radius: 20px; display: flex;
  align-items: center; justify-content: center; flex-shrink: 0;
}}
.tool-icon.red {{ background: #fee2e2; }}
.tool-icon.green {{ background: #dcfce7; }}
.tool-info {{ display: flex; flex-direction: column; gap: 6px; min-width: 0; }}
.mini-pills {{ display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }}
.mini-pill {{
  background: #f1f5f9; border: 1px solid #cbd5e1; color: #0f172a;
  font-size: 17px; font-weight: 900; padding: 8px 16px; border-radius: 12px;
}}
.bottom-nav {{
  background: #ffffff; border-top: 2px solid #e2e8f0;
  padding: 14px 16px 24px; display: grid; grid-template-columns: repeat(5, 1fr);
  gap: 6px; flex-shrink: 0;
}}
.nav-item {{
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  color: #64748b; font-size: 15px; font-weight: 700;
}}
.nav-pill {{
  width: 56px; height: 38px; border-radius: 999px;
  display: flex; align-items: center; justify-content: center;
}}
.nav-item.active {{ color: #d71920; font-weight: 900; }}
.nav-item.active .nav-pill {{ background: #fee2e2; }}
.nav-label {{ white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; font-size: 14px; }}
</style></head>
<body>
  <div class="top-pill"><span class="dot"></span><span>{esc(loc['badge'])}</span></div>
  <h1>{esc(headline)}</h1>
  <div class="subtitle">{esc(subtitle)}</div>
  <div class="phone-wrap">
    <div class="phone-screen">
      <div class="app-bar">
        <div class="status-row"><span>21:45</span><div class="camera"></div><span>5G · 100%</span></div>
        <div class="header-title"><img class="mini-icon" src="{ICON_URI}" /><span>{esc(loc['app_name'])}</span></div>
      </div>
      <div class="screen-body">
        {screen_body_html(loc, idx)}
      </div>
      {bottom_nav_html(ui, active_tab)}
    </div>
  </div>
</body></html>"""


def tablet_html(loc: dict) -> str:
    rtl = loc["rtl"]
    dir_attr = "rtl" if rtl else "ltr"
    ui = loc["ui"]
    return f"""<!doctype html>
<html dir="{dir_attr}">
<head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1920px; height: 1200px; overflow: hidden;
  font-family: {font_stack_for(loc)};
  background: url('{SCREEN_BG_URI}') center/cover no-repeat;
  display: flex; flex-direction: column; align-items: center;
  padding-top: 42px; color: #fff;
}}
h1 {{ font-size: 50px; font-weight: 900; text-shadow: 0 6px 24px rgba(0,0,0,0.4); text-wrap: balance; }}
p {{ font-size: 25px; color: rgba(255,235,238,0.92); margin-top: 10px; }}
.tablet {{
  margin-top: 32px; width: 1690px; height: 940px;
  background: linear-gradient(145deg, #334155, #0f172a);
  border-radius: 52px; padding: 18px;
  box-shadow: 0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.16);
}}
.screen {{
  width: 100%; height: 100%; background: #f8fafc; border-radius: 38px; overflow: hidden;
  display: flex; flex-direction: column; color: #0f172a;
}}
.bar {{
  background: linear-gradient(135deg, #d71920, #b51218); color: #fff;
  padding: 20px 36px; display: flex; align-items: center; gap: 16px;
  font-size: 28px; font-weight: 900;
}}
.bar img {{ width: 44px; height: 44px; border-radius: 12px; }}
.bar-right {{ margin-inline-start: auto; font-size: 18px; background: rgba(255,255,255,0.18); padding: 8px 16px; border-radius: 999px; }}
.split {{ flex: 1; display: grid; grid-template-columns: 1fr 1.15fr; gap: 28px; padding: 26px 28px; overflow: hidden; }}
.col {{ display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }}
.search-bar {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 18px;
  padding: 15px 20px; display: flex; align-items: center; gap: 12px;
  font-size: 20px; font-weight: 700; color: #334155;
}}
.gps-tag {{ margin-inline-start: auto; background: #fee2e2; color: #b91c1c; font-size: 15px; font-weight: 900; padding: 5px 12px; border-radius: 9px; }}
.card {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 24px; padding: 20px 24px;
  box-shadow: 0 8px 22px rgba(15,23,42,0.06); display: flex; flex-direction: column; gap: 9px;
}}
.card.featured {{ border-color: #fca5a5; }}
.card-top {{ display: flex; justify-content: space-between; align-items: center; }}
.badge-open {{ background: #dcfce7; color: #166534; font-size: 15px; font-weight: 800; padding: 6px 14px; border-radius: 10px; }}
.badge-dist {{ background: #fee2e2; color: #b91c1c; font-size: 16px; font-weight: 900; padding: 6px 14px; border-radius: 10px; }}
.t {{ font-size: 24px; font-weight: 900; }}
.a {{ font-size: 18px; color: #64748b; }}
.btns {{ display: flex; gap: 12px; margin-top: 4px; }}
.b1 {{ flex: 1.2; background: #d71920; color: #fff; text-align: center; padding: 13px; border-radius: 14px; font-size: 19px; font-weight: 800; }}
.b2 {{ flex: 1; background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; text-align: center; padding: 13px; border-radius: 14px; font-size: 19px; font-weight: 800; }}
.map {{ position: relative; border-radius: 26px; overflow: hidden; border: 3px solid #e2e8f0; height: 100%; }}
.map svg {{ width: 100%; height: 100%; display: block; }}
.map-float {{
  position: absolute; bottom: 24px; left: 24px; right: 24px;
  background: rgba(255,255,255,0.96); backdrop-filter: blur(8px);
  border: 2px solid #fca5a5; border-radius: 22px; padding: 18px 22px;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  box-shadow: 0 16px 36px rgba(15,23,42,0.18);
}}
.map-float-title {{ font-size: 22px; font-weight: 900; color: #0f172a; }}
.map-float-sub {{ font-size: 17px; color: #64748b; margin-top: 4px; }}
</style></head>
<body>
  <h1>{esc(loc['title'])}</h1>
  <p>{esc(loc['fg_sub'])}</p>
  <div class="tablet"><div class="screen">
    <div class="bar">
      <img src="{ICON_URI}" />
      <span>{esc(loc['app_name'])}</span>
      <span class="bar-right">{esc(loc['badge'])}</span>
    </div>
    <div class="split">
      <div class="col">
        <div class="search-bar">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span>{esc(ui['searchCity'])}</span>
          <span class="gps-tag">GPS</span>
        </div>
        <div class="card featured"><div class="card-top"><span class="badge-open">{esc(ui['open'])}</span><span class="badge-dist">{esc(ui['dist1'])} · {esc(ui['eta'])}</span></div><div class="t">{esc(ui['ph1'])}</div><div class="a">{esc(ui['ph1Addr'])}</div><div class="btns"><div class="b1">{esc(ui['route'])}</div><div class="b2">{esc(ui['call'])}</div></div></div>
        <div class="card"><div class="card-top"><span class="badge-open">{esc(ui['open'])}</span><span class="badge-dist">{esc(ui['dist2'])}</span></div><div class="t">{esc(ui['ph2'])}</div><div class="a">{esc(ui['ph2Addr'])}</div><div class="btns"><div class="b1">{esc(ui['route'])}</div><div class="b2">{esc(ui['call'])}</div></div></div>
        <div class="card"><div class="card-top"><span class="badge-open">{esc(ui['open'])}</span><span class="badge-dist">{esc(ui['dist3'])}</span></div><div class="t">{esc(ui['ph3'])}</div><div class="a">{esc(ui['ph3Addr'])}</div><div class="btns"><div class="b1">{esc(ui['route'])}</div><div class="b2">{esc(ui['call'])}</div></div></div>
      </div>
      <div class="map">
        <svg viewBox="0 0 900 760" preserveAspectRatio="xMidYMid slice">
          <rect width="900" height="760" fill="#f1f5f9"/>
          <path d="M0 590 Q260 510 480 640 T900 560 L900 760 L0 760 Z" fill="#bae6fd" opacity="0.72"/>
          <rect x="70" y="60" width="210" height="140" rx="24" fill="#dcfce7"/>
          <rect x="610" y="90" width="210" height="160" rx="24" fill="#dcfce7"/>
          <path d="M-20 240 L920 200 M-20 440 L920 490 M220 -20 L260 780 M580 -20 L540 780" stroke="#fff" stroke-width="26" fill="none"/>
          <path d="M-20 560 Q360 360 920 120" stroke="#fde047" stroke-width="30" fill="none"/>
          <path d="M440 380 L550 220" stroke="#dc2626" stroke-width="10" stroke-dasharray="14 10" fill="none" stroke-linecap="round"/>
          <circle cx="440" cy="380" r="70" fill="#3b82f6" opacity="0.22"/>
          <circle cx="440" cy="380" r="24" fill="#2563eb" stroke="#fff" stroke-width="7"/>
          <g transform="translate(550,220)"><circle r="36" fill="#d71920" stroke="#fff" stroke-width="6"/><text y="12" text-anchor="middle" fill="#fff" font-size="34" font-weight="900">E</text></g>
          <g transform="translate(240,260)"><circle r="30" fill="#d71920" stroke="#fff" stroke-width="5"/><text y="10" text-anchor="middle" fill="#fff" font-size="28" font-weight="900">E</text></g>
          <g transform="translate(700,420)"><circle r="30" fill="#d71920" stroke="#fff" stroke-width="5"/><text y="10" text-anchor="middle" fill="#fff" font-size="28" font-weight="900">E</text></g>
        </svg>
        <div class="map-float">
          <div>
            <div class="map-float-title">{esc(ui['mapPh'])}</div>
            <div class="map-float-sub">{esc(ui['mapAddr'])}</div>
          </div>
          <span class="badge-dist">{esc(ui['dist1'])} · {esc(ui['eta'])}</span>
        </div>
      </div>
    </div>
  </div></div>
</body></html>"""


def save_rgb_png(src_path: str, dst_path: str | None = None):
    target = dst_path or src_path
    with Image.open(src_path) as im:
        im.convert("RGB").save(target, format="PNG", optimize=True)


def main():
    icon_512 = update_android_icons()
    phone_files = [
        "1_pharmacies.png",
        "2_map.png",
        "3_hospitals.png",
        "4_medicines.png",
        "5_tools.png",
    ]
    total = 0

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(device_scale_factor=1)

        for loc in LOCALES:
            base = os.path.join(META_ROOT, loc["play_locale"], "images")
            phone_dir = os.path.join(base, "phoneScreenshots")
            tab7_dir = os.path.join(base, "sevenInchScreenshots")
            tab10_dir = os.path.join(base, "tenInchScreenshots")
            for d in (base, phone_dir, tab7_dir, tab10_dir):
                os.makedirs(d, exist_ok=True)

            # 1. Studio 512x512 icon (keep 32-bit PNG)
            icon_512.save(os.path.join(base, "icon.png"), format="PNG", optimize=True)
            total += 1

            # 2. Studio Feature Graphic (1024x500, 24-bit RGB no-alpha for Play Console)
            page.set_viewport_size({"width": 1024, "height": 500})
            page.set_content(feature_graphic_html(loc), wait_until="load")
            fg_path = os.path.join(base, "featureGraphic.png")
            page.screenshot(path=fg_path, type="png")
            save_rgb_png(fg_path)
            total += 1
            if loc["play_locale"] == "tr-TR":
                save_rgb_png(
                    fg_path,
                    os.path.join(ROOT, "play-store-assets", "feature-graphic-1024x500.png"),
                )

            # 3. 5 Studio Phone Screenshots (1080x1920, 24-bit RGB PNG)
            page.set_viewport_size({"width": 1080, "height": 1920})
            for idx, name in enumerate(phone_files):
                out_path = os.path.join(phone_dir, name)
                page.set_content(phone_screenshot_html(loc, idx), wait_until="load")
                page.screenshot(path=out_path, type="png")
                save_rgb_png(out_path)
                total += 1

            # 4. 7-inch & 10-inch Tablet Showcase (1920x1200, 24-bit RGB PNG)
            page.set_viewport_size({"width": 1920, "height": 1200})
            page.set_content(tablet_html(loc), wait_until="load")
            tab7_path = os.path.join(tab7_dir, "1_tablet.png")
            page.screenshot(path=tab7_path, type="png")
            save_rgb_png(tab7_path)
            total += 1
            save_rgb_png(tab7_path, os.path.join(tab10_dir, "1_tablet.png"))
            total += 1

        browser.close()

    print(
        f"SUCCESS: Rendered {total} studio-grade Playwright + AI-backdrop Google Play assets (15 languages x 9 PNGs, RGB non-icon) + updated Android icons!"
    )


if __name__ == "__main__":
    main()
