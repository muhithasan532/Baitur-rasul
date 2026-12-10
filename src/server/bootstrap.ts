import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { roles, siteSettings } from "@/db/schema";

/**
 * Idempotent first-run bootstrap: creates roles and (once) the starter content.
 * Runs lazily on first request so a fresh database is usable without manual steps.
 * The same logic is available as `npm run seed` (scripts/seed.ts).
 */
let promise: Promise<void> | null = null;

export function ensureBootstrap(): Promise<void> {
  if (!promise) {
    promise = (async () => {
      const [{ n }] = await db.select({ n: count() }).from(roles);
      const seeded = await db.select().from(siteSettings).where(eq(siteSettings.key, "seed_version")).limit(1);
      if (n === 0 || seeded.length === 0) {
        const { seedDatabase } = await import("./seed");
        await seedDatabase();
      }
    })().catch((e) => {
      promise = null;
      throw e;
    });
  }
  return promise;
}
