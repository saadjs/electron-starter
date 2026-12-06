import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { call } from "@/renderer/lib/api.ts";

import {
  type Binding,
  listBindings,
  resetBinding,
  setBinding,
} from "./contract.ts";

export const bindingsQuery = queryOptions({
  queryKey: ["shortcuts"],
  queryFn: () => call(listBindings),
});

export function useSetBinding() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (binding: Binding) => call(setBinding, binding),
    onSettled: () => client.invalidateQueries(bindingsQuery),
  });
}

export function useResetBinding() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (command: string) => call(resetBinding, command),
    onSettled: () => client.invalidateQueries(bindingsQuery),
  });
}
