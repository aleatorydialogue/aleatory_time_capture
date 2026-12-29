// Keep each release and its bucket keys separate, even for identical files.
import original from "./replay-files.json" with { type: "json" };
import dance from "./replay-files-dance.json" with { type: "json" };
import updated from "./replay-files-v2.json" with { type: "json" };

const releases = new Map([
  ["dm2r69xqb8sfhjvp", dance],
  ["balloons-v1", original],
  ["balloons-v2", updated],
]);
const headers = {
  "Access-Control-Allow-Origin": "https://rememberingpresence.com",
  "Access-Control-Allow-Methods": "GET, HEAD",
  "Access-Control-Expose-Headers": "Content-Length, ETag, Content-Encoding",
  "Timing-Allow-Origin": "https://rememberingpresence.com",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex",
  "Referrer-Policy": "no-referrer",
};
const empty = (status) => new Response(null, { status, headers });

export async function replay(request, env) {
  const path = new URL(request.url).pathname;
  const match = /^\/replay\/([^/]+)\/(.*)$/.exec(path);
  if (!match) return null;
  const [, version, name] = match;
  const release = releases.get(version);
  if (!release) return null;
  if (!Object.hasOwn(release, name)) return empty(404);
  const { bytes, sha256, mime } = release[name];
  const key = `stream/${version}/${sha256}`;
  const store = env.FIELDNOTES_MEDIA;
  if (!store) return empty(503);
  const method = request.method;
  if (method === "OPTIONS") return empty(204);
  if (method === "HEAD" || method === "GET") {
    const object =
      method === "HEAD" ? await store.head(key) : await store.get(key);
    if (
      !object ||
      object.size !== bytes ||
      object.customMetadata?.digest !== sha256
    )
      return empty(404);
    return new Response(method === "HEAD" ? null : object.body, {
      headers: {
        ...headers,
        "Cache-Control": "public, max-age=600, no-transform",
        "Content-Length": String(bytes),
        "Content-Type": mime,
        ETag: '"' + sha256 + '"',
      },
    });
  }
  if (method !== "PUT" && method !== "DELETE") return empty(405);
  if (
    !env.FIELDNOTES_UPLOAD_KEY ||
    request.headers.get("Authorization") !==
      "Bearer " + env.FIELDNOTES_UPLOAD_KEY
  )
    return empty(401);
  if (method === "DELETE") {
    await store.delete(key);
    return empty(204);
  }
  if (!request.body || Number(request.headers.get("Content-Length")) !== bytes)
    return empty(413);
  if (request.headers.get("Content-Type") !== mime) return empty(415);
  // R2 validates the pinned SHA-256 on the incoming stream before committing.
  try {
    const saved = await store.put(key, request.body, {
      sha256,
      onlyIf: { etagDoesNotMatch: "*" },
      httpMetadata: { contentType: mime },
      customMetadata: { digest: sha256 },
    });
    return empty(saved ? 201 : 409);
  } catch {
    return empty(422);
  }
}
