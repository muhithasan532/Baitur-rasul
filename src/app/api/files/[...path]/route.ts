import { promises as fs } from "fs";
import path from "path";
import { MIME_BY_EXT, UPLOAD_DIR } from "@/server/storage";

export const dynamic = "force-dynamic";

/** Serves locally stored uploads (the S3/R2 driver serves directly from its public URL). */
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const full = path.resolve(UPLOAD_DIR, ...parts);
  if (!full.startsWith(UPLOAD_DIR + path.sep)) return new Response("Not found", { status: 404 });
  const ext = path.extname(full).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(full);
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
