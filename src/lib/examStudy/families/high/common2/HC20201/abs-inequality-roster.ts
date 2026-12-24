/**
 * HC20201 M4 — A={x ∣ |x−a|+|x−b| ≤ k (또는 < k), x 는 정수} 의 모든 원소의 합(심화중 단답형 · 공통수학1 절댓값 부등식).
 * 원소의 개수는 HC20202 의 물음이라 합을 묻는다 — 해는 (a+b)/2 를 두고 맞서 합은 개수 × (a+b)/2 이므로 a+b=0 은 뺐고,
 * 원소가 없는 공집합 갈래도 뺐다.
 * a<b 로 x<a · a≤x≤b · x>b 세 구간으로 나누어 푼다. 가운데 구간에서 식의 값은 늘 b−a 라, k 와 b−a 의 크기가 해의
 * 꼴을 정한다: k<b−a(또는 < 꼴에서 k=b−a)이면 A=∅, ≤ 꼴에서 k=b−a 이면 a ≤ x ≤ b 뿐, 그보다 크면
 * (a+b−k)/2 와 (a+b+k)/2 사이(끝이 정수인지 · 등호가 있는지에 따라 끝의 정수가 들고 난다).
 * 같은 문항 열쇠는 이 판단의 꼴이다 — 수만 바꾼 문항을 두지 않는다. 흔한 잘못(가운데 구간만 · 등호를 반대로 · 끝을
 * 바깥으로 올림)은 다른 개수다(`test`).
 */
import { int, need, q, rat, res } from "../../check";
import { spec } from "../../spec";
import { span } from "../sets/core";
import { sumTex } from "../sets/fmt";
import { ABS_CASES, LINEAR_INEQ } from "./pre";

/** [a, b, k, 꼴(0 ≤ · 1 <)] (a<b) */
type A = [number, number, number, number];
const lin = (a: number) => (a > 0 ? `x-${a}` : `x+${-a}`);
const half = (v: number) =>
  v % 2 === 0 ? `${v / 2}` : v > 0 ? `\\dfrac{${v}}{2}` : `-\\dfrac{${-v}}{2}`;
/** 정수해의 범위 [L, R] (없으면 L>R) */
export function rangeM4(
  a: number,
  b: number,
  k: number,
  strict: number,
): [number, number] {
  const [lo, hi] = [(a + b - k) / 2, (a + b + k) / 2];
  if (strict ? k <= b - a : k < b - a) return [1, 0];
  return strict
    ? [Math.floor(lo) + 1, Math.ceil(hi) - 1]
    : [Math.ceil(lo), Math.floor(hi)];
}
export const countM4 = (a: number, b: number, k: number, strict: number) => {
  const [l, r] = rangeM4(a, b, k, strict);
  return Math.max(0, r - l + 1);
};
/** 정수해의 합 */
export const sumM4 = (a: number, b: number, k: number, strict: number) => {
  const [l, r] = rangeM4(a, b, k, strict);
  return r < l ? 0 : ((l + r) * (r - l + 1)) / 2;
};
/** 판단의 꼴(같은 문항 열쇠 · 갈래) */
export function shapeM4(
  a: number,
  b: number,
  k: number,
  strict: number,
): string {
  const w = b - a;
  if (k < w) return "공집합(k<b−a)";
  if (k === w) return strict ? "공집합(< 이고 k=b−a)" : "가운데 구간뿐(k=b−a)";
  return (a + b + k) % 2
    ? "끝이 정수가 아님"
    : strict
      ? "끝이 정수 · 등호 없음"
      : "끝이 정수 · 등호 있음";
}
export function slipsM4(a: number, b: number, k: number, strict: number) {
  const n = countM4(a, b, k, strict);
  const odd = (a + b + k) % 2 !== 0;
  // 등호는 끝이 정수일 때만 답을 가른다(끝이 정수가 아니거나 k<b−a 이면 두 꼴의 답이 같다 — 잘못이 아니다)
  const out: Record<string, number> = {
    ...(!odd && k >= b - a
      ? { "등호를 반대로 보아도 같음": countM4(a, b, k, 1 - strict) }
      : {}),
    ...(odd && k > b - a ? { "끝을 바깥으로 올려도 같음": n + 2 } : {}),
  };
  // k=b−a 인 ≤ 꼴은 가운데 구간이 곧 답이다 — 그때만 «가운데 구간만»을 잘못으로 세지 않는다
  if (!(k === b - a && !strict)) out["가운데 구간만 보아도 같음"] = b - a + 1;
  return out;
}

