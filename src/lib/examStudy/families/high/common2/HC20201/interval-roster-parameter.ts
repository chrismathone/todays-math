/**
 * HC20201 T5 — A={x ∣ x²−(a+k)x+ka ≤ 0 (또는 <0), x 는 정수} 의 원소의 합이 S 일 때 정수 a(심화상 서술형 ·
 * 공통수학1 이차부등식 HC10226 통합).
 * (x−k)(x−a) ≤ 0 이므로 a 와 k 의 크기로 세 경우: a>k 이면 k 부터 a 까지, a=k 이면 {k}, a<k 이면 a 부터 k 까지의 정수.
 * a<k 이면 0 을 사이에 둔 음수와 양수가 지워져, 합이 S 인 a 는 양수 b 와 짝 1−b(< 이면 −1−b) 둘이 나온다.
 * 주어진 S 는 a>k 와 a<k 의 두 쪽 모두에서 답이 나오는 값만 둔다. 줄마다의 흔한 오류(a=k 도 넣음 · 끝의 원소를 빠뜨림 ·
 * 양수 a 를 빠뜨림 · 음수 a 를 빠뜨림 · a>k 의 답을 합에서 빠뜨림)를 끝까지 이어 간 값이 정답과 다르다(`audit`).
 * a=k 인 경우는 어느 문항에서도 답에 들지 않는다(빠뜨린 답안은 기준 1 의 부분 점수).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { span, sum } from "../sets/core";
import { sumTex } from "../sets/fmt";
import { QUAD_INEQ } from "./pre";

/** [k, S, f(0 은 ≤, 1 은 <)] */
type A = [number, number, number];
const RANGE = span(-120, 120);
/** a 에 대한 A 의 원소 — 끝점을 넣을지는 strict */
export function rosterT5(k: number, a: number, strict: boolean): number[] {
  const [lo, hi] = [Math.min(a, k), Math.max(a, k)];
  return span(lo, hi).filter((x) => !strict || (x !== lo && x !== hi));
}
export function valuesT5(k: number, s: number, f: number) {
  const strict = f === 1;
  const right = RANGE.filter((a) => {
    const xs = rosterT5(k, a, strict);
    return xs.length > 0 && sum(xs) === s;
  });
  const above = right.filter((a) => a > k);
  const below = right.filter((a) => a < k);
  return {
    right,
    above,
    below,
    total: sum(right),
    errors: {
      /** a=k 도 답에 넣음(기준 1) */
      withK: sum(right) + k,
      /** a>k 에서 끝의 원소를 빠뜨려 a 를 하나 크게 봄(기준 2) */
      missEnd: sum(right) + 1,
      missPos: sum(right) - sum(below.filter((a) => a > 0)),
      noNeg: sum(right) - sum(below.filter((a) => a <= 0)),
      /** a>k 의 답을 합에서 빠뜨림(기준 5) */
      missAbove: sum(below),
    },
  };
}
const signTex = (k: number) => (k < 0 ? `+${-k}` : `-${k}`);

