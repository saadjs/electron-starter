export type KeyInput = {
  readonly code: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
};

const MODIFIERS = ["Mod", "Ctrl", "Alt", "Shift"] as const;

const NAMED_KEYS = new Map([
  ["Backslash", "\\"],
  ["BracketLeft", "["],
  ["BracketRight", "]"],
  ["Comma", ","],
  ["Period", "."],
  ["Slash", "/"],
  ["Semicolon", ";"],
  ["Quote", "'"],
  ["Minus", "-"],
  ["Equal", "="],
  ["Backquote", "`"],
  ["Enter", "Enter"],
  ["Space", "Space"],
  ["Tab", "Tab"],
  ["Backspace", "Backspace"],
  ["Delete", "Delete"],
  ["Escape", "Escape"],
  ["ArrowUp", "Up"],
  ["ArrowDown", "Down"],
  ["ArrowLeft", "Left"],
  ["ArrowRight", "Right"],
]);

const MAC_SYMBOLS = new Map([
  ["Mod", "⌘"],
  ["Ctrl", "⌃"],
  ["Alt", "⌥"],
  ["Shift", "⇧"],
  ["Enter", "↩"],
  ["Backspace", "⌫"],
  ["Delete", "⌦"],
  ["Escape", "⎋"],
  ["Tab", "⇥"],
  ["Up", "↑"],
  ["Down", "↓"],
  ["Left", "←"],
  ["Right", "→"],
]);

const MAC_ORDER = ["Ctrl", "Alt", "Shift", "Mod"] as const;

const RESERVED = new Set([
  "Mod+Q",
  "Mod+W",
  "Mod+H",
  "Mod+M",
  "Mod+R",
  "Mod+Shift+R",
  "Mod+A",
  "Mod+C",
  "Mod+V",
  "Mod+X",
  "Mod+Z",
  "Mod+Shift+Z",
  "Mod+0",
  "Mod+=",
  "Mod+-",
  "Mod+Alt+I",
]);

function keyName(code: string): string | undefined {
  const letter = /^Key([A-Z])$/.exec(code)?.[1];

  if (letter) return letter;

  const digit = /^Digit(\d)$/.exec(code)?.[1];

  if (digit) return digit;

  if (/^F([1-9]|1[0-2])$/.test(code)) return code;

  return NAMED_KEYS.get(code);
}

export function chordFromEvent(
  event: KeyInput,
  mac: boolean,
): string | undefined {
  const key = keyName(event.code);

  if (!key || (!mac && event.metaKey)) return undefined;

  const held = {
    Mod: mac ? event.metaKey : event.ctrlKey,
    Ctrl: mac && event.ctrlKey,
    Alt: event.altKey,
    Shift: event.shiftKey,
  };

  const parts: string[] = [];

  for (const modifier of MODIFIERS) if (held[modifier]) parts.push(modifier);

  parts.push(key);

  return parts.join("+");
}

function split(chord: string): { modifiers: Set<string>; key: string } {
  const parts = chord.split("+");
  const key = parts.pop() ?? "";

  return { modifiers: new Set(parts), key };
}

export function formatChord(chord: string, mac: boolean): string {
  const { modifiers, key } = split(chord);

  if (!mac) {
    const parts: string[] = [];

    for (const modifier of MODIFIERS)
      if (modifiers.has(modifier))
        parts.push(modifier === "Mod" ? "Ctrl" : modifier);

    parts.push(key);

    return parts.join("+");
  }

  let label = "";

  for (const modifier of MAC_ORDER)
    if (modifiers.has(modifier)) label += MAC_SYMBOLS.get(modifier);

  return label + (MAC_SYMBOLS.get(key) ?? key);
}

export type ChordProblem = "needs-modifier" | "reserved";

export function chordProblem(chord: string): ChordProblem | undefined {
  if (RESERVED.has(chord)) return "reserved";

  const { modifiers, key } = split(chord);
  const functionKey = /^F\d+$/.test(key);

  if (
    !functionKey &&
    !modifiers.has("Mod") &&
    !modifiers.has("Ctrl") &&
    !modifiers.has("Alt")
  )
    return "needs-modifier";

  return undefined;
}
