#!/usr/bin/env python3
"""
Studio-grade Google Play Store graphic renderer using Playwright Chromium + AI studio backdrops.
Reuses the 15-language locale definitions from scripts/generate-play-store-assets.py
and renders publication-grade PNGs (Feature Graphic 1024x500, 4 Phone Screenshots 1080x1920,
Tablet 1920x1200, High-Res Icon 512x512) for all 15 languages + updates Android launcher icons.
"""

import base64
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


def to_data_uri(path: str, mime: str = "image/jpeg") -> str:
    with open(path, "rb") as f:
        return f"data:{mime};base64,{base64.b64encode(f.read()).decode('ascii')}"


ICON_URI = to_data_uri(os.path.join(STUDIO_DIR, "app-icon.jpg"), "image/jpeg")
FEATURE_BG_URI = to_data_uri(os.path.join(STUDIO_DIR, "feature-bg.jpg"), "image/jpeg")
SCREEN_BG_URI = to_data_uri(os.path.join(STUDIO_DIR, "screen-bg.jpg"), "image/jpeg")

def font_stack_for(loc: dict) -> str:
    if loc["cjk"]:
        return "'Noto Sans CJK SC', 'DejaVu Sans', sans-serif"
    return "'DejaVu Sans', 'Liberation Sans', system-ui, -apple-system, sans-serif"


