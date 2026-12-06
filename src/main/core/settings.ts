import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { definePlugin } from "@/main/kernel.ts";

type Settings = {
  get(key: string): Uint8Array | undefined;
  set(key: string, value: Uint8Array): void;
  delete(key: string): void;
};

declare module "@/main/kernel.ts" {
  interface Services {
    settings: Settings;
  }
}

const Row = z.object({ value: z.instanceof(Uint8Array) });

function createSettings(database: DatabaseSync): Settings {
  database.exec(
    "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value BLOB NOT NULL)",
  );

  const read = database.prepare("SELECT value FROM settings WHERE key = ?");

  const write = database.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  );

  const remove = database.prepare("DELETE FROM settings WHERE key = ?");

  return {
    get(key) {
      const row = read.get(key);

      return row && Row.parse(row).value;
    },
    set(key, value) {
      write.run(key, value);
    },
    delete(key) {
      remove.run(key);
    },
  };
}

export const settingsPlugin = definePlugin({
  name: "settings",
  inject: ["database"],
  async apply(ctx) {
    await ctx.provide("settings", createSettings(ctx.use("database")));
  },
});
