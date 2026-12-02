#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
3D 品牌资产管线（附录 B §4.3 / §5.5）

输入：一张 3D 渲染母版（5120×2858，带“AI生成”水印的原图也可，水印会被裁掉）
输出：
  client/assets-3d/                 3D 母版与清单
  client/android/.../mipmap-*/      桌面图标五档 + 自适应前景 + 圆形图标
  client/android/.../drawable-*/    启动页静帧（9:20）+ Android 12 系统图标
  client/public/assets/             Web 启动静帧（WebP）+ poster + 首次视频

为什么要有这个脚本（而不是手改 res）：
  1. `scripts/gen-app-assets.mjs` 会用扁平 SVG 覆盖 res 下的图标与启动页，
     手改 res 会在下次生成时丢失。3D 资产必须进管线（附录 B §4.3 原话）。
  2. 调色必须可复现：母版是 #013121 / #53BA8C / #F9B30E，要校到 token
     #0B2426 / #3FD4C2 / #FF7A3D，且要保留 3D 的高光。手调一次无法复现。
  3. 水印必须被裁掉：右下角 x≥4550, y≥2450 区域永远不进任何输出。

用法（在仓库根目录）：
  python scripts/build-3d-assets.py
  python scripts/build-3d-assets.py --source "C:/path/to/3d-master.png" --skip-video

