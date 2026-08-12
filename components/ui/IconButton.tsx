"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  "aria-label": string;
};

const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className = "", children, ...props }, ref) => (
    <button
      ref={ref}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md
        text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
        focus-visible:outline-[#0EA5A5] transition-colors ${className}`}
      {...props}
    >
      {children}
    </button>
  )
);

IconButton.displayName = "IconButton";
export default IconButton;