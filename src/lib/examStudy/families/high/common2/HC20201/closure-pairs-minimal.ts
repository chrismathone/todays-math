/**
 * HC20201 H6 — «x∈A 이면 f(x)∈A» 에서 스스로 짝인 원소(응용 서술형 · 묶음 C «규칙을 되풀이»).
 * 주어진 두 원소 가운데 하나는 규칙을 써도 자기 자신이 된다(k−x 의 k/2 · k/x 의 √k). 그 원소는 짝이 자기 자신이라
 * 한 원소이고, 다른 원소는 짝을 더해야 한다. 묻는 것은 원소의 개수가 가장 적은 A 의 원소의 곱(k−x — 합은 늘 3k/2 라
 * 판단이 드러나지 않는다) 또는 합(k/x).
 * 줄마다의 흔한 오류(짝을 안 더함 · 스스로 짝을 둘로 셈 · 되돌아온 원소를 새로 셈 · 스스로 짝을 빠뜨림)를 끝까지
 * 이어 간 값이 정답과 다르다(`audit`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { divisors, gcd } from "../sets/core";

/** [꼴(0 k−x · 곱, 1 k/x · 합), k, v(스스로 짝이 아닌 주어진 원소)] */
type A = [number, number, number];
const selfOf = (form: number, k: number) => (form === 0 ? k / 2 : Math.sqrt(k));
const pairOf = (form: number, k: number, v: number) =>
  form === 0 ? k - v : k / v;
const op = (form: number, xs: readonly number[]) =>
  form === 0 ? xs.reduce((a, b) => a * b, 1) : xs.reduce((a, b) => a + b, 0);
/** 정답과 줄마다의 오류를 끝까지 이어 간 값 */
export function valuesH6(form: number, k: number, v: number) {
  const [u, w] = [selfOf(form, k), pairOf(form, k, v)];
  return {
    u,
    w,
    total: op(form, [u, v, w]),
    errors: {
      noPair: op(form, [u, v]),
      selfTwice: op(form, [u, u, v, w]),
      backAgain: op(form, [u, v, w, v]),
      noSelf: op(form, [v, w]),
      misread: op(1 - form, [u, v, w]),
    },
  };
}
const ruleTex = (form: number, k: number) =>
  form === 0 ? `${k}-x` : `\\dfrac{${k}}{x}`;
const at = (form: number, k: number, x: number | string) =>
  form === 0 ? `${k}-${x}` : `\\dfrac{${k}}{${x}}`;
const opTex = (form: number, xs: readonly number[]) =>
  xs.join(form === 0 ? "\\times " : "+");

