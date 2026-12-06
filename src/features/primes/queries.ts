import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { call, subscribe } from "@/renderer/lib/api.ts";

import { countPrimes, primesProgress } from "./contract.ts";

export function useCountPrimes() {
  const [progress, setProgress] = useState(0);
  const [run, setRun] = useState("");

  const primes = useMutation({
    mutationFn: (input: { limit: number; run: string }) =>
      call(countPrimes, input),
  });

  useEffect(
    () =>
      subscribe(primesProgress, (event) => {
        if (event.run === run) setProgress(event.fraction);
      }),
    [run],
  );

  const count = (limit: number): void => {
    const next = crypto.randomUUID();

    setRun(next);
    setProgress(0);
    primes.mutate({ limit, run: next });
  };

  return { primes, progress, count };
}
