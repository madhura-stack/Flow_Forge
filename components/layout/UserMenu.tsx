"use client";

import { useState, useRef, useEffect } from "react";
import { LogOut, Settings, ChevronsUpDown } from "lucide-react";

export default function UserMenu({ userName, userEmail }: { userName: string; userEmail: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initials = userName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[#F9FAFB] transition-colors"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111827] text-xs font-semibold text-white">
          {initials}
        </div>
        <div className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm font-medium text-[#111827]">{userName}</p>
          <p className="truncate text-xs text-[#9CA3AF]">{userEmail}</p>
        </div>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-full rounded-lg border border-[#E5E7EB] bg-white p-1 shadow-lg">
          <a
            href="/settings"
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-[#374151] hover:bg-[#F9FAFB]"
          >
            <Settings className="h-4 w-4" /> Settings
          </a>
          <button className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-[#EF4444] hover:bg-[#FEF2F2]">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}