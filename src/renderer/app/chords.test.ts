import { describe, expect, it } from "vitest";

import { chordFromEvent, chordProblem, formatChord } from "./chords.ts";

const press = (
  code: string,
  held: Partial<Record<"meta" | "ctrl" | "alt" | "shift", boolean>> = {},
) => ({
  code,
  metaKey: held.meta ?? false,
  ctrlKey: held.ctrl ?? false,
  altKey: held.alt ?? false,
  shiftKey: held.shift ?? false,
});

describe("chordFromEvent", () => {
  it("maps Command on macOS and Control elsewhere to Mod", () => {
    expect(chordFromEvent(press("KeyK", { meta: true }), true)).toBe("Mod+K");
    expect(chordFromEvent(press("KeyK", { ctrl: true }), false)).toBe("Mod+K");
  });

  it("keeps Control separate from Command on macOS", () => {
    expect(chordFromEvent(press("KeyK", { ctrl: true }), true)).toBe("Ctrl+K");
    expect(
      chordFromEvent(press("KeyK", { meta: true, ctrl: true }), true),
    ).toBe("Mod+Ctrl+K");
  });

  it("orders modifiers the same way whatever was pressed first", () => {
    expect(
      chordFromEvent(
        press("Digit1", { shift: true, alt: true, meta: true }),
        true,
      ),
    ).toBe("Mod+Alt+Shift+1");
  });

  it("names keys by position, so Shift does not change them", () => {
    expect(
      chordFromEvent(press("Slash", { meta: true, shift: true }), true),
    ).toBe("Mod+Shift+/");
    expect(chordFromEvent(press("BracketLeft", { meta: true }), true)).toBe(
      "Mod+[",
    );
    expect(chordFromEvent(press("ArrowUp", { alt: true }), true)).toBe(
      "Alt+Up",
    );
    expect(chordFromEvent(press("F5"), true)).toBe("F5");
  });

  it("ignores lone modifiers, unknown keys and the Windows key", () => {
    expect(
      chordFromEvent(press("MetaLeft", { meta: true }), true),
    ).toBeUndefined();
    expect(
      chordFromEvent(press("IntlRo", { meta: true }), true),
    ).toBeUndefined();
    expect(
      chordFromEvent(press("KeyK", { meta: true }), false),
    ).toBeUndefined();
  });
});

describe("formatChord", () => {
  it("uses symbols in the macOS order", () => {
    expect(formatChord("Mod+Alt+Shift+K", true)).toBe("⌥⇧⌘K");
    expect(formatChord("Mod+Ctrl+Enter", true)).toBe("⌃⌘↩");
  });

  it("spells modifiers out elsewhere", () => {
    expect(formatChord("Mod+Shift+K", false)).toBe("Ctrl+Shift+K");
    expect(formatChord("Alt+Up", false)).toBe("Alt+Up");
  });
});

describe("chordProblem", () => {
  it("accepts chords with a modifier and function keys", () => {
    expect(chordProblem("Mod+K")).toBeUndefined();
    expect(chordProblem("Alt+Shift+N")).toBeUndefined();
    expect(chordProblem("F2")).toBeUndefined();
  });

  it("refuses plain typing keys and chords the system menu owns", () => {
    expect(chordProblem("Shift+K")).toBe("needs-modifier");
    expect(chordProblem("K")).toBe("needs-modifier");
    expect(chordProblem("Mod+Q")).toBe("reserved");
    expect(chordProblem("Mod+C")).toBe("reserved");
  });
});
