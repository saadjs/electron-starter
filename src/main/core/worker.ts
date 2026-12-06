import path from "node:path";
import { fileURLToPath } from "node:url";

import { utilityProcess, type UtilityProcess } from "electron";

import { definePlugin } from "@/main/kernel.ts";
import type { Method } from "@/shared/rpc.ts";
import { WorkerMessage, type WorkerRequest } from "@/worker/protocol.ts";

type Worker = {
  run<I, O>(
    task: Method<I, O>,
    input: I,
    onProgress?: (fraction: number) => void,
  ): Promise<O>;
};

declare module "@/main/kernel.ts" {
  interface Services {
    worker: Worker;
  }
}

type Done = Extract<WorkerMessage, { type: "done" }>;

type Waiting = {
  done(message: Done): void;
  fail(error: Error): void;
  progress(fraction: number): void;
};

const here = path.dirname(fileURLToPath(import.meta.url));

class WorkerProcess implements Worker {
  private child: UtilityProcess | undefined;
  private readonly waiting = new Map<number, Waiting>();
  private nextId = 1;

  run<I, O>(
    task: Method<I, O>,
    input: I,
    onProgress: (fraction: number) => void = () => {},
  ): Promise<O> {
    const id = this.nextId++;
    const request: WorkerRequest = { id, task: task.id, input };

    return new Promise((resolve, reject) => {
      const child = this.start();

      this.waiting.set(id, {
        done: (message) => {
          const output = task.output.safeParse(message.output);

          if (output.success) resolve(output.data);
          else reject(new Error(`${task.id} returned an unexpected result`));
        },
        fail: reject,
        progress: onProgress,
      });

      child.postMessage(request);
    });
  }

  stop(): void {
    this.child?.kill();
  }

  private start(): UtilityProcess {
    if (this.child) return this.child;

    const child = utilityProcess.fork(path.join(here, "worker.js"), [], {
      serviceName: "Background worker",
    });

    child.on("message", (data) => {
      const message = WorkerMessage.safeParse(data);

      if (message.success) this.receive(message.data);
    });

    child.on("exit", (code) => {
      if (this.child === child) this.child = undefined;

      for (const waiting of this.waiting.values())
        waiting.fail(new Error(`The worker stopped (exit code ${code}).`));

      this.waiting.clear();
    });

    this.child = child;

    return child;
  }

  private receive(message: WorkerMessage): void {
    const waiting = this.waiting.get(message.id);

    if (!waiting) return;

    if (message.type === "progress") {
      waiting.progress(message.fraction);

      return;
    }

    this.waiting.delete(message.id);

    if (message.type === "done") waiting.done(message);
    else waiting.fail(new Error(message.error));
  }
}

export const workerPlugin = definePlugin({
  name: "worker",
  async apply(ctx) {
    const worker = new WorkerProcess();

    await ctx.effect(() => () => worker.stop());
    await ctx.provide("worker", worker);
  },
});
