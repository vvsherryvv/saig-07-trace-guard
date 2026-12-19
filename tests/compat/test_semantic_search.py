from __future__ import annotations

from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
WEIGHT = ROOT / "models/ViT-B-16.pt"

pytestmark = pytest.mark.skipif(
    not WEIGHT.is_file(),
    reason="Local offline CLIP weight ViT-B-16.pt not present (CI lightweight mode)",
)


def test_09_chinese_nl_search_and_negation_guard(client):
    r_ok = client.post(
        "/search",
        json={
            "mode": "文字",
            "query": "黄色行李箱",
            "images": [
                "/sample_data/a/02.png",
                "/sample_data/a/01.png",
                "/sample_data/c/05.png",
            ],
        },
    )
    assert r_ok.status_code == 200
    body = r_ok.json()
    assert body["scores"][0] == max(body["scores"])
    assert len(body["terms"]) >= 1

    # Negation must be explicitly rejected to prevent opposite hits
    r_neg = client.post(
        "/search",
        json={
            "mode": "文字",
            "query": "没有戴面具的行人",
            "images": ["/sample_data/a/01.png"],
        },
    )
    assert r_neg.status_code == 422
