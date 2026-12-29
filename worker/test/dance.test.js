import { test } from "node:test";
import assert from "node:assert/strict";
import { replay } from "../src/replay.js";
import dance from "../src/replay-files-dance.json" with { type: "json" };

const root = "https://forms.rememberingpresence.com/replay/dm2r69xqb8sfhjvp/";
const site = "https://rememberingpresence.com";

test("only named public dance derivatives can be addressed", async () => {
  const names = Object.keys(dance);
  for (const prefix of ["frames", "detail"]) {
    assert.deepEqual(
      names.filter((x) => x.startsWith(prefix + "/")).sort(),
      Array.from(
        { length: 300 },
        (_, i) => prefix + "/" + String(i).padStart(5, "0") + ".bin",
      ),
    );
  }
  for (const path of [
    "",
    "constructor",
    "index.html",
    "receipts.json",
    "frames/00300.bin",
    "detail/00299.bin.bak",
    "frames%2F00000.bin",
    "index.js.map",
  ]) {
    const res = await replay(new Request(root + path), {});
    assert.equal(res.status, 404);
    assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
  }
});

test("every dance object is isolated, pinned and CORS readable", async () => {
  const seen = new Set();
  for (const [file, pin] of Object.entries(dance)) {
    assert.match(pin.sha256, /^[0-9a-f]{64}$/);
    assert.ok(pin.bytes > 0 && pin.bytes <= 90 * 2 ** 20);
    if (file.endsWith(".mjs") || file.endsWith(".js"))
      assert.equal(pin.mime, "text/javascript");
    if (file.endsWith(".wasm")) assert.equal(pin.mime, "application/wasm");
    const get = (key) => {
      assert.equal(key, "stream/dm2r69xqb8sfhjvp/" + pin.sha256);
      seen.add(key);
      return {
        size: pin.bytes,
        customMetadata: { digest: pin.sha256 },
        body: "example",
      };
    };
    for (const method of ["GET", "HEAD"]) {
      const res = await replay(new Request(root + file, { method }), {
        FIELDNOTES_MEDIA: { get, head: get },
      });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Access-Control-Allow-Origin"), site);
      assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
      assert.equal(res.headers.get("Content-Type"), pin.mime);
      assert.equal(res.headers.get("Content-Length"), String(pin.bytes));
      assert.equal(await res.text(), method === "HEAD" ? "" : "example");
    }
  }
  assert.ok(seen.size > 300);
});

test("the new scene refuses unauthenticated changes and mismatched objects", async () => {
  const name = "frames/00000.bin";
  const env = {
    FIELDNOTES_MEDIA: {
      get: () => ({
        size: dance[name].bytes,
        customMetadata: { digest: "mismatch" },
      }),
    },
  };
  assert.equal((await replay(new Request(root + name), env)).status, 404);
  for (const method of ["PUT", "DELETE"]) {
    assert.equal(
      (await replay(new Request(root + name, { method }), env)).status,
      401,
    );
  }
});
