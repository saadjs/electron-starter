import { expect, it } from "vitest";

import { Bindings } from "./contract.ts";

it.each([
  ["Mod+K", "Mod+[KeyK]"],
  ["Ctrl+Shift+1", "Ctrl+Shift+[Digit1]"],
  ["Alt+Up", "Alt+[ArrowUp]"],
  ["Mod+[", "Mod+[BracketLeft]"],
  ["Mod+Shift+/", "Mod+Shift+[Slash]"],
  ["F5", "[F5]"],
  ["Mod+[Backslash]", "Mod+[Backslash]"],
  [null, null],
])("loads saved shortcut %s as a physical binding", (keys, expected) => {
  const saved = Bindings.parse([{ command: "test", keys }]);

  expect(saved[0]?.keys).toBe(expected);
  expect(Bindings.parse(saved)).toEqual(saved);
});

it.each(["Wrong+[KeyK]", "Mod+[]", "Mod+[Key K]", "Mod+"])(
  "rejects invalid shortcut %s",
  (keys) => {
    expect(Bindings.safeParse([{ command: "test", keys }]).success).toBe(false);
  },
);
