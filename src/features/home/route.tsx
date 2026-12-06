import { DotsThree, House, Info, Trash } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createRoute } from "@tanstack/react-router";
import { useState } from "react";

import { rootRoute } from "@/renderer/app/root-route.tsx";
import { Button } from "@/renderer/ui/button.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/renderer/ui/dialog.tsx";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/renderer/ui/menu.tsx";
import { Tooltip } from "@/renderer/ui/tooltip.tsx";

import { appInfoQuery } from "./queries.ts";

export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  staticData: { title: "Home", nav: { icon: House } },
  loader: ({ context }) => context.queryClient.ensureQueryData(appInfoQuery),
  component: HomePage,
});

function HomePage() {
  const { data: info } = useQuery(appInfoQuery);
  const [picked, setPicked] = useState<string>();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-8">
      <section>
        <h2 className="text-xl font-semibold">Electron Starter</h2>
        <p className="mt-1 text-muted">
          React, Base UI, Tailwind, TanStack Router and Query, zustand and zod,
          in a locked-down Electron window.
        </p>
      </section>

      {info && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["Electron", info.electron],
              ["Chromium", info.chrome],
              ["Node", info.node],
              ["Platform", info.platform],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-lg border border-line p-3">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-0.5 font-mono" data-testid={`version-${label}`}>
                {value}
              </p>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">Base UI components</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger render={<Button variant="primary" />}>
              Open dialog
            </DialogTrigger>
            <DialogContent
              title="A Base UI dialog"
              description="Focus is trapped inside, Escape closes it, and the page behind can't be scrolled."
            >
              <div className="flex justify-end">
                <DialogClose render={<Button />}>Close</DialogClose>
              </div>
            </DialogContent>
          </Dialog>

          <Menu>
            <MenuTrigger render={<Button />}>
              <DotsThree size={16} weight="bold" />
              Menu
            </MenuTrigger>
            <MenuContent align="start">
              <MenuItem onClick={() => setPicked("Details")}>
                <Info size={16} />
                Details
              </MenuItem>
              <MenuSeparator />
              <MenuItem danger onClick={() => setPicked("Delete")}>
                <Trash size={16} />
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>

          <Tooltip label="Tooltips open on hover and keyboard focus">
            <Button variant="ghost">Hover me</Button>
          </Tooltip>

          {picked && (
            <span className="text-muted" data-testid="menu-picked">
              Picked: {picked}
            </span>
          )}
        </div>
      </section>

      {info && (
        <p className="text-xs text-muted">
          Data folder:{" "}
          <span className="font-mono select-text">{info.dataDir}</span>
        </p>
      )}
    </div>
  );
}
