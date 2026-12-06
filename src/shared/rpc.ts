import type { z } from "zod";

declare const wire: unique symbol;

export type Wire = { readonly [wire]: true };

export type Cloneable =
  | string
  | number
  | boolean
  | null
  | undefined
  | Uint8Array
  | readonly Cloneable[]
  | { readonly [key: string]: Cloneable };

export type Method<I, O> = {
  readonly id: string;
  readonly input: z.ZodType<I>;
  readonly output: z.ZodType<O>;
};

export type Event<P> = {
  readonly id: string;
  readonly payload: z.ZodType<P>;
};

export type Bridge = {
  readonly platform: NodeJS.Platform;
  invoke(id: string, input: Cloneable): Promise<Wire>;
  on(id: string, listener: (payload: Wire) => void): () => void;
};

export function method<I, O>(
  id: string,
  input: z.ZodType<I>,
  output: z.ZodType<O>,
): Method<I, O> {
  return { id, input, output };
}

export function event<P>(id: string, payload: z.ZodType<P>): Event<P> {
  return { id, payload };
}
