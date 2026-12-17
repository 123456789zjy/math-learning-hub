"""Serve the chapter review and checked school-bank crops on loopback."""
import argparse
from functools import partial, lru_cache
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit, parse_qs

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


MANIFESTS = {
    # Keep the original question identity when a new crop restores a missing header.
    "notes": ("review-ipad/icy/notes", "review-ipad/s3/notes", "notes"),
    "past": ("past", "review-ipad/papers/past", "review-ipad/written/past",
             "review-ipad/senior/written", "review-ipad/senior/mc",
             "grade-years/verified"),
}
FIELDS = set("""id form chapter section topic topicId title question images solution solutionImages
    sourcePages sourcePageNumber exampleType exampleNumber exampleHeadingVerified solutionProvenance
    misconception release academicYear term assessmentType paperNumber paperId questionNumber
    subquestion questionType marks primaryMarks answer acceptedAnswers answerType options frequencyVerified
    bonus sourceMarksUnknown gradingUnit mcCount difficulty difficultyEstimated historicalCorrectRate paperSection paperForm secondaryTopics rubric canonicalQuestionId assessmentCompleted""".split())


def same_paper_form(record, form):
    """Reject other sittings before admitting either their IDs or their media."""
    paper = re.match(r"^(?:20\d\d-\d\d-)?(s[1-6])-", str(record.get("paperId", "")), re.I)
    prefix = re.match(r"^(?:20\d\d-\d\d-)?(s\d+)-", str(record.get("id", "")), re.I)
    return (record.get("form") is not None and paper is not None and paper[1].upper() == form
            and (prefix is None or prefix[1].upper() == form)
            and (record.get("paperForm") == form or
                 (form in ("S1", "S2", "S3") and "paperForm" not in record)))


def revision():
    files = [BANK / (name + ".json") for names in MANIFESTS.values() for name in names]
    files.append(BANK / "review-ipad/legacy.json")
    return tuple(path.stat().st_mtime_ns if path.exists() else 0 for path in files)


@lru_cache(maxsize=1)
def snapshot(version):
    suggested = read_json("review-ipad/legacy", {})
    groups = {form: {"form": form, "notes": [], "past": []} for form in ("S1", "S2", "S3", "S4", "S5", "S6")}
    media = set()
    seen = set()
    # Earlier previews included an illustration with no question and a pair
    # of merged prompts. The latter now have individual question records.
    retired = {"notes-s1-5-2-naming-and-regularity", "notes-s1-1-1-compare-four-eight"}
    for kind, names in MANIFESTS.items():
        for name in names:
            for record in preview_records(name):
                form = str(record.get("form", "")).removeprefix("S")
                bucket = groups.get("S" + form)
                key = (form, kind, record.get("id"))
                if bucket is None or not key[2] or key in seen or key[2] in retired:
                    continue
                if form in ("4", "5", "6") and (kind != "past" or record.get("assessmentCompleted") is not True):
                    continue
                if kind == "notes" and not (record.get("exampleHeadingVerified") is True and
                                           re.match(r"^Examples?\b", record.get("exampleNumber", ""), re.I)):
                    continue
                if kind == "past" and (not same_paper_form(record, bucket["form"]) or
                                       not record.get("solutionImages") or record.get("assessmentCompleted") is False):
                    continue
                paths = record.get("images", []) + record.get("solutionImages", [])
                if not record.get("images") or not all(MEDIA.fullmatch(p) and
                        (p.startswith("media/") or re.match(r"(?:review-ipad|grade-years)/[\w-]+/media/", p))
                        and (BANK / p).is_file() for p in paths):
                    continue
                seen.add(key)
                media.update(paths)
                row = {k: v for k, v in record.items() if k in FIELDS}
                if row["id"] in suggested:
                    row["rubric"] = suggested[row["id"]]
                    row["marks"] = sum(step["marks"] for step in row["rubric"])
                if kind == "past":
                    row["source"] = " ".join(str(record.get(k, "")) for k in
                                             ("academicYear", "assessmentType", "questionNumber"))
                bucket[kind].append(row)
    return groups, media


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
        groups, media = snapshot(revision())
        if path == "/__school_review/bank":
            form = parse_qs(urlsplit(self.path).query).get("form", ["S1"])[0]
            if form not in groups:
                return self.send_error(404)
            data = groups[form]
            return self.send_private(json.dumps(data).encode(), "application/json", include_body)
        prefix = "/__school_review/media/"
        relative = path.removeprefix(prefix)
        if not path.startswith(prefix) or not MEDIA.fullmatch(relative) or relative not in media:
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
