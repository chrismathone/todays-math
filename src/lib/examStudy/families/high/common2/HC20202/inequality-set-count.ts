/**
 * HC20202 M6 — A_k = {x ∣ x² − 2kx + sk + t ≤ 0, x 는 실수} 가 무한집합이 되도록 하는 정수 k(|k| ≤ N)의 개수
 * (심화하 서술형 · 묶음 Q · 공통수학1 HC10226 · HC10208 통합).
 *
 * D/4 = k² − sk − t = (k − r₁)(k − r₂). D < 0 이면 늘 양수라 공집합, D = 0 이면 x = k 하나, D > 0 이면 두 근 사이의
 * 모든 실수(무한). 묶음 Q 의 다른 유형(A7)은 방정식의 실근을 세고, 이 유형은 부등식의 해집합이 구간이라는 판단이 결정적이다.
 * 채점 줄 셋의 흔한 오류: D < 0 을 «모든 실수» · D = 0 을 무한 · D > 0 을 «원소 둘» — 끝까지 이으면 모두 다른 개수다.
 * k → −k (x → −x) 로 대칭인 짝은 같은 문항이다.
 *
 * 재검토 HC20202a(결정 14 · 19 · 20 · 붙임 2 의 1 · 3 · 12 · 21): 묻는 것이 무한집합뿐이라 «D > 0» 하나로 바로 푸는 풀이가
 * 모든 기준에서 점수를 받게 기준을 다시 나눈다 — 기준 1 은 D/4 와 k 의 범위, 기준 2 는 D 의 부호마다의 해집합(까닭),
 * 기준 3 은 개수. D < 0 · D = 0 · D > 0 에 관한 흔한 오류는 모두 기준 2 에 둔다. 235 와 같은 꼴(k → −k)인 244 를 뺀다. 심화하.
 */
import { parse } from "../../../reasoning/high/equivalence";
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT, QUAD_FEW } from "./pre";

/** [r₁, r₂, N] */
type A = [number, number, number];
const lin = (r: number) => (r === 0 ? "k" : r < 0 ? `(k+${-r})` : `(k-${r})`);
function polyText(s: number, t: number) {
  const sk =
    s === 0
      ? ""
      : s === 1
        ? "+k"
        : s === -1
          ? "-k"
          : s > 0
            ? `+${s}k`
            : `${s}k`;
  const c = t === 0 ? "" : t > 0 ? `+${t}` : `${t}`;
  return `x^2-2kx${sk}${c}`;
}
export function partsM6(r1: number, r2: number, N: number) {
  const s = r1 + r2;
  const t = -r1 * r2;
  const left = r1 + N;
  const right = N - r2;
  const answer = left + right;
  return {
    s,
    t,
    left,
    right,
    answer,
    errors: {
      emptyAll: answer + (r2 - r1 - 1),
      pointWide: answer + 2,
      twoOnly: 0,
      // 기준 1: k 의 이차부등식 D/4 > 0 의 해를 거꾸로(r₁ < k < r₂) 구함
      flip: r2 - r1 - 1,
      // 기준 3: 끝 값 k = ±N 을 빼고 셈
      edge: answer - 2,
    },
  };
}

/** 정수 a ~ b 의 개수 n — 하나면 «a 의 1개»(재검토 HC20202a 240 · 241) */
const span = (a: number, b: number, n: number) =>
  n === 1 ? `$${a}$의 $1$개` : `$${a}$부터 $${b}$까지 $${n}$개`;
