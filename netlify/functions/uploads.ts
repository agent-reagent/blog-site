import { getStore } from "@netlify/blobs";
import type { Context } from "@netlify/functions";

const UPLOAD_STORE = getStore("research-notes-uploads");

export default async (_req: Request, context: Context) => {
  const fromParams = String(context.params?.splat ?? "").replace(/^\/+/, "");
  const fromPath = new URL(_req.url).pathname
    .replace("/.netlify/functions/uploads", "")
    .replace(/^\/+/, "");
  const key = fromParams || fromPath;
  if (!key) {
    return new Response("Not found", { status: 404 });
  }

  const entry = await UPLOAD_STORE.getWithMetadata(key, {
    type: "arrayBuffer",
  });
  if (!entry || !entry.data) {
    return new Response("Not found", { status: 404 });
  }

  const contentType =
    typeof entry.metadata?.contentType === "string"
      ? entry.metadata.contentType
      : "application/octet-stream";

  return new Response(entry.data, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
