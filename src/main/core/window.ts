import path from "node:path";

import { app, BrowserWindow, nativeTheme, shell } from "electron";

import { definePlugin } from "@/main/kernel.ts";

import { listen } from "./listen.ts";
import type { Renderer } from "./renderer.ts";

const BACKGROUND = { light: "#fdfdfd", dark: "#1b1c1f" };

function iconPath(): string {
  return path.join(app.getAppPath(), "resources", "icon.png");
}

function background(): string {
  return nativeTheme.shouldUseDarkColors ? BACKGROUND.dark : BACKGROUND.light;
}

function createWindow(renderer: Renderer): BrowserWindow {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 560,
    show: false,
    backgroundColor: background(),
    icon: iconPath(),
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    trafficLightPosition: { x: 18, y: 18 },
    webPreferences: {
      preload: renderer.preload,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.once("ready-to-show", () => window.show());

  window.webContents.setWindowOpenHandler(({ url }) => {
    openIfWebLink(url);

    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event) => {
    if (renderer.isOwnUrl(event.url)) return;

    event.preventDefault();
    openIfWebLink(event.url);
  });

  void window.loadURL(renderer.url);

  return window;
}

function quitUnlessMac(): void {
  if (process.platform !== "darwin") app.quit();
}

function openIfWebLink(url: string): void {
  const { protocol } = new URL(url);

  if (protocol === "https:" || protocol === "http:")
    void shell.openExternal(url);
}

export const windowPlugin = definePlugin({
  name: "window",
  inject: ["renderer"],
  async apply(ctx) {
    const renderer = ctx.use("renderer");
    let window: BrowserWindow | undefined;

    const show = (): void => {
      if (!window || window.isDestroyed()) {
        window = createWindow(renderer);

        return;
      }

      if (window.isMinimized()) window.restore();

      window.focus();
    };

    await ctx.effect(() => {
      app.dock?.setIcon(iconPath());
      show();

      return () => {
        if (window && !window.isDestroyed()) window.destroy();
      };
    });

    await ctx.effect(() => listen(app, "activate", show));
    await ctx.effect(() => listen(app, "second-instance", show));
    await ctx.effect(() => listen(app, "window-all-closed", quitUnlessMac));

    await ctx.effect(() =>
      listen(nativeTheme, "updated", () => {
        if (window && !window.isDestroyed())
          window.setBackgroundColor(background());
      }),
    );
  },
});
