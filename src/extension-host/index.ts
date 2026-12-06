import { pathToFileURL } from "node:url";

import { z } from "zod";

import { messageOf } from "@/shared/errors.ts";

import { HostRequest, type HostMessage } from "./protocol.ts";

type Handler = () => string | Promise<string>;

const commands = new Map<string, Handler>();

const api = {
  commands: {
    register(id: string, handler: Handler): void {
      commands.set(z.string().parse(id), handler);
    },
  },
};

const Entry = z.object({
  activate: z.function({
    input: [z.custom<typeof api>()],
    output: z.unknown(),
  }),
});

const Markdown = z.string().max(100_000);

function post(message: HostMessage): void {
  process.parentPort.postMessage(message);
}

async function activate(entry: string): Promise<void> {
  try {
    const module = Entry.parse(await import(pathToFileURL(entry).href));

    await Promise.resolve(module.activate(api));
    post({ type: "ready" });
  } catch (cause) {
    post({ type: "failed", error: messageOf(cause) });
  }
}

async function run(id: number, command: string): Promise<void> {
  try {
    const handler = commands.get(command);

    if (!handler) throw new Error(`No command named ${command}`);

    post({ type: "result", id, markdown: Markdown.parse(await handler()) });
  } catch (cause) {
    post({ type: "error", id, error: messageOf(cause) });
  }
}

process.parentPort.on("message", (event) => {
  const request = HostRequest.safeParse(event.data);

  if (!request.success) return;

  if (request.data.type === "activate") void activate(request.data.entry);
  else void run(request.data.id, request.data.command);
});
