import { createContext, useContext } from "react";

import type { Command } from "./commands.ts";
import type { Keymap } from "./keymap.ts";

type CommandCenter = {
  readonly commands: readonly Command[];
  readonly keymap: Keymap;
  execute: (command: Command) => void;
};

export const CommandContext = createContext<CommandCenter | undefined>(
  undefined,
);

export function useCommandCenter(): CommandCenter {
  const center = useContext(CommandContext);

  if (!center)
    throw new Error("useCommandCenter needs a CommandCenter above it");

  return center;
}

export function useShortcutLabel(id: string): string | undefined {
  return useCommandCenter().keymap.label(id);
}
