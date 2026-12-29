"""Seal one unlinked public dance release and verify the media before deploying Pages."""

import argparse
import hashlib
import itertools
import json
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

import requests

VERSION = "dm2r69xqb8sfhjvp"
ORIGIN = "https://rememberingpresence.com"
BASE = f"https://forms.rememberingpresence.com/replay/{VERSION}/"
ROOT = Path(__file__).resolve().parents[1]
PINS = ROOT / "worker/src/replay-files-dance.json"
PAGE = ROOT / "public/replay" / VERSION / "index.html"
CONTENT = {
    "application/octet-stream": ["rig.bin", "room.ply"],
    "text/javascript": [
        "index.js",
        "block-worker.js",
        "frames.mjs",
        "buffer.mjs",
        "detail.mjs",
    ],
    "application/wasm": ["gsaf-decoder.wasm"],
    "text/css": ["brand-v1.css", "index.css"],
    "text/plain": ["LICENSE", "PLAYCANVAS-LICENSE", "THIRD_PARTY_NOTICES.md"],
    "application/json": ["settings.json", "hero.foundry.json"],
    "image/svg+xml": ["compact.svg"],
}
MIME = {name: mime for mime, names in CONTENT.items() for name in names}
EXPECTED = set(MIME) | {
    f"{kind}/{n:05d}.bin" for kind in ("frames", "detail") for n in range(300)
}
PRIVATE = re.compile(
    rb"(?:/home/|/mnt/|pipeline_data/|\.experiment-ledger/|\.ts\.net|localhost:[0-9]+|[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12})"
)
local = threading.local()


def check(ok, message):
    if not ok:
        raise ValueError(message)


class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = {}

    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            info = dict(attrs)
            self.tags[info.get("name")] = info.get("content", "")


def check_page(html):
    meta = Meta()
    meta.feed(html.decode())
    rules = set(re.split(r"[,\s]+", meta.tags.get("robots", "").lower()))
    check(
        {"noindex", "nofollow", "noarchive", "noimageindex"} <= rules,
        "Missing robots policy",
    )
    check(meta.tags.get("referrer") == "no-referrer", "Missing referrer protection")
    check(BASE.encode() in html, "Wrong media base")


def hash_bytes(data):
    return hashlib.sha256(data).hexdigest()


def check_groups(meta, pins):
    frames = meta["groups"]
    detail = meta["detail"]
    check(
        detail["format"] == "FRD1" and len(detail["groups"]) == len(frames) == 300,
        "Unexpected time grouping",
    )
    for i, (group, layer) in enumerate(zip(frames, detail["groups"], strict=True)):
        count = min(15, 4491 - 15 * i)
        frame_key = f"frames/{i:05d}.bin"
        check(
            group["url"] == frame_key
            and group["first"] == 15 * i
            and group["count"] == count
            and group["offset"] == 0
            and group["bytes"] == group["file_bytes"] == pins[frame_key]["bytes"]
            and group["sha256"] == pins[frame_key]["sha256"],
            f"Incorrect body clock or digest {frame_key}",
        )
        detail_key = f"detail/{i:05d}.bin"
        offsets = layer["offsets"]
        check(
            len(offsets) == count + 1
            and offsets[0] == 4
            and all(x <= y for x, y in itertools.pairwise(offsets))
            and offsets[-1] == layer["bytes"] == pins[detail_key]["bytes"]
            and layer["sha256"] == pins[detail_key]["sha256"],
            f"Incorrect projection clock or digest {detail_key}",
        )


def scan(root):
    check(root.is_dir() and not root.is_symlink(), "Expected the sealed site directory")
    pins = {}
    page = None
    for path in sorted(root.rglob("*")):
        key = path.relative_to(root).as_posix()
        check(not path.is_symlink(), "No links inside the public release")
        if path.is_dir():
            check(key in ("detail", "frames"), f"Unexpected directory {key}")
            continue
        check(
            path.is_file() and 0 < path.stat().st_size <= 90 * 2**20,
            f"Unexpected object size or type {key}",
        )
        if key == "index.html":
            page = path.read_bytes()
            check_page(page)
            continue
        mime = MIME.get(key)
        if re.fullmatch(r"(?:frames|detail)/[0-9]{5}\.bin", key):
            mime = "application/octet-stream"
        check(mime, f"Unexpected public asset {key}")
        data = path.read_bytes()
        if mime == "application/json" or key.endswith(".mjs"):
            check(not PRIVATE.search(data), f"Internal identifier in {key}")
        pins[key] = {"bytes": len(data), "mime": mime, "sha256": hash_bytes(data)}
    check(
        page and not PRIVATE.search(page) and set(pins) == EXPECTED,
        "Missing file or private page",
    )
    meta = json.loads((root / "hero.foundry.json").read_bytes())
    check(
        meta["fps"] == 15
        and meta["count"] == 4491
        and meta["static_model_url"] == "room.ply",
        "Unexpected timeline or room",
    )
    check(
        meta["static_model_sha256"] == pins["room.ply"]["sha256"]
        and meta["rig"]["sha256"] == pins["rig.bin"]["sha256"],
        "Unexpected room or rig",
    )
    check_groups(meta, pins)
    return pins, page


