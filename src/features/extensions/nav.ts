import { PuzzlePiece } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";

import type { NavItem } from "@/renderer/app/nav.ts";

import { extensionsQuery, useExtensionUpdates } from "./queries.ts";

export function useExtensionNav(): NavItem[] {
  useExtensionUpdates();

  const { data: extensions = [] } = useQuery(extensionsQuery);
  const items: NavItem[] = [];

  for (const extension of extensions)
    for (const view of extension.views)
      items.push({
        key: `${extension.id}/${view.id}`,
        title: view.title,
        icon: PuzzlePiece,
        link: {
          to: "/extensions/$extensionId/$viewId",
          params: { extensionId: extension.id, viewId: view.id },
        },
      });

  return items;
}
