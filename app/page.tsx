"use client";

import { useState } from "react";
import Sidebar from "../components/layout/Sidebar";
import Dashboard from "../components/dashboard/Dashboard";
import type { Organization, Workflow } from "../lib/types";

// Placeholder data — replace with a Hasura query (e.g. useQuery(GET_ORGS),
// useQuery(GET_WORKFLOWS, { variables: { org_id } })) once the GraphQL
// client is wired in. Component props/shapes below won't need to change.
const organizations: Organization[] = [
  { id: "org-1", name: "Acme Inc.", quota_allowed: 5000, quota_used: 1240 },
];

const workflows: Workflow[] = [];

export default function DashboardPage() {
  const [activeOrgId, setActiveOrgId] = useState(organizations[0]?.id ?? "");

  return (
    <div className="flex h-screen">
      <Sidebar
        organizations={organizations}
        activeOrgId={activeOrgId}
        onOrgChange={setActiveOrgId}
        userName="Madhura"
        userEmail="madhura@example.com"
      />
      <Dashboard workflows={workflows.filter((w) => w.org_id === activeOrgId)} />
    </div>
  );
}