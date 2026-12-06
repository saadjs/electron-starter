import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { z } from "zod";

import { messageOf } from "@/shared/errors.ts";

const Id = z
  .string()
  .max(60)
  .regex(/^[a-z][a-z0-9-]*$/, "Use lowercase letters, digits and dashes");

const CommandId = z.string().max(200);

export const Manifest = z
  .object({
    id: Id,
    name: z.string().min(1).max(60),
    version: z.string().min(1).max(30),
    main: z.string().min(1),
    contributes: z.object({
      views: z
        .array(
          z.object({
            id: Id,
            title: z.string().min(1).max(40),
            command: CommandId,
          }),
        )
        .default([]),
      commands: z
        .array(z.object({ id: CommandId, title: z.string().min(1).max(40) }))
        .default([]),
    }),
  })
  .superRefine((manifest, context) => {
    const ids = [
      ...manifest.contributes.views.map((view) => view.command),
      ...manifest.contributes.commands.map((command) => command.id),
    ];

    for (const id of ids)
      if (!id.startsWith(`${manifest.id}.`))
        context.addIssue({
          code: "custom",
          message: `Command ${id} must start with "${manifest.id}."`,
        });
  });

export type Manifest = z.infer<typeof Manifest>;

export type Found =
  | {
      readonly dir: string;
      readonly manifest: Manifest;
      readonly entry: string;
    }
  | { readonly dir: string; readonly error: string };

export async function findExtensions(
  roots: readonly string[],
): Promise<Found[]> {
  const found: Found[] = [];

  for (const root of roots) {
    const entries = await readdir(root, { withFileTypes: true }).catch(
      () => [],
    );

    for (const entry of entries.toSorted((a, b) =>
      a.name.localeCompare(b.name),
    ))
      if (entry.isDirectory())
        found.push(await read(path.join(root, entry.name)));
  }

  return found;
}

async function read(dir: string): Promise<Found> {
  try {
    const text = await readFile(path.join(dir, "extension.json"), "utf8");
    const manifest = Manifest.parse(JSON.parse(text));
    const entry = path.resolve(dir, manifest.main);

    if (!entry.startsWith(dir + path.sep))
      throw new Error("main must be inside the extension folder");

    return { dir, manifest, entry };
  } catch (cause) {
    return { dir, error: messageOf(cause) };
  }
}
