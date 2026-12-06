import { useQuery } from "@tanstack/react-query";

import { errorMessage } from "@/renderer/lib/api.ts";
import { Button } from "@/renderer/ui/button.tsx";

import { extensionsQuery, useRestartExtension } from "./queries.ts";

export function ExtensionList() {
  const { data: extensions = [] } = useQuery(extensionsQuery);
  const restart = useRestartExtension();

  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="font-medium">Extensions</h2>
      {extensions.length === 0 && (
        <p className="text-muted">No extensions installed.</p>
      )}
      {extensions.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
          {extensions.map((extension) => (
            <li
              key={extension.id}
              className="flex items-center justify-between gap-4 px-3 py-2"
              data-testid={`extension-${extension.id}`}
            >
              <div className="min-w-0">
                <p>
                  {extension.name}{" "}
                  <span className="text-xs text-muted">
                    {extension.version}
                  </span>
                </p>
                <p className="truncate text-xs text-muted">
                  {extension.state}
                  {extension.error && `: ${extension.error}`}
                </p>
              </div>
              {extension.version && (
                <Button
                  size="sm"
                  disabled={extension.state === "starting" || restart.isPending}
                  onClick={() => restart.mutate(extension.id)}
                >
                  Restart
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {restart.isError && (
        <p className="text-xs text-danger">{errorMessage(restart.error)}</p>
      )}
    </section>
  );
}
