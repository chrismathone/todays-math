/**
 * HC20201 M6 — 벤다이어그램의 칸에 문자 원소가 있고 두 집합의 원소의 합이 주어질 때 문자의 값(응용 단답형 · 그림 ·
 * 묶음 V). 겹친 칸의 원소는 A 의 합에도 B 의 합에도 들어간다.
 * 꼴 둘: a 는 A 에만 · b 는 B 에만 있고 a+b 를 묻는다 / a 는 A 에만 · b 는 겹친 칸에 있고 a 를 묻는다(b 를 먼저 구해야 한다).
 * 흔한 잘못(겹친 칸을 한쪽 합에만 넣음 · 겹친 칸을 빠뜨림)은 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec } from "../../spec";
import { venn } from "../../venn";
import { span, sum } from "../sets/core";

/** [꼴, A 에만의 수의 개수, 겹친 칸의 수의 개수, B 에만의 수의 개수, 섞는 씨앗] */
type A = [number, number, number, number, number];
/** 칸마다의 수와 문자의 값 */
export function cellsM6(
  form: number,
  p: number,
  q: number,
  r: number,
  seed0: number,
) {
  let seed = 11 + 17 * p + 31 * q + 5 * r + 101 * seed0 + 7 * form;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const order = span(1, 15)
    .map((v) => [next(), v] as const)
    .sort((x, y) => x[0] - y[0])
    .map(([, v]) => v);
  const pick = (from: number, n: number) =>
    order.slice(from, from + n).sort((s, t) => s - t);
  const onlyA = pick(0, p);
  const both = pick(p, q);
  const onlyB = pick(p + q, r);
  const [a, b] = [order[p + q + r]!, order[p + q + r + 1]!];
  const sA = sum(onlyA) + sum(both) + a + (form === 1 ? b : 0);
  const sB = sum(both) + sum(onlyB) + b;
  return { onlyA, both, onlyB, a, b, sA, sB };
}
/** 정답과 흔한 잘못의 값 */
export function valuesM6(...x: A) {
  const c = cellsM6(...x);
  const [form] = x;
  const O = sum(c.both);
  if (form === 0)
    return {
      right: c.a + c.b,
      slips: {
        "겹친 칸을 한쪽 합에만 넣어도 같음": c.a + c.b + O,
        "겹친 칸을 빠뜨려도 같음": c.a + c.b + 2 * O,
      },
    };
  // b 를 B 의 합에서 구할 때 겹친 칸의 수를 빼지 않으면 b 가 O 만큼 크고 a 가 O 만큼 작다
  return {
    right: c.a,
    slips: {
      "B 의 합에서 겹친 칸의 수를 빠뜨려도 같음": c.a - O,
      "A 의 합에서 겹친 칸을 빠뜨려도 같음": c.a + O + c.b,
    },
  };
}
const PROMPTS = [
  "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었다. 집합 $A$의 모든 원소의 합이 $@$, 집합 $B$의 모든 원소의 합이 $@$일 때, $a+b$의 값을 구하시오.",
  "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었다. 집합 $A$의 모든 원소의 합이 $@$, 집합 $B$의 모든 원소의 합이 $@$일 때, $a$의 값을 구하시오.",
];

