import test from "node:test";
import assert from "node:assert/strict";
import { review } from "../src/review.js";

const origin = "https://forms.rememberingpresence.com";
const url = origin + "/review/960.webp";
const env = { FIELDNOTES_MEDIA: {}, FIELDNOTES_UPLOAD_KEY: "test-admin" };

test("the review only serves the two portrait routes", async () => {
  for (const path of [
    "/review/",
    "/review/1.webp",
    "/fieldnotes/",
    "/health",
    "/apply",
  ]) {
    assert.equal(await review(new Request(origin + path), env), null);
  }
  for (const method of ["GET", "HEAD", "OPTIONS"]) {
    const res = await review(new Request(url, { method }), env);
    assert.equal(res.status, method === "OPTIONS" ? 204 : 404);
    assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
    assert.match(res.headers.get("Cache-Control"), /no-store/);
    assert.equal(
      res.headers.get("Access-Control-Allow-Origin"),
      "https://rememberingpresence.com",
    );
  }
  const bad = new Request(url, {
    headers: { Authorization: "Bearer " + "a".repeat(64) },
  });
  assert.equal((await review(bad, env)).status, 404);
});

test("only the approved web images can be uploaded and only by the site publisher", async () => {
  for (const method of ["PUT", "DELETE"]) {
    assert.equal((await review(new Request(url, { method }), env)).status, 401);
  }
  const auth = { Authorization: "Bearer test-admin" };
  const makeRequest = (type, size) =>
    new Request(url, {
      method: "PUT",
      body: "test",
      headers: {
        ...auth,
        "Content-Length": String(size),
        "Content-Type": type,
      },
    });
  assert.equal(
    (await review(makeRequest("image/webp", 600000), env)).status,
    413,
  );
  assert.equal((await review(makeRequest("text/html", 4), env)).status, 415);
  assert.equal((await review(makeRequest("image/webp", 4), env)).status, 422);
});
