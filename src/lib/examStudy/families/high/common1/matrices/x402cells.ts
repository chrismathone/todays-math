/**
 * HC10402 행렬의 덧셈, 뺄셈, 실수배 — 확장 판의 새 구조 둘째 묶음(검토 2026-12-24 뒤 · 총괄 기준 «차시 750 안팎»).
 *
 * 공개한 유형과 결정적인 판단이 다른 것만 둔다. 무엇과 견주었는지는 각 구조의 주석과 보고서 §3 의 «결정적인 판단» 칸에 적는다.
 * 문항마다 셈의 길이나 경우가 실제로 갈리는 구조만 열까지 늘리고, 셈이 같은 구조는 다섯에서 멈춘다.
 * - 기본: entry-sum-linearity(서술) · stock-left(객관, 실생활) · average-table(단답, 실생활)
 * - 응용: cyclic-pair-sums(객관) · trend-next-month(서술, 실생활) · integer-entries-divisor(단답, 통합 — 공약수)
 * - 심화하: system-positive-range(서술) · vieta-entries(단답, 통합 — 근과 계수의 관계)
 * - 심화중: equal-entries-t(서술) · abs-scalar-cases(객관, 통합 — 절댓값의 경우 나누기)
 * - 심화상: product-integer-min(객관, 통합 — 이차함수의 축과 정수)
 * 행렬의 곱셈 · 단위행렬 · 거듭제곱은 쓰지 않는다. 검산은 모두 성분을 직접 계산한다.
 */
import {
  coef,
  E,
  eq,
  int,
  matches,
  n,
  need,
  pieceOf,
  put,
  res,
  val,
  type Sum,
} from "../../check";
import type { Graph } from "../../graph";
import { fitJosa, spec, template, type HighSpec } from "../../spec";
import { span } from "../grid";
import { COMMON_DIVISOR, DIVISORS } from "../counting/names";
import { entrywise, readM, showM, solveMats } from "./check";
import {
  comboT,
  frT,
  linT,
  mat,
  row,
  sgn,
  wrap,
  wrongMats,
  wrongs,
  type M,
} from "./kit";
import {
  ABS_EQUATION,
  FACTOR,
  INEQUALITY,
  LINEAR,
  QMAX,
  RANGE_EXTREME,
  SYSTEM,
  VIETA,
} from "./names";
import { digits, gcdAll, mix, seats, signPair, steady } from "./xkit";

const NO_GRAPH: Graph = {
  x: [],
  y: [],
  marks: [],
  hollow: [],
  names: [],
  sides: [],
  bars: 0,
  points: [],
};
/** 발문의 한 칸에서 수 하나를 1 키우거나 부호 하나를 바꾼 글들(`xkit`의 것 · `scripts/qa/high-items/mutations.ts`와 같은 규칙) */
const changed = (slot: string): string[] => [
  ...[...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index! + m[0].length),
  ),
  ...[...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index! + 1),
  ),
];
/**
 * 서술형의 변조 미리 보기: 발문의 수 하나를 바꾸었을 때 답과 «해설에 있어야 하는 중간값»이 모두 그대로면 그 조건을 고르지
 * 않는다(공용 변조 시험과 같은 물음 — `steady`는 답만 보아, 답에 닿지 않지만 중간값에 닿는 수가 있는 서술형을 다 버린다).
 */
export const sturdy = (s: HighSpec) => {
  // 틀 번호를 `signed` 로 넘기지 않는다(8b20506c1 의 `template` 은 인자가 하나였다 — 동작은 그대로).
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p),
  );
  return (...args: readonly unknown[]): string | false => {
    let item;
    try {
      item = s.make(...(args as never[]));
    } catch {
      return false;
    }
    const form = item.form ?? 0;
    const text = item.steps
      .map((st) => (Array.isArray(st) ? st[0] : st))
      .join("\n");
    const answer = fitJosa(item.answer);
    const f = forms[form];
    const read = f.read(f.print(item.slots));
    if (!read) return false;
    for (const [i, slot] of read.entries())
      for (const next of changed(slot)) {
        let again: string[] | undefined;
        try {
          again = f.read(f.print(read.map((v, j) => (i === j ? next : v))));
        } catch {
          continue;
        }
        if (!again) continue;
        try {
          const r = s.check(again, form, [], NO_GRAPH);
          if (
            matches(answer, r.answer) &&
            r.facts.flat().every((x) => pieceOf(text, x))
          )
            return `변조 ${slot} → ${next}에도 답과 중간값이 같다`;
        } catch {
          /* 읽을 수 없는 발문은 거절된 것이다. */
        }
      }
    return false;
  };
};
export const steadyTest = (s: HighSpec) => steady(s);
export const withTest = (
  s: HighSpec,
  extra: (s: HighSpec) => (...a: readonly unknown[]) => string | false,
): HighSpec => {
  const more = extra(s);
  const test = s.more!.test;
  return {
    ...s,
    more: { ...s.more!, test: (...a: never[]) => test?.(...a) || more(...a) },
  };
};

/** 발문의 수 하나를 바꾸어도 답이 그대로인 조건과, 오답에 정답의 부호를 바꾼 값만 든 조건을 고르지 않는다(`x402extra`의 `firm`과 같다). */
const firmTest = (s: HighSpec) => {
  const moved = steady(s);
  const lone = signPair(s);
  return (...a: readonly unknown[]) => lone(...a) || moved(...a);
};

/**
 * 정답이 고른 자리(`seats`가 붙인 마지막 인자 under — 정답보다 작은 보기의 수)에 실제로 놓이는 조건만 고른다. 정답보다 작은
 * (큰) 실제 잘못이 모자라면 정답이 한쪽으로 밀려, 한 유형 안에서 한 번호가 셋 중 하나를 넘는다(시험이 잡았다).
 */
const seatTest =
  (s: HighSpec) =>
  (...a: readonly unknown[]): string | false => {
    let item;
    try {
      item = s.make(...(a as never[]));
    } catch {
      return false;
    }
    const v = Number(item.answer.replace(/\$/g, ""));
    const under = a[a.length - 1] as number;
    const below = (item.wrong ?? [])
      .slice(0, 4)
      .filter(([w]) => Number(w) < v).length;
    return (
      below !== under && `정답이 고른 자리에 놓이지 않음(${below} ≠ ${under})`
    );
  };
const both =
  (
    x: (s: HighSpec) => (...a: readonly unknown[]) => string | false,
    y: (s: HighSpec) => (...a: readonly unknown[]) => string | false,
  ) =>
  (s: HighSpec) => {
    const [p, q] = [x(s), y(s)];
    return (...a: readonly unknown[]) => p(...a) || q(...a);
  };

/** −k~k의 정수 넷으로 만든 2×2 행렬 */
const m2 = (salt: string, t: number, k: number): M => {
  const d = digits(salt, t, 4, 2 * k + 1).map((v) => v - k);
  return [d.slice(0, 2), d.slice(2, 4)];
};
const add3 = (a: M, b: M, k = 1): number[][] =>
  a.map((r, i) => r.map((v, j) => v + k * b[i][j]));
const half = (a: M): number[][] => a.map((r) => r.map((v) => v / 2));
const num = (s: Sum) => {
  const q = val(s);
  return Number(q.n) / Number(q.d);
};
/** 계수와 수의 곱의 항. 계수 ±1은 곱셈 기호 없이 쓴다. */
const timesT = (c: number, v: number, head: boolean) => {
  const body =
    c === 1 || c === -1 ? wrap(v) : `${frT(Math.abs(c))}\\times ${wrap(v)}`;
  return c < 0 ? `-${body}` : head ? body : `+${body}`;
};
/** 계수가 분수일 수 있는 항. 계수 1은 쓰지 않는다. */
const coefT = (c: number, s: string, head: boolean) => {
  const body = c === 1 || c === -1 ? s : `${frT(Math.abs(c))}${s}`;
  return c < 0 ? `-${body}` : head ? body : `+${body}`;
};

/* ── 기본 서술형 ─────────────────────────────────────────────────────── */

/**
 * 공개한 기본 유형(성분의 합 · 실수배의 합 · 식을 간단히 한 뒤 계산)은 모두 행렬을 구해 계산한다. 이 구조는 행렬을 구할 수
 * 없게 «성분의 합»만 주어, 합이 덧셈 · 실수배와 같은 꼴로 계산된다는 성질을 써야 풀린다.
 */
