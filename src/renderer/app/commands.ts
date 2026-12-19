import type { Shortcut } from "./chords.ts";
type CommandBase = {
  readonly id: string;
  readonly title: string;
  readonly group: string;
  readonly keys?: Shortcut;
  readonly hidden?: boolean;
};

export type Command = CommandBase &
  (
    | { readonly kind: "action"; run(): void }
    | { readonly kind: "result"; run(): Promise<string> }
  );

type Group = { readonly heading: string; readonly commands: Command[] };

export function groupCommands(commands: readonly Command[]): Group[] {
  const groups = new Map<string, Command[]>();

  for (const command of commands) {
    const group = groups.get(command.group) ?? [];

    group.push(command);
    groups.set(command.group, group);
  }

  const list: Group[] = [];

  for (const [heading, members] of groups)
    list.push({ heading, commands: members });

  return list;
}
