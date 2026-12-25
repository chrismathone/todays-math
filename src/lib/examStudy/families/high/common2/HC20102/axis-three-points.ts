/**
 * 2-27 PA²+PB²=k 를 만족시키는 좌표축 위의 점이 세 개가 되는 모든 k 의 값의 합 (심화중 · 단답 · 그림 없음). 설계 §2.
 *
 * 묶음 «좌표축 위의 점의 개수»(2-10 과 같은 셈 `axis-count.ts`). 설계의 «그런 점이 하나뿐인 k» 는 작은 최솟값 하나만
 * 읽으면 끝나 심화중의 «조건 읽기 둘»에 모자라 «세 개»로 바꿨다. 세 개가 되는 길은 둘이다.
 *  (i) 한 축의 방정식이 중근(판별식 = 0)이고 다른 축이 서로 다른 두 실근 — k = M(큰 최솟값).
 *  (ii) 두 축 모두 서로 다른 두 실근인데 원점이 두 축에 함께 있어 한 번만 센다 — k = K(원점에서의 값).
 * 답은 M + K. 막을 오해: 원점의 겹침을 놓침(M) · 중근을 놓침(K) · 작은 최솟값 m 을 씀(m + K). 셋 모두 정답과 다르다.
 * 갈래: x축의 최솟값이 큼 / y축의 최솟값이 큼.
 *
 * 같은 수: `axisKey`. 2-10 과 같은 짝은 쓰지 않는다(묶음 안에서 같은 두 점이 두 번 나오지 않게 열쇠를 같이 쓴다).
 */
import { eq, int, n, res } from "../../check";
import { spec } from "../../spec";
import { P, pick, seg } from "./kit";
import {
  axisBad,
  axisKey,
  axisLines,
  axisParts,
  type AxisArgs,
} from "./axis-count";

const KEY = "axis-three-points";
const BRANCH = ["x축의 최솟값이 큼", "y축의 최솟값이 큼"];

function parts(...x: AxisArgs) {
  const p = axisParts(...x);
  const answer = p.M + p.K;
  const ks: number[] = [];
  for (let k = 1; k <= p.K + 50; k++) if (p.count(k) === 3) ks.push(k);
  return { ...p, answer, ks };
}

function bad(...x: AxisArgs): string | false {
  const why = axisBad(...x);
  if (why) return why;
  if (x[0] === x[2] && x[1] === x[3]) return "두 점이 같다";
  const c = parts(...x);
  if (c.ks.length !== 2 || c.ks[0] !== c.M || c.ks[1] !== c.K)
    return "세 개가 되는 k 가 M, K 둘이 아니다";
  if (c.K - c.M < 3) return "원점의 값이 큰 최솟값에 너무 가깝다";
  if (c.answer > 150) return "답이 크다";
  if (x.map(Math.abs).includes(c.answer)) return "답이 발문에 있는 수다";
  return false;
}

