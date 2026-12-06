import { Field as BaseField } from "@base-ui/react/field";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/renderer/lib/cn.ts";

const CONTROL =
  "w-full rounded-md border border-line bg-bg px-2.5 py-1.5 outline-none select-text placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/25";

export function Field({
  label,
  description,
  error,
  children,
}: {
  label: string;
  description?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <BaseField.Root
      invalid={error !== undefined}
      className="flex flex-col gap-1.5"
    >
      <BaseField.Label className="font-medium">{label}</BaseField.Label>
      {children}
      {description && (
        <BaseField.Description className="text-xs text-muted">
          {description}
        </BaseField.Description>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </BaseField.Root>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <BaseField.Control
      render={<input className={cn(CONTROL, "h-8", className)} {...props} />}
    />
  );
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <BaseField.Control
      render={
        <textarea
          className={cn(
            CONTROL,
            "min-h-32 resize-y font-mono text-[13px]",
            className,
          )}
          {...props}
        />
      }
    />
  );
}
