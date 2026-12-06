import { nativeTheme } from "electron";

import { definePlugin } from "@/main/kernel.ts";

import { getTheme, setTheme, Theme } from "./contract.ts";

const KEY = "theme";

export const appearancePlugin = definePlugin({
  name: "appearance",
  inject: ["settings", "ipc"],
  async apply(ctx) {
    const settings = ctx.use("settings");
    const ipc = ctx.use("ipc");

    const read = (): Theme => {
      const saved = settings.get(KEY);

      return Theme.catch("system").parse(
        saved && new TextDecoder().decode(saved),
      );
    };

    await ctx.effect(() => {
      nativeTheme.themeSource = read();

      return () => {
        nativeTheme.themeSource = "system";
      };
    });

    await ctx.effect(() => ipc.handle(getTheme, read));

    await ctx.effect(() =>
      ipc.handle(setTheme, (theme) => {
        settings.set(KEY, new TextEncoder().encode(theme));
        nativeTheme.themeSource = theme;
      }),
    );
  },
});