export const axisThreePoints = spec<AxisArgs>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "거리의 제곱의 합이 주어진 좌표축 위의 점이 세 개가 되는 상수",
  ability: "reasoning",
  plan: "x축 위의 점과 y축 위의 점을 따로 놓아 두 이차방정식을 세우고, 한 방정식이 중근을 가지는 경우와 원점이 두 축에 함께 있는 경우로 나누어 점이 세 개가 되는 k 를 모두 찾는다.",
  why: "점의 개수는 두 판별식과 원점의 겹침을 함께 읽어야 정해지고, 세 개가 되는 길은 중근과 원점의 두 가지이다.",
  concepts: [1],
  pre: ["h1-02-08-c1"],
  bundle: "좌표축 위의 점의 개수",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $${seg("PA")}^2+${seg("PB")}^2=k$를 만족시키는 점 $${P("P")}$ 가운데 좌표축 위에 있는 점이 세 개가 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "A(a₁, a₂) · B(b₁, b₂) 의 좌표는 0 이 아닌 -5 ~ 5 의 정수, a₁+b₁ · a₂+b₂ 는 0 이 아닌 짝수이고 절댓값이 다르다",
    when: "두 축의 최솟값이 양의 정수이고 다르며, 원점의 값이 큰 최솟값보다 3 이상 크다.",
    branch: BRANCH.join(" / "),
    load: "답 150 이하",
    each: () => {
      const R = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
      const out: AxisArgs[] = [];
      for (const a1 of R)
        for (const a2 of R)
          for (const b1 of R)
            for (const b2 of R) {
              const x: AxisArgs = [a1, a2, b1, b2];
              if (!bad(...x)) out.push(x);
            }
      return pick(out, KEY);
    },
    test: (...x) => bad(...x),
    twin: (...x) => [`afp:${axisKey(...x)}`],
    same: (...x) => [`afp:${axisKey(...x)}`],
    count: 8,
    // 원점의 겹침을 빼고 풀면 중근의 경우 k = M 하나만 남는다
    drop: (...x) => `$${parts(...x).M}$`,
    audit: (...x) => {
      // 다른 길: k 를 반정수 간격으로 훑어 판별식의 부호로 점을 센다(실수 k 가 정수 밖에 있지 않음을 확인)
      const [a1, a2, b1, b2] = x;
      const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
      const roots = (u: number, k: number) => {
        const D = u * u - 2 * (K - k);
        return D > 0 ? 2 : D === 0 ? 1 : 0;
      };
      let sum = 0;
      for (let i = 0; i <= 2 * (K + 50); i++) {
        const k = i / 2;
        if (roots(a1 + b1, k) + roots(a2 + b2, k) - (k === K ? 1 : 0) === 3)
          sum += k;
      }
      return sum === parts(...x).answer ? false : "훑어 센 합이 다르다";
    },
  },
  make(...x) {
    const c = parts(...x);
    const [l1, l2] = axisLines(...x);
    const big = c.m1 > c.m2 ? "$x$축" : "$y$축";
    const small = c.m1 > c.m2 ? "$y$축" : "$x$축";
    return {
      branch: BRANCH[c.m1 > c.m2 ? 0 : 1]!,
      slots: [...x],
      answer: `$${c.answer}$`,
      steps: [
        [
          `${l1} ${l2}`,
          "두 축의 방정식을 세웠으나 판별식의 부호와 점의 개수를 한 축에서만 바르게 읽었다.",
          "점 $\\mathrm{P}$와 선분 $\\mathrm{AB}$의 중점 $\\mathrm{N}$에 대하여 $\\overline{\\mathrm{PA}}^2+\\overline{\\mathrm{PB}}^2=2\\overline{\\mathrm{PN}}^2+\\dfrac{\\overline{\\mathrm{AB}}^2}{2}$을 써서 각 축까지의 거리로 개수를 읽어도 된다.",
          `판별식에서 이차항의 계수 $2$를 빠뜨려 $\\dfrac{D}{4}=(\\text{일차항 계수의 절반})^2-(${c.K}-k)$로 세면 두 축의 경계가 $${c.K - c.s1 * c.s1}$, $${c.K - c.s2 * c.s2}$가 되어 합을 $${Math.max(c.K - c.s1 * c.s1, c.K - c.s2 * c.s2) + c.K}$로 구한다.`,
          undefined,
          { evidence: "두 축의 판별식과 점의 개수" },
        ],
        [
          `두 축에 함께 있는 점은 원점이고, 원점에서 $${seg("PA")}^2+${seg("PB")}^2=${c.K}$이다. (i) $k\\ne ${c.K}$이면 원점은 그런 점이 아니어서 두 축 위의 점이 겹치지 않으므로 세 개가 되려면 한 축은 한 개, 다른 축은 두 개여야 한다. ${big} 위의 점이 한 개인 $k=${c.M}$일 때 ${small} 위의 점은 두 개이다. ${small} 위의 점이 한 개인 $k=${c.m}$일 때 ${big} 위의 점은 없다. 따라서 $k=${c.M}$이다. (ii) $k=${c.K}$이면 두 축 위의 점이 두 개씩이고 원점을 한 번만 세어 세 개이다.`,
          "두 경우 가운데 하나만 찾았다.",
          "$k$의 범위를 나누어 점의 개수를 표로 세어 세 개인 값을 골라도 된다.",
          `원점이 두 축에 함께 있음을 놓쳐 $k=${c.M}$만 찾아 $${c.M}$을 답했다.`,
          undefined,
          { evidence: "중근의 경우와 원점의 경우" },
        ],
        `따라서 모든 $k$의 값의 합은 $${c.M}+${c.K}=${c.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const [a1, a2, b1, b2] = slots.map(int);
    // 다른 길: 두 축의 방정식 2t² − 2ut + K − k = 0 의 근을 직접 구해 점을 모으고(원점은 한 번), k 를 훑는다
    const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
    const pts = (k: number) => {
      const out = new Set<string>();
      for (const [u, axis] of [
        [a1 + b1, 0],
        [a2 + b2, 1],
      ] as const) {
        const D = 4 * u * u - 8 * (K - k);
        if (D < 0) continue;
        for (const t of D === 0
          ? [u / 2]
          : [(2 * u - Math.sqrt(D)) / 4, (2 * u + Math.sqrt(D)) / 4]) {
          const r = Math.round(t * 1e9) / 1e9 + 0;
          out.add(axis === 0 ? `${r},0` : `0,${r}`);
        }
      }
      return out.size;
    };
    const ks: number[] = [];
    for (let k = 1; k <= K + 50; k++) if (pts(k) === 3) ks.push(k);
    const tie = (u: number) => K - (u * u) / 2;
    return res(
      n(ks.reduce((s, k) => s + k, 0)),
      [eq("k", n(tie(a1 + b1))), eq("k", n(tie(a2 + b2)))],
      [n(K), ...ks.map((k) => eq("k", n(k)))],
    );
  },
});
