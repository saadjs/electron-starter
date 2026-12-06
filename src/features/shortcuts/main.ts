import { definePlugin } from "@/main/kernel.ts";

import {
  type Binding,
  Bindings,
  listBindings,
  resetBinding,
  setBinding,
} from "./contract.ts";

const KEY = "shortcuts";

export const shortcutsPlugin = definePlugin({
  name: "shortcuts",
  inject: ["settings", "ipc"],
  async apply(ctx) {
    const settings = ctx.use("settings");
    const ipc = ctx.use("ipc");

    const read = (): Binding[] => {
      const saved = settings.get(KEY);

      if (!saved) return [];

      try {
        return Bindings.catch([]).parse(
          JSON.parse(new TextDecoder().decode(saved)),
        );
      } catch {
        return [];
      }
    };

    const write = (bindings: Binding[]): void => {
      settings.set(KEY, new TextEncoder().encode(JSON.stringify(bindings)));
    };

    const without = (command: string): Binding[] => {
      const kept: Binding[] = [];

      for (const binding of read())
        if (binding.command !== command) kept.push(binding);

      return kept;
    };

    await ctx.effect(() => ipc.handle(listBindings, read));

    await ctx.effect(() =>
      ipc.handle(setBinding, (binding) =>
        write([...without(binding.command), binding]),
      ),
    );

    await ctx.effect(() =>
      ipc.handle(resetBinding, (command) => write(without(command))),
    );
  },
});
