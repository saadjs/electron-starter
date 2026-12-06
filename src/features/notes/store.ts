import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { Note, type NewNote } from "./contract.ts";
import WELCOME from "./welcome.md?raw";

type NoteStore = {
  list(): Note[];
  add(note: NewNote): Note;
  remove(id: number): void;
};

const COLUMNS = "id, title, body, created_at AS createdAt";

export function createNoteStore(database: DatabaseSync): NoteStore {
  database.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ'))
    )
  `);

  const list = database.prepare(
    `SELECT ${COLUMNS} FROM notes ORDER BY id DESC`,
  );

  const add = database.prepare(
    `INSERT INTO notes (title, body) VALUES (?, ?) RETURNING ${COLUMNS}`,
  );

  const remove = database.prepare("DELETE FROM notes WHERE id = ?");
  const hasAny = database.prepare("SELECT 1 FROM notes LIMIT 1");

  const store: NoteStore = {
    list: () => z.array(Note).parse(list.all()),
    add: (note) => Note.parse(add.get(note.title, note.body)),
    remove: (id) => {
      remove.run(id);
    },
  };

  if (!hasAny.get()) store.add({ title: "Welcome", body: WELCOME });

  return store;
}