const entrySumLinearity = spec({
  key: "entry-sum-linearity",
  format: "서술형",
  difficulty: "기본",
  title: "합과 차의 성분의 합으로 구하는 실수배의 합의 성분의 합",
  ability: "reasoning",
  plan: "행렬 X의 모든 성분의 합을 S(X)라 하면 S(X+Y)=S(X)+S(Y), S(kX)=kS(X)이므로, 두 등식에서 S(A), S(B)를 구해 S(xA+yB)=xS(A)+yS(B)를 계산한다.",
  why: "행렬의 덧셈과 실수배가 같은 자리의 성분끼리 계산되므로 모든 성분의 합도 같은 꼴로 계산된다는 것을 써서, 두 행렬을 몰라도 답을 구한다.",
  concepts: [1, 3],
  pre: [LINEAR, SYSTEM],
  prompt: `두 $2\\times 2$ 행렬 $A$, $B$에 대하여 행렬 $A+B$의 모든 성분의 합이 $@$이고, 행렬 $A-B$의 모든 성분의 합이 $@$일 때, 행렬 $@$의 모든 성분의 합을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "A+B, A−B의 성분의 합 p, q는 −20~20(0 아님, p+q는 짝수, |p|≠|q|), 계수 x, y는 ±1~4(|x|≠|y|)",
    when: "S(A), S(B)가 0이 아니고, 흔한 오류의 값이 정답과 다르다.",
    branch: "S(A)와 S(B)의 부호가 같음 / 다름 × 두 계수의 부호가 같음 / 다름",
    load: "두 수의 연립 한 번과 일차식의 값 하나",
    each: () =>
      mix(
        span(-20, 20).flatMap((p) =>
          span(-20, 20).flatMap((q) =>
            [-4, -3, -2, -1, 1, 2, 3, 4].flatMap((x) =>
              [-4, -3, -2, -1, 1, 2, 3, 4].map(
                (y) => [p, q, x, y] as [number, number, number, number],
              ),
            ),
          ),
        ),
        "entry-sum-linearity",
      ).slice(0, 4000),
    // 검토(2026-12-24 밤): 답이 0이면 «2로 나누지 않은» 잘못을 두 합에 다 해도 답이 0이 되어 정답에 닿았다(24) — 답이 0이 아니고,
    // 흔한 잘못을 끝까지 계산한 값이 모두 정답과 다른 조건만 고른다.
    test: (p: number, q: number, x: number, y: number) => {
      if (
        !p ||
        !q ||
        (p + q) % 2 !== 0 ||
        Math.abs(x) === Math.abs(y) ||
        Math.abs(p) === Math.abs(q)
      )
        return "조건 밖";
      const [sa, sb] = [(p + q) / 2, (p - q) / 2];
      const v = x * sa + y * sb;
      const slips = [
        x * (p + q) + y * (p - q),
        x * (p + q) + y * sb,
        x * sa + y * (p - q),
        x * ((p - q) / 2) + y * ((p + q) / 2),
        y !== 1 ? x * sa + sb : sa + y * sb,
      ];
      return (
        (v === 0 && "답이 0") ||
        (slips.includes(v) && "흔한 잘못이 정답에 닿음")
      );
    },
    // 두 합 · 두 계수를 같은 배로 늘리거나 부호를 함께 바꾼 것, A와 B의 이름을 바꾼 것(q의 부호와 x, y가 바뀐다)은 같은 문항이다.
    twin: (p: number, q: number, x: number, y: number) => {
      const norm = (u: number, w: number) => {
        const g = gcdAll([u, w]);
        const s = u < 0 ? -1 : 1;
        return `${(s * u) / g + 0},${(s * w) / g + 0}`;
      };
      return [
        `${norm(p, q)}|${norm(x, y)}`,
        `${norm(p, -q)}|${norm(y, x)}`,
      ].sort()[0];
    },
    // 셈의 길이가 문항마다 같아(연립 한 번 · 일차식 하나) 다섯에서 멈춘다.
    count: 5,
  },
  make(p: number, q: number, x: number, y: number) {
    need(
      (p + q) % 2 === 0 && Math.abs(p) !== Math.abs(q),
      "S(A), S(B)가 정수가 아니거나 0입니다.",
    );
    const [sa, sb] = [(p + q) / 2, (p - q) / 2];
    const v = x * sa + y * sb;
    const expr = comboT([
      [x, "A"],
      [y, "B"],
    ]);
    // 실수배를 빠뜨린 잘못: 계수가 1이 아닌 쪽의 계수를 빠뜨린다.
    const slip = y !== 1 ? x * sa + sb : sa + y * sb;
    const slipT =
      y !== 1
        ? `$S(${comboT([[y, "B"]])})$를 $S(B)$로 놓아`
        : `$S(${comboT([[x, "A"]])})$를 $S(A)$로 놓아`;
    const [u, w] = [(x + y) / 2, (x - y) / 2];
    const viaT = `${coefT(u, "(A+B)", true)}${coefT(w, "(A-B)", false)}`;
    // 계수가 ±1이면 «1×»를 쓰지 않는다(검토 2차). |x|≠|y|라 두 계수는 0이 아니고, 분수일 수 있다.
    const viaV = `${timesT(u, p, true)}${timesT(w, q, false)}`;
    return {
      branch: `S(A)와 S(B)의 부호가 ${sa * sb > 0 ? "같음" : "다름"}, 두 계수의 부호가 ${x * y > 0 ? "같음" : "다름"}`,
      slots: [p, q, expr],
      answer: `$${v}$`,
      steps: [
        `행렬의 덧셈과 실수배는 같은 자리의 성분끼리 계산하므로, 행렬 $X$의 모든 성분의 합을 $S(X)$라 하면 $S(X+Y)=S(X)+S(Y)$, $S(X-Y)=S(X)-S(Y)$, $S(kX)=kS(X)$이다.`,
        row(
          `$S(A+B)=S(A)+S(B)=${p}$, $S(A-B)=S(A)-S(B)=${q}$이다.`,
          `$S(A)$, $S(B)$에 대한 등식을 하나만 세웠다.`,
          [
            `$A$, $B$의 성분을 문자로 놓고 $A+B$, $A-B$의 성분을 모두 더해도 같은 두 등식을 얻는다. 또 $${expr}$를 $A+B$, $A-B$의 실수배의 합 $u(A+B)+v(A-B)$로 나타내겠다고 놓고 계수의 등식 $u+v=${x}$, $u-v=${y}$를 세워도 된다.`,
            `${p};${q}`,
          ],
          [
            `$S(A-B)$를 $S(B)-S(A)$로 보아 $S(A)-S(B)=${-q}$로 놓았다.`,
            `${p};${-q}`,
          ],
          `${p};${q}`,
        ),
        row(
          `두 등식을 더하면 $2S(A)=${p}${sgn(q)}$이므로 $S(A)=${sa}$이고, 빼면 $2S(B)=${p}${sgn(-q)}$이므로 $S(B)=${sb}$이다.`,
          `두 등식을 연립했으나 $S(A)$, $S(B)$ 가운데 하나를 잘못 구했다.`,
          [
            `$S(B)=${p}-S(A)$를 다른 등식에 넣어 풀어도 $S(A)=${sa}$, $S(B)=${sb}$이다. 또 앞의 계수의 등식을 풀어 $u=${frT(u)}$, $v=${frT(w)}$를 구해도 된다.`,
            `${sa};${sb}`,
          ],
          [
            `두 등식을 더한 뒤 $2$로 나누지 않아 $S(A)=${p + q}$로 놓았다.`,
            `${p + q};${sb}`,
          ],
          `${sa};${sb}`,
        ),
        row(
          `$S(${expr})=${comboT([
            [x, "S(A)"],
            [y, "S(B)"],
          ])}=${timesT(x, sa, true)}${timesT(y, sb, false)}=${v}$이다.`,
          `$S(${expr})$를 $S(A)$, $S(B)$로 나타냈으나 값을 잘못 계산했다.`,
          [
            `$${expr}=${viaT}$이므로 $S(A)$, $S(B)$를 구하지 않고 $${viaV}=${v}$로 구해도 된다.`,
            v,
          ],
          [`${slipT} $${slip}$을 얻었다.`, slip],
          v,
        ),
        `따라서 행렬 $${expr}$의 모든 성분의 합은 $${v}$이다.`,
      ],
    };
  },
  check([p, q, expr]) {
    const [P, Q] = [int(E(String(p))), int(E(String(q)))];
    const m = /^(-?\d*)A([+-]\d*)B$/.exec(String(expr).replace(/\s/g, ""));
    need(!!m, "식을 읽을 수 없습니다.");
    const c = (t: string) =>
      t === "" || t === "+" ? 1 : t === "-" ? -1 : Number(t);
    const [x, y] = [c(m![1]), c(m![2])];
    const S = (X: M) => X.flat().reduce((s, v) => s + v, 0);
    // 조건을 만족시키는 서로 다른 두 쌍 A, B를 만들어 xA+yB의 성분의 합이 같은지 본다(값이 A, B에 따르지 않는다).
    const [sa, sb] = [(P + Q) / 2, (P - Q) / 2];
    const got = [
      [3, 0, 0, 0],
      [1, 1, -1, 2],
    ].map(([u1, u2, u3, w1]) => {
      const A = [
        [u1, u2],
        [u3, sa - u1 - u2 - u3],
      ];
      const B = [
        [w1, 0],
        [0, sb - w1],
      ];
      need(
        S(add3(A, B)) === P && S(add3(A, B, -1)) === Q,
        "조건을 맞추지 못했습니다.",
      );
      return S(
        add3(
          A.map((r) => r.map((v) => x * v)),
          B.map((r) => r.map((v) => y * v)),
        ),
      );
    });
    need(got[0] === got[1], "값이 A, B에 따릅니다.");
    return res(got[0], [P, Q], [sa, sb], [got[0]]);
  },
});

/* ── 응용 객관식 ─────────────────────────────────────────────────────── */

/**
 * 공개한 응용 유형의 연립(두 등식 · 두 행렬)은 한 행렬씩 없앤다. 이 구조는 모르는 행렬이 셋이라 세 등식을 모두 더해
 * A+B+C를 먼저 구하는 짜임을 보아야 한다.
 */
const cyclicPairSums = spec({
  key: "cyclic-pair-sums",
  format: "객관식",
  difficulty: "응용",
  title: "두 개씩 더한 세 행렬에서 한 행렬 되찾기",
  ability: "problem_solving",
  plan: "세 등식을 모두 더해 2(A+B+C)를 구하고, 그 절반에서 B+C를 빼어 A를 구한다.",
  why: "모르는 행렬이 셋이고 등식이 셋이라, 한 행렬씩 없애는 대신 세 등식을 모두 더하는 짜임을 보아야 한다.",
  concepts: [1, 3],
  pre: [SYSTEM],
  prompt: `세 행렬 $A$, $B$, $C$에 대하여 $A+B=@$, $B+C=@$, $C+A=@$일 때, 행렬 $A$는?`,
  args: [],
  more: {
    domain: "A, B, C는 성분이 −4~4인 2×2 행렬",
    when: "흔한 오류의 행렬 넷이 서로 다르고 정답과 다르다.",
    branch: "A의 모든 성분의 합이 양수 / 음수 / 0",
    load: "행렬 셋의 덧셈과 뺄셈, 2로 나누기",
    each: () =>
      span(0, 2999).map(
        (t) =>
          [
            m2("cyclic-pair-sums:A", t, 4),
            m2("cyclic-pair-sums:B", t, 4),
            m2("cyclic-pair-sums:C", t, 4),
          ] as [M, M, M],
      ),
    // B와 C의 이름을 바꾼 것(A+B와 C+A가 맞바뀐다), 부호를 모두 바꾼 것은 같은 문항이다.
    twin: (A: M, B: M, C: M) => {
      const k = (X: M, Y: M, Z: M) => JSON.stringify([X, Y, Z]);
      const neg = (X: M) => X.map((r) => r.map((v) => -v + 0));
      return [
        k(A, B, C),
        k(A, C, B),
        k(neg(A), neg(B), neg(C)),
        k(neg(A), neg(C), neg(B)),
      ].sort()[0];
    },
    // 셈의 길이가 문항마다 같아 다섯에서 멈춘다.
    count: 5,
  },
  make(A: M, B: M, C: M) {
    const P = add3(A, B);
    const Q = add3(B, C);
    const R = add3(C, A);
    const s = A.flat().reduce((u, v) => u + v, 0);
    const all = add3(add3(P, Q), R);
    return {
      branch:
        s > 0
          ? "A의 모든 성분의 합이 양수"
          : s < 0
            ? "A의 모든 성분의 합이 음수"
            : "A의 모든 성분의 합이 0",
      slots: [mat(P), mat(Q), mat(R)],
      answer: `$${mat(A)}$`,
      steps: [
        `세 등식을 모두 더하면 $2(A+B+C)=${mat(all)}$이므로 $A+B+C=${mat(half(all))}$이다.`,
        `$A=(A+B+C)-(B+C)$이므로 $A=${mat(half(all))}-${mat(Q)}=${mat(A)}$이다.`,
      ],
      wrong: wrongMats(A, [
        [B, "$(A+B+C)-(C+A)$를 계산하여 $B$를 구했다."],
        [C, "$(A+B+C)-(A+B)$를 계산하여 $C$를 구했다."],
        [half(all), "세 등식을 더해 $2$로 나눈 $A+B+C$를 그대로 답했다."],
        [
          add3(all, Q, -1),
          "세 등식을 더한 $2(A+B+C)$를 $2$로 나누지 않고 $B+C$를 뺐다.",
        ],
        [
          add3(add3(P, Q, -1), R),
          "$(A+B)-(B+C)+(C+A)$를 계산한 뒤 $2$로 나누지 않았다.",
        ],
      ]),
    };
  },
  check([p, q, r]) {
    const known = {
      P: readM(String(p)),
      Q: readM(String(q)),
      R: readM(String(r)),
    };
    const { A } = solveMats(["A+B=P", "B+C=Q", "C+A=R"], known, [
      "A",
      "B",
      "C",
    ]);
    return res(showM(A));
  },
});

/* ── 심화하 서술형 ───────────────────────────────────────────────────── */

/**
 * 공개한 심화하 서술형(성분의 식에 든 두 상수 · 반영 비율로 합한 성적)은 등식을 세워 값을 구한다. 이 구조는 연립으로
 * 구한 행렬의 성분에 부등식 조건을 걸어, 음수로 나눌 때 부등호의 방향이 바뀌는 것과 끝 값의 포함을 따져야 한다.
 */
const systemPositiveRange = spec({
  key: "system-positive-range",
  format: "서술형",
  difficulty: "심화하",
  title: "두 등식으로 정한 행렬의 성분이 모두 양수일 조건",
  ability: "reasoning",
  plan: "두 등식에서 Y를 없애 X를 A, B로 나타내고, k가 든 두 성분이 양수일 조건을 세운 뒤 음수로 나눌 때 부등호의 방향을 바꾸어 k의 범위를 구하고 정수를 센다.",
  why: "X를 먼저 구해야 조건을 세울 수 있고, k의 계수가 음수인 성분에서 부등호의 방향이 바뀌어 두 조건이 위아래로 k를 막는다는 것을 읽어야 개수가 정해진다.",
  concepts: [1, 3],
  pre: [SYSTEM, INEQUALITY],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 두 행렬 $X$, $Y$가 $X+Y=A$, $X-2Y=B$를 만족시킨다. 행렬 $X$의 성분이 모두 양수가 되도록 하는 정수 $k$의 개수를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "A=(k, a₁₂; m−k, a₂₂)에서 a₁₂, a₂₂는 −6~6, m은 −4~8, B의 성분은 −6~6",
    when: "k가 없는 두 성분의 X 값이 양수이고, k의 범위의 정수가 1개 이상 10개 이하이며, 끝 값 가운데 정수가 있다(끝 값을 넣은 잘못이 개수를 바꾼다).",
    branch: "두 끝 값이 모두 정수 / 아래 끝 값만 정수 / 위 끝 값만 정수",
    load: "행렬의 일차 연립 하나, 일차부등식 둘",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("system-positive-range", t, 7, 13).map((v) => v - 6);
        return [d[0], d[1], d[2] + 2, d[3], d[4], d[5], d[6]] as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ];
      }),
    test: (
      a12: number,
      a22: number,
      m: number,
      b11: number,
      b12: number,
      b21: number,
      b22: number,
    ) => {
      const [lo, hi] = [-b11, 2 * m + b21];
      const count = span(-60, 60).filter(
        (k) => 2 * k > lo && 2 * k < hi,
      ).length;
      return (
        ((2 * a12 + b12 <= 0 || 2 * a22 + b22 <= 0) &&
          "k가 없는 성분이 양수가 아님") ||
        ((count < 1 || count > 10) && "정수의 개수가 맞지 않음") ||
        (lo % 2 !== 0 && hi % 2 !== 0 && "정수인 끝 값이 없음")
      );
    },
    // 범위의 두 끝 값을 같은 정수만큼 옮긴 것(k를 평행이동한 것)은 같은 문항이다 — 범위의 폭과 아래 끝 값의 홀짝을 열쇠로
    // 한다(k가 없는 성분의 값은 판단에 들지 않는다).
    // 검토(2026-12-24 밤): k 를 «상수 − k»로 바꾼 것(범위를 좌우로 뒤집은 것)도 같은 문항이다(76 · 78) — 아래 끝과 위 끝의 홀짝을
    // 맞바꾼 것과 견주어 작은 쪽을 열쇠로 한다.
    twin: (
      a12: number,
      a22: number,
      m: number,
      b11: number,
      b12: number,
      b21: number,
    ) => {
      const W = 2 * m + b21 + b11;
      const lo = ((-b11 % 2) + 2) % 2;
      const hi = (((lo + W) % 2) + 2) % 2;
      return `${W}|${Math.min(lo, hi)}${Math.max(lo, hi)}`;
    },
    count: 10,
  },
  make(
    a12: number,
    a22: number,
    m: number,
    b11: number,
    b12: number,
    b21: number,
    b22: number,
  ) {
    const A = [
      ["k", a12],
      [m === 0 ? "-k" : `${m}-k`, a22],
    ];
    const B = [
      [b11, b12],
      [b21, b22],
    ];
    const [lo, hi] = [-b11, 2 * m + b21];
    need(lo < hi, "범위가 비었습니다.");
    const ks = span(-60, 60).filter((k) => 2 * k > lo && 2 * k < hi);
    const N = ks.length;
    const closed = span(-60, 60).filter(
      (k) => 2 * k >= lo && 2 * k <= hi,
    ).length;
    need(N > 0 && closed !== N, "끝 값에 정수가 없습니다.");
    const [c12, c22] = [2 * a12 + b12, 2 * a22 + b22];
    need(c12 > 0 && c22 > 0, "k가 없는 성분이 양수가 아닙니다.");
    const x11 = b11 ? `2k${sgn(b11)}` : "2k";
    const x21 = hi ? `${hi}-2k` : "-2k";
    const X = [
      [`\\frac{${x11}}{3}`, frT(c12 / 3)],
      [`\\frac{${x21}}{3}`, frT(c22 / 3)],
    ];
    const [loT, hiT] = [frT(lo / 2), frT(hi / 2)];
    const rangeT = `${loT}<k<${hiT}`;
    return {
      branch:
        lo % 2 === 0 && hi % 2 === 0
          ? "두 끝 값이 모두 정수"
          : lo % 2 === 0
            ? "아래 끝 값만 정수"
            : "위 끝 값만 정수",
      slots: [mat(A), mat(B)],
      answer: `$${N}$`,
      steps: [
        `성분이 양수인지 따지려면 먼저 두 등식에서 $Y$를 없애 $X$를 $A$, $B$로 나타내야 한다.`,
        row(
          `첫째 등식의 양변을 $2$배 하여 둘째 등식과 더하면 $3X=2A+B$이므로 $X=\\frac{1}{3}(2A+B)=${mat(X)}$이다. 이때 $X$의 $(1, 2)$ 성분 $x_{12}=${frT(c12 / 3)}$과 $(2, 2)$ 성분 $x_{22}=${frT(c22 / 3)}$는 양수이다.`,
          `$Y$를 없애는 식을 세웠으나 $X$를 $A$, $B$로 바르게 나타내지 못했다.`,
          [
            `두 등식을 빼어 $3Y=A-B$를 구한 뒤 $X=A-Y$에 넣어도 $3X=2A+B$를 얻는다.`,
            "3X=2A+B",
          ],
          [
            `두 등식을 그대로 더해 $2X-Y=A+B$로 놓고 $Y$가 없어졌다고 보아 $2X=A+B$로 구했다.`,
            "2X=A+B",
          ],
          "3X=2A+B",
        ),
        row(
          `$k$가 든 두 성분만 따지면 된다. $(1, 1)$ 성분에서 $${x11}>0$이므로 $k>${loT}$이고, $(2, 1)$ 성분에서 $${x21}>0$, 곧 $-2k>${-hi}$의 양변을 $-2$로 나누면 부등호의 방향이 바뀌어 $k<${hiT}$이다. 따라서 $${rangeT}$이다.`,
          `$k$가 든 두 성분의 부등식을 세웠으나 그 가운데 하나를 풀지 못했다.`,
          [
            `$(2, 1)$ 성분의 부등식에서 $2k$를 오른쪽으로 옮겨 $${hi}>2k$로 풀어도 $k<${hiT}$이다.`,
            rangeT,
          ],
          [
            `$-2k>${-hi}$의 양변을 $-2$로 나눌 때 부등호의 방향을 바꾸지 않아 $k>${hiT}$로 놓았다.`,
            `k>${frT(Math.max(lo, hi) / 2)}`,
          ],
          rangeT,
        ),
        row(
          `$${rangeT}$인 정수 $k$는 ${ks.map((k) => `$${k}$`).join(", ")}이므로 그 개수는 $${N}$이다.`,
          `$k$의 범위를 구했으나 끝 값이 범위에 드는지를 잘못 따져 정수의 개수를 잘못 셌다.`,
          [
            N === 1
              ? `$${rangeT}$에 드는 정수는 $${ks[0]}$ 하나뿐이다.`
              : `$${rangeT}$의 정수는 $${ks[0]}$부터 $${ks[N - 1]}$까지이므로 $${ks[N - 1]}-${wrap(ks[0])}+1=${N}$으로 세어도 된다.`,
            N,
          ],
          [`끝 값의 정수도 범위에 넣어 $${closed}$개로 셌다.`, closed],
          N,
        ),
        `따라서 구하는 정수 $k$의 개수는 $${N}$이다.`,
      ],
    };
  },
  check([a, b]) {
    const B = readM(String(b));
    const A0 = readM(String(a));
    const X = (k: number) =>
      solveMats(
        ["X+Y=A", "X-2Y=B"],
        { A: A0.map((r) => r.map((s) => put(s, "k", k))), B },
        ["X", "Y"],
      ).X;
    let N = 0;
    for (let k = -80; k <= 80; k++)
      if (
        X(k)
          .flat()
          .every((v) => num(v) > 0)
      )
        N++;
    need(N > 0 && N < 60, "개수가 맞지 않습니다.");
    // 끝 값: k가 든 두 성분이 0이 되는 k
    const zero = (i: number) => {
      const [v0, v1] = [num(X(0)[i][0]), num(X(1)[i][0])];
      return n(Math.round((-v0 / (v1 - v0)) * 2), 2);
    };
    return res(
      N,
      [eq("x_{12}", X(0)[0][1]), eq("x_{22}", X(0)[1][1])],
      [zero(0), zero(1)],
      [N],
    );
  },
});

/* ── 심화중 서술형 ───────────────────────────────────────────────────── */

const pairs = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
] as const;
const PLACE = ["(1, 1)", "(1, 2)", "(2, 1)", "(2, 2)"];
/** 성분 a + bt 넷에서 짝마다 같아지는 t(같아지지 않으면 null) */
const meet = (a: readonly number[], b: readonly number[]) =>
  pairs.map(([p, q]) => (b[p] === b[q] ? null : (a[q] - a[p]) / (b[p] - b[q])));

/**
 * 공개한 심화중 유형(가장 큰 성분의 최솟값 · 이차식 성분의 연립 · 곱의 최대 최소)과 확장 판의 «절댓값이 같은 두 성분»은
 * 정해진 두 자리를 견준다. 이 구조는 여섯 짝을 모두 따져야 하고, t의 계수가 같은 짝은 같아지지 않으며, 한 t에서 두 짝이
 * 함께 같아지는 값은 한 번만 세야 한다.
 */
const equalEntriesT = spec({
  key: "equal-entries-t",
  format: "서술형",
  difficulty: "심화중",
  title: "실수배를 더한 행렬에서 서로 같아지는 두 성분",
  ability: "reasoning",
  plan: "A+tB의 네 성분을 t의 일차식으로 쓰고, 두 성분씩 여섯 짝에서 같아지는 t를 구하되 t의 계수가 같은 짝은 버리고, 같은 값은 한 번만 더한다.",
  why: "네 성분 가운데 두 성분을 고르는 여섯 짝을 빠짐없이 따지고, 계수가 같은 짝은 해가 없으며 서로 다른 짝이 같은 t를 낼 수 있다는 것을 읽어야 한다.",
  concepts: [1, 3],
  pre: [LINEAR],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $A+tB$의 네 성분 가운데 서로 같은 두 성분이 있도록 하는 실수 $t$의 값을 모두 더한 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "A의 성분은 −6~6, B의 성분은 −3~3",
    when: "t의 계수가 같은 짝이 꼭 하나(그 짝의 상수항은 다르다)이고, 나머지 다섯 짝의 t가 정수이며, 그 가운데 같은 값이 있고 그 값이 0이 아니다.",
    branch:
      "세 성분이 한 t에서 같아짐 / 서로 다른 두 짝이 한 t에서 같아짐 / 겹친 값이 둘",
    load: "일차방정식 다섯과 겹친 값 가려내기",
    each: () =>
      span(0, 39999).map((t) => {
        const d = digits("equal-entries-t", t, 8, 13);
        return [
          d.slice(0, 4).map((v) => v - 6),
          d.slice(4, 8).map((v) => (v % 7) - 3),
        ] as [number[], number[]];
      }),
    test: (a: number[], b: number[]) => {
      const ts = meet(a, b);
      const flat = ts.filter((v): v is number => v !== null);
      const equalB = pairs.filter(([p, q]) => b[p] === b[q]);
      const dist = [...new Set(flat)];
      return (
        (equalB.length !== 1 && "계수가 같은 짝이 하나가 아님") ||
        (equalB.some(([p, q]) => a[p] === a[q]) && "늘 같은 짝") ||
        (flat.some((v) => !Number.isInteger(v)) && "정수가 아님") ||
        (dist.length === flat.length && "겹친 값이 없음") ||
        (dist.length < 2 && "값이 하나뿐") ||
        (flat
          .filter((v) => flat.indexOf(v) !== flat.lastIndexOf(v))
          .some((v) => v === 0) &&
          "겹친 값이 0") ||
        (b.every((v) => v === 0) && "B가 영행렬") ||
        // 검토(2026-12-24 밤): 기준 1 의 흔한 잘못(계수가 같은 짝에서 «0×t=d» 를 t=d 로 푼다)이 합을 바꾸어야 한다 —
        // 그 d 가 이미 있는 값이면 한 번만 세어 합이 그대로라 거른다.
        (equalB.length === 1 &&
          dist.includes(a[equalB[0][1]] - a[equalB[0][0]]) &&
          "흔한 잘못이 합을 바꾸지 않음")
      );
    },
    // A와 B의 성분을 같은 자리끼리 함께 옮긴 것(전치 · 행이나 열의 맞바꿈), 두 행렬의 부호를 함께 바꾼 것,
    // A에 B의 정수배나 모든 성분에 같은 수를 더한 것은 t의 값이 옮겨질 뿐 같은 문항이다: 같아지는 t의 모임(겹침 포함)을
    // 가장 작은 값에서 잰 것을 열쇠로 한다.
    twin: (a: number[], b: number[]) => {
      const flat = meet(a, b)
        .filter((v): v is number => v !== null)
        .sort((x, y) => x - y);
      return flat.map((v) => v - flat[0]).join(",");
    },
    count: 5,
  },
  make(a: number[], b: number[]) {
    const ts = meet(a, b);
    const A = [a.slice(0, 2), a.slice(2, 4)];
    const B = [b.slice(0, 2), b.slice(2, 4)];
    const entry = (i: number) => {
      if (!b[i]) return `${a[i]}`;
      const tT = b[i] === 1 ? "t" : b[i] === -1 ? "-t" : `${b[i]}t`;
      return a[i] ? `${a[i]}${tT.startsWith("-") ? tT : `+${tT}`}` : tT;
    };
    const S = A.map((r, i) => r.map((_, j) => entry(2 * i + j)));
    const bad = pairs.findIndex(([p, q]) => b[p] === b[q]);
    const [bp, bq] = pairs[bad];
    const flat = ts.filter((v): v is number => v !== null);
    const dist = [...new Set(flat)].sort((x, y) => x - y);
    const total = dist.reduce((s, v) => s + v, 0);
    const dupV = [
      ...new Set(flat.filter((v) => flat.indexOf(v) !== flat.lastIndexOf(v))),
    ];
    const all = flat.reduce((s, v) => s + v, 0);
    const extra = all - total;
    const share = dupV.map((v) => pairs.filter((_, k) => ts[k] === v));
    // 세 성분이 함께 같아지면 그 t를 내는 짝이 셋이다.
    const triple = share.some((g) => g.length === 3);
    const pairT = ([p, q]: readonly number[]) =>
      `$${PLACE[p]}$ 성분과 $${PLACE[q]}$ 성분`;
    const solved = pairs
      .map(([p, q], k) =>
        k === bad
          ? ""
          : `${pairT([p, q])}은 $${S[p >> 1][p & 1]}=${S[q >> 1][q & 1]}$에서 $t=${ts[k]}$`,
      )
      .filter(Boolean);
    const listT = (vs: readonly number[]) => vs.map((v) => `$${v}$`).join(", ");
    // 잘못: 다섯 짝 가운데 한 짝의 이항에서 부호를 바꾸지 않았다.
    const slipK = pairs.findIndex(
      (_, k) => k !== bad && ts[k] !== 0 && !flat.includes(-ts[k]!),
    );
    need(slipK >= 0, "부호를 바꾼 잘못의 값이 따로 서지 않습니다.");
    const keyOf = (vs: readonly number[]) =>
      [...vs].sort((x, y) => x - y).join(",");
    const slipList = pairs.flatMap((_, k) =>
      k === bad ? [] : [k === slipK ? -ts[k]! : ts[k]!],
    );
    return {
      branch: triple
        ? "세 성분이 한 t에서 같아짐"
        : dupV.length > 1
          ? "겹친 값이 둘"
          : "서로 다른 두 짝이 한 t에서 같아짐",
      slots: [mat(A), mat(B)],
      answer: `$${total}$`,
      steps: [
        `$A+tB=${mat(S)}$이다. 네 성분 가운데 두 성분을 고르는 짝은 여섯 가지이다.`,
        row(
          `${pairT([bp, bq])}은 $t$의 계수가 $${b[bp]}$로 같고 상수항이 $${a[bp]}$, $${a[bq]}$로 달라, 어떤 $t$에서도 같아지지 않는다. 따라서 같아질 수 있는 짝은 $6-1=5$가지이다.`,
          `여섯 짝을 따졌으나 ${pairT([bp, bq])}이 같아지지 않는 까닭을 밝히지 못했다.`,
          [
            `두 성분의 차가 $${a[bp] - a[bq]}$로 $t$에 따르지 않고 $0$이 아니므로 같아지지 않는다고 보아도 된다.`,
            5,
          ],
          [
            `${pairT([bp, bq])}의 등식을 정리한 $0\\times t=${a[bq] - a[bp]}$에서 $t$의 계수를 $1$로 보아 $t=${a[bq] - a[bp]}$로 놓고, 여섯 짝이 모두 같아진다고 보아 합에 $${a[bq] - a[bp]}$를 더했다.`,
            6,
          ],
          5,
        ),
        row(
          `${solved.join(", ")}이다.`,
          `같아질 수 있는 다섯 짝의 등식을 세웠으나 그 가운데 $t$의 값을 잘못 구한 것이 있다.`,
          [
            `두 성분의 차를 $0$으로 놓아 짝마다 일차방정식을 풀어도 같은 값을 얻는다.`,
            keyOf(flat),
          ],
          [
            fitJosa(
              `${pairT(pairs[slipK])}의 등식을 $${linT([b[pairs[slipK][0]] - b[pairs[slipK][1]], 0, a[pairs[slipK][0]] - a[pairs[slipK][1]]], "t")}=0$으로 정리한 뒤 상수항 $${a[pairs[slipK][0]] - a[pairs[slipK][1]]}$을 부호를 바꾸지 않고 이항하여 $t=${-ts[slipK]!}$로 구했다.`,
            ),
            keyOf(slipList),
          ],
          keyOf(flat),
        ),
        row(
          // 검토(2026-12-24 밤 · 107): 겹친 값이 둘이면 «…같아지고, …같아지므로 두 값은 각각 한 번만 센다».
          `${dupV.map((v, k) => `$t=${v}$에서는 ${share[k].map(pairT).join(", ")}이 함께 같아지`).join("고, ")}므로 ${dupV.length > 1 ? "두 값은 각각" : "이 값은"} 한 번만 센다. 따라서 $t$의 값은 ${listT(dist)}이고, 그 합은 $${total}$이다.`,
          `$t$의 값을 구했으나 겹친 값을 가려내지 못하고 합을 구했다.`,
          [
            `다섯 값을 모두 더한 $${all}$에서 겹쳐 더한 $${extra}$를 빼어 $${total}$로 구해도 된다.`,
            total,
          ],
          [
            `겹친 값을 짝마다 따로 세어 다섯 값을 모두 더해 $${all}$로 답했다.`,
            all,
          ],
          total,
        ),
        `따라서 구하는 값은 $${total}$이다.`,
      ],
    };
  },
  check([a, b]) {
    const [A, B] = [readM(String(a)), readM(String(b))].map((m) =>
      m.flat().map((s) => int(s)),
    );
    const ts = meet(A, B);
    const flat = ts.filter((v): v is number => v !== null);
    const total = [...new Set(flat)].reduce((s, v) => s + v, 0);
    // 같아지는 t에서 실제로 두 성분이 같은지 본다.
    for (const [k, [p, q]] of pairs.entries())
      if (ts[k] !== null)
        need(
          A[p] + B[p] * ts[k]! === A[q] + B[q] * ts[k]!,
          "같아지지 않습니다.",
        );
    return res(total, [ts.filter((v) => v !== null).length], flat, [total]);
  },
});

/*
 * 심화하 객관식은 비워 둔다. 지어 본 «A+tB의 음수인 성분이 꼭 둘인 정수 t의 개수»(negative-pair-count)는 6천 조건 가운데
 * 변조 미리 보기(성분 하나를 바꾸어도 개수가 같은 조건이 많다)와 실제 잘못의 값 넷을 지나는 것이 둘 · 셋뿐이었고, 정답 번호를
 * 나눌 때 차시의 다른 유형에 따라 0으로 떨어져 뺐다(보고서 §3).
 */

/* ── 심화상 객관식 ───────────────────────────────────────────────────── */

/** 1×2 행렬 kA+B의 두 성분의 곱 f(k) */
const prodAt =
  (a1: number, b1: number, a2: number, b2: number) => (k: number) =>
    (a1 * k + b1) * (a2 * k + b2);
/** f(k)의 축 */
const axisOf = (a1: number, b1: number, a2: number, b2: number) =>
  -(a1 * b2 + a2 * b1) / (2 * a1 * a2);
/** 정수 k에 대한 곱의 최솟값(아래로 볼록) 또는 최댓값(위로 볼록) — 축의 양옆 정수에서 */
const bestAt = (a1: number, b1: number, a2: number, b2: number) => {
  const f = prodAt(a1, b1, a2, b2);
  const v = axisOf(a1, b1, a2, b2);
  const side = [f(Math.floor(v)), f(Math.ceil(v))];
  return a1 * a2 > 0 ? Math.min(...side) : Math.max(...side);
};

/**
 * 통합(이차함수의 최대 · 최소, 중3 · 고1 이차함수): 실수배를 더한 행렬의 두 성분의 곱이 k의 이차식이 되고, k가 정수라
 * 축에 가장 가까운 정수에서 최솟값(아래로 볼록) 또는 최댓값(위로 볼록)을 갖는다. 공개한 심화상 객관식(이차식 성분의 진술 ·
 * 범위가 주어진 제곱의 합의 최솟값)은 성분의 제곱의 합을 다룬다. 이 구조의 결정적인 판단은 «곱의 이차식의 볼록한 방향과
 * 축과 정수 k의 거리»다 — 축이 정수인 조건은 이 판단이 필요 없어 거른다.
 * 최솟값만 물으면 실제 잘못의 값이 모두 정답보다 커서 정답이 늘 ①이었다(시험이 잡았다) — 그래서 위로 볼록한 곱의 최댓값도 묻는다.
 */
const productIntegerMin = spec({
  key: "product-integer-min",
  format: "객관식",
  // 검토(2026-12-24 밤): 곱을 전개해 축 양옆의 정수를 견주면 끝나 심화상에 못 미친다 — 심화하로 옮겼다.
  difficulty: "심화하",
  title: "실수배를 더한 행렬의 두 성분의 곱이 가장 작은(큰) 정수",
  ability: "problem_solving",
  plan: "kA+B의 두 성분을 k의 일차식으로 쓰고, 두 성분의 곱을 k의 이차식으로 정리해 볼록한 방향과 축을 구한 뒤, 축의 양옆 정수에서의 값을 견준다.",
  why: "곱이 이차식이 되는 것을 보고 k^2의 계수의 부호로 최솟값인지 최댓값인지 가린 뒤, 축이 정수가 아니므로 축의 양옆 정수에서의 값을 견주어야 한다.",
  concepts: [1, 3],
  pre: [QMAX, RANGE_EXTREME],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $kA+B$의 두 성분의 곱을 $f(k)$라 하자. 정수 $k$에 대하여 $f(k)$의 @은?`,
  args: [],
  more: {
    domain:
      "A=(a₁ a₂), B=(b₁ b₂)에서 a₁, a₂는 ±1~3, b₁, b₂는 −9~9, 네 수의 공약수는 1. a₁a₂>0이면 최솟값, <0이면 최댓값을 묻는다",
    when: "축이 정수가 아니고, 답이 0이 아니며, 실제 잘못의 값 넷이 서로 다르다.",
    branch:
      "아래로 볼록 / 위로 볼록 × 축이 두 정수의 한가운데 / 아래 정수에 가까움 / 위 정수에 가까움",
    load: "일차식 둘의 곱의 전개, 볼록한 방향, 축, 정수 두 곳의 값 견주기",
    each: () =>
      seats(
        span(0, 7999).map((t) => {
          const d = digits("product-integer-min", t, 5, 19);
          const a1 = (d[0] % 2 ? 1 : -1) * ((d[1] % 3) + 1);
          const a2 = (d[4] % 2 ? 1 : -1) * ((d[2] % 3) + 1);
          return [
            a1,
            d[3] - 9,
            a2,
            digits("product-integer-min:b2", t, 1, 19)[0] - 9,
          ] as [number, number, number, number];
        }),
      ),
    test: (a1: number, b1: number, a2: number, b2: number) => {
      const v = axisOf(a1, b1, a2, b2);
      return (
        (Number.isInteger(v) && "축이 정수") ||
        (gcdAll([a1, b1, a2, b2]) !== 1 && "공약수가 있음") ||
        (bestAt(a1, b1, a2, b2) === 0 && "답이 0") ||
        (Math.abs(v) > 6 && "축이 멀다")
      );
    },
    // k를 정수만큼 옮긴 것, k를 −k로 바꾼 것(뒤집기), f에 수를 곱한 것, 두 성분의 자리를 바꾼 것, 두 행렬의 부호를 함께 바꾼 것은
    // 같은 문항이다(재검토 2026-12-24 밤 — 66 과 62, 63 과 68): f 를 옮기고 뒤집어 축이 0 과 1/2 사이에 오게 한 이차식
    // g(x)=Lx²+Mx+C 의 계수를 최대공약수로 나누고 L 이 양수가 되게 한 것을 열쇠로 한다 — −f 의 최댓값은 f 의 최솟값과 같은
    // 물음이다(재검토가 같다고 한 두 쌍이 바로 −1 배였다).
    twin: (a1: number, b1: number, a2: number, b2: number) => {
      const L = a1 * a2;
      const M = a1 * b2 + a2 * b1;
      const C = b1 * b2;
      const f = (k: number) => L * k * k + M * k + C;
      const v = axisOf(a1, b1, a2, b2);
      const [lo, hi] = [Math.floor(v), Math.ceil(v)];
      const cands = [
        // g(x) = f(x + lo): 축 v − lo
        [v - lo, [L, 2 * L * lo + M, f(lo)]],
        // g(x) = f(hi − x): 축 hi − v
        [hi - v, [L, -(2 * L * hi + M), f(hi)]],
      ] as [number, number[]][];
      const keys = cands
        .filter(([ax]) => ax <= 0.5 + 1e-9)
        .map(([, cs]) => {
          const g = gcdAll(cs.map((x) => Math.abs(x))) * Math.sign(L);
          return cs.map((x) => x / g).join(",");
        })
        .sort();
      return keys[0];
    },
    count: 10,
  },
  make(a1: number, b1: number, a2: number, b2: number, under: number) {
    const f = prodAt(a1, b1, a2, b2);
    const v = axisOf(a1, b1, a2, b2);
    const [lo, hi] = [Math.floor(v), Math.ceil(v)];
    const [flo, fhi] = [f(lo), f(hi)];
    const L = a1 * a2;
    need(L !== 0, "이차식이 아닙니다.");
    const up = L > 0;
    const m = bestAt(a1, b1, a2, b2);
    const near = (up ? flo <= fhi : flo >= fhi) ? lo : hi;
    const far = near === lo ? hi : lo;
    const Mc = a1 * b2 + a2 * b1;
    const C0 = b1 * b2;
    const fr = v - lo;
    const e1 = linT([a1, 0, b1], "k", "s");
    const e2 = linT([a2, 0, b2], "k", "s");
    const quad =
      linT([L, 0, 0], "k^2", "s") +
      (Mc ? linT([Mc, 0, 0], "k", "s").replace(/^(?!-)/, "+") : "") +
      (C0 ? sgn(C0) : "");
    const quarter = Math.abs(fr - 0.5) < 1e-9;
    const word = up ? "최솟값" : "최댓값";
    /** 잘못 구한 축 x 에 가까운 정수(한가운데이면 둘)에서의 값 가운데 묻는 쪽 */
    const nearBest = (x: number, how: string): [number, string] => {
      const near = [...new Set([Math.floor(x), Math.ceil(x)])].filter(
        (k) =>
          Math.abs(k - x) === Math.min(x - Math.floor(x), Math.ceil(x) - x),
      );
      const vals = near.map(f);
      const w = up ? Math.min(...vals) : Math.max(...vals);
      return [
        w,
        near.length === 2
          ? `${how} 그 축의 양옆 $k=${near[0]}$, $k=${near[1]}$에서의 값 가운데 ${up ? "더 작은" : "더 큰"} 것을 답했다.`
          : Number.isInteger(x)
            ? `${how} $k=${x}$에서의 값을 답했다.`
            : `${how} 그 축에 가까운 정수 $k=${near[0]}$에서의 값을 답했다.`,
      ];
    };
    // 정수가 아닌 값은 보기에 올리지 않는다(정수 k의 곱은 정수다).
    const real = (list: [number, string][]) =>
      list.filter(([w]) => Number.isInteger(w));
    return {
      branch: `${up ? "아래로" : "위로"} 볼록, ${quarter ? "축이 두 정수의 한가운데" : fr < 0.5 ? "축이 아래 정수에 가까움" : "축이 위 정수에 가까움"}`,
      slots: [mat([[a1, a2]]), mat([[b1, b2]]), word],
      answer: `$${m}$`,
      steps: [
        `$kA+B=\\begin{pmatrix}${e1}&${e2}\\end{pmatrix}$이므로 $f(k)=(${e1})(${e2})=${quad}$이다.`,
        `$k^2$의 계수가 ${up ? "양수" : "음수"}이므로 $f(k)$는 축 $k=${frT(v)}$에서 가장 ${up ? "작고" : "크고"}, 축에서 멀어질수록 ${up ? "커진다" : "작아진다"}.`,
        `축이 정수가 아니므로 정수 $k$ 가운데에서는 축의 양옆 $k=${lo}$, $k=${hi}$에서의 값을 견준다.`,
        `$f(${lo})=${flo}$, $f(${hi})=${fhi}$${quarter ? "로 같다" : `이므로 축에 더 가까운 $k=${near}$에서 더 ${up ? "작다" : "크다"}`}.`,
        `따라서 정수 $k$에 대하여 $f(k)$의 ${word}은 $${m}$이다.`,
      ],
      wrong: wrongs(
        m,
        real([
          [f(far), `축에 더 먼 정수 $k=${far}$에서의 값을 답했다.`],
          // 검토(2026-12-24 밤 · 111 · 112 · 113): 잘못 구한 축이 두 정수의 한가운데이면 가까운 정수가 둘이다 — 그 둘에서의 값 가운데
          // 묻는 쪽(더 작은 것 · 더 큰 것)을 끝까지 골라 보기로 쓴다.
          nearBest(
            -v,
            fitJosa(`축의 부호를 반대로 하여 $k=${frT(-v)}$로 놓고,`),
          ),
          nearBest(
            2 * v,
            fitJosa(`축을 구할 때 $2$로 나누지 않아 $k=${frT(2 * v)}$로 놓고,`),
          ),
          [C0, `$k=0$일 때의 값인 상수항을 ${word}으로 답했다.`],
          [
            bestAt(a1, -b1, a2, -b2),
            "$kA+B$를 $kA-B$로 계산하여 두 성분의 곱을 구했다.",
          ],
          [
            C0 - (Mc * Mc) / (4 * L),
            `$k$가 정수라는 조건을 빠뜨리고 축 $k=${frT(v)}$에서의 값을 답했다.`,
          ],
          // 상수항만 바뀌면 축은 그대로라 같은 k에서의 값이 상수항의 차만큼 옮겨 간다 — 상수항의 부호에 따라 정답의 위 · 아래로 갈린다.
          [
            m - 2 * C0,
            `$f(k)$를 전개할 때 상수항의 부호를 반대로 써서 ${word}을 구했다.`,
          ],
        ]),
        under,
      ),
    };
  },
  check([a, b, word]) {
    const [[a1, a2]] = readM(String(a)).map((r) => r.map((s) => int(s)));
    const [[b1, b2]] = readM(String(b)).map((r) => r.map((s) => int(s)));
    // 성분을 직접 계산해 정수 k마다 곱을 구한다(볼록이라 넓은 범위면 충분하다).
    need(a1 * a2 !== 0, "이차식이 아닙니다.");
    need(
      a1 * a2 > 0 === (String(word) === "최솟값"),
      "묻는 값이 맞지 않습니다.",
    );
    const vals = span(-60, 60).map((k) => (a1 * k + b1) * (a2 * k + b2));
    return res(a1 * a2 > 0 ? Math.min(...vals) : Math.max(...vals));
  },
});

