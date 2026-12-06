import { z } from "zod";

import { event, method } from "@/shared/rpc.ts";

export const PRIME_LIMIT_MAX = 200_000_000;

const Limit = z.number().int().min(2).max(PRIME_LIMIT_MAX);

const Count = z.number().int().nonnegative();

const Run = z.string().min(1).max(64);

export const countPrimes = method(
  "primes.count",
  z.object({ limit: Limit, run: Run }),
  z.object({ limit: Limit, count: Count, ms: z.number() }),
);

export const primesProgress = event(
  "primes.progress",
  z.object({ run: Run, fraction: z.number().min(0).max(1) }),
);

export const sievePrimes = method("primes.sieve", Limit, Count);
