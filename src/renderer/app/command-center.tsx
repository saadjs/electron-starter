import { useQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { bindingsQuery } from "@/features/shortcuts/queries.ts";
import { ShortcutsDialog } from "@/features/shortcuts/shortcuts-dialog.tsx";
import { errorMessage } from "@/renderer/lib/api.ts";

import { chordFromEvent } from "./chords.ts";
import { CommandContext, MAC } from "./command-context.ts";
import { CommandPalette } from "./command-palette.tsx";
import type { Command } from "./commands.ts";
import { useContributedCommands } from "./contributions.ts";
import { buildKeymap } from "./keymap.ts";
import type { NavItem } from "./nav.ts";
import { usePalette } from "./palette-store.ts";
import { useUi } from "./ui-store.ts";

function useAppCommands(nav: readonly NavItem[]): Command[] {
  const router = useRouter();
  const toggleSidebar = useUi((state) => state.toggleSidebar);
  const togglePalette = usePalette((state) => state.toggle);
  const setShortcutsOpen = usePalette((state) => state.setShortcutsOpen);

  const commands: Command[] = [
    {
      id: "palette.toggle",
      title: "Show command palette",
      group: "General",
      keys: "Mod+K",
      hidden: true,
      kind: "action",
      run: togglePalette,
    },
    {
      id: "shortcuts.show",
      title: "Keyboard shortcuts",
      group: "General",
      keys: "Mod+/",
      kind: "action",
      run: () => setShortcutsOpen(true),
    },
  ];

  for (const item of nav)
    commands.push({
      id: `go.${item.key}`,
      title: `Go to ${item.title}`,
      group: "Navigation",
      keys: item.keys,
      kind: "action",
      run: () => void router.navigate(item.link),
    });

  commands.push(
    {
      id: "window.sidebar",
      title: "Toggle sidebar",
      group: "Window",
      keys: "Mod+\\",
      kind: "action",
      run: toggleSidebar,
    },
    {
      id: "window.back",
      title: "Go back",
      group: "Window",
      keys: "Mod+[",
      kind: "action",
      run: () => router.history.back(),
    },
    {
      id: "window.forward",
      title: "Go forward",
      group: "Window",
      keys: "Mod+]",
      kind: "action",
      run: () => router.history.forward(),
    },
  );

  return commands;
}

function execute(command: Command): void {
  if (command.kind === "action") {
    command.run();

    return;
  }

  const { show } = usePalette.getState();
  const running = { state: "running", title: command.title } as const;
  const stillShowing = () => usePalette.getState().output === running;

  show(running);

  command.run().then(
    (markdown) => {
      if (stillShowing())
        show({ state: "done", title: command.title, markdown });
    },
    (cause: unknown) => {
      if (stillShowing())
        show({
          state: "failed",
          title: command.title,
          error: errorMessage(cause),
        });
    },
  );
}

export function CommandCenter({
  nav,
  children,
}: {
  nav: readonly NavItem[];
  children: ReactNode;
}) {
  const commands = [...useAppCommands(nav), ...useContributedCommands()];
  const { data: overrides = [] } = useQuery(bindingsQuery);
  const keymap = buildKeymap(commands, overrides);

  const center = { commands, keymap, execute };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return;

      const chord = chordFromEvent(event, MAC);
      const command = chord && keymap.byChord.get(chord);

      if (!command) return;

      event.preventDefault();

      if (!event.repeat) execute(command);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keymap]);

  return (
    <CommandContext value={center}>
      {children}
      <CommandPalette />
      <ShortcutsDialog />
    </CommandContext>
  );
}