/* ── 응용 서술형 ─────────────────────────────────────────────────────── */

/**
 * 실생활: 두 달의 판매량 행렬에서 «늘어난 양의 k배만큼 더 는다»를 행렬의 식 B+k(B−A)로 세운다. 공개한 응용(같은 비율로
 * 오른 값 — 실수배 하나)은 행렬 하나의 실수배이고, 이 구조의 결정적인 판단은 «변화량을 두 행렬의 차로 두고 그 실수배를
 * 더하는 식»이다. 줄어든 칸이 있으면 그 칸은 더 준다.
 */
const trendNextMonth = spec({
  key: "trend-next-month",
  format: "서술형",
  difficulty: "응용",
  title: "늘어난 양으로 다음 달을 어림한 판매량의 행렬",
  ability: "problem_solving",
  plan: "다음 달의 판매량을 C=B+k(B−A)로 세워 (1+k)B−kA로 정리하고, 성분을 계산한 뒤 모든 성분의 합을 구한다.",
  why: "칸마다 «이번 달 판매량 + (이번 달 − 지난달)의 k배»라는 말을 행렬의 덧셈 · 뺄셈 · 실수배로 옮겨야 한다.",
  concepts: [1, 3],
  pre: [LINEAR],
  prompt: `두 가게 P, Q에서 두 상품 a, b가 팔린 개수를 지난달에는 행렬 $A=@$, 이번 달에는 행렬 $B=@$로 나타내었다. (제$1$행은 가게 P, 제$2$행은 가게 Q, 제$1$열은 상품 a, 제$2$열은 상품 b이다.) 다음 달에는 칸마다 이번 달의 개수에, 이번 달의 개수에서 지난달의 개수를 뺀 값의 $@$배를 더한 만큼 팔린다고 할 때, 다음 달에 팔리는 개수를 나타내는 행렬을 $C$라 하자. $C$를 $A$, $B$로 나타내고, 행렬 $C$의 모든 성분의 합을 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "A의 성분은 10~40, B−A의 성분은 −9~12(0 아님), k는 2~4",
    when: "C의 성분이 모두 양수이고, 흔한 오류의 값이 정답과 다르다.",
    branch: "줄어든 칸이 없음 / 하나 / 둘 이상",
    load: "행렬의 일차식 하나와 성분 넷의 계산",
    each: () =>
      span(0, 3999).map((t) => {
        const d = digits("trend-next-month", t, 9, 31);
        const A = [
          d.slice(0, 2).map((v) => v + 10),
          d.slice(2, 4).map((v) => v + 10),
        ];
        const D = d.slice(4, 8).map((v) => (v % 22) - 9);
        const B = A.map((r, i) => r.map((v, j) => v + D[2 * i + j]));
        return [A, B, (d[8] % 3) + 2] as [number[][], number[][], number];
      }),
    test: (A: number[][], B: number[][], k: number) => {
      const C = A.map((r, i) => r.map((v, j) => (1 + k) * B[i][j] - k * v));
      return (
        (A.some((r, i) => r.some((v, j) => v === B[i][j])) &&
          "변화가 없는 칸") ||
        (A.flat().reduce((s, v) => s + v, 0) ===
          B.flat().reduce((s, v) => s + v, 0) &&
          "두 달의 합이 같음") ||
        (C.flat().some((v) => v <= 0) && "개수가 양수가 아님")
      );
    },
    // 행이나 열을 맞바꾼 것(가게 · 상품의 이름을 바꾼 것), 모든 칸에 같은 수를 더한 것은 셈이 같은 문항이다: k와 변화량의
    // 모임(자리를 지운 것)을 열쇠로 한다.
    twin: (A: number[][], B: number[][], k: number) =>
      `${k}|${A.flatMap((r, i) => r.map((v, j) => B[i][j] - v))
        .sort((x, y) => x - y)
        .join(",")}`,
    // 셈의 길이가 문항마다 같아 다섯에서 멈춘다.
    count: 5,
  },
  make(A: number[][], B: number[][], k: number) {
    const D = A.map((r, i) => r.map((v, j) => B[i][j] - v));
    const C = A.map((r, i) => r.map((v, j) => (1 + k) * B[i][j] - k * v));
    const S = C.flat().reduce((s, v) => s + v, 0);
    const down = D.flat().filter((v) => v < 0).length;
    const [sa, sb] = [
      A.flat().reduce((s, v) => s + v, 0),
      B.flat().reduce((s, v) => s + v, 0),
    ];
    need(sa !== sb, "두 달의 합이 같아 흔한 오류의 합이 정답과 같습니다.");
    // 잘못: C 의 제1행만 더했다(제2행의 합이 0 이면 정답과 같아 거른다).
    const first = C[0][0] + C[0][1];
    need(first !== S, "제2행의 합이 0입니다.");
    return {
      branch:
        down === 0
          ? "줄어든 칸이 없음"
          : down === 1
            ? "줄어든 칸이 하나"
            : "줄어든 칸이 둘 이상",
      slots: [mat(A), mat(B), k],
      answer: `$C=${1 + k}B-${k}A$, $${S}$`,
      steps: [
        `칸마다 이번 달의 개수에서 지난달의 개수를 뺀 값을 성분으로 하는 행렬은 $B-A=${mat(D)}$이다.`,
        row(
          `$C=B+${k}(B-A)=${1 + k}B-${k}A$이다.`,
          `$C$를 $B$와 $B-A$로 나타냈으나 $A$, $B$로 정리하지 못했다.`,
          [
            `칸마다 «이번 달 + (이번 달 − 지난달)의 $${k}$배»를 따로 세운 뒤 같은 꼴로 모아도 $C=${1 + k}B-${k}A$이다.`,
            `${1 + k}B-${k}A`,
          ],
          [
            `이번 달에서 지난달을 빼는 대신 지난달에서 이번 달을 빼어 $C=B+${k}(A-B)$로 놓았다.`,
            `${1 - k}B+${k}A`,
          ],
          `${1 + k}B-${k}A`,
        ),
        // 검토(2026-12-24 밤): 만점 조건은 C 의 네 성분까지로 하고, 풀이를 돕는 문장(한 성분의 계산 · 줄어든 칸)은 해설의 줄로 뺐다.
        // 기준 3 의 «합으로 바로» 길이 기준 2 에서도 점수를 받게 했고, 식을 세우는 잘못은 기준 1 에만 둔다.
        row(
          `$C=${1 + k}${mat(B)}-${k}${mat(A)}=${mat(C)}$이므로 $C$의 네 성분은 $${C.flat().join("$, $")}$이다.`,
          `$C$의 식은 바르게 세웠으나 성분을 계산하다 틀렸다.`,
          [
            `$B-A$의 $${k}$배인 $${mat(D.map((r) => r.map((v) => k * v)))}$를 $B$에 더해도 $C=${mat(C)}$이다. 또 $C$의 성분을 구하지 않고 $A$, $B$의 모든 성분의 합 $${sa}$, $${sb}$를 구해도 된다.`,
            mat(C),
          ],
          [
            `$${1 + k}B-${k}A$를 계산할 때 $${k}A$를 빼지 않고 더했다.`,
            mat(A.map((r, i) => r.map((v, j) => (1 + k) * B[i][j] + k * v))),
          ],
          mat(C),
        ),
        `예를 들어 $(1, 1)$ 성분은 $${1 + k}\\times ${B[0][0]}-${k}\\times ${A[0][0]}=${C[0][0]}$이다.${down ? ` 줄어든 칸은 줄어든 양의 $${k}$배만큼 더 줄어든다.` : ""}`,
        row(
          `행렬 $C$의 모든 성분의 합은 $${C.flat().join("+")}=${S}$이다.`,
          `$C$의 성분은 구했으나 모든 성분의 합을 잘못 더했다.`,
          [
            `$A$, $B$의 모든 성분의 합 $${sa}$, $${sb}$로 $${1 + k}\\times ${sb}-${k}\\times ${sa}=${S}$를 계산해도 된다.`,
            S,
          ],
          [`$C$의 제$1$행의 두 성분만 더해 $${first}$을 얻었다.`, first],
          S,
        ),
        `따라서 $C=${1 + k}B-${k}A$이고, 행렬 $C$의 모든 성분의 합은 $${S}$이다.`,
      ],
    };
  },
  check([a, b, k]) {
    const [A, B] = [readM(String(a)), readM(String(b))].map((m) =>
      m.map((r) => r.map((s) => int(s))),
    );
    const K = int(E(String(k)));
    // 칸마다 직접 계산한다.
    const C = A.map((r, i) => r.map((v, j) => B[i][j] + K * (B[i][j] - v)));
    const S = C.flat().reduce((s, v) => s + v, 0);
    return res(
      `$C=${1 + K}B-${K}A$, $${S}$`,
      [E(`${1 + K}B-${K}A`)],
      [C[0][0]],
      [S],
    );
  },
});

/* ── 기본 객관식 ─────────────────────────────────────────────────────── */

/**
 * 실생활: 처음 재고 · 들어온 양 · 나간 양의 세 표를 행렬로 두고 남은 양을 A+B−C로 세운다. 공개한 기본 객관식(두 행렬의
 * 실수배의 합 · 등식의 성분의 합)은 식이 주어진다. 이 구조의 결정적인 판단은 «말로 된 상황을 더할 것과 뺄 것으로 가르는
 * 것»이다.
 */
const stockLeft = spec({
  key: "stock-left",
  format: "객관식",
  difficulty: "기본",
  title: "처음 재고 · 들어온 양 · 나간 양으로 남은 양의 행렬",
  ability: "calculation",
  plan: "남은 양은 처음 재고에 들어온 양을 더하고 나간 양을 뺀 것이므로 A+B−C를 같은 자리의 성분끼리 계산한다.",
  why: "상황의 말을 행렬의 덧셈과 뺄셈으로 옮기고, 같은 자리의 성분끼리 계산하면 된다.",
  concepts: [1, 3],
  pre: [],
  prompt: `두 창고 P, Q에 있는 두 상품 a, b의 처음 개수를 행렬 $A=@$, 일주일 동안 들어온 개수를 행렬 $B=@$, 나간 개수를 행렬 $C=@$로 나타내었다. (제$1$행은 창고 P, 제$2$행은 창고 Q, 제$1$열은 상품 a, 제$2$열은 상품 b이다.) 일주일 뒤 두 창고에 남은 개수를 나타내는 행렬은?`,
  args: [],
  more: {
    domain: "A의 성분은 10~30, B의 성분은 1~15, C의 성분은 1~A+B−1",
    when: "흔한 오류의 행렬 넷이 서로 다르고 정답과 다르다.",
    branch: "나간 개수가 들어온 개수보다 많은 칸이 없음 / 하나 / 둘 이상",
    load: "행렬 셋의 덧셈과 뺄셈",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("stock-left", t, 12, 21);
        const A = [
          d.slice(0, 2).map((v) => v + 10),
          d.slice(2, 4).map((v) => v + 10),
        ];
        const B = [
          d.slice(4, 6).map((v) => (v % 15) + 1),
          d.slice(6, 8).map((v) => (v % 15) + 1),
        ];
        const C = A.map((r, i) =>
          r.map((v, j) => (d[8 + 2 * i + j] % (v + B[i][j] - 1)) + 1),
        );
        return [A, B, C] as [number[][], number[][], number[][]];
      }),
    // 행이나 열을 맞바꾼 것(창고 · 상품의 이름을 바꾼 것)은 같은 문항이다: 칸마다의 세 수의 모임을 열쇠로 한다.
    twin: (A: number[][], B: number[][], C: number[][]) =>
      A.flatMap((r, i) => r.map((v, j) => `${v}:${B[i][j]}:${C[i][j]}`))
        .sort()
        .join(","),
    // 문항마다 셈의 길이가 같아(행렬 셋의 덧셈 · 뺄셈 한 번) 다섯에서 멈춘다(총괄 기준 — 열까지는 셈이 달라야 한다).
    count: 5,
  },
  make(A: number[][], B: number[][], C: number[][]) {
    const R = A.map((r, i) => r.map((v, j) => v + B[i][j] - C[i][j]));
    const more = A.flat().filter((_, k) => C.flat()[k] > B.flat()[k]).length;
    const f = (p: number, q: number) =>
      A.map((r, i) => r.map((v, j) => v + p * B[i][j] + q * C[i][j]));
    return {
      branch:
        more === 0
          ? "나간 개수가 들어온 개수보다 많은 칸이 없음"
          : more === 1
            ? "나간 개수가 들어온 개수보다 많은 칸이 하나"
            : "나간 개수가 들어온 개수보다 많은 칸이 둘 이상",
      slots: [mat(A), mat(B), mat(C)],
      answer: `$${mat(R)}$`,
      steps: [
        `남은 개수는 처음 개수에 들어온 개수를 더하고 나간 개수를 뺀 것이므로 $A+B-C$이다.`,
        `같은 자리의 성분끼리 계산하면 $A+B-C=${mat(R)}$이다.`,
      ],
      wrong: wrongMats(R, [
        [f(1, 1), "나간 개수도 더하여 $A+B+C$를 계산했다."],
        [f(-1, 1), "들어온 개수를 빼고 나간 개수를 더하여 $A-B+C$를 계산했다."],
        [f(-1, -1), "들어온 개수도 빼어 $A-B-C$를 계산했다."],
        [
          R.map((r, i) => r.map((v, j) => v - A[i][j])),
          "처음 개수를 빠뜨리고 $B-C$를 계산했다.",
        ],
      ]),
    };
  },
  check([a, b, c]) {
    const [A, B, C] = [a, b, c].map((s) =>
      readM(String(s)).map((r) => r.map((v) => int(v))),
    );
    return res(showM(A.map((r, i) => r.map((v, j) => v + B[i][j] - C[i][j]))));
  },
});

/* ── 심화하 단답형 ───────────────────────────────────────────────────── */

/**
 * 통합(이차방정식의 근과 계수의 관계): 실수배를 더한 행렬의 두 성분이 이차방정식의 두 근이라는 조건에서 두 근의 합으로 k를
 * 구하고 두 근의 곱으로 상수항을 구한다. 공개한 심화하(두 이차방정식의 공통근 · 표현이 무수히 많을 조건)는 근을 직접 구한다.
 * 이 구조의 결정적인 판단은 «두 성분의 합이 근의 합»이라는 근과 계수의 관계다.
 */
const vietaEntries = spec({
  key: "vieta-entries",
  format: "단답형",
  // 검토(2026-12-24 밤): 근의 합과 같다고 놓은 일차방정식 하나와 곱 하나라 응용으로 옮겼다.
  difficulty: "응용",
  title: "두 성분이 이차방정식의 두 근일 때의 상수",
  ability: "reasoning",
  plan: "kA+B의 두 성분을 k의 식으로 쓰고, 근과 계수의 관계에서 두 성분의 합이 x의 계수의 부호를 바꾼 것임을 써 k를 구한 뒤, 두 성분의 곱으로 q를 구한다.",
  why: "근을 직접 구하지 않고 두 근의 합과 곱을 계수와 잇는 관계를 성분의 식에 써야 한다.",
  concepts: [1, 3],
  pre: [VIETA],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $kA+B$의 두 성분이 $x$에 대한 이차방정식 $@+q=0$의 두 근일 때, 상수 $q$의 값을 구하시오. (단, $k$는 상수이다.)`,
  args: [],
  more: {
    domain:
      "A=(s t)에서 s, t는 ±1~3(s+t≠0), B=(b₁ b₂)에서 b₁, b₂는 −6~6, k는 −4~4(0 아님)",
    when: "두 근이 서로 다르고, x의 계수가 0이 아니며, 근의 합의 부호를 잘못 쓴 값이 정답과 다르다.",
    branch: "두 근이 모두 양수 / 부호가 다름 / 모두 음수",
    load: "일차방정식 하나와 두 수의 곱",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("vieta-entries", t, 5, 13);
        const pick = (v: number) => [-3, -2, -1, 1, 2, 3][v % 6];
        return [
          pick(d[0]),
          pick(d[1]),
          d[2] - 6,
          d[3] - 6,
          [-4, -3, -2, -1, 1, 2, 3, 4][d[4] % 8],
        ] as [number, number, number, number, number];
      }),
    test: (s: number, t: number, b1: number, b2: number, k: number) => {
      const [r1, r2] = [s * k + b1, t * k + b2];
      const p = r1 + r2;
      // 근의 합의 부호를 잘못 쓴 k
      const kw = (-p - b1 - b2) / (s + t);
      return (
        (s + t === 0 && "s+t=0") ||
        (r1 === r2 && "두 근이 같음") ||
        (p === 0 && "x의 계수가 0") ||
        (r1 * r2 === 0 && "근이 0") ||
        (Number.isInteger(kw) &&
          (s * kw + b1) * (t * kw + b2) === r1 * r2 &&
          "부호를 잘못 써도 답이 같음")
      );
    },
    // 두 행렬의 부호를 함께 바꾼 것(두 근의 부호가 바뀐다), 두 성분의 자리를 바꾼 것은 같은 문항이다: s, t의 크기와 두 근의
    // 모임을 열쇠로 한다.
    twin: (s: number, t: number, b1: number, b2: number, k: number) => {
      const [r1, r2] = [s * k + b1, t * k + b2];
      const key = (u: number, w: number) =>
        [u, w].sort((x, y) => x - y).join(",");
      return `${[Math.abs(s), Math.abs(t)].sort().join(",")}|${[key(r1, r2), key(-r1, -r2)].sort()[0]}`;
    },
    // 셈의 길이가 문항마다 같아 다섯에서 멈춘다.
    count: 5,
  },
  make(s: number, t: number, b1: number, b2: number, k: number) {
    const [r1, r2] = [s * k + b1, t * k + b2];
    const p = r1 + r2;
    const q = r1 * r2;
    const e1 = linT([s, 0, b1], "k", "s");
    const e2 = linT([t, 0, b2], "k", "s");
    const sumT = linT([s + t, 0, b1 + b2], "k", "s");
    const lead = `x^2${p > 0 ? "-" : "+"}${Math.abs(p) === 1 ? "" : Math.abs(p)}x`;
    const eqT = `${lead}+q`;
    const sign =
      r1 > 0 && r2 > 0
        ? "두 근이 모두 양수"
        : r1 < 0 && r2 < 0
          ? "두 근이 모두 음수"
          : "두 근의 부호가 다름";
    return {
      branch: sign,
      slots: [mat([[s, t]]), mat([[b1, b2]]), lead],
      answer: `$${q}$`,
      steps: [
        `$kA+B=\\begin{pmatrix}${e1}&${e2}\\end{pmatrix}$이다.`,
        `이차방정식 $${eqT}=0$의 두 근의 합은 근과 계수의 관계에서 $${p}$이고, 두 근이 두 성분이므로 두 성분의 합에서 $${sumT}=${p}$이다.`,
        `이 일차방정식을 풀면 $k=${k}$이다.`,
        `이때 두 성분은 $${r1}$, $${r2}$이고, 두 근의 곱이 $q$이므로 $q=${wrap(r1)}\\times ${wrap(r2)}=${q}$이다.`,
        `따라서 $q=${q}$이다.`,
      ],
    };
  },
  check([a, b, poly]) {
    const [[s, t]] = readM(String(a)).map((r) => r.map((v) => int(v)));
    const [[b1, b2]] = readM(String(b)).map((r) => r.map((v) => int(v)));
    const f = E(String(poly));
    const p = -int(coef(f, "x", 1));
    need(int(coef(f, "x", 2)) === 1, "x²의 계수가 1이 아닙니다.");
    // 두 근의 합에서 k를 구하고, 성분을 직접 계산해 두 근의 곱을 구한다.
    const k = (p - b1 - b2) / (s + t);
    need(Number.isInteger(k), "k가 정수가 아닙니다.");
    const [r1, r2] = [s * k + b1, t * k + b2];
    // 실제로 두 수가 이차방정식의 근인지 본다.
    need(r1 + r2 === p, "근의 합이 맞지 않습니다.");
    return res(r1 * r2, [eq("k", k)]);
  },
});

