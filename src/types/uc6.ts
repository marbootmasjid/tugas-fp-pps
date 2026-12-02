export type UserRole = "ADMIN" | "MANAGER" | "CREATOR";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface MasterLabelItem {
  id: string;
  name: string;
  colorHex: string;
  description: string | null;
  activeTaskCount: number;
  createdAt: string;
}

export interface MasterLabelDetail {
  id: string;
  name: string;
  colorHex: string;
  description: string | null;
  createdAt: string;
}

export interface BlockingTask {
  id: string;
  title: string;
  status: string;
  assigneeName: string;
}

export interface TaskReferenceSummary {
  labelId: string;
  referencedCount: number;
  tasks: BlockingTask[];
}

export interface VerifyDeletionResult {
  canDelete: boolean;
  label: MasterLabelDetail;
  referencedCount: number;
  blockingTasks: BlockingTask[];
}

export interface AuthVerifyResult {
  isValid: boolean;
  actorId: string;
  actorName: string;
  role: UserRole;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  module: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface DeleteMasterLabelResult {
  deletedLabelId: string;
  deletedLabelName: string;
  deletedAt: string;
  auditLogId: string;
}
