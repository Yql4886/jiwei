"""
扫描 client/public/ielts-audio 目录，生成 index.json。

为什么单独一个脚本：音频是分批抽的（今天抽第 1 套、明天抽第 5 套），
清单必须由**目录实际内容**推导，而不是每次抽完覆盖写一份"本次抽了什么"——
否则第二次抽会把第一次的记录冲掉。这样任何一次抽取后重跑它都能得到正确的清单。

用法：
  python scripts/build-audio-index.py
"""
import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
ROOT = REPO / "client" / "public" / "ielts-audio"
AUDIO_EXT = {".mp3", ".m4a", ".aac", ".wav", ".ogg"}


def main():
    if not ROOT.exists():
        raise SystemExit(f"没有音频目录：{ROOT}")

    books = {}
    total = 0
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in AUDIO_EXT:
            continue
        rel = path.relative_to(ROOT).as_posix()
        match = re.search(r"book-(\d{1,2})/test-(\d+)/section-(\d+)", rel)
        if not match:
            # 兼容别人手工放的目录：从文件名里找 Test N / Section M
            name = path.name
            test = re.search(r"test\s*(\d)", name, re.I)
            section = re.search(r"section\s*(\d)", name, re.I)
            book = re.search(r"book-(\d{1,2})", rel)
            if not (test and section and book):
                continue
            book_no, test_no, section_no = int(book.group(1)), int(test.group(1)), int(section.group(1))
        else:
            book_no, test_no, section_no = int(match.group(1)), int(match.group(2)), int(match.group(3))

        size = path.stat().st_size
        total += size
        book = books.setdefault(book_no, {})
        test = book.setdefault(test_no, [])
        test.append({"section": section_no, "file": rel, "bytes": size})

    manifest = {"generatedAt": "", "books": []}
    for book_no in sorted(books):
        tests = []
        for test_no in sorted(books[book_no]):
            sections = sorted(books[book_no][test_no], key=lambda item: item["section"])
            tests.append({"test": test_no, "sections": sections})
        manifest["books"].append({"book": book_no, "tests": tests})

    OUT = ROOT / "index.json"
    OUT.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"写入 {OUT}")
    print(f"共 {sum(len(t['sections']) for b in manifest['books'] for t in b['tests'])} 段，{total / 1024 / 1024:.1f} MB")
    for book in manifest["books"]:
        tests = ", ".join(
            f"T{t['test']}({len(t['sections'])} 段)" for t in book["tests"]
        )
        print(f"  book-{book['book']:02d}: {tests}")


if __name__ == "__main__":
    main()
