import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { call } from "@/renderer/lib/api.ts";

import { addNote, listNotes, removeNote, type NewNote } from "./contract.ts";

export const notesQuery = queryOptions({
  queryKey: ["notes"],
  queryFn: () => call(listNotes),
});

export function useAddNote() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (note: NewNote) => call(addNote, note),
    onSuccess: () => client.invalidateQueries(notesQuery),
  });
}

export function useRemoveNote() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => call(removeNote, id),
    onSuccess: () => client.invalidateQueries(notesQuery),
  });
}
