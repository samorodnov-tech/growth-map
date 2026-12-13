export const auditStatuses = ["issue", "review", "pass"] as const;
export type AuditStatus = (typeof auditStatuses)[number];
export type AuditCheck =
  | "title"
  | "description"
  | "canonical"
  | "robots"
  | "heading"
  | "images"
  | "language";

export type AuditFinding = {
  check: AuditCheck;
  status: AuditStatus;
  reason:
    | "ok"
    | "missing"
    | "multiple"
    | "blocked"
    | "relative"
    | "invalid"
    | "none";
  evidence?: string[];
  count?: number;
};