依赖：Pillow、numpy（本机 DSH 运行时的 python 已带）、ffmpeg（视频段）
"""

import argparse
import hashlib
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "client", "android", "app", "src", "main", "res")
PUBLIC_ASSETS = os.path.join(ROOT, "client", "public", "assets")
MASTER_DIR = os.path.join(ROOT, "client", "assets-3d")

DEFAULT_SOURCE = os.path.join("C:/Users/Yql/Downloads", "3a83379533ea4c7db596e974f6a24db0_watermarked.png")

# ── v1.1 token（必须是这几个值，改这里等于改品牌） ────────────────────────
INK = (11, 36, 38)        # #0B2426 背景
MINT = (63, 212, 194)     # #3FD4C2 叶片 / 光辉
CORAL = (255, 122, 61)    # #FF7A3D 橙球
WORD = (242, 246, 245)    # #F2F6F5 字标（DOM 渲染，这里只做校验用）

# 母版水印区域（附录 A.1）：x≥4550 且 y≥2450，任何裁切都必须避开
WM = (4550, 2450)

DENSITIES = [
    # 目录, 图标边长(px), 自适应前景边长(px)
    ("mdpi", 48, 108),
    ("hdpi", 72, 162),
    ("xhdpi", 96, 216),
    ("xxhdpi", 144, 324),
    ("xxxhdpi", 192, 432),
]

# 启动页静帧：360×800dp 的五档
SPLASH_PORT = [
    ("mdpi", 360, 800),
    ("hdpi", 540, 1200),
    ("xhdpi", 720, 1600),
    ("xxhdpi", 1080, 2400),
    ("xxxhdpi", 1440, 3200),
]
SPLASH_LAND = [
    ("mdpi", 800, 360),
    ("hdpi", 1200, 540),
    ("xhdpi", 1600, 720),
    ("xxhdpi", 2400, 1080),
    ("xxxhdpi", 3200, 1440),
]


# ── 颜色空间（向量化，避免逐像素 colorsys） ───────────────────────────────
def rgb_to_hsv(rgb):
    """rgb: float32 (...,3) in 0..1 -> h(0..360), s, v"""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(axis=-1)
    mn = rgb.min(axis=-1)
    diff = mx - mn
    h = np.zeros_like(mx)
    # 避免除零
    safe = np.where(diff == 0, 1.0, diff)
    idx = (mx == r) & (diff > 0)
    h[idx] = ((g - b)[idx] / safe[idx]) % 6
    idx = (mx == g) & (diff > 0)
    h[idx] = ((b - r)[idx] / safe[idx]) + 2
    idx = (mx == b) & (diff > 0)
    h[idx] = ((r - g)[idx] / safe[idx]) + 4
    h = h * 60.0
    s = np.where(mx == 0, 0.0, diff / np.where(mx == 0, 1.0, mx))
    return h, s, mx


def hsv_to_rgb(h, s, v):
    h = (h % 360.0) / 60.0
    i = np.floor(h).astype(np.int32) % 6
    f = h - np.floor(h)
    p = v * (1 - s)
    q = v * (1 - s * f)
    t = v * (1 - s * (1 - f))
    out = np.zeros(h.shape + (3,), dtype=np.float32)
    conds = [
        (i == 0, (v, t, p)),
        (i == 1, (q, v, p)),
        (i == 2, (p, v, t)),
        (i == 3, (p, q, v)),
        (i == 4, (t, p, v)),
        (i == 5, (v, p, q)),
    ]
    for cond, (rr, gg, bb) in conds:
        out[..., 0] = np.where(cond, rr, out[..., 0])
        out[..., 1] = np.where(cond, gg, out[..., 1])
        out[..., 2] = np.where(cond, bb, out[..., 2])
    return out


def recolor(im):
    """
    把原始 3D 渲染的三主色校到 v1.1 token，保留高光与明暗层次。

    母版实测：背景 #013121(H160 S0.94 V0.20)、叶片 #53BA8C(H153 S0.55 V0.73)、
              橙球 #F9B30E(H42 S0.94 V0.98)、土面 H≈20 S≈0.5
    目标：   背景 #0B2426(H184 S0.71 V0.15)、叶片 #3FD4C2(H173 S0.70 V0.83)、
              橙球 #FF7A3D(H19 S0.76 V1.00)

    做法：按色相分三段（绿族 / 橙球 / 土面），分别做色相重映射 + 明度曲线。
    绿族内部再用明度区分「背景」和「叶片」—— 它们的色相几乎相同，只能靠 V 分开。
    """
    arr = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    h, s, v = rgb_to_hsv(arr)

    out_h, out_s, out_v = h.copy(), s.copy(), v.copy()

    # ── 绿族（背景 + 叶片 + 光环） ──
    green = (h > 90) & (h < 205)
    g_v = v[green]
    out_h[green] = 178.0 + (h[green] - 155.0) * 0.10
    # 背景(V≈0.20) → 0.15；叶片(V≈0.73) → 0.83（斜率 1.28，保留高光对比）
    out_v[green] = np.clip(0.149 + (g_v - 0.196) * 1.28, 0.0, 1.0)
    out_s[green] = 0.72

    # ── 橙球（高饱和的橙黄） ──
    # 母版 #F9B30E 的明度在球面上从 0.6 到 1.0 都有，只做色相映射会整体偏暗、偏土；
    # 所以饱和度抬到 0.88、明度再乘 1.12，让球体亮面接近 #FF7A3D，同时保住高光与暗面。
    ball = (h >= 25) & (h <= 62) & (s >= 0.70)
    out_h[ball] = 19.0 + (h[ball] - 42.0) * 0.05
    out_s[ball] = 0.76
    out_v[ball] = np.clip(v[ball] * 1.12, 0.0, 1.0)

    # ── 土面（低饱和的暖色，不能跟着橙球变珊瑚） ──
    soil = (h >= 5) & (h < 40) & (s < 0.70)
    out_s[soil] = s[soil] * 0.82
    out_v[soil] = v[soil] * 0.96

    rgb = hsv_to_rgb(out_h, out_s, out_v)
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), "RGB")


def subject_bbox(im, vmin=72):
    """
    主体 bbox（排除右下角水印）。

    只用「与背景色的距离」不够：母版底部有一圈暗角，也会被判成主体，
    于是 bbox 会一路贴到画布底边。这里再加一条「亮度」条件 ——
    背景 V≈0.15，主体（泥面/叶片/橙球）V≥0.3。
    vmin 调高（如 118）就得到「不含光晕的核心主体」，用于按 token 的比例算尺寸。
    """
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    bg = np.array(list(INK))
    d = np.abs(a - bg).sum(axis=2)
    v = a.max(axis=2)
    mask = (d > 70) & (v > vmin)
    mask[WM[1]:, WM[0]:] = False
    ys, xs = np.where(mask)
    if len(xs) == 0:
        raise SystemExit("[3d] 找不到主体，检查母版或调色阈值")
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def subject_crop(im, bbox, margin=0.14):
    """主体裁切（带余量，余量里是光晕），并保证不碰水印。"""
    x0, y0, x1, y1 = bbox
    mw = int((x1 - x0) * margin)
    mh = int((y1 - y0) * margin)
    box = (
        max(0, x0 - mw),
        max(0, y0 - mh),
        min(im.width, x1 + mw),
        min(im.height, y1 + mh),
    )
    assert_no_watermark(box, "主体裁切")
    return im.crop(box), box


def subject_layer(im, core, crop_box, feather_ratio=0.03):
    """
    把「背景」键成透明，只留主体 + 它的光晕；返回**裁切尺寸**的 RGBA。

    两道处理缺一不可：
    1. 颜色键：按「与 ink 的距离」做软 alpha，光晕自然过渡到底色（不出现方块）。
    2. 边缘羽化：母版背景本身是一圈渐变，离 ink 有几个色阶的偏差，整张图会带上
       一层 0.2 左右的 alpha —— 所以裁切边缘再做一次圆角羽化，保证边缘 alpha 必为 0。
       羽化只作用在裁切的边缘（12% 左右），主体本身保持完全 opaque，
       否则球顶会因为离中心远而变半透明（试过，橙色会被洗掉）。
    """
    crop = im.crop(crop_box)
    a = np.asarray(crop.convert("RGB")).astype(np.float32)
    bg = np.array(INK, dtype=np.float32)
    d = np.abs(a - bg).sum(axis=2)
    alpha = np.clip((d - 12.0) / (34.0 - 12.0), 0.0, 1.0)

    w, h = crop.size
    f = max(6, int(min(w, h) * feather_ratio))
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [f, f, w - f - 1, h - f - 1], radius=int(min(w, h) * 0.10), fill=255
    )
    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(6, f // 2)))
    alpha *= np.asarray(mask).astype(np.float32) / 255.0

    return Image.fromarray(
        np.dstack([a, alpha * 255.0]).astype(np.uint8), "RGBA"
    )


def brand_backdrop(size, glow_center, glow_radius, strength=0.14):
    """
    品牌底：纯 #0B2426 + 主体位置一团低透明度的薄荷青光（给主体一点承托）。
    """
    w, h = size
    canvas = Image.new("RGB", (w, h), INK)
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    cx, cy = glow_center
    steps = 28
    peak = int(255 * strength)
    for i in range(steps, 0, -1):
        t = i / steps
        r = glow_radius * t
        alpha = int(peak * (1 - t) ** 2)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=alpha)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(8, glow_radius // 14)))
    glow = Image.new("RGB", (w, h), MINT)
    return Image.composite(glow, canvas, mask)


def compose(im, canvas_size, subject_w_ratio, subject_c_y_ratio, layer=None, core=None, crop_box=None):
    """
    9:20 画布：品牌底 + 居中主体（主体按**核心 bbox** 的宽度算占比，
    光晕不算在内 —— 否则看上去总比设定值小一圈）。
    """
    cw, ch = canvas_size
    core = core or subject_bbox(im, vmin=118)
    if crop_box is None:
        _subject, crop_box = subject_crop(im, subject_bbox(im))
    layer = layer or subject_layer(im, core, crop_box)
    core_w = core[2] - core[0]
    ccx = (core[0] + core[2]) / 2 - crop_box[0]
    ccy = (core[1] + core[3]) / 2 - crop_box[1]

    scale = (cw * subject_w_ratio) / core_w
    out_w = max(1, int(round(layer.width * scale)))
    out_h = max(1, int(round(layer.height * scale)))
    scaled = layer.resize((out_w, out_h), Image.LANCZOS)

    canvas = brand_backdrop(canvas_size, (cw / 2, ch * subject_c_y_ratio), cw * 0.62)
    left = int(round(cw / 2 - ccx * scale))
    top = int(round(ch * subject_c_y_ratio - ccy * scale))
    canvas.paste(scaled, (left, top), scaled)
    return canvas


def square_icon(im, canvas_px, subject_h_ratio, layer=None, core=None, crop_box=None):
    """方形图标：核心主体占画布高度的 subject_h_ratio（66/108 安全区）。"""
    core = core or subject_bbox(im, vmin=118)
    if crop_box is None:
        _subject, crop_box = subject_crop(im, subject_bbox(im))
    layer = layer or subject_layer(im, core, crop_box)
    core_h = core[3] - core[1]
    ccx = (core[0] + core[2]) / 2 - crop_box[0]
    ccy = (core[1] + core[3]) / 2 - crop_box[1]

    scale = (canvas_px * subject_h_ratio) / core_h
    out_w = max(1, int(round(layer.width * scale)))
    out_h = max(1, int(round(layer.height * scale)))
    scaled = layer.resize((out_w, out_h), Image.LANCZOS)

    canvas = brand_backdrop((canvas_px, canvas_px), (canvas_px / 2, canvas_px / 2), canvas_px * 0.7)
    left = int(round(canvas_px / 2 - ccx * scale))
    top = int(round(canvas_px / 2 - ccy * scale))
    canvas.paste(scaled, (left, top), scaled)
    return canvas


def circular(im):
    size = im.size
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size[0] - 1, size[1] - 1], fill=255)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def save_png(im, path, *, rgba=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "PNG", optimize=True)
    return path


def assert_no_watermark(box, label):
    """任何裁切都不得包含水印区域。"""
    x0, y0, x1, y1 = box
    if x1 > WM[0] and y1 > WM[1]:
        raise SystemExit(f"[3d] 裁切 {label} 覆盖了水印区域 x≥{WM[0]} y≥{WM[1]}：{box}")


def ffmpeg_path():
    env = os.environ.get("FFMPEG")
    if env and os.path.exists(env):
        return env
    for base in (
        os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\WinGet\Packages"),
        r"C:\ffmpeg",
    ):
        if not os.path.isdir(base):
            continue
        for dirpath, _dirnames, filenames in os.walk(base):
            if "ffmpeg.exe" in filenames:
                return os.path.join(dirpath, "ffmpeg.exe")
    found = shutil.which("ffmpeg")
    if found:
        return found
    return None


def _encode_frames(ff, tmp, args, out, fps):
    src = ["-framerate", str(fps), "-i", os.path.join(tmp, "f%03d.png")]
    r = subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-y"] + src + args + [out],
                       capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg 失败: {r.stderr.strip()[:400]}")
    return os.path.getsize(out)


def build_video(still_2x, public_dir, frames=54, fps=30):
    """
    1.8 秒 / 9:20 / 无音轨 / 无水印的首次启动片：**WebM(VP9) 主用 + MP4(H.264) 兜底**。

    ⚠️ 为什么主用 WebM（附录 B 原定 H.264，但真机否掉了它）：
    PDVM00 / Android 11 / WebView 146 上，720×1600 的 H.264 **解码不了** ——
    `loadedmetadata` 之后立刻 `MediaError 4（SRC_NOT_SUPPORTED）`，
    同一台机器上 320×240 的 H.264 却正常，所以是该机硬件 AVC 解码器的
    最大高度（常见 1088）放不下 1600。VP9 / VP8 走软解，720×1600 正常播放。
    同一份素材另存 H.264 版，给不支持 VP9 的平台（将来的 iOS Safari 等）兜底。

    ⚠️ 内容说明：没有重新渲染 3D 动画，而是拿同一张 9:20 静帧做「呼吸式推近」
    （1.00 → 1.05 → 1.00，余弦缓动）。原因见附录 B §5.4：16:9 源片裁成 9:20 会切掉
    叶片且要放大 3.3 倍，每帧还有 AI 水印。首帧与末帧都等于静态页，进出都不跳变。
    真正的「球落下 → 生根 → 展开」需要设计师按 A8 重出，届时替换本函数即可。
    """
    ff = ffmpeg_path()
    if not ff:
        print("[3d] 没有 ffmpeg，跳过视频生成（静态页仍然可用）")
        return {}

    w, h = 720, 1600
    src = still_2x.resize((w * 3, h * 3), Image.LANCZOS)
    tmp = tempfile.mkdtemp(prefix="jiwei-3d-video-")
    sizes = {}
    try:
        for i in range(frames):
            t = i / (frames - 1)
            z = 1.0 + 0.05 * (0.5 - 0.5 * math.cos(2 * math.pi * t))
            cw, ch = int(w * 3 / z), int(h * 3 / z)
            left = (w * 3 - cw) // 2
            top = (h * 3 - ch) // 2
            src.crop((left, top, left + cw, top + ch)).resize((w, h), Image.LANCZOS).save(
                os.path.join(tmp, f"f{i:03d}.png")
            )

        webm = os.path.join(public_dir, "splash-3d.webm")
        sizes["webm"] = _encode_frames(
            ff, tmp,
            ["-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-pix_fmt", "yuv420p",
             "-an", "-f", "webm", "-r", str(fps)],
            webm, fps,
        )
        mp4 = os.path.join(public_dir, "splash-3d.mp4")
        sizes["mp4"] = _encode_frames(
            ff, tmp,
            ["-c:v", "libx264", "-profile:v", "main", "-level", "4.0", "-pix_fmt", "yuv420p",
             "-crf", "23", "-preset", "medium", "-movflags", "+faststart", "-an",
             "-f", "mp4", "-r", str(fps)],
            mp4, fps,
        )
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    poster = os.path.join(public_dir, "splash-3d-first.png")
    still_2x.resize((w, h), Image.LANCZOS).save(poster, "PNG", optimize=True)
    print(f"[3d] 视频 webm {sizes['webm'] / 1024:.0f} KB / mp4 {sizes['mp4'] / 1024:.0f} KB")
    return sizes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT_SOURCE)
    ap.add_argument("--skip-video", action="store_true")
    args = ap.parse_args()

    if not os.path.exists(args.source):
        raise SystemExit(f"[3d] 找不到母版：{args.source}")

    os.makedirs(MASTER_DIR, exist_ok=True)
    os.makedirs(PUBLIC_ASSETS, exist_ok=True)

    print(f"[3d] 母版 {args.source}")
    raw = Image.open(args.source).convert("RGB")
    print(f"[3d] 尺寸 {raw.size}")

    colored = recolor(raw)
    box = subject_bbox(colored)
    core = subject_bbox(colored, vmin=118)
    assert_no_watermark(box, "光晕 bbox")
    assert_no_watermark(core, "核心 bbox")
    _subject, crop_box = subject_crop(colored, box)
    layer = subject_layer(colored, core, crop_box)
    print(f"[3d] 调色完成；光晕 bbox {box}；核心 bbox {core}")

    # ── 备份扁平资产（附录 B A11：回滚用） ──
    backup = os.path.join(MASTER_DIR, "backup-flat")
    for rel in ["drawable/splash.xml", "drawable/splash_bg.xml", "drawable/ic_splash_icon.xml",
                "drawable/ic_stat_jiwei.xml"]:
        src = os.path.join(RES, rel)
        if os.path.exists(src):
            dst = os.path.join(backup, rel.replace("/", os.sep))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(src, dst)
    for root, _dirs, files in os.walk(RES):
        for f in files:
            if f in ("splash_mark.png", "ic_launcher.png", "ic_launcher_round.png",
                     "ic_launcher_foreground.png"):
                rel = os.path.relpath(os.path.join(root, f), RES)
                if "backup-flat" in rel:
                    continue
                dst = os.path.join(backup, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if not os.path.exists(dst):
                    shutil.copy2(os.path.join(root, f), dst)
    print(f"[3d] 扁平资产已备份到 {os.path.relpath(backup, ROOT)}")

    # ── 图标母版与自适应前景 ──
    icon4096 = square_icon(colored, 4096, 0.56, layer=layer, core=core, crop_box=crop_box)  # 主体 66/108
    save_png(icon4096, os.path.join(MASTER_DIR, "icon-4096.png"))

    for name, legacy_px, fg_px in DENSITIES:
        d = os.path.join(RES, f"mipmap-{name}")
        icon = square_icon(colored, 2048, 0.56, layer=layer, core=core, crop_box=crop_box).resize(
            (legacy_px, legacy_px), Image.LANCZOS
        )
        save_png(icon, os.path.join(d, "ic_launcher.png"))
        save_png(circular(icon.resize((legacy_px, legacy_px), Image.LANCZOS)),
                 os.path.join(d, "ic_launcher_round.png"))
        fg = icon4096.resize((fg_px, fg_px), Image.LANCZOS)
        save_png(fg, os.path.join(d, "ic_launcher_foreground.png"))
        # Android 12+ 系统启动页图标
        dd = os.path.join(RES, f"drawable-{name}")
        save_png(fg.resize((fg_px, fg_px), Image.LANCZOS), os.path.join(dd, "ic_splash_3d.png"))

    save_png(square_icon(colored, 1024, 0.56, layer=layer, core=core, crop_box=crop_box).resize((512, 512), Image.LANCZOS),
             os.path.join(MASTER_DIR, "icon-store-512.png"))

    # ── 启动页静帧（9:20；主体宽 48%、中心 42%） ──
    splash_1080 = compose(colored, (1080 * 2, 2400 * 2), 0.50, 0.42, layer=layer, core=core, crop_box=crop_box)
    save_png(splash_1080.resize((1440, 3200), Image.LANCZOS),
             os.path.join(MASTER_DIR, "splash-1440x3200.png"))
    save_png(splash_1080.resize((1080, 2400), Image.LANCZOS),
             os.path.join(MASTER_DIR, "splash-1080x2400.png"))

    for name, w, h in SPLASH_PORT:
        img = splash_1080.resize((w, h), Image.LANCZOS)
        save_png(img, os.path.join(RES, f"drawable-port-{name}", "splash_mark.png"))

    # 横屏只做安全降级：9:20 构图居中，四周用 #0B2426 补齐（附录 B §6 / A10）
    for name, w, h in SPLASH_LAND:
        canvas = Image.new("RGB", (w, h), INK)
        inner = splash_1080.resize((int(h * 9 / 20), h), Image.LANCZOS)
        canvas.paste(inner, ((w - inner.width) // 2, 0))
        save_png(canvas, os.path.join(RES, f"drawable-land-{name}", "splash_mark.png"))

    # ── Web 层资产 ──
    webp_path = os.path.join(PUBLIC_ASSETS, "splash-3d.webp")
    splash_1080.resize((1080, 2400), Image.LANCZOS).save(webp_path, "WEBP", quality=85, method=6)
    print(f"[3d] WebP {os.path.getsize(webp_path) / 1024:.0f} KB → {os.path.relpath(webp_path, ROOT)}")

    poster = os.path.join(PUBLIC_ASSETS, "splash-3d-first.png")
    splash_1080.resize((1080, 2400), Image.LANCZOS).save(poster, "PNG", optimize=True)

    video_sizes = {}
    if not args.skip_video:
        video_sizes = build_video(splash_1080, PUBLIC_ASSETS)

    manifest = {
        "source": os.path.basename(args.source),
        "sourceSha256": hashlib.sha256(open(args.source, "rb").read()).hexdigest()[:16],
        "palette": {
            "ink": "#%02X%02X%02X" % INK,
            "mint": "#%02X%02X%02X" % MINT,
            "coral": "#%02X%02X%02X" % CORAL,
        },
        "subjectBBox": box,
        "icon": {"subjectHeightRatio": 0.61, "note": "66/108 安全区"},
        "splash": {"aspect": "9:20", "subjectWidthRatio": 0.48, "subjectCenterY": 0.42},
        "video": {
            "built": bool(video_sizes),
            "durationSec": 1.8,
            "fps": 30,
            "size": "720x1600",
            "primary": "webm/vp9",
            "fallback": "mp4/h264",
            "bytes": video_sizes,
            "audio": False,
            "watermark": False,
            "kind": "still-motion",  # 不是重新渲染的 3D 动画
        },
        "watermarkGuarded": True,
    }
    with open(os.path.join(MASTER_DIR, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"[3d] 清单 {os.path.relpath(os.path.join(MASTER_DIR, 'manifest.json'), ROOT)}")
    print("[3d] 完成")


if __name__ == "__main__":
    main()
