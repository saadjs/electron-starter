import { DatabaseSync } from "node:sqlite";

import { definePlugin } from "@/main/kernel.ts";

declare module "@/main/kernel.ts" {
  interface Services {
    database: DatabaseSync;
  }
}

export function databasePlugin(file: string) {
  return definePlugin({
    name: "database",
    async apply(ctx) {
      const database = new DatabaseSync(file);

      await ctx.effect(() => () => database.close());
      database.exec("PRAGMA journal_mode = WAL");
      await ctx.provide("database", database);
    },
  });
}
