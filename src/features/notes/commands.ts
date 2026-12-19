import { useRouter } from "@tanstack/react-router";

import type { Command } from "@/renderer/app/commands.ts";

export function useNoteCommands(): Command[] {
  const router = useRouter();

  return [
    {
      id: "notes.new",
      title: "New note",
      group: "Notes",
      keys: "Mod+[KeyN]",
      kind: "action",
      run: () => void router.navigate({ to: "/notes", search: { new: true } }),
    },
  ];
}
