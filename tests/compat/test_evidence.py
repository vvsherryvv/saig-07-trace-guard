from __future__ import annotations

import zipfile
from io import BytesIO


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
        json={
            "items": [{"src": "/sample_data/a/01.png", "stamp": "C99_2026-12-19_1512"}]
        },
    )
    assert bad.status_code == 422