export const vennLettersSums = spec<A>({
  key: "venn-letters-sums",
  format: "단답형",
  // 일차식을 풀거나 하나를 구해 넣는 판단뿐이다 — 응용(심화 검토 12). 쓰이지 않던 단서(그림의 수와 다른 자연수)는 뺐다
  difficulty: "응용",
  title: "벤다이어그램의 문자 원소를 두 집합의 원소의 합으로 구하기",
  ability: "reasoning",
  plan: "두 집합의 원소를 그림에서 모두 읽어 합의 식을 세운다. 겹친 칸의 원소는 두 식에 모두 넣고, 문자가 겹친 칸에 있으면 그 문자부터 구한다.",
  why: "겹친 칸의 원소가 두 집합 모두의 원소라 두 합에 모두 들어감을 판단하고, 문자가 어느 칸에 있는지에 따라 구하는 차례를 정해야 한다.",
  concepts: [5, 3],
  pre: [],
  bundle: "V",
  figure: { only: "두 원의 각 칸에 적힌 원소" },
  prompt: PROMPTS,
  args: [],
  more: {
    domain:
      "칸의 수는 1 ~ 15 의 서로 다른 자연수, 칸마다 하나 또는 둘, 문자 a · b 의 값도 그 밖의 서로 다른 자연수",
    when: "흔한 잘못(겹친 칸을 한쪽 합에만 · 겹친 칸을 빠뜨림)의 값이 정답과 다르고 자연수 답이 발문의 수와 같지 않다.",
    branch: "a 는 A 에만, b 는 B 에만 / b 가 겹친 칸",
    load: "원소 여덟 이하",
    each: () => {
      const out: A[] = [];
      for (const seed of [0, 1])
        for (const form of [0, 1])
          for (const p of [1, 2])
            for (const q of [1, 2])
              for (const r of [2, 1]) out.push([form, p, q, r, seed]);
      return out;
    },
    test: (...x) => {
      const { right, slips } = valuesM6(...x);
      const c = cellsM6(...x);
      return (
        Object.entries(slips).find(([, v]) => v === right)?.[0] ||
        ([c.sA, c.sB].includes(right) && "답이 발문의 수") ||
        false
      );
    },
    count: 10,
    // 칸마다의 수의 개수와 꼴이 같으면 수만 바꾼 같은 문항이다
    // (꼴 0 은 A · B 를 맞바꾸어도 같다 — a · b 의 자리가 맞바뀔 뿐)
    twin: (form, p, q, r) =>
      form === 0
        ? `0|${Math.min(p, r)},${q},${Math.max(p, r)}`
        : `1|${p},${q},${r}`,
    same: (...x) => {
      const c = cellsM6(...x);
      return [`vennletters:${x[0]}|${c.sA}|${c.sB}`];
    },
    // 묶음 V 에 더하는 판단은 «겹친 칸은 두 합에 모두» — 빼면 겹친 칸을 한쪽 합에만 넣는다
    drop: (...x) => `$${Object.values(valuesM6(...x).slips)[0]}$`,
  },
  make(...x) {
    const [form] = x;
    const c = cellsM6(...x);
    const { right } = valuesM6(...x);
    const nums = (xs: readonly number[]) => xs.join("+");
    const listA = [...c.onlyA, ...c.both];
    const listB = [...c.both, ...c.onlyB];
    const steps =
      form === 0
        ? [
            `겹친 칸의 원소 $${c.both.join("$, $")}$는 $A$와 $B$에 모두 속하므로 두 합에 모두 들어간다.`,
            `$A$의 원소는 $${listA.join("$, $")}$, $a$이므로 $${nums(listA)}+a=${c.sA}$에서 $a=${c.a}$이다.`,
            `$B$의 원소는 $${listB.join("$, $")}$, $b$이므로 $${nums(listB)}+b=${c.sB}$에서 $b=${c.b}$이다.`,
            `$a$, $b$는 그림에 적힌 수와 다르므로 알맞고, $a+b=${c.a}+${c.b}=${right}$이다.`,
          ]
        : [
            `$b$는 두 원이 겹친 칸에 있으므로 $A$와 $B$에 모두 속하고, 겹친 칸의 수 $${c.both.join("$, $")}$도 그렇다.`,
            `$B$의 원소는 $${listB.join("$, $")}$, $b$이므로 $${nums(listB)}+b=${c.sB}$에서 $b=${c.b}$이다.`,
            `$A$의 원소는 $${listA.join("$, $")}$, $a$, $b$이므로 $${nums(listA)}+a+${c.b}=${c.sA}$에서 $a=${c.a}$이다.`,
            `$a$, $b$는 그림에 적힌 수와 다르므로 알맞고, 구하는 값은 $${right}$이다.`,
          ];
    return {
      branch: form === 0 ? "a 는 A 에만, b 는 B 에만" : "b 가 겹친 칸",
      form,
      slots: [c.sA, c.sB],
      answer: `$${right}$`,
      steps,
      figure: venn({
        sets: ["A", "B"],
        cells: [
          { in: ["A"], items: [...c.onlyA.map(String), "a"] },
          {
            in: ["A", "B"],
            items: [...c.both.map(String), ...(form === 1 ? ["b"] : [])],
          },
          {
            in: ["B"],
            items: [...c.onlyB.map(String), ...(form === 0 ? ["b"] : [])],
          },
        ],
      }),
    };
  },
  check(slots, form, _choices, graph) {
    const [sA, sB] = slots.map(int);
    const read = graph.venn;
    need(
      !!read && read.sets.join() === "A,B" && read.layout === "meet",
      "두 원이 만나는 벤 그림이 아니다",
    );
    const cell = (k: string) => (read!.cells[k] ?? []).map((t) => t.trim());
    const [onlyA, both, onlyB] = [cell("A"), cell("A,B"), cell("B")];
    const num = (xs: string[]) => xs.filter((t) => /^\d+$/.test(t)).map(Number);
    const where = (letter: string) =>
      onlyA.includes(letter)
        ? "A"
        : both.includes(letter)
          ? "AB"
          : onlyB.includes(letter)
            ? "B"
            : "";
    need(
      where("a") === "A" && where("b") === (form === 0 ? "B" : "AB"),
      "문자의 자리가 꼴과 다르다",
    );
    const [nA, nO, nB] = [sum(num(onlyA)), sum(num(both)), sum(num(onlyB))];
    // B 의 합에서 b, A 의 합에서 a(겹친 칸은 두 합에 모두)
    const b = sB - nO - nB;
    const a = sA - nA - nO - (form === 1 ? b : 0);
    const all = [...num(onlyA), ...num(both), ...num(onlyB)];
    need(
      a > 0 && b > 0 && a !== b && !all.includes(a) && !all.includes(b),
      "문자의 값이 알맞지 않다",
    );
    const answer = form === 0 ? a + b : a;
    return withGraph(
      res(answer, form === 0 ? [a] : [b], form === 0 ? [b] : [a], [answer]),
      {
        venn: {
          sets: read!.sets,
          cells: Object.entries(read!.cells).map(([k, items]) => ({
            in: k ? k.split(",") : [],
            items,
          })),
        },
      },
    );
  },
});
