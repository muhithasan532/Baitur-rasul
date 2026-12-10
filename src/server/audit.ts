import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { getCurrentUser, type CurrentUser } from "./auth";
import { getClientIp } from "./security";

export async function logAudit(
  action: string,
  entity?: string,
  entityId?: string | number,
  meta: Record<string, unknown> = {},
  userOverride?: Pick<CurrentUser, "id" | "email"> | null,
) {
  try {
    const user = userOverride ?? (await getCurrentUser());
    await db.insert(auditLogs).values({
      userId: user?.id ?? null,
      userEmail: user?.email ?? null,
      action,
      entity: entity ?? null,
      entityId: entityId !== undefined ? String(entityId) : null,
      meta,
      ip: await getClientIp(),
    });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
