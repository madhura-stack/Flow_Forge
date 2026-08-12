import Link from "next/link";
import { MoreHorizontal, Workflow as WorkflowIcon } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import type { Workflow } from "@/lib/types";

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function WorkflowCard({ workflow }: { workflow: Workflow }) {
  return (
    <Link href={`/workflows/${workflow.id}`}>
      <Card className="group p-4 transition-shadow hover:shadow-md">
        <div className="flex items-start justify-between">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0FDFA]">
            <WorkflowIcon className="h-4.5 w-4.5 text-[#0F766E]" />
          </div>
          <button
            className="rounded-md p-1 text-[#9CA3AF] opacity-0 hover:bg-[#F3F4F6] group-hover:opacity-100"
            aria-label="Workflow options"
            onClick={(e) => e.preventDefault()}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
        <h3 className="mt-3 truncate text-sm font-semibold text-[#111827]">{workflow.name}</h3>
        <div className="mt-2 flex items-center justify-between">
          <Badge status={workflow.status} />
          <span className="text-xs text-[#9CA3AF]">Updated {timeAgo(workflow.updated_at)}</span>
        </div>
      </Card>
    </Link>
  );
}