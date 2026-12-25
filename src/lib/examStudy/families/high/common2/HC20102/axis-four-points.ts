/**
 * 2-10 PA²+PB²=k 를 만족시키는 좌표축 위의 점이 네 개가 되는 자연수 k 의 최솟값 (심화하 · 객관식 · 그림 없음). 설계 §2.
 *
 * 묶음 «좌표축 위의 점의 개수»의 첫 유형. 판단: x축 위의 점과 y축 위의 점을 따로 놓아 두 이차방정식을 세우고, 두 판별식이
 * 모두 양수여야 하므로 k 는 두 축의 최솟값 가운데 큰 것보다 크다(조건 읽기 둘). 원점은 두 축에 함께 있어 k 가 원점에서의
 * 값이면 한 번만 센다 — 이 유형의 답에서는 원점의 값이 늘 두 최솟값보다 2 이상 크므로 겹치지 않음을 확인한다.
 * 막을 오해: 큰 최솟값 M 에서 멈춤(중근이면 한 점) · 한 축만 봄 · 원점의 값 K · 판별식에서 2 를 빠뜨림 · 최솟값에서 ½ 을
 * 빠뜨림. 오답은 그 잘못을 끝까지 한 값이다.
 * 갈래: x축의 최솟값이 큼 / y축의 최솟값이 큼.
 *
 * 같은 수: K = OA²+OB² 와 {|a₁+b₁|, |a₂+b₂|}(`axisKey`).
 *
 * 재검토 HC20102a(막는 흠 1 · 2, 고칠 흠 2):
 * - 원점의 보기는 C 가 아니라 C+1 이다 — «k=C 일 때 네 개라 보았다»로는 더 작은 정답이 먼저 네 개라 C 가 나오지 않는다.
 *   «원점이 겹치지 않으려면 k 가 C 보다 커야 한다고 보아 C+1»로 쓴다.
 * - «2 를 묶지 않음»의 값은 2 로 묶은 뒤 상수항에서 (s/2)² 에 2 를 곱하지 않은 값이다 — 글을 그 실수대로 쓴다.
 * - 짝수 합만이면 원점의 확인이 답을 바꾸지 않는다. 최솟값이 큰 축의 두 좌표의 합이 ±1 이면 그 최솟값이 C−½ 이라 k>C−½ 인
 *   가장 작은 자연수가 원점의 값 C 이고, 원점이 겹쳐 세 개이므로 답은 C+1 이다(검토의 예 A(3, −1), B(2, 2): 11/2 · 35/2 ·
 *   18 → 19). 이 꼴(«원점 겹침»)은 다른 축의 합을 3 이상의 홀수로 두어 두 최솟값의 합이 정수가 되게 한다.
 *   이 꼴에서는 계수 2 의 실수(판별식 · 완전제곱식)가 모두 C 에 떨어져 원점을 확인하면 정답에 이른다 — 원점의 확인을 묻는 문항이다.
 * - 정답 자리: 짝수 꼴은 «k=M 에서 멈춤»이, 원점 겹침 꼴은 «원점을 보지 않음»이 늘 정답보다 1 작아 ① 이 될 수 없다. 원점 겹침
 *   꼴의 오답은 넷뿐이고 셋이 정답보다 작아 늘 ④ 다.
 * - 실수는 `axisFourSlips` 의 함수로 두고, 보기의 값이 그 함수의 값과 같은지 시험이 본다(`highDistanceHC20102.test.ts`).
 */
import { eq, int, n, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type Wrong } from "../../spec";
import { ft, P, seg } from "./kit";
import {
  axisBad,
  axisKey,
  axisLines,
  axisParts,
  type AxisArgs,
} from "./axis-count";

const KEY = "axis-four-points";
const BRANCH = ["x축의 최솟값이 큼", "y축의 최솟값이 큼"];

/** 원점이 겹치는 꼴인가 — 최솟값이 큰 축의 두 좌표의 합이 ±1 */
const meets = (...x: AxisArgs) => {
  const p = axisParts(...x);
  return Math.abs(p.m1 > p.m2 ? p.s1 : p.s2) === 1;
};

/**
 * 막을 실수마다 그 풀이를 끝까지 한 값 — 정답의 셈(`axisParts`)을 쓰지 않고 판별식 · 점의 수를 실수대로 바꾸어 센다.
 * 보기의 값이 이 값과 같은지 시험이 본다.
 */
