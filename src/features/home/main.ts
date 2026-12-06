import { app } from "electron";

import { definePlugin } from "@/main/kernel.ts";

import { getAppInfo } from "./contract.ts";

export const homePlugin = definePlugin({
  name: "home",
  inject: ["ipc"],
  async apply(ctx) {
    const ipc = ctx.use("ipc");

    await ctx.effect(() =>
      ipc.handle(getAppInfo, () => ({
        name: app.getName(),
        version: app.getVersion(),
        electron: process.versions.electron,
        chrome: process.versions.chrome,
        node: process.versions.node,
        platform: `${process.platform} ${process.arch}`,
        dataDir: app.getPath("userData"),
      })),
    );
  },
});
