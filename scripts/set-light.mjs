import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db" });
const { rows } = await pool.query("select key, value from site_settings where key = 'theme'");
for (const row of rows) {
  const next = { ...row.value, defaultMode: "light" };
  await pool.query("update site_settings set value = $1::jsonb where key = 'theme'", [JSON.stringify(next)]);
  console.log("theme.defaultMode =", next.defaultMode);
}
await pool.end();
