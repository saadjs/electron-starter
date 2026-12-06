import { messageOf } from "@/shared/errors.ts";
import type { Method } from "@/shared/rpc.ts";

import { WorkerRequest, type WorkerMessage } from "./protocol.ts";

type Task = {
  readonly id: string;
  run(request: WorkerRequest): void;
};

function post(message: WorkerMessage): void {
  process.parentPort.postMessage(message);
}

export function task<I, O>(
  method: Method<I, O>,
  run: (input: I, progress: (fraction: number) => void) => O,
): Task {
  return {
    id: method.id,
    run(request) {
      let reported = 0;

      const progress = (fraction: number): void => {
        if (fraction - reported < 0.01 && fraction < 1) return;

        reported = fraction;
        post({ type: "progress", id: request.id, fraction });
      };

      const output = run(method.input.parse(request.input), progress);

      post({ type: "done", id: request.id, output });
    },
  };
}

export function serve(tasks: readonly Task[]): void {
  const byId = new Map(tasks.map((entry) => [entry.id, entry]));

  process.parentPort.on("message", (event) => {
    const request = WorkerRequest.safeParse(event.data);

    if (!request.success) return;

    try {
      const handler = byId.get(request.data.task);

      if (!handler) throw new Error(`No task named ${request.data.task}`);

      handler.run(request.data);
    } catch (cause) {
      post({ type: "failed", id: request.data.id, error: messageOf(cause) });
    }
  });
}
