import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";

import { call, subscribe } from "@/renderer/lib/api.ts";

import {
  extensionsChanged,
  listExtensions,
  restartExtension,
  runCommand,
} from "./contract.ts";

const ROOT = "extensions";

export const extensionsQuery = queryOptions({
  queryKey: [ROOT, "list"],
  queryFn: () => call(listExtensions),
});

export function viewQuery(extension: string, command: string) {
  return queryOptions({
    queryKey: [ROOT, "view", extension, command],
    queryFn: () => call(runCommand, { extension, command }),
  });
}

type Target = { extension: string; command: string };

export function runExtensionCommand(target: Target): Promise<string> {
  return call(runCommand, target);
}

export function useRunCommand() {
  return useMutation({ mutationFn: runExtensionCommand });
}

export function useRestartExtension() {
  return useMutation({
    mutationFn: (id: string) => call(restartExtension, id),
  });
}

export function useExtensionUpdates(): void {
  const client = useQueryClient();

  useEffect(
    () =>
      subscribe(extensionsChanged, () => {
        void client.invalidateQueries({ queryKey: [ROOT] });
      }),
    [client],
  );
}
