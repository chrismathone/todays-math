/**
 * HC20201 B6 — 원소나열법으로 나타낸 집합을 조건제시법으로 바르게 나타낸 것을 고른다(기본 객관식).
 * 검산은 보기의 조건마다 원소를 다시 만들어 주어진 원소와 견준다.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { span } from "../sets/core";

/** [꼴, p, n]: 0 {p, 2p, …, np} · 1 {1, 4, …, n²} · 2 {p, p², …, pⁿ} */
type A = [number, number, number];
type Rule = { text: string; roster: number[]; why: string };
export function targetB6(form: number, p: number, k: number): number[] {
  return span(1, k).map((t) =>
    form === 0 ? p * t : form === 1 ? t * t : p ** t,
  );
}
const ranges = {
  upTo: (k: number) => `${k}\\text{ 이하의 자연수}`,
  below0: (k: number) => `${k}\\text{보다 작은 음이 아닌 정수}`,
};
const rule = (
  expr: string,
  f: (t: number) => number,
  lo: number,
  hi: number,
  range: string,
  why: string,
): Rule => ({
  text: `$\\{${expr}\\mid k\\text{는 }${range}\\}$`,
  roster: span(lo, hi).map(f),
  why,
});
/** 정답 조건 하나와 오답 조건 넷 — 오답마다 그 조건이 만드는 원소를 설명에 적는다 */
export function rulesB6(form: number, p: number, k: number): Rule[] {
  const f =
    form === 0
      ? (t: number) => p * t
      : form === 1
        ? (t: number) => t * t
        : (t: number) => p ** t;
  const expr = form === 0 ? `${p}k` : form === 1 ? "k^2" : `${p}^k`;
  const [g, expr2, why2] =
    form === 0
      ? [
          (t: number) => p * t + p,
          `${p}k+${p}`,
          `첫 원소 $${p}$을 식에 한 번 더 더해 원소가 $${2 * p}$부터 시작한다`,
        ]
      : form === 1
        ? [
            (t: number) => 2 * t,
            "2k",
            `제곱과 두 배를 헷갈려 원소가 $2, 4, \\cdots, ${2 * k}$가 된다`,
          ]
        : [
            (t: number) => p * t,
            `${p}k`,
            `거듭제곱과 곱을 헷갈려 원소가 $${p}, ${2 * p}, \\cdots, ${p * k}$가 된다`,
          ];
  const last = f(k);
  return [
    rule(expr, f, 1, k, ranges.upTo(k), ""),
    rule(
      expr,
      f,
      1,
      k - 1,
      ranges.upTo(k - 1),
      `마지막 원소 $${last}$을 세지 않아 범위를 $${k - 1}$ 이하로 잡았다`,
    ),
    rule(
      expr,
      f,
      1,
      k + 1,
      ranges.upTo(k + 1),
      `원소의 개수와 끝을 헷갈려 $${f(k + 1)}$까지 들어가게 잡았다`,
    ),
    rule(
      expr,
      f,
      0,
      k - 1,
      ranges.below0(k),
      `$k$를 $0$부터 세어 원소 $${f(0)}$이 들어가고 $${last}$이 빠졌다`,
    ),
    rule(expr2, g, 1, k, ranges.upTo(k), why2),
  ];
}
/** 인쇄된 조건 하나를 읽어 원소를 만든다 */
function readRule(text: string): number[] {
  const m =
    /^\$\\\{(.+)\\mid k\\text\{는 \}(\d+)\\text\{( 이하의 자연수|보다 작은 음이 아닌 정수)\}\\\}\$$/.exec(
      text.trim(),
    );
  need(!!m, "조건을 읽을 수 없습니다.");
  const [, expr, end, kind] = m!;
  const [lo, hi] =
    kind === " 이하의 자연수" ? [1, Number(end)] : [0, Number(end) - 1];
  let f: (t: number) => number;
  let hit: RegExpExecArray | null;
  if ((hit = /^(\d+)k(?:\+(\d+))?$/.exec(expr))) {
    const [a, b] = [Number(hit[1]), Number(hit[2] ?? 0)];
    f = (t) => a * t + b;
  } else if (expr === "k^2") f = (t) => t * t;
  else if ((hit = /^(\d+)\^k$/.exec(expr))) {
    const a = Number(hit[1]);
    f = (t) => a ** t;
  } else throw Error("식을 읽을 수 없습니다.");
  const out: number[] = [];
  for (let t = lo; t <= hi; t += 1) out.push(f(t));
  return out;
}
const same = (a: readonly number[], b: readonly number[]) =>
  [...new Set(a)].sort((x, y) => x - y).join() ===
  [...new Set(b)].sort((x, y) => x - y).join();

