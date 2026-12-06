import { ListBullets } from "@phosphor-icons/react";
import { createRoute } from "@tanstack/react-router";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef } from "react";

import { rootRoute } from "@/renderer/app/root-route.tsx";

const ROWS = Array.from({ length: 10_000 }, (_, index) => ({
  id: index + 1,
  name: `Row ${(index + 1).toLocaleString()}`,
  value: ((index * 7919) % 1000) / 10,
}));

export const longListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/list",
  staticData: { title: "Long list", nav: { icon: ListBullets } },
  component: ListPage,
});

function ListPage() {
  const scroller = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: ROWS.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 36,
    overscan: 8,
  });

  const items = virtualizer.getVirtualItems();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p
        className="border-b border-line px-4 py-2 text-xs text-muted"
        data-testid="list-status"
      >
        {ROWS.length.toLocaleString()} rows, {items.length} in the page
      </p>
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-auto"
        data-testid="list-scroller"
      >
        <div
          className="relative w-full"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {items.map((item) => {
            const row = ROWS[item.index];

            if (!row) return null;

            return (
              <div
                key={item.key}
                className="absolute inset-x-0 flex items-center justify-between border-b border-line px-4"
                style={{
                  height: item.size,
                  transform: `translateY(${item.start}px)`,
                }}
              >
                <span>{row.name}</span>
                <span className="font-mono text-muted">
                  {row.value.toFixed(1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
