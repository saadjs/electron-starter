import path from "node:path";

import { app, dialog } from "electron";

import { apiKeyPlugin } from "@/features/api-key/main.ts";
import { appearancePlugin } from "@/features/appearance/main.ts";
import { extensionsPlugin } from "@/features/extensions/main.ts";
import { homePlugin } from "@/features/home/main.ts";
import { notesPlugin } from "@/features/notes/main.ts";
import { primesPlugin } from "@/features/primes/main.ts";
import { shortcutsPlugin } from "@/features/shortcuts/main.ts";
import { createApp, type App, type Handle } from "@/kernel/plugin.ts";
import { messageOf } from "@/shared/errors.ts";

import { databasePlugin } from "./core/database.ts";
import { ipcPlugin } from "./core/ipc.ts";
import { registerScheme } from "./core/protocol.ts";
import { rendererPlugin } from "./core/renderer.ts";
import { settingsPlugin } from "./core/settings.ts";
import { windowPlugin } from "./core/window.ts";
import { workerPlugin } from "./core/worker.ts";
import type { Services } from "./kernel.ts";

const dataDir = app.isPackaged ? undefined : process.env.APP_DATA_DIR;

if (dataDir) app.setPath("userData", dataDir);

registerScheme();

let stopping = false;

if (!app.requestSingleInstanceLock()) app.quit();
else void app.whenReady().then(start);

async function start(): Promise<void> {
  const root = await createApp<Services>();

  app.on("will-quit", (event) => {
    if (stopping) return;

    stopping = true;
    event.preventDefault();
    void root.dispose().finally(() => app.exit());
  });

  try {
    await load(root);
  } catch (cause) {
    if (stopping) return;

    stopping = true;

    dialog.showErrorBox(`${app.getName()} could not start`, messageOf(cause));

    await root.dispose();
    app.exit(1);
  }
}

async function load(root: App<Services>): Promise<void> {
  const core = [
    await root.plugin(
      databasePlugin(path.join(app.getPath("userData"), "app.db")),
    ),
    await root.plugin(settingsPlugin),
    await root.plugin(rendererPlugin),
    await root.plugin(ipcPlugin),
    await root.plugin(workerPlugin),
  ];

  requireActive(core);

  await root.plugin(homePlugin);
  await root.plugin(notesPlugin);
  await root.plugin(primesPlugin);
  await root.plugin(appearancePlugin);
  await root.plugin(shortcutsPlugin);
  await root.plugin(apiKeyPlugin);
  await root.plugin(extensionsPlugin);

  requireActive([await root.plugin(windowPlugin)]);
}

function requireActive(handles: readonly Handle[]): void {
  for (const handle of handles)
    if (handle.state !== "active")
      throw new Error(
        `${handle.name} did not start: ${handle.error?.message ?? handle.state}`,
      );
}
