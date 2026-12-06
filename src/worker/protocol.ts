import { z } from "zod";

export const WorkerRequest = z.object({
  id: z.number(),
  task: z.string(),
  input: z.unknown(),
});

export type WorkerRequest = z.infer<typeof WorkerRequest>;

export const WorkerMessage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("progress"),
    id: z.number(),
    fraction: z.number(),
  }),
  z.object({ type: z.literal("done"), id: z.number(), output: z.unknown() }),
  z.object({ type: z.literal("failed"), id: z.number(), error: z.string() }),
]);

export type WorkerMessage = z.infer<typeof WorkerMessage>;
