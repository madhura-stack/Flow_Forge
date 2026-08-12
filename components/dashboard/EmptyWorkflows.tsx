import { Workflow } from "lucide-react";
import Button from "@/components/ui/Button";
import Link from "next/link";

export default function EmptyWorkflows() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] py-20 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0FDFA]">
        <Workflow className="h-5 w-5 text-[#0F766E]" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-[#111827]">No workflows yet</h3>
      <p className="mt-1 max-w-xs text-sm text-[#6B7280]">
        Build your first automation by connecting triggers, AI steps, and actions on a visual canvas.
      </p>
      <Link href="/workflows/new" className="mt-5">
        <Button>Create workflow</Button>
      </Link>
    </div>
  );
}