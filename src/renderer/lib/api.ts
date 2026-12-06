import { z } from "zod";

import type { Cloneable, Event, Method } from "@/shared/rpc.ts";

const bridge = window.api;

const Failure = z
  .object({ message: z.string() })
  .catch((context) => ({ message: String(context.input) }));

export const platform = bridge.platform;

export function call<O>(method: Method<void, O>): Promise<O>;
export function call<I extends Cloneable, O>(
  method: Method<I, O>,
  input: I,
): Promise<O>;
export async function call<I extends Cloneable, O>(
  method: Method<I, O>,
  input?: I,
): Promise<O> {
  return method.output.parse(await bridge.invoke(method.id, input));
}

export function subscribe<P>(
  event: Event<P>,
  listener: (payload: P) => void,
): () => void {
  return bridge.on(event.id, (payload) =>
    listener(event.payload.parse(payload)),
  );
}

export function errorMessage(cause: unknown): string {
  return Failure.parse(cause).message.replace(
    /^Error invoking remote method '[^']+': (\w*Error: )?/,
    "",
  );
}
