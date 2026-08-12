import type { WorkflowStatus, RunStatus } from "@/lib/types";

const statusStyles: Record<string, string> = {
  draft: "bg-[#F3F4F6] text-[#4B5563]",
  published: "bg-[#CCFBF1] text-[#0F766E]",
  paused: "bg-[#FEF3C7] text-[#92400E]",
  queued: "bg-[#F3F4F6] text-[#4B5563]",
  running: "bg-[#DBEAFE] text-[#1D4ED8]",
  success: "bg-[#D1FAE5] text-[#047857]",
  failed: "bg-[#FEE2E2] text-[#B91C1C]",
};

export default function Badge({ status }: { status: WorkflowStatus | RunStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusStyles[status] ?? "bg-[#F3F4F6] text-[#4B5563]"}`}
    >
      {status}
    </span>
  );
}