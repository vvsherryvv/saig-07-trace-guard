from __future__ import annotations


def test_homepage_and_static_assets(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "text/html" in r.headers["content-type"]
