"""
检查所有雅思答案文件（人工录入后跑一次，避免"录错一半就上架"）。

用法：
  python scripts/check-answers.py

规则（与生成题库时用的是同一套，见 scripts/ielts_answers_lib.py）：
  - 1–40 题齐全、没有空答案；
  - 题号在 1–40 之内、不重复；
  - eitherOrder 分组合法（≥2 题、引用真实题号、不重复分组）；
  - 文件里的 id 与文件名一致；
  - **答案来源与判分资格一致**：answerSource = draft 的卷子必须 scored: false
    （方案 v1.1 §4.1 的硬规则：草稿只用来减少打字，人工核对后才改成 manual）；
  - **三处副本一致**：`scripts/ielts-answers/` → `server/src/content/ielts-answers/`
    → 客户端 `paper.json`。改了源文件却忘了重新生成，这里会报出来。

退出码 = 有问题的文件数（0 = 全部通过）。
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from ielts_answers_lib import iter_answer_files, load_answers, validate_answers  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
SOURCES = REPO / "scripts" / "ielts-answers"
GENERATED = REPO / "server" / "src" / "content" / "ielts-answers"
PAPERS = REPO / "client" / "public" / "ielts-papers"


def paper_paths() -> dict[str, Path]:
    paths = {}
    for paper_json in PAPERS.glob("book-*/test-*/paper.json"):
        try:
            paths[load_answers(paper_json)["id"]] = paper_json
        except Exception:
            continue
    return paths


def normalize(payload: dict) -> dict:
    """把源文件与生成副本压成同一形状，才能比对（源文件的值可能是字符串或数组）。"""
    answers = {}
    for raw_key, value in (payload.get("answers") or {}).items():
        forms = value if isinstance(value, list) else [value]
        answers[str(int(raw_key))] = tuple(sorted(str(item).strip() for item in forms))
    groups = payload.get("eitherOrder") or []
    return {
        "answers": answers,
        "eitherOrder": sorted(tuple(sorted(int(number) for number in group)) for group in groups),
    }


def declared_source(payload: dict) -> str:
    """答案来源：不写默认 manual（兼容早期文件），只认 manual / draft。"""
    value = payload.get("answerSource")
    return value if value in ("manual", "draft") else "manual"


def check_consistency(payload: dict, paper_id: str, papers: dict[str, Path]) -> list[str]:
    """来源 → 生成副本 → 客户端 paper.json 三处是否一致。"""
    problems: list[str] = []
    source = declared_source(payload)
    expected_scored = source != "draft"

    paper_json = papers.get(paper_id)
    if paper_json is None:
        problems.append(f"找不到对应的 paper.json（{paper_id}）")
    else:
        paper = load_answers(paper_json)
        if paper.get("answerSource") != source:
            problems.append(
                f"paper.json 的 answerSource 是 {paper.get('answerSource')!r}，答案文件写的是 {source!r}"
                "（改了答案没重新生成？）"
            )
        if bool(paper.get("scored")) != expected_scored:
            problems.append(
                f"paper.json 的 scored 是 {paper.get('scored')}，但 answerSource={source} 应为 {expected_scored}"
            )

    generated_path = GENERATED / f"{paper_id}.json"
    if not generated_path.exists():
        problems.append(f"缺少服务端副本 {generated_path.relative_to(REPO)}（跑一次生成脚本）")
    else:
        generated = load_answers(generated_path)
        if bool(generated.get("scored")) != expected_scored:
            problems.append(
                f"服务端副本的 scored 是 {generated.get('scored')}，但 answerSource={source} 应为 {expected_scored}"
            )
        if normalize(generated) != normalize(payload):
            problems.append(
                "服务端副本与源答案不一致（改了源文件但没重新生成题库）"
            )

    return problems


def main() -> int:
    papers = paper_paths()
    failures = 0
    checked = 0
    scored = 0

    for path in iter_answer_files(SOURCES):
        checked += 1
        payload = load_answers(path)
        paper_id = payload.get("id") or path.stem

        # 部分答案（外部找来的、只覆盖某几个 Section）：只做结构校验，不要求 40 题齐全，
        # 也永远不会被标成 scored —— 只有 40 题齐了才可能上架判分
        if payload.get("partial") or path.name.endswith(".partial.json"):
            bad = []
            for raw_key, value in (payload.get("answers") or {}).items():
                try:
                    key = int(raw_key)
                except (TypeError, ValueError):
                    bad.append(f"题号不是数字：{raw_key!r}")
                    continue
                if not 1 <= key <= 40:
                    bad.append(f"题号越界：{key}")
                forms = value if isinstance(value, list) else [value]
                if not [f for f in forms if str(f).strip()]:
                    bad.append(f"第 {key} 题没有答案")
            if bad:
                failures += 1
                print(f"✗ {path.relative_to(REPO)}（部分答案）")
                for problem in bad:
                    print(f"    - {problem}")
            else:
                keys = sorted(int(k) for k in payload["answers"])
                print(
                    f"◐ {paper_id}（部分答案 {len(keys)}/40）：{keys[0]}–{keys[-1]}"
                    + ("，等补齐后再上架判分" if len(keys) < 40 else "")
                )
            continue

        problems = validate_answers(payload, expect_id=paper_id)
        problems += check_consistency(payload, paper_id, papers)

        if problems:
            failures += 1
            print(f"✗ {path.relative_to(REPO)}")
            for problem in problems:
                print(f"    - {problem}")
        else:
            source = declared_source(payload)
            if source != "draft":
                scored += 1
            groups = payload.get("eitherOrder") or []
            print(
                f"✓ {paper_id}: {len(payload['answers'])} 题"
                + (f"，顺序组 {groups}" if groups else "")
                + ("" if source != "draft" else "，草稿（不判分）")
            )

    print()
    if checked == 0:
        print("没有找到答案文件")
        return 1
    print(f"共检查 {checked} 个答案文件（{scored} 套可判分），{failures} 个有问题")
    return failures


if __name__ == "__main__":
    sys.exit(main())
