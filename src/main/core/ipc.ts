import { BrowserWindow, ipcMain } from "electron";
import type { z } from "zod";

import type { Dispose } from "@/kernel/plugin.ts";
import { definePlugin } from "@/main/kernel.ts";
import type { Event, Method } from "@/shared/rpc.ts";

type Ipc = {
  handle<I, O>(
    method: Method<I, O>,
    handler: (input: I) => O | Promise<O>,
  ): Dispose;
  emit<P>(event: Event<P>, payload: P): void;
};

declare module "@/main/kernel.ts" {
  interface Services {
    ipc: Ipc;
  }
}

function describe(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const field = issue.path.map(String).join(".");

      return field ? `${field}: ${issue.message}` : issue.message;
    })
    .join("; ");
}

export const ipcPlugin = definePlugin({
  name: "ipc",
  inject: ["renderer"],
  async apply(ctx) {
    const renderer = ctx.use("renderer");

    await ctx.provide("ipc", {
      handle(method, handler) {
        ipcMain.handle(method.id, (event, input) => {
          const frame = event.senderFrame;

          if (!frame || frame.parent !== null || !renderer.isOwnUrl(frame.url))
            throw new Error(`Refused ${method.id} from an untrusted sender`);

          const parsed = method.input.safeParse(input);

          if (!parsed.success) throw new Error(describe(parsed.error));

          return handler(parsed.data);
        });

        return () => ipcMain.removeHandler(method.id);
      },
      emit(event, payload) {
        for (const window of BrowserWindow.getAllWindows())
          window.webContents.send(event.id, payload);
      },
    });
  },
});
