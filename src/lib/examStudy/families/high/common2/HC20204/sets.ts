/**
 * HC20204 «합집합과 교집합» 저작 쪽의 집합 도우미 — 이 차시의 유형만 쓴다. 검산(`check`)도 이 파일을 쓸 수
 * 있지만, 검산은 발문의 칸을 다시 읽어 집합을 처음부터 만든다(저작한 값을 받지 않는다).
 *
 * 집합은 늘 정렬 · 중복 제거한 정수 목록이다. 오답은 정규화 «전»의 목록에서 만든다.
 */
import { matches, pieceOf } from "../../check";
import { fitJosa, type Checked, type HighCase } from "../../spec";

/** 변조 시험(`scripts/qa/high-items/mutations.ts`)과 같은 바꿈: 수 하나를 1 키우거나 부호 하나를 바꾼다. */
function changed(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  );
  return [...numbers, ...signs];
}
/**
 * 변조 시험을 고를 때 앞당겨 본다: 발문의 자리 하나를 바꾸었는데 검산이 같은 답과 해설에 있는 중간값만 내면 그
 * 자리의 수가 답에 닿지 않는 것이다. 그런 자리가 있으면 까닭을, 없으면 false 를 돌려준다.
 */
export function loose(
  item: HighCase,
  check: (slots: string[], form: number) => Checked,
): string | false {
  const solution = item.steps
    .map((l) => fitJosa(typeof l === "string" ? l : l[0]))
    .join("\n");
  const answer = fitJosa(item.answer);
  const slots = item.slots.map(String);
  // 바꾼 검산들은 거의 같은 중간값을 내므로, 해설에서 찾은 결과를 중간값마다 한 번만 구한다(판정은 그대로).
  const found = new Map<string, boolean>();
  const inSolution = (f: Checked["facts"][number][number]) => {
    const k = JSON.stringify(f, (_, v) => (typeof v === "bigint" ? `${v}n` : v));
    let hit = found.get(k);
    if (hit === undefined) found.set(k, (hit = Boolean(pieceOf(solution, f))));
    return hit;
  };
  for (const [i, slot] of slots.entries())
    for (const next of changed(slot)) {
      let r: Checked;
      try {
        r = check(
          slots.map((v, j) => (i === j ? next : v)),
          item.form ?? 0,
        );
      } catch {
        continue;
      }
      if (
        matches(answer, r.answer) &&
        r.facts.flat().every(inSolution)
      )
        return `발문의 ${i + 1}번째 자리 ${slot} → ${next} 에도 답과 중간값이 같다`;
    }
  return false;
}

/** 정렬 · 중복 제거 */
export const uniq = (xs: Iterable<number>): number[] =>
  [...new Set(xs)].sort((a, b) => a - b);
export const inter = (a: readonly number[], b: readonly number[]) =>
  uniq(a.filter((x) => b.includes(x)));
export const union = (a: readonly number[], b: readonly number[]) =>
  uniq([...a, ...b]);
export const disjoint = (a: readonly number[], b: readonly number[]) =>
  !a.some((x) => b.includes(x));
export const within = (a: readonly number[], b: readonly number[]) =>
  a.every((x) => b.includes(x));
export const sameSet = (a: readonly number[], b: readonly number[]) =>
  uniq(a).join() === uniq(b).join();
export const sum = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0);
export const span = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
/** 양의 약수 */
export const divisors = (n: number) =>
  span(1, Math.abs(n)).filter((d) => n % d === 0);
/** lim 보다 작은 d 의 양의 배수 */
export const multiplesBelow = (d: number, lim: number) =>
  span(1, lim - 1).filter((x) => x % d === 0);
export const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);

/** 집합의 TeX(원소나열법). 빈 집합은 ∅ */
export const roster = (xs: readonly (number | string)[]) =>
  xs.length ? `\\{${xs.join(", ")}\\}` : "\\varnothing";
/** 원소를 하나씩 수식으로 — «$1$, $2$, $3$» */
export const words = (xs: readonly (number | string)[]) =>
  xs.map((v) => `$${v}$`).join(", ");
/** 원소를 더하는 식 — 0 은 더하지 않고 +- 는 - 로 */
export const sumTex = (xs: readonly number[]) =>
  xs
    .filter((v) => v !== 0)
    .join("+")
    .replace(/\+-/g, "-") || "0";
/** 이어 쓰는 항의 부호 */
export const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 곱 · 거듭제곱 안의 음수는 괄호로 */
export const wrapNeg = (v: number) => (v < 0 ? `(${v})` : `${v}`);

/** 인쇄된 원소나열 «1, 2, 3» 을 정수 목록으로. 같은 원소가 두 번이면 던진다. */
export function readList(text: string): number[] {
  const xs = text.split(",").map((t) => {
    const v = Number(t.trim());
    if (!Number.isInteger(v)) throw Error("정수가 아닌 원소입니다.");
    return v;
  });
  if (new Set(xs).size !== xs.length) throw Error("같은 원소가 두 번 있습니다.");
  return xs;
}
/** 인쇄된 보기 «$\{1, 2, 3\}$» · «$\varnothing$» 를 정수 목록으로. 읽을 수 없으면 null */
export function readRoster(choice: string): number[] | null {
  const t = choice.trim();
  if (t === "$\\varnothing$") return [];
  const m = /^\$\\\{(.*)\\\}\$$/.exec(t);
  if (!m) return null;
  try {
    return readList(m[1]!);
  } catch {
    return null;
  }
}

/**
 * 차시 전체의 «같은 수» 열쇠 — 두 집합과 연산. A, B 를 맞바꾸면 같고, 모든 원소에 같은 수를 더하거나 같은 수를
 * 곱한 것 · 부호를 바꾼 것도 같다(원소의 차와 비를 지운 꼴). 연산이 같은 두 집합 쌍은 차시 안에서 한 번만 쓴다.
 */
export function pairKey(
  op: string,
  a: readonly number[],
  b: readonly number[],
): string {
  const norm = (sa: readonly number[], sb: readonly number[]) => {
    const all = [...sa, ...sb];
    const lo = Math.min(...all);
    const shifted = [sa.map((v) => v - lo), sb.map((v) => v - lo)];
    const g = shifted.flat().reduce((x, y) => gcd(x, y), 0) || 1;
    return shifted.map((s) => uniq(s.map((v) => v / g)).join(",")).join("|");
  };
  const flip = (s: readonly number[]) => s.map((v) => -v);
  const keys = [
    norm(a, b),
    norm(b, a),
    norm(flip(a), flip(b)),
    norm(flip(b), flip(a)),
  ].sort();
  return `${op}:${keys[0]}`;
}
