import { createContext, useContext } from "react";

import { platform } from "@/renderer/lib/api.ts";

import { formatChord } from "./chords.ts";
import type { Command } from "./commands.ts";
import type { Keymap } from "./keymap.ts";

export const MAC = platform === "darwin";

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
  const keys = useCommandCenter().keymap.byCommand.get(id);

  return keys && formatChord(keys, MAC);
}