/* ── 심화중 객관식 ───────────────────────────────────────────────────── */

/** |t|A+tB의 두 성분(1×2): t≥0이면 (a+b)t, t<0이면 (b−a)t */
const absAt = (a: number, b: number) => (t: number) => a * Math.abs(t) + b * t;
/** 첫째 성분이 c가 되는 t: 경우마다 구한 값과 그 경우의 조건에 맞는지 */
const absCases = (a1: number, b1: number, c: number) => [
  { t: a1 + b1 ? c / (a1 + b1) : NaN, ok: (t: number) => t >= 0 },
  { t: b1 - a1 ? c / (b1 - a1) : NaN, ok: (t: number) => t < 0 },
];

/**
 * 통합(절댓값이 든 방정식 — t의 부호로 경우 나누기): |t|A+tB의 성분이 t의 부호에 따라 다른 일차식이 된다. 공개한 심화중
 * 객관식(합과 차의 진술)과 확장 판의 «절댓값이 같은 두 성분»은 절댓값을 성분 밖에서 쓴다. 이 구조의 결정적인 판단은
 * «실수배의 계수에 든 절댓값을 t의 부호로 풀고, 구한 t가 그 경우의 조건에 맞는지 확인하는 것»이다 — 두 경우가 모두 맞는
 * 조건도 고른다.
 */
