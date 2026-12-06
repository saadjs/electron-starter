import { z } from "zod";

export const HostRequest = z.discriminatedUnion("type", [
  z.object({ type: z.literal("activate"), entry: z.string() }),
  z.object({ type: z.literal("run"), id: z.number(), command: z.string() }),
]);

export type HostRequest = z.infer<typeof HostRequest>;

export const HostMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({ type: z.literal("failed"), error: z.string() }),
  z.object({ type: z.literal("result"), id: z.number(), markdown: z.string() }),
  z.object({ type: z.literal("error"), id: z.number(), error: z.string() }),
]);

export type HostMessage = z.infer<typeof HostMessage>;
