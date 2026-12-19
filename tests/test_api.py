"""Integration tests for street-suite (#07 trace, #08 attire/parcel, #09 NL search, #10 bundle)."""
from __future__ import annotations

import base64
from io import BytesIO
from pathlib import Path
import sys
import zipfile

import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
WEIGHT = ROOT / "models/ViT-B-16.pt"

pytestmark = pytest.mark.skipif(
    not WEIGHT.is_file(),
    reason="Local offline CLIP weight ViT-B-16.pt not present (CI lightweight mode)",
)


@pytest.fixture(scope="module")
def client():
    from fastapi.testclient import TestClient
    from app import main

    return TestClient(main.app)


def test_homepage_and_static_assets(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "text/html" in r.headers["content-type"]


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
    assert scores[0] > scores[1], f"Expected matching red jacket a/05 > a/02, got {scores}"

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


def test_08_observe_mask_parcel_and_low_quality_gate(client):
    # White full-face mask positive frame
    r_mask = client.post("/observe", json={"src": "/sample_data/c/01.png"})
    assert r_mask.status_code == 200
    d_mask = r_mask.json()
    assert d_mask["quality"] is True
    assert d_mask["mask"] >= 65.0
    assert len(d_mask["patch"]) == 256

    # Large cardboard parcel positive frame
    r_box = client.post("/observe", json={"src": "/sample_data/c/05.png"})
    assert r_box.status_code == 200
    assert r_box.json()["box"] >= 85.0

    # Blank / low-contrast image must be gated by quality=False
    buf = BytesIO()
    Image.new("RGB", (128, 128), (120, 120, 120)).save(buf, format="PNG")
    blank = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
    r_low = client.post("/observe", json={"src": blank})
    assert r_low.status_code == 200
    assert r_low.json()["quality"] is False


def test_09_chinese_nl_search_and_negation_guard(client):
    r_ok = client.post(
        "/search",
        json={
            "mode": "文字",
            "query": "黄色行李箱",
            "images": ["/sample_data/a/02.png", "/sample_data/a/01.png", "/sample_data/c/05.png"],
        },
    )
    assert r_ok.status_code == 200
    body = r_ok.json()
    assert body["scores"][0] == max(body["scores"])
    assert len(body["terms"]) >= 1

    # Negation must be explicitly rejected to prevent opposite hits
    r_neg = client.post(
        "/search",
        json={"mode": "文字", "query": "没有戴面具的行人", "images": ["/sample_data/a/01.png"]},
    )
    assert r_neg.status_code == 422


def test_10_bundle_zip_supports_c01_to_c12(client):
    r = client.post(
        "/api/bundle",
        json={
            "items": [
                {"src": "/sample_data/a/01.png", "stamp": "C07_2026-12-19_1512"},
                {"src": "/sample_data/c/01.png", "stamp": "C10_2026-12-19_1533"},
            ]
        },
    )
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/zip"
    with zipfile.ZipFile(BytesIO(r.content)) as z:
        names = z.namelist()
        assert names == ["01_C07_2026-12-19_1512.png", "02_C10_2026-12-19_1533.png"]

    # Invalid camera stamp rejected
    bad = client.post(
        "/api/bundle",
        json={"items": [{"src": "/sample_data/a/01.png", "stamp": "C99_2026-12-19_1512"}]},
    )
    assert bad.status_code == 422
