import {
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandMenu,
} from "@/renderer/ui/command-menu.tsx";
import { MarkdownView } from "@/renderer/ui/markdown/markdown.tsx";

import { formatChord } from "./chords.ts";
import { MAC, useCommandCenter } from "./command-context.ts";
import { type Command, groupCommands } from "./commands.ts";
import { type Output, usePalette } from "./palette-store.ts";

export function CommandPalette() {
  const { commands, keymap, execute } = useCommandCenter();
  const open = usePalette((state) => state.open);
  const output = usePalette((state) => state.output);
  const setOpen = usePalette((state) => state.setOpen);
  const visible: Command[] = [];

  for (const command of commands) if (!command.hidden) visible.push(command);

  const choose = (command: Command): void => {
    if (command.kind === "action") setOpen(false);

    execute(command);
  };

  return (
    <CommandDialog label="Command palette" open={open} onOpenChange={setOpen}>
      {output ? (
        <OutputView output={output} />
      ) : (
        <CommandMenu label="Commands">
          <CommandInput placeholder="Type a command" />
          <CommandList>
            {groupCommands(visible).map((group) => (
              <CommandGroup key={group.heading} heading={group.heading}>
                {group.commands.map((command) => {
                  const keys = keymap.byCommand.get(command.id);

                  return (
                    <CommandItem
                      key={command.id}
                      value={command.id}
                      keywords={[command.title, command.group]}
                      shortcut={keys && formatChord(keys, MAC)}
                      onSelect={() => choose(command)}
                    >
                      {command.title}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}
          </CommandList>
        </CommandMenu>
      )}
    </CommandDialog>
  );
}

function OutputView({ output }: { output: Output }) {
  return (
    <div
      className="flex flex-col gap-3 overflow-auto p-5"
      data-testid="command-output"
    >
      <h2 className="font-semibold">{output.title}</h2>
      {output.state === "running" && <p className="text-muted">Running…</p>}
      {output.state === "done" && (
        <MarkdownView>{output.markdown}</MarkdownView>
      )}
      {output.state === "failed" && (
        <p className="text-danger">{output.error}</p>
      )}
    </div>
  );
}
