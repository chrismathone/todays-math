import { divisors, primeFactors } from "../m1Depth/shared";
import { list } from "../m1Medium/shared";

// Small, positive integers in the worked solutions. The independent readers
// do not call these helpers.
export function factors(n: number): [number, number][] {
  const primes = primeFactors(n);
  return [...new Set(primes)].map((p) => [
    p,
    primes.filter((v) => v === p).length,
  ]);
}

export function powerProduct(powers: readonly (readonly [number, number])[]) {
  return (
    powers
      .filter(([, e]) => e > 0)
      .map(([p, e]) => (e === 1 ? String(p) : `${p}^{${e}}`))
      .join("\\times ") || "1"
  );
}

export const factorText = (n: number) => powerProduct(factors(n));
export const prime = (n: number) => divisors(n).length === 2;

export function sieve(bound: number) {
  const stop = Math.floor(Math.sqrt(bound)) + 1;
  const primes = Array.from({ length: bound }, (_, i) => i + 1).filter(prime);
  const bases = primes.filter((p) => p < stop);
  return `$${stop}\\times${stop}=${stop * stop}>${bound}$이므로 $${bound}$ 이하인 합성수를 $1$보다 큰 두 수의 곱으로 나타내면 작은 쪽은 $${stop}$ 미만이다. $1$보다 큰 약수 중 가장 작은 수가 합성수라면 그 인수 중에 더 작은 약수가 생기므로 이 수는 소수이다. 따라서 $1$부터 $${bound}$까지에서 $1$을 지우고 ${list(bases)}의 배수를 각각 그 수 자체만 남기고 지우면 소수 ${list(primes)}만 남는다.`;
}
