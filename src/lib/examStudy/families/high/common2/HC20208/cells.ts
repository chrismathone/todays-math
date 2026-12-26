import { int, need, only, range, res } from "../../check";

// 앞에서 검토한 차례대로 내고, 한 칸의 실수가 정답을 주는 조건은 빼낸다.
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

// 인쇄한 수를 읽고 칸마다 원소를 놓아 답이 하나인지 확인한다.
export function recount(
  slots: readonly string[],
  solve: (...values: number[]) => number[],
) {
  const given = slots.map((s) => int(s));
  need(given.every((x) => x > 0 && x <= 200));
  return res(only(solve(...given)));
}

export const counts = (limit: number) => range(0, limit);
