from __future__ import annotations

from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
WEIGHT = ROOT / "models/ViT-B-16.pt"

pytestmark = pytest.mark.skipif(
    not WEIGHT.is_file(),
    reason="Local offline CLIP weight ViT-B-16.pt not present (CI lightweight mode)",
)


def test_07_clothing_and_item_search(client):
    # Clothing swatch search (zero face / full-frame identity embedding)
    r_cloth = client.post(
        "/search",
        json={
            "mode": "衣物",
            "query": "/sample_data/a/01.png",
            "images": ["/sample_data/a/05.png", "/sample_data/a/02.png"],
        },
    )
    assert r_cloth.status_code == 200
    scores = r_cloth.json()["scores"]
    assert len(scores) == 2
    assert scores[0] > scores[1], (
        f"Expected matching red jacket a/05 > a/02, got {scores}"
    )

    # Item search (yellow rolling suitcase)
    r_item = client.post(
        "/search",
        json={
            "mode": "物品",
            "query": "/sample_data/a/02.png",
            "images": ["/sample_data/a/06.png", "/sample_data/a/01.png"],
        },
    )
    assert r_item.status_code == 200
    item_scores = r_item.json()["scores"]
    assert item_scores[0] > item_scores[1]
