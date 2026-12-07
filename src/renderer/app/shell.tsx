import {
  Link,
  Outlet,
  useLocation,
  useMatches,
  useRouter,
} from "@tanstack/react-router";

import { cn } from "@/renderer/lib/cn.ts";

import { CommandCenter } from "./command-center.tsx";
import { useContributedNav } from "./contributions.ts";
import type { NavItem } from "./nav.ts";
import { useUi } from "./ui-store.ts";
import { WindowControls } from "./window-controls.tsx";

type Nav = { top: NavItem[]; bottom: NavItem[] };

function useNav(): Nav {
  const pages = useRouter().routeTree.children ?? [];
  const contributed = useContributedNav();
  const nav: Nav = { top: [], bottom: [] };

  for (const page of pages) {
    const { title, nav: entry } = page.options.staticData ?? {};

    if (!title || !entry) continue;

    nav[entry.placement ?? "top"].push({
      key: page.fullPath,
      title,
      icon: entry.icon,
      keys: entry.keys,
      link: {
        to: page.fullPath,
        activeOptions: { exact: page.fullPath === "/" },
      },
    });
  }

  nav.top.push(...contributed);

  return nav;
}

function useTitle(nav: Nav): string | undefined {
  const router = useRouter();
  const pathname = useLocation({ select: (location) => location.pathname });

  const routeTitle = useMatches({
    select: (matches) =>
      matches.findLast((match) => match.staticData.title)?.staticData.title,
  });

  const current = [...nav.top, ...nav.bottom].find(
    (item) => router.buildLocation(item.link).pathname === pathname,
  );

  return routeTitle ?? current?.title;
}

export function Shell() {
  const sidebarOpen = useUi((state) => state.sidebarOpen);
  const nav = useNav();

  const title = useTitle(nav);

  return (
    <CommandCenter nav={[...nav.top, ...nav.bottom]}>
      <div className="flex h-full">
        {sidebarOpen && (
          <aside className="flex w-56 shrink-0 flex-col border-r border-line bg-panel select-none">
            <div className="h-12 shrink-0 drag" />
            <nav className="flex min-h-0 flex-1 flex-col gap-0.5 px-2 pb-2">
              {nav.top.map((item) => (
                <NavLink key={item.key} item={item} />
              ))}
              <div className="mt-auto flex flex-col gap-0.5">
                {nav.bottom.map((item) => (
                  <NavLink key={item.key} item={item} />
                ))}
              </div>
            </nav>
          </aside>
        )}
        <main className="flex min-w-0 flex-1 flex-col">
          <header
            className={cn(
              "flex h-12 shrink-0 items-center border-b border-line px-4 select-none drag",
              !sidebarOpen && "pl-32 mac:pl-48",
            )}
          >
            <h1 className="font-medium">{title}</h1>
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-auto">
            <Outlet />
          </div>
        </main>
        <WindowControls />
      </div>
    </CommandCenter>
  );
}

function NavLink({ item }: { item: NavItem }) {
  const { title, icon: NavIcon, link } = item;

  return (
    <Link
      {...link}
      className="flex h-8 items-center gap-2 rounded-md px-2 text-muted hover:bg-hover hover:text-fg data-[status=active]:bg-hover data-[status=active]:text-fg"
    >
      <NavIcon size={16} />
      {title}
    </Link>
  );
}
