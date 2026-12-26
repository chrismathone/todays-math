export function guard(answer: number, given: number[], slips: number[]) {
  if (!Number.isInteger(answer) || answer <= 0 || given.includes(answer))
    return "답의 범위와 발문의 수";
  if (slips.includes(answer)) return "잘못 세어도 같은 답";
  return false;
}

export function ratio(...cells: number[]) {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const divisor = cells.reduce(gcd);
  return cells.map((c) => c / divisor).join(":");
}
