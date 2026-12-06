import type { Command } from "@/renderer/app/commands.ts";

import type { Theme } from "./contract.ts";
import { useSetTheme } from "./queries.ts";

const THEMES = [
  ["system", "Use system theme"],
  ["light", "Use light theme"],
  ["dark", "Use dark theme"],
] as const satisfies readonly (readonly [Theme, string])[];

export function useThemeCommands(): Command[] {
  const { mutate } = useSetTheme();

  const commands: Command[] = [];

  for (const [theme, title] of THEMES)
    commands.push({
      id: `appearance.${theme}`,
      title,
      group: "Appearance",
      kind: "action",
      run: () => mutate(theme),
    });

  return commands;
}
