/**
 * HC20202 T3 — A_k = {x ∣ |(x − r₁)(x − r₂)| = k, x 는 실수} 의 원소의 개수를 k 마다 세어 더한다
 * (심화상 객관식 · 공통수학1 HC10207 «절댓값 기호를 포함한 방정식의 실근의 개수» 통합).
 *
 * y = |f(x)| 의 그래프는 x 축 아래를 접어 올린 것이라 꼭짓점의 높이 h = ((r₂ − r₁)/2)² 에서 갈린다:
 * k = 0 이면 2, 0 < k < h 이면 4, k = h 이면 3, k > h 이면 2. 오답 후보 다섯(k = h 를 4 · 2 로 셈 · 접힌 부분을 봄 없이 2 ·
 * k > h 도 4 · 범위의 끝 하나를 더 셈) 가운데 넷을 정답의 자리가 돌도록 고른다.
 * x 의 평행이동은 같은 문항이므로 (r₂ − r₁, K, 시작) 이 열쇠다.
 */
import { parse } from "../../../reasoning/high/equivalence";
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { rankedWrongs } from "./pick";
import { ABS_EQ_COUNT } from "./pre";

/** [r₁, w = r₂ − r₁, K, 시작(0 · 1)] */
type A = [number, number, number, number];
function quad(s: number, p: number) {
  const b =
    s === 0
      ? ""
      : s === 1
        ? "-x"
        : s === -1
          ? "+x"
          : s > 0
            ? `-${s}x`
            : `+${-s}x`;
  const c = p === 0 ? "" : p > 0 ? `+${p}` : `${p}`;
  return `x^2${b}${c}`;
}
export function partsT3(w: number, K: number, start: number) {
  const h = (w / 2) ** 2;
  const nAt = (k: number) => (k === 0 ? 2 : k < h ? 4 : k === h ? 3 : 2);
  let answer = 0;
  for (let k = start; k <= K; k += 1) answer += nAt(k);
  const inner = Math.max(0, h - Math.max(start, 1));
  const above = K - h;
  const wrongs: [number, string][] = [
    [answer + 1, "꼭짓점의 높이와 같은 $k$에서도 네 점에서 만난다고 보았다."],
    [answer - 1, "꼭짓점의 높이와 같은 $k$에서 두 점에서 만난다고 보았다."],
    [
      answer - 2 * inner,
      `접어 올린 부분을 보지 않고 $0<k<${h}$에서도 두 개로 세었다.`,
    ],
    [
      answer + 2 * above,
      "꼭짓점보다 높은 $k$에서도 네 점에서 만난다고 보았다.",
    ],
    [
      answer + 2,
      start === 0
        ? "$k=0$일 때도 네 개로 세었다."
        : "$k=0$인 경우까지 더하였다.",
    ],
    [answer - 2, `마지막 $k=${K}$를 빼고 더하였다.`],
    [answer + above, "꼭짓점보다 높은 $k$에서 세 점에서 만난다고 보았다."],
    [answer - inner, `$0<k<${h}$에서도 꼭짓점의 높이에서처럼 세 개로 세었다.`],
  ];
  return { h, nAt, answer, wrongs, inner, above };
}
const targetOf = (w: number, K: number, start: number) =>
  (w + K * 3 + start) % 5;

