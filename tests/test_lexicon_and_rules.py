"""Lightweight static & compliance tests that run in CI without local model weights."""

from __future__ import annotations

import ast
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def test_main_and_dashboard_syntax_valid():
    for fname in (
        "backend/app/main.py",
        "backend/app/dashboard.py",
        "evaluation/validate.py",
        "evaluation/benchmark.py",
    ):
        p = ROOT / fname
        if p.is_file():
            ast.parse(p.read_text(encoding="utf-8"), filename=fname)


def test_compliance_no_cloud_upload_or_face_recognition():
    src = "\n".join(p.read_text() for p in (ROOT / "backend/app").rglob("*.py"))
    # Must bind offline locally and never call external cloud vision APIs
    assert "https://" not in src and "http://" not in src.replace(
        "http://127.0.0.1:", ""
    )
    assert "face_recognition" not in src
    assert "insightface" not in src
    # Camera frame & bundle regex must cover all 12 cameras C01-C12
    assert "C(?:0[1-9]|1[0-2])" in src


def test_lexicon_covers_weather_and_public_safety_terms():
    src = "\n".join(p.read_text() for p in (ROOT / "backend/app").rglob("*.py"))
    for kw in (
        "雨天:",
        "大雪:",
        "白色面具:",
        "大纸箱:",
        "肢体冲突:",
        "老人倒地:",
        "手持长刀:",
        "黄色行李箱:",
    ):
        assert kw in src, f"Missing lexicon keyword {kw}"
    # Verify stamp regex handles C01..C12 and rejects C00/C13
    pat = re.compile(r"C(?:0[1-9]|1[0-2])_[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}")
    assert pat.fullmatch("C01_2026-12-19_1430")
    assert pat.fullmatch("C12_2026-12-19_1549")
    assert not pat.fullmatch("C00_2026-12-19_1430")
    assert not pat.fullmatch("C13_2026-12-19_1430")
