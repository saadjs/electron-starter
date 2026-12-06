import { safeStorage } from "electron";

import { definePlugin } from "@/main/kernel.ts";

import { clearApiKey, getApiKeyStatus, saveApiKey } from "./contract.ts";

const KEY = "secret:api-key";

export const apiKeyPlugin = definePlugin({
  name: "api-key",
  inject: ["settings", "ipc"],
  async apply(ctx) {
    const settings = ctx.use("settings");
    const ipc = ctx.use("ipc");

    await ctx.effect(() =>
      ipc.handle(getApiKeyStatus, () => ({
        available: safeStorage.isEncryptionAvailable(),
        saved: settings.get(KEY) !== undefined,
      })),
    );

    await ctx.effect(() =>
      ipc.handle(saveApiKey, (value) => {
        if (!safeStorage.isEncryptionAvailable())
          throw new Error(
            "This system has no keychain to encrypt secrets with.",
          );

        settings.set(KEY, safeStorage.encryptString(value));
      }),
    );

    await ctx.effect(() => ipc.handle(clearApiKey, () => settings.delete(KEY)));
  },
});
