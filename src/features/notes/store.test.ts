import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { NewNote } from "./contract.ts";
import { createNoteStore } from "./store.ts";

function open() {
  return createNoteStore(new DatabaseSync(":memory:"));
}

describe("note store", () => {
  it("starts with a welcome note, once", () => {
    const database = new DatabaseSync(":memory:");

    createNoteStore(database);

    expect(
      createNoteStore(database)
        .list()
        .map((note) => note.title),
    ).toEqual(["Welcome"]);
  });

  it("adds, lists newest first and removes", () => {
    const store = open();
    const added = store.add({ title: "Second", body: "Hi" });

    expect(store.list().map((note) => note.title)).toEqual([
      "Second",
      "Welcome",
    ]);

    store.remove(added.id);

    expect(store.list().map((note) => note.title)).toEqual(["Welcome"]);
  });

  it("trims titles and rejects empty ones", () => {
    expect(NewNote.parse({ title: "  Hi  ", body: "" }).title).toBe("Hi");
    expect(NewNote.safeParse({ title: "   ", body: "" }).success).toBe(false);
  });
});
