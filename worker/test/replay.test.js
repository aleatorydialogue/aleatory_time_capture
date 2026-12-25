import { test } from "node:test";
import assert from "node:assert/strict";
import { replay } from "../src/replay.js";
import release from "../src/replay-files.json" with { type: "json" };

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
