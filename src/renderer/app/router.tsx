import type { Icon } from "@phosphor-icons/react";
import { createHashHistory, createRouter } from "@tanstack/react-router";

import { extensionRoute } from "@/features/extensions/route.tsx";
import { homeRoute } from "@/features/home/route.tsx";
import { longListRoute } from "@/features/long-list/route.tsx";
import { notesRoutes } from "@/features/notes/route.tsx";
import { primesRoute } from "@/features/primes/route.tsx";
import { settingsRoute } from "@/features/settings/route.tsx";

import type { Shortcut } from "./chords.ts";
import { queryClient } from "./query-client.ts";
import { rootRoute } from "./root-route.tsx";

const routeTree = rootRoute.addChildren([
  homeRoute,
  notesRoutes,
  longListRoute,
  primesRoute,
  settingsRoute,
  extensionRoute,
]);

export const router = createRouter({
  routeTree,
  history: createHashHistory(),
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }

  interface StaticDataRouteOption {
    title?: string;
    nav?: { icon: Icon; placement?: "bottom"; keys?: Shortcut };
  }
}
