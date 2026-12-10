export const PERMISSIONS = [
  "content.manage", // news, notices, events, programs, gallery, documents
  "pages.manage", // page builder
  "navigation.manage",
  "media.manage",
  "applications.view",
  "applications.manage",
  "settings.manage",
  "users.manage",
  "audit.view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_DEFS: { key: string; name: string; description: string; permissions: Permission[] }[] = [
  {
    key: "super_admin",
    name: "Super Admin",
    description: "Full access including user management.",
    permissions: [...PERMISSIONS],
  },
  {
    key: "administrator",
    name: "Administrator",
    description: "Manages content, applications and settings (cannot manage users).",
    permissions: PERMISSIONS.filter((p) => p !== "users.manage"),
  },
  {
    key: "editor",
    name: "Editor",
    description: "Creates and edits website content and media.",
    permissions: ["content.manage", "pages.manage", "media.manage", "navigation.manage"],
  },
  {
    key: "admission_manager",
    name: "Admission Manager",
    description: "Reviews and manages admission applications.",
    permissions: ["applications.view", "applications.manage"],
  },
];

export const APPLICATION_STATUSES = [
  "new",
  "under_review",
  "interview_scheduled",
  "approved",
  "rejected",
  "archived",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
