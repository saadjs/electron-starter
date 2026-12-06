import { z } from "zod";

import { method } from "@/shared/rpc.ts";

export const Theme = z.enum(["system", "light", "dark"]);

export type Theme = z.infer<typeof Theme>;

export const getTheme = method("appearance.get", z.void(), Theme);

export const setTheme = method("appearance.set", Theme, z.void());