const absScalarCases = spec({
  key: "abs-scalar-cases",
  format: "객관식",
  difficulty: "심화중",
  title: "절댓값이 든 실수배에서 성분의 값이 정해질 때",
  ability: "reasoning",
  plan: "t≥0과 t<0으로 나누어 |t|를 풀고, 첫째 성분이 주어진 값이 되는 t를 경우마다 구한 뒤 그 경우의 조건에 맞는 것만 남겨 둘째 성분을 구한다.",
  why: "|t|가 t의 부호에 따라 t 또는 −t가 되므로 경우를 나누고, 각 경우에서 구한 t가 그 경우의 범위에 드는지 확인해야 한다.",
  concepts: [1, 3],
  pre: [ABS_EQUATION],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $|t|A+tB$의 첫째 성분이 $@$가 되도록 하는 모든 실수 $t$에 대하여, 그때의 둘째 성분의 값을 모두 더한 것은?`,
  args: [],
  more: {
    domain:
      "A=(a₁ a₂), B=(b₁ b₂)에서 성분은 ±1~4, 첫째 성분의 값 c는 −24~24(0 아님)",
    when: "경우마다 구한 t가 정수이고, 맞는 t가 하나 이상이며, 실제 잘못의 값 넷이 서로 다르다.",
    branch: "두 경우가 모두 맞음 / t≥0인 경우만 맞음 / t<0인 경우만 맞음",
    load: "경우마다 일차방정식 하나와 조건 확인, 성분의 값",
    each: () =>
      seats(
        span(0, 5999).map((t) => {
          const d = digits("abs-scalar-cases", t, 5, 8);
          const pick = (v: number) => [-4, -3, -2, -1, 1, 2, 3, 4][v];
          const c = digits("abs-scalar-cases:c", t, 1, 48)[0] - 24;
          return [pick(d[0]), pick(d[1]), pick(d[2]), pick(d[3]), c] as [
            number,
            number,
            number,
            number,
            number,
          ];
        }),
      ),
    test: (a1: number, b1: number, a2: number, b2: number, c: number) => {
      const cs = absCases(a1, b1, c);
      const good = cs.filter((x) => Number.isFinite(x.t) && x.ok(x.t));
      return (
        (!c && "c가 0") ||
        (cs.some((x) => !Number.isFinite(x.t) || !Number.isInteger(x.t)) &&
          "경우의 t가 정수가 아님") ||
        (!good.length && "맞는 t가 없음") ||
        (good.some((x) => absAt(a2, b2)(x.t) === 0) && "둘째 성분이 0") ||
        // 재검토(2026-12-24 밤 · 99 — A=(4 4), B=(3 3)): 두 성분의 식 a|t|+bt 가 서로의 배수이면 둘째 성분이 첫째 성분의 배수로
        // 정해져, 경우를 풀지 않고도 답이 나온다.
        (a1 * b2 === a2 * b1 && "두 성분의 식이 서로의 배수") ||
        // 검토(2026-12-24 밤 · 90 · 92): 버릴 경우의 둘째 성분이 0 이면 조건을 확인하지 않아도 정답이 나온다.
        (cs.some(
          (x) => !x.ok(x.t) && (x === cs[0] ? a2 + b2 : b2 - a2) * x.t === 0,
        ) &&
          "버릴 경우의 둘째 성분이 0")
      );
    },
    // t를 −t로 바꾼 것(B의 부호가 바뀐다), 두 행렬과 c의 부호를 함께 바꾼 것은 같은 문항이다: 경우마다의 t의 크기 · 맞는지와
    // 둘째 성분의 값을 열쇠로 한다.
    twin: (a1: number, b1: number, a2: number, b2: number, c: number) => {
      const cs = absCases(a1, b1, c).map(
        (x) =>
          `${Math.abs(x.t)}${x.ok(x.t) ? "+" : "-"}:${Math.abs(absAt(a2, b2)(x.t))}`,
      );
      return [...cs].sort().join("|");
    },
    count: 10,
  },
  make(
    a1: number,
    b1: number,
    a2: number,
    b2: number,
    c: number,
    under: number,
  ) {
    const cs = absCases(a1, b1, c);
    const [pos, neg] = cs;
    const g2 = absAt(a2, b2);
    const good = cs.filter((x) => x.ok(x.t));
    const v = good.reduce((s, x) => s + g2(x.t), 0);
    const bad = cs.find((x) => !x.ok(x.t));
    const e1p = linT([a1 + b1, 0, 0], "t", "s");
    const e1n = linT([b1 - a1, 0, 0], "t", "s");
    // 계수가 1이면 등식이 곧 «t=수»라 «t=18에서 t=18»로 되풀이된다(검토 2차) — 그때는 등식만 쓴다.
    const tell = (x: (typeof cs)[number], name: string, cond: string) => {
      const lhs = x === pos ? e1p : e1n;
      const solved =
        lhs === "t" ? `$t=${c}$이고` : `$${lhs}=${c}$에서 $t=${x.t}$이고`;
      return `${name}이면 ${solved}, ${x.ok(x.t) ? `$${cond}$에 맞는다` : `$${cond}$에 맞지 않아 버린다`}`;
    };
    // 검토(2026-12-24 밤): 오해를 끝까지 이어 계산한 값을 보기로 쓴다 — 경우를 나눈 학생은 둘째 성분도 그 경우의 식으로 구한다.
    const caseF = (x: (typeof cs)[number]) =>
      x === pos ? (a2 + b2) * x.t : (b2 - a2) * x.t;
    // 잘못: 경우의 조건을 확인하지 않고 버릴 t 도 그 경우의 식으로 둘째 성분을 구해 더했다.
    const all = cs.reduce((s, x) => s + caseF(x), 0);
    // 잘못: |t|를 늘 t로 보아 (a₁+b₁)t=c 하나만 풀고 둘째 성분도 (a₂+b₂)t로 구했다.
    const onlyPos = caseF(pos);
    // 잘못: |t|를 늘 −t로 보았다.
    const onlyNeg = caseF(neg);
    // 잘못: 둘째 성분을 경우를 나누지 않고 (a₂+b₂)t로 계산했다.
    const flat = good.reduce((s, x) => s + (a2 + b2) * x.t, 0);
    return {
      branch:
        good.length === 2
          ? "두 경우가 모두 맞음"
          : good[0] === pos
            ? "t≥0인 경우만 맞음"
            : "t<0인 경우만 맞음",
      slots: [mat([[a1, a2]]), mat([[b1, b2]]), c],
      answer: `$${v}$`,
      steps: [
        `$t\\geq 0$이면 $|t|=t$이므로 $|t|A+tB=tA+tB$이고, $t<0$이면 $|t|=-t$이므로 $|t|A+tB=-tA+tB$이다.`,
        `첫째 성분은 $t\\geq 0$이면 $${e1p}$, $t<0$이면 $${e1n}$이다.`,
        `${tell(pos, "$t\\geq 0$", "t\\geq 0")}. ${tell(neg, "$t<0$", "t<0")}.`,
        `맞는 $t$는 ${good.map((x) => `$t=${x.t}$`).join(", ")}이고, 그때의 둘째 성분은 ${good.map((x) => `$${g2(x.t)}$`).join(", ")}이다.`,
        `따라서 둘째 성분의 값을 모두 더한 것은 $${v}$이다.`,
      ],
      wrong: wrongs(
        v,
        [
          ...(bad
            ? [
                [
                  all,
                  `경우의 조건을 확인하지 않고 $t=${bad.t}$도 남겨, 그 경우의 식으로 구한 둘째 성분까지 더했다.`,
                ] as [number, string],
              ]
            : []),
          [
            onlyPos,
            `$|t|$를 늘 $t$로 보아 $${e1p}=${c}$ 하나만 ${e1p === "t" ? "얻고" : "풀고"}, 둘째 성분도 $${linT([a2 + b2, 0, 0], "t", "s")}$로 구했다.`,
          ],
          [
            onlyNeg,
            `$|t|$를 늘 $-t$로 보아 $${e1n}=${c}$ 하나만 ${e1n === "t" ? "얻고" : "풀고"}, 둘째 성분도 $${linT([b2 - a2, 0, 0], "t", "s")}$로 구했다.`,
          ],
          [
            flat,
            "둘째 성분을 경우에 따라 나누지 않고 $t$의 계수를 더한 식으로 계산했다.",
          ],
          [
            good.reduce((s, x) => s + x.t, 0),
            "둘째 성분을 구하지 않고 맞는 $t$의 값을 더해 답했다.",
          ],
          [
            good.reduce((s, x) => s + a2 * Math.abs(x.t), 0),
            "둘째 성분에서 $tB$의 성분을 빠뜨리고 $|t|A$의 성분만 더했다.",
          ],
          ...(good.length === 2
            ? [
                [
                  g2(pos.t),
                  "$t\\geq 0$인 경우만 따지고 $t<0$인 경우를 빠뜨렸다.",
                ] as [number, string],
              ]
            : []),
          ...(good.length === 2
            ? [
                [
                  g2(neg.t),
                  "$t<0$인 경우만 따지고 $t\\geq 0$인 경우를 빠뜨렸다.",
                ] as [number, string],
              ]
            : []),
        ],
        under,
      ),
    };
  },
  check([a, b, c]) {
    const [[a1, a2]] = readM(String(a)).map((r) => r.map((s) => int(s)));
    const [[b1, b2]] = readM(String(b)).map((r) => r.map((s) => int(s)));
    const C = int(E(String(c)));
    // 성분을 직접 계산한다: 경우마다 구한 t에서 |t|A+tB의 첫째 성분이 실제로 C인 것만 남긴다.
    const ts = [a1 + b1, b1 - a1].filter((d) => d).map((d) => C / d);
    const good = [...new Set(ts)].filter(
      (t) => a1 * Math.abs(t) + b1 * t === C,
    );
    need(
      good.length > 0 && good.every((t) => Number.isInteger(t)),
      "맞는 t가 없습니다.",
    );
    return res(good.reduce((s, t) => s + a2 * Math.abs(t) + b2 * t, 0));
  },
});

/* ── 기본 단답형 ─────────────────────────────────────────────────────── */

/**
 * 실생활: 두 번의 시험 점수 표에서 평균의 표를 ½(A+B)로 세운다. 공개한 기본 단답형(식으로 정한 두 행렬의 실수배의 합 ·
 * 실수배의 합으로 나타낸 행렬)은 식이 주어진다. 이 구조의 결정적인 판단은 «평균을 두 행렬의 합의 ½배로 옮기는 것»이다.
 */
const averageTable = spec({
  key: "average-table",
  format: "단답형",
  difficulty: "기본",
  title: "두 번의 점수 표의 평균을 나타낸 행렬",
  ability: "calculation",
  plan: "평균 점수의 행렬은 ½(A+B)이므로 같은 자리의 성분끼리 더해 2로 나누고, 모든 성분을 더한다.",
  why: "평균을 행렬의 합과 실수배로 옮긴 뒤 같은 자리의 성분끼리 계산하면 된다.",
  concepts: [1, 3],
  pre: [],
  prompt: `학생 두 명이 국어와 수학 시험을 두 번 보았다. 첫째 시험의 점수를 행렬 $A=@$, 둘째 시험의 점수를 행렬 $B=@$로 나타내었다. (제$1$행은 첫째 학생, 제$2$행은 둘째 학생, 제$1$열은 국어, 제$2$열은 수학이다.) 두 시험의 점수의 평균을 나타내는 행렬을 $C$라 할 때, 행렬 $C$의 모든 성분의 합을 구하시오.`,
  args: [],
  more: {
    domain: "점수는 50~100",
    when: "평균이 정수가 아닌 칸이 있어도 되지만 합은 정수이다.",
    branch: "평균이 정수가 아닌 칸이 없음 / 둘 / 넷",
    load: "행렬의 덧셈과 1/2배",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("average-table", t, 8, 51).map((v) => v + 50);
        return [
          [d.slice(0, 2), d.slice(2, 4)],
          [d.slice(4, 6), d.slice(6, 8)],
        ] as [number[][], number[][]];
      }),
    test: (A: number[][], B: number[][]) =>
      (A.flat().reduce((s, v) => s + v, 0) +
        B.flat().reduce((s, v) => s + v, 0)) %
        2 !==
        0 && "합이 정수가 아님",
    // 행이나 열을 맞바꾼 것, 두 시험을 맞바꾼 것은 같은 문항이다: 칸마다의 두 점수의 모임을 열쇠로 한다.
    twin: (A: number[][], B: number[][]) =>
      A.flatMap((r, i) =>
        r.map((v, j) => [v, B[i][j]].sort((x, y) => x - y).join(":")),
      )
        .sort()
        .join(","),
    // 셈의 길이가 문항마다 같아 다섯에서 멈춘다.
    count: 5,
  },
  make(A: number[][], B: number[][]) {
    const C = A.map((r, i) => r.map((v, j) => (v + B[i][j]) / 2));
    const S = C.flat().reduce((s, v) => s + v, 0);
    const odd = C.flat().filter((v) => !Number.isInteger(v)).length;
    need(Number.isInteger(S), "합이 정수가 아닙니다.");
    return {
      branch:
        odd === 0
          ? "평균이 정수가 아닌 칸이 없음"
          : odd === 2
            ? "평균이 정수가 아닌 칸이 둘"
            : "평균이 정수가 아닌 칸이 넷",
      slots: [mat(A), mat(B)],
      answer: `$${S}$`,
      steps: [
        `두 시험의 점수의 평균은 같은 자리의 점수를 더해 $2$로 나눈 것이므로 $C=\\frac{1}{2}(A+B)$이다.`,
        `$A+B=${mat(add3(A, B))}$이므로 $C=${mat(C.map((r) => r.map((v) => frT(v))))}$이다.`,
        `따라서 행렬 $C$의 모든 성분의 합은 $${C.map((v) => v.map(frT).join("+")).join("+")}=${S}$이다.`,
      ],
    };
  },
  check([a, b]) {
    const [A, B] = [readM(String(a)), readM(String(b))].map((m) =>
      m.map((r) => r.map((s) => int(s))),
    );
    return res(A.flat().reduce((s, v, k) => s + (v + B.flat()[k]) / 2, 0));
  },
});

/* ── 응용 단답형 ─────────────────────────────────────────────────────── */

/** 수의 소인수분해의 지수 */
const exponents = (g: number) => {
  const out: [number, number][] = [];
  let m = g;
  for (let p = 2; p * p <= m; p++)
    if (m % p === 0) {
      let e = 0;
      while (m % p === 0) {
        m /= p;
        e++;
      }
      out.push([p, e]);
    }
  if (m > 1) out.push([m, 1]);
  return out;
};

/**
 * 통합(중1 소인수분해 · 공약수): 실수배를 더한 행렬을 1/n배 한 것의 성분이 모두 정수가 될 조건은 «n이 모든 성분의 공약수»,
 * 곧 최대공약수의 약수다. 공개한 응용 단답형(두 성분의 조건 · 같은 비율로 오른 값)에는 정수 조건이 없다. 이 구조의
 * 결정적인 판단은 «모든 성분의 공약수 → 최대공약수의 약수의 개수»다. 최대공약수의 소인수분해 꼴이 같으면 세는 식이 같아
 * 하나로 본다.
 */
const integerEntriesDivisor = spec({
  key: "integer-entries-divisor",
  format: "단답형",
  difficulty: "응용",
  title: "실수배의 합을 n으로 나눈 행렬의 성분이 모두 정수일 때",
  ability: "reasoning",
  plan: "실수배의 합을 성분으로 계산하고, 1/n배의 성분이 모두 정수이려면 n이 모든 성분의 공약수, 곧 최대공약수의 약수여야 하므로 최대공약수를 소인수분해해 약수의 개수를 센다.",
  why: "«모든 성분이 n의 배수»를 «n이 최대공약수의 약수»로 바꾸어 읽고, 소인수분해로 약수의 개수를 세어야 한다.",
  concepts: [1, 3],
  pre: [COMMON_DIVISOR, DIVISORS],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $\\frac{1}{n}(@)$의 성분이 모두 정수가 되도록 하는 자연수 $n$의 개수를 구하시오.`,
  args: [],
  more: {
    domain:
      "pA+qB의 최대공약수 g는 2~36, 성분은 g×(±1~3)이고 그 몫의 공약수는 1, p는 ±1, q는 ±2 · ±3",
    when: "성분에 0이 없고, A의 성분이 −40~40이다.",
    branch: "최대공약수가 소수 / 소수의 거듭제곱 / 서로 다른 소인수가 둘 이상",
    load: "행렬의 실수배와 덧셈 한 번, 최대공약수와 약수의 개수",
    each: () =>
      span(0, 7999).map((t) => {
        const d = digits("integer-entries-divisor", t, 11, 13);
        const g = ((d[0] * 13 + d[1]) % 35) + 2;
        const U = d.slice(2, 6).map((v) => [-3, -2, -1, 1, 2, 3][v % 6]);
        const B = d.slice(6, 10).map((v) => v - 6);
        const p = d[10] % 2 ? 1 : -1;
        const q = [-3, -2, 2, 3][(d[10] >> 1) % 4];
        const M = U.map((u) => g * u);
        // pA = M − qB
        const A = M.map((m, k) => p * (m - q * B[k]));
        return [
          [A.slice(0, 2), A.slice(2, 4)],
          [B.slice(0, 2), B.slice(2, 4)],
          p,
          q,
        ] as [number[][], number[][], number, number];
      }),
    test: (A: number[][], B: number[][], p: number, q: number) => {
      const M = A.flatMap((r, i) => r.map((v, j) => p * v + q * B[i][j]));
      return (
        (A.flat().some((v) => Math.abs(v) > 40) && "A의 성분이 크다") ||
        (M.some((v) => v === 0) && "성분이 0") ||
        (gcdAll(M) < 2 && "최대공약수가 1") ||
        // 검토(2026-12-24 밤 · 34 · 35): 네 성분의 절댓값이 모두 같으면 공약수를 찾을 일이 없다.
        (new Set(M.map((v) => Math.abs(v))).size < 2 &&
          "성분의 절댓값이 모두 같음")
      );
    },
    // 최대공약수의 소인수분해의 꼴(지수의 모임)이 같으면 세는 식이 같다 — 그 꼴을 열쇠로 한다.
    twin: (A: number[][], B: number[][], p: number, q: number) => {
      const M = A.flatMap((r, i) => r.map((v, j) => p * v + q * B[i][j]));
      return exponents(gcdAll(M))
        .map(([, e]) => e)
        .sort()
        .join(",");
    },
    // 36 이하의 최대공약수의 꼴은 아홉 가지이고, 소수 갈래가 하나뿐이라 갈래마다의 상한(절반)에 걸려 여덟에서 멈춘다.
    // 네 성분의 절댓값이 둘 이상인 조건(검토 2026-12-24 밤)을 더하자 맞는 짝이 여섯이다.
    count: 6,
  },
  make(A: number[][], B: number[][], p: number, q: number) {
    const M = A.map((r, i) => r.map((v, j) => p * v + q * B[i][j]));
    const g = gcdAll(M.flat());
    const ex = exponents(g);
    const d = ex.reduce((s, [, e]) => s * (e + 1), 1);
    const expr = comboT([
      [p, "A"],
      [q, "B"],
    ]);
    const fac = ex
      .map(([b, e]) => (e === 1 ? `${b}` : `${b}^${e}`))
      .join("\\times ");
    const branch =
      ex.length > 1
        ? "서로 다른 소인수가 둘 이상"
        : ex[0][1] > 1
          ? "소수의 거듭제곱"
          : "소수";
    return {
      branch: `최대공약수가 ${branch}`,
      slots: [mat(A), mat(B), expr],
      answer: `$${d}$`,
      steps: [
        `$${expr}=${mat(M)}$이다.`,
        `$\\frac{1}{n}(${expr})$의 성분이 모두 정수이려면 $n$이 네 성분 $${M.flat().join("$, $")}$을 모두 나누어야 한다. 곧 $n$은 네 성분의 공약수이고, 공약수는 최대공약수의 약수이다.`,
        `네 성분의 절댓값의 최대공약수는 $${g}${ex.length > 1 || ex[0][1] > 1 ? `=${fac}` : ""}$이다.`,
        // 검토(2026-12-24 밤 · 33 · 35 · 37 · 38): 소인수가 하나이면 곱하는 것이 없다 — «지수에 1을 더한 값»으로 쓴다.
        ex.length > 1
          ? `$${g}$의 약수의 개수는 소인수분해의 지수에 $1$씩 더해 곱한 $${ex.map(([, e]) => `(${e}+1)`).join("\\times ")}=${d}$이다.`
          : ex[0][1] > 1
            ? `$${g}=${ex[0][0]}^${ex[0][1]}$의 약수의 개수는 지수에 $1$을 더한 $${ex[0][1]}+1=${d}$이다.`
            : `$${g}$는 소수이므로 약수는 $1$과 $${g}$의 $2$개이다.`,
        `따라서 구하는 자연수 $n$의 개수는 $${d}$이다.`,
      ],
    };
  },
  check([a, b, expr]) {
    const known = { A: readM(String(a)), B: readM(String(b)) };
    // 성분을 직접 계산하고, n을 하나씩 나누어 본다.
    const M = entrywise(String(expr), known)
      .flat()
      .map((s) => int(s));
    need(
      M.every((v) => v !== 0),
      "성분이 0입니다.",
    );
    const top = Math.max(...M.map((v) => Math.abs(v)));
    const ns = span(1, top).filter((nn) => M.every((v) => v % nn === 0));
    return res(ns.length, [eq("", gcdAll(M))]);
  },
});

