import type { ReactNode } from "react";

export default function Header({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-6">
      <h1 className="text-base font-semibold text-[#111827]">{title}</h1>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}