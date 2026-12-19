import { describe, expect, it } from "vitest";

import { formatChord, type Shortcut } from "./chords.ts";
import type { Command } from "./commands.ts";
import { buildKeymap } from "./keymap.ts";

const command = (id: string, keys?: Shortcut): Command => ({
  id,
  title: id,
  group: "Test",
  keys,
  kind: "action",
  run: () => {},
});

describe("buildKeymap", () => {
  it("uses the default keys of each command", () => {
    const keymap = buildKeymap([command("a", "Mod+[KeyA]"), command("b")], []);

    expect(keymap.label("a")).toBe(formatChord("Mod+[KeyA]"));
    expect(keymap.isCustom("a")).toBe(false);
    expect(keymap.byChord.get("Mod+[KeyA]")?.id).toBe("a");
    expect(keymap.label("b")).toBeUndefined();
  });

  it("lets the user rebind, add and remove keys", () => {
    const keymap = buildKeymap(
      [command("a", "Mod+[KeyA]"), command("b"), command("c", "Mod+[KeyC]")],
      [
        { command: "a", keys: "Mod+Shift+[KeyA]" },
        { command: "b", keys: "Mod+[KeyB]" },
        { command: "c", keys: null },
      ],
    );

    expect(keymap.label("a")).toBe(formatChord("Mod+Shift+[KeyA]"));
    expect(keymap.byChord.has("Mod+[KeyA]")).toBe(false);
    expect(keymap.byChord.get("Mod+[KeyB]")?.id).toBe("b");
    expect(keymap.label("c")).toBeUndefined();
    expect(keymap.isCustom("c")).toBe(true);
  });

  it("resolves equivalent modifier orders to the first command", () => {
    const keymap = buildKeymap(
      [command("a", "Mod+Shift+[KeyK]"), command("b")],
      [{ command: "b", keys: "Shift+Mod+[KeyK]" }],
    );

    expect(keymap.byChord.get("Mod+Shift+[KeyK]")?.id).toBe("a");
    expect(keymap.label("b")).toBeUndefined();
  });

  it("ignores overrides for commands that are gone", () => {
    const keymap = buildKeymap(
      [command("a")],
      [{ command: "gone", keys: "Mod+[KeyG]" }],
    );

    expect(keymap.byChord.has("Mod+[KeyG]")).toBe(false);
  });
});
