import { DotsThree, Plus, Trash } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { errorMessage } from "@/renderer/lib/api.ts";
import { Button } from "@/renderer/ui/button.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/renderer/ui/dialog.tsx";
import { Field, Input, TextArea } from "@/renderer/ui/field.tsx";
import { MarkdownView } from "@/renderer/ui/markdown/markdown.tsx";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@/renderer/ui/menu.tsx";

import { NewNote } from "./contract.ts";
import { notesQuery, useAddNote, useRemoveNote } from "./queries.ts";

export function NotesPage() {
  const { data: notes = [] } = useQuery(notesQuery);

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex w-64 shrink-0 flex-col border-r border-line">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-xs text-muted">
            {notes.length === 1 ? "1 note" : `${notes.length} notes`}
          </span>
          <NewNoteDialog />
        </div>
        <ul
          className="min-h-0 flex-1 overflow-auto px-2 pb-2"
          data-testid="note-list"
        >
          {notes.map((note) => (
            <li key={note.id}>
              <Link
                to="/notes/$noteId"
                params={{ noteId: note.id }}
                className="block rounded-md px-2 py-1.5 hover:bg-hover data-[status=active]:bg-hover"
              >
                <span className="block truncate font-medium">{note.title}</span>
                <span className="block truncate text-xs text-muted">
                  {new Date(note.createdAt).toLocaleString()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
}

export function NoNoteSelected() {
  return (
    <div className="flex h-full items-center justify-center text-muted">
      Pick a note, or make a new one.
    </div>
  );
}

export function NotePage() {
  const { noteId } = useParams({ from: "/notes/$noteId" });
  const { data: notes } = useQuery(notesQuery);
  const remove = useRemoveNote();
  const navigate = useNavigate();
  const note = notes?.find((candidate) => candidate.id === noteId);

  if (!note)
    return <div className="p-8 text-muted">This note doesn't exist.</div>;

  return (
    <article className="mx-auto max-w-2xl p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold select-text">{note.title}</h2>
          <p className="mt-1 text-xs text-muted">
            {new Date(note.createdAt).toLocaleString()}
          </p>
        </div>
        <Menu>
          <MenuTrigger
            render={
              <Button variant="ghost" size="icon" aria-label="Note actions" />
            }
          >
            <DotsThree size={18} weight="bold" />
          </MenuTrigger>
          <MenuContent>
            <MenuItem
              danger
              onClick={() =>
                remove.mutate(note.id, {
                  onSuccess: () => void navigate({ to: "/notes" }),
                })
              }
            >
              <Trash size={16} />
              Delete note
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <MarkdownView>{note.body}</MarkdownView>
    </article>
  );
}

function NewNoteDialog() {
  const open = useSearch({
    from: "/notes",
    select: (search) => search.new === true,
  });
  const [error, setError] = useState<string>();
  const add = useAddNote();
  const navigate = useNavigate();

  const setOpen = (next: boolean): void =>
    void navigate({
      to: ".",
      search: (search) => ({ ...search, new: next ? true : undefined }),
      replace: !next,
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    const parsed = NewNote.safeParse({
      title: form.get("title"),
      body: form.get("body"),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);

      return;
    }

    add.mutate(parsed.data, {
      onSuccess: (note) =>
        void navigate({
          to: "/notes/$noteId",
          params: { noteId: note.id },
          search: {},
        }),
      onError: (failure) => setError(errorMessage(failure)),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="primary" />}>
        <Plus size={14} weight="bold" />
        New
      </DialogTrigger>
      <DialogContent title="New note" description="The body is Markdown.">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Title" error={error}>
            <Input name="title" autoFocus />
          </Field>
          <Field label="Body">
            <TextArea name="body" />
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose render={<Button />}>Cancel</DialogClose>
            <Button type="submit" variant="primary" disabled={add.isPending}>
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
