"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-[#0EA5A5] text-white hover:bg-[#0C8E8E] focus-visible:outline-[#0EA5A5]",
  secondary:
    "bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] focus-visible:outline-[#0EA5A5]",
  ghost:
    "bg-transparent text-[#374151] hover:bg-[#F3F4F6] focus-visible:outline-[#0EA5A5]",
  danger:
    "bg-transparent text-[#EF4444] hover:bg-[#FEF2F2] focus-visible:outline-[#EF4444]",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`inline-flex items-center justify-center rounded-lg font-medium
          transition-colors duration-150 focus-visible:outline focus-visible:outline-2
          focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none
          ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export default Button;