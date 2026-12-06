import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link } from "@tanstack/react-router";

import { errorMessage } from "@/renderer/lib/api.ts";

import { Shell } from "./shell.tsx";

export const rootRoute = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  component: Shell,
  notFoundComponent: () => (
    <div className="p-8 text-muted">
      Nothing here.{" "}
      <Link to="/" className="text-accent underline">
        Go home
      </Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-8 text-danger">{errorMessage(error)}</div>
  ),
});
