import { z } from "zod";

import { method } from "@/shared/rpc.ts";

export const getApiKeyStatus = method(
  "api-key.status",
  z.void(),
  z.object({ available: z.boolean(), saved: z.boolean() }),
);

export const saveApiKey = method(
  "api-key.save",
  z.string().min(1).max(4096),
  z.void(),
);

export const clearApiKey = method("api-key.clear", z.void(), z.void());
