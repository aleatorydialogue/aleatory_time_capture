"""Offline tests of the release boundary and resumable media publisher."""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import dance_replay as d


class Publication(unittest.TestCase):
    def test_page(self):
        page = (
            '<meta name="robots" content="noindex, nofollow, noarchive, noimageindex" /><meta name="referrer" content="no-referrer" />'
            + d.BASE
        )
        d.check_page(page.encode())
        for lose in (
            "noindex",
            "nofollow",
            "noarchive",
            "noimageindex",
            "no-referrer",
            d.BASE,
        ):
            with self.assertRaises(ValueError):
                d.check_page(page.replace(lose, "").encode())

    def test_unknown_and_aliases(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "ledger.json").write_text("{}")
            with self.assertRaisesRegex(ValueError, "Unexpected public asset"):
                d.scan(root)
            (root / "a.bin").symlink_to(root / "ledger.json")
            with self.assertRaisesRegex(ValueError, "No links"):
                d.scan(root)

    def test_group_clock(self):
        count = 4491
        frames = []
        layers = []
        pins = {}
        for i in range(300):
            n = min(15, count - i * 15)
            path = f"frames/{i:05d}.bin"
            frames.append(
                {
                    "first": i * 15,
                    "count": n,
                    "url": path,
                    "offset": 0,
                    "bytes": n,
                    "file_bytes": n,
                    "sha256": "a",
                }
            )
            pins[path] = {"bytes": n, "sha256": "a"}
            layers.append(
                {"offsets": list(range(4, 5 + n)), "bytes": 4 + n, "sha256": "b"}
            )
            pins[f"detail/{i:05d}.bin"] = {"bytes": n + 4, "sha256": "b"}
        manifest = {"groups": frames, "detail": {"format": "FRD1", "groups": layers}}
        d.check_groups(manifest, pins)
        frames[-1]["first"] += 1
        with self.assertRaisesRegex(ValueError, "body clock"):
            d.check_groups(manifest, pins)
        frames[-1]["first"] -= 1
        layers[0]["offsets"][1] = 999
        with self.assertRaisesRegex(ValueError, "projection clock"):
            d.check_groups(manifest, pins)

    @patch("dance_replay.session")
    def test_send(self, mock):
        conn = mock.return_value
        head = conn.head.return_value.__enter__.return_value
        put = conn.put.return_value.__enter__.return_value
        get = conn.get.return_value.__enter__.return_value
        doc = b"{}"
        pin = {
            "bytes": len(doc),
            "mime": "application/json",
            "sha256": d.hash_bytes(doc),
        }
        get.headers = {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": d.ORIGIN,
            "X-Robots-Tag": "noindex",
        }
        get.iter_content.return_value = [doc]
        get.status_code = 200
        put.status_code = 201
        head.status_code = 404
        with TemporaryDirectory() as directory:
            root = Path(directory)
            name = "settings.json"
            (root / name).write_bytes(doc)
            d.transfer(root, name, pin, "example")
            conn.put.assert_called_once()
            for method in (conn.head, conn.put, conn.get):
                self.assertFalse(method.call_args.kwargs["allow_redirects"])
                self.assertEqual(method.call_args.args[0], d.BASE + name)
            head.status_code = 200
            d.transfer(root, name, pin, "example")
            conn.put.assert_called_once()
            # New releases may serve a stale 404 on the first readback.
            pending = d.requests.HTTPError(response=get)
            get.status_code = 404

            def visible():
                get.status_code = 200

            get.raise_for_status.side_effect = [pending, None]
            with patch(
                "dance_replay.time.sleep", side_effect=lambda _: visible()
            ) as retry:
                d.transfer(root, name, pin, "example")
                retry.assert_called_once()
            conn.put.assert_called_once()
            get.status_code = 404
            get.raise_for_status.side_effect = pending
            with self.assertRaises(d.requests.HTTPError):
                d.transfer(root, name, pin, None)
            get.raise_for_status.side_effect = None
            get.status_code = 200
            get.iter_content.return_value = [b"[]"]
            with self.assertRaisesRegex(ValueError, "checksum"):
                d.transfer(root, name, pin, None)
            get.headers["Access-Control-Allow-Origin"] = "*"
            with self.assertRaisesRegex(ValueError, "headers"):
                d.transfer(root, name, pin, None)


if __name__ == "__main__":
    unittest.main()