export const inequalitySetCount = spec<A>({
  key: "inequality-set-count",
  format: "서술형",
  difficulty: "심화하",
  title: "매개변수가 든 이차부등식의 해집합 — 공집합 · 원소 하나 · 무한집합",
  ability: "reasoning",
  plan: "판별식을 k 로 인수분해하고, D 의 부호마다 부등식의 해집합이 공집합 · 한 점 · 구간 가운데 무엇인지 정한다.",
  why: "판별식의 부호로 세 경우를 나누고, 이차부등식의 해집합이 각 경우에 공집합 · 원소 하나 · 구간임을 판단해 세야 한다.",
  concepts: [1, 3],
  pre: [DISCRIMINANT, QUAD_FEW],
  bundle: "Q",
  prompt:
    "정수 $k$와 집합 $A_k=\\{x\\mid @\\le 0,\\ x\\text{는 실수}\\}$에 대하여 $|k|\\le @$이고 $A_k$가 무한집합이 되도록 하는 $k$의 개수를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "r₁ −5 ~ 3, r₂ − r₁ 은 2 · 4 · 5 · 6, N 은 max(|r₁|, |r₂|) + 1 ~ + 4",
    when: "흔한 오류 셋의 답이 서로 다르고 정답과도 다르다.",
    branch: "경계가 모두 음이 아님 / 음수가 있다",
    load: "경우 셋",
    // 남길 아홉을 적어 둔다(재검토 HC20202a — 235 와 k → −k 로 같은 244 를 뺌)
    each: () => [
      [-5, 0, 7],
      [0, 4, 6],
      [-5, -3, 8],
      [0, 2, 6],
      [-4, -2, 8],
      [1, 3, 4],
      [-5, -1, 6],
      [0, 6, 10],
      [-5, 1, 8],
    ],
    test: (r1, r2, N) => {
      const t = partsM6(r1, r2, N);
      const errs = Object.values(t.errors);
      return (
        (new Set([...errs, t.answer]).size < errs.length + 1 &&
          "오류의 답이 겹침") ||
        ([N, Math.abs(t.s), Math.abs(t.t), 2].includes(t.answer) &&
          "답이 발문에 있음")
      );
    },
    count: 10,
    // k → −k 로 대칭인 짝은 같은 문항
    twin: (r1, r2, N) => [`${r1},${r2}`, `${-r2},${-r1}`].sort()[0] + `,${N}`,
    // 묶음 Q 의 결정적인 판단(부등식의 해집합은 구간)을 빼고 «D>0 이면 원소 둘»로 보면 무한집합이 없다
    drop: () => "$0$",
    audit: (r1, r2, N) => {
      const t = partsM6(r1, r2, N);
      // 이 감사는 k 마다 x 를 촘촘히 대어 해가 둘보다 많은지(구간) 본다
      let n = 0;
      for (let k = -N; k <= N; k += 1) {
        let hits = 0;
        for (let j = -4000; j <= 4000; j += 1) {
          const x = j / 50;
          if (x * x - 2 * k * x + t.s * k + t.t <= 1e-9) hits += 1;
        }
        if (hits > 1) n += 1;
      }
      return n !== t.answer && "따로 센 개수와 다르다";
    },
  },
  make(r1, r2, N) {
    const t = partsM6(r1, r2, N);
    const f = polyText(t.s, t.t);
    const tail = `${t.s === 0 ? "" : t.s > 0 ? `-${t.s === 1 ? "" : t.s}k` : `+${-t.s === 1 ? "" : -t.s}k`}${t.t === 0 ? "" : t.t > 0 ? `-${t.t}` : `+${-t.t}`}`;
    const quarter =
      r1 === 0
        ? `k${lin(r2)}`
        : r2 === 0
          ? `k${lin(r1)}`
          : `${lin(r1)}${lin(r2)}`;
    return {
      branch: r1 >= 0 ? "경계가 모두 음이 아님" : "음수가 있다",
      slots: [f, N],
      answer: `$${t.answer}$`,
      steps: [
        `$${f}=0$의 판별식을 $D$라 하고 $D$의 부호로 경우를 나눈다.`,
        [
          `$\\dfrac{D}{4}=k^2${tail}=${quarter}$이므로 $D<0$은 $${r1}<k<${r2}$, $D=0$은 $k=${r1}$ 또는 $k=${r2}$, $D>0$은 $k<${r1}$ 또는 $k>${r2}$일 때이다.`,
          `$\\dfrac{D}{4}$는 구했으나 $k$의 범위를 잘못 나누었다.`,
          `무한집합인 경우만 물으므로 $D>0$인 범위 $k<${r1}$ 또는 $k>${r2}$만 구해도 된다.`,
          `$${quarter}>0$의 해를 $${r1}<k<${r2}$로 거꾸로 구했다(답 $${t.errors.flip}$).`,
        ],
        [
          `$D<0$이면 $${f}=(x-k)^2-\\dfrac{D}{4}>0$이 늘 성립하여 해가 없고, $D=0$이면(곧 $k=${r1}$ 또는 $k=${r2}$이면) $(x-k)^2\\le 0$이 되어 해는 $x=k$ 하나뿐이다. $D>0$이면 두 근 사이의 모든 실수가 해이므로 $A_k$가 무한집합일 조건은 $D>0$이다.`,
          `무한집합일 조건이 $D>0$임은 썼으나 $D\\le 0$이면 해가 없거나 하나뿐인 까닭을 밝히지 않았다.`,
          `$D=0$인 두 값 $k=${r1}$, $k=${r2}$를 각각 넣어 해가 하나뿐임을 확인해도 된다. 이차함수의 그래프가 $x$축과 두 점에서 만날 때 두 교점 사이가 해임을 보여도 된다.`,
          `$D<0$이면 모든 실수가 해라고 보았거나(답 $${t.errors.emptyAll}$), $D=0$일 때도 해를 구간으로 보았거나(답 $${t.errors.pointWide}$), $D>0$이면 해가 두 근뿐이라 보았다(답 $0$).`,
        ],
        [
          `$|k|\\le ${N}$에서 $k<${r1}$인 정수는 ${span(-N, r1 - 1, t.left)}, $k>${r2}$인 정수는 ${span(r2 + 1, N, t.right)}이다.`,
          `$D>0$인 범위는 맞으나 $k$의 개수를 잘못 셌다.`,
          `$|k|\\le ${N}$인 정수 $${2 * N + 1}$개에서 유한집합인 $${r2 - r1 + 1}$개를 빼도 되고, 정수 $k$를 하나씩 늘어놓아 세어도 된다.`,
          `끝 값 $k=${-N}$, $k=${N}$을 빼고 세었다(답 $${t.errors.edge}$).`,
        ],
        `따라서 구하는 개수는 $${t.left}+${t.right}=${t.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const m = /^x\^2-(\d*)kx(?:([+-]\d*)k)?([+-]\d+)?$/.exec(String(slots[0]));
    need(m !== null, "식을 읽을 수 없다");
    const b = m![1] === "" ? 1 : Number(m![1]);
    const sTxt = m![2];
    const s =
      sTxt === undefined
        ? 0
        : sTxt === "+"
          ? 1
          : sTxt === "-"
            ? -1
            : Number(sTxt);
    const t = m![3] === undefined ? 0 : Number(m![3]);
    const N = int(slots[1]!);
    // 이 검사는 k 마다 판별식 (bk)² − 4(sk + t) 의 부호를 따로 본다
    const finite: number[] = [];
    let n = 0;
    for (let k = -N; k <= N; k += 1) {
      const D = (b * k) ** 2 - 4 * (s * k + t);
      if (D > 0) n += 1;
      else finite.push(k);
    }
    need(finite.length > 0);
    const lo = finite[0]!;
    const hi = finite[finite.length - 1]!;
    // D/4 = (b/2)²k² − sk − t 가 식 그대로 해설에 있어야 한다 — 상수가 바뀌면 정수 범위가 같아도 이 식이 다르다
    const lead =
      b % 2 === 0
        ? (b / 2) ** 2 === 1
          ? ""
          : `${(b / 2) ** 2}`
        : `\\dfrac{${b * b}}{4}`;
    const sk =
      s === 0
        ? ""
        : s === 1
          ? "-k"
          : s === -1
            ? "+k"
            : s > 0
              ? `-${s}k`
              : `+${-s}k`;
    const c = t === 0 ? "" : t > 0 ? `-${t}` : `+${-t}`;
    const quarter = parse(`${lead}k^2${sk}${c}`);
    return res(n, [quarter, lo, hi], [lo, hi], [lo + N, N - hi]);
  },
});
