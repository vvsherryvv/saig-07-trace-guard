from __future__ import annotations

import base64
from io import BytesIO
from pathlib import Path

import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WEIGHT = ROOT / "models/ViT-B-16.pt"

pytestmark = pytest.mark.skipif(
    not WEIGHT.is_file(),
    reason="Local offline CLIP weight ViT-B-16.pt not present (CI lightweight mode)",
)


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
