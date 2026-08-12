import type { HTMLAttributes } from "react";

export default function Card({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-xl border border-[#E5E7EB] bg-white ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}