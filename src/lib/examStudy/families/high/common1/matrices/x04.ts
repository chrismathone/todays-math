/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판(공통수학1 3만 문항 계획 3절). 공개한 `m04a` · `m04b` · `m04c`는 고치지 않는다.
 *
 * 앞 차시(HC10403 `x03.ts`)와 같은 기준을 따른다.
 * - «같은 수» 열쇠(`xkit.ts`)는 실수배 · 부호 · 전치 · 성분 맞바꿈을 지우고, 이 차시에서는 단위행렬의 실수배를 더한
 *   것(평행이동)도 지운다: AB-BA · (A+B)²-(A²+2AB+B²) · AB=BA는 A, B에 kE를 더해도 그대로라, 대각 성분 하나를 0으로
 *   맞춘 행렬로 센다(`shifted`). 두 행렬을 맞바꾸어도 같은 판단이면 두 순서 가운데 하나로 센다(`either`).
 * - 답이 주기나 몇 개의 수로만 정해지는 유형(되풀이되는 거듭제곱 · A+B의 성분의 합)은 답을 정하는 수를 열쇠에 넣어,
 *   행렬만 다르고 답을 내는 계산이 같은 문항을 거른다.
 * - 판단이 같은 묶음(한 유형)은 늘린 것만 세어 다섯까지. 객관식은 정답 번호가 한 번호에 셋 중 하나를 넘지 않게 센다.
 * - 역행렬 · 행렬식 · 케일리-해밀턴 정리 · 일차변환은 쓰지 않는다(공개한 판의 풀이 함수 그대로).
 *
 * - 행렬 하나가 답을 정하는 유형(A³=±E · A²=O인 행렬)은 그 행렬(전치 · 부호 · 맞바꿈 · 실수배를 지운 것)을 열쇠로
 *   삼아, 빈칸 자리 · 지수 · 상한만 다른 짝을 같은 문항으로 본다(HC10404 검토 «같은 문항»). 그래서 A³=±E인 성분 ±7의
 *   행렬(네 가지)을 쓰는 네 유형은 하나씩만 늘린다.
 * - 행렬을 관계식으로만 주는 유형(세제곱의 합과 차)은 A, B를 먼저 정하고 발문의 수를 만든다(검토 114).
 *
 * 늘리지 않는 유형과 까닭:
 * - zero-product-claims · period-commute-claims: ㄱ · ㄴ · ㄷ의 참 거짓과 오답의 까닭(«어느 진술을 거꾸로 읽었나»)이
 *   행렬마다 달라, 조건을 바꾸었을 때 그 조합이 실제 잘못으로 설명되는지 기계로 다 확인하지 못했다(HC10403의
 *   product-claims와 같은 까닭).
 * - commuting-square-root: B² 전체를 주면 A와 AB=BA 없이도 B가 정해진다(검토 88~92). B²의 두 성분만 주는 새 구조
 *   commuting-root-entries(`x04extra.ts`)로 옮겼다.
 */
import { retext, signSafe } from "../../more";
import { more, type HighCase, type HighExpansion } from "../../spec";
import {
  add,
  eye,
  frT,
  kx,
  linT,
  mat,
  mul,
  pow,
  same,
  sub,
  total,
  type M,
} from "./kit";
import { m04a } from "./m04a";
import { m04b } from "./m04b";
import { m04c } from "./m04c";
import { rootKeys, x04extra } from "./x04extra";
import { x04new } from "./x04new";
import { x04new2 } from "./x04new2";
import {
  draw,
  m2,
  marks,
  nonzero,
  pairKey,
  remark,
  scaled,
  span,
  squareKey,
  squareKeys,
  steady,
} from "./xkit34";

const published = [...m04a, ...m04b, ...m04c];
const specOf = (key: string) => published.find((s) => s.key === key)!;
type Mark = Exclude<HighCase["steps"][number], string>;
/** 채점 줄 가운데 k번째(0부터) */
const markAt = (item: HighCase, k: number) => {
  const at = marks(item)[k];
  return [at, item.steps[at] as Mark] as const;
};
const swap = (
  item: HighCase,
  at: number,
  line: HighCase["steps"][number],
): HighCase => ({
  ...item,
  steps: item.steps.map((l, i) => (i === at ? line : l)),
});
/** 수 뒤의 조사: 끝자리를 읽은 소리로 고른다(0 영 · 1 일 · 3 삼 · 6 육 · 7 칠 · 8 팔은 받침이 있다). */
const hasCoda = (t: string) => {
  const c = t.replace(/[$)}\s]+$/, "").slice(-1);
  return /\d/.test(c) ? "013678".includes(c) : !/[a-zA-Z]/.test(c);
};
const eun = (t: string) => (hasCoda(t) ? "은" : "는");
const eul = (t: string) => (hasCoda(t) ? "을" : "를");
const powName = (r: number) => (r === 0 ? "E" : r === 1 ? "A" : `A^${r}`);
/** 보기 다섯에서 부호 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 다시 놓는다. 마지막 조건(0~4)이 정답 자리의 목표다. */
const unsigned = (item: HighCase, ...args: unknown[]) =>
  signSafe(item, Number(args[args.length - 1]));
const big = (vs: readonly number[], lim: number) =>
  vs.some((v) => Math.abs(v) > lim);
const POS4 = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
] as [number, number][];
const OFF = [
  [0, 1],
  [1, 0],
] as [number, number][];
const UNDER = span(0, 4);
/** 단위행렬의 실수배를 빼어 (2, 2) 성분을 0으로 맞춘 행렬. kE를 더해도 그대로인 판단의 열쇠에 쓴다. */
const shifted = (A: M) => sub(A, kx(A[1][1], eye()));
/**
 * difference-of-squares-unknown: A=(a, x; b, c)와 B에서 «AB+BA=O»로 잘못 세운 조건의 (1, 1) 성분으로 구한 x
 * (AB의 (1, 1) 성분 ap+rx, BA의 (1, 1) 성분 pa+qb).
 */
/**
 * rank-one-power: A=(a, p; q, b), A²=kA에서 기준 1의 흔한 오류 «kA의 (1, 2) 성분을 k로 보아 a+b=k/p»를 이어 간 끝.
 * a의 이차방정식(a²-ka+pq=0)은 그대로이고 b=k/p-a, a<b로 근 하나를 고른다. 고를 근이 하나가 아니면 `undefined`.
 */
function ropSlip(
  k: number,
  p: number,
  q: number,
  n: number,
  [i]: readonly number[],
) {
  const r = Math.sqrt(k * k - 4 * p * q);
  const sum = k / p;
  const good = [(k - r) / 2, (k + r) / 2].filter((a) => a < sum - a);
  if (good.length !== 1) return undefined;
  const [a] = good;
  const b = sum - a;
  return { a, b, v: k ** (n - 1) * (i ? b : a) };
}
/**
 * absorbing-pair: AB=A, BA=B, A+B=S(S²=2S)에서 채점 기준 1~4의 흔한 오류를 끝까지 이은 모든 성분의 합
 * (HC10404 재검토 1~3). 정답은 (2^(p-1)+1)×(S의 성분의 합)이다.
 * - 기준 1 «B=E»: A=S-E이고 A²=E이다. 기준 2 «A=E»: B=S-E이다. 두 행렬로 식을 직접 계산한다.
 * - 기준 3: p=2이면 (A+B)²을 A²+B²=A+B로, p≥3이면 (A+B)^p를 2^p(A+B)로 본다.
 * - 기준 4: A, B의 거듭제곱(곱)의 합을 빠뜨린다.
 */
export function absorbSlips(
  S: M,
  form: number,
  p: number,
  ks: readonly number[],
) {
  const t = total(S);
  const c = 2 ** (p - 1);
  const end = (A: M, B: M) => {
    const rest =
      form === 0
        ? add(pow(A, ks[0]), pow(B, ks[1]))
        : add(
            mul(pow(A, ks[0]), pow(B, ks[1])),
            mul(pow(B, ks[2]), pow(A, ks[3])),
          );
    return total(add(pow(add(A, B), p), rest));
  };
  const S1 = sub(S, eye());
  return {
    answer: (c + 1) * t,
    S1,
    ends: [
      end(S1, eye()),
      end(eye(), S1),
      p === 2 ? 2 * t : (2 ** p + 1) * t,
      c * t,
    ] as const,
  };
}
/** commuting-cube-identity: 한 성분을 비운 열쇠(전치 · 부호를 지운다). 한 성분만 다른 두 행렬이 열쇠 하나를 함께 갖는다. */
const oneOff = (X: M) =>
  [X, m2(X[0][0], X[1][0], X[0][1], X[1][1])]
    .flatMap((Y) => [Y.flat(), Y.flat().map((v) => -v)])
    .flatMap((f) =>
      f.map((_, i) => `cci1:${f.map((v, j) => (j === i ? "*" : v)).join(",")}`),
    );