export const closurePairsMinimal = spec<A>({
  key: "closure-pairs-minimal",
  format: "서술형",
  // 짝 하나를 계산하면 끝난다 — 응용(심화 검토 12)
  difficulty: "응용",
  title: "규칙으로 닫힌 집합에서 스스로 짝인 원소",
  ability: "reasoning",
  plan: "주어진 원소마다 규칙을 써서 짝을 구하고, 짝이 자기 자신인 원소는 한 원소로 본다.",
  why: "원소마다 규칙을 써 보아 짝을 더하고, 규칙을 써도 자기 자신이 되는 원소는 한 번만 세어야 한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "C",
  prompt: [
    "자연수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $@\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 곱을 구하고, 그 과정을 서술하시오.",
    "자연수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $@\\in A$\n(나) $x\\in A$이면 $@\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "k−x: k 는 6 ~ 16 의 짝수, v 는 1 ~ k−1(k/2 아님), 곱 300 이하 · k/x: k 는 16 · 36 · 64 · 100 · 144, v 는 k 의 약수(√k 아님)",
    when: "주어진 두 원소 가운데 하나는 스스로 짝이고 다른 하나는 짝이 새 원소다. 줄마다의 오류 넷이 서로 다르고 정답과 다르다.",
    branch: "k−x 의 곱 / k/x 의 합",
    load: "원소 셋",
    each: () => {
      const out: A[] = [];
      const sq = [36, 16, 100, 64, 144];
      for (let i = 0; i < 6; i += 1) {
        const k0 = [10, 8, 12, 14, 6, 16][i]!;
        for (let v = 1; v < k0; v += 1) if (2 * v !== k0) out.push([0, k0, v]);
        const k1 = sq[i % sq.length]!;
        if (i < sq.length)
          for (const v of divisors(k1)) if (v * v !== k1) out.push([1, k1, v]);
      }
      return out;
    },
    test: (form, k, v) => {
      const { total } = valuesH6(form, k, v);
      return (
        (form === 0 && total > 300 && "곱이 큼") ||
        (form === 1 && total > 120 && "합이 큼")
      );
    },
    audit: (form, k, v) => {
      const { total, errors } = valuesH6(form, k, v);
      const vs = Object.values(errors);
      return (
        (vs.some((x) => x === total) && "오류의 값이 정답과 같음") ||
        (new Set(vs).size !== vs.length && "오류의 값이 서로 같음")
      );
    },
    count: 10,
    // v 와 그 짝은 같은 집합을 만든다(맞바꿈) — 작은 쪽으로. 원소 셋을 모두 g 배 한 것은 같은 문항이다(k−x 는 k 를 g 배,
    // k/x 는 k 를 g² 배) — 세 원소의 최대공약수로 나눈다
    // k−x 는 평행이동도 같은 문항이다 — {3, 4, 5} 와 {4, 5, 6}(심화 검토 9 — 146 · 152). 가운데와의 거리로 둘째 열쇠를 둔다
    twin: (form, k, v) => {
      const xs = [selfOf(form, k), v, pairOf(form, k, v)];
      const g = xs.reduce((a, b) => gcd(a, b));
      const scaled = `${form},${xs[0]! / g},${Math.min(xs[1]!, xs[2]!) / g}`;
      return form === 0 ? [scaled, `0,d${Math.abs(v - k / 2)}`] : [scaled];
    },
    same: (form, k, v) => [
      `selfpair:${form}|${k}|${Math.min(v, pairOf(form, k, v))}`,
    ],
    // 묶음 C 에 더하는 판단은 «스스로 짝인 원소는 한 원소» — 빼면 그 원소를 둘로 센다
    drop: (form, k, v) => `$${valuesH6(form, k, v).errors.selfTwice}$`,
  },
  make(form, k, v) {
    const { u, w, total, errors: e } = valuesH6(form, k, v);
    const given = [u, v].sort((a, b) => a - b);
    const name = form === 0 ? "곱" : "합";
    const all = [u, v, w].sort((a, b) => a - b);
    return {
      branch: form === 0 ? "k−x 의 곱" : "k/x 의 합",
      form,
      slots: [given[0]!, given[1]!, ruleTex(form, k)],
      answer: `$${total}$`,
      steps: [
        [
          `$${v}\\in A$이므로 $${at(form, k, v)}=${w}$에서 $${w}\\in A$이다.`,
          `$${v}$에 규칙을 썼으나 그 값의 계산이 틀렸다.`,
          `$${v}$와 짝이 되는 수를 $y$라 하고 $y=${at(form, k, v)}$를 풀어도 된다.`,
          `$${v}$에 규칙을 쓰지 않아 $${w}$를 빠뜨렸다(답 $${e.noPair}$).`,
        ],
        [
          `$${u}\\in A$이면 $${at(form, k, u)}=${u}$이므로 $${u}$의 짝은 자기 자신이고, 원소 하나로 센다.`,
          `$${u}$에 규칙을 썼으나 짝이 자기 자신인지의 판단이 없거나 틀렸다.`,
          `$x=${at(form, k, "x")}$를 풀어 스스로 짝인 수가 $${u}$뿐임을 보여도 된다.`,
          `$${u}$를 짝 둘로 보아 두 번 셌다(답 $${e.selfTwice}$).`,
        ],
        [
          `$${w}\\in A$에 규칙을 쓰면 $${at(form, k, w)}=${v}$로 다시 $${v}$가 되어 새 원소가 생기지 않는다.`,
          `$${w}$에 규칙을 썼으나 새 원소가 생기지 않는다는 판단이 없거나 틀렸다. 첫 기준에서 짝을 빠뜨려 깎인 답안은 여기서 다시 깎지 않는다.`,
          `$${v}$와 $${w}$가 서로의 짝임을 한 번에 보여도 된다.`,
          `$${w}$에서 되돌아온 $${v}$를 새 원소로 보아 한 번 더 셌다(답 $${e.backAgain}$).`,
        ],
        [
          `따라서 원소가 $${all.join("$, $")}$뿐인 집합 $A$가 조건을 만족시키고, 원소의 개수가 가장 적다.`,
          `원소를 찾았으나 그 집합이 조건을 만족시키는지의 확인이 없거나 틀렸다. 첫 기준에서 짝을 빠뜨려 깎인 답안은 자기가 모은 원소로 확인했는지만 본다. 새 원소가 없다는 확인이 없어 바로 앞 기준에서 깎인 답안은, 여기서는 원소를 모두 모아 $A$를 정했는지만 본다.`,
          `조건 (가), (나)에서 반드시 속하는 원소를 차례로 모은 뒤, 모은 원소에 규칙을 써도 새 원소가 없음을 보이면 된다.`,
          `스스로 짝인 $${u}$를 빠뜨리고 $A$를 정했다(답 $${e.noSelf}$).`,
        ],
        [
          `구하는 ${name}은 $${opTex(form, all)}=${total}$이다.`,
          `원소 셋의 ${name}을 세웠으나 계산이 틀렸다.`,
          `짝인 두 원소의 ${name}을 먼저 구해도 된다.`,
          `${name} 대신 ${form === 0 ? "합" : "곱"}을 구했다(답 $${e.misread}$).`,
        ],
      ],
    };
  },
  check(slots, form) {
    const [p, q] = [int(slots[0]!), int(slots[1]!)];
    const rule = String(slots[2]);
    const k = int(
      form === 0
        ? rule.replace(/-x$/, "")
        : (rule.match(/\{(\d+)\}\{x\}/)?.[1] ?? "x"),
    );
    const f = (x: number) => (form === 0 ? k - x : k / x);
    need(
      p !== q &&
        [p, q].every((x) => x > 0 && Number.isInteger(f(x)) && f(x) > 0),
    );
    // 주어진 원소에서 규칙을 닫힐 때까지 되풀이한다
    const set = new Set([p, q]);
    for (let grew = true; grew;) {
      grew = false;
      for (const x of [...set])
        if (!set.has(f(x))) {
          set.add(f(x));
          grew = true;
        }
    }
    const xs = [...set];
    const self = xs.filter((x) => f(x) === x);
    need(
      xs.length === 3 && self.length === 1,
      "스스로 짝 하나와 짝 하나의 꼴이 아니다",
    );
    const lone = [p, q].find((x) => f(x) !== x)!;
    const total =
      form === 0
        ? xs.reduce((a, b) => a * b, 1)
        : xs.reduce((a, b) => a + b, 0);
    return res(
      total,
      [f(lone)],
      [self[0]!],
      [f(f(lone))],
      [...xs].sort((a, b) => a - b),
      [total],
    );
  },
});
