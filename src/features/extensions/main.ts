import path from "node:path";

import { app } from "electron";

import type { Handle } from "@/kernel/plugin.ts";
import { definePlugin } from "@/main/kernel.ts";
import { messageOf } from "@/shared/errors.ts";

import {
  extensionsChanged,
  listExtensions,
  restartExtension,
  runCommand,
  type Extension,
} from "./contract.ts";
import { ExtensionHost } from "./host.ts";
import { findExtensions, type Manifest } from "./manifest.ts";

type Installed = {
  readonly manifest: Manifest;
  readonly entry: string;
  state: Extension["state"];
  error: string | undefined;
  host: ExtensionHost | undefined;
  handle: Handle | undefined;
};

function roots(): string[] {
  return [
    path.join(app.getAppPath(), "extensions"),
    path.join(app.getPath("userData"), "extensions"),
  ];
}

function broken(dir: string, error: string): Extension {
  return {
    id: dir,
    name: path.basename(dir),
    version: "",
    state: "failed",
    error,
    views: [],
    commands: [],
  };
}

function summary(extension: Installed): Extension {
  return {
    id: extension.manifest.id,
    name: extension.manifest.name,
    version: extension.manifest.version,
    state: extension.state,
    error: extension.error,
    views: extension.manifest.contributes.views,
    commands: extension.manifest.contributes.commands,
  };
}

function declares(manifest: Manifest, command: string): boolean {
  return (
    manifest.contributes.commands.some((entry) => entry.id === command) ||
    manifest.contributes.views.some((view) => view.command === command)
  );
}

function extensionPlugin(extension: Installed, changed: () => void) {
  return definePlugin({
    name: `extension:${extension.manifest.id}`,
    async apply(ctx) {
      const update = (
        state: Extension["state"],
        error: string | undefined,
      ): void => {
        extension.state = state;
        extension.error = error;
        changed();
      };

      update("starting", undefined);

      const host = new ExtensionHost(extension.manifest.name, (code) => {
        if (extension.host !== host) return;

        extension.host = undefined;
        update("crashed", `It stopped with exit code ${code}.`);
      });

      await ctx.effect(() => () => {
        if (extension.host === host) extension.host = undefined;

        host.stop();
      });

      try {
        await host.activate(extension.entry);
      } catch (cause) {
        update("failed", messageOf(cause));

        throw cause;
      }

      extension.host = host;
      update("running", undefined);
    },
  });
}

export const extensionsPlugin = definePlugin({
  name: "extensions",
  inject: ["ipc"],
  async apply(ctx) {
    const ipc = ctx.use("ipc");
    const installed = new Map<string, Installed>();
    const rejected: Extension[] = [];
    const changed = (): void => ipc.emit(extensionsChanged, null);

    for (const found of await findExtensions(roots())) {
      if ("error" in found) {
        rejected.push(broken(found.dir, found.error));

        continue;
      }

      if (installed.has(found.manifest.id)) {
        rejected.push(
          broken(
            found.dir,
            `Another extension already uses the id ${found.manifest.id}.`,
          ),
        );

        continue;
      }

      installed.set(found.manifest.id, {
        manifest: found.manifest,
        entry: found.entry,
        state: "starting",
        error: undefined,
        host: undefined,
        handle: undefined,
      });
    }

    const start = (extension: Installed): Promise<void> =>
      ctx.plugin(extensionPlugin(extension, changed)).then(
        (handle) => {
          extension.handle = handle;
        },
        () => {},
      );

    const find = (id: string): Installed => {
      const extension = installed.get(id);

      if (!extension) throw new Error(`No extension named ${id}`);

      return extension;
    };

    await ctx.effect(() =>
      ipc.handle(listExtensions, () => {
        const list = [...rejected];

        for (const extension of installed.values())
          list.push(summary(extension));

        return list;
      }),
    );

    await ctx.effect(() =>
      ipc.handle(runCommand, ({ extension: id, command }) => {
        const extension = find(id);

        if (!declares(extension.manifest, command))
          throw new Error(
            `${extension.manifest.name} has no command ${command}`,
          );

        if (!extension.host)
          throw new Error(`${extension.manifest.name} is ${extension.state}`);

        return extension.host.run(command);
      }),
    );

    await ctx.effect(() =>
      ipc.handle(restartExtension, async (id) => {
        const extension = find(id);

        if (extension.state === "starting")
          throw new Error(`${extension.manifest.name} is still starting`);

        extension.state = "starting";
        extension.error = undefined;
        changed();
        await extension.handle?.dispose();
        await start(extension);
      }),
    );

    for (const extension of installed.values()) void start(extension);
  },
});
