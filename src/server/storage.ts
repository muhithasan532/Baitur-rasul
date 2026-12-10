/**
 * Storage abstraction. Default driver stores files on local disk (./uploads, served through
 * /api/files/*). If S3_BUCKET + credentials are present (Cloudflare R2 or any S3-compatible
 * service) files are uploaded there and served from S3_PUBLIC_URL.
 */
import { promises as fs } from "fs";
import path from "path";
import { randomBytes } from "crypto";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export const ALLOWED_TYPES: Record<string, { ext: string; kind: "image" | "document" }> = {
  "image/jpeg": { ext: "jpg", kind: "image" },
  "image/png": { ext: "png", kind: "image" },
  "image/webp": { ext: "webp", kind: "image" },
  "image/gif": { ext: "gif", kind: "image" },
  "application/pdf": { ext: "pdf", kind: "document" },
  "application/msword": { ext: "doc", kind: "document" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: "docx", kind: "document" },
  "application/vnd.ms-excel": { ext: "xls", kind: "document" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { ext: "xlsx", kind: "document" },
};
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

/** Verify the real content (magic bytes) matches the claimed MIME type. */
export function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return "application/zip"; // docx/xlsx
  if (buf.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) return "application/x-ole"; // doc/xls
  return null;
}

export function mimeMatches(claimed: string, sniffed: string | null) {
  if (!sniffed) return false;
  if (sniffed === "application/zip") return claimed.includes("openxmlformats");
  if (sniffed === "application/x-ole") return claimed === "application/msword" || claimed === "application/vnd.ms-excel";
  return claimed === sniffed;
}

function s3Config() {
  const { S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL, S3_REGION } = process.env;
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_PUBLIC_URL) return null;
  return { S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL, S3_REGION: S3_REGION || "auto" };
}

export function storageDriver(): "s3" | "local" {
  return s3Config() ? "s3" : "local";
}

export async function saveFile(buf: Buffer, mime: string): Promise<{ storage: "s3" | "local"; key: string; url: string }> {
  const ext = ALLOWED_TYPES[mime].ext;
  const d = new Date();
  const key = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(12).toString("hex")}.${ext}`;
  const cfg = s3Config();
  if (cfg) {
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      region: cfg.S3_REGION,
      endpoint: cfg.S3_ENDPOINT,
      credentials: { accessKeyId: cfg.S3_ACCESS_KEY_ID, secretAccessKey: cfg.S3_SECRET_ACCESS_KEY },
    });
    await client.send(new PutObjectCommand({ Bucket: cfg.S3_BUCKET, Key: key, Body: buf, ContentType: mime, CacheControl: "public, max-age=31536000, immutable" }));
    return { storage: "s3", key, url: `${cfg.S3_PUBLIC_URL.replace(/\/$/, "")}/${key}` };
  }
  const full = path.join(UPLOAD_DIR, key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, buf);
  return { storage: "local", key, url: `/api/files/${key}` };
}

export async function deleteFile(storage: string, key: string) {
  try {
    if (storage === "s3") {
      const cfg = s3Config();
      if (!cfg) return;
      const { S3Client, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      const client = new S3Client({
        region: cfg.S3_REGION,
        endpoint: cfg.S3_ENDPOINT,
        credentials: { accessKeyId: cfg.S3_ACCESS_KEY_ID, secretAccessKey: cfg.S3_SECRET_ACCESS_KEY },
      });
      await client.send(new DeleteObjectCommand({ Bucket: cfg.S3_BUCKET, Key: key }));
    } else {
      const full = path.join(UPLOAD_DIR, key);
      if (full.startsWith(UPLOAD_DIR)) await fs.unlink(full);
    }
  } catch (e) {
    console.error("deleteFile failed", e);
  }
}

export const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.entries(ALLOWED_TYPES).map(([m, v]) => [v.ext, m]),
);
