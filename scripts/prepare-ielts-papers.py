#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
把剑桥雅思 PDF 的听力部分切成页面镜像，生成 App 可用的题库（方案 B · 页面镜像）。

用法（本机 Python 3.15 已装 PyMuPDF 1.28.2）：

  # 抽样一本一套（推荐先跑这个）
  python scripts/prepare-ielts-papers.py --book 14 --test 1

  # 指定页码（自动定位不准时兜底）
  python scripts/prepare-ielts-papers.py --book 14 --test 1 --pages 10-15

  # 只抽取答案页原文，方便人工核对
  python scripts/prepare-ielts-papers.py --book 14 --test 1 --answers-only

产出：

  client/public/ielts-papers/book-14/test-1/p10.jpg … p15.jpg   页面镜像（150dpi 灰度）
  client/public/ielts-papers/book-14/test-1/paper.json          客户端可见的清单（不含答案）
  server/src/content/ieltsPapers.generated.ts                   服务端题库（含答案），两种构建都能用

为什么答案走一个"服务端生成的 TS 模块"而不是 JSON 文件：
App 形态的后端跑在 WebView 里（PGlite + express-shim），读不了 Node 的 fs；
生成成 TS 模块后，网页版与 App 版用的是同一份代码，不需要任何文件系统或 fetch 分支。
答案只进服务端模块，不会下发到页面（页面只拿到题面图片与题号范围）。
"""

import argparse
import json
import re
import sys
from pathlib import Path

try:
    import pymupdf
except ImportError:  # 老版本只有 fitz 这个名字
    import fitz as pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parent))

from ielts_answers_lib import validate_answers  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
AUDIO_DIR = REPO / "英语雅思听力"
PUBLIC_DIR = REPO / "client" / "public" / "ielts-papers"
SERVER_MODULE = REPO / "server" / "src" / "content" / "ieltsPapers.generated.ts"
MANUAL_ANSWERS_DIR = Path(__file__).resolve().parent / "ielts-answers"

# 人工核对过的页表：扫描件没有文字层，自动定位不适用，一律写在这里
PAGE_MAP = Path(__file__).resolve().parent / "ielts-page-map.json"

SECTION_KEYS = ["1", "2", "3", "4"]


def log(msg):
    print(f"[papers] {msg}")


def open_pdf(book):
    pdf = AUDIO_DIR / f"Cambridge-IELTS-{book:02d}.pdf"
    if not pdf.exists():
        raise SystemExit(f"找不到 PDF：{pdf}")
    return pymupdf.open(pdf)


def page_text(doc, index):
    return doc[index].get_text("text") or ""


def detect_listening_pages(doc, test):
    """
    关键字定位某一套的听力页：从 SECTION 1/PART 1 开始，到 READING PASSAGE 之前结束。

    为什么不能"取第一个 SECTION 1 页"：每套开头都长一样，答案页里也印着
    "Section 1, Questions 1–10"，只按内容找会把 Test 2/3/4 定位到 Test 1 甚至答案页上。
    这里做两件事：
      1. 候选页必须**带有本套的 Test N 标记**（页眉，通常在页面前两行）；
      2. 答案页（含 answer key）一律排除。
    """
    candidates = []
    for i in range(doc.page_count):
        low = page_text(doc, i).lower()
        if "answer key" in low:
            continue
        starts_section = re.search(r"(section|part)\s*1\b", low) and re.search(r"questions?\s*1\b", low)
        if not starts_section:
            continue

        # 页眉的 Test N 通常就在本页顶部；本页没有才看上一页（别把上一套的页眉当成这一套的）
        own = re.findall(r"\btest\s*([1-4])\b", low)
        if own:
            label = int(own[0])
        else:
            previous = re.findall(r"\btest\s*([1-4])\b", page_text(doc, i - 1).lower() if i > 0 else "")
            label = int(previous[0]) if previous else None
        candidates.append((i, label))

    start = None
    for index, label in candidates:
        if label == test:
            start = index
            break
    if start is None:
        # 兜底：按顺序取第 N 个候选
        if len(candidates) >= test:
            start = candidates[test - 1][0]
        else:
            return None

    for i in range(start + 1, doc.page_count):
        # 看前 15 行（不是全文）：正文里出现 "writing"（如 "start writing children's stories"）
        # 不代表这一页换成了写作卷；但有些书的页眉是多行版权声明，只看 3 行又会漏掉真正的标题。
        lines = [line.strip() for line in page_text(doc, i).splitlines() if line.strip()][:15]
        head = " ".join(lines).lower()
        if re.search(r"(reading passage|^reading$|writing task|^writing$|^speaking$)", head, re.M):
            return start + 1, i
        if re.search(r"\b(reading passage|writing task)\b", head):
            return start + 1, i
    return start + 1, min(start + 10, doc.page_count)


def detect_answer_pages(doc, test):
    """答案页：同时含 'answer key' 与 'TEST {test}' 与 'LISTENING'，且不是目录页。"""
    found = []
    for i in range(doc.page_count):
        low = page_text(doc, i).lower()
        if "contents" in low:
            continue
        if "answer key" in low and f"test {test}" in low and "listening" in low:
            # 目录页/封面也会提到 answer key，要求正文里真的出现题号或 Section
            if "questions" in low or "section" in low:
                found.append(i + 1)
    return found


def parse_answers_from_page(doc, page_no):
    """
    按坐标从答案页读出 1–40 的答案。

    说明：这本书的 PDF 文字层是 OCR 产物，答案词经常被拆错（Canadian → "Can aaian"），
    所以这里的结果只作为**草稿**；正式答案优先读 scripts/ielts-answers/*.json（人工核对过）。
    仍然实现它，是为了让"有干净文字层的书"能自动出草稿，减少人工量。
    """
    page = doc[page_no - 1]
    words = page.get_text("words")  # (x0, y0, x1, y1, text, block, line, word)
    if not words:
        return {}

    # 先按 y 聚成行，再按 x 排序
    rows = {}
    for word in words:
        x0, y0, _x1, _y1, text = word[0], word[1], word[2], word[3], word[4]
        key = round(y0 / 6)
        rows.setdefault(key, []).append((x0, text))

    answers = {}
    current_no = None
    for key in sorted(rows):
        cells = [text for _x, text in sorted(rows[key])]
        if not cells:
            continue
        head = cells[0].strip()
        # 形如 "11&12" 或 "12"
        match = re.fullmatch(r"(\d{1,2})(?:&(\d{1,2}))?", head)
        if match:
            current_no = int(match.group(1))
            rest = " ".join(cells[1:]).strip()
            if rest and rest.upper() not in {"IN EITHER ORDER"}:
                answers[str(current_no)] = rest
            if match.group(2):
                current_no = int(match.group(2))
            continue
        if current_no is not None and cells:
            # 上一行没读到答案，下一行补上
            if str(current_no) not in answers:
                value = " ".join(cells).strip()
                if value and not value.upper().startswith("SECTION"):
                    answers[str(current_no)] = value
                current_no = None
    return answers


def load_manual_answers(paper_id):
    path = MANUAL_ANSWERS_DIR / f"{paper_id}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def render_pages(doc, pages, out_dir, dpi, quality, force=False):
    out_dir.mkdir(parents=True, exist_ok=True)
    files = []
    total = 0
    for page_no in pages:
        target = out_dir / f"p{page_no}.jpg"
        # force：改了 --dpi 时必须重渲染，否则会沿用上次的分辨率（踩过一次）
        if force or not target.exists():
            pix = doc[page_no - 1].get_pixmap(dpi=dpi, colorspace=pymupdf.csGRAY)
            pix.save(target, jpg_quality=quality)
        total += target.stat().st_size
        files.append({"page": page_no, "file": target.name, "bytes": target.stat().st_size})
    return files, total


def section_of_page(doc, page_no):
    """
    判断某一页属于第几节（1–4），用于「分节播放」时自动翻页。

    两条依据，先关键字再生题号：
    1. `SECTION n` / `PART n`（注意这本书的 OCR 会把 SECTION 拼成 SECTBON）；
    2. `Questions 11-20` 这类题号区间 —— 11–20 就是第 2 节。
    """
    text = page_text(doc, page_no - 1)
    low = text.lower()
    match_section = re.search(r"(?:section|part|sect[a-z]{0,3}n)\s*([1-4])", low)
    if match_section:
        return int(match_section.group(1))

    match_range = re.search(r"questions?\s*(\d{1,2})\s*(?:[-\u2013\u2014=~]|and)\s*(\d{1,2})", low)
    if match_range:
        first = int(match_range.group(1))
        return max(1, min(4, (first + 9) // 10))
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--book", type=int, required=True)
    parser.add_argument("--test", type=int, required=True)
    parser.add_argument("--pages", help="形如 10-15，覆盖自动定位")
    parser.add_argument("--dpi", type=int, default=150)
    parser.add_argument("--force", action="store_true", help="已经渲染过的页也重新渲染（改 dpi 时用）")
    parser.add_argument("--quality", type=int, default=75)
    parser.add_argument("--answers-only", action="store_true")
    parser.add_argument("--rebuild-index", action="store_true", help="只根据已有 paper.json 重建服务端模块")
    args = parser.parse_args()

    paper_id = f"book-{args.book:02d}-test-{args.test}"
    out_dir = PUBLIC_DIR / f"book-{args.book:02d}" / f"test-{args.test}"

    if args.rebuild_index:
        rebuild_server_module()
        return

    doc = open_pdf(args.book)

    manual_map = {}
    if PAGE_MAP.exists():
        try:
            manual_map = json.loads(PAGE_MAP.read_text(encoding="utf-8")).get(paper_id, {})
        except Exception:
            manual_map = {}

    forced_sections = manual_map.get("sections") or {}

    if args.pages or manual_map.get("pages"):
        spec = args.pages or manual_map["pages"]
        match = re.fullmatch(r"(\d+)\s*-\s*(\d+)", spec)
        if not match:
            raise SystemExit("--pages 需要形如 10-15")
        first, last = int(match.group(1)), int(match.group(2))
        log(f"用页表：第 {first}–{last} 页")
    else:
        detected = detect_listening_pages(doc, args.test)
        if not detected:
            raise SystemExit("没定位到听力页，请用 --pages 指定")
        first, last_exclusive = detected
        last = last_exclusive
        log(f"自动定位：第 {first}–{last} 页")

    pages = list(range(first, last + 1))

    # 自检：这套页里必须能认出 Section 1 与 Section 4（文字层书籍）；
    # 扫描件靠页表给 sections，跳过这项检查。定位不准时宁可不生成，也不要生成一套错页。
    if not forced_sections and first <= last:
        window = " ".join(page_text(doc, p - 1).lower() for p in pages)
        has_first = bool(re.search(r"(section|part)\s*1\b", window)) and bool(
            re.search(r"questions?\s*1\b", window)
        )
        has_last = bool(re.search(r"(section|part)\s*4\b", window)) or bool(
            re.search(r"questions?\s*(3[1-9]|40)\b", window)
        )
        if not (has_first and has_last):
            log(
                f"⚠ 第 {first}–{last} 页里找不到完整的 4 个 section（first={has_first}, last={has_last}），"
                "这套先不生成；请用 --pages 指定，或写进 scripts/ielts-page-map.json"
            )
            return

    answer_pages = detect_answer_pages(doc, args.test)
    log(f"答案页：{answer_pages or '未检出'}")

    if args.answers_only:
        draft = {}
        for page_no in answer_pages:
            draft.update(parse_answers_from_page(doc, page_no))
        print(json.dumps(draft, ensure_ascii=False, indent=2))
        return

    manual = load_manual_answers(paper_id)
    if manual:
        # 生成前先校验：答案缺题/空答案/顺序组非法时直接停，别把半成品标成可判分
        problems = validate_answers(manual, expect_id=paper_id)
        if problems:
            raise SystemExit(f"答案文件 {paper_id}.json 校验不过：{'；'.join(problems)}")
        answers = {str(k): (v if isinstance(v, list) else [str(v)]) for k, v in manual["answers"].items()}
        either = manual.get("eitherOrder", [])
        # 答案来源写在答案文件里：manual = 人工核对过；draft = 只用来减少打字的草稿。
        # 硬规则（方案 v1.1 §4.1）：draft 永远不置 scored —— 草稿判分等于把错答案当真。
        declared = manual.get("answerSource")
        source = declared if declared in ("manual", "draft") else "manual"
        if source == "draft":
            log("⚠ 答案标记为 draft（尚未逐题人工核对）：这套按练习卷生成，不判分")
    else:
        draft = {}
        for page_no in answer_pages:
            draft.update(parse_answers_from_page(doc, page_no))
        answers = {k: [v] for k, v in draft.items()}
        either = []
        source = "draft" if answers else "none"
        if source == "none":
            log("⚠ 没拿到答案：这套可以听、看题、作答，但暂时无法判分")

    scored = bool(answers) and source != "draft"

    files, total_bytes = render_pages(doc, pages, out_dir, args.dpi, args.quality, args.force)
    log(f"渲染 {len(files)} 页，共 {total_bytes / 1024 / 1024:.2f} MB")

    sections = {}
    if forced_sections:
        # 扫描件：页码 → 第几节 由页表给出（按页眉人工核对过）
        for key, page_list in forced_sections.items():
            sections[str(key)] = [int(p) for p in page_list]
    else:
        for item in files:
            sec = section_of_page(doc, item["page"])
            if sec:
                sections.setdefault(str(sec), []).append(item["page"])

    paper = {
        "id": paper_id,
        "book": args.book,
        "test": args.test,
        "title": f"剑桥雅思 {args.book} · Test {args.test}",
        "pdf": f"Cambridge-IELTS-{args.book:02d}.pdf",
        "pages": files,
        "sections": sections,
        "questionCount": 40,
        "answerSource": source,
        "scored": scored,
    }
    (out_dir / "paper.json").write_text(json.dumps(paper, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"写入 {out_dir / 'paper.json'}")

    # 没有答案就不要写答案文件：空文件会被 check-answers.py 判为"缺 40 题"，
    # 而且会让 server 端多出一份 score=false 的脏数据
    if answers:
        write_server_answers(paper_id, args.book, args.test, answers, either, scored)
    rebuild_server_module()


def write_server_answers(paper_id, book, test, answers, either_order, scored):
    """把答案写到服务端模块的源码目录（单独文件，方便人工核对与 diff）。"""
    target = REPO / "server" / "src" / "content" / "ielts-answers"
    target.mkdir(parents=True, exist_ok=True)
    payload = {
        "id": paper_id,
        "book": book,
        "test": test,
        "scored": scored,
        "answers": answers,
        "eitherOrder": either_order,
    }
    (target / f"{paper_id}.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    log(f"写入 {target / f'{paper_id}.json'}")


def rebuild_server_module():
    """把 client/public 下的 paper.json 与答案 JSON 合成一个 TS 模块。"""
    answers_dir = REPO / "server" / "src" / "content" / "ielts-answers"
    entries = []
    for paper_json in sorted(PUBLIC_DIR.glob("book-*/test-*/paper.json")):
        paper = json.loads(paper_json.read_text(encoding="utf-8"))
        answer_file = answers_dir / f"{paper['id']}.json"
        answers = json.loads(answer_file.read_text(encoding="utf-8")) if answer_file.exists() else None
        entries.append({"paper": paper, "answers": answers})

    body = json.dumps(entries, ensure_ascii=False, indent=2)
    header = (
        "/**\n"
        " * 由 scripts/prepare-ielts-papers.py 生成，**不要手改**。\n"
        " *\n"
        " * 页面镜像（方案 B）：每套 = 若干张题目页图片 + 40 题答案 + 音频 section 对应关系。\n"
        " * 答案只存在这个服务端模块里，页面拿不到（提交后才在判分结果里回传）。\n"
        " */\n"
        "import type { IeltsPaperAnswerSet, IeltsPaperManifest } from './ieltsPaperTypes.js';\n\n"
    )
    lines = [header, "export interface GeneratedPaper {\n  paper: IeltsPaperManifest;\n  answers: IeltsPaperAnswerSet | null;\n}\n\n"]
    lines.append("export const IELTS_PAPERS: readonly GeneratedPaper[] = ")
    lines.append(body)
    lines.append(";\n")
    SERVER_MODULE.write_text("".join(lines), encoding="utf-8")
    log(f"写入 {SERVER_MODULE}（{len(entries)} 套）")


if __name__ == "__main__":
    sys.exit(main())
