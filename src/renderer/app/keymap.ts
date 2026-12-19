import { normalizeHotkey, type HotkeyChord } from "@tanstack/hotkeys";

import type { Binding } from "@/features/shortcuts/contract.ts";

import { formatChord } from "./chords.ts";
import type { Command } from "./commands.ts";

export type Keymap = {
  label(id: string): string | undefined;
  readonly byChord: ReadonlyMap<HotkeyChord, Command>;
  isCustom(id: string): boolean;
};

export function buildKeymap(
  commands: readonly Command[],
  overrides: readonly Binding[],
): Keymap {
  const custom = new Map(overrides.map(({ command, keys }) => [command, keys]));
  const byCommand = new Map<string, HotkeyChord>();
  const byChord = new Map<HotkeyChord, Command>();

  for (const command of commands) {
    const override = custom.get(command.id);
    const binding = override === undefined ? command.keys : override;

    if (!binding) continue;

    const keys = normalizeHotkey(binding);

    if (byChord.has(keys)) continue;

    byCommand.set(command.id, keys);
    byChord.set(keys, command);
  }

  return {
    byChord,
    isCustom: (id) => custom.has(id),
    label(id) {
      const keys = byCommand.get(id);

      return keys && formatChord(keys);
    },
  };
}
