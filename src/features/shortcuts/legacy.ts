import { PUNCTUATION_CODE_MAP } from "@tanstack/hotkeys";

const punctuation = new Map(
  Object.entries(PUNCTUATION_CODE_MAP).map(([code, key]) => [key, code]),
);

export function upgradeShortcut(keys: string): string {
  const start = keys.lastIndexOf("+") + 1;
  const key = keys.slice(start);

  if (key.startsWith("[") && key.endsWith("]")) return keys;

  let code = punctuation.get(key) ?? key;

  if (/^[A-Z]$/.test(key)) code = `Key${key}`;
  if (/^\d$/.test(key)) code = `Digit${key}`;
  if (/^(Up|Down|Left|Right)$/.test(key)) code = `Arrow${key}`;

  return `${keys.slice(0, start)}[${code}]`;
}
