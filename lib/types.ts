// Types mirror the workflow system schema and API contracts.

export type Organization = {
  id: string;
  name: string;
  quota_allowed: number;
  quota_used: number;
};

export type OrgMember = {
  id: string;
  org_id: string;
  user_id: string;
  role: "owner" | "editor" | "viewer";
};

export type WorkflowStatus =
  | "draft"
  | "published"
  | "paused";

export type Workflow = {
  id: string;
  org_id: string;
  name: string;
  updated_at: string;
  created_at: string;
};

export type StepType =
  | "trigger"
  | "llm_call"
  | "http_request"
  | "db_write"
  | "notify"
  | "conditional_branch"
  | "approval_gate"
  | "delay"
  | "transform"
  | "end";

export type WorkflowStep = {
  id: string;
  workflow_id: string;
  position: number;
  type: StepType;
  config: Record<string, unknown>;
  created_at: string;
};

export type TriggerType =
  | "manual"
  | "webhook"
  | "schedule"
  | "database_event";

export type WorkflowTrigger = {
  id: string;
  workflow_id: string;
  trigger_type: TriggerType;
  config: Record<string, unknown>;
};

export type RunStatus =
  | "queued"
  | "running"
  | "paused"
  | "success"
  | "failed";

export type WorkflowRun = {
  id: string;
  workflow_id: string;
  status: RunStatus;
  started_at: string;
  finished_at?: string;
};

export type StepRun = {
  id: string;
  workflow_run_id: string;
  workflow_step_id: string;
  status: RunStatus;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
  attempt_count?: number;
  approved_by?: string;
  approved_at?: string;
  started_at?: string;
  completed_at?: string;
};

// UI-only metadata for the node palette / rendering.
export type StepTypeMeta = {
  type: StepType;
  label: string;
  description: string;
  color: string;
};