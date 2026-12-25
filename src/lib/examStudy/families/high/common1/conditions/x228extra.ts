/**
 * HC10228 확장 판의 새 구조.
 *
 * - natural-count-moving-root-range: 한 근이 k인 이차부등식 (x-p)(x-k)<0 (또는 ≤0)의 자연수인 해가 N개가 되도록
 *   하는 실수 k의 범위(p는 2 이상의 자연수). k가 p보다 큰 경우 · 작은 경우 · 같은 경우로 나눈다. k>p이면 움직이는
 *   끝 k가 자연수 N개를 넣고 그 다음 자연수는 빼는 자리를 정한다. k<p이면 p 아래의 자연수가 p-1개(등호가 있으면
 *   p개)뿐이어서, N이 그보다 작으면 끝이 정해지고, 같으면 1에서 끊겨 k가 한없이 작아도 되고, 크면 그 경우가 없다.
 *   등호가 없으면 끝점 k와 같은 정수는 빠지고, 있으면 든다.
 *
 * «정수인 해»로 물으면 x를 -x로 바꾼 부등식(일차항의 부호만 다른 것)의 답이 같아 변조 시험을 지나므로 자연수로 묻는다.
 * 근의 위치(HC10231 · HC10232), 연립이차부등식(HC10230), 제한된 범위(HC10229)는 쓰지 않는다 — 두 근이 p와 k로
 * 바로 나온다.
 */
