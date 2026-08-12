"use client";

import type { CSSProperties } from "react";
import {
  Zap,
  Sparkles,
  Globe,
  GitBranch,
  ShieldCheck,
  Database,
  Bell,
  Clock,
  Shuffle,
  Flag,
} from "lucide-react";
import type { StepType, StepTypeMeta } from "@/lib/types";

export const STEP_TYPES = [
  {
    type: "trigger",
    label: "Trigger",
    description: "Start the workflow",
    color: "#6366F1",
  },
  {
    type: "llm_call",
    label: "LLM Call",
    description: "Call Groq LLM",
    color: "#8B5CF6",
  },
  {
    type: "http_request",
    label: "HTTP Request",
    description: "Call an external API",
    color: "#0EA5E9",
  },
  {
    type: "conditional_branch",
    label: "Conditional Branch",
    description: "Branch based on output",
    color: "#F59E0B",
  },
  {
    type: "approval_gate",
    label: "Approval Gate",
    description: "Pause for approval",
    color: "#EF4444",
  },
  {
    type: "db_write",
    label: "DB Write",
    description: "Write workflow data",
    color: "#10B981",
  },
  {
    type: "notify",
    label: "Notify",
    description: "Send notification",
    color: "#EC4899",
  },
  {
    type: "delay",
    label: "Delay",
    description: "Wait before continuing",
    color: "#64748B",
  },
  {
    type: "transform",
    label: "Transform",
    description: "Transform workflow data",
    color: "#14B8A6",
  },
  {
    type: "end",
    label: "End",
    description: "End workflow",
    color: "#374151",
  },
] as const;

const icons: Record<StepType, typeof Zap> = {
  trigger: Zap,
  llm_call: Sparkles,
  http_request: Globe,
  conditional_branch: GitBranch,
  approval_gate: ShieldCheck,
  db_write: Database,
  notify: Bell,
  delay: Clock,
  transform: Shuffle,
  end: Flag,
};

export function StepIcon({
  type,
  className,
  style,
}: {
  type: StepType;
  className?: string;
  style?: CSSProperties;
}) {
  const Icon = icons[type];
  return <Icon className={className} style={style} />;
}

export default function NodePalette({
  onAddNode,
}: {
  onAddNode: (type: StepType) => void;
}) {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-[#242832] bg-[#14161C]">
      <div className="px-4 py-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
          Node palette
        </h2>
        <p className="mt-1 text-xs text-[#4B5563]">Click to add to canvas</p>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {STEP_TYPES.map((meta) => (
          <button
            key={meta.type}
            onClick={() => onAddNode(meta.type)}
            className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left
              transition-colors hover:bg-[#1D2029] focus-visible:outline focus-visible:outline-2
              focus-visible:outline-[#0EA5A5]"
          >
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
              style={{ backgroundColor: `${meta.color}26` }}
            >
              <StepIcon type={meta.type} className="h-4 w-4" style={{ color: meta.color }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#E5E7EB]">{meta.label}</p>
              <p className="truncate font-mono text-[11px] text-[#6B7280]">{meta.description}</p>
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}