/** 수 뒤의 «로/으로»: 끝자리 0 · 3 · 6(영 · 삼 · 육)은 «으로» */
const ro = (n: number) => ("036".includes(String(n).slice(-1)) ? "으로" : "로");
/** commuting-form: A의 꼴과 두 합 T(모든 성분), S(제1행 또는 제1열)로 정해지는 B */
const cfB = (A: M, T: number, S: number) => {
  const [x, o] = [T - S, 2 * S - T];
  return A[1][0] === 0 ? m2(x, o, 0, x) : m2(x, 0, o, x);
};
const dsuSlip = (a: number, b: number, B: M) => {
  const [[p, q], [r]] = B;
  return -(2 * a * p + q * b) / r;
};
/** 두 행렬을 맞바꾸어도 같은 판단이면 두 순서의 열쇠 가운데 하나 */
const either = (A: M, B: M) => [pairKey(A, B), pairKey(B, A)].sort()[0];
/** 정수 성분 ±lim 안에서 대각합 t, 행렬식 d인 2×2 행렬(대각합 · 행렬식은 고르는 데만 쓴다) */
function withTraceDet(t: number, d: number, lim: number): number[][][] {
  const out: number[][][] = [];
  for (let a = -lim; a <= lim; a++)
    for (let b = -lim; b <= lim; b++) {
      if (b === 0) continue;
      const e = t - a;
      const c = (a * e - d) / b;
      if (Number.isInteger(c) && Math.abs(c) <= lim && Math.abs(e) <= lim)
        out.push(m2(a, b, c, e));
    }
  return out;
}
/** A³=E(s=1) · A³=-E(s=-1)인 정수 행렬. 대각합이 -s, 행렬식이 1이다. */
const cubeRoots = (s: number, lim: number) => withTraceDet(-s, 1, lim);
/** A²=E인 정수 행렬(±E 말고). (1, 2) 성분이 0인 것은 전치로 더한다(공개한 판의 B=(-1, 0; 1, 1) 꼴). */
const involutions = (lim: number) => {
  const up = withTraceDet(0, -1, lim);
  return [
    ...up,
    ...up
      .filter((A) => A[1][0] === 0)
      .map((A) => m2(A[0][0], 0, A[0][1], A[1][1])),
  ];
};
/** A²=A인 정수 행렬(O, E 말고) */
const idempotents = (lim: number) => withTraceDet(1, 0, lim);
/** 후보 목록에서 지문으로 고른 n개(목록이 짧으면 전부) */
const pick = <T>(salt: string, list: readonly T[], n: number) =>
  draw(salt, n, span(0, list.length - 1)).map(([i]) => list[i]);

