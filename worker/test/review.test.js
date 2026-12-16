import test from "node:test";
import assert from "node:assert/strict";
import { review } from "../src/review.js";

const origin = "https://forms.rememberingpresence.com";
const url = origin + "/review/960.webp";
const env = { FIELDNOTES_MEDIA: {}, FIELDNOTES_UPLOAD_KEY: "test-admin" };

test("the review only serves explicitly listed portraits", async () => {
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

test("approved portraits have public read-only URLs", async () => {
  const files = new Map([
    [
      "autumn-960",
      "ec636431def4c45e10831816318c0e5b8154d6dd76ea41cc05014a71acc20f0c",
    ],
    [
      "autumn-1536",
      "7bdc41f145127c5ded294f10c568789659eb08ec688f5c0a37a8d41c2ede1b2d",
    ],
    [
      "playroom-960",
      "0d0f84ef4c6adcb59e3c90405bdd1bbc7504546f1909d6be0aa3e0547079df5a",
    ],
    [
      "playroom-1536",
      "536d2afbffc69ce5e8379ce25e6a2ea85c90c4d16f194163cf359eaf8ed41956",
    ],
  ]);
  for (const [name, hash] of files) {
    const route = origin + "/portraits/" + name + ".webp";
    const get = async (key) => {
      assert.equal(key, "review/" + hash + ".webp");
      return { body: "webp", size: 4 };
    };
    const media = { ...env, FIELDNOTES_MEDIA: { get, head: get } };
    for (const method of ["GET", "HEAD"]) {
      const response = await review(new Request(route, { method }), media);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("Content-Type"), "image/webp");
      assert.equal(
        response.headers.get("Cache-Control"),
        "public, max-age=600",
      );
      assert.match(response.headers.get("X-Robots-Tag"), /noindex/);
      assert.equal(await response.text(), method === "HEAD" ? "" : "webp");
    }
    for (const method of ["PUT", "POST", "DELETE"]) {
      const req = new Request(route, {
        method,
        headers: { Authorization: "Bearer test-admin" },
      });
      assert.equal((await review(req, media)).status, 405);
    }
    const privateRequest = new Request(
      origin + "/review/" + name.replace("playroom-", "") + ".webp",
    );
    assert.equal((await review(privateRequest, media)).status, 404);
    for (const method of ["PUT", "DELETE"]) {
      const request = new Request(privateRequest.url, { method });
      assert.equal((await review(request, media)).status, 401);
    }
    assert.equal(
      (
        await review(new Request(route), {
          FIELDNOTES_MEDIA: { get: async () => null },
        })
      ).status,
      404,
    );
  }
  for (const path of [
    "/portraits/",
    "/portraits/playroom-1280.webp",
    "/portraits/another-960.webp",
    "/portraits/autumn-1280.webp",
  ]) {
    assert.equal(await review(new Request(origin + path), env), null);
  }
});
