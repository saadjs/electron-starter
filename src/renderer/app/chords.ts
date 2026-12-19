import {
  detectPlatform,
  formatForDisplay,
  parseHotkey,
  type HotkeyChord,
} from "@tanstack/hotkeys";

export type Shortcut = Extract<HotkeyChord, `${string}[${string}]`>;

const RESERVED = new Set<HotkeyChord>([
  "Mod+[KeyQ]",
  "Mod+[KeyW]",
  "Mod+[KeyH]",
  "Mod+[KeyM]",
  "Mod+[KeyR]",
  "Mod+Shift+[KeyR]",
  "Mod+[KeyA]",
  "Mod+[KeyC]",
  "Mod+[KeyV]",
  "Mod+[KeyX]",
  "Mod+[KeyZ]",
  "Mod+Shift+[KeyZ]",
  "Mod+[Digit0]",
  "Mod+[Equal]",
  "Mod+[Minus]",
  "Mod+Alt+[KeyI]",
]);

const mac = detectPlatform() === "mac";

export function formatChord(chord: HotkeyChord): string {
  return formatForDisplay(chord, { separatorToken: mac ? "" : "+" });
}

export function chordProblem(chord: HotkeyChord): string | undefined {
  if (RESERVED.has(chord)) return "That shortcut is taken by the system menu.";

  const { ctrl, meta, alt, code } = parseHotkey(chord);

  if ((!mac && meta) || (!ctrl && !meta && !alt && !/^F\d+$/.test(code ?? "")))
    return `Shortcuts need ${mac ? "⌘, ⌃ or ⌥" : "Ctrl or Alt"}, or a function key.`;

  return undefined;
}
