// Only the approved, rendered portraits belong on this route. No listings or raw uploads.
const smallPlayroom =
  "0d0f84ef4c6adcb59e3c90405bdd1bbc7504546f1909d6be0aa3e0547079df5a";
const largePlayroom =
  "536d2afbffc69ce5e8379ce25e6a2ea85c90c4d16f194163cf359eaf8ed41956";
const smallAutumn =
  "ec636431def4c45e10831816318c0e5b8154d6dd76ea41cc05014a71acc20f0c";
const largeAutumn =
  "7bdc41f145127c5ded294f10c568789659eb08ec688f5c0a37a8d41c2ede1b2d";
const images = new Map([
  ["/review/autumn-960.webp", smallAutumn],
  ["/review/autumn-1536.webp", largeAutumn],
  ["/review/960.webp", smallPlayroom],
  ["/review/1536.webp", largePlayroom],
]);
// Public reads are pinned to this artwork, independently of future reviews.
const published = new Map([
  ["/portraits/autumn-960.webp", smallAutumn],
  ["/portraits/autumn-1536.webp", largeAutumn],
  ["/portraits/playroom-960.webp", smallPlayroom],
  ["/portraits/playroom-1536.webp", largePlayroom],
]);
const linkDigest =
  "3fab09ea5e84088aa0d80890a9ffbbbc253ac64dadd3afd3dcade1a88ecf62f5";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Access-Control-Allow-Origin": "https://rememberingpresence.com",
  "Access-Control-Allow-Methods": "GET, HEAD",
  "Access-Control-Allow-Headers": "Authorization",
};
async function digest(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}

export async function review(request, env) {
  const path = new URL(request.url).pathname;
  const publicImage = published.get(path);
  const fingerprint = publicImage ?? images.get(path);
  if (!fingerprint) return null;
  const empty = (status) => new Response(null, { status, headers });
  const { method } = request;
  if (method === "OPTIONS") return empty(204);
  if (publicImage && method !== "GET" && method !== "HEAD") return empty(405);
  const auth = request.headers.get("Authorization");
  const bucket = env.FIELDNOTES_MEDIA;
  if (!bucket) return empty(503);
  const key = "review/" + fingerprint + ".webp";
  if (method === "GET" || method === "HEAD") {
    if (!publicImage) {
      // Keep the capability out of request URLs and access logs.
      const token = /^Bearer ([a-f0-9]{64})$/.exec(auth)?.[1];
      if (
        !token ||
        (await digest(new TextEncoder().encode(token))) !== linkDigest
      )
        return empty(404);
    }
    const file =
      method === "HEAD" ? await bucket.head(key) : await bucket.get(key);
    if (!file) return empty(404);
    return new Response(method === "HEAD" ? null : file.body, {
      headers: {
        ...headers,
        ...(publicImage ? { "Cache-Control": "public, max-age=600" } : {}),
        "Content-Type": "image/webp",
        "Content-Length": String(file.size),
      },
    });
  }
  if (
    !env.FIELDNOTES_UPLOAD_KEY ||
    auth !== "Bearer " + env.FIELDNOTES_UPLOAD_KEY
  )
    return empty(401);
  if (method === "DELETE") {
    await bucket.delete(key);
    return empty(204);
  }
  if (method !== "PUT") return empty(405);
  const size = Number(request.headers.get("Content-Length"));
  if (!size || size > 512 * 1024) return empty(413);
  if (request.headers.get("Content-Type") !== "image/webp") return empty(415);
  const data = await request.arrayBuffer();
  if ((await digest(data)) !== fingerprint) return empty(422);
  const saved = await bucket.put(key, data, {
    onlyIf: { etagDoesNotMatch: "*" },
    httpMetadata: { contentType: "image/webp" },
  });
  return empty(saved ? 201 : 409);
}
