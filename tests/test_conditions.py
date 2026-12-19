"""Run frontend condition parser and dwell-continuity unit tests via Node.js."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent


@pytest.mark.skipif(not shutil.which("node"), reason="node runtime not available")
def test_frontend_conditions_js():
    res = subprocess.run(
        ["node", str(ROOT / "tests/test_conditions.js")],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert res.returncode == 0, (
        f"node test_conditions.js failed: {res.stderr}\n{res.stdout}"
    )
    assert "conditions passed" in res.stdout
