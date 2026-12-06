import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Command } from "cmdk";
import type { ReactNode } from "react";

export function CommandDialog({
  label,
  open,
  onOpenChange,
  children,
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 bg-black/30 transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <BaseDialog.Popup className="fixed top-[15vh] left-1/2 flex max-h-[60vh] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-line bg-bg shadow-2xl transition duration-150 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          <BaseDialog.Title className="sr-only">{label}</BaseDialog.Title>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export function CommandMenu({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Command label={label} className="flex min-h-0 flex-col" loop>
      {children}
    </Command>
  );
}

export function CommandInput({ placeholder }: { placeholder: string }) {
  return (
    <Command.Input
      autoFocus
      placeholder={placeholder}
      className="h-12 shrink-0 border-b border-line bg-transparent px-4 outline-none placeholder:text-muted"
    />
  );
}

export function CommandList({ children }: { children: ReactNode }) {
  return (
    <Command.List className="min-h-0 overflow-auto p-2">
      <Command.Empty className="px-2 py-6 text-center text-muted">
        No matching commands.
      </Command.Empty>
      {children}
    </Command.List>
  );
}

export function CommandGroup({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <Command.Group
      heading={heading}
      className="mb-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted"
    >
      {children}
    </Command.Group>
  );
}

export function CommandItem({
  value,
  keywords,
  shortcut,
  onSelect,
  children,
}: {
  value: string;
  keywords: string[];
  shortcut: string | undefined;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <Command.Item
      value={value}
      keywords={keywords}
      onSelect={onSelect}
      className="flex h-9 cursor-default items-center justify-between gap-4 rounded-md px-2 data-[selected=true]:bg-hover"
    >
      <span className="truncate">{children}</span>
      {shortcut && (
        <kbd className="shrink-0 font-sans text-xs text-muted">{shortcut}</kbd>
      )}
    </Command.Item>
  );
}
