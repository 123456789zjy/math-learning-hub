"""Serve the chapter review and checked school-bank crops on loopback."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
BANK = ROOT / ".school-bank"
MEDIA = re.compile(r"(?:[a-z0-9_-]+/)*[a-z0-9_.-]+\.(?:png|webp|jpe?g)", re.I)


def read_json(name, empty):
    try:
        return json.loads((BANK / (name + ".json")).read_text())
    except FileNotFoundError:
        return empty


def preview_records(name):
    rows = read_json(name, [])
    if not isinstance(rows, list):
        raise ValueError("Record manifests must contain arrays")
    return [row for row in rows if isinstance(row, dict) and row.get("release") == "local-review"]


def allowed_media():
    paths = set()
    for row in preview_records("past") + preview_records("notes"):
        for field in ("images", "solutionImages"):
            images = row.get(field)
            if isinstance(images, list):
                paths.update(path for path in images if isinstance(path, str) and MEDIA.fullmatch(path))
    return paths


class ReviewRequest(SimpleHTTPRequestHandler):
    def do_GET(self):
        self.serve_request(True)

    def do_HEAD(self):
        self.serve_request(False)

    def serve_request(self, include_body):
        host = self.headers.get("Host", "").split(":")[0]
        if host not in {"127.0.0.1", "localhost"}:
            return self.send_error(403)
        path = unquote(urlsplit(self.path).path)
        if any(segment.startswith(".") for segment in path.split("/")):
            return self.send_error(404)
        if path.startswith("/__school_review/"):
            if self.headers.get("Sec-Fetch-Site") not in {None, "same-origin", "none"}:
                return self.send_error(403)
            try:
                return self.serve_bank(path, include_body)
            except (ValueError, OSError):
                return self.send_error(503, "School bank could not be read")
        if include_body:
            return super().do_GET()
        return super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def serve_bank(self, path, include_body):
        if path == "/__school_review/bank":
            data = {"notes": preview_records("notes"), "past": preview_records("past"),
                    "coverage": read_json("coverage", {})}
            return self.send_private(json.dumps(data).encode(), "application/json", include_body)
        prefix = "/__school_review/media/"
        relative = path.removeprefix(prefix)
        if not path.startswith(prefix) or not MEDIA.fullmatch(relative) or relative not in allowed_media():
            return self.send_error(404)
        target = (BANK / relative).resolve()
        if not target.is_relative_to(BANK.resolve()) or not target.is_file():
            return self.send_error(404)
        return self.send_private(target.read_bytes(), mimetypes.guess_type(target)[0], include_body)

    def send_private(self, content, mime, include_body):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if include_body:
            self.wfile.write(content)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4207)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), partial(ReviewRequest, directory=str(ROOT))) as server:
        print(f"School review at http://127.0.0.1:{args.port}/", flush=True)
        server.serve_forever()
