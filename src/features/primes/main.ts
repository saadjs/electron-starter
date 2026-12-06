import { definePlugin } from "@/main/kernel.ts";

import { countPrimes, primesProgress, sievePrimes } from "./contract.ts";

export const primesPlugin = definePlugin({
  name: "primes",
  inject: ["ipc", "worker"],
  async apply(ctx) {
    const ipc = ctx.use("ipc");
    const worker = ctx.use("worker");

    await ctx.effect(() =>
      ipc.handle(countPrimes, async ({ limit, run }) => {
        const started = performance.now();

        const count = await worker.run(sievePrimes, limit, (fraction) =>
          ipc.emit(primesProgress, { run, fraction }),
        );

        return { limit, count, ms: performance.now() - started };
      }),
    );
  },
});
