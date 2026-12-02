"""
扫描件版 PDF 的页眉速查：把每页顶部一条裁下来拼成超长图，一屏看十几页的页眉。

为什么要它：第 05 册这类扫描件没有文字层，`get_text()` 全空，
自动定位听力页 / 答案页都失效；而整页缩略图在 768px 宽下又看不清页眉。
只裁顶部 18% 并按 150dpi 渲染，一页页眉在缩略图里仍然可读。

用法：
  python scripts/survey-headers.py --book 05 --from 8 --to 40
  python scripts/survey-headers.py --book 05 --from 120 --to 145 --out answer-headers

产出：.logs/survey/<out>.jpg（每行 = 一页，左侧标页码）
"""
import argparse
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parent.parent
AUDIO = REPO / "英语雅思听力"
OUT = REPO / ".logs" / "survey"

BAND = 0.18  # 顶部 18%
DPI = 150


def load_font(size: int):
    for candidate in (
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ):
        if Path(candidate).exists():
            try:
                return ImageFont.truetype(candidate, size)
            except Exception:
                continue
    return ImageFont.load_default()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--book", type=int, required=True)
    parser.add_argument("--from", dest="start", type=int, required=True)
    parser.add_argument("--to", dest="end", type=int, required=True)
    parser.add_argument("--out", default=None)
    parser.add_argument("--band", type=float, default=BAND, help="裁顶部多少比例（默认 0.18；页眉靠下的书要调大）")
    parser.add_argument(
        "--dpi", type=int, default=DPI,
        help="渲染 dpi；页面尺寸特别大的扫描件（A3）要调小，否则长图会被压到看不清",
    )
    args = parser.parse_args()

    pdf = AUDIO / f"Cambridge-IELTS-{args.book:02d}.pdf"
    if not pdf.exists():
        raise SystemExit(f"找不到 {pdf}")
    doc = pymupdf.open(pdf)
    OUT.mkdir(parents=True, exist_ok=True)

    crops = []
    for page_no in range(args.start, min(args.end, doc.page_count) + 1):
        page = doc[page_no - 1]
        # 注意：不要用 get_pixmap(clip=...)。有些书的页面内容装在 BBox 巨大的
        # Form XObject 里（剑 21 就是），带 clip 渲染会整页空白。
        # 先整页渲染，再用 PIL 裁顶部——慢一点，但不会漏图。
        pix = page.get_pixmap(dpi=args.dpi, colorspace=pymupdf.csGRAY)
        image = Image.frombytes("L", (pix.width, pix.height), pix.samples)
        band = max(1, int(image.height * args.band))
        crops.append((page_no, image.crop((0, 0, image.width, band))))

    if not crops:
        raise SystemExit("没有页面")

    label_width = 90
    width = max(img.width for _n, img in crops) + label_width
    row_height = max(img.height for _n, img in crops)
    sheet = Image.new("RGB", (width, row_height * len(crops)), "white")
    draw = ImageDraw.Draw(sheet)
    font = load_font(42)

    for index, (page_no, image) in enumerate(crops):
        sheet.paste(image, (label_width, index * row_height))
        draw.text((8, index * row_height + 8), f"p{page_no}", fill="black", font=font)
        draw.line(
            [(0, (index + 1) * row_height), (width, (index + 1) * row_height)],
            fill=(200, 200, 200),
        )

    name = args.out or f"book-{args.book:02d}-headers-{args.start}-{args.end}"
    target = OUT / f"{name}.jpg"
    sheet.save(target, quality=80)
    print(f"{target}  {sheet.width}x{sheet.height}  {len(crops)} 页")
    doc.close()


if __name__ == "__main__":
    main()