def update_android_icons():
    icon_img = Image.open(os.path.join(STUDIO_DIR, "app-icon.jpg")).convert("RGBA")
    icon_512 = icon_img.resize((512, 512), Image.Resampling.LANCZOS)
    icon_512.save(os.path.join(ROOT, "play-store-assets", "app-icon-512x512.png"), format="PNG", optimize=True)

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
    pad_side = "padding: 56px 56px 56px 390px;" if rtl else "padding: 56px 390px 56px 56px;"
    title_size = "38px" if len(loc["title"]) > 24 else "44px"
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
  background: linear-gradient({'270deg' if rtl else '90deg'}, rgba(80,6,12,0.88) 0%, rgba(120,10,18,0.68) 56%, rgba(0,0,0,0.05) 100%);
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
  font-size: 16px; font-weight: 800; letter-spacing: 0.4px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.2);
}}
.dot {{ width: 10px; height: 10px; border-radius: 50%; background: #34d399; box-shadow: 0 0 12px #34d399; }}
h1 {{
  font-size: {title_size}; font-weight: 900; line-height: 1.15;
  text-shadow: 0 6px 24px rgba(0,0,0,0.4);
}}
p {{
  font-size: 20px; font-weight: 500; color: rgba(255,238,240,0.92); line-height: 1.35;
  text-shadow: 0 2px 10px rgba(0,0,0,0.35);
}}
.chips {{ display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }}
.chip {{
  background: #ffffff; color: #9f1219; font-size: 15px; font-weight: 800;
  padding: 9px 16px; border-radius: 12px;
  box-shadow: 0 8px 20px rgba(0,0,0,0.25);
}}
</style></head>
<body>
  <div class="bg"></div>
  <div class="scrim"></div>
  <div class="content">
    <div class="brand-row">
      <img class="app-icon" src="{ICON_URI}" />
      <div class="pill"><span class="dot"></span><span>{loc['badge']}</span></div>
    </div>
    <h1>{loc['title']}</h1>
    <p>{loc['fg_sub']}</p>
    <div class="chips">
      <span class="chip">✓ {ui['open']}</span>
      <span class="chip">✓ {ui['route']} · GPS</span>
      <span class="chip">✓ {ui['emergency']}</span>
    </div>
  </div>
</body></html>"""


def screen_body_html(loc: dict, idx: int) -> str:
    ui = loc["ui"]
    if idx == 0:
        return f"""
        <div class="search-bar">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span>İstanbul · Kadıköy · 81 İl</span>
          <span class="gps-tag">GPS</span>
        </div>
        <div class="card featured">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{ui['open']}</span>
            <span class="badge-dist">{ui['dist1']}</span>
          </div>
          <div class="card-title">Şifa Nöbetçi Eczanesi</div>
          <div class="card-addr">Caferağa Mah. Moda Cad. No:14/A, Kadıköy</div>
          <div class="card-actions">
            <div class="btn-primary">{ui['route']}</div>
            <div class="btn-secondary">{ui['call']}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{ui['open']}</span>
            <span class="badge-dist">{ui['dist2']}</span>
          </div>
          <div class="card-title">Hayat Eczanesi</div>
          <div class="card-addr">Osmanağa Mah. Söğütlüçeşme Cad. No:82</div>
          <div class="card-actions">
            <div class="btn-primary">{ui['route']}</div>
            <div class="btn-secondary">{ui['call']}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{ui['open']}</span>
            <span class="badge-dist">{ui['dist3']}</span>
          </div>
          <div class="card-title">Anadolu Eczanesi</div>
          <div class="card-addr">Bahariye Cad. İstiklal Sok. No:9</div>
          <div class="card-actions">
            <div class="btn-primary">{ui['route']}</div>
            <div class="btn-secondary">{ui['call']}</div>
          </div>
        </div>
        """
    if idx == 1:
        return f"""
        <div class="map-box">
          <svg viewBox="0 0 700 700" class="map-svg">
            <defs>
              <linearGradient id="water" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#7dd3fc"/></linearGradient>
            </defs>
            <rect width="700" height="700" fill="#f1f5f9"/>
            <path d="M0 540 Q180 480 340 590 T700 520 L700 700 L0 700 Z" fill="url(#water)" opacity="0.65"/>
            <rect x="60" y="60" width="180" height="130" rx="22" fill="#dcfce7"/>
            <rect x="470" y="90" width="160" height="150" rx="22" fill="#dcfce7"/>
            <path d="M-20 220 L720 180 M-20 390 L720 440 M180 -20 L220 720 M450 -20 L410 720" stroke="#ffffff" stroke-width="24" fill="none"/>
            <path d="M-20 500 Q260 320 720 120" stroke="#fde047" stroke-width="28" fill="none" stroke-linecap="round"/>
            <path d="M350 360 L430 220" stroke="#dc2626" stroke-width="9" stroke-dasharray="14 10" fill="none" stroke-linecap="round"/>
            <circle cx="350" cy="360" r="64" fill="#3b82f6" opacity="0.22"/>
            <circle cx="350" cy="360" r="22" fill="#2563eb" stroke="#ffffff" stroke-width="7"/>
            <g transform="translate(430,205)">
              <circle r="34" fill="#d71920" stroke="#ffffff" stroke-width="6"/>
              <text y="11" text-anchor="middle" fill="#fff" font-size="34" font-weight="900">E</text>
            </g>
            <g transform="translate(185,240)">
              <circle r="28" fill="#d71920" stroke="#ffffff" stroke-width="5"/>
              <text y="9" text-anchor="middle" fill="#fff" font-size="26" font-weight="900">E</text>
            </g>
            <g transform="translate(555,390)">
              <circle r="28" fill="#d71920" stroke="#ffffff" stroke-width="5"/>
              <text y="9" text-anchor="middle" fill="#fff" font-size="26" font-weight="900">E</text>
            </g>
          </svg>
        </div>
        <div class="card featured map-sheet">
          <div class="card-top">
            <span class="badge-open"><span class="live-dot"></span>{ui['open']}</span>
            <span class="badge-dist">{ui['dist1']} · 4 dk</span>
          </div>
          <div class="card-title">Merkez Nöbetçi Eczanesi</div>
          <div class="card-addr">Atatürk Bulvarı No:28 · 0216 555 00 00</div>
          <div class="card-actions">
            <div class="btn-primary">{ui['route']}</div>
            <div class="btn-secondary">{ui['call']}</div>
          </div>
        </div>
        """
    if idx == 2:
        return f"""
        <div class="sos-banner">
          <div class="sos-badge">112</div>
          <div>
            <div class="sos-title">{ui['emergency']}</div>
            <div class="sos-sub">24/7 Acil Servis · UZEM 114</div>
          </div>
        </div>
        <div class="card hosp">
          <div class="card-top">
            <span class="badge-er">H · 24/7</span>
            <span class="badge-dist">{ui['dist1']}</span>
          </div>
          <div class="card-title">Şehir Eğitim ve Araştırma Hastanesi</div>
          <div class="card-addr">Acil Servis · Travma &amp; Kardiyoloji</div>
          <div class="card-actions"><div class="btn-dark">{ui['route']}</div><div class="btn-secondary">{ui['call']}</div></div>
        </div>
        <div class="card hosp">
          <div class="card-top">
            <span class="badge-er">H · 24/7</span>
            <span class="badge-dist">{ui['dist2']}</span>
          </div>
          <div class="card-title">Devlet Hastanesi Acil Poliklinik</div>
          <div class="card-addr">7/24 Açık · Çocuk &amp; Yetişkin Acil</div>
          <div class="card-actions"><div class="btn-dark">{ui['route']}</div><div class="btn-secondary">{ui['call']}</div></div>
        </div>
        <div class="card hosp">
          <div class="card-top">
            <span class="badge-er">H · 24/7</span>
            <span class="badge-dist">{ui['dist3']}</span>
          </div>
          <div class="card-title">Üniversite Tıp Fakültesi Hastanesi</div>
          <div class="card-addr">Tam Teşekküllü Acil Servis</div>
          <div class="card-actions"><div class="btn-dark">{ui['route']}</div><div class="btn-secondary">{ui['call']}</div></div>
        </div>
        """
    langs = ["TR", "EN", "DE", "AR", "RU", "FR", "FA", "NL", "PL", "UK", "RO", "IT", "ES", "ZH", "KA"]
    lang_html = "".join(
        f'<span class="lang-chip {"active" if c.lower() == loc["code"] else ""}">{c}</span>'
        for c in langs
    )
    return f"""
    <div class="search-bar">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      <span>{ui['search']}</span>
    </div>
    <div class="lang-grid">{lang_html}</div>
    <div class="card med">
      <div class="card-top"><span class="badge-med">TİTCK · OTC</span><span class="badge-price">₺89.50</span></div>
      <div class="card-title">Parol 500 mg (20 Tablet)</div>
      <div class="card-addr">Paracetamol / Acetaminophen · Tylenol®</div>
    </div>
    <div class="card med">
      <div class="card-top"><span class="badge-med">TİTCK · Rx</span><span class="badge-price">₺142.00</span></div>
      <div class="card-title">Majezik 100 mg (15 Tablet)</div>
      <div class="card-addr">Flurbiprofen · Anti-inflammatory</div>
    </div>
    <div class="card med">
      <div class="card-top"><span class="badge-med">TİTCK · OTC</span><span class="badge-price">₺118.40</span></div>
      <div class="card-title">Nurofen / Dolorex</div>
      <div class="card-addr">Ibuprofen / Diclofenac · Pain Relief</div>
    </div>
    """


def phone_screenshot_html(loc: dict, idx: int) -> str:
    rtl = loc["rtl"]
    dir_attr = "rtl" if rtl else "ltr"
    headline, subtitle = loc["screens"][idx]
    h_size = "54px" if len(headline) <= 24 else "46px"

    return f"""<!doctype html>
<html dir="{dir_attr}">
<head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1080px; height: 1920px; overflow: hidden;
  font-family: {font_stack_for(loc)};
  background: url('{SCREEN_BG_URI}') center/cover no-repeat;
  display: flex; flex-direction: column; align-items: center;
  padding-top: 68px; color: #fff;
}}
.top-pill {{
  display: inline-flex; align-items: center; gap: 10px;
  background: rgba(255,255,255,0.16); backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.34);
  padding: 12px 28px; border-radius: 999px;
  font-size: 22px; font-weight: 800; letter-spacing: 0.5px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.2);
}}
.top-pill .dot {{ width: 12px; height: 12px; border-radius: 50%; background: #34d399; box-shadow: 0 0 14px #34d399; }}
h1 {{
  margin-top: 28px; padding: 0 56px; text-align: center;
  font-size: {h_size}; font-weight: 900; line-height: 1.16;
  text-shadow: 0 8px 28px rgba(0,0,0,0.35);
}}
.subtitle {{
  margin-top: 16px; padding: 0 72px; text-align: center;
  font-size: 28px; font-weight: 500; color: rgba(255,235,238,0.92); line-height: 1.35;
}}
.phone-wrap {{
  margin-top: 44px; width: 830px; height: 1470px;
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
  padding: 20px 30px 24px; color: #fff;
}}
.status-row {{
  display: flex; justify-content: space-between; align-items: center;
  font-size: 18px; font-weight: 700; opacity: 0.92; margin-bottom: 16px;
}}
.camera {{ width: 22px; height: 22px; border-radius: 50%; background: #0f172a; }}
.header-title {{
  display: flex; align-items: center; gap: 14px; font-size: 28px; font-weight: 900;
}}
.mini-icon {{ width: 44px; height: 44px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.25); }}
.screen-body {{
  flex: 1; padding: 24px; display: flex; flex-direction: column; gap: 20px;
}}
.search-bar {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 18px;
  padding: 16px 20px; display: flex; align-items: center; gap: 14px;
  font-size: 21px; font-weight: 600; color: #475569;
  box-shadow: 0 4px 14px rgba(15,23,42,0.05);
}}
.gps-tag {{
  margin-inline-start: auto; background: #fee2e2; color: #b91c1c;
  font-size: 16px; font-weight: 900; padding: 6px 14px; border-radius: 10px;
}}
.card {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 26px;
  padding: 22px 24px; box-shadow: 0 10px 26px rgba(15,23,42,0.06);
  display: flex; flex-direction: column; gap: 10px;
}}
.card.featured {{ border-color: #fca5a5; box-shadow: 0 14px 32px rgba(215,25,32,0.12); }}
.card-top {{ display: flex; justify-content: space-between; align-items: center; }}
.badge-open {{
  display: inline-flex; align-items: center; gap: 8px;
  background: #dcfce7; color: #166534; font-size: 17px; font-weight: 800;
  padding: 7px 14px; border-radius: 10px;
}}
.live-dot {{ width: 9px; height: 9px; border-radius: 50%; background: #16a34a; }}
.badge-dist {{
  background: #fee2e2; color: #b91c1c; font-size: 18px; font-weight: 900;
  padding: 7px 14px; border-radius: 10px;
}}
.badge-er {{ background: #b91c1c; color: #fff; font-size: 16px; font-weight: 900; padding: 7px 14px; border-radius: 10px; }}
.badge-med {{ background: #fef3c7; color: #92400e; font-size: 16px; font-weight: 900; padding: 6px 12px; border-radius: 10px; }}
.badge-price {{ color: #059669; font-size: 22px; font-weight: 900; }}
.card-title {{ font-size: 26px; font-weight: 900; color: #0f172a; margin-top: 2px; }}
.card-addr {{ font-size: 19px; color: #64748b; font-weight: 500; }}
.card-actions {{ display: flex; gap: 12px; margin-top: 8px; }}
.btn-primary {{
  flex: 1.3; background: linear-gradient(135deg, #d71920, #b51218); color: #fff;
  text-align: center; padding: 15px; border-radius: 16px; font-size: 20px; font-weight: 800;
  box-shadow: 0 6px 16px rgba(215,25,32,0.28);
}}
.btn-dark {{
  flex: 1.3; background: #0f172a; color: #fff;
  text-align: center; padding: 15px; border-radius: 16px; font-size: 20px; font-weight: 800;
}}
.btn-secondary {{
  flex: 1; background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1;
  text-align: center; padding: 15px; border-radius: 16px; font-size: 20px; font-weight: 800;
}}
.map-box {{
  border-radius: 28px; overflow: hidden; border: 3px solid #e2e8f0;
  height: 760px; box-shadow: inset 0 0 20px rgba(0,0,0,0.06);
}}
.map-svg {{ width: 100%; height: 100%; display: block; }}
.sos-banner {{
  background: linear-gradient(135deg, #b91c1c, #7f1d1d); color: #fff;
  border-radius: 24px; padding: 22px 26px; display: flex; align-items: center; gap: 20px;
  box-shadow: 0 12px 28px rgba(185,28,28,0.32);
}}
.sos-badge {{
  background: #fff; color: #b91c1c; font-size: 32px; font-weight: 900;
  padding: 12px 20px; border-radius: 18px;
}}
.sos-title {{ font-size: 27px; font-weight: 900; }}
.sos-sub {{ font-size: 18px; opacity: 0.9; margin-top: 2px; }}
.lang-grid {{
  display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px;
}}
.lang-chip {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 14px;
  text-align: center; padding: 11px 0; font-size: 18px; font-weight: 800; color: #334155;
}}
.lang-chip.active {{ background: #d71920; border-color: #d71920; color: #fff; box-shadow: 0 6px 14px rgba(215,25,32,0.3); }}
</style></head>
<body>
  <div class="top-pill"><span class="dot"></span><span>{loc['badge']}</span></div>
  <h1>{headline}</h1>
  <div class="subtitle">{subtitle}</div>
  <div class="phone-wrap">
    <div class="phone-screen">
      <div class="app-bar">
        <div class="status-row"><span>21:45</span><div class="camera"></div><span>5G · 100%</span></div>
        <div class="header-title"><img class="mini-icon" src="{ICON_URI}" /><span>{loc['app_name']}</span></div>
      </div>
      <div class="screen-body">
        {screen_body_html(loc, idx)}
      </div>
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
  padding-top: 46px; color: #fff;
}}
h1 {{ font-size: 52px; font-weight: 900; text-shadow: 0 6px 24px rgba(0,0,0,0.4); }}
p {{ font-size: 26px; color: rgba(255,235,238,0.92); margin-top: 10px; }}
.tablet {{
  margin-top: 34px; width: 1680px; height: 930px;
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
.split {{ flex: 1; display: grid; grid-template-columns: 1fr 1.15fr; gap: 28px; padding: 28px; }}
.col {{ display: flex; flex-direction: column; gap: 18px; }}
.card {{
  background: #fff; border: 2px solid #e2e8f0; border-radius: 24px; padding: 22px 24px;
  box-shadow: 0 8px 22px rgba(15,23,42,0.06); display: flex; flex-direction: column; gap: 10px;
}}
.card-top {{ display: flex; justify-content: space-between; align-items: center; }}
.badge-open {{ background: #dcfce7; color: #166534; font-size: 16px; font-weight: 800; padding: 6px 14px; border-radius: 10px; }}
.badge-dist {{ background: #fee2e2; color: #b91c1c; font-size: 17px; font-weight: 900; padding: 6px 14px; border-radius: 10px; }}
.t {{ font-size: 25px; font-weight: 900; }}
.a {{ font-size: 18px; color: #64748b; }}
.btns {{ display: flex; gap: 12px; margin-top: 4px; }}
.b1 {{ flex: 1.2; background: #d71920; color: #fff; text-align: center; padding: 13px; border-radius: 14px; font-size: 19px; font-weight: 800; }}
.b2 {{ flex: 1; background: #f1f5f9; color: #0f172a; text-align: center; padding: 13px; border-radius: 14px; font-size: 19px; font-weight: 800; }}
.map {{ border-radius: 26px; overflow: hidden; border: 3px solid #e2e8f0; height: 100%; }}
.map svg {{ width: 100%; height: 100%; display: block; }}
</style></head>
<body>
  <h1>{loc['title']}</h1>
  <p>{loc['fg_sub']}</p>
  <div class="tablet"><div class="screen">
    <div class="bar"><img src="{ICON_URI}" /><span>{loc['app_name']} · {loc['badge']}</span></div>
    <div class="split">
      <div class="col">
        <div class="card"><div class="card-top"><span class="badge-open">{ui['open']}</span><span class="badge-dist">{ui['dist1']}</span></div><div class="t">Şifa Nöbetçi Eczanesi</div><div class="a">Caferağa Mah. Moda Cad. No:14</div><div class="btns"><div class="b1">{ui['route']}</div><div class="b2">{ui['call']}</div></div></div>
        <div class="card"><div class="card-top"><span class="badge-open">{ui['open']}</span><span class="badge-dist">{ui['dist2']}</span></div><div class="t">Hayat Eczanesi</div><div class="a">Cumhuriyet Bulvarı No:82</div><div class="btns"><div class="b1">{ui['route']}</div><div class="b2">{ui['call']}</div></div></div>
        <div class="card"><div class="card-top"><span class="badge-open">{ui['open']}</span><span class="badge-dist">{ui['dist3']}</span></div><div class="t">Anadolu Eczanesi</div><div class="a">İstiklal Sokak No:9</div><div class="btns"><div class="b1">{ui['route']}</div><div class="b2">{ui['call']}</div></div></div>
      </div>
      <div class="map">
        <svg viewBox="0 0 900 760">
          <rect width="900" height="760" fill="#f1f5f9"/>
          <path d="M0 590 Q260 510 480 640 T900 560 L900 760 L0 760 Z" fill="#bae6fd" opacity="0.7"/>
          <rect x="70" y="60" width="210" height="140" rx="24" fill="#dcfce7"/>
          <rect x="610" y="90" width="210" height="160" rx="24" fill="#dcfce7"/>
          <path d="M-20 240 L920 200 M-20 440 L920 490 M220 -20 L260 780 M580 -20 L540 780" stroke="#fff" stroke-width="26" fill="none"/>
          <path d="M-20 560 Q360 360 920 120" stroke="#fde047" stroke-width="30" fill="none"/>
          <circle cx="440" cy="380" r="70" fill="#3b82f6" opacity="0.22"/>
          <circle cx="440" cy="380" r="24" fill="#2563eb" stroke="#fff" stroke-width="7"/>
          <g transform="translate(550,220)"><circle r="36" fill="#d71920" stroke="#fff" stroke-width="6"/><text y="12" text-anchor="middle" fill="#fff" font-size="34" font-weight="900">E</text></g>
          <g transform="translate(240,260)"><circle r="30" fill="#d71920" stroke="#fff" stroke-width="5"/><text y="10" text-anchor="middle" fill="#fff" font-size="28" font-weight="900">E</text></g>
          <g transform="translate(700,420)"><circle r="30" fill="#d71920" stroke="#fff" stroke-width="5"/><text y="10" text-anchor="middle" fill="#fff" font-size="28" font-weight="900">E</text></g>
        </svg>
      </div>
    </div>
  </div></div>
</body></html>"""


def main():
    icon_512 = update_android_icons()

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

            # 1. Studio 512x512 icon
            icon_512.save(os.path.join(base, "icon.png"), format="PNG", optimize=True)

            # 2. Studio Feature Graphic (1024x500)
            page.set_viewport_size({"width": 1024, "height": 500})
            page.set_content(feature_graphic_html(loc), wait_until="load")
            fg_path = os.path.join(base, "featureGraphic.png")
            page.screenshot(path=fg_path, type="png")
            if loc["play_locale"] == "tr-TR":
                Image.open(fg_path).save(
                    os.path.join(ROOT, "play-store-assets", "feature-graphic-1024x500.png"),
                    format="PNG",
                    optimize=True,
                )

            # 3. 4 Studio Phone Screenshots (1080x1920)
            page.set_viewport_size({"width": 1080, "height": 1920})
            for idx, name in enumerate(["1_pharmacies.png", "2_map.png", "3_hospitals.png", "4_medicines.png"]):
                page.set_content(phone_screenshot_html(loc, idx), wait_until="load")
                page.screenshot(path=os.path.join(phone_dir, name), type="png")

            # 4. Tablet Showcase (1920x1200)
            page.set_viewport_size({"width": 1920, "height": 1200})
            page.set_content(tablet_html(loc), wait_until="load")
            tab7_path = os.path.join(tab7_dir, "1_tablet.png")
            page.screenshot(path=tab7_path, type="png")
            Image.open(tab7_path).save(os.path.join(tab10_dir, "1_tablet.png"), format="PNG", optimize=True)

        browser.close()

    print("SUCCESS: Rendered 120 studio-grade Playwright + AI-backdrop Google Play assets + updated Android icons!")


if __name__ == "__main__":
    main()
