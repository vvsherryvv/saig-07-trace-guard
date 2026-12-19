"""Run the mock review desk without installing ML dependencies."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class Desk(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        base = Path(__file__).resolve().parents[2]
        url = urlsplit(path).path
        if url == "/":
            url = "/static/index.html"
        if url.startswith("/static/src/") or url == "/static/index.html":
            url = url.replace("/static/", "/frontend/", 1)
        else:
            url = url.replace("/static/", "/frontend/public/", 1)
        file = (base / url.lstrip("/")).resolve()
        if not file.is_file() or not any(
            file.is_relative_to(base / d) for d in ["frontend", "sample_data"]
        ):
            return str(base / "not-found")
        return str(file)


if __name__ == "__main__":
    print("http://127.0.0.1:8100/?10", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8100), Desk).serve_forever()
