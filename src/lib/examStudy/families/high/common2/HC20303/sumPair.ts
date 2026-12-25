/**
 * 응용 · 서술형 (통합 — HC10301 합 · 곱의 법칙 · HC10302 순열) — f(1)+f(2)=s 인 함수(일대일함수)의 개수.
 * 결정적인 판단(둘): f(1), f(2)의 값의 짝은 차례가 있는 짝이고 두 값이 모두 Y 의 원소여야 하며(일대일함수이면 같은 두
 * 값의 짝은 뺀다), 나머지 원소의 값의 수를 곱의 법칙으로 곱한다(일대일함수이면 남은 값의 순열).
 * 갈래는 s 의 홀짝이다 — s 가 짝수이면 같은 두 값의 짝 (s/2, s/2)가 있어 함수는 넣고 일대일함수는 뺀다.
 * 흔한 오류(채점 줄마다 끝까지 풀어 audit 이 맞춘다): 맞바꾼 짝을 하나로 셈 · 같은 두 값의 짝을 잘못 넣고 뺌 ·
 * 나머지 원소를 아무 값에나 보냄(일대일함수) · 나머지 원소를 더함 · 두 수를 더함.
 */
import { n as num, need, res } from "../../check";

/** 수 뒤의 조사 — 끝자리를 읽은 소리에 받침이 있으면 «이» · «을» */
const hard = (v: number) => [0, 1, 3, 6, 7, 8].includes(Math.abs(v) % 10);
const ga = (v: number) => (hard(v) ? "이" : "가");
const eul = (v: number) => (hard(v) ? "을" : "를");
import { spec, type Marked } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  P,
  countFunctions,
  natural,
  oneToOne,
  pEq,
  pairText,
  steady,
  upTo,
} from "./kit";

const SUM = "h1-03-01-c1";
const PRODUCT = "h1-03-01-c2";
const PERM = "h1-03-02-c1";

const KIND = ["함수", "일대일함수"] as const;
/** X 의 원소 수 n, Y 의 원소 수 m, 합 s, 꼴(0 함수 · 1 일대일함수) */
type A = [n: number, m: number, s: number, form: number];
/** 합이 s 인 (f(1), f(2))의 짝. 일대일함수이면 같은 두 값의 짝을 뺀다. */
function pairsOf(m: number, s: number, form: number) {
  const out: [number, number][] = [];
  for (let u = 1; u <= m; u++) {
    const v = s - u;
    if (v >= 1 && v <= m && !(form === 1 && u === v)) out.push([u, v]);
  }
  return out;
}
/** 나머지 n−2 개 원소의 값의 수 */
const restOf = (n: number, m: number, form: number) =>
  form === 0 ? m ** (n - 2) : P(m - 2, n - 2);
function solve(n: number, m: number, s: number, form: number) {
  const pairs = pairsOf(m, s, form);
  const rest = restOf(n, m, form);
  return { pairs, rest, ans: pairs.length * rest };
}
/** 채점 줄마다의 흔한 오류와 그 끝의 답 */
function errorsOf(n: number, m: number, s: number, form: number) {
  const { pairs, rest, ans } = solve(n, m, s, form);
  const half = s % 2 === 0 && s / 2 >= 1 && s / 2 <= m;
  const unordered = pairs.filter(([u, v]) => u <= v).length;
  // 첫 줄: 일대일함수에서 s 가 짝수이면 같은 두 값의 짝을 빼지 않음, 그 밖에는 맞바꾼 짝을 하나로 셈.
  const first =
    form === 1 && half
      ? {
          count: pairs.length + 1,
          text: `$(${s / 2}, ${s / 2})$도 짝으로 넣어 $${pairs.length + 1}$가지로 세고`,
        }
      : {
          count: unordered,
          text: `$(u, v)$와 $(v, u)$를 같은 짝으로 보아 $${unordered}$가지로 세고`,
        };
  // 둘째 줄: 일대일함수이면 나머지 원소를 아무 값에나 보냄, 함수이면 나머지 원소의 값의 수를 곱하지 않고 더함(원소가
  // 하나이면 나머지 원소를 세지 않음).
  const second =
    form === 1
      ? {
          rest: m ** (n - 2),
          text:
            n === 3
              ? `$f(3)$이 $Y$의 어느 원소여도 된다고 보아 $${m}$가지로 세고`
              : `나머지 원소가 $Y$의 어느 원소여도 된다고 보아 $${m}\\times ${m}=${m * m}$가지로 세고`,
        }
      : n === 3
        ? { rest: 1, text: `$f(3)$의 값을 세지 않고` }
        : {
            rest: m + m,
            text: `$f(3)$, $f(4)$의 값의 수를 곱하지 않고 더해 $${m}+${m}=${2 * m}$가지로 세고`,
          };
  return {
    first: { ...first, end: first.count * rest },
    second: { ...second, end: pairs.length * second.rest },
    third: { end: pairs.length + rest },
    ans,
  };
}
function readSlots([nt, mt, st]: readonly string[]) {
  const [n, m, s] = [natural(nt), natural(mt), natural(st)];
  need(n >= 2, "f(1), f(2)가 없다");
  return { n, m, s };
}
function brute(n: number, m: number, s: number, form: number) {
  return countFunctions(
    upTo(n),
    upTo(m),
    (f) => f[0] + f[1] === s && (form === 0 || oneToOne(f)),
  );
}