export const absEquationCounts = spec<A>({
  key: "abs-equation-counts",
  format: "객관식",
  difficulty: "심화상",
  title: "절댓값 기호를 포함한 이차방정식의 해의 집합의 원소의 개수의 합",
  ability: "problem_solving",
  plan: "y=|f(x)| 의 그래프를 그려 꼭짓점의 높이를 구하고, 직선 y=k 와 만나는 점의 수를 k 의 범위마다 센다.",
  why: "x 축 아래를 접어 올린 그래프의 꼭짓점 높이로 k 의 범위를 넷으로 나누고, 경계의 k 에서 만나는 점의 수를 따로 판단해야 한다.",
  concepts: [1, 3],
  pre: [ABS_EQ_COUNT],
  prompt: [
    "음이 아닌 정수 $k$로 만든 집합 $A_k=\\{x\\mid |@|=k,\\ x\\text{는 실수}\\}$에 대하여 $n(A_0)+n(A_1)+\\cdots+n(A_@)$의 값은?",
    "자연수 $k$로 만든 집합 $A_k=\\{x\\mid |@|=k,\\ x\\text{는 실수}\\}$에 대하여 $n(A_1)+n(A_2)+\\cdots+n(A_@)$의 값은?",
  ],
  args: [],
  more: {
    domain:
      "r₁ −4 ~ 3, r₂ − r₁ 은 2 · 4 · 6, K 는 h + 1 ~ h + 5, 0 부터 · 1 부터",
    when: "서로 다른 오답이 넷 이상이다.",
    branch: "0 부터 더함 / 1 부터 더함",
    load: "k 의 범위 넷",
    each: () => {
      const out: A[] = [];
      for (const w of [2, 4, 6])
        for (
          let K = Math.max((w / 2) ** 2 + 1, 4);
          K <= (w / 2) ** 2 + 6;
          K += 1
        )
          for (const start of [0, 1])
            out.push([((w + K + start) % 8) - 4, w, K, start]);
      return out;
    },
    test: (r1, w, K, start) => {
      const t = partsT3(w, K, start);
      const vs = new Set(
        t.wrongs.map(([v]) => v).filter((v) => v !== t.answer && v >= 0),
      );
      const r2 = r1 + w;
      return (
        (vs.size < 4 && "오답이 넷보다 적음") ||
        ([K, Math.abs(r1 + r2), Math.abs(r1 * r2)].includes(t.answer) &&
          "답이 발문에 있음") ||
        (r1 * r2 === 0 && "근에 0")
      );
    },
    count: 10,
    twin: (_r1, w, K, start) => `${w},${K},${start}`,
    audit: (r1, w, K, start) => {
      const t = partsT3(w, K, start);
      // 이 감사는 k 마다 f(x) = k 와 f(x) = −k 의 근을 근의 공식으로 따로 구해 센다
      const r2 = r1 + w;
      let s = 0;
      for (let k = start; k <= K; k += 1) {
        const xs: number[] = [];
        for (const v of k === 0 ? [0] : [k, -k]) {
          const D = (r1 + r2) ** 2 - 4 * (r1 * r2 - v);
          if (D < 0) continue;
          xs.push((r1 + r2 + Math.sqrt(D)) / 2, (r1 + r2 - Math.sqrt(D)) / 2);
        }
        s += xs.filter(
          (x, i) => xs.findIndex((y) => Math.abs(y - x) < 1e-9) === i,
        ).length;
      }
      return s !== t.answer && "근을 따로 구한 합과 다르다";
    },
  },
  make(r1, w, K, start) {
    const t = partsT3(w, K, start);
    const r2 = r1 + w;
    const f = quad(r1 + r2, r1 * r2);
    const p = (r1 + r2) / 2;
    const terms: string[] = [];
    if (start === 0) terms.push("2");
    if (t.inner > 0) terms.push(t.inner === 1 ? "4" : `4\\times ${t.inner}`);
    terms.push("3");
    terms.push(t.above === 1 ? "2" : `2\\times ${t.above}`);
    return {
      branch: start === 0 ? "0 부터 더함" : "1 부터 더함",
      form: start,
      slots: [f, K],
      answer: `$${t.answer}$`,
      steps: [
        `$${f}=(x${r1 < 0 ? `+${-r1}` : `-${r1}`})(x${r2 < 0 ? `+${-r2}` : `-${r2}`})$이므로 $y=${f}$의 그래프는 $x$축과 $x=${r1}$, $x=${r2}$에서 만나고 꼭짓점은 $(${p}, ${-t.h})$이다.`,
        `$y=|${f}|$의 그래프는 $x$축 아래 부분을 접어 올린 것이므로 $x=${p}$에서 높이 $${t.h}$인 봉우리가 생긴다.`,
        `직선 $y=k$와 만나는 점의 수는 ${start === 0 ? "$k=0$이면 $2$, " : ""}${t.h > 1 ? `$0<k<${t.h}$이면 $4$, ` : ""}$k=${t.h}$이면 $3$, $k>${t.h}$이면 $2$이다.`,
        `따라서 구하는 값은 $${terms.join("+")}=${t.answer}$이다.`,
      ],
      wrong: rankedWrongs(t.answer, t.wrongs, targetOf(w, K, start)),
    };
  },
  check(slots, form) {
    const m = /^x\^2(?:([+-]\d*)x)?([+-]\d+)?$/.exec(String(slots[0]));
    need(m !== null, "식을 읽을 수 없다");
    const coef = (s: string | undefined) =>
      s === undefined ? 0 : s === "+" ? 1 : s === "-" ? -1 : Number(s);
    const b = coef(m![1]);
    const c = coef(m![2]);
    const K = int(slots[1]!);
    const start = form === 0 ? 0 : 1;
    // 이 검사는 k 마다 x² + bx + c = ±k 의 판별식으로 실근을 센다 (k > 0 이면 두 방정식은 공통근이 없다)
    const cnt = (D: number) => (D > 0 ? 2 : D === 0 ? 1 : 0);
    let s = 0;
    for (let k = start; k <= K; k += 1)
      s += cnt(b * b - 4 * (c - k)) + (k > 0 ? cnt(b * b - 4 * (c + k)) : 0);
    // 꼭짓점의 높이(−D/4)가 해설에 있어야 한다 — 상수가 바뀌면 높이가 다르다
    const h = (b * b - 4 * c) / 4;
    // x 를 −x 로 바꾼 식도 개수가 같다 — 식 자체가 해설에 있어야 한다
    return res(s, [parse(String(slots[0])), h]);
  },
});