/* ── 심화하 단답형 ───────────────────────────────────────────────────── */

/** k의 일차식 a + bk */
const lin = (a: number, b: number) => (k: number) => a + b * k;
/** 인수 (k − r)의 글 */
const factorT = (r: number) => (r === 0 ? "k" : `(k${sgn(-r)})`);
/** 곱의 인수로 쓸 때, 항이 하나(k · 2k · 3)이면 괄호를 치지 않는다. 음수 하나뿐인 항은 괄호를 친다. */
const paren = (s: string) => (/^[0-9]*k?$/.test(s) && s !== "" ? s : `(${s})`);
/** 두 일차식의 곱의 글: 항이 하나인 것을 앞에, 둘 다 항이 하나이면 ×로 잇는다. */
const timesOf = (a: string, b: string) => {
  const [pa, pb] = [paren(a), paren(b)];
  if (!pa.startsWith("(") && !pb.startsWith("(")) return `${pa}\\times ${pb}`;
  return pb.startsWith("(") ? `${pa}${pb}` : `${pb}${pa}`;
};

/**
 * 통합(중3 이차방정식의 인수분해): A+kB의 두 성분의 곱이 다른 성분과 같다는 조건이 k의 이차방정식이 되고, 그 근 가운데
 * 남은 성분이 음수인 것만 고른다. 공개한 심화하 단답형(실수배의 합으로 나타낼 수 있는 행렬 · 정수 성분)은 일차식만 다룬다.
 * 결정적인 판단은 «두 근을 구한 뒤 둘째 조건으로 근을 고르는 것»이다 — 두 근이 다 맞는 조건만 있으면 근과 계수의 관계로
 * 바로 답이 나와 둘째 조건이 쓰이지 않으므로, 한 근만 맞는 갈래를 함께 둔다(검토 기준 3).
 * 문제 검토 2차(2026-12-24)에서 three-scalars-combination 을 응용으로 옮겨 빈 심화하 단답형을 채운다.
 */
