"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import WorkflowCard from "@/components/dashboard/WorkflowCard";
import EmptyWorkflows from "@/components/dashboard/EmptyWorkflows";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Organization, Workflow } from "@/lib/types";

const organizations: Organization[] = [
  {
    id: "13ff8dd9-eb53-4733-a490-6b7bab0e3a4e",
    name: "Organization A",
    quota_allowed: 100,
    quota_used: 0,
  },
];

export default function WorkflowsPage() {
  const [activeOrgId, setActiveOrgId] = useState(
    organizations[0].id
  );

  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWorkflows() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/workflows?orgId=${activeOrgId}`
        );

        const data = await response.json();

        console.log("WORKFLOWS API RESPONSE:", data);

        if (!response.ok) {
          throw new Error(
            data.error || "Failed to load workflows"
          );
        }

        // API returns { workflows: [...] }
        if (Array.isArray(data.workflows)) {
          setWorkflows(data.workflows);
        } else {
          console.error(
            "Expected workflows array but received:",
            data
          );

          setWorkflows([]);
        }
      } catch (err) {
        console.error("Load workflows error:", err);
        setWorkflows([]);
        setError("Failed to load workflows.");
      } finally {
        setLoading(false);
      }
    }

    loadWorkflows();
  }, [activeOrgId]);

  return (
    <div className="flex h-screen">
      <Sidebar
        organizations={organizations}
        activeOrgId={activeOrgId}
        onOrgChange={setActiveOrgId}
        userName="Madhura"
        userEmail="madhura@example.com"
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          title="Workflows"
          actions={
            <Link href="/workflows/new">
              <Button>
                <Plus className="h-4 w-4" />
                Create workflow
              </Button>
            </Link>
          }
        />

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-sm text-gray-500">
              Loading workflows...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          ) : workflows.length === 0 ? (
            <EmptyWorkflows />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {workflows.map((workflow) => (
                <WorkflowCard
                  key={workflow.id}
                  workflow={workflow}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}