export const sumPair = spec<A>({
  key: "count-functions-with-value-sum",
  format: "서술형",
  difficulty: "응용",
  title: "두 함숫값의 합이 주어진 함수의 개수",
  ability: "reasoning",
  plan: "f(1)+f(2)=s 를 만족하는 (f(1), f(2))의 짝을 Y 안에서 차례 있게 모두 찾고, 나머지 원소의 값의 수를 곱의 법칙으로 곱한다.",
  why: "f(1), f(2)의 값을 맞바꾸면 다른 함수이고 두 값이 모두 Y 의 원소여야 하며, 일대일함수이면 같은 두 값의 짝과 이미 쓴 값을 빼야 한다.",
  concepts: [3, 2],
  pre: [SUM, PRODUCT, PERM],
  prompt: KIND.map(
    (k) =>
      `$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 ${k} $f$ 가운데 $f(1)+f(2)=@$인 것의 개수를 구하고, 그 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain:
      "X 는 3 · 4 이하의 자연수, Y 는 4 ~ 7 이하의 자연수, s 는 3 ~ 2m−1, 꼴은 함수 · 일대일함수",
    when: "합이 s 인 짝이 셋 이상이다. 채점 줄마다의 흔한 오류를 끝까지 풀면 정답과 다르다. 답 300 이하.",
    branch: "함수 · 일대일함수마다 합이 짝수 / 홀수",
    load: "답 300 이하",
    each: () =>
      spread(
        grid([3, 4], span(4, 7), span(3, 13), [0, 1]).filter(
          ([, m, s]) => s <= 2 * m - 1,
        ),
        "h2-0303-sum-pair",
      ) as A[],
    test: (n, m, s, form) => {
      const { pairs, ans } = solve(n, m, s, form);
      const e = errorsOf(n, m, s, form);
      return (
        (pairs.length < 3 && "짝이 적음") ||
        (ans > 300 && "답이 큼") ||
        ([e.first.end, e.second.end, e.third.end].includes(ans) &&
          "오류의 답이 정답과 같음") ||
        (steady([n, m, s].map(String), (t) => {
          const r = readSlots(t);
          const x = solve(r.n, r.m, r.s, form);
          return `${x.ans}|${x.pairs.length}|${x.rest}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    audit: (n, m, s, form) => {
      // 정답 · 대안(f(1)의 값마다 나누어 더함)을 함수를 모두 늘어놓아 다시 센다. 오류의 끝 답은 정답과 달라야 한다.
      const ans = brute(n, m, s, form);
      const { pairs, rest } = solve(n, m, s, form);
      if (ans !== pairs.length * rest) return `정답을 다시 센 값이 다름 ${ans}`;
      let byFirst = 0;
      for (let u = 1; u <= m; u++)
        byFirst += countFunctions(
          upTo(n),
          upTo(m),
          (f) => f[0] === u && f[0] + f[1] === s && (form === 0 || oneToOne(f)),
        );
      if (byFirst !== ans) return "f(1)의 값마다 더한 값이 다름";
      const e = errorsOf(n, m, s, form);
      // 맞바꾼 짝을 하나로 센 오류: 함수를 늘어놓아 f(1)≤f(2)인 것만 센 값
      const unorderedCount = countFunctions(
        upTo(n),
        upTo(m),
        (f) => f[0] <= f[1] && f[0] + f[1] === s && (form === 0 || oneToOne(f)),
      );
      if (!(form === 1 && s % 2 === 0) && e.first.end !== unorderedCount)
        return `첫 오류의 끝 답이 다름 ${e.first.end} / ${unorderedCount}`;
      if (form === 1 && s % 2 === 0 && s / 2 <= m) {
        // 같은 두 값의 짝을 넣은 오류: 나머지는 일대일로 두고 (s/2, s/2)를 더한 수
        const withHalf =
          ans + countFunctions(upTo(n - 2), upTo(m - 2), oneToOne);
        if (e.first.end !== withHalf)
          return "같은 두 값의 짝을 넣은 끝 답이 다름";
      }
      if ([e.first.end, e.second.end, e.third.end].includes(ans))
        return "오류의 답이 정답과 같음";
      return false;
    },
    twin: (n, m, s, form) => `${n}|${m}|${s}|${form}`,
    // u → m+1−u 로 Y 를 뒤집으면 합 s 가 2(m+1)−s 로 바뀐다. 둘은 같은 문항이다.
    same: (n, m, s, form) => [
      `h2f3:sum:${form}|${n}|${m}|${Math.min(s, 2 * (m + 1) - s)}`,
    ],
    count: 10,
  },
  make(n, m, s, form) {
    const { pairs, rest, ans } = solve(n, m, s, form);
    const e = errorsOf(n, m, s, form);
    const lo = Math.max(1, s - m),
      hi = Math.min(m, s - 1);
    const half = s % 2 === 0 && s / 2 <= m;
    const firsts = upTo(m).filter((u) => u >= lo && u <= hi);
    const kind = KIND[form];
    const free = upTo(n).slice(2);
    const freeNames = free.map((i) => `$f(${i})$`).join(", ");
    const restLine =
      form === 0
        ? n === 3
          ? `$f(3)$은 조건이 없으므로 $Y$의 원소 $${m}$개 가운데 어느 것이어도 되어 $${m}$가지이다.`
          : `$f(3)$, $f(4)$는 조건이 없으므로 각각 $Y$의 원소 $${m}$개 가운데 어느 것이어도 되어 $${m}\\times ${m}=${rest}$가지이다.`
        : n === 3
          ? `$f$는 일대일함수이므로 $f(3)$은 $f(1)$, $f(2)$의 값과 달라야 하여 남은 $${m - 2}$개 가운데 하나로 $${m - 2}$가지이다.`
          : `$f$는 일대일함수이므로 $f(3)$, $f(4)$는 $f(1)$, $f(2)$의 값과 다르고 서로도 달라야 하여, 남은 $${m - 2}$개 가운데 $2$개를 차례로 놓는 $${pEq(m - 2, 2)}$가지이다.`;
    const restPoints = n === 3 ? 1 : 2;
    const pairLine: Marked = [
      `$f(1)+f(2)=${s}$이고 $f(1)$, $f(2)$는 $Y$의 원소이므로 $(f(1), f(2))$는 $${pairText(
        form === 1 && half ? pairsOf(m, s, 0) : pairs,
      )}$${
        form === 1 && half
          ? `이 될 수 있다. 이 가운데 $(${s / 2}, ${s / 2})$는 $f(1)=f(2)$여서 일대일함수가 아니므로 빼면 $${pairs.length}$가지이다.`
          : `의 $${pairs.length}$가지이다. 값을 맞바꾼 짝은 서로 다른 함수이다.`
      }`,
      // 흔한 오류(맞바꾼 짝을 하나로 셈 · 같은 두 값의 짝을 넣음)가 이 조건에 든다(HC20303 검토 앞-7 · 뒤-3).
      `합이 $${s}$인 $(f(1), f(2))$의 짝을 찾았으나, 값을 맞바꾼 짝을 하나로 세는 등 짝을 일부만 찾았거나 $Y$ 밖의 값이 든 짝 또는 조건에 맞지 않는 짝${form === 1 && half ? `(같은 두 값의 짝 $(${s / 2}, ${s / 2})$ 등)` : ""}을 넣었다.`,
      `$f(1)$의 값을 정하면 $f(2)=${s}-f(1)$이 하나로 정해지므로, $1\\le ${s}-f(1)\\le ${m}$인 $f(1)$의 값 ${firsts
        .map((u) => `$${u}$`)
        .join(", ")}${
        // 재검토 HC20303b-4: «3을 뺀 것의 개수» 는 까닭이 없다 — 빼는 값이 왜 빠지는지를 적는다
        form === 1 && half
          ? ` 가운데, $f(2)$도 $${s / 2}$${ga(s / 2)} 되어 일대일함수가 아닌 $${s / 2}$${eul(s / 2)} 제외하고 개수를 세어도 된다.`
          : "의 개수를 세어도 된다."
      }`,
      `${e.first.text} 끝까지 풀어 $${e.first.end}$를 얻었다.`,
      undefined,
      {
        points: 3,
        evidence: `합이 $${s}$인 $(f(1), f(2))$의 짝을 차례 있게 모두 늘어놓은 줄${form === 1 && half ? `과 $(${s / 2}, ${s / 2})$를 빼는 까닭` : ""}`,
      },
    ];
    const restMark: Marked = [
      restLine,
      form === 0
        ? `$f(3)$의 값이 $${m}$가지임을 밝혔으나 $f(4)$의 값의 수를 빠뜨렸다.`
        : `나머지 원소가 $f(1)$, $f(2)$의 값과 달라야 함을 밝혔으나 $f(3)$과 $f(4)$도 서로 달라야 함을 빠뜨렸다.`,
      form === 0
        ? n === 3
          ? `$Y$의 원소마다 $f(3)$이 그 값인 경우가 하나씩 있으므로 $Y$의 원소의 개수 $${m}$으로 구해도 된다.`
          : `$(f(3), f(4))$를 $Y$의 원소의 순서쌍으로 보아 그 개수 $${m}^2=${rest}$로 구해도 된다.`
        : n === 3
          ? `$Y$의 원소 $${m}$개 가운데 $f(1)$, $f(2)$에 쓴 두 값을 빼고 남은 값의 수 $${m}-2=${m - 2}$로 구해도 된다.`
          : `$f(3)$을 먼저 남은 $${m - 2}$개 가운데에서 정하고 $f(4)$를 나머지 $${m - 3}$개 가운데에서 정하여 $${m - 2}\\times ${m - 3}=${rest}$로 구해도 된다.`,
      `${e.second.text} 끝까지 풀어 $${e.second.end}$를 얻었다.`,
      undefined,
      {
        points: restPoints,
        evidence:
          form === 0
            ? `나머지 원소 ${freeNames}의 값의 수`
            : `나머지 원소가 쓴 값을 피해 서로 다른 값으로 가는 수`,
      },
    ];
    return {
      branch: `${kind} · ${s % 2 === 0 ? "합이 짝수" : "합이 홀수"}`,
      form,
      slots: [n, m, s].map(String),
      answer: `$${ans}$`,
      steps: [
        `$f(1)+f(2)=${s}$를 만족하는 $f(1)$, $f(2)$의 값의 짝을 먼저 찾고, 나머지 원소 ${freeNames}의 값의 수를 곱한다.`,
        pairLine,
        `$f(1)$, $f(2)$의 값을 어느 짝으로 정해도 나머지 원소 ${freeNames}의 값은 ${
          form === 0
            ? "합의 조건과 관계없이 정할 수 있다."
            : "$f(1)$, $f(2)$에 쓴 두 값만 피하면 되므로, 그 수는 짝마다 같다."
        }`,
        restMark,
        [
          `곱의 법칙에 따라 구하는 ${kind}의 개수는 $${pairs.length}\\times ${rest}=${ans}$이다.`,
          `짝의 수와 나머지 원소의 값의 수를 구했으나 곱하지 않았다.`,
          `$f(1)$의 값마다 경우를 나누면 경우마다 ${kind}가 $${rest}$개씩이므로, $${pairs.length}$개의 경우를 모두 더해 $${ans}$를 구해도 된다.`,
          `짝의 수와 나머지 원소의 값의 수를 더해 $${pairs.length}+${rest}=${e.third.end}$를 얻었다.`,
          undefined,
          { points: 1, evidence: `곱의 법칙으로 두 수를 곱한 식` },
        ],
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 X, Y 의 크기와 합으로 함수를 모두 늘어놓아 센다. 채점 줄마다의 중간값: 짝의 수 · 나머지 원소의 값의 수 · 답.
    const { n, m, s } = readSlots(slots.map(String));
    const all = brute(n, m, s, form);
    const pairs = countFunctions(
      upTo(2),
      upTo(m),
      (f) => f[0] + f[1] === s && (form === 0 || f[0] !== f[1]),
    );
    const rest = countFunctions(
      upTo(n - 2),
      upTo(form === 0 ? m : m - 2),
      (f) => form === 0 || oneToOne(f),
    );
    return res(num(all), [num(pairs)], [num(rest)], [num(all)]);
  },
});
