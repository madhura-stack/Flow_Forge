"use client";

import {
  Bot,
  CirclePlay,
  Globe,
  GitBranch,
  Clock,
  Wand2,
  Database,
  Bell,
  ShieldCheck,
  CircleStop,
} from "lucide-react";

import type { WorkflowStep, StepType } from "@/lib/types";

type WorkflowNodeProps = {
  step: WorkflowStep;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
};

type NodeInfo = {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
};

const nodeInfo: Record<StepType, NodeInfo> = {
  trigger: {
    label: "Trigger",
    description: "Starts the workflow",
    icon: CirclePlay,
  },

  llm_call: {
    label: "AI / LLM",
    description: "Call an LLM with a prompt",
    icon: Bot,
  },

  http_request: {
    label: "HTTP Request",
    description: "Call an external API",
    icon: Globe,
  },

  db_write: {
    label: "Database Write",
    description: "Save data to the database",
    icon: Database,
  },

  notify: {
    label: "Notify",
    description: "Send a notification",
    icon: Bell,
  },

  conditional_branch: {
    label: "Condition",
    description: "Branch based on previous output",
    icon: GitBranch,
  },

  approval_gate: {
    label: "Approval Gate",
    description: "Pause until approved",
    icon: ShieldCheck,
  },

  delay: {
    label: "Delay",
    description: "Wait before continuing",
    icon: Clock,
  },

  transform: {
    label: "Transform",
    description: "Reshape workflow data",
    icon: Wand2,
  },

  end: {
    label: "End",
    description: "Ends the workflow",
    icon: CircleStop,
  },
};

export default function WorkflowNode({
  step,
  selected,
  onSelect,
  onDelete,
}: WorkflowNodeProps) {
  const info = nodeInfo[step.type];

  if (!info) {
    return (
      <div
        className={`w-56 rounded-xl border bg-[#14161C] p-4 shadow-lg ${
          selected
            ? "border-blue-500 ring-2 ring-blue-500/20"
            : "border-[#2A2E38]"
        }`}
      >
        <div className="text-sm font-semibold text-red-400">
          Unknown node type
        </div>

        <div className="mt-1 text-xs text-[#6B7280]">
          {step.type}
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          className="mt-3 w-full rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
        >
          Delete
        </button>
      </div>
    );
  }

  const Icon = info.icon;

  return (
    <div
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      className={`w-56 rounded-xl border bg-[#14161C] p-4 shadow-lg transition ${
        selected
          ? "border-blue-500 ring-2 ring-blue-500/20"
          : "border-[#2A2E38] hover:border-[#3A3F4C]"
      }`}
    >
      {/* Node information */}
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1A1D26]">
          <Icon className="h-5 w-5 text-[#9CA3AF]" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-[#E5E7EB]">
            {info.label}
          </h3>

          <p className="mt-1 text-xs text-[#6B7280]">
            {info.description}
          </p>
        </div>
      </div>

      {/* Step type */}
      <div className="mt-3">
        <span className="rounded-md bg-[#1A1D26] px-2 py-1 font-mono text-[10px] text-[#6B7280]">
          {step.type}
        </span>
      </div>

      {/* Position */}
      <div className="mt-3 text-[10px] text-[#4B5563]">
        Position {step.position}
      </div>

      {/* Approval indicator */}
      {step.type === "approval_gate" && (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-yellow-500/20 bg-yellow-500/10 px-2.5 py-2">
          <ShieldCheck className="h-3.5 w-3.5 text-yellow-400" />

          <span className="text-[10px] text-yellow-300">
            Requires approval
          </span>
        </div>
      )}

      {/* Delete button */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onDelete();
        }}
        className="mt-3 w-full rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
      >
        Delete
      </button>
    </div>
  );
}