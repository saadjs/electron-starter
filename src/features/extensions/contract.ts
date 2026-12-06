import { z } from "zod";

import { event, method } from "@/shared/rpc.ts";

const Extension = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  state: z.enum(["starting", "running", "crashed", "failed"]),
  error: z.string().optional(),
  views: z.array(
    z.object({ id: z.string(), title: z.string(), command: z.string() }),
  ),
  commands: z.array(z.object({ id: z.string(), title: z.string() })),
});

export type Extension = z.infer<typeof Extension>;

const Target = z.object({
  extension: z.string().max(100),
  command: z.string().max(200),
});

export const listExtensions = method(
  "extensions.list",
  z.void(),
  z.array(Extension),
);

export const runCommand = method("extensions.run", Target, z.string());

export const restartExtension = method(
  "extensions.restart",
  z.string().max(100),
  z.void(),
);

export const extensionsChanged = event("extensions.changed", z.null());
