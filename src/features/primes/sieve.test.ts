import { describe, expect, it } from "vitest";

import { sieve } from "./sieve.ts";

describe("sieve", () => {
  it.each([
    [0, 0],
    [1, 0],
    [2, 1],
    [10, 4],
    [100, 25],
    [1_000_000, 78_498],
    [3_000_000, 216_816],
  ])("counts the primes up to %i", (limit, expected) => {
    expect(sieve(limit)).toBe(expected);
  });

  it("reports progress that ends at 1", () => {
    const seen: number[] = [];

    sieve(3_000_000, (fraction) => seen.push(fraction));

    expect(seen.length).toBeGreaterThan(1);
    expect(seen.at(-1)).toBe(1);
    expect(seen).toEqual(seen.toSorted((a, b) => a - b));
  });
});
