import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { call } from "@/renderer/lib/api.ts";

import { getTheme, setTheme, type Theme } from "./contract.ts";

export const themeQuery = queryOptions({
  queryKey: ["theme"],
  queryFn: () => call(getTheme),
});

export function useSetTheme() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (theme: Theme) => call(setTheme, theme),
    onMutate: (theme) => client.setQueryData(themeQuery.queryKey, theme),
    onSettled: () => client.invalidateQueries(themeQuery),
  });
}
