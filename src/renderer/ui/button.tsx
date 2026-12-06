import type { ComponentProps } from "react";

import { cn } from "@/renderer/lib/cn.ts";

const VARIANTS = {
  primary: "bg-accent text-accent-fg hover:opacity-90",
  secondary: "border border-line bg-bg hover:bg-hover",
  ghost: "hover:bg-hover",
  danger: "bg-danger text-white hover:opacity-90",
};

const SIZES = {
  md: "h-8 px-3",
  sm: "h-7 px-2 text-xs",
  icon: "size-8",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
