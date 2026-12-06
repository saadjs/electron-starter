import "./styles.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { queryClient } from "./app/query-client.ts";
import { router } from "./app/router.tsx";
import { platform } from "./lib/api.ts";
import { TooltipProvider } from "./ui/tooltip.tsx";

document.documentElement.dataset.platform = platform;

const root = document.getElementById("root");

if (!root) throw new Error("index.html has no #root element");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
);
