import { definePlugin } from "@/main/kernel.ts";

import { addNote, listNotes, removeNote } from "./contract.ts";
import { createNoteStore } from "./store.ts";

export const notesPlugin = definePlugin({
  name: "notes",
  inject: ["database", "ipc"],
  async apply(ctx) {
    const ipc = ctx.use("ipc");
    const notes = createNoteStore(ctx.use("database"));

    await ctx.effect(() => ipc.handle(listNotes, () => notes.list()));
    await ctx.effect(() => ipc.handle(addNote, (note) => notes.add(note)));
    await ctx.effect(() => ipc.handle(removeNote, (id) => notes.remove(id)));
  },
});
