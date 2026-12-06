import { CaretLeft, CaretRight, SidebarSimple } from "@phosphor-icons/react";
import { useRouter } from "@tanstack/react-router";

import { Button } from "@/renderer/ui/button.tsx";
import { Tooltip } from "@/renderer/ui/tooltip.tsx";

import { useShortcutLabel } from "./command-context.ts";
import { useCanGoBack, useCanGoForward } from "./history.ts";
import { useUi } from "./ui-store.ts";

function withKeys(label: string, keys: string | undefined): string {
  return keys ? `${label}  ${keys}` : label;
}

export function WindowControls() {
  const sidebarOpen = useUi((state) => state.sidebarOpen);
  const toggleSidebar = useUi((state) => state.toggleSidebar);
  const { history } = useRouter();
  const canGoBack = useCanGoBack();
  const canGoForward = useCanGoForward();

  const sidebarKeys = useShortcutLabel("window.sidebar");
  const backKeys = useShortcutLabel("window.back");
  const forwardKeys = useShortcutLabel("window.forward");

  return (
    <div className="fixed top-2 left-3 z-40 flex items-center gap-0.5 no-drag mac:left-20">
      <Tooltip
        label={withKeys(
          `${sidebarOpen ? "Hide" : "Show"} sidebar`,
          sidebarKeys,
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle sidebar"
          aria-pressed={sidebarOpen}
          onClick={toggleSidebar}
        >
          <SidebarSimple size={18} />
        </Button>
      </Tooltip>
      <Tooltip label={withKeys("Back", backKeys)}>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back"
          disabled={!canGoBack}
          onClick={() => history.back()}
        >
          <CaretLeft size={16} weight="bold" />
        </Button>
      </Tooltip>
      <Tooltip label={withKeys("Forward", forwardKeys)}>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Forward"
          disabled={!canGoForward}
          onClick={() => history.forward()}
        >
          <CaretRight size={16} weight="bold" />
        </Button>
      </Tooltip>
    </div>
  );
}
