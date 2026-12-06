import { task } from "@/worker/serve.ts";

import { sievePrimes } from "./contract.ts";
import { sieve } from "./sieve.ts";

export const sieveTask = task(sievePrimes, sieve);
