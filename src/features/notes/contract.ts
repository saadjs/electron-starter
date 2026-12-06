import { z } from "zod";

import { method } from "@/shared/rpc.ts";

export const Note = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  body: z.string(),
  createdAt: z.string(),
});

export type Note = z.infer<typeof Note>;

export const NewNote = z.object({
  title: z.string().trim().min(1, "Give the note a title").max(200),
  body: z.string().max(100_000),
});

export type NewNote = z.infer<typeof NewNote>;

export const listNotes = method("notes.list", z.void(), z.array(Note));

export const addNote = method("notes.add", NewNote, Note);

export const removeNote = method(
  "notes.remove",
  z.number().int().positive(),
  z.void(),
);
