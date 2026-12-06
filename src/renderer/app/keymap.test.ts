import { describe, expect, it } from "vitest";

import type { Command } from "./commands.ts";
import { buildKeymap } from "./keymap.ts";

const command = (id: string, keys?: string): Command => ({
  id,
  title: id,
  group: "Test",
  keys,
  kind: "action",
  run: () => {},
});

describe("buildKeymap", () => {
  it("uses the default keys of each command", () => {
    const keymap = buildKeymap([command("a", "Mod+A"), command("b")], []);

    expect(keymap.byCommand.get("a")).toBe("Mod+A");
    expect(keymap.byChord.get("Mod+A")?.id).toBe("a");
    expect(keymap.byCommand.has("b")).toBe(false);
  });

  it("lets the user rebind, add and remove keys", () => {
    const keymap = buildKeymap(
      [command("a", "Mod+A"), command("b"), command("c", "Mod+C")],
      [
        { command: "a", keys: "Mod+Shift+A" },
        { command: "b", keys: "Mod+B" },
        { command: "c", keys: null },
      ],
    );

    expect(keymap.byCommand.get("a")).toBe("Mod+Shift+A");
    expect(keymap.byChord.has("Mod+A")).toBe(false);
    expect(keymap.byChord.get("Mod+B")?.id).toBe("b");
    expect(keymap.byCommand.has("c")).toBe(false);
    expect([...keymap.custom]).toEqual(["a", "b", "c"]);
  });

  it("gives a shared chord to the first command and leaves the other unbound", () => {
    const keymap = buildKeymap(
      [command("a", "Mod+K"), command("b", "Mod+K")],
      [],
    );

    expect(keymap.byChord.get("Mod+K")?.id).toBe("a");
    expect(keymap.byCommand.has("b")).toBe(false);
  });

  it("ignores overrides for commands that are gone", () => {
    const keymap = buildKeymap(
      [command("a")],
      [{ command: "gone", keys: "Mod+G" }],
    );

    expect(keymap.byChord.has("Mod+G")).toBe(false);
  });
});
