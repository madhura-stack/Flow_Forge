"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Workflow, Settings, ChevronDown, Zap } from "lucide-react";
import UserMenu from "./UserMenu";
import type { Organization } from "@/lib/types";

type SidebarProps = {
  organizations: Organization[];
  activeOrgId: string;
  onOrgChange?: (orgId: string) => void;
  userName: string;
  userEmail: string;
};

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutGrid },
  { href: "/workflows", label: "Workflows", icon: Workflow },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({
  organizations,
  activeOrgId,
  onOrgChange,
  userName,
  userEmail,
}: SidebarProps) {
  const pathname = usePathname();
  const activeOrg = organizations.find((o) => o.id === activeOrgId) ?? organizations[0];

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-[#E5E7EB] bg-white">
      <div className="flex h-14 items-center gap-2 px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0EA5A5]">
          <Zap className="h-4 w-4 text-white" strokeWidth={2.5} />
        </div>
        <span className="text-sm font-semibold text-[#111827]">AI Workflow Builder</span>
      </div>

      <div className="px-3 pb-2">
        <button
          className="flex w-full items-center justify-between rounded-lg border border-[#E5E7EB]
            px-2.5 py-2 text-left hover:bg-[#F9FAFB] transition-colors"
          onClick={() => {
            if (activeOrg && organizations.length > 1) {
              const next =
                organizations[(organizations.indexOf(activeOrg) + 1) % organizations.length];
              onOrgChange?.(next.id);
            }
          }}
        >
          <span className="truncate text-sm font-medium text-[#111827]">
            {activeOrg?.name ?? "Select organization"}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
        </button>
        {activeOrg && (
          <p className="mt-1.5 px-1 text-xs text-[#9CA3AF]">
            {activeOrg.quota_used.toLocaleString()} / {activeOrg.quota_allowed.toLocaleString()} runs used
          </p>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors
                ${active ? "bg-[#F0FDFA] text-[#0F766E]" : "text-[#4B5563] hover:bg-[#F9FAFB]"}`}
            >
              <Icon className="h-4 w-4" strokeWidth={2} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#E5E7EB] p-3">
        <UserMenu userName={userName} userEmail={userEmail} />
      </div>
    </aside>
  );
}