export const rosterToCondition = spec<A>({
  key: "roster-to-condition",
  format: "객관식",
  difficulty: "기본",
  title: "원소나열법을 조건제시법으로",
  ability: "understanding",
  plan: "원소의 규칙을 식으로 쓰고, 첫 원소와 마지막 원소가 나오는 k 의 범위를 정한다.",
  why: "원소의 규칙과 k 의 범위를 함께 맞추어야 한다.",
  concepts: [3, 4],
  pre: [],
  prompt:
    "원소나열법으로 나타낸 집합 $A=\\{@\\}$에 대하여 $A$를 조건제시법으로 바르게 나타낸 것은?",
  args: [],
  more: {
    domain: "배수: p 2 ~ 5 · 제곱수 · 거듭제곱: p 2 · 3, 원소 4 ~ 7 개",
    when: "가장 큰 원소가 250 이하이다.",
    branch: "배수 / 제곱수 / 거듭제곱",
    load: "원소 일곱 개 이하",
    each: () => [
      ...[4, 5, 6, 7].map((k, i) => [0, [2, 3, 5, 4][i], k] as A),
      ...[4, 5, 6, 7].map((k) => [1, 1, k] as A),
      ...([
        [2, 2, 5],
        [2, 3, 4],
        [2, 2, 6],
        [2, 3, 5],
        [2, 2, 4],
      ] as A[]),
    ],
    test: (form, p, k) => targetB6(form, p, k).at(-1)! > 250 && "원소가 큼",
    count: 10,
    // p 를 바꾼 배수의 꼴은 같은 문항(배수) — 꼴과 원소의 수가 열쇠
    twin: (form, p, k) => (form === 2 ? `2,${p},${k}` : `${form},${k}`),
    audit: (form, p, k) => {
      const target = targetB6(form, p, k);
      const [right, ...wrong] = rulesB6(form, p, k);
      if (!same(readRule(right.text), target))
        return "정답 조건이 원소를 만들지 못한다";
      for (const w of wrong) {
        if (!same(readRule(w.text), w.roster))
          return `오답 «${w.text}»를 다시 읽은 원소가 다르다`;
        if (same(w.roster, target)) return `오답 «${w.text}»가 같은 집합이다`;
      }
      return false;
    },
  },
  make(form, p, k) {
    const target = targetB6(form, p, k);
    const [right, ...wrong] = rulesB6(form, p, k);
    const say = (r: Rule) => `$\\{${r.roster.join(", ")}\\}$`;
    return {
      branch: ["배수", "제곱수", "거듭제곱"][form],
      slots: [target.join(", ")],
      steps: [
        form === 0
          ? `원소는 $${p}\\times 1, ${p}\\times 2, \\cdots, ${p}\\times ${k}$이다.`
          : form === 1
            ? `원소는 $1^2, 2^2, \\cdots, ${k}^2$이다.`
            : `원소는 $${p}^1, ${p}^2, \\cdots, ${p}^${k}$이다.`,
        `따라서 $k$는 $1$부터 $${k}$까지의 자연수이므로 바르게 나타낸 것은 다음과 같다.`,
        right.text,
        `다른 조건이 나타내는 집합은 차례로 다음과 같다: ${wrong.map(say).join(", ")}`,
      ],
      answer: right.text,
      wrong: wrong.map((w): Wrong => [
        w.text,
        `${w.why}(이 조건의 집합: ${say(w)}).`,
      ]),
    };
  },
  check(slots, _form, choices) {
    const target = slots[0].split(",").map((s) => Number(s.trim()));
    need(target.every(Number.isInteger));
    const ok = choices.filter((c) => same(readRule(c), target));
    need(ok.length === 1);
    return res(ok[0], target.length, target.at(-1)!);
  },
});
