import { useQuery } from "@tanstack/react-query";
import { createRoute } from "@tanstack/react-router";

import { rootRoute } from "@/renderer/app/root-route.tsx";
import { errorMessage } from "@/renderer/lib/api.ts";
import { Button } from "@/renderer/ui/button.tsx";
import { MarkdownView } from "@/renderer/ui/markdown/markdown.tsx";

import type { Extension } from "./contract.ts";
import { extensionsQuery, useRunCommand, viewQuery } from "./queries.ts";

export const extensionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/extensions/$extensionId/$viewId",
  loader: ({ context }) => context.queryClient.ensureQueryData(extensionsQuery),
  component: ExtensionPage,
});

function ExtensionPage() {
  const { extensionId, viewId } = extensionRoute.useParams();
  const { data: extensions = [] } = useQuery(extensionsQuery);
  const extension = extensions.find((entry) => entry.id === extensionId);
  const view = extension?.views.find((entry) => entry.id === viewId);

  if (!extension || !view)
    return (
      <div className="p-8 text-muted">This extension view doesn't exist.</div>
    );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-8">
      <View extension={extension} command={view.command} />
      <Commands extension={extension} />
    </div>
  );
}

function View({
  extension,
  command,
}: {
  extension: Extension;
  command: string;
}) {
  const view = useQuery({
    ...viewQuery(extension.id, command),
    enabled: extension.state === "running",
  });

  if (extension.state !== "running")
    return (
      <p className="text-muted" data-testid="extension-status">
        {extension.name} is {extension.state}
        {extension.error && `: ${extension.error}`}
      </p>
    );

  if (view.isError)
    return <p className="text-danger">{errorMessage(view.error)}</p>;

  return <MarkdownView>{view.data ?? ""}</MarkdownView>;
}

function Commands({ extension }: { extension: Extension }) {
  const run = useRunCommand();

  if (extension.commands.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 border-t border-line pt-6">
      <div className="flex flex-wrap gap-2">
        {extension.commands.map((command) => (
          <Button
            key={command.id}
            disabled={extension.state !== "running" || run.isPending}
            onClick={() =>
              run.mutate({ extension: extension.id, command: command.id })
            }
          >
            {command.title}
          </Button>
        ))}
      </div>
      <div data-testid="command-result">
        {run.isSuccess && <MarkdownView>{run.data}</MarkdownView>}
        {run.isError && (
          <p className="text-danger">{errorMessage(run.error)}</p>
        )}
      </div>
    </section>
  );
}
