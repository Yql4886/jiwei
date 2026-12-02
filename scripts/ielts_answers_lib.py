"""
答案文件（`scripts/ielts-answers/*.json` 与 `server/src/content/ielts-answers/*.json`）的校验。

放在单独模块里，是为了让「生成题库」和「人工检查」用**同一套规则**：
生成时校验不过就不许标 scored:true，人工改完也能一条命令复检。
"""
from __future__ import annotations

import json
from pathlib import Path

QUESTION_COUNT = 40


def load_answers(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def validate_answers(payload: dict, expect_id: str | None = None) -> list[str]:
    """返回问题列表；空列表 = 合法。"""
    problems: list[str] = []

    answers = payload.get("answers")
    if not isinstance(answers, dict) or not answers:
        return ["没有 answers 字段"]

    if expect_id and payload.get("id") != expect_id:
        problems.append(f"id 不匹配：文件里是 {payload.get('id')}，应为 {expect_id}")

    keys: set[int] = set()
    for raw_key, value in answers.items():
        try:
            key = int(raw_key)
        except (TypeError, ValueError):
            problems.append(f"题号不是数字：{raw_key!r}")
            continue
        if key < 1 or key > QUESTION_COUNT:
            problems.append(f"题号越界：{key}")
            continue
        keys.add(key)

        forms = value if isinstance(value, list) else [value]
        forms = [str(item).strip() for item in forms]
        if not forms or all(not item for item in forms):
            problems.append(f"第 {key} 题没有答案")

    missing = [str(n) for n in range(1, QUESTION_COUNT + 1) if n not in keys]
    if missing:
        problems.append(f"缺题号：{','.join(missing)}")

    either = payload.get("eitherOrder") or []
    seen_groups: set[tuple[int, ...]] = set()
    for group in either:
        if not isinstance(group, list) or len(group) < 2:
            problems.append(f"eitherOrder 组不合法：{group}")
            continue
        numbers = [int(item) for item in group]
        if any(number not in keys for number in numbers):
            problems.append(f"eitherOrder 引用了不存在的题号：{numbers}")
        group_key = tuple(sorted(numbers))
        if group_key in seen_groups:
            problems.append(f"eitherOrder 重复分组：{numbers}")
        seen_groups.add(group_key)

    return problems


def iter_answer_files(*dirs: Path):
    for directory in dirs:
        if not directory.exists():
            continue
        for path in sorted(directory.glob("*.json")):
            yield path
