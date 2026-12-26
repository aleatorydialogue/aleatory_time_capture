import { test } from "node:test";
import assert from "node:assert/strict";
import { replay } from "../src/replay.js";
import release from "../src/replay-files.json" with { type: "json" };
import updated from "../src/replay-files-v2.json" with { type: "json" };

const root = "https://forms.rememberingpresence.com/replay/balloons-v1/";
const name = "blocks/00001.dynamic.csp";
const asset = release[name];
const req = (path, method = "GET", headers = {}) =>
  new Request(root + path, {
    method,
    headers,
    ...(method === "PUT" ? { body: "test" } : {}),
  });
test("replay permits only pinned files and keeps existing endpoints separate", async () => {
  assert.equal(
    await replay(
      new Request("https://forms.rememberingpresence.com/apply"),
      {},
    ),
    null,
  );
  for (const file of [
    "",
    "constructor",
    "transport.json",
    "blocks/00025.dynamic.csp",
    "block-worker.js.map",
    "room.ply.bak",
  ])
    assert.equal((await replay(req(file), {})).status, 404);
  assert.equal(
    Object.keys(release).filter((x) => x.endsWith(".csp")).length,
    25,
  );
});
test("private writes require publisher credentials and pin exact digest at storage", async () => {
  let saved;
  const env = {
    FIELDNOTES_UPLOAD_KEY: "test",
    FIELDNOTES_MEDIA: {
      put: async (key, _body, options) => {
        saved = { key, options };
        return true;
      },
    },
  };
  for (const method of ["PUT", "DELETE"])
    assert.equal((await replay(req(name, method), env)).status, 401);
  const headers = { Authorization: "Bearer test" };
  assert.equal((await replay(req(name, "PUT", headers), env)).status, 413);
  headers["Content-Length"] = String(asset.bytes);
  assert.equal((await replay(req(name, "PUT", headers), env)).status, 415);
  headers["Content-Type"] = asset.mime;
  assert.equal((await replay(req(name, "PUT", headers), env)).status, 201);
  assert.equal(saved.options.sha256, asset.sha256);
  assert.equal(saved.key, "stream/balloons-v1/" + asset.sha256);
  assert.equal(saved.options.onlyIf.etagDoesNotMatch, "*");
  env.FIELDNOTES_MEDIA.put = () => {
    throw Error("mismatch");
  };
  assert.equal((await replay(req(name, "PUT", headers), env)).status, 422);
});
test("verified public GET and HEAD expose lengths to the viewer without permitting cross-site writes", async () => {
  const item = { size: asset.bytes, body: "bytes" };
  const env = {
    FIELDNOTES_MEDIA: { get: async () => item, head: async () => item },
  };
  assert.equal((await replay(req(name), env)).status, 404);
  item.customMetadata = { digest: asset.sha256 };
  for (const method of ["GET", "HEAD"]) {
    const res = await replay(req(name, method), env);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Length"), String(asset.bytes));
    assert.equal(
      res.headers.get("Access-Control-Allow-Origin"),
      "https://rememberingpresence.com",
    );
    assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
    assert.equal(await res.text(), method === "HEAD" ? "" : "bytes");
  }
});

const v2 = "https://forms.rememberingpresence.com/replay/balloons-v2/";

test("the updated replay exposes only its pinned files", async () => {
  assert.deepEqual(
    Object.keys(updated)
      .filter((file) => file.endsWith(".csp"))
      .sort(),
    Array.from(
      { length: 25 },
      (_, i) => `blocks/${String(i).padStart(5, "0")}.dynamic.csp`,
    ),
  );
  assert.notEqual(updated[name].sha256, asset.sha256);
  for (const file of [
    "",
    "__proto__",
    "transport.json",
    "blocks/00025.dynamic.csp",
  ]) {
    assert.equal((await replay(new Request(v2 + file), {})).status, 404);
  }
  assert.equal(
    await replay(new Request(v2.replace("-v2/", "-v3/") + name), {}),
    null,
  );
});

test("identical filenames cannot mix the releases or fall back to old objects", async () => {
  for (const file of ["settings.json", name]) {
    const pin = updated[file];
    const item = {
      size: pin.bytes,
      body: "bytes",
      customMetadata: { digest: pin.sha256 },
    };
    const read = (key) =>
      key === "stream/balloons-v2/" + pin.sha256 ? item : null;
    const env = { FIELDNOTES_MEDIA: { head: read, get: read } };
    for (const method of ["GET", "HEAD"]) {
      const response = await replay(new Request(v2 + file, { method }), env);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("ETag"), '"' + pin.sha256 + '"');
      assert.equal((await replay(req(file, method), env)).status, 404);
    }
    item.customMetadata.digest = "wrong";
    assert.equal((await replay(new Request(v2 + file), env)).status, 404);
  }
});

test("a new upload needs publisher authorization and leaves the original intact", async () => {
  const pin = updated[name];
  let saved;
  const env = {
    FIELDNOTES_UPLOAD_KEY: "test",
    FIELDNOTES_MEDIA: {
      put: (key, _body, options) => {
        saved = { key, options };
        return true;
      },
    },
  };
  for (const method of ["PUT", "DELETE"]) {
    assert.equal(
      (await replay(new Request(v2 + name, { method }), env)).status,
      401,
    );
  }
  const upload = new Request(v2 + name, {
    method: "PUT",
    body: "test",
    headers: {
      Authorization: "Bearer test",
      "Content-Length": String(pin.bytes),
      "Content-Type": pin.mime,
    },
  });
  assert.equal((await replay(upload, env)).status, 201);
  assert.equal(saved.key, "stream/balloons-v2/" + pin.sha256);
  assert.equal(saved.options.sha256, pin.sha256);
  assert.equal(saved.options.onlyIf.etagDoesNotMatch, "*");
});
