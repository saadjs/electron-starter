import path from "node:path";
import { fileURLToPath } from "node:url";

import { utilityProcess, type UtilityProcess } from "electron";

import { HostMessage, type HostRequest } from "@/extension-host/protocol.ts";

type Pending = {
  resolve(markdown: string): void;
  reject(error: Error): void;
};

const here = path.dirname(fileURLToPath(import.meta.url));

const ACTIVATE_TIMEOUT = 10_000;

const COMMAND_TIMEOUT = 10_000;

export class ExtensionHost {
  private readonly child: UtilityProcess;
  private readonly pending = new Map<number, Pending>();
  private readonly ready = Promise.withResolvers<void>();
  private nextId = 1;
  private exited = false;

  constructor(name: string, onExit: (code: number) => void) {
    this.child = utilityProcess.fork(path.join(here, "extension-host.js"), [], {
      serviceName: `Extension: ${name}`,
    });

    this.ready.promise.catch(() => {});

    this.child.on("message", (data) => {
      const message = HostMessage.safeParse(data);

      if (message.success) this.receive(message.data);
    });

    this.child.on("exit", (code) => {
      this.exited = true;

      const error = new Error(`The extension stopped (exit code ${code}).`);

      this.ready.reject(error);

      for (const pending of this.pending.values()) pending.reject(error);

      this.pending.clear();
      onExit(code);
    });
  }

  async activate(entry: string): Promise<void> {
    this.send({ type: "activate", entry });
    await withTimeout(this.ready.promise, ACTIVATE_TIMEOUT, "start");
  }

  run(command: string): Promise<string> {
    const id = this.nextId++;

    this.send({ type: "run", id, command });

    const result = new Promise<string>((resolve, reject) =>
      this.pending.set(id, { resolve, reject }),
    );

    return withTimeout(result, COMMAND_TIMEOUT, command).finally(() =>
      this.pending.delete(id),
    );
  }

  stop(): void {
    if (!this.exited) this.child.kill();
  }

  private send(request: HostRequest): void {
    if (this.exited) throw new Error("The extension is not running.");

    this.child.postMessage(request);
  }

  private receive(message: HostMessage): void {
    if (message.type === "ready") {
      this.ready.resolve();

      return;
    }

    if (message.type === "failed") {
      this.ready.reject(new Error(message.error));

      return;
    }

    const pending = this.pending.get(message.id);

    if (!pending) return;

    if (message.type === "result") pending.resolve(message.markdown);
    else pending.reject(new Error(message.error));
  }
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  what: string,
): Promise<T> {
  const timer = Promise.withResolvers<T>();

  const handle = setTimeout(
    () => timer.reject(new Error(`${what} took longer than ${ms / 1000} s`)),
    ms,
  );

  return Promise.race([promise, timer.promise]).finally(() =>
    clearTimeout(handle),
  );
}
