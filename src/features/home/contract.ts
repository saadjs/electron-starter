import { z } from "zod";

import { method } from "@/shared/rpc.ts";

const AppInfo = z.object({
  name: z.string(),
  version: z.string(),
  electron: z.string(),
  chrome: z.string(),
  node: z.string(),
  platform: z.string(),
  dataDir: z.string(),
});

export const getAppInfo = method("home.info", z.void(), AppInfo);