export function axisFourSlips(...[a1, a2, b1, b2]: AxisArgs) {
  const s = [a1 + b1, a2 + b2];
  const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
  /** 조건 ok(k) 를 처음 만족시키는 자연수 */
  const first = (ok: (k: number) => boolean) => {
    for (let k = 1; k < 1000; k++) if (ok(k)) return k;
    return NaN;
  };
  const right = (u: number, k: number) => u * u - 2 * (K - k);
  const mins = s.map((u) => K - (u * u) / 2);
  const bigAt = mins[0]! > mins[1]! ? 0 : 1;
  return {
    /** 중근인 축의 점도 두 개로 셈 */
    stop: first(
      (k) => s.every((u) => right(u, k) >= 0) && right(s[bigAt]!, k) === 0,
    ),
    /** 최솟값이 작은 축만 봄 */
    small: first((k) => right(s[1 - bigAt]!, k) > 0),
    /** 원점을 두 번 셈 */
    twice: first((k) => s.every((u) => right(u, k) > 0)),
    /** 원점이 겹치지 않으려면 k>C 라고 봄 */
    pastOrigin: first((k) => s.every((u) => right(u, k) > 0) && k > K),
    /** 판별식에서 이차항의 계수 2 를 빠뜨림 */
    noTwo: first((k) => s.every((u) => u * u - (K - k) > 0)),
    /** 2 로 묶은 뒤 상수항에서 (s/2)² 에 2 를 곱하지 않음 */
    unFactored: first((k) => s.every((u) => k > K - (u * u) / 4)),
    /** 짝수 공식에서 b' 대신 b(=−2s)를 씀 */
    halfB: first((k) => s.every((u) => 4 * u * u - 2 * (K - k) > 0)),
    /** 두 축의 최솟값을 더함 */
    sum: mins[0]! + mins[1]!,
  };
}

function parts(...x: AxisArgs) {
  const p = axisParts(...x);
  let answer = Math.floor(p.M) + 1;
  while (p.count(answer) !== 4) answer++;
  const sMin = Math.min(p.s1 * p.s1, p.s2 * p.s2);
  const sBig = p.m1 > p.m2 ? p.s1 : p.s2;
  const big = p.m1 > p.m2 ? "$x$축" : "$y$축";
  const small = p.m1 > p.m2 ? "$y$축" : "$x$축";
  const half = Math.round(Math.abs(sBig) / 2) ** 2;
  const smallOnly = {
    v: Math.floor(p.m) + 1,
    why: `${small}의 방정식만 보고 $k>${ft(p.m)}$인 가장 작은 자연수 $${Math.floor(p.m) + 1}$을 답했다. 이때 ${big} 위의 점은 없다.`,
  };
  const sum = {
    v: p.m1 + p.m2,
    why: `두 축의 최솟값 $${ft(p.m1)}$, $${ft(p.m2)}$를 더한 $${ft(p.m1 + p.m2)}$를 답했다.`,
  };
  const slips: { v: number; why: string }[] = meets(...x)
    ? [
        {
          v: p.K,
          why: `원점이 두 축에 함께 있는 것을 보지 않아 $k>${ft(p.M)}$인 가장 작은 자연수 $${p.K}$를 답했다. $k=${p.K}$이면 두 방정식이 함께 가지는 근 $t=0$이 원점 하나여서 점은 세 개이다.`,
        },
        smallOnly,
        {
          v: p.K - 1,
          why: `${big}의 판별식에서 $t$의 계수 $${-2 * sBig}$를 반으로 나누지 않고 $\\dfrac{D}{4}=${-2 * sBig < 0 ? `(${-2 * sBig})` : `${-2 * sBig}`}^2-2(${p.K}-k)>0$, 곧 $k>${p.K - 2}$로 보아 $${p.K - 1}$을 답했다.`,
        },
        sum,
      ]
    : [
        {
          v: p.M,
          why: `$k=${p.M}$이면 ${big} 위의 점은 판별식이 $0$이어서 한 개뿐이라 모두 세 개인데, 네 개로 보았다.`,
        },
        smallOnly,
        {
          v: p.K + 1,
          why: `원점이 겹치지 않으려면 $k$가 원점에서의 값 $${p.K}$보다 커야 한다고 보아 $${p.K + 1}$을 답했다.`,
        },
        {
          v: p.K - sMin + 1,
          why: `판별식에서 이차항의 계수 $2$를 빠뜨려 ${big}의 방정식에서 $\\dfrac{D}{4}=${sMin}-(${p.K}-k)>0$, 곧 $k>${p.K - sMin}$으로 보고 $${p.K - sMin + 1}$을 답했다.`,
        },
        {
          v: p.K - half + 1,
          why: `$2t^2${sBig > 0 ? "-" : "+"}${2 * Math.abs(sBig)}t+${p.K}$을 완전제곱식으로 고칠 때 $${half}$에 $2$를 곱하지 않고 $${p.K}-${half}=${p.K - half}$를 최솟값으로 보아 $${p.K - half + 1}$을 답했다.`,
        },
        sum,
      ];
  return { ...p, answer, slips };
}

