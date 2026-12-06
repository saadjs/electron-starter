import { queryOptions } from "@tanstack/react-query";

import { call } from "@/renderer/lib/api.ts";

import { getAppInfo } from "./contract.ts";

export const appInfoQuery = queryOptions({
  queryKey: ["app-info"],
  queryFn: () => call(getAppInfo),
  staleTime: Infinity,
});
