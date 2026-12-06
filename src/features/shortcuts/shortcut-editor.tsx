import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useState, type KeyboardEvent } from "react";

import {
  chordFromEvent,
  chordProblem,
  formatChord,
} from "@/renderer/app/chords.ts";
import { MAC, useCommandCenter } from "@/renderer/app/command-context.ts";
import { type Command, groupCommands } from "@/renderer/app/commands.ts";
import { Button } from "@/renderer/ui/button.tsx";
import { Input } from "@/renderer/ui/field.tsx";
import { Tooltip } from "@/renderer/ui/tooltip.tsx";

import { useResetBinding, useSetBinding } from "./queries.ts";

const PROBLEMS = {
  "needs-modifier": `Shortcuts need ${MAC ? "⌘, ⌃ or ⌥" : "Ctrl or Alt"}, or a function key.`,
  reserved: "That shortcut is taken by the system menu.",
};

export function ShortcutEditor() {
  const { commands } = useCommandCenter();
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const matching: Command[] = [];

  for (const command of commands)
    if (command.title.toLowerCase().includes(query)) matching.push(command);

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <Input
        type="search"
        aria-label="Search shortcuts"
        placeholder="Search shortcuts"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      <div className="flex flex-col gap-4" data-testid="shortcut-list">
        {groupCommands(matching).map((group) => (
          <section key={group.heading} className="flex flex-col">
            <h3 className="px-1 pb-1 text-xs text-muted">{group.heading}</h3>
            {group.commands.map((command) => (
              <ShortcutRow key={command.id} command={command} />
            ))}
          </section>
        ))}
        {matching.length === 0 && (
          <p className="py-4 text-center text-muted">No matching commands.</p>
        )}
      </div>
    </div>
  );
}

function KeysLabel({
  recording,
  keys,
}: {
  recording: boolean;
  keys: string | undefined;
}) {
  if (recording) return <span className="text-muted">Press keys…</span>;

  if (!keys) return <span className="text-muted">Not set</span>;

  return <kbd className="font-sans">{formatChord(keys, MAC)}</kbd>;
}

function ShortcutRow({ command }: { command: Command }) {
  const { keymap } = useCommandCenter();
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string>();
  const setBinding = useSetBinding();
  const resetBinding = useResetBinding();
  const keys = keymap.byCommand.get(command.id);

  const save = (next: string | null): void => {
    setBinding.mutate({ command: command.id, keys: next });
    setRecording(false);
    setError(undefined);
  };

  const record = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!recording) return;

    event.preventDefault();
    event.stopPropagation();

    const plain =
      !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;

    if (plain && event.code === "Escape") {
      setRecording(false);
      setError(undefined);

      return;
    }

    if (plain && (event.code === "Backspace" || event.code === "Delete")) {
      save(null);

      return;
    }

    const chord = chordFromEvent(event, MAC);

    if (!chord) return;

    const problem = chordProblem(chord);

    if (problem) {
      setError(PROBLEMS[problem]);

      return;
    }

    const owner = keymap.byChord.get(chord);

    if (owner && owner.id !== command.id) {
      setError(`${formatChord(chord, MAC)} is used by “${owner.title}”.`);

      return;
    }

    save(chord);
  };

  return (
    <div
      className="flex flex-col gap-1 rounded-md px-1 py-1 hover:bg-hover"
      data-testid={`shortcut-${command.id}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate">{command.title}</span>
        <div className="flex shrink-0 items-center gap-1">
          {keymap.custom.has(command.id) && (
            <Tooltip label="Reset to default">
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={`Reset ${command.title}`}
                onClick={() => resetBinding.mutate(command.id)}
              >
                <ArrowCounterClockwise size={14} />
              </Button>
            </Tooltip>
          )}
          <Button
            size="sm"
            aria-label={`Change shortcut for ${command.title}`}
            aria-pressed={recording}
            className="min-w-24 font-normal aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent/25"
            onClick={() => {
              setRecording(!recording);
              setError(undefined);
            }}
            onBlur={() => setRecording(false)}
            onKeyDown={record}
          >
            <KeysLabel recording={recording} keys={keys} />
          </Button>
        </div>
      </div>
      {recording && !error && (
        <p className="text-xs text-muted">
          Press a new shortcut. Esc cancels, Backspace removes it.
        </p>
      )}
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
