import { useThemeCommands } from "@/features/appearance/commands.ts";
import { useExtensionCommands } from "@/features/extensions/commands.ts";
import { useExtensionNav } from "@/features/extensions/nav.ts";
import { useNoteCommands } from "@/features/notes/commands.ts";

import type { Command } from "./commands.ts";
import type { NavItem } from "./nav.ts";

export function useContributedNav(): NavItem[] {
  return useExtensionNav();
}

export function useContributedCommands(): Command[] {
  return [
    ...useNoteCommands(),
    ...useThemeCommands(),
    ...useExtensionCommands(),
  ];
}
