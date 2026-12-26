import { range } from "../../check";
export const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
export const set = (xs: number[]) => "\\{" + xs.join(", ") + "\\}";
export const minus = (a: number[], b: number[]) =>
  a.filter((x) => !b.includes(x));
export const ask = (values: number[], kind: number) =>
  kind === 1
    ? Math.min(...values)
    : kind === 2
      ? Math.max(...values)
      : sum(values);
export const words = [
  "반례가 되는 수의 합",
  "반례 중 가장 작은 수",
  "반례 중 가장 큰 수",
];
export function screen(
  a: number[],
  b: number[],
  kind: number,
  printed: number[],
  slips: number[] = [],
) {
  const bad = minus(a, b),
    wrong = minus(b, a),
    answer = ask(bad, kind);
  if (
    !a.length ||
    bad.length < 2 ||
    !wrong.length ||
    bad.length === a.length ||
    !Number.isInteger(answer) ||
    answer <= 0 ||
    printed.includes(answer)
  )
    return "조건 또는 답";
  if (
    [
      ask(wrong, kind),
      ask(a, kind),
      ask(b, kind),
      ask(
        a.filter((x) => b.includes(x)),
        kind,
      ),
      ...slips,
    ].includes(answer)
  )
    return "반대로 읽거나 한 조건을 버려도 같은 값";
  return false;
}
export const positive = (n: number) => range(1, n);
