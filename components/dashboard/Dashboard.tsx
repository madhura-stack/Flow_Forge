import EmptyWorkflows from "./EmptyWorkflows";
import WorkflowCard from "./WorkflowCard";
import type { Workflow } from "../../lib/types";

export default function Dashboard({ workflows }: { workflows: Workflow[] }) {
  return (
    <main className="flex-1 overflow-auto bg-[#F8FAFC] p-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#0F766E]">
                Dashboard
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-[#111827]">Workflows</h1>
            </div>
            <p className="text-sm text-[#6B7280]">
              {workflows.length} workflow{workflows.length === 1 ? "" : "s"} found
            </p>
          </div>
        </div>

        {workflows.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {workflows.map((workflow) => (
              <WorkflowCard key={workflow.id} workflow={workflow} />
            ))}
          </div>
        ) : (
          <EmptyWorkflows />
        )}
      </div>
    </main>
  );
}