import { need, put, rat, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { range, sample, sturdyAll } from "../inequalities/xkit";
import { INEQUALITY, SOLVE_QUAD, ineq, polyText } from "./c28a";
import {
  Qn,
  endsOf,
  integersIn,
  kPlus,
  readIneq,
  region,
  regionText,
  xSet,
} from "./check";
import { pquad, ranges, type End } from "./kit";

type Lower = "bounded" | "open" | "none";
/** k<p 쪽이 어떻게 되는가: p 아래(등호가 있으면 p까지)의 자연수의 수와 N을 견준다. */
const lowerOf = (p: number, strict: boolean, N: number): Lower => {
  const most = strict ? p - 1 : p;
  return N < most ? "bounded" : N === most ? "open" : "none";
};
/** (x-p)(x-k) 의 자연수인 해가 N개인 k의 범위(작은 조각부터). 등호가 있고 N=1인 조건은 만들지 않는다. */
function wanted(
  p: number,
  strict: boolean,
  N: number,
): (readonly [End, End])[] {
  const low = lowerOf(p, strict, N);
  const upper: readonly [End, End] = strict
    ? [
        [p + N, false],
        [p + N + 1, true],
      ]
    : [
        [p + N - 1, true],
        [p + N, false],
      ];
  const lower: readonly [End, End] | null =
    low === "none"
      ? null
      : low === "open"
        ? [null, [1, !strict]]
        : strict
          ? [
              [p - N - 1, true],
              [p - N, false],
            ]
          : [
              [p - N, false],
              [p - N + 1, true],
            ];
  return lower ? [lower, upper] : [upper];
}
/** 연속한 자연수 목록의 글(셋 이하면 다 쓰고, 넷 이상이면 처음 둘 · 끝) */
const runT = (lo: number, hi: number) => {
  const list = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  return list.length <= 3
    ? list.map((v) => `$${v}$`).join(", ")
    : `$${lo}$, $${lo + 1}$, $\\cdots$, $${hi}$`;
};
/** 1부터 m까지의 자연수 m개를 이르는 말 */
const fromOne = (m: number) =>
  m === 1 ? "$1$ 하나" : `$1$부터 $${m}$까지 $${m}$개`;

const naturalRoot = spec({
  key: "natural-count-moving-root-range",
  format: "단답형",
  difficulty: "심화중",
  title: "한 근이 k인 이차부등식의 자연수인 해가 N개가 되는 k의 범위",
  ability: "problem_solving",
  plan: "좌변을 (x-p)(x-k)로 인수분해하고, k가 p보다 큰 경우 · 작은 경우 · 같은 경우로 나누어 자연수 N개가 해에 들고 그 다음 자연수는 빠지는 k의 범위를 세운다. p보다 작은 쪽에는 자연수가 몇 개뿐인지 본다.",
  why: "k와 p의 크기를 나누어 해를 쓰고, 끝점이 정수와 같을 때 등호로 그 정수가 드는지 따지며, p보다 작은 쪽의 자연수가 모자라거나 1에서 끊기는지까지 보아 경우를 합쳐야 한다.",
  concepts: [3],
  pre: [SOLVE_QUAD, INEQUALITY],
  prompt: [
    "$x$에 대한 이차부등식 $@<0$의 자연수인 해가 $@$개가 되도록 하는 실수 $k$의 값의 범위를 구하시오.",
    "$x$에 대한 이차부등식 $@\\le 0$의 자연수인 해가 $@$개가 되도록 하는 실수 $k$의 값의 범위를 구하시오.",
  ],
  args: [],
  more: {
    domain: "(x-p)(x-k) (<, ≤) 0 (p는 2~6), 자연수인 해 N은 2~5개",
    when: "등호가 있으면 N이 2 이상이다(N=1이면 k=p도 들어 세 경우가 한 범위로 이어진다 — 따로 두지 않는다).",
    branch:
      "아래쪽은 끝이 정해짐 / 아래쪽은 1에서 끊겨 열림 / 아래쪽에는 자연수가 모자람",
    load: "범위의 끝 11 이하",
    each: () => sample(40, 228, range(2, 6), [true, false], range(2, 5)),
    test: (p, strict, N) =>
      p < 2 ? "p" : !strict && N < 2 && "등호가 있고 N=1",
    // p와 N이 같은 꼴이면 같은 문항이다. 아래쪽의 꼴이 같은 것끼리는 수만 다르므로 갈래의 상한이 막는다.
    twin: (p, strict, N) => `${strict}|${p}|${N}`,
    // x와 k를 함께 옮긴 것(p→p+1)은 1에서 끊기는지(아래쪽의 꼴)가 같으면 같은 문항이다(2026-12-24 검토 83 · 86).
    // 등호만 다른 것도 같은 문항이다(2026-12-24 재검토 61 · 64): ≤ 에서 N개와 < 에서 N-1개는 k의 범위가 등호의 자리만
    // 다르다(p 가 해에 드는지만 갈린다). p 와 «p 를 넣어 센 개수»가 같으면 같은 문항으로 본다.
    same: (p, strict, N) => [
      `자연수해|${strict}|${N}|${lowerOf(p, strict, N)}`,
      `자연수해등호|${p}|${strict ? N + 1 : N}`,
    ],
    count: 5,
  },
  make(p: number, strict: boolean, N: number) {
    need(p >= 2 && (strict || N >= 2), "조건 밖입니다.");
    const poly = pquad([1, 0, 1], [-1, 1, p], [p, 1, 0]);
    const lin = `x-${p}`;
    const fac = `(${lin})(x-k)`;
    const parts = wanted(p, strict, N);
    const low = lowerOf(p, strict, N);
    const most = strict ? p - 1 : p;
    const steps: string[] = [
      `좌변을 인수분해하면 $${poly}=${fac}$이므로 부등식은 $${fac}${strict ? "<" : "\\le "}0$이다.`,
    ];
    steps.push(
      strict
        ? `$k>${p}$이면 해는 $${p}<x<k$이다. 등호가 없으므로 끝점 $k$와 같은 정수는 해에 들지 않는다. 자연수인 해가 ${runT(p + 1, p + N)}뿐이려면 $k$가 $${p + N}$보다 크고 $${p + N + 1}$ 이하여야 하므로 $${p + N}<k\\le ${p + N + 1}$이다.`
        : `$k>${p}$이면 해는 $${p}\\le x\\le k$이다. 등호가 있으므로 끝점 $k$와 같은 정수는 해에 든다. 자연수인 해가 ${runT(p, p + N - 1)}뿐이려면 $k$가 $${p + N - 1}$ 이상이고 $${p + N}$보다 작아야 하므로 $${p + N - 1}\\le k<${p + N}$이다.`,
    );
    const below = strict ? `$k<x<${p}$` : `$k\\le x\\le ${p}$`;
    const pool = `이 범위에 들 수 있는 자연수는 ${fromOne(most)}뿐이다`;
    if (low === "bounded")
      steps.push(
        strict
          ? `$k<${p}$이면 해는 ${below}이다. 자연수인 해가 ${runT(p - N, p - 1)}뿐이려면 같은 까닭으로 $k$가 $${p - N - 1}$ 이상이고 $${p - N}$보다 작아야 하므로 $${p - N - 1}\\le k<${p - N}$이다.`
          : `$k<${p}$이면 해는 ${below}이다. 자연수인 해가 ${runT(p - N + 1, p)}뿐이려면 같은 까닭으로 $k$가 $${p - N}$보다 크고 $${p - N + 1}$ 이하여야 하므로 $${p - N}<k\\le ${p - N + 1}$이다.`,
      );
    else if (low === "open")
      steps.push(
        `$k<${p}$이면 해는 ${below}이고, ${pool}. 이것이 모두 해에 들려면 $1$이 해에 들어야 하므로 $k${strict ? "<" : "\\le "}1$이다. $0$ 이하의 정수는 자연수가 아니므로 $k$가 더 작아져도 자연수인 해는 $${N}$개 그대로이다.`,
      );
    else
      steps.push(
        `$k<${p}$이면 해는 ${below}이고, ${pool}. 따라서 자연수인 해가 $${N}$개일 수 없다.`,
      );
    steps.push(
      strict
        ? `$k=${p}$이면 부등식은 $(${lin})^2<0$이 되어 해가 없다.`
        : `$k=${p}$이면 부등식은 $(${lin})^2\\le 0$이 되어 해는 $x=${p}$ 하나뿐이다.`,
      `따라서 구하는 범위는 ${ranges(parts)}이다.`,
    );
    return {
      branch:
        low === "bounded"
          ? "아래쪽은 끝이 정해짐"
          : low === "open"
            ? "아래쪽은 1에서 끊겨 열림"
            : "아래쪽에는 자연수가 모자람",
      form: strict ? 0 : 1,
      slots: [poly, `${N}`],
      answer: ranges(parts),
      steps,
    };
  },
  check([f, count], form) {
    const N = Number(count);
    need(Number.isInteger(N) && N >= 1, "자연수의 개수가 아닙니다.");
    const rel = form ? "\\le " : "<";
    const { f: left } = readIneq(ineq(f, rel));
    // k가 정수를 지날 때만 자연수인 해의 개수가 바뀔 수 있다. 그 자리와 사이를 모두 넣어 본다.
    const events = Array.from({ length: 81 }, (_, i) => kPlus(Qn(40 - i)));
    const ps = region(
      (v) =>
        integersIn(xSet(`${polyText(put(left, "k", rat(v)))}${rel}0`)).filter(
          (x) => x >= 1,
        ).length === N,
      events,
    );
    return res(regionText(ps), endsOf(ps).map(rat));
  },
});

// 미리 보기는 쌍마다 하나(같은 쌍은 같은 문항이다).
export const X228_EXTRA: readonly HighSpec[] = sturdyAll([naturalRoot], 1);