export const intervalRosterParameter = spec<A>({
  key: "interval-roster-parameter",
  format: "서술형",
  difficulty: "심화상",
  title: "이차부등식의 정수해의 집합 — 원소의 합으로 매개변수 구하기",
  ability: "reasoning",
  plan: "부등식을 (x−k)(x−a) 꼴로 인수분해하고 a 와 k 의 크기로 경우를 나누어, 경우마다 정수해의 합이 S 가 되는 a 를 구한다.",
  why: "a 와 k 의 크기에 따라 해의 구간이 바뀌는 것을 나누고, a<k 이면 음수와 양수가 지워져 합이 같은 a 가 둘 나오는 것까지 판단해야 한다.",
  concepts: [2, 3],
  pre: [QUAD_INEQ],
  signed: true,
  prompt: [
    "정수 $a$에 대하여 집합 $A=\\{x\\mid x^2-(a+@)x+@\\le 0,\\ x\\text{는 정수}\\}$의 모든 원소의 합이 $@$일 때, 모든 $a$의 값의 합을 구하고, 그 과정을 서술하시오.",
    "정수 $a$에 대하여 집합 $A=\\{x\\mid x^2-(a+@)x+@<0,\\ x\\text{는 정수}\\}$의 모든 원소의 합이 $@$일 때, 모든 $a$의 값의 합을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "k 는 2 ~ 14, S 는 a>k 와 a<k 의 두 쪽에서 모두 답이 나오는 값",
    when: "a>k 의 답이 하나 이상, a<k 의 답이 짝으로 둘 이상. 줄마다의 오류가 서로 다르고 정답과 다르다.",
    branch: "≤(끝점 포함) / <(끝점 제외)",
    load: "경우 셋 · 답 셋 이상",
    each: () => {
      const out: A[] = [];
      for (let k = 2; k <= 14; k += 1)
        for (const f of [0, 1])
          for (let a = k + 1; a <= k + 12; a += 1) {
            const s = sum(rosterT5(k, a, f === 1));
            if (s <= 0) continue;
            const { above, below } = valuesT5(k, s, f);
            // 짝이 0 이면 «음수 a 를 빠뜨림»이 답을 안 바꾼다 — 뺀다
            if (
              above.length &&
              below.some((a) => a > 0) &&
              below.some((a) => a < 0) &&
              !below.includes(0)
            )
              out.push([k, s, f]);
          }
      return out;
    },
    audit: (k, s, f) => {
      const { total, errors } = valuesT5(k, s, f);
      const vs = Object.values(errors);
      return (
        (vs.includes(total) && "오류의 값이 정답과 같음") ||
        (new Set(vs).size !== vs.length && "오류의 값이 서로 같음")
      );
    },
    count: 10,
    twin: (k, s, f) => `${k},${s},${f}`,
    same: (k, s, f) => [`intervalparam:${k}|${s}|${f}`],
  },
  make(k, s, f) {
    const { right, above, below, total, errors: e } = valuesT5(k, s, f);
    const strict = f === 1;
    const rel = strict ? "<" : "\\le";
    const pos = below.filter((a) => a > 0);
    const neg = below.filter((a) => a <= 0);
    const range = (a: number) => {
      const xs = rosterT5(k, a, strict);
      return xs.length <= 4
        ? xs.map((x) => `$${x}$`).join(", ")
        : `$${xs[0]}$, $${xs[1]}$, $\\cdots$, $${xs[xs.length - 1]}$`;
    };
    const up = rosterT5(k, above[0]!, strict);
    const upSum =
      up.length <= 4
        ? sumTex(up)
        : `${up[0]}+${up[1]}+\\cdots+${up[up.length - 1]}`;
    const end = strict ? "a-1" : "a";
    return {
      branch: strict ? "<(끝점 제외)" : "≤(끝점 포함)",
      form: f,
      slots: [k, `${k}a`, s],
      answer: `$${total}$`,
      steps: [
        [
          `$x^2-(a+${k})x+${k}a=(x${signTex(k)})(x-a)${rel}0$이므로 $a$와 $${k}$의 크기에 따라 $a>${k}$, $a=${k}$, $a<${k}$로 나눈다. $a=${k}$이면 ${strict ? "$A$의 원소가 하나도 없으므로" : `$A$의 원소는 $${k}$ 하나이므로`} 합이 $${s}$가 되지 않는다.`,
          `인수분해는 했으나 $a$와 $${k}$의 크기로 경우를 나누지 않았거나, $a=${k}$인 경우를 따지지 않았다.`,
          `이차함수 $y=(x${signTex(k)})(x-a)$의 그래프가 ${strict ? "$x$축보다 아래에 있는" : "$x$축과 만나거나 $x$축보다 아래에 있는"} 범위로 구해도 된다.`,
          `합이 $${s}$인지 보지 않고 $a=${k}$도 답에 넣었다(답 $${e.withK}$).`,
        ],
        [
          `$a>${k}$이면 $A$의 원소는 $${strict ? k + 1 : k}$부터 $${end}$까지의 정수이고, $${upSum}=${s}$이므로 $a=${above.join("$, $a=")}$이다.`,
          `$a>${k}$일 때 정수해의 범위를 세웠으나 합의 계산이 틀렸다.`,
          `$a=${k + 1}$, $${k + 2}$, $\\cdots$를 차례로 넣어 합을 견주어도 된다.`,
          `끝의 원소 $${end}$를 빠뜨려 $a=${above[0]! + 1}$로 보았다(답 $${e.missEnd}$).`,
        ],
        [
          `$a<${k}$이면 $A$의 원소는 ${strict ? `$a$와 $${k}$ 사이의 정수(양 끝 제외)` : `$a$부터 $${k}$까지의 정수`}이다. $a$를 $${k - 1}$부터 하나씩 줄이면 합은 $a$가 $0$ 근처에 이를 때까지 커지다가 그 뒤로는 음수가 더해져 줄어들므로, 합이 $${s}$인 $a$는 커지는 쪽과 줄어드는 쪽에 하나씩뿐이다. 커지는 쪽에서는 $a=${pos.join("$, $a=")}$이면 합이 $${s}$이다. 예를 들어 $a=${pos[0]}$이면 원소는 ${range(pos[0]!)}이다.`,
          `$a<${k}$일 때 정수해의 범위를 세웠으나 합의 계산이 틀렸거나, 값은 찾았으나 그 밖에 없는 까닭이 없다.`,
          `$a=${k - 1}$, $${k - 2}$, $\\cdots$를 차례로 넣어 합을 견주어도 된다.`,
          `$a<${k}$일 때 음수 $a$만 따져 $a=${pos.join("$, $a=")}$를 빠뜨렸다(답 $${e.missPos}$).`,
        ],
        [
          `$a\\le 0$이면 $0$을 사이에 둔 음수와 양수가 지워지므로 $a=${neg.join("$, $a=")}$일 때도 합이 $${s}$이다. 예를 들어 $a=${neg[0]}$이면 원소는 ${range(neg[0]!)}이다.`,
          `음수 $a$를 따져 보았으나 지워지는 원소의 판단이 틀렸다.`,
          `$a$를 $0$, $-1$, $-2$, $\\cdots$로 차례로 넣어 합을 견주어도 된다.`,
          `음수 $a$의 경우를 빠뜨렸다(답 $${e.noNeg}$).`,
        ],
        [
          `따라서 $a$의 값은 $${right.join("$, $")}$이고, 그 합은 $${sumTex(right)}=${total}$이다.`,
          `$a$의 값을 모두 찾았으나 합의 계산이 틀렸다.`,
          `$a<${k}$의 답 ${strict ? "두 개의 합이 $-1$" : "두 개의 합이 $1$"}임을 써서 더해도 된다.`,
          `$a>${k}$의 답 $a=${above.join("$, $a=")}$를 합에서 빠뜨렸다(답 $${e.missAbove}$).`,
        ],
      ],
    };
  },
  check(slots, form) {
    const k = int(slots[0]!);
    const s = int(slots[2]!);
    need(
      String(slots[1]).replace(/\s/g, "") === `${k}a`,
      "상수항이 ka 꼴이 아니다",
    );
    const strict = form === 1;
    // a 를 정수 범위에서 훑어 부등식을 직접 풀어 본다(경우를 나누지 않는다)
    const roster = (a: number) =>
      span(-200, 200).filter(
        (x) => (x - k) * (x - a) < 0 || (!strict && (x - k) * (x - a) === 0),
      );
    const ok = span(-150, 150).filter((a) => {
      const xs = roster(a);
      return xs.length > 0 && sum(xs) === s;
    });
    need(ok.length >= 3);
    const total = sum(ok);
    const big = ok.filter((a) => a > k);
    const pos = ok.filter((a) => a < k && a > 0);
    const neg = ok.filter((a) => a <= 0);
    return res(total, [k], big, pos, neg, [total]);
  },
});