const distinct = (...x: AxisArgs) => {
  const c = parts(...x);
  const seen = new Set<number>([c.answer]);
  return c.slips.filter(
    (s) =>
      Number.isInteger(s.v) && s.v > 0 && !seen.has(s.v) && !!seen.add(s.v),
  );
};

/** 꼴: 짝수 합(`axisBad`)이거나, 최솟값이 큰 축의 합이 ±1 이고 다른 축의 합이 3 이상의 홀수(원점 겹침) */
function shape(...x: AxisArgs): string | false {
  if (!meets(...x)) return axisBad(...x);
  const p = axisParts(...x);
  const other = p.m1 > p.m2 ? p.s2 : p.s1;
  if (x.includes(0)) return "점이 축 위에 있다";
  if (Math.abs(other) < 3 || other % 2 === 0)
    return "다른 축의 합이 3 이상의 홀수가 아니다";
  if (p.m <= 0) return "최솟값이 양수가 아니다";
  return false;
}

function bad(...x: AxisArgs): string | false {
  const why = shape(...x);
  if (why) return why;
  if (x[0] === x[2] && x[1] === x[3]) return "두 점이 같다";
  const c = parts(...x);
  if (c.count(c.answer) !== 4 || c.count(c.answer - 1) === 4)
    return "네 개가 되는 가장 작은 자연수가 아니다";
  if (c.answer > 80) return "답이 크다";
  if (x.map(Math.abs).includes(c.answer)) return "답이 발문에 있는 수다";
  const d = distinct(...x);
  if (d.length < 4) return "서로 다른 오답이 넷이 안 된다";
  if (!d.some((s) => s.v < c.answer) || !d.some((s) => s.v > c.answer))
    return "정답보다 작고 큰 오답이 고루 있지 않다";
  return false;
}

