import { describe, expect, it } from "vitest";

import { chordProblem } from "./chords.ts";

describe("shortcut policy", () => {
  it("allows modified shortcuts and function keys", () => {
    expect(chordProblem("Mod+[KeyK]")).toBeUndefined();
    expect(chordProblem("Alt+Shift+[KeyN]")).toBeUndefined();
    expect(chordProblem("[F2]")).toBeUndefined();
  });

  it("protects typing and system menu shortcuts", () => {
    expect(chordProblem("Shift+[KeyK]")).toContain("need");
    expect(chordProblem("[KeyK]")).toContain("need");
    expect(chordProblem("Mod+[KeyQ]")).toContain("system menu");
    expect(chordProblem("Mod+[KeyC]")).toContain("system menu");
  });
});
