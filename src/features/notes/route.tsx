import { NotePencil } from "@phosphor-icons/react";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { z } from "zod";

import { rootRoute } from "@/renderer/app/root-route.tsx";

import { notesQuery } from "./queries.ts";

const pages = () => import("./pages.tsx");

const notesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/notes",
  staticData: { title: "Notes", nav: { icon: NotePencil } },
  validateSearch: z.object({ new: z.boolean().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(notesQuery),
  component: lazyRouteComponent(pages, "NotesPage"),
});

const notesIndexRoute = createRoute({
  getParentRoute: () => notesRoute,
  path: "/",
  component: lazyRouteComponent(pages, "NoNoteSelected"),
});

const noteRoute = createRoute({
  getParentRoute: () => notesRoute,
  path: "$noteId",
  params: {
    parse: ({ noteId }) => ({ noteId: z.coerce.number().int().parse(noteId) }),
    stringify: ({ noteId }) => ({ noteId: String(noteId) }),
  },
  component: lazyRouteComponent(pages, "NotePage"),
});

export const notesRoutes = notesRoute.addChildren([notesIndexRoute, noteRoute]);