export const axisFourPoints = spec<AxisArgs>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "거리의 제곱의 합이 주어진 좌표축 위의 점이 네 개가 되는 상수",
  ability: "reasoning",
  plan: "x축 위의 점과 y축 위의 점을 따로 놓아 PA²+PB²=k 를 두 이차방정식으로 세우고, 두 판별식이 모두 양수가 되는 k 의 범위에서 원점이 겹치지 않는지 확인하여 가장 작은 자연수를 고른다.",
  why: "좌표축 위의 점은 두 축의 방정식의 근이므로 두 판별식을 함께 읽어야 하고, 원점은 두 축에 함께 있어 한 번만 센다.",
  concepts: [1],
  pre: ["h1-02-08-c1"],
  bundle: "좌표축 위의 점의 개수",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $${seg("PA")}^2+${seg("PB")}^2=k$를 만족시키는 점 $${P("P")}$ 가운데 좌표축 위에 있는 점이 네 개가 되도록 하는 자연수 $k$의 최솟값은?`,
  args: [],
  more: {
    domain:
      "A(a₁, a₂) · B(b₁, b₂) 의 좌표는 0 이 아닌 -5 ~ 5 의 정수, a₁+b₁ · a₂+b₂ 는 0 이 아닌 짝수이고 절댓값이 다르다. 원점 겹침 꼴은 최솟값이 큰 축의 합이 ±1, 다른 축의 합이 3 이상의 홀수",
    when: "두 축의 최솟값이 양의 정수이고 다르다. 서로 다른 오답이 넷 이상이고 정답보다 작은 오답과 큰 오답이 있다.",
    branch: BRANCH.join(" / "),
    load: "답 80 이하",
    // 재검토 HC20102a 로 고정: 23 · 24 · 25 · 27 · 29 는 그대로, 26 · 28 · 30 은 원점 겹침 꼴(26 은 검토의 예를 x, y 를
    // 바꾸어 «x축의 최솟값이 큼» 갈래로 — 남긴 다섯 가운데 넷이 «y축» 갈래다).
    each: (): AxisArgs[] => [
      [-1, -1, 5, 3],
      [5, -5, -1, -5],
      [5, -1, 3, -5],
      [-1, 3, 2, 2],
      [5, 2, 3, 2],
      [-3, -3, 2, -2],
      [1, -1, 5, 5],
      [-3, -4, 2, -3],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => [`afp:${axisKey(...x)}`],
    same: (...x) => [`afp:${axisKey(...x)}`],
    count: 8,
    audit: (...x) => {
      // 다른 길: k 를 1 부터 올리며 두 축 위의 정수 · 반정수 격자 근처가 아닌, 판별식의 부호로 점의 수를 센다
      const [a1, a2, b1, b2] = x;
      const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
      const roots = (u: number, k: number) => {
        const D = u * u - 2 * (K - k);
        return D > 0 ? 2 : D === 0 ? 1 : 0;
      };
      let k = 1;
      while (
        roots(a1 + b1, k) + roots(a2 + b2, k) - (k === K ? 1 : 0) !== 4 &&
        k < 500
      )
        k++;
      return k === parts(...x).answer ? false : "판별식으로 센 답이 다르다";
    },
  },
  make(...x) {
    const c = parts(...x);
    const [l1, l2] = axisLines(...x);
    const wrong: Wrong[] = distinct(...x).map((s) => [s.v, s.why]);
    const item = {
      branch: BRANCH[c.m1 > c.m2 ? 0 : 1]!,
      slots: [...x],
      answer: `$${c.answer}$`,
      steps: [
        l1,
        l2,
        `점이 네 개이려면 두 방정식이 모두 서로 다른 두 실근을 가져야 하므로 $k>${ft(c.m1)}$이고 $k>${ft(c.m2)}$, 곧 $k>${ft(c.M)}$이다.`,
        meets(...x)
          ? `두 축에 함께 있는 점은 원점이고, 원점에서 $${seg("PA")}^2+${seg("PB")}^2=${c.K}$이다. $k=${c.K}$이면 두 방정식이 함께 가지는 근 $t=0$이 원점 하나여서 점은 세 개이므로, $k>${ft(c.M)}$이고 $k\\ne ${c.K}$인 가장 작은 자연수를 찾는다.`
          : `두 축에 함께 있는 점은 원점이고, 원점에서 $${seg("PA")}^2+${seg("PB")}^2=${c.K}$이다. $k=${c.answer}$는 $${c.K}$가 아니므로 네 점은 모두 다르다.`,
        `따라서 $k$의 최솟값은 $${c.answer}$이다.`,
      ],
      wrong,
    };
    return aim(item, seat(x));
  },
  check(slots) {
    const [a1, a2, b1, b2] = slots.map(int);
    // 다른 길: k 를 1 부터 올리며 두 축 위의 점을 근의 공식으로 직접 구해(원점은 한 번) 네 개가 되는 첫 k 를 찾는다
    const pts = (k: number) => {
      const out = new Set<string>();
      for (const [u, v, axis] of [
        [a1 + b1, a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2, 0],
        [a2 + b2, a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2, 1],
      ] as const) {
        // 2t² − 2ut + v − k = 0
        const D = 4 * u * u - 8 * (v - k);
        if (D < 0) continue;
        for (const t of D === 0
          ? [u / 2]
          : [(2 * u - Math.sqrt(D)) / 4, (2 * u + Math.sqrt(D)) / 4]) {
          const r = Math.round(t * 1e9) / 1e9;
          out.add(axis === 0 ? `${r},0` : `0,${r}`);
        }
      }
      return out.size;
    };
    let k = 1;
    while (pts(k) !== 4 && k < 500) k++;
    // 두 축의 방정식이 중근을 가지는 k(판별식 = 0)와 원점의 값을 따로 구해 해설에서 찾는다
    const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
    const tie = (u: number) => n(2 * K - u * u, 2);
    return res(n(k), [eq("k", tie(a1 + b1)), eq("k", tie(a2 + b2)), n(K)]);
  },
});