def session():
    if not hasattr(local, "session"):
        local.session = requests.Session()
        local.session.trust_env = False
        local.session.headers.update({"Origin": ORIGIN, "Accept-Encoding": "identity"})
    return local.session


def transfer(root, key, pin, token):
    # Only the worker may see the uploader credential. Do not follow redirects.
    url = BASE + key
    for attempt in range(5):
        try:
            with session().head(url, timeout=25, allow_redirects=False) as head:
                if head.status_code == 404 and token:
                    data = (root / key).read_bytes()
                    check(
                        hash_bytes(data) == pin["sha256"], f"Local file changed {key}"
                    )
                    with session().put(
                        url,
                        data=data,
                        headers={
                            "Authorization": "Bearer " + token,
                            "Content-Type": pin["mime"],
                        },
                        allow_redirects=False,
                        timeout=180,
                    ) as put:
                        if put.status_code not in (201, 409):
                            put.raise_for_status()
                            raise ValueError(
                                f"Upload status {put.status_code} for {key}"
                            )
                else:
                    head.raise_for_status()
                    check(head.status_code == 200, f"Unexpected HEAD for {key}")
            with session().get(
                url, stream=True, allow_redirects=False, timeout=150
            ) as response:
                response.raise_for_status()
                headers = response.headers
                check(
                    response.status_code == 200
                    and headers.get("Access-Control-Allow-Origin") == ORIGIN
                    and headers.get("Content-Type", "").split(";")[0] == pin["mime"]
                    and "noindex" in headers.get("X-Robots-Tag", ""),
                    f"Invalid public headers for {key}",
                )
                digest = hashlib.sha256()
                size = 0
                for chunk in response.iter_content(1 << 20):
                    digest.update(chunk)
                    size += len(chunk)
                check(
                    digest.hexdigest() == pin["sha256"] and size == pin["bytes"],
                    f"Public checksum failure {key}",
                )
            return
        except requests.RequestException as error:
            code = getattr(error.response, "status_code", None)
            # Different edges may briefly disagree just after deploying a new
            # namespace. Retry only the pinned upload, never accept a missing file.
            transient = code in (408, 429) or (token and code == 404)
            if attempt == 4 or (code and code < 500 and not transient):
                raise
            time.sleep(2**attempt)


def publish(root, pins, upload):
    token = None
    if upload:
        conf = json.loads(
            (Path.home() / ".config/opal/fieldnotes-publisher.json").read_bytes()
        )
        check(
            conf["media_origin"].startswith("https://forms.rememberingpresence.com")
            and conf["upload_key"],
            "Missing publisher configuration",
        )
        token = conf["upload_key"]

    def send(key):
        transfer(root, key, pins[key], token)

    # Probe first. Confirm the linked resources before making the index available.
    send("settings.json")
    others = sorted(set(pins) - {"settings.json", "hero.foundry.json"})
    with ThreadPoolExecutor(5) as pool:
        for i, _ in enumerate(pool.map(send, others), 1):
            if i % 25 == 0:
                print(f"Verified {i} / {len(others)} dependencies", flush=True)
    send("hero.foundry.json")
    print("Verified every remote asset")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=["prepare", "check", "upload", "verify"])
    p.add_argument("root", type=Path)
    args = p.parse_args()
    pins, page = scan(args.root)
    print(
        "Checked",
        len(pins),
        "public assets,",
        sum(v["bytes"] for v in pins.values()),
        "bytes",
        flush=True,
    )
    if args.action == "prepare":
        PAGE.parent.mkdir(exist_ok=True, parents=True)
        PAGE.write_bytes(page)
        PINS.write_text(json.dumps(pins, indent=2, sort_keys=True) + "\n")
        return
    check(
        json.loads(PINS.read_bytes()) == pins and PAGE.read_bytes() == page,
        "Mismatch against committed release files",
    )
    if args.action in ("upload", "verify"):
        publish(args.root, pins, args.action == "upload")


if __name__ == "__main__":
    main()