const productRootPick = spec({
  key: "product-root-pick",
  format: "단답형",
  difficulty: "심화하",
  title:
    "실수배를 더한 행렬의 성분의 곱이 다른 성분과 같고 한 성분이 음수일 때",
  ability: "problem_solving",
  plan: "A+kB의 성분을 k의 일차식으로 쓰고, 두 성분의 곱이 다른 성분과 같다는 조건을 k의 이차방정식으로 정리해 인수분해로 두 근을 구한 뒤, 남은 성분이 음수인 근만 골라 더한다.",
  why: "이차방정식의 두 근이 모두 답이 되는 것이 아니라 (2, 1) 성분이 음수라는 조건으로 근을 하나씩 확인해 골라야 한다.",
  concepts: [1, 3],
  pre: [FACTOR],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $A+kB$의 $(1, 1)$ 성분과 $(2, 2)$ 성분의 곱이 $(1, 2)$ 성분과 같고, $(2, 1)$ 성분이 음수가 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "두 근 r₁<r₂는 −5~5의 서로 다른 정수, B의 (1, 1) · (2, 2) · (2, 1) 성분은 ±1~2 · ±1~2 · ±1~3, 성분의 절댓값은 30 이하",
    when: "두 근 가운데 꼭 하나에서만 (2, 1) 성분이 음수이고(다른 근은 걸러진다), 답이 0이 아니다.",
    branch: "작은 근만 맞음 / 큰 근만 맞음 / 걸러지는 근에서 (2, 1) 성분이 0",
    load: "일차식 둘의 곱의 전개, 이차방정식의 인수분해, 근 두 개에서 일차식의 부호 확인",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("product-root-pick", t, 9, 11);
        const [r1, r2] = [d[0] - 5, d[1] - 5].sort((x, y) => x - y);
        const b11 = [-2, -1, 1, 2][d[2] % 4];
        const b22 = [-2, -1, 1, 2][d[3] % 4];
        const b21 = [-3, -2, -1, 1, 2, 3][d[4] % 6];
        const a11 = d[5] - 5;
        const a22 = d[6] - 5;
        const a21 = d[7] * 2 - 10 + (d[8] % 2);
        const L = b11 * b22;
        // (a11+b11k)(a22+b22k) − (a12+b12k) = L(k−r1)(k−r2)
        const b12 = a11 * b22 + a22 * b11 + L * (r1 + r2);
        const a12 = a11 * a22 - L * r1 * r2;
        return [
          [
            [a11, a12],
            [a21, a22],
          ],
          [
            [b11, b12],
            [b21, b22],
          ],
          r1,
          r2,
        ] as [M, M, number, number];
      }),
    test: (A: M, B: M, r1: number, r2: number) => {
      const e21 = lin(A[1][0], B[1][0]);
      const ok = [r1, r2].filter((r) => e21(r) < 0);
      return (
        (r1 === r2 && "중근") ||
        ([...A.flat(), ...B.flat()].some((v) => Math.abs(v) > 30) &&
          "성분이 크다") ||
        // 검토(2026-12-24 밤 · 60 · 63): 두 근이 다 남으면 둘째 조건을 빠뜨려도 답이 같다 — 늘 한 근이 걸러진다.
        // 걸러지는 근에서 (2, 1) 성분이 0 인 조건(«0 은 음수가 아니다»)은 따로 갈래로 둔다.
        (ok.length !== 1 && "한 근만 남지 않는다") ||
        // 버리는 근이 0 이면 조건을 빠뜨려 두 근을 더해도 합이 같다.
        ([r1, r2].some((r) => !ok.includes(r) && r === 0) && "버릴 근이 0") ||
        // 재검토(2026-12-24 밤 · 71 · 76): (1, 2) 성분이 (1, 1) 이나 (2, 2) 성분의 배수이면 등식 양변에 공통인수가 있어, 0 인 경우를
        // 따지지 않고 나누어도 정답이 나온다(잃는 근이 버릴 근). 두 일차식의 근이 같은지(교차곱)로 가린다.
        ([0, 1].some((d) => A[0][1] * B[d][d] === A[d][d] * B[0][1]) &&
          "(1, 2) 성분이 (1, 1) · (2, 2) 성분의 배수") ||
        (ok.reduce((s, r) => s + r, 0) === 0 && "답이 0")
      );
    },
    // 갈래와 k²의 계수의 크기(인수분해의 짜임)가 같으면 셈의 길이가 같다 — k를 옮기거나 부호를 바꾼 것도 같은 문항이다.
    twin: (A: M, B: M, r1: number, r2: number) => {
      const e21 = lin(A[1][0], B[1][0]);
      return `${[r1, r2].map((r) => (e21(r) < 0 ? "+" : e21(r) === 0 ? "0" : "-")).join("")}|${Math.abs(B[0][0] * B[1][1])}`;
    },
    count: 6,
  },
  make(A: M, B: M, r1: number, r2: number) {
    const e = (i: number, j: number) => linT([B[i][j], 0, A[i][j]], "k");
    const e21 = lin(A[1][0], B[1][0]);
    const L = B[0][0] * B[1][1];
    const ok = [r1, r2].filter((r) => e21(r) < 0);
    const v = ok.reduce((s, r) => s + r, 0);
    const P =
      linT([L, 0, 0], "k^2") +
      (L * -(r1 + r2)
        ? linT([-L * (r1 + r2), 0, 0], "k").replace(/^(?!-)/, "+")
        : "") +
      (L * r1 * r2 ? sgn(L * r1 * r2) : "");
    const lead = L === 1 ? "" : L === -1 ? "-" : `${L}`;
    const at = (r: number) => `$k=${r}$일 때 $${e21(r)}$`;
    const drop = ok[0] === r1 ? r2 : r1;
    const zero = e21(drop) === 0;
    const branch = zero
      ? "걸러지는 근에서 (2, 1) 성분이 0"
      : ok[0] === r1
        ? "작은 근만 맞음"
        : "큰 근만 맞음";
    return {
      branch,
      slots: [mat(A), mat(B)],
      answer: `$${v}$`,
      steps: [
        `$A+kB=${mat([
          [e(0, 0), e(0, 1)],
          [e(1, 0), e(1, 1)],
        ])}$이다.`,
        `$(1, 1)$ 성분과 $(2, 2)$ 성분의 곱이 $(1, 2)$ 성분과 같으므로 $${timesOf(e(0, 0), e(1, 1))}=${e(0, 1)}$이고, 정리하면 $${P}=0$, 곧 $${lead}${r2 === 0 ? `k${factorT(r1)}` : `${factorT(r1)}${factorT(r2)}`}=0$이다. 따라서 $k=${r1}$ 또는 $k=${r2}$이다.`,
        `$(2, 1)$ 성분 $${e(1, 0)}$의 값은 ${at(r1)}, ${at(r2)}이다.`,
        fitJosa(
          zero
            ? `$0$은 음수가 아니므로 음수인 것은 $k=${ok[0]}$일 때뿐이고, $k=${drop}$은 버린다.`
            : `음수인 것은 $k=${ok[0]}$일 때뿐이므로 $k=${drop}$은 버린다.`,
        ),
        `따라서 조건을 만족시키는 $k$는 $${v}$ 하나이고, 구하는 합은 $${v}$이다.`,
      ],
    };
  },
  check([a, b]) {
    const [A, B] = [readM(String(a)), readM(String(b))].map((m) =>
      m.map((r) => r.map((s) => int(s))),
    );
    // 성분을 직접 계산한다: (a11+b11k)(a22+b22k) − (a12+b12k) = pk² + qk + r
    const p = B[0][0] * B[1][1];
    const q = A[0][0] * B[1][1] + A[1][1] * B[0][0] - B[0][1];
    const r = A[0][0] * A[1][1] - A[0][1];
    need(p !== 0, "이차방정식이 아닙니다.");
    const D = q * q - 4 * p * r;
    need(D > 0, "서로 다른 두 실근이 없습니다.");
    const s = Math.sqrt(D);
    need(Number.isInteger(s), "근이 정수가 아닙니다.");
    const roots = [(-q - s) / (2 * p), (-q + s) / (2 * p)];
    need(
      roots.every((x) => Number.isInteger(x)),
      "근이 정수가 아닙니다.",
    );
    const e21 = lin(A[1][0], B[1][0]);
    const ok = roots.filter((x) => e21(x) < 0);
    return res(
      ok.reduce((t, x) => t + x, 0),
      [...roots.map((x) => eq("k", x)), ...roots.map((x) => eq("", e21(x)))],
    );
  },
});

export const x402Cells: readonly HighSpec[] = [
  entrySumLinearity,
  cyclicPairSums,
  withTest(systemPositiveRange, sturdy),
  withTest(equalEntriesT, sturdy),
  withTest(productIntegerMin, firmTest),
  withTest(trendNextMonth, sturdy),
  stockLeft,
  withTest(vietaEntries, sturdy),
  withTest(absScalarCases, both(firmTest, seatTest)),
  averageTable,
  withTest(integerEntriesDivisor, steadyTest),
  withTest(productRootPick, sturdy),
];
