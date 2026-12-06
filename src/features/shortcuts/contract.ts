import { z } from "zod";

import { method } from "@/shared/rpc.ts";

const Chord = z
  .string()
  .max(40)
  .regex(/^(?:(?:Mod|Ctrl|Alt|Shift)\+)*[^+\s]{1,9}$/);

const CommandId = z.string().min(1).max(200);

const Binding = z.object({ command: CommandId, keys: Chord.nullable() });

export const Bindings = z.array(Binding).max(1000);

export type Binding = z.infer<typeof Binding>;

export const listBindings = method("shortcuts.list", z.void(), Bindings);

export const setBinding = method("shortcuts.set", Binding, z.void());

export const resetBinding = method("shortcuts.reset", CommandId, z.void());
