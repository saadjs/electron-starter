import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { findExtensions } from "./manifest.ts";

type Folder = readonly [name: string, manifest: string | undefined];

type Fields = {
  main?: string;
  contributes?: {
    views?: { id: string; title: string; command: string }[];
    commands?: { id: string; title: string }[];
  };
};

async function folder(folders: readonly Folder[]): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "extensions-"));

  for (const [name, text] of folders) {
    await mkdir(path.join(root, name));

    if (text !== undefined)
      await writeFile(path.join(root, name, "extension.json"), text);
  }

  return root;
}

function manifest(fields: Fields): string {
  return JSON.stringify({
    id: "sample",
    name: "Sample",
    version: "1.0.0",
    main: "index.mjs",
    contributes: {},
    ...fields,
  });
}

describe("findExtensions", () => {
  it("reads valid extensions and reports broken ones by folder", async () => {
    const root = await folder([
      [
        "good",
        manifest({
          contributes: {
            views: [{ id: "main", title: "Main", command: "sample.view" }],
          },
        }),
      ],
      ["bad-json", "{"],
      ["outside", manifest({ main: "../escape.mjs" })],
      [
        "unscoped",
        manifest({
          contributes: { commands: [{ id: "other.run", title: "Run" }] },
        }),
      ],
      ["empty", undefined],
    ]);

    await writeFile(path.join(root, "stray-file"), "");

    const found = await findExtensions([root, path.join(root, "missing")]);

    const byFolder = new Map(
      found.map((entry) => [path.basename(entry.dir), entry]),
    );

    expect([...byFolder.keys()]).toEqual([
      "bad-json",
      "empty",
      "good",
      "outside",
      "unscoped",
    ]);

    expect(byFolder.get("good")).toMatchObject({
      manifest: { id: "sample", contributes: { commands: [] } },
      entry: path.join(root, "good", "index.mjs"),
    });

    expect(byFolder.get("outside")).toMatchObject({
      error: "main must be inside the extension folder",
    });

    expect(byFolder.get("unscoped")).toMatchObject({
      error: expect.stringContaining('must start with \\"sample.\\"'),
    });

    expect(byFolder.get("bad-json")).toHaveProperty("error");
    expect(byFolder.get("empty")).toHaveProperty("error");
  });
});
