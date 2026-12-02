"""
答案页普查：先扫文字层，再对扫描件生成联系表（contact sheet）。

用法：
  python scripts/survey-answer-pages.py                 # 全部 18 册，输出报告 + 联系表
  python scripts/survey-answer-pages.py --book 14       # 只查一本
  python scripts/survey-answer-pages.py --sheets-only   # 只补联系表

产出：
  .logs/survey/report.txt                 每册的页数、末 30 页文字量与疑似答案页
  .logs/survey/book-XX-last30.jpg         末 30 页的 5×6 联系表（60dpi）
"""
import argparse
import re
from pathlib import Path

import pymupdf

REPO = Path(__file__).resolve().parent.parent
AUDIO = REPO / "英语雅思听力"
OUT = REPO / ".logs" / "survey"

COLS, ROWS = 5, 6
DPI = 60


def text_of(doc, i):
    try:
        return doc[i].get_text("text") or ""
    except Exception:
        return ""


def looks_like_answer_page(text):
    low = text.lower()
    has_key = "answer key" in low or "answer keys" in low or "答案" in low
    has_test = bool(re.search(r"test\s*[1-4]", low))
    has_listening = "listening" in low
    numbered = len(re.findall(r"(?m)^\s*\d{1,2}\s*$", text)) >= 5
    return (has_key and has_test) or (has_listening and has_test and numbered)


def survey_book(book, make_sheets):
    pdf = AUDIO / f"Cambridge-IELTS-{book:02d}.pdf"
    if not pdf.exists():
        return None
    doc = pymupdf.open(pdf)
    pages = doc.page_count
    last = list(range(max(0, pages - 30), pages))

    candidates = []
    total_chars = 0
    for i in last:
        text = text_of(doc, i)
        total_chars += len(text)
        if looks_like_answer_page(text):
            candidates.append(i + 1)

    result = {
        "book": book,
        "pages": pages,
        "chars_last30": total_chars,
        "scanned": total_chars < 500,
        "answer_pages": candidates,
    }

    if make_sheets:
        make_contact_sheet(doc, last, book)
    doc.close()
    return result


def make_contact_sheet(doc, page_indexes, book):
    """把末 30 页拼成一张 5×6 的联系表，一眼看出哪几页是答案表。"""
    tiles = []
    for i in page_indexes:
        pix = doc[i].get_pixmap(dpi=DPI, colorspace=pymupdf.csGRAY)
        tiles.append(pix)

    if not tiles:
        return
    width = max(t.width for t in tiles)
    height = max(t.height for t in tiles)
    sheet = pymupdf.Pixmap(pymupdf.csGRAY, pymupdf.IRect(0, 0, COLS * width, ROWS * height))
    sheet.clear_with(220)
    for index, tile in enumerate(tiles[: COLS * ROWS]):
        col = index % COLS
        row = index // COLS
        target = pymupdf.IRect(col * width, row * height, col * width + tile.width, row * height + tile.height)
        tile.set_origin(target.x0, target.y0)
        sheet.copy(tile, tile.irect)

    OUT.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT / f"book-{book:02d}-last30.jpg", jpg_quality=70)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--book", type=int, action="append")
    parser.add_argument("--sheets-only", action="store_true")
    args = parser.parse_args()

    books = args.book or list(range(4, 22))
    OUT.mkdir(parents=True, exist_ok=True)

    rows = []
    for book in books:
        result = survey_book(book, make_sheets=not args.sheets_only)
        if result:
            rows.append(result)
            flag = "扫描件" if result["scanned"] else "有文字层"
            print(
                f"book-{book:02d}: {result['pages']:3d} 页 · 末30页 {result['chars_last30']:6d} 字符"
                f" · {flag} · 疑似答案页 {result['answer_pages'] or '未检出'}"
            )

    report = OUT / "report.txt"
    with report.open("w", encoding="utf-8") as handle:
        for row in rows:
            handle.write(
                f"{row['book']:02d}\t{row['pages']}\t{row['chars_last30']}\t"
                f"{'scanned' if row['scanned'] else 'text'}\t{row['answer_pages']}\n"
            )
    print(f"\n报告：{report}")
    print(f"联系表：{OUT}")


if __name__ == "__main__":
    main()
