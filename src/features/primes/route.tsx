import { Cpu } from "@phosphor-icons/react";
import { createRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { rootRoute } from "@/renderer/app/root-route.tsx";
import { errorMessage } from "@/renderer/lib/api.ts";
import { cn } from "@/renderer/lib/cn.ts";
import { Button } from "@/renderer/ui/button.tsx";
import { Field, Input } from "@/renderer/ui/field.tsx";

import { PRIME_LIMIT_MAX } from "./contract.ts";
import { useCountPrimes } from "./queries.ts";

export const primesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/worker",
  staticData: { title: "Worker", nav: { icon: Cpu } },
  component: PrimesPage,
});

function PrimesPage() {
  const [limit, setLimit] = useState("50000000");
  const { primes, progress, count } = useCountPrimes();

  const start = (event: FormEvent) => {
    event.preventDefault();
    count(Number(limit));
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 p-8">
      <p className="text-muted">
        Counts primes in an Electron utility process: a separate Node process,
        so heavy work never freezes the window. The spinner keeps turning while
        it runs.
      </p>
      <form onSubmit={start} className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Count primes up to">
            <Input
              type="number"
              required
              min={2}
              max={PRIME_LIMIT_MAX}
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
            />
          </Field>
        </div>
        <Button type="submit" variant="primary" disabled={primes.isPending}>
          Run
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <div
          className={cn(
            "size-4 rounded-full border-2 border-line",
            primes.isPending && "animate-spin border-t-accent",
          )}
          role="status"
          aria-label={primes.isPending ? "Counting" : "Idle"}
        />
      </div>

      <p data-testid="worker-result" className="font-mono">
        {primes.isPending && `${Math.round(progress * 100)}%`}
        {primes.isSuccess &&
          `${primes.data.count.toLocaleString()} primes up to ${primes.data.limit.toLocaleString()} in ${Math.round(primes.data.ms)} ms`}
        {primes.isError && (
          <span className="text-danger">{errorMessage(primes.error)}</span>
        )}
      </p>
    </div>
  );
}
