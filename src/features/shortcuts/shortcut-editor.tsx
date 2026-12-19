import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useHotkeyRecorder } from "@tanstack/react-hotkeys";
import { useState } from "react";

import { chordProblem, formatChord } from "@/renderer/app/chords.ts";
import { useCommandCenter } from "@/renderer/app/command-context.ts";
import { type Command, groupCommands } from "@/renderer/app/commands.ts";
import { Button } from "@/renderer/ui/button.tsx";
import { Input } from "@/renderer/ui/field.tsx";
import { Tooltip } from "@/renderer/ui/tooltip.tsx";

import { useResetBinding, useSetBinding } from "./queries.ts";

export function ShortcutEditor() {
  const { commands } = useCommandCenter();
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const matching = commands.filter((command) =>
    command.title.toLowerCase().includes(query),
  );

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

function ShortcutRow({ command }: { command: Command }) {
  const { keymap } = useCommandCenter();
  const [error, setError] = useState<string>();
  const setBinding = useSetBinding();
  const resetBinding = useResetBinding();
  const label = keymap.label(command.id);

  const save = (next: string | null): void => {
    setBinding.mutate({ command: command.id, keys: next });
  };

  const {
    isRecording: recording,
    startRecording,
    cancelRecording,
  } = useHotkeyRecorder({
    recordBy: "code",
    recordTab: true,
    onClear: () => save(null),
    onRecord: save,
    onReject: ({ message }) =>
      setError(message ?? "That shortcut is unavailable."),
    validate(chord) {
      const problem = chordProblem(chord);

      if (problem) return problem;

      const owner = keymap.byChord.get(chord);

      if (owner && owner.id !== command.id)
        return `${formatChord(chord)} is used by “${owner.title}”.`;

      return true;
    },
  });

  return (
    <div
      className="flex flex-col gap-1 rounded-md px-1 py-1 hover:bg-hover"
      data-testid={`shortcut-${command.id}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate">{command.title}</span>
        <div className="flex shrink-0 items-center gap-1">
          {keymap.isCustom(command.id) && (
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
              if (recording) cancelRecording();
              else startRecording();
              setError(undefined);
            }}
            onBlur={cancelRecording}
          >
            {recording || !label ? (
              <span className="text-muted">
                {recording ? "Press keys…" : "Not set"}
              </span>
            ) : (
              <kbd className="font-sans">{label}</kbd>
            )}
          </Button>
        </div>
      </div>
      {recording && !error && (
        <p className="text-xs text-muted">
          Press a new shortcut. Esc cancels, Backspace removes it.
        </p>
      )}
      {recording && error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
