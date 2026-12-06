import path from "node:path";
import { fileURLToPath } from "node:url";

import { app, session } from "electron";

import { definePlugin } from "@/main/kernel.ts";

import { APP_ORIGIN, serveFiles } from "./protocol.ts";

export type Renderer = {
  readonly url: string;
  readonly preload: string;
  isOwnUrl(url: string): boolean;
};

declare module "@/main/kernel.ts" {
  interface Services {
    renderer: Renderer;
  }
}

const here = path.dirname(fileURLToPath(import.meta.url));

function originOf(url: string): string {
  const { protocol, host } = new URL(url);

  return `${protocol}//${host}`;
}

export const rendererPlugin = definePlugin({
  name: "renderer",
  async apply(ctx) {
    const devServer = app.isPackaged
      ? undefined
      : process.env.ELECTRON_RENDERER_URL;

    const origin = originOf(devServer ?? APP_ORIGIN);

    await ctx.effect(() => serveFiles(path.join(here, "../renderer")));

    await ctx.effect(() => {
      session.defaultSession.setPermissionRequestHandler((_c, _p, grant) =>
        grant(false),
      );

      session.defaultSession.setPermissionCheckHandler(() => false);

      return () => {
        session.defaultSession.setPermissionRequestHandler(null);
        session.defaultSession.setPermissionCheckHandler(null);
      };
    });

    await ctx.provide("renderer", {
      url: devServer ?? `${APP_ORIGIN}/`,
      preload: path.join(here, "../preload/index.cjs"),
      isOwnUrl: (url) => URL.canParse(url) && originOf(url) === origin,
    });
  },
});
