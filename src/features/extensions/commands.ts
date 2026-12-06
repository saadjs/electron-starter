import { useQuery } from "@tanstack/react-query";

import type { Command } from "@/renderer/app/commands.ts";

import { extensionsQuery, runExtensionCommand } from "./queries.ts";

export function useExtensionCommands(): Command[] {
  const { data: extensions } = useQuery(extensionsQuery);

  const commands: Command[] = [];

  for (const extension of extensions ?? []) {
    if (extension.state !== "running") continue;

    for (const command of extension.commands)
      commands.push({
        id: command.id,
        title: command.title,
        group: extension.name,
        kind: "result",
        run: () =>
          runExtensionCommand({
            extension: extension.id,
            command: command.id,
          }),
      });
  }

  return commands;
}
