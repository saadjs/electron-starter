import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";

import type { Bridge, Wire } from "@/shared/rpc.ts";

const bridge: Bridge = {
  platform: process.platform,
  invoke: (id, input) => ipcRenderer.invoke(id, input),
  on(id, listener) {
    const handler = (_event: IpcRendererEvent, payload: Wire): void =>
      listener(payload);

    ipcRenderer.on(id, handler);

    return () => {
      ipcRenderer.removeListener(id, handler);
    };
  },
};

contextBridge.exposeInMainWorld("api", bridge);
