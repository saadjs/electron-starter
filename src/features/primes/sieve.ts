const SEGMENT = 1 << 20;

export function sieve(
  limit: number,
  onProgress?: (fraction: number) => void,
): number {
  if (limit < 2) return 0;

  const base = smallPrimes(Math.floor(Math.sqrt(limit)));
  const marks = new Uint8Array(SEGMENT);
  let count = 0;

  for (let low = 2; low <= limit; low += SEGMENT) {
    const high = Math.min(low + SEGMENT - 1, limit);

    marks.fill(0);

    for (const prime of base) {
      if (prime * prime > high) break;

      const first = Math.max(prime * prime, Math.ceil(low / prime) * prime);

      for (let multiple = first; multiple <= high; multiple += prime)
        marks[multiple - low] = 1;
    }

    for (let i = 0; i <= high - low; i++) if (marks[i] === 0) count++;

    onProgress?.((high - 1) / (limit - 1));
  }

  return count;
}

function smallPrimes(limit: number): number[] {
  const composite = new Uint8Array(limit + 1);
  const primes: number[] = [];

  for (let n = 2; n <= limit; n++) {
    if (composite[n]) continue;

    primes.push(n);

    for (let multiple = n * n; multiple <= limit; multiple += n)
      composite[multiple] = 1;
  }

  return primes;
}
