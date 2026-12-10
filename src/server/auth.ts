import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from "crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { roles, sessions, users } from "@/db/schema";
import type { Permission } from "./permissions";
import { ensureBootstrap } from "./bootstrap";

const SESSION_COOKIE = "br_session";
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;

const scrypt = (pw: string, salt: Buffer, len: number) =>
  new Promise<Buffer>((res, rej) => scryptCb(pw, salt, len, (e, k) => (e ? rej(e) : res(k as Buffer))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, saltHex, keyHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  const key = await scrypt(password, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(keyHex, "hex");
  return key.length === expected.length && timingSafeEqual(key, expected);
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export type CurrentUser = {
  id: number;
  email: string;
  name: string;
  roleKey: string;
  roleName: string;
  permissions: string[];
};

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const h = await headers();
  await db.insert(sessions).values({
    id: sha(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent")?.slice(0, 250) ?? null,
  });
  const secure = (h.get("x-forwarded-proto") ?? "http") === "https";
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha(token)));
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await ensureBootstrap();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      roleKey: roles.key,
      roleName: roles.name,
      permissions: roles.permissions,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .innerJoin(roles, eq(roles.id, users.roleId))
    .where(and(eq(sessions.id, sha(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true)))
    .limit(1);
  return rows[0] ?? null;
});

export function can(user: CurrentUser | null, p: Permission) {
  return !!user && user.permissions.includes(p);
}

/** For server components: redirect to login when unauthenticated, to /admin when unauthorised. */
export async function requireUser(permission?: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (permission && !can(user, permission)) redirect("/admin?denied=1");
  return user;
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function assertPermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  if (!can(user, permission)) throw new Error("Forbidden");
  return user;
}

export async function hasAnyUser(): Promise<boolean> {
  await ensureBootstrap();
  const r = await db.select({ id: users.id }).from(users).limit(1);
  return r.length > 0;
}
