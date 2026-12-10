/**
 * Manual seed:  npx tsx scripts/seed.ts
 * Idempotent — roles and settings are upserted; starter content is only inserted into an empty CMS.
 * (The same seed also runs automatically on the first request of a fresh database.)
 */
import "dotenv/config";

async function main() {
  const { seedDatabase } = await import("../src/server/seed");
  await seedDatabase();
  console.log("Seed complete.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