export const x04: HighExpansion = {
  lesson: "HC10404",
  extra: x04extra,
  // x2의 새 유형은 늘린 판과 extra를 다 고른 뒤에 고른다(앞의 문항이 글자까지 그대로).
  late: [...x04new, ...x04new2],
  // 늘리지 않는 공개 유형의 «같은 수» 열쇠: 두 행렬의 짝(맞바꿈 · 평행이동을 지운다).
  same: {
    "zero-product-claims": (A: M, B: M) => [either(A, B)],
    "period-commute-claims": (A: M, B: M) => [either(A, B), ...squareKeys(A)],
  },
  more: {
    /* ── 기본 ── */
    "commutator-entry": more<[M, M, [number, number], number]>({
      domain: "두 2×2 행렬의 성분 ±1~4, 묻는 자리 넷, 정답 자리 0~4",
      when: "AB와 BA의 그 성분이 다르다(풀이 함수가 던진다).",
      branch: "대각선 위 / 밖의 성분(판단은 같아 다섯까지)",
      load: "정답의 절댓값 30 이하",
      each: () =>
        draw(
          "x04-commutator",
          1500,
          ...Array(8).fill(nonzero(4)),
          span(0, 3),
          UNDER,
        ).map(
          ([a, b, c, d, e, f, g, h, at, u]) =>
            [m2(a, b, c, d), m2(e, f, g, h), POS4[at], u] as [
              M,
              M,
              [number, number],
              number,
            ],
        ),
      test: (A, B, [i, j]) =>
        big([sub(mul(A, B), mul(B, A))[i][j]], 30) && "수가 큼",
      // AB-BA는 A, B에 kE를 더해도, 두 행렬을 맞바꾸어도(부호만 바뀐다) 같은 판단이다.
      same: (A, B) => [`cm:${either(shifted(A), shifted(B))}`],
      patch: unsigned,
      count: 5,
    }),
    "shift-product-entry": more<[M, M, number, [number, number], number]>({
      domain:
        "두 2×2 행렬의 성분 ±1~4, 빼는 수 k 1~4, 묻는 자리 넷, 정답 자리 0~4",
      when: "공개한 판과 같다(풀이 함수가 던진다).",
      branch: "빼는 성분 kB의 그 성분이 양수 / 음수",
      load: "정답의 절댓값 30 이하",
      each: () =>
        draw(
          "x04-shift-product",
          1500,
          ...Array(8).fill(nonzero(4)),
          span(1, 4),
          span(0, 3),
          UNDER,
        ).map(
          ([a, b, c, d, e, f, g, h, k, at, u]) =>
            [m2(a, b, c, d), m2(e, f, g, h), k, POS4[at], u] as [
              M,
              M,
              number,
              [number, number],
              number,
            ],
        ),
      test: (A, B, k, [i, j]) =>
        big([mul(sub(A, kx(k, eye())), B)[i][j]], 30) && "수가 큼",
      // 계산하는 것은 (A-kE)B이므로 A-kE와 B의 짝으로 센다.
      same: (A, B, k) => [pairKey(sub(A, kx(k, eye())), B)],
      patch: unsigned,
      count: 5,
    }),
    "zero-product-unknown": more<[M, number, number]>({
      domain: "A의 제1행 p, q ±1~4와 제2행의 배수 ±1~3, B의 성분 r, s ±1~8",
      when: "x, y가 0이 아닌 정수(풀이 함수가 던진다).",
      branch: "제2행이 제1행의 양수배 / 음수배",
      load: "주어진 수 30 이하",
      each: () =>
        draw(
          "x04-zero-unknown",
          1500,
          nonzero(4),
          nonzero(4),
          [-3, -2, -1, 2, 3],
          nonzero(8),
          nonzero(8),
        ).map(
          ([p, q, m, r, s]) =>
            [m2(p, q, m * p, m * q), r, s] as [M, number, number],
        ),
      test: (A, r, s) => big([...A.flat(), r, s], 30) && "수가 큼",
      // 답 xy는 제1행의 비와 r, s로만 정해진다. 제2행의 배수와 r, s의 부호를 함께 바꾼 것은 같은 문항이다.
      same: (A, r, s) => [`zpu:${scaled([A[0]])},${r * s},${Math.abs(r)}`],
      count: 3,
    }),
    "swap-power-entry": more<[number, number, number, [number, number]]>({
      domain: "A=(0, a; b, 0)의 a, b ±1~4, 지수 4~9, 묻는 자리 넷",
      when: "답이 0이 아니다(풀이 함수가 던진다).",
      branch: "지수가 짝수 / 홀수",
      load: "정답의 절댓값 300 이하",
      each: () =>
        draw(
          "x04-swap-power",
          800,
          nonzero(4),
          nonzero(4),
          span(4, 9),
          span(0, 3),
        ).map(([a, b, n, at]) => [a, b, n, POS4[at]]),
      test: (a, b, n, [i, j]) =>
        big([pow(m2(0, a, b, 0), n)[i][j]], 300) && "수가 큼",
      same: (a, b) => squareKeys(m2(0, a, b, 0)),
      count: 3,
    }),
    "square-of-sum-gap": more<[M, M, [number, number]]>({
      domain: "두 2×2 행렬의 성분 ±1~3, 묻는 자리 넷",
      when: "AB와 BA의 그 성분이 다르다(풀이 함수가 던진다).",
      branch: "대각선 위 / 밖의 성분",
      load: "정답의 절댓값 30 이하",
      each: () =>
        draw("x04-sum-gap", 1500, ...Array(8).fill(nonzero(3)), span(0, 3)).map(
          ([a, b, c, d, e, f, g, h, at]) =>
            [m2(a, b, c, d), m2(e, f, g, h), POS4[at]] as [
              M,
              M,
              [number, number],
            ],
        ),
      test: (A, B, [i, j]) =>
        big([sub(mul(B, A), mul(A, B))[i][j]], 30) && "수가 큼",
      // 답은 BA-AB의 성분이라 commutator-entry와 같은 열쇠로 센다(같은 두 행렬을 두 유형에 쓰지 않는다).
      same: (A, B) => [`cm:${either(shifted(A), shifted(B))}`],
      count: 3,
    }),
    "expand-with-identity": more<[M, number, number, [number, number]]>({
      domain: "A의 성분 -2~3, p, q ±1~3, 묻는 자리 넷",
      when: "답이 0이 아니고 p+q가 0이 아니다(풀이 함수가 던진다).",
      branch: "대각선 위 / 밖의 성분",
      load: "정답의 절댓값 40 이하",
      each: () =>
        draw(
          "x04-expand-identity",
          1500,
          ...Array(4).fill(span(-2, 3)),
          nonzero(3),
          nonzero(3),
          span(0, 3),
        ).map(
          ([a, b, c, d, p, q, at]) =>
            [m2(a, b, c, d), p, q, POS4[at]] as [
              M,
              number,
              number,
              [number, number],
            ],
        ),
      test: (A, p, q, [i, j]) => {
        const X = add(A, kx(p, eye()));
        const Y = add(A, kx(q, eye()));
        return (
          (p === q && "두 식이 같음") ||
          (big([mul(X, Y)[i][j]], 40) && "수가 큼")
        );
      },
      // 곱하는 두 행렬 A+pE, A+qE의 짝(두 순서는 같은 곱)으로 센다.
      same: (A, p, q) => [either(add(A, kx(p, eye())), add(A, kx(q, eye())))],
      count: 3,
    }),

    /* ── 응용 ── */
    "cube-unit-power": more<[M, number]>({
      domain: "A³=E 또는 A³=-E인 정수 행렬(성분 ±7), 지수 10~40",
      when: "보기 다섯이 서로 다르고 실제 잘못으로 설명된다(풀이 함수가 던진다).",
      branch: "세제곱이 단위행렬 / 단위행렬의 음수",
      load: "성분 ±7",
      each: () => {
        const As = [...cubeRoots(1, 7), ...cubeRoots(-1, 7)];
        return draw(
          "x04-cube-unit",
          1500,
          span(0, As.length - 1),
          span(10, 40),
        ).map(([i, n]) => [As[i], n] as [M, number]);
      },
      // 행렬 A(부호 · 전치 · 맞바꿈 · 실수배를 지운 것) 하나에 한 문항: 전치하거나 부호를 바꾼 행렬에 지수만 다른
      // 짝은 같은 문항으로 본다(검토 23 · 27, 26 · 공개-32, 24 · 공개-33).
      // A³=±E인 작은 정수 행렬은 몇 가지뿐이라 다른 유형과 열쇠를 나누지 않는다(묻는 것이 달라 다른 문항이다).
      same: (A) => squareKeys(A, "cup:"),
      // 성분 하나의 부호를 바꾸어도 A³=±E이고 답이 같은 행렬이 있다(발문의 수가 답에 닿지 않는다).
      audit: (...a) => steady(specOf("cube-unit-power"), a),
      // A³=±E인 성분 ±7의 정수 행렬은 전치 · 부호 · 맞바꿈 · 실수배를 지우면 네 가지뿐이고(bc=-(a²+a+1)의 1 · 3 · 7 ·
      // 21), 공개한 다섯 문항이 셋을 쓴다. 남은 하나만 늘린다(cube-condition-power · periodic-power-sum ·
      // sum-zero-count도 같은 까닭으로 하나씩).
      count: 1,
    }),
    "unit-square-difference": more<[M, number, [number, number], number]>({
      domain: "A의 성분 ±1~5, k 1~5, 묻는 자리 넷, 정답 자리 0~4",
      when: "공개한 판과 같다(풀이 함수가 던진다).",
      branch: "묻는 성분이 양수 / 음수",
      load: "정답의 절댓값 80 이하",
      each: () =>
        draw(
          "x04-unit-square",
          1500,
          ...Array(4).fill(nonzero(5)),
          span(1, 5),
          span(0, 3),
          UNDER,
        ).map(
          ([a, b, c, d, k, at, u]) =>
            [m2(a, b, c, d), k, POS4[at], u] as [
              M,
              number,
              [number, number],
              number,
            ],
        ),
      test: (A, k, [i, j]) => big([4 * k * A[i][j]], 80) && "수가 큼",
      // 답은 4kA의 성분이라 A(실수배를 지운 것)로 센다. k만 다른 것은 같은 문항이다.
      same: (A) => squareKeys(A),
      patch: unsigned,
      count: 5,
    }),
    "distribute-given-products": more<[M, M, number, number]>({
      domain: "AB, AC의 성분 -2~5, 묻는 식의 계수 p, q ±1~3",
      when: "묻는 식이 주어진 두 식의 실수배가 아니고 주어진 행렬의 성분의 합이 답과 다르다(풀이 함수가 던진다).",
      branch: "합과 차의 곱이 주어짐 / 두 합의 곱이 주어짐",
      load: "정답의 절댓값 60 이하",
      each: () =>
        draw(
          "x04-distribute",
          2000,
          ...Array(8).fill(span(-2, 5)),
          nonzero(3),
          nonzero(3),
        ).map(
          ([a, b, c, d, e, f, g, h, p, q]) =>
            [m2(a, b, c, d), m2(e, f, g, h), p, q] as [M, M, number, number],
        ),
      test: (P, Q, p, q) =>
        (total(P) === 0 && "AB의 성분의 합이 0") ||
        (total(Q) === 0 && "AC의 성분의 합이 0") ||
        (big([p * total(P) + q * total(Q)], 60) && "수가 큼"),
      // AB, AC가 같으면 묻는 계수만 다른 같은 문항이다. 두 행렬은 맞바꾸어도 같다.
      same: (P, Q) => [
        `dgp:${[JSON.stringify(P), JSON.stringify(Q)].sort().join("|")}`,
      ],
      count: 5,
    }),
    "associate-shortcut": more<[M, M, M]>({
      domain:
        "A의 성분 ±1~4, B의 성분 ±1~3(BC가 단위행렬의 실수배가 되게 C를 B에서 만든다)",
      when: "BC가 단위행렬의 실수배이다(풀이 함수가 던진다).",
      branch: "BC가 단위행렬의 양수배 / 음수배",
      load: "C의 성분 ±12, 정답의 절댓값 80 이하",
      each: () => {
        const out: [M, M, M][] = [];
        for (const [a, b, c, d, e, f, g, h, k] of draw(
          "x04-associate",
          3000,
          ...Array(4).fill(nonzero(4)),
          ...Array(4).fill(nonzero(3)),
          [-3, -2, -1, 1, 2, 3],
        )) {
          const det = e * h - f * g;
          if (det === 0) continue;
          // C = k·(B의 수반행렬): BC = k·det·E
          out.push([
            m2(a, b, c, d),
            m2(e, f, g, h),
            m2(k * h, -k * f, -k * g, k * e),
          ]);
        }
        return out;
      },
      // A의 성분의 합이 0이면 B, C와 상관없이 답이 0이다(조건 B, C를 쓰지 않는 문항).
      test: (A, B, C) =>
        (total(A) === 0 && "A의 성분의 합이 0") ||
        (big(C.flat(), 12) && "C의 수가 큼") ||
        (big([total(mul(mul(A, B), C))], 80) && "수가 큼"),
      // 답은 BC=kE의 k와 A의 성분의 합으로 정해진다. 같은 A는 같은 문항으로 센다.
      same: (A) => squareKeys(A, "as:"),
      count: 5,
    }),
    "difference-of-squares-unknown": more<[number, number, number, M, number]>({
      domain:
        "B의 성분 -3~4, A=αE+βB(α -3~3, β ±1~2)로 만들어 AB=BA가 되게 한다",
      when: "x가 (1, 1) 말고 다른 성분으로도 정해지고 흔한 오류가 답을 내지 않는다(풀이 함수가 던진다).",
      branch: "x가 양수 / 음수",
      load: "성분 ±9",
      each: () => {
        const out: [number, number, number, M, number][] = [];
        for (const [p, q, r, s, al, be] of draw(
          "x04-diff-squares",
          3000,
          ...Array(4).fill(span(-3, 4)),
          span(-3, 3),
          [-2, -1, 1, 2],
        )) {
          const A = add(kx(al, eye()), kx(be, m2(p, q, r, s)));
          out.push([A[0][0], A[1][0], A[1][1], m2(p, q, r, s), A[0][1]]);
        }
        return out;
      },
      // 기준 1 · 3의 흔한 오류(아래 patch)는 그대로 이어 가면 정답과 다른 x 하나에 닿아야 한다(HC10404 재검토 2).
      test: (a, b, c, B, x) =>
        (x === 0 && "x가 0") ||
        (big([a, b, c, x, ...B.flat()], 9) && "수가 큼") ||
        (B[1][0] === B[0][1] && "기준 3의 오류가 x를 정하지 않음") ||
        (dsuSlip(a, b, B) === x && "기준 1의 오류로도 같은 x"),
      // A는 E와 B로 정해지므로, B에서 단위행렬의 실수배를 지운 것으로 센다.
      same: (_a, _b, _c, B) => squareKeys(shifted(B), "dsu:"),
      // 허용한 다른 풀이 둘이 이어지는 기준에서도 점수를 받게 한다(검토 47~51, 배점 합은 그대로).
      // - (2, 2) 성분을 견주는 풀이: 기준 2 · 3에 AB · BA의 (2, 2) 성분을 적는다.
      // - (A+B)(A-B)와 A²-B²을 따로 계산해 (1, 1) 성분을 견주는 풀이: 기준 1~4에 그 계산을 적는다.
      patch: (item, a, b, c, B, x) => {
        const [[p, q], [r, s]] = B;
        const L = linT([b - r, 0, a * a - p * p + q * (b - r)]);
        const R = linT([b, 0, a * a - p * p - q * r]);
        // 따로 계산한 두 (1, 1) 성분이 같은 x를 내는지 확인한다.
        if (
          (b - r) * x + a * a - p * p + q * (b - r) !==
          b * x + a * a - p * p - q * r
        )
          throw Error("따로 계산한 성분이 x를 내지 않습니다.");
        const ab22 = `${b * q + c * s}`;
        const ba22 = linT([r, 0, s * c]);
        const [i1, m1] = markAt(item, 0);
        const [i2, m2_] = markAt(item, 1);
        const [i3, m3] = markAt(item, 2);
        const [i4, m4] = markAt(item, 3);
        const apart = `$(A+B)(A-B)$와 $A^2-B^2$을 따로 계산하는 풀이`;
        // 흔한 오류를 끝까지 이어지는 것으로 바꾼다(HC10404 재검토 2): 기준 1은 «늘 성립한다»(x가 정해지지 않음) 대신
        // 부호를 잘못 펼친 조건 AB+BA=O, 기준 3은 «BA도 A의 제1행과 B의 제1열»(기준 2와 같은 식) 대신 B의 제1행과
        // A의 제1행을 곱한 것.
        const slip = dsuSlip(a, b, B);
        const ab11 = linT([r, 0, a * p]);
        const rowRow = linT([q, 0, p * a]);
        let out = swap(
          item,
          i1,
          remark(m1, {
            alternative: `${m1[2]} ${apart}는 두 행렬을 각각 계산하는 식을 세웠으면 이 기준을 채운 것으로 본다.`,
            error: `$(A+B)(A-B)$를 펼칠 때 $BA$의 부호를 잘못 써서 $A^2-AB-BA-B^2$으로 보아 조건을 $AB+BA=O$로 세웠다. 이대로 $(1, 1)$ 성분을 견주면 $${linT([r, 0, a * p + p * a + q * b])}=0$에서 $x=${frT(slip)}$이 된다.`,
          }),
        );
        out = swap(
          out,
          i2,
          remark(m2_, {
            alternative: `${m2_[2]} ${r !== 0 ? `$(2, 2)$ 성분을 견주는 풀이에서는 $AB$의 $(2, 2)$ 성분 $${ab22}$${eul(ab22)}, ` : ""}${apart}에서는 $(A+B)(A-B)$의 $(1, 1)$ 성분 $${L}$${eul(L)} 바르게 구하면 이 기준을 채운다.`,
          }),
        );
        out = swap(
          out,
          i3,
          remark(m3, {
            alternative: `${m3[2]} ${r !== 0 ? `$(2, 2)$ 성분을 견주는 풀이에서는 $BA$의 $(2, 2)$ 성분 $${ba22}$${eul(ba22)}, ` : ""}${apart}에서는 $A^2-B^2$의 $(1, 1)$ 성분 $${R}$${eul(R)} 바르게 구하면 이 기준을 채운다.`,
            error: `$BA$의 $(1, 1)$ 성분을 $B$의 제$1$행과 $A$의 제$1$행을 곱하여 $${rowRow}$로 놓았다. 이대로 $${ab11}=${rowRow}$을 풀면 $x=0$이 된다.`,
          }),
        );
        return swap(
          out,
          i4,
          remark(m4, {
            alternative: `${m4[2]} ${apart}에서 두 $(1, 1)$ 성분을 견준 등식 $${L}=${R}$${eul(R)} 풀어도 $x=${x}$이다.`,
          }),
        );
      },
      count: 5,
    }),
    "zero-product-reversed": more<[number, number, [number, number], number]>({
      domain:
        "A의 (1, 2) · (2, 1) 성분 p, q ±1~6, B의 제1열 u, w ±1~4, 제2열의 배수 k ±1~3",
      when: "a, b가 정수이고 흔한 오류가 답을 내지 않는다(풀이 함수가 던진다).",
      branch: "B의 제2열이 제1열의 양수배 / 음수배",
      load: "정답의 절댓값 80 이하",
      each: () =>
        draw(
          "x04-zero-reversed",
          2000,
          nonzero(6),
          nonzero(6),
          nonzero(4),
          nonzero(4),
          nonzero(3),
        ).map(
          ([p, q, u, w, k]) =>
            [p, q, [u, w], k] as [number, number, [number, number], number],
        ),
      test: (p, q, [u, w], k) => {
        const [a, b] = [(-p * w) / u, (-q * u) / w];
        return (
          big([a, b, total(mul(m2(u, k * u, w, k * w), m2(a, p, q, b)))], 80) &&
          "수가 큼"
        );
      },
      // B의 제1열을 실수배 하면 a, b는 그대로이고 답만 실수배가 된다.
      same: (p, q, [u, w], k) => [`zpr:${p},${q},${scaled([[u, w]])},${k}`],
      count: 5,
    }),

    /* ── 심화하 ── */
    "involution-product-power": more<
      [M, number, number, number, number, [number, number]]
    >({
      domain:
        "A의 성분 -3~3, B=(x, f; g, x)의 f, g -3~3과 x -3~3(공개한 판처럼 f, g의 0도 쓴다), 홀수 지수 5~15, 보기 자리",
      when: "(AB)²이 단위행렬의 실수배이고 AB는 아니다(풀이 함수가 던진다).",
      branch: "k가 양수 / 음수",
      load: "보기 행렬의 성분 ±400",
      each: () =>
        draw(
          "x04-involution-product",
          8000,
          ...Array(4).fill(span(-3, 3)),
          span(-3, 3),
          span(-3, 3),
          span(-3, 3),
          [5, 7, 9, 11, 13, 15],
          span(0, 3),
        ).map(
          ([a, b, c, d, f, g, x, n, at]) =>
            [m2(a, b, c, d), f, g, x, n, POS4[at]] as [
              M,
              number,
              number,
              number,
              number,
              [number, number],
            ],
        ),
      test: (A, f, g, x, n) =>
        big(pow(mul(A, m2(x, f, g, x)), n).flat(), 400) && "수가 큼",
      same: (A, f, g, x) => [pairKey(A, m2(x, f, g, x))],
      // 검토 57~61:
      // - «만족시키지 않아 버린다»를 «만족시키지 않으므로 x=…은 버린다»로, «8(x+1)x=0»을 «8x(x+1)=0»으로 쓴다.
      // - k가 양수이면 보기를 제곱해 k^nE가 되는 것이 정답 하나뿐이었다. 정답과 부호만 다른 행렬을 보기에 넣는다
      //   (설명: (kE)^m의 부호를 거꾸로 본 잘못 — k가 음수인 문항에서는 공개한 판의 오답이 이미 그 값이다).
      patch: (item, A, f, g, x0, n) => {
        const rej = Number(
          /^\$x=(-?\d+)\$이면/.exec(String(item.steps[2]))?.[1] ?? NaN,
        );
        if (!Number.isInteger(rej)) throw Error("버릴 x를 읽을 수 없습니다.");
        // «…이므로 (AB)²=kE를 만족시키지 않아 버린다» → «…이어서 (AB)²=kE를 만족시키지 않으므로 x=…은 버린다»
        let out = retext(
          item,
          /이므로 (\$\(AB\)\^2=[^$]*\$)를 만족시키지 않아 버린다\./,
          `이어서 $1를 만족시키지 않으므로 $x=${rej}$${eun(String(rej))} 버린다.`,
        );
        if (out.steps.join("").includes("않아 버린다"))
          throw Error("버리는 문장을 고치지 못했습니다.");
        out = retext(out, /\((x[+-]\d+)\)x=0/, "x($1)=0");
        const P = mul(A, m2(x0, f, g, x0));
        const k = mul(P, P)[0][0];
        const m = Math.floor(n / 2);
        const c = k ** m;
        const neg = mat(kx(-c, P));
        const wrong = out.wrong ?? [];
        if (k < 0 || wrong.some((w) => w[0] === neg)) return out;
        const kE = k === 1 ? "E" : `${k}E`;
        const powKE = k === 1 ? `E^{${m}}` : `(${kE})^{${m}}`;
        const named = (s: number) => `${s === 1 ? "" : s === -1 ? "-" : s}AB`;
        const flip: [string, string] = [
          neg,
          `$(AB)^{${n}}=((AB)^2)^{${m}}AB$로 줄인 것은 맞으나 $${powKE}$의 부호를 거꾸로 보아 $${powKE}=${c === 1 ? "-E" : `-${c}E`}$로 놓고 $(AB)^{${n}}=${named(-c)}$로 계산하였다.`,
        ];
        return { ...out, wrong: [...wrong.slice(0, 3), flip] };
      },
      count: 5,
    }),
    "zero-product-two-roots": more<[number, number, number, number]>({
      domain: "p, q, s, u ±1~6",
      when: "두 근이 0이 아닌 정수이고 b가 정수, 두 값이 다르다(풀이 함수가 던진다).",
      branch: "큰 근 / 작은 근에서 최대",
      load: "주어진 수 ±6",
      each: () =>
        draw(
          "x04-two-roots",
          3000,
          nonzero(6),
          nonzero(6),
          span(-6, 6),
          nonzero(6),
        ) as [number, number, number, number][],
      same: (p, q, s, u) => [`zptr:${p * q},${s},${p * u}`],
      count: 5,
    }),
    "periodic-power-sum": more<
      [M, [number, number], number, [number, number], number]
    >({
      domain:
        "A³=±E인 정수 행렬(성분 ±7)의 한 성분을 x로 감춘다, 지수 20~60, 대각선 밖의 성분으로 x를 구한다",
      when: "대각선 밖의 성분이 x의 두 값을 내고 하나를 버린다(풀이 함수가 던진다).",
      branch: "세제곱이 단위행렬 / 단위행렬의 음수",
      load: "성분 ±7",
      each: () => {
        const As = [...cubeRoots(1, 7), ...cubeRoots(-1, 7)];
        return draw(
          "x04-periodic-sum",
          3000,
          span(0, As.length - 1),
          span(0, 3),
          span(20, 60),
          span(0, 1),
          [1, 1, 2],
        ).map(
          ([i, h, n, b, step]) =>
            [As[i], POS4[h], n, OFF[b], step] as [
              M,
              [number, number],
              number,
              [number, number],
              number,
            ],
        );
      },
      // 합이 단위행렬의 실수배이면 행렬의 성분이 무엇이든 답이 같다(검토 63 · 66 — A³=E에서 항이 3k+2개이면 합이
      // -E이고 답이 늘 -2). 합에 A가 남는 끝 지수만 쓴다.
      test: (A, _h, n, _b, step) => {
        const S = span(1, n)
          .filter((k) => step === 1 || k % 2 === 1)
          .reduce((T, k) => add(T, pow(A, k)), kx(0, eye()));
        return same(S, kx(S[0][0], eye())) && "합이 단위행렬의 실수배";
      },
      // 행렬 하나(전치 · 부호 · 맞바꿈 · 실수배를 지운 것)에 한 문항: 행과 열을 바꾼 행렬에 끝 지수만 다른 짝은 같은
      // 문항으로 본다(검토 62 · 공개-72).
      same: (A) => squareKeys(A, "pps:"),
      audit: (...a) => steady(specOf("periodic-power-sum"), a),
      // 행렬의 가짓수가 모자라 하나만(cube-unit-power의 까닭).
      count: 1,
    }),
    "absorbing-pair": more<[M, number, number, number[]]>({
      domain:
        "A+B=S는 대각합 2, 행렬식 0인 정수 행렬(성분 ±15), 지수 p 2~4, A · B의 지수 2~10",
      when: "조건을 쓰지 않은 풀이가 답을 내지 않는다(풀이 함수가 던진다).",
      branch: "거듭제곱의 합 / 거듭제곱의 곱의 합",
      load: "정답의 절댓값 400 이하",
      each: () => {
        const Ss = withTraceDet(2, 0, 15).filter(
          (S) => !same(S, kx(1, eye())) && total(S) !== 0,
        );
        return draw(
          "x04-absorbing",
          2000,
          span(0, Ss.length - 1),
          [0, 1],
          span(2, 4),
          span(2, 10),
          span(2, 10),
          span(2, 6),
          span(2, 6),
        ).map(
          ([i, form, p, k, l, m, n]) =>
            [Ss[i], form, p, form === 0 ? [k, l] : [m, n, m, n]] as [
              M,
              number,
              number,
              number[],
            ],
        );
      },
      // 흔한 오류 넷은 끝까지 이으면 정답과 다른 합에 닿아야 한다(HC10404 재검토 1~2 — 지수의 홀짝이 다르면 기준 1,
      // 2의 오류가 늘 정답을 내고, 성분의 합이 4이면 둘 다 짝수여도 정답을 낸다).
      test: (S, f, p, ks) => {
        const s = absorbSlips(S, f, p, ks);
        return (
          (big([s.answer], 400) && "수가 큼") ||
          (s.ends.includes(s.answer) && "흔한 오류의 끝이 정답")
        );
      },
      // 기준 1~4의 오류에 끝까지 이은 합을 적는다. 기준 3은 답이 하나로 정해지는 오류로, 기준 4(곱의 합)는 빠뜨린 오류로
      // 바꾼다(재검토 1~3). 공개한 조건(고를 때 갈래를 세려고 이 판으로도 만든다)은 손대지 않는다.
      patch: (item, S, f, p, ks) => {
        const s = absorbSlips(S, f, p, ks);
        if (s.ends.includes(s.answer)) return item;
        const [e1, e2, e3, e4] = s.ends;
        const end = (v: number) =>
          `이대로 이어 풀면 구하는 합을 $${v}$${ro(v)} 구한다.`;
        const rest =
          f === 0
            ? `A^{${ks[0]}}+B^{${ks[1]}}`
            : `A^{${ks[0]}}B^{${ks[1]}}+B^{${ks[2]}}A^{${ks[3]}}`;
        const errors = [
          `$AB=A$에서 $B=E$라고 보았다. 이대로 이어 풀면 $A=(A+B)-E=${mat(s.S1)}$이 되어 구하는 합을 $${e1}$${ro(e1)} 구한다.`,
          `$BA=B$에서 $A=E$라고 보았다. 이대로 이어 풀면 $B=(A+B)-E=${mat(s.S1)}$이 되어 구하는 합을 $${e2}$${ro(e2)} 구한다.`,
          p === 2
            ? `$(A+B)^2$을 펼치면서 $AB+BA$를 빠뜨려 $A^2+B^2=A+B$로 보았다. ${end(e3)}`
            : `$(A+B)^2=2(A+B)$에서 $(A+B)^{${p}}=2^{${p}}(A+B)=${2 ** p}(A+B)$로 보았다. ${end(e3)}`,
          `$${rest}$를 빠뜨려 $${2 ** (p - 1)}(A+B)$의 성분의 합 $${e4}$${ro(e4)} 놓았다.`,
        ];
        let out = item;
        for (const [k, error] of errors.entries()) {
          const [at, m] = markAt(out, k);
          out = swap(out, at, remark(m, { error }));
        }
        // 별책 한 쪽(228.6mm)을 넘지 않게, 기준 1~3의 셈은 배점 없는 풀이 줄로 옮기고 채점 줄에는 결론만 둔다
        // (만점 문장이 풀이 · 기준 · 만점에 세 번 찍힌다 — 총괄 12-25). 까닭은 자르지 않고 풀이 줄에 그대로 있다.
        // 채점 줄에는 결론만이 아니라 결론에 이르는 중간값을 둔다(HC10404 독립 검토 7 — «이와 같이 하면 …»만으로는
        // 결론만 쓴 답안이 만점이 된다). 기준 1 · 2는 한 줄, 기준 3은 (A+B)²=2(A+B)를 펼친 줄을 배점 없는 줄로 둔다.
        if (p > 2) {
          const [at, m] = markAt(out, 2);
          const cut = m[0].lastIndexOf("이다. 그러므로 ");
          if (cut >= 0) {
            const head = `${m[0].slice(0, cut)}이다.`;
            const chain = span(3, p)
              .map(
                (k) => `(A+B)^${k}=${2 ** (k - 2)}(A+B)^2=${2 ** (k - 1)}(A+B)`,
              )
              .join("$, $");
            const full = `$(A+B)^2=2(A+B)$이므로 $${chain}$이다.`;
            out = {
              ...out,
              steps: [
                ...out.steps.slice(0, at),
                head,
                remark(m, { full }),
                ...out.steps.slice(at + 1),
              ],
            };
          }
        }
        for (const [k, X, Y] of [
          [1, "B", "A"],
          [0, "A", "B"],
        ] as const) {
          const [at, m] = markAt(out, k);
          const full = `결합법칙에 의하여 $${X}^2=(${X}${Y})${X}=${X}(${Y}${X})=${X}${Y}=${X}$이므로 $${X}$의 거듭제곱은 모두 $${X}$이다.`;
          out = swap(out, at, remark(m, { full }));
        }
        return out;
      },
      // 답은 (2^(p-1)+1)×(S의 성분의 합)이라, 성분의 합과 p가 같으면 같은 계산이다.
      same: (S, _f, p) => [...squareKeys(S), `abs:${total(S)},${p}`],
      // 대각합 2, 행렬식 0이면 bc=a(2-a)라 대각선 밖의 수만 배수인 행렬을 하나로 보는 열쇠(재검토 4)로는 (1, 1) 성분
      // a마다 하나만 남는다 — 셋까지다.
      count: 3,
    }),
    "commuting-form": more<[M, number, number]>({
      domain:
        "A=(p, q; 0, p) 또는 (p, 0; q, p)의 p ±1~3, q ±1~3, B의 성분의 합 T와 한 행(열)의 합 S ±1~12",
      when: "B의 성분이 0이 아니다(풀이 함수가 던진다).",
      branch: "A의 (1, 2) / (2, 1) 성분이 0이 아님",
      load: "정답의 절댓값 150 이하",
      each: () =>
        draw(
          "x04-commuting-form",
          2000,
          nonzero(3),
          nonzero(3),
          [0, 1],
          nonzero(12),
          nonzero(12),
        ).map(([p, q, up, T, S]) => [
          up ? m2(p, q, 0, p) : m2(p, 0, q, p),
          T,
          S,
        ]),
      test: (_A, T, S) => {
        const [x, o] = [T - S, 2 * S - T];
        return big([x * x, 2 * x * o], 150) && "수가 큼";
      },
      // B는 T, S로만 정해지고 A의 수는 B의 꼴만 정한다. 같은 T, S는 같은 문항이고, 두 합의 부호를 함께 바꾸면 B의
      // 부호만 바뀌어 B²이 같다(검토 81 · 78).
      // 구한 B로도 센다: A를 전치하면 B도 전치되고, 두 합의 부호가 함께 바뀌면 B의 부호만 바뀐다(HC10404 재검토 5 —
      // A=(-2, 0; 1, -2)와 공개 문항의 (-2, 1; 0, -2), B가 전치와 대각선 밖의 부호만 다르다).
      same: (A, T, S) => [
        `cf:${T < 0 ? [-T, -S] : [T, S]}`,
        `cfB:${squareKey(cfB(A, T, S))}`,
      ],
      audit: (...a) => steady(specOf("commuting-form"), a),
      // 기준 1의 흔한 오류 «AB=BA가 늘 성립한다고 보아 조건을 세우지 않았다»는 B가 정해지지 않아 끝까지 가지 못한다
      // (HC10404 재검토 2). 성분의 등식에서 부호를 잘못 옮겨 w=-x로 놓은 오류로 바꾼다 — 그대로 이어 가면 B^2의 묻는
      // 성분이 0이 되어 정답(0이 아니다)과 다르다.
      patch: (item, A, T, S) => {
        const upper = A[1][0] === 0;
        const [x, o] = [S - T, T];
        const W = upper ? m2(x, o, 0, -x) : m2(x, 0, o, -x);
        const [i, j] = upper ? [0, 1] : [1, 0];
        if (mul(W, W)[i][j] !== 0)
          throw Error("흔한 오류의 끝이 0이 아닙니다.");
        const [at, m] = markAt(item, 0);
        const e = upper ? "(1, 2)" : "(2, 1)";
        return swap(
          item,
          at,
          remark(m, {
            error: `$${e}$ 성분의 등식에서 $x$를 옮길 때 부호를 잘못 써서 $w=-x$로 놓았다. 이대로 이어 풀면 $B=${mat(W)}$이 되어 $B^2$의 $${e}$ 성분을 $0$으로 구한다.`,
          }),
        );
      },
      count: 5,
    }),

    /* ── 심화중 ── */
    "cube-condition-power": more<[M, [number, number], number, number]>({
      domain:
        "A³=±E인 정수 행렬(성분 ±7)의 대각 성분 하나를 a로 감춘다, 지수 20~60",
      when: "보기 다섯이 서로 다르고 실제 잘못으로 설명된다(풀이 함수가 던진다).",
      branch: "세제곱이 단위행렬 / 단위행렬의 음수",
      load: "성분 ±7",
      each: () => {
        const As = [
          ...cubeRoots(1, 7).map((A) => [A, 1] as const),
          ...cubeRoots(-1, 7).map((A) => [A, -1] as const),
        ];
        return draw(
          "x04-cube-condition",
          3000,
          span(0, As.length - 1),
          span(0, 1),
          span(20, 60),
        ).map(
          ([i, d, n]) =>
            [As[i][0], [d, d], As[i][1], n] as [
              M,
              [number, number],
              number,
              number,
            ],
        );
      },
      // 행렬 A(전치 · 부호 · 맞바꿈 · 실수배를 지운 것) 하나에 한 문항: 빈칸 자리나 지수만 다른 짝은 같은 문항으로
      // 본다(검토 84 · 82, 83 · 82, 85 · 공개-91, 86 · 공개-92).
      same: (A) => squareKeys(A, "ccp:"),
      // 버릴 a가 보기 하나에만 있으면 a의 두 값을 넣어 A³을 확인하기만 해도 정답이 남는다(검토 82~86). 버릴 a와
      // 거듭제곱의 짝을 하나 더 넣어, a를 고른 뒤에도 거듭제곱을 바르게 줄여야 정답이 남게 한다.
      patch: (item, A, [d], s, n) => {
        const a = A[d][d];
        const both = /\$a=(-?\d+)\$ 또는 \$a=(-?\d+)\$|\$a=\\pm 1\$/.exec(
          String(item.steps[1]),
        );
        const roots = both?.[1] ? [Number(both[1]), Number(both[2])] : [-1, 1];
        const rej = roots[0] === a ? roots[1] : roots[0];
        const wrong = item.wrong ?? [];
        const head = `$a=${rej}$, `;
        if (wrong.filter((w) => String(w[0]).startsWith(head)).length >= 2)
          return item;
        const m = Math.floor(n / 3);
        const X = (k: number) =>
          `${s === -1 && Math.floor(k / 3) % 2 === 1 ? "-" : ""}${powName(k % 3)}`;
        const right = X(n);
        const tries: [number, string][] = [
          [
            m,
            `$${n}$을 $3$으로 나눈 몫 $${m}$을 지수로 보아 $A^{${m}}$을 구하였다`,
          ],
          [
            n - 1,
            `$A^{${n}}$을 $A$를 $${n - 1}$번 곱한 것으로 보아 $A^{${n - 1}}$을 구하였다`,
          ],
          [
            3 * (m + 1),
            `$${n}$을 $3$으로 나눈 몫을 올려 $A^{${n}}$을 $(A^3)^{${m + 1}}$로 보았다`,
          ],
        ];
        const used = new Set([item.answer, ...wrong.map((w) => String(w[0]))]);
        const hit = tries.find(
          ([k]) => X(k) !== right && !used.has(`${head}$A^{${n}}=${X(k)}$`),
        );
        if (!hit) throw Error("버릴 a와 짝지을 거듭제곱이 없습니다.");
        const add2: [string, string] = [
          `${head}$A^{${n}}=${X(hit[0])}$`,
          `대각선 밖의 성분에서 나온 $a=${rej}$를 $A^3$ 전체로 확인하지 않고 골랐고, ${hit[1]}.`,
        ];
        return { ...item, wrong: [wrong[0], add2, ...wrong.slice(1, 3)] };
      },
      // 행렬의 가짓수가 모자라 하나만(cube-unit-power의 까닭).
      count: 1,
    }),
    "nilpotent-integer-pair": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "꼴 둘, k ±1~60, 식의 계수 p 2~5, q 1~4, 최댓값 / 최솟값, 정답 자리 0~4",
      when: "정수 x, y가 있고 보기 다섯이 실제 잘못으로 설명된다(풀이 함수가 던진다).",
      branch: "위로 볼록한 식의 최댓값 / 아래로 볼록한 식의 최솟값",
      load: "정답의 절댓값 200 이하",
      each: () => {
        const out: number[][] = [];
        for (const [form, k, p, q, sense, u] of draw(
          "x04-nilpotent-pair",
          4000,
          [0, 1],
          nonzero(60),
          span(2, 5),
          span(1, 4),
          [1, -1],
          UNDER,
        ))
          out.push([form, k, p, q, sense, u]);
        return out as [number, number, number, number, number, number][];
      },
      // x, y의 관계는 |k|로, 식은 p, q로 정해진다. 꼴과 k의 부호 · 최댓값 / 최솟값은 부호를 바꾼 같은 문항이다.
      // 묻는 식만 바꾼 것도 같은 문항으로 본다(검토 87 · 공개-96 — 행렬 (x, -50; y, -x)가 같다).
      same: (_f, k) => [`nip:${Math.abs(k)}`],
      patch: unsigned,
      // 보기가 작은 수부터 놓여 정답 번호가 값으로 정해진다(오답이 정답의 한쪽에 몰린다). 다섯이면 ②가 셋, 넷이면
      // 두 갈래의 상한(전체의 절반)에 걸리고, 셋이면 ②가 둘이다. 둘은 공개한 판의 갈래가 3 · 2라 상한에 걸려 하나만
      // 늘린다.
      count: 1,
    }),
    "commuting-square-root": more<[M, number, number]>({
      domain:
        "A=(p, q; 0, p) 또는 (p, 0; q, p)의 p ±1~3, q ±1~3, B의 대각 성분 m ±1~6, 남은 성분 t ±1~6",
      when: "공개한 판과 같다(풀이 함수가 던진다).",
      branch: "A의 (1, 2) / (2, 1) 성분이 0이 아님",
      load: "M의 성분 ±80",
      each: () =>
        draw(
          "x04-commuting-root",
          2000,
          nonzero(3),
          nonzero(3),
          [0, 1],
          nonzero(6),
          nonzero(6),
        ).map(([p, q, up, m, t]) => [
          up ? m2(p, q, 0, p) : m2(p, 0, q, p),
          m,
          t,
        ]),
      test: (_A, m, t) => big([m * m, 2 * m * t], 80) && "수가 큼",
      // B²=M의 M은 m, t로 정해지고 A는 B의 꼴만 정한다. B를 -B로 바꾼 것은 같은 M이다.
      same: (_A, m, t) => rootKeys(m, t),
      // 늘리지 않는다: B² 전체를 주면 A와 AB=BA 없이도 B²=M의 성분만으로 B가 둘로 정해진다(검토 88~92). B²의 두
      // 성분만 주는 새 구조 commuting-root-entries(`x04extra.ts`)로 옮겼다. 열쇠는 그 구조와 같이 쓴다.
      count: 0,
    }),
    "sum-zero-count": more<[M, number]>({
      domain: "A³=±E인 정수 행렬(성분 ±7), 상한 30~99",
      when: "공개한 판과 같다(풀이 함수가 던진다).",
      branch: "세제곱이 단위행렬 / 단위행렬의 음수",
      load: "성분 ±7",
      each: () => {
        const As = [...cubeRoots(1, 7), ...cubeRoots(-1, 7)];
        return draw(
          "x04-sum-zero",
          3000,
          span(0, As.length - 1),
          span(30, 99),
        ).map(([i, N]) => [As[i], N] as [M, number]);
      },
      // 답은 A³의 부호와 상한으로만 정해진다. 같은 부호 · 같은 답을 내는 상한은 같은 계산이다.
      // 행렬도 열쇠로 센다: 행과 열을 함께 바꾸거나 부호를 바꾼 행렬에 상한만 다른 짝은 같은 문항이다(검토 98 · 97,
      // 97 · 공개-107, 99 · 공개-108, 101 · 공개-109).
      same: (A, N) => {
        const s = pow(A, 3)[0][0];
        return [
          `szc:${s},${s === 1 ? Math.floor(N / 3) : `${Math.floor(N / 6)},${N % 6 >= 2 ? 1 : 0}`}`,
          ...squareKeys(A, "szcA:"),
        ];
      },
      // 상한을 하나 늘려도 개수가 같은 상한은 그 수가 답에 닿지 않는다(바로 다음 수가 조건을 만족시키는 상한만 쓴다).
      audit: (...a) => steady(specOf("sum-zero-count"), a),
      // 행렬의 가짓수가 모자라 하나만(cube-unit-power의 까닭).
      count: 1,
    }),
    "rank-one-power": more<[number, number, number, number, [number, number]]>({
      domain: "k ±1~9, p, q ±1~6, 지수 3~6, 묻는 자리는 대각 성분",
      when: "a, b가 서로 다른 정수(풀이 함수가 던진다).",
      branch: "k가 양수 / 음수",
      load: "정답의 절댓값 1000 이하",
      each: () =>
        draw(
          "x04-rank-one",
          3000,
          nonzero(9),
          nonzero(6),
          nonzero(6),
          span(3, 6),
          span(0, 1),
        ).map(
          ([k, p, q, n, d]) =>
            [k, p, q, n, [d, d]] as [
              number,
              number,
              number,
              number,
              [number, number],
            ],
        ),
      test: (k, p, q, n, at) => {
        const r = Math.sqrt(k * k - 4 * p * q);
        if (big([k ** (n - 1) * ((k + r) / 2)], 1000)) return "수가 큼";
        // 기준 1의 흔한 오류(a+b=k/p)는 그대로 이어 가면 정답과 다른 값 하나에 닿아야 한다(HC10404 재검토 1).
        const s = ropSlip(k, p, q, n, at);
        if (!s) return "기준 1의 오류로 a가 하나로 정해지지 않음";
        return (
          s.v === k ** (n - 1) * (at[0] ? (k + r) / 2 : (k - r) / 2) &&
          "기준 1의 오류로도 같은 답"
        );
      },
      // a, b는 k와 pq로 정해진다(p, q를 실수배로 나눠 가진 것은 같은 문항). -A는 k의 부호를 바꾼 같은 문항이다.
      same: (k, p, q) => [`rop:${Math.abs(k)},${p * q}`],
      // 거듭제곱 기준의 다른 풀이 «A^n=A²A^(n-2)로 묶어 A²=kA를 거듭 넣는다»는 본풀이와 같은 길이다(검토 111). A를
      // 구한 뒤 행렬을 직접 거듭 곱하는 풀이로 바꾼다.
      patch: (item, k, p, q, n, [i, j]) => {
        const r = Math.sqrt(k * k - 4 * p * q);
        const A = [
          [(k - r) / 2, p],
          [q, (k + r) / 2],
        ];
        const powers = span(2, n).map(
          (e) => `$A^${e < 10 ? e : `{${e}}`}=${mat(pow(A, e))}$`,
        );
        const v = pow(A, n)[i][j];
        const [at, m] = markAt(item, 2);
        const out = swap(
          item,
          at,
          remark(m, {
            alternative: `$A=${mat(A)}$을 직접 거듭 곱하여 ${powers.join(", ")}을 구해도 $A^{${n}}$의 $(${i + 1}, ${j + 1})$ 성분은 $${v}$이다.`,
          }),
        );
        // 기준 1의 오류를 끝까지 이어 간 값을 적는다(HC10404 재검토 1).
        // 공개한 조건(고를 때 갈래를 세려고 이 판으로도 만든다)은 오류의 끝이 정해지지 않을 수 있다 — 그 글은 공개한
        // 판 그대로 나가므로 손대지 않는다. 늘린 조건은 `test`가 끝이 하나인 것만 남긴다.
        const s = ropSlip(k, p, q, n, [i, j]);
        if (!s) return out;
        const [at1, m1] = markAt(out, 0);
        return swap(
          out,
          at1,
          remark(m1, {
            error: `${m1[3]} 이대로 이어 풀면 $a<b$에 맞는 근이 $a=${s.a}$, $b=${frT(s.b)}$이 되어 구하는 성분을 $${frT(s.v)}$로 구한다.`,
          }),
        );
      },
      count: 5,
    }),
    "nilpotent-shift-power": more<[number, number, number, [number, number]]>({
      domain: "p, q ±1~16(-pq가 제곱수), 지수 4~12, 묻는 자리 넷",
      when: "a가 양의 정수(풀이 함수가 던진다).",
      branch: "대각선 위 / 밖의 성분",
      load: "정답의 절댓값 200 이하",
      // 대각선 밖의 성분은 n×(발문의 수)라 a, b와 a>0이 쓰이지 않는다(검토 102 · 103 · 105). (1, 1) · (2, 2) 성분만 묻는다.
      each: () =>
        draw(
          "x04-nilpotent-shift",
          3000,
          nonzero(16),
          nonzero(16),
          span(4, 12),
          span(0, 1),
        ).map(([p, q, n, d]) => [p, q, n, [d, d]]),
      test: (p, q, n, [i, j]) => {
        const a = Math.sqrt(-p * q);
        const A = m2(a, p, q, -a);
        return big([n * A[i][j] + (i === j ? 1 : 0)], 200) && "수가 큼";
      },
      // 행렬 A(전치 · 부호 · 맞바꿈 · 실수배를 지운 것)로 센다: 실수배인 A는 같은 문항이다(검토 103 · 102, 105 · 공개-112).
      same: (p, q) => {
        const a = Math.sqrt(-p * q);
        return Number.isInteger(a)
          ? squareKeys(m2(a, p, q, -a), "nsp:")
          : [`nsp:${p},${q}`];
      },
      // 묻는 자리가 모두 대각선 위라 공개한 판의 갈래(대각선 위 / 밖)로는 한 갈래에 몰린다. (1, 1) / (2, 2)로 가른다.
      patch: (item, _p, _q, _n, [i]) => ({
        ...item,
        branch: i === 0 ? "(1, 1) 성분" : "(2, 2) 성분",
      }),
      // -pq가 제곱수인 A=(a, p; q, -a)는 실수배 · 전치 · 부호를 지우면 p:q가 1 · 4 · 9 · 16 · 9/4 · 16/9인 몇 가지뿐이고
      // 공개한 판이 그 가운데 몇을 쓴다. 대각선 밖의 수만 배수 · 부호인 행렬을 하나로 보는 열쇠(재검토 4)로는 |a|마다
      // 하나뿐이라 하나만 남는다.
      count: 1,
    }),

    /* ── 심화상 ── */
    "commuting-cube-identity": more<[number, M, M]>({
      // A, B를 먼저 정하고 발문의 수를 만든다(검토 114 — M, N을 따로 고르면 조건을 만족시키는 실수 행렬 A, B가
      // 없는 짝이 나온다). 바꿀 수 있는 두 행렬은 같은 행렬 C의 일차식 A=a₁E+a₂C, B=b₁E+b₂C로 만든다.
      domain:
        "C의 성분 ±1~3, A=a₁E+a₂C · B=b₁E+b₂C의 a₁, b₁ -3~3, a₂, b₂ ±1~2, 주는 것은 A±B와 AB",
      when: "A±B가 단위행렬의 실수배가 아니다(풀이 함수는 MN=NM만 본다).",
      branch: "세제곱의 합 / 차",
      load: "A±B의 성분 ±8, 보기 행렬의 성분 ±150",
      each: () => {
        const out: [number, M, M][] = [];
        for (const [form, c1, c2, c3, c4, a1, a2, b1, b2] of draw(
          "x04-commuting-cube-real",
          4000,
          [0, 1],
          ...Array(4).fill(nonzero(3)),
          span(-3, 3),
          [-2, -1, 1, 2],
          span(-3, 3),
          [-2, -1, 1, 2],
        )) {
          const C = m2(c1, c2, c3, c4);
          const A = add(kx(a1, eye()), kx(a2, C));
          const B = add(kx(b1, eye()), kx(b2, C));
          // A와 B가 같은 행렬이면 «두 행렬»이 하나뿐이다(HC10404 재검토 6 — A=B=(0, -2; 3, 0)).
          if (same(A, B)) continue;
          out.push([form, form ? sub(A, B) : add(A, B), mul(A, B)]);
        }
        return out;
      },
      test: (form, Mx, N) => {
        const v = add(pow(Mx, 3), kx(3 * (form ? 1 : -1), mul(N, Mx)));
        return (
          (same(Mx, kx(Mx[0][0], eye())) && "A±B가 단위행렬의 실수배") ||
          (big(Mx.flat(), 8) && "A±B의 수가 큼") ||
          (big(v.flat(), 150) && "수가 큼")
        );
      },
      // 준 A±B가 한 성분만 다른 두 조건도 같은 문항으로 본다(HC10404 재검토 4 — (-6, 6; -3, 0)과 (-6, 6; -3, 6)은
      // A²+B²의 (1, 1) 성분과 답의 세 성분까지 같았다). 한 자리를 비운 열쇠를 전치 · 부호마다 만든다.
      same: (_f, Mx) => [...squareKeys(shifted(Mx), "cci:"), ...oneOff(Mx)],
      count: 5,
    }),
    "anticommuting-power": more<[M, number, number, [number, number]]>({
      // 지수가 짝수이면 (A+B)^n=((A+B)²)^m이 A²과 k만으로 정해져 x, y, B의 꼴, «정수»가 쓰이지 않는다(검토 117~119).
      // 홀수 지수만 쓰고, (2, 1) 성분은 A+B의 (2, 1) 성분이 발문의 수뿐이라 묻지 않는다.
      domain:
        "A=(p, q; r, -p)의 p, q, r ±1~4, B²=kE의 k ±1~9, 홀수 지수 3 · 5 · 7, 묻는 자리 (1, 1) · (1, 2) · (2, 2)",
      when: "x의 이차방정식의 정수인 근이 하나뿐이다(풀이 함수가 던진다).",
      branch:
        "(1, 2) 성분 / (1, 1) 또는 (2, 2) 성분(지수가 모두 홀수라 공개한 판의 갈래로는 한쪽에 몰린다)",
      load: "정답의 절댓값 300 이하",
      each: () =>
        draw(
          "x04-anticommuting",
          4000,
          nonzero(4),
          nonzero(4),
          nonzero(4),
          nonzero(9),
          [3, 5, 7],
          [0, 1, 3],
        ).map(
          ([p, q, r, k, n, at]) =>
            [m2(p, q, r, -p), k, n, POS4[at]] as [
              M,
              number,
              number,
              [number, number],
            ],
        ),
      patch: (item, _A, _k, _n, [i, j]) => ({
        ...item,
        branch: i === j ? "(1, 1) 또는 (2, 2) 성분" : "(1, 2) 성분",
      }),
      // A가 같으면(대각선 밖의 부호만 바꾼 것 포함) B²의 배수와 지수가 달라도 같은 문항으로 본다(HC10404 재검토 4 —
      // A=(1, -4; 3, -1)과 공개 문항의 (1, 4; -3, -1)).
      same: (A) => squareKeys(A, "ap:"),
      audit: (A, k, n, at) => {
        const still = steady(specOf("anticommuting-power"), [A, k, n, at]);
        if (still) return still;
        try {
          const v = Number(
            String(
              specOf("anticommuting-power").make(A, k, n, at).answer,
            ).replace(/\$/g, ""),
          );
          return Math.abs(v) > 300 && "수가 큼";
        } catch {
          return false;
        }
      },
      // 고치기 전과 같이 셋을 늘린다(지수를 홀수로 바꾼 셋).
      count: 3,
    }),
    "involution-power-count": more<[M, M, number]>({
      domain: "A²=E, B²=E인 정수 행렬(성분 ±5), 상한 20~70",
      when: "AB를 3, 4, 6번 곱하면 단위행렬이고 N+1이 조건을 만족시킨다(풀이 함수가 던진다).",
      branch: "AB를 세 / 네 / 여섯 번 곱하면 단위행렬",
      load: "성분 ±3",
      each: () => {
        const I = involutions(5);
        return draw(
          "x04-involution-count",
          8000,
          span(0, I.length - 1),
          span(0, I.length - 1),
          span(20, 70),
        ).map(([i, j, N]) => [I[i], I[j], N] as [M, M, number]);
      },
      same: (A, B) => [either(A, B)],
      count: 5,
    }),
    "complementary-idempotent": more<
      [M, [number, number], number, number, number, [number, number]]
    >({
      domain:
        "A²=A인 정수 행렬(성분 ±8), 주는 식 uA+wB의 u, w ±1~4, 묻는 식의 p, q ±1~3, 지수 5~8, 대각선 밖의 자리",
      when: "x의 식이 맞고 묻는 성분이 x와 관계있다(풀이 함수가 던진다).",
      branch: "양수 / 음수인 계수의 거듭제곱",
      load: "정답의 절댓값 600 이하",
      each: () => {
        const P = idempotents(8);
        return draw(
          "x04-complementary",
          8000,
          span(0, P.length - 1),
          nonzero(4),
          nonzero(4),
          nonzero(3),
          nonzero(3),
          span(5, 8),
          span(0, 1),
        ).map(
          ([i, u, w, p, q, n, b]) =>
            [P[i], [u, w], p, q, n, OFF[b]] as [
              M,
              [number, number],
              number,
              number,
              number,
              [number, number],
            ],
        );
      },
      test: (A, _uw, p, q, n, [i, j]) =>
        (p === q && "계수가 같음") ||
        (big([p ** n * A[i][j] - q ** n * A[i][j]], 600) && "수가 큼"),
      // 같은 A는 계수 p, q만 바꾸어도 x를 정하는 계산이 같고 답이 A의 성분의 배수로만 바뀐다. 대각선 밖의 성분이 둘 다
      // 0이 아닌 A²=A의 정수 행렬은 ±8 안에서 아홉 가지뿐이고(공개한 판이 넷을 쓴다) 두 갈래가 나눠 써야 해서 셋만
      // 늘린다(넷째는 음수 갈래에 남은 행렬이 없다).
      same: (A) => squareKeys(A, "ci:"),
      count: 3,
    }),
    "commuting-integer-max": more<[number, number, number, number, number]>({
      domain:
        "A의 대각 성분 a1, a2 ±1~6, B의 (1, 1) b1 ±1~5, (1, 2) ±1, (2, 1) b3 ±1~6",
      when: "y가 x의 정수배이고 정수인 해가 둘 이상(풀이 함수가 던진다).",
      branch: "B의 (1, 2) 성분이 1 / -1",
      load: "정답의 절댓값 60 이하",
      each: () =>
        draw(
          "x04-commuting-max",
          3000,
          nonzero(6),
          nonzero(6),
          nonzero(5),
          [1, -1],
          nonzero(6),
        ) as [number, number, number, number, number][],
      // a1, a2를 같은 수만큼 옮기면(평행이동) 판단이 같다.
      same: (a1, a2, b1, b2, b3) => [`cim:${a2 - a1},${b1},${b2 * b3}`],
      // x의 후보가 «1의 약수»(x=±1)뿐이면 약수로 후보를 찾는 판단이 없다. 후보가 넷 이상인 조건만 쓴다.
      audit: (...a) => {
        try {
          return (
            specOf("commuting-integer-max")
              .make(...a)
              .steps.some((t) => t.includes("$1$의 약수")) && "x의 후보가 둘뿐"
          );
        } catch {
          return false;
        }
      },
      count: 5,
    }),
  },
};
