/**
 * Starts a local PostgreSQL server for development (no separate install needed).
 * Data is kept in ./data/db, so it survives restarts.
 *
 *   npm run db          # start Postgres on 127.0.0.1:5432 (database: app_db)
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";

const pg = new EmbeddedPostgres({
  databaseDir: "./data/db",
  user: "postgres",
  password: "postgres",
  port: 5432,
  persistent: true,
  // UTF-8 is required: the site content is Bangla / Arabic.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

const firstRun = !existsSync("./data/db/PG_VERSION");

if (firstRun) {
  console.log("Initialising database cluster in ./data/db ...");
  await pg.initialise();
}

await pg.start();

if (firstRun) {
  await pg.createDatabase("app_db");
  console.log("Created database app_db.");
}

console.log("Postgres ready: postgresql://postgres:postgres@127.0.0.1:5432/app_db");

async function shutdown() {
  try {
    await pg.stop();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
