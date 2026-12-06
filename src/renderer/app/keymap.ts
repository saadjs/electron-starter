import type { Command } from "./commands.ts";

export type Override = {
  readonly command: string;
  readonly keys: string | null;
};

export type Keymap = {
  readonly byCommand: ReadonlyMap<string, string>;
  readonly byChord: ReadonlyMap<string, Command>;
  readonly custom: ReadonlySet<string>;
};

export function buildKeymap(
  commands: readonly Command[],
  overrides: readonly Override[],
): Keymap {
  const chosen = new Map<string, string | null>();

  for (const override of overrides) chosen.set(override.command, override.keys);

  const byCommand = new Map<string, string>();
  const byChord = new Map<string, Command>();
  const custom = new Set<string>();

  for (const command of commands) {
    const keys = chosen.has(command.id) ? chosen.get(command.id) : command.keys;

    if (chosen.has(command.id)) custom.add(command.id);

    if (!keys || byChord.has(keys)) continue;

    byCommand.set(command.id, keys);
    byChord.set(keys, command);
  }

  return { byCommand, byChord, custom };
}
