import type { Dispose } from "@/kernel/plugin.ts";

export function listen(
  emitter: NodeJS.EventEmitter,
  event: string,
  listener: () => void,
): Dispose {
  emitter.on(event, listener);

  return () => {
    emitter.off(event, listener);
  };
}