export const absInequalityRoster = spec<A>({
  key: "abs-inequality-roster",
  format: "단답형",
  difficulty: "심화중",
  title: "절댓값이 둘인 부등식의 정수해의 집합",
  ability: "reasoning",
  plan: "절댓값 안이 0 이 되는 두 수로 구간을 셋으로 나누어 부등식을 풀고, 해를 합쳐 정수를 센다.",
  why: "구간마다 절댓값을 풀어 해를 구하고 그 구간과 견주어야 하며, 해가 없으면 공집합임을, 끝이 정수인지와 등호가 있는지를 판단해야 한다.",
  concepts: [3, 4],
  pre: [ABS_CASES, LINEAR_INEQ],
  prompt: [
    "집합 $A=\\{x\\mid |@|+|@|\\le @,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하시오.",
    "집합 $A=\\{x\\mid |@|+|@|< @,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "a 는 −4 ~ 3(0 아님), b−a 는 2 ~ 7(b 는 0 아님), k 는 1 ~ 13, 부등호는 ≤ · <",
    when: "흔한 잘못(가운데 구간만 · 등호를 반대로 · 끝을 바깥으로 올림)의 개수가 정답과 다르다. 원소는 열다섯 이하.",
    branch: "공집합 / 가운데 구간뿐 / 끝이 정수 / 끝이 정수가 아님",
    load: "구간 셋",
    each: () => {
      const out: A[] = [];
      for (const w of [3, 4, 5, 2, 6, 7])
        for (const a of [-2, 1, -3, 2, -1, 3, -4])
          for (let k = 1; k <= 13; k += 1)
            for (const f of [0, 1]) out.push([a, a + w, k, f]);
      return out;
    },
    test: (a, b, k, f) => {
      const n = countM4(a, b, k, f);
      const s = sumM4(a, b, k, f);
      return (
        (n > 15 && "원소가 많음") ||
        (b === 0 && "절댓값 안이 x") ||
        (n === 0 && "공집합(원소의 합을 묻지 않는다)") ||
        (a + b === 0 && "합이 늘 0") ||
        // 개수가 다르면 합도 다르다(정수해는 (a+b)/2 를 두고 맞선다 — 합은 개수 × (a+b)/2)
        Object.entries(slipsM4(a, b, k, f)).find(([, v]) => v === n)?.[0] ||
        ([Math.abs(a), Math.abs(b), k].includes(Math.abs(s)) &&
          "답이 발문의 수") ||
        false
      );
    },
    count: 10,
    // 판단의 꼴이 같으면 수만 바꾼 같은 문항이다(평행이동 · 대칭 · 폭)
    twin: (a, b, k, f) => shapeM4(a, b, k, f),
    same: (a, b, k, f) => [`absineq:${b - a}|${k}|${f}`],
  },
  make(a, b, k, f) {
    const [l, r] = rangeM4(a, b, k, f);
    const n = countM4(a, b, k, f);
    const s = sumM4(a, b, k, f);
    const w = b - a;
    const empty = n === 0;
    const odd = (a + b + k) % 2 !== 0;
    const rel = f ? "<" : "\\le ";
    const [ge, le] = f ? [">", "<"] : ["\\ge ", "\\le "];
    const down = (c: number) => `${c}-x`;
    const midOk = f ? w < k : w <= k;
    const shape = shapeM4(a, b, k, f);
    const steps = [
      `$x<${a}$일 때 $(${down(a)})+(${down(b)})${rel}${k}$에서 $x${ge}${half(a + b - k)}$이다.${
        !midOk
          ? ` 이 범위는 $x<${a}$와 겹치지 않으므로 이 구간에는 해가 없다.`
          : ""
      }`,
      `$${a}\\le x\\le ${b}$일 때 $(${lin(a)})+(${down(b)})=${w}$${
        midOk
          ? `이고 $${w}${rel}${k}$이므로 이 구간의 수는 모두 해이다.`
          : w === k
            ? `으로 $${k}$와 같아 $${k}$보다 작지 않으므로 이 구간에는 해가 없다.`
            : `이고 $${w}>${k}$이므로 이 구간에는 해가 없다.`
      }`,
      `$x>${b}$일 때 $(${lin(a)})+(${lin(b)})${rel}${k}$에서 $x${le}${half(a + b + k)}$이다.${
        !midOk
          ? ` 이 범위는 $x>${b}$와 겹치지 않으므로 이 구간에도 해가 없다.`
          : ""
      }`,
      empty
        ? `따라서 부등식을 만족시키는 실수 $x$가 없으므로 $A=\\varnothing$이고, 원소의 개수는 $0$이다.`
        : `세 경우를 합치면 해는 $${half(a + b - k)}${le}x${le}${half(a + b + k)}$이고${
            odd
              ? `, 양 끝이 정수가 아니므로`
              : f && k > w
                ? `, 등호가 없어 양 끝은 들지 않으므로`
                : ""
          } 정수 $x$는 $${l}$부터 $${r}$까지이다. 따라서 $A$의 모든 원소의 합은 $${sumTex(span(l, r))}=${s}$이다.`,
    ];
    return {
      branch: shape.startsWith("공집합")
        ? "공집합"
        : shape.startsWith("가운데")
          ? "가운데 구간뿐"
          : shape.startsWith("끝이 정수가")
            ? "끝이 정수가 아님"
            : "끝이 정수",
      form: f,
      slots: [lin(a), lin(b), k],
      answer: `$${s}$`,
      steps,
    };
  },
  check(slots, form) {
    const at = (t: unknown) => {
      const m = String(t)
        .replace(/\s/g, "")
        .match(/^x([+-]\d+)$/);
      need(!!m, "절댓값 안의 식을 읽지 못했다");
      return -Number(m![1]);
    };
    const [a, b, k] = [at(slots[0]), at(slots[1]), int(slots[2]!)];
    need(a < b && k > 0);
    // 정수 x 를 하나씩 넣어 본다(구간을 나누지 않는다)
    const ok = (x: number) => {
      const v = Math.abs(x - a) + Math.abs(x - b);
      return form ? v < k : v <= k;
    };
    const xs = Array.from({ length: 201 }, (_, i) => i - 100).filter(ok);
    need(xs.length > 0, "정수해가 없다");
    const total = xs.reduce((u, v) => u + v, 0);
    // 해설의 중간값: 두 바깥 구간의 끝 · 가운데 구간의 값 · 합
    return res(
      total,
      [rat(q(a + b - k, 2))],
      [b - a],
      [rat(q(a + b + k, 2))],
      [total],
    );
  },
});
