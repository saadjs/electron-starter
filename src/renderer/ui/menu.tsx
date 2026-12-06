import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ReactNode } from "react";

import { cn } from "@/renderer/lib/cn.ts";

export const Menu = BaseMenu.Root;
export const MenuTrigger = BaseMenu.Trigger;

export function MenuContent({
  children,
  align = "end",
}: {
  children: ReactNode;
  align?: "start" | "center" | "end";
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner sideOffset={6} align={align} className="z-50">
        <BaseMenu.Popup className="min-w-44 origin-[var(--transform-origin)] rounded-lg border border-line bg-bg p-1 shadow-lg transition duration-100 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export function MenuItem({
  className,
  danger,
  ...props
}: Omit<BaseMenu.Item.Props, "className"> & {
  className?: string;
  danger?: boolean;
}) {
  return (
    <BaseMenu.Item
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1.5 outline-none select-none data-[highlighted]:bg-hover",
        danger && "text-danger",
        className,
      )}
      {...props}
    />
  );
}

export function MenuSeparator() {
  return <BaseMenu.Separator className="my-1 h-px bg-line" />;
}
