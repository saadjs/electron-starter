import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { call } from "@/renderer/lib/api.ts";

import { clearApiKey, getApiKeyStatus, saveApiKey } from "./contract.ts";

export const apiKeyStatusQuery = queryOptions({
  queryKey: ["api-key-status"],
  queryFn: () => call(getApiKeyStatus),
});

export function useSaveApiKey() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (value: string) => call(saveApiKey, value),
    onSuccess: () => client.invalidateQueries(apiKeyStatusQuery),
  });
}

export function useClearApiKey() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: () => call(clearApiKey),
    onSuccess: () => client.invalidateQueries(apiKeyStatusQuery),
  });
}
