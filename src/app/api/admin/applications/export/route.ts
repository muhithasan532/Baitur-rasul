import { getCurrentUser, can } from "@/server/auth";
import { listAllApplications } from "@/server/applications";
import { getSettings } from "@/server/settings";
import { formatGregorian } from "@/lib/datetime";
import { logAudit } from "@/server/audit";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  // neutralise spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user, "applications.view")) return new Response("Forbidden", { status: 403 });
  const sp = new URL(req.url).searchParams;
  const rows = await listAllApplications({
    q: sp.get("q") || undefined,
    status: sp.get("status") || undefined,
    from: sp.get("from") ? new Date(`${sp.get("from")}T00:00:00Z`) : undefined,
    to: sp.get("to") ? new Date(`${sp.get("to")}T23:59:59Z`) : undefined,
    includeArchived: sp.get("status") === "archived",
  });
  const settings = await getSettings();
  const keys = ["houseNo", "roadArea", "postOffice", "thana", "district", "division", "occupation", "workAddress", "phoneB", "age", "dob", "maktabInstitution", "maktabYear", "maktabAddress", "hifzStatus", "hifzInstitution", "hifzYear", "hifzAddress", "paraAmount", "partialYear", "lastInstitution", "lastInstitutionAddress", "otherEducation", "otherEducationYear", "nesabIdea", "signature"];
  const head = ["reference", "status", "submitted_utc", "submitted_local", "language", "guardian_name", "student_name", "phone", ...keys];
  const lines = [head.map(esc).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.reference,
        r.status,
        r.createdAt.toISOString(),
        formatGregorian(r.createdAt, "en", { ...settings.datetime, numerals: "latin" }, { time: true, style: "medium" }),
        r.locale,
        r.guardianName,
        r.studentName,
        r.phone,
        ...keys.map((k) => r.data[k] ?? ""),
      ]
        .map(esc)
        .join(","),
    );
  }
  await logAudit("application.export_csv", "application", undefined, { count: rows.length }, user);
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="applications-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
