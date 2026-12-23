/**
 * HC10303 조합 — 심화하 · 심화중.
 *
 * 경우를 나누어 조합의 수를 더하거나, 전체에서 조건에 맞지 않는 것을 빼거나, 도형을 직선 · 점의 고르기로
 * 바꾸어 센다. 조를 나누는 것(HC10304)과 중복조합은 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { count, fresh, int, need, picks, range, readStreets } from "./check";
import {
  C,
  P,
  cEq,
  cT,
  fact,
  gridFigure,
  pEq,
  pT,
  placed,
  row,
  startOf,
  sumT,
  timesT,
  type At,
} from "./kit";
import {
  COLLINEAR,
  DIAGONAL,
  PART_LINE,
  PERMUTATION,
  PRODUCT_RULE,
  ROLES,
  SUM_RULE,
} from "./names";

const cWays = (n: number, r: number) => (r === 1 ? `${n}` : cEq(n, r));
const crowd = (a: number, b: number) => [
  ...range(1, a).map((i) => `a${i}`),
  ...range(1, b).map((i) => `b${i}`),
];
const inA = (s: string) => s[0] === "a";
const ones = (xs: readonly string[]) => xs.filter(inA).length;
/** 잘못된 풀이가 우연히 정답과 같아지는 조건값을 막는다. */
const strict = (v: number, slips: readonly (readonly [number, string])[]) => {
  const same = slips.find(([x]) => x === v);
  need(!same, `잘못된 풀이가 정답과 같습니다. ${same?.[1].slice(0, 50)}`);
  return slips as [number, string][];
};
/** 세 점이 한 직선 위에 있는지 */
const straight = (a: number[], b: number[], c: number[]) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) === 0;

export const k03b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "smallest-and-largest-fixed",
    format: "객관식",
    difficulty: "심화하",
    title: "가장 큰 수와 가장 작은 수의 차가 정해진 자연수 고르기",
    ability: "reasoning",
    plan: "가장 작은 수로 경우를 나누면 가장 큰 수가 함께 정해지고, 경우마다 나머지 수를 그 두 수 사이의 자연수 가운데에서 고르는 조합의 수를 구해 더한다.",
    why: "차가 정해진 가장 작은 수와 가장 큰 수의 짝이 몇 가지인지와, 짝마다 나머지 수를 고를 범위가 두 수 «사이»라는 것을 함께 판단해야 한다.",
    concepts: [2, 1],
    pre: [ROLES, PRODUCT_RULE, SUM_RULE],
    prompt: `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 $@$개를 고를 때, 고른 수 가운데 가장 큰 수와 가장 작은 수의 차가 $@$인 경우의 수는?`,
    args: [
      [10, 4, 7, 1],
      [12, 3, 5, 2],
      [9, 4, 5, 3],
      [11, 5, 7, 4],
      [13, 3, 8, 5],
    ] as [N: number, r: number, d: number, at: At][],
    make(N: number, r: number, d: number, at: At) {
      const gap = d - 1;
      const pairs = N - d;
      const each = C(gap, r - 2);
      const v = pairs * each;
      const pickT = (n: number, k: number) =>
        k === 1 ? `$${n}$가지` : `$${cEq(n, k)}$가지`;
      return {
        branch: r === 3 ? "사이에서 한 개를 고름" : "사이에서 여러 개를 고름",
        slots: [N, r, d],
        answer: `$${v}$`,
        steps: [
          `가장 작은 수를 $k$라 하면 가장 큰 수는 $k+${d}$이고, $k+${d}\\leq ${N}$이어야 하므로 $k$는 $1$부터 $${pairs}$까지 $${pairs}$가지이다. 가장 작은 수가 다르면 다른 고르기이므로 이 경우들은 서로 겹치지 않는다.`,
          `경우마다 나머지 ${r === 3 ? "한 개의 수" : `$${r - 2}$개의 수`}는 $k$보다 크고 $k+${d}$보다 작은 $${gap}$개의 자연수 가운데에서 골라야 하고, 이 가운데 어느 것을 골라도 가장 작은 수와 가장 큰 수는 그대로이므로 ${pickT(gap, r - 2)}이다.`,
          `경우마다 그 수가 같으므로 합의 법칙에 의하여 구하는 경우의 수는 $${pairs}\\times ${each}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              each,
              `가장 작은 수를 한 가지로 정해 두고 그 사이에서만 골라 $${each}$로 구했다.`,
            ],
            [
              (pairs - 1) * each,
              `가장 작은 수가 될 수 있는 것을 $1$부터 $${N - d - 1}$까지로 보아 $${pairs - 1}\\times ${each}=${(pairs - 1) * each}$로 구했다.`,
            ],
            [
              (pairs + 1) * each,
              `가장 작은 수가 될 수 있는 것을 $1$부터 $${N - d + 1}$까지로 보아 $${pairs + 1}\\times ${each}=${(pairs + 1) * each}$로 구했다.`,
            ],
            [
              pairs * C(d, r - 2),
              `두 수 사이의 자연수를 $${d}$개로 세어 $${pairs}\\times ${C(d, r - 2)}=${pairs * C(d, r - 2)}$로 구했다.`,
            ],
            [
              pairs * C(d + 1, r - 2),
              `가장 작은 수와 가장 큰 수도 나머지 수의 후보에 넣어 $${pairs}\\times ${C(d + 1, r - 2)}=${pairs * C(d + 1, r - 2)}$로 구했다.`,
            ],
            [
              pairs + each,
              `가장 작은 수를 정하는 것과 나머지 수를 고르는 것을 더해 $${pairs}+${each}=${pairs + each}$로 구했다.`,
            ],
            ...(r >= 4
              ? [
                  [
                    pairs * P(gap, r - 2),
                    `나머지 수를 고르는 차례까지 구별해 $${pairs}\\times ${P(gap, r - 2)}=${pairs * P(gap, r - 2)}$로 구했다.`,
                  ] as const,
                ]
              : []),
            [
              2 * v,
              `가장 작은 수와 가장 큰 수가 서로 바뀌는 경우도 따로 세어 $2\\times ${v}=${2 * v}$로 구했다.`,
            ],
            [
              pairs * C(gap - 1, r - 2),
              `두 수 사이의 자연수를 $${d}-2=${gap - 1}$개로 세어 $${pairs}\\times ${C(gap - 1, r - 2)}=${pairs * C(gap - 1, r - 2)}$로 구했다.`,
            ],
          ]),
          at,
          C(N, r),
        ),
      };
    },
    check([n, r, d]) {
      fresh();
      const [N, R, D] = [n, r, d].map(int);
      need(R >= 3 && D >= R - 1 && D < N && N <= 14, "조건이 알맞지 않습니다.");
      return res(
        count(picks(range(1, N), R), (t) => t[t.length - 1] - t[0] === D),
        [N - D],
      );
    },
  }),
  spec({
    key: "more-teachers-than-students",
    format: "객관식",
    difficulty: "심화하",
    title: "교사가 학생보다 많도록 위원 뽑기",
    ability: "reasoning",
    plan: "뽑힌 교사의 수로 경우를 나누어 교사가 학생보다 많은 경우만 남기고, 경우마다 조합의 수를 곱한 뒤 더한다.",
    why: "«많다»를 인원의 짝으로 바꾸고, 교사가 모자라 생기지 않는 경우를 가려야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `교사 $@$명과 학생 $@$명 가운데에서 위원 $@$명을 뽑을 때, 뽑힌 교사가 뽑힌 학생보다 많은 경우의 수는?`,
    args: [
      [4, 6, 5, 1],
      [5, 6, 3, 2],
      [6, 5, 3, 3],
      [7, 4, 3, 4],
      [6, 3, 4, 5],
    ] as [a: number, b: number, r: number, at: At][],
    make(a: number, b: number, r: number, at: At) {
      const low = Math.floor(r / 2) + 1;
      const cases = range(low, r).filter((i) => i <= a && r - i <= b);
      const parts = cases.map((i) => C(a, i) * C(b, r - i));
      const v = parts.reduce((s, x) => s + x, 0);
      const all = C(a + b, r);
      const caseT = (i: number) =>
        r - i === 0
          ? `교사 $${i}$명만 뽑는 경우는 $${cWays(a, i)}$가지`
          : i === a
            ? `교사 $${i}$명을 모두 뽑고 학생 $${r - i}$명을 뽑는 경우는 $${cWays(b, r - i)}$가지`
            : `교사 $${i}$명, 학생 $${r - i}$명을 뽑는 경우는 $${cT(a, i)}\\times ${cT(b, r - i)}=${C(a, i)}\\times ${C(b, r - i)}=${C(a, i) * C(b, r - i)}$가지`;
      const missing = range(low, r).filter((i) => i > a);
      const even = r % 2 === 0 ? C(a, r / 2) * C(b, r / 2) : 0;
      const onlyT = r <= a ? C(a, r) : 0;
      // 학생이 교사보다 많은 경우
      const fewer = range(0, Math.ceil(r / 2) - 1)
        .filter((i) => i <= a && r - i <= b)
        .reduce((s, i) => s + C(a, i) * C(b, r - i), 0);
      return {
        branch: missing.length
          ? "교사가 모자란 경우가 있음"
          : "교사가 모자란 경우가 없음",
        slots: [a, b, r],
        answer: `$${v}$`,
        steps: [
          `뽑힌 교사의 수로 경우를 나눈다. 교사가 학생보다 많으려면 위원 $${r}$명 가운데 교사가 $${low}$명 이상이어야 하${missing.length ? `고, 교사는 $${a}$명뿐이므로` : "므로"} 뽑힌 교사는 ${cases
            .map((i) => `$${i}$명`)
            .join(
              " 또는 ",
            )}이다. 교사의 수가 다르면 다른 뽑기이므로 이 경우들은 겹치지 않는다.`,
          `${cases.map(caseT).join(", ")}이다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              parts[0],
              `교사가 학생보다 많아지는 가장 적은 인원인 교사 $${cases[0]}$명, 학생 $${r - cases[0]}$명인 경우만 세어 $${parts[0]}$로 구했다.`,
            ],
            [
              C(a, Math.min(r, a)) * C(b, r - Math.min(r, a)),
              `교사를 될 수 있는 한 많이 뽑는 경우만 세어 $${C(a, Math.min(r, a)) * C(b, r - Math.min(r, a))}$로 구했다.`,
            ],
            ...(r % 2 === 0
              ? [
                  [
                    v + even,
                    `교사와 학생이 같은 수인 경우까지 더해 $${v}+${even}=${v + even}$으로 구했다.`,
                  ] as const,
                ]
              : []),
            [
              all / 2,
              `교사가 많은 경우와 학생이 많은 경우가 반씩이라고 보아 $${cEq(a + b, r)}$의 절반인 $${all / 2}$로 구했다.`,
            ],
            [
              all - (r <= b ? C(b, r) : 0),
              `학생만 뽑히는 경우만 빼어 $${all}-${r <= b ? C(b, r) : 0}=${all - (r <= b ? C(b, r) : 0)}$으로 구했다.`,
            ],
            [
              C(a, low) * C(a + b - low, r - low),
              `교사 $${low}$명을 먼저 뽑고 나머지 $${r - low}$명을 남은 $${a + b - low}$명 가운데에서 뽑아 $${C(a, low)}\\times ${C(a + b - low, r - low)}=${C(a, low) * C(a + b - low, r - low)}$로 구했다. 이렇게 하면 교사가 더 많이 뽑힌 위원회가 여러 번 세어진다.`,
            ],
            ...(onlyT > 0
              ? [
                  [
                    v - onlyT,
                    `교사만 뽑히는 경우를 빠뜨려 $${v}-${onlyT}=${v - onlyT}$로 구했다.`,
                  ] as const,
                ]
              : []),
            [
              fewer,
              `구하는 것과 반대로 학생이 교사보다 많은 경우를 세어 $${fewer}$로 구했다.`,
            ],
          ]),
          at,
          all,
        ),
      };
    },
    check([a, b, r]) {
      fresh();
      const [A, B, R] = [a, b, r].map(int);
      need(R >= 3 && R <= A + B && A + B <= 11, "조건이 알맞지 않습니다.");
      return res(count(picks(crowd(A, B), R), (t) => ones(t) > R - ones(t)));
    },
  }),
  spec({
    key: "three-numbers-sum-parity",
    format: "단답형",
    difficulty: "심화하",
    title: "고른 세 수의 합이 짝수 또는 홀수인 경우",
    ability: "reasoning",
    plan: "세 수의 합의 홀짝은 고른 수 가운데 홀수의 개수로 정해지므로, 홀수의 개수로 경우를 나누어 조합의 수를 곱하고 더한다.",
    why: "합의 조건을 홀수의 개수에 대한 조건으로 바꾸고, 경우마다 두 무리에서 고르는 수를 곱해야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: [
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 세 수를 고를 때, 세 수의 합이 짝수인 경우의 수를 구하시오.`,
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 세 수를 고를 때, 세 수의 합이 홀수인 경우의 수를 구하시오.`,
    ],
    args: [
      [9, false],
      [10, false],
      [12, false],
      [11, true],
      [8, true],
    ] as [n: number, odd: boolean][],
    make(n: number, odd: boolean) {
      const o = Math.ceil(n / 2);
      const e = Math.floor(n / 2);
      // 홀수 i개, 짝수 3-i개
      const ks = odd ? [3, 1] : [0, 2];
      const part = (i: number) => C(o, i) * C(e, 3 - i);
      const parts = ks.map(part);
      const v = parts.reduce((s, x) => s + x, 0);
      const caseT = (i: number) =>
        i === 0
          ? `세 수가 모두 짝수인 경우는 $${cEq(e, 3)}$가지`
          : i === 3
            ? `세 수가 모두 홀수인 경우는 $${cEq(o, 3)}$가지`
            : i === 1
              ? `홀수 한 개와 짝수 두 개를 고르는 경우는 $${o}\\times ${cT(e, 2)}=${o}\\times ${C(e, 2)}=${part(1)}$가지`
              : `홀수 두 개와 짝수 한 개를 고르는 경우는 $${cT(o, 2)}\\times ${e}=${C(o, 2)}\\times ${e}=${part(2)}$가지`;
      const word = odd ? "홀수" : "짝수";
      return {
        form: odd ? 1 : 0,
        branch: odd ? "합이 홀수" : "합이 짝수",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `$1$부터 $${n}$까지의 자연수 가운데 홀수는 $${o}$개, 짝수는 $${e}$개이다.`,
          `짝수를 더해도 합의 홀짝은 바뀌지 않고 홀수를 하나 더할 때마다 바뀌므로, 세 수의 합은 고른 홀수의 개수가 ${odd ? "홀수 개($1$개 또는 $3$개)" : "짝수 개($0$개 또는 $2$개)"}일 때 ${word}이다. 고른 홀수의 개수로 경우를 나누면 서로 겹치지 않는다.`,
          `${ks.map(caseT).join(", ")}이다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 6 && N <= 14, "조건이 알맞지 않습니다.");
      const want = form === 1 ? 1 : 0;
      return res(
        count(picks(range(1, N), 3), (t) => (t[0] + t[1] + t[2]) % 2 === want),
      );
    },
  }),
  spec({
    key: "intersections-with-parallel-lines",
    format: "단답형",
    difficulty: "심화하",
    title: "평행한 직선과 한 점에서 만나는 직선이 섞인 직선들의 교점의 개수",
    ability: "reasoning",
    plan: "교점을 만나는 두 직선의 짝으로 세되, 평행하여 만나지 않는 짝은 빼고 한 점에서 만나는 직선들의 짝이 모두 같은 점 하나를 주는 것을 고친다.",
    why: "만나지 않는 짝을 빼는 것과, 여러 짝이 한 교점을 함께 주는 것을 둘 다 판단해야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PART_LINE],
    prompt: `평면 위에 서로 다른 직선 $@$개가 있다. 이 가운데 $@$개만 서로 평행하고, 이 $@$개에서 두 개를 고른 것이 아니면 어느 두 직선도 평행하지 않다. 또 나머지 직선 가운데 $@$개는 한 점에서 만나고, 이 $@$개에서 세 개를 고른 것이 아니면 어느 세 직선도 한 점에서 만나지 않는다. 이 직선들의 교점의 개수를 구하시오.`,
    args: [
      [8, 3, 3],
      [9, 4, 3],
      [10, 3, 4],
      [11, 5, 4],
      [12, 4, 5],
    ] as [n: number, k: number, t: number][],
    make(n: number, k: number, t: number) {
      const all = C(n, 2);
      const par = C(k, 2);
      const meet = C(t, 2);
      const v = all - par - (meet - 1);
      return {
        branch:
          t === 3
            ? "세 직선이 한 점에서 만남"
            : "네 직선 이상이 한 점에서 만남",
        slots: [n, k, k, t, t],
        answer: `$${v}$`,
        steps: [
          `평행하지 않은 두 직선은 한 점에서 만나므로, 두 직선의 짝마다 교점을 하나씩 세고 만나지 않는 짝은 빼며 같은 교점을 여러 번 센 것은 한 번으로 고친다.`,
          `$${n}$개의 직선 가운데 두 직선을 고르는 경우는 $${cEq(n, 2)}$가지이다.`,
          `이 가운데 서로 평행한 $${k}$개의 직선에서 두 직선을 고른 $${cWays(k, 2)}$가지는 만나지 않으므로 뺀다.`,
          `한 점에서 만나는 $${t}$개의 직선에서 두 직선을 고른 $${cEq(t, 2)}$가지는 모두 같은 점 하나를 주므로, 이 점을 한 번만 세려면 $${meet}-1=${meet - 1}$을 더 뺀다. 이 $${t}$개에서 세 개를 고른 것이 아니면 어느 세 직선도 한 점에서 만나지 않으므로, 나머지 짝이 주는 교점은 모두 서로 다르고 이 점과도 다르다.`,
          `따라서 교점의 개수는 $${all}-${par}-${meet - 1}=${v}$이다.`,
        ],
      };
    },
    check([n, k, k2, t, t2]) {
      fresh();
      const [N, K, T] = [int(n), int(k), int(t)];
      need(
        int(k2) === K &&
          int(t2) === T &&
          K >= 2 &&
          T >= 3 &&
          K + T <= N &&
          N <= 14,
        "조건이 알맞지 않습니다.",
      );
      // 직선 1부터 K까지는 방향 0으로 평행하고, 나머지는 저마다 다른 방향이다.
      // 직선 K+1부터 K+T까지는 한 점 O를 지나고, 그 밖의 세 직선은 한 점에서 만나지 않는다.
      const dir = (i: number) => (i <= K ? 0 : i);
      const atO = (i: number) => i > K && i <= K + T;
      const points = new Set(
        picks(range(1, N), 2)
          .filter(([x, y]) => dir(x) !== dir(y))
          .map(([x, y]) => (atO(x) && atO(y) ? "O" : `${x}-${y}`)),
      );
      return res(points.size, [picks(range(1, N), 2).length]);
    },
  }),
  spec({
    key: "triangles-from-points-on-two-lines",
    format: "서술형",
    difficulty: "심화하",
    title: "평행한 두 직선 위의 점으로 만드는 삼각형",
    ability: "problem_solving",
    plan: "한 직선 위의 세 점은 삼각형을 만들지 못하므로, 두 점을 고르는 직선이 어느 것인지로 경우를 나누어 조합의 수를 곱하고 더한다.",
    why: "삼각형이 되는 조건을 «두 점은 한 직선에서, 한 점은 다른 직선에서»로 바꾸고 두 경우를 빠짐없이 더해야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `서로 평행한 두 직선 $l$, $m$이 있다. 직선 $l$ 위에 서로 다른 점 $@$개, 직선 $m$ 위에 서로 다른 점 $@$개가 있을 때, 이 점들 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3],
      [5, 3],
      [5, 4],
      [6, 4],
      [7, 3],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const x = C(p, 2) * q;
      const y = C(q, 2) * p;
      const v = x + y;
      const all = C(p + q, 3);
      const same = C(p, 3) + C(q, 3);
      return {
        branch: q === 3 ? "m 위의 점이 세 개" : "m 위의 점이 네 개",
        slots: [p, q],
        answer: `$${v}$`,
        steps: [
          `세 점이 삼각형을 이루려면 한 직선 위에 있지 않아야 한다. 같은 직선 위의 세 점은 삼각형을 만들지 못하고, 두 직선은 평행하여 만나지 않으므로 두 직선에서 고른 세 점은 한 직선 위에 있지 않다. 따라서 한 직선에서 두 점, 다른 직선에서 한 점을 골라야 하고, 두 점을 고르는 직선이 $l$인지 $m$인지로 경우를 나누면 두 경우는 겹치지 않으며 이 밖의 삼각형은 없다.`,
          row(
            `$l$에서 두 점, $m$에서 한 점을 고르는 경우는 $${cT(p, 2)}\\times ${q}=${C(p, 2)}\\times ${q}=${x}$가지이다.`,
            `한 직선에서 두 점, 다른 직선에서 한 점을 고른다는 것은 썼으나 이 경우의 수를 잘못 셌다.`,
            startOf(
              `전체에서 빼는 방법이면, 먼저 $${p + q}$개의 점에서 세 점을 고르는 경우는 $${cEq(p + q, 3)}$가지이다.`,
              all,
            ),
            [
              `두 점을 고르는 차례까지 구별해 $${pT(p, 2)}\\times ${q}=${P(p, 2) * q}$가지로 셌다.`,
              P(p, 2) * q,
            ],
            x,
          ),
          row(
            `$m$에서 두 점, $l$에서 한 점을 고르는 경우는 $${cT(q, 2)}\\times ${p}=${C(q, 2)}\\times ${p}=${y}$가지이므로, 합의 법칙에 의하여 $${x}+${y}=${v}$이다.`,
            `두 경우를 모두 세었으나 둘째 경우의 수를 잘못 구했거나 두 경우를 더하지 않았다. 전체에서 빼는 방법으로 한쪽 직선 위의 세 점을 고르는 경우만 뺀 것도 여기에 든다.`,
            [
              `그 가운데 한 직선 위의 세 점을 고른 $${cT(p, 3)}+${cT(q, 3)}=${C(p, 3)}+${C(q, 3)}=${same}$가지는 삼각형이 되지 않으므로 빼면 $${all}-${same}=${v}$이다.`,
              v,
            ],
            [
              `$l$ 위의 세 점을 고르는 경우만 빼고 $m$ 위의 세 점을 고르는 경우는 빼지 않아 $${all}-${C(p, 3)}=${all - C(p, 3)}$으로 구했다.`,
              all - C(p, 3),
            ],
            v,
          ),
          `고른 세 점이 다르면 삼각형도 다르므로 같은 삼각형이 두 번 세어지지 않는다.`,
          `따라서 삼각형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([p, q]) {
      fresh();
      const [Pn, Q] = [int(p), int(q)];
      need(Pn >= 3 && Q >= 3 && Pn + Q <= 11, "조건이 알맞지 않습니다.");
      // l은 y=0, m은 y=1인 평행한 두 직선이다.
      const dots = [
        ...range(1, Pn).map((i) => [i, 0]),
        ...range(1, Q).map((j) => [j, 1]),
      ];
      const tri = picks(dots, 3).filter(([a, b, c]) => !straight(a, b, c));
      return res(
        tri.length,
        [count(tri, (t) => t.filter((d) => d[1] === 0).length === 2)],
        [tri.length],
      );
    },
  }),
  spec({
    key: "at-least-two-subjects",
    format: "서술형",
    difficulty: "심화하",
    title: "두 과목 이상이 섞이도록 문제집 고르기",
    ability: "problem_solving",
    plan: "두 과목 이상이 섞이지 않는 것은 한 과목만 고르는 것이므로, 전체 고르기에서 과목마다 그 과목만 고르는 경우를 뺀다.",
    why: "«두 과목 이상»을 직접 나누면 경우가 많으므로 반대쪽을 세어 빼는 것이 낫고, 권수가 모자란 과목을 가려야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, ROLES],
    prompt: `서로 다른 수학 문제집 $@$권, 영어 문제집 $@$권, 과학 문제집 $@$권 가운데에서 $@$권을 고를 때, 두 과목 이상의 문제집이 섞이도록 고르는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3, 2, 3],
      [5, 4, 3, 3],
      [6, 3, 2, 3],
      [5, 4, 2, 4],
      [6, 4, 3, 4],
    ] as [a: number, b: number, c: number, r: number][],
    make(a: number, b: number, c: number, r: number) {
      const T = a + b + c;
      const all = C(T, r);
      const kinds = [
        ["수학", a],
        ["영어", b],
        ["과학", c],
      ] as const;
      const can = kinds.filter(([, x]) => x >= r);
      const cannot = kinds.filter(([, x]) => x < r);
      const each = can.map(([, x]) => C(x, r));
      const S = each.reduce((s, x) => s + x, 0);
      const v = all - S;
      // 세 과목이 모두 섞인 것: 과목마다 한 권 이상
      let three = 0;
      const threeT: string[] = [];
      const f = (x: number, i: number) => (i === 1 ? `${x}` : cT(x, i));
      for (const i of range(1, a))
        for (const j of range(1, b)) {
          const l = r - i - j;
          if (l >= 1 && l <= c) {
            three += C(a, i) * C(b, j) * C(c, l);
            threeT.push(timesT([f(a, i), f(b, j), f(c, l)]));
          }
        }
      const two = v - three;
      // 두 과목만 섞인 것: 과목의 짝마다 두 과목에서 고르고 한 과목만 고른 것을 뺀다.
      const duo = [
        [a, b],
        [a, c],
        [b, c],
      ].map(
        ([x, y]) =>
          C(x + y, r) - (x >= r ? C(x, r) : 0) - (y >= r ? C(y, r) : 0),
      );
      if (duo.reduce((s, x) => s + x, 0) !== two)
        throw Error("두 과목만 섞인 경우의 수가 맞지 않습니다.");
      return {
        branch: cannot.length
          ? "한 과목만으로 고를 수 없는 과목이 있음"
          : "어느 과목만으로도 고를 수 있음",
        slots: [a, b, c, r],
        answer: `$${v}$`,
        steps: [
          `두 과목 이상이 섞이지 않는 것은 한 과목의 문제집만 고르는 경우이므로, 전체 경우에서 한 과목의 문제집만 고르는 경우를 뺀다. 한 과목만 고르는 경우는 그 과목이 무엇인지로 나뉘고 서로 겹치지 않는다.`,
          row(
            `전체 $${T}$권 가운데에서 $${r}$권을 고르는 경우는 $${cEq(T, r)}$가지이다.`,
            `전체에서 고르는 경우를 조합으로 세었으나 계산을 잘못했다.`,
            startOf(
              `섞인 과목의 수로 나누는 방법이면, 먼저 세 과목이 모두 섞인 경우는 과목마다 한 권 이상 고르는 것이므로 $${threeT.join("+")}=${three}$가지이다.`,
              three,
            ),
            [`고르는 차례까지 구별해 $${pEq(T, r)}$가지로 셌다.`, P(T, r)],
            all,
          ),
          row(
            `한 과목만 고르는 경우는 ${can.map(([s, x]) => `${s} 문제집만 고르는 $${cWays(x, r)}$가지`).join(", ")}${cannot.length ? `이고, ${cannot.map(([s, x]) => `${s} 문제집은 $${x}$권뿐`).join(", ")}이라 그 과목만으로는 $${r}$권을 고를 수 없으므로` : "이므로"} 모두 $${sumT(each)}$가지이다. 따라서 구하는 경우의 수는 $${all}-${S}=${v}$이다.`,
            `한 과목만 고르는 경우를 빼야 한다는 것은 썼으나 그 경우의 수를 잘못 세었다.`,
            [
              `두 과목만 섞인 경우는 수학과 영어, 수학과 과학, 영어와 과학의 짝마다 그 두 과목의 문제집에서 $${r}$권을 고르고 한 과목만 고른 것을 빼면 차례로 ${duo.map((x) => `$${x}$가지`).join(", ")}이므로 $${sumT(duo)}$가지이고, 모두 $${three}+${two}=${v}$이다.`,
              v,
            ],
            [`세 과목이 모두 섞인 경우만 세어 $${three}$가지로 구했다.`, three],
            v,
          ),
          `한 과목만 고르는 경우를 모두 뺐으므로 남은 것은 두 과목 이상이 섞인 고르기뿐이다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, c, r]) {
      fresh();
      const [A, B, Cn, R] = [a, b, c, r].map(int);
      need(R >= 3 && A + B + Cn <= 13, "조건이 알맞지 않습니다.");
      const books = [
        ...range(1, A).map(() => 0),
        ...range(1, B).map(() => 1),
        ...range(1, Cn).map(() => 2),
      ].map((k, i) => ({ k, i }));
      const all = picks(books, R);
      const v = count(all, (t) => new Set(t.map((x) => x.k)).size >= 2);
      return res(v, [all.length], [v]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "monotone-digit-numbers",
    format: "객관식",
    difficulty: "심화중",
    title: "높은 자리일수록 숫자가 크거나 작은 자연수",
    ability: "reasoning",
    plan: "서로 다른 숫자를 고르면 자리의 크기 조건에 맞게 늘어놓는 방법은 하나뿐이므로 숫자를 고르는 조합의 수를 구하되, 0이 올 수 있는지 따진다.",
    why: "늘어놓는 차례가 저절로 정해진다는 것과 0이 맨 앞자리에 오는지를 함께 판단해야 한다.",
    concepts: [1, 4],
    pre: [PERMUTATION, PRODUCT_RULE],
    prompt: [
      `높은 자리의 숫자가 낮은 자리의 숫자보다 항상 큰 $@$자리 자연수의 개수는?`,
      `높은 자리의 숫자가 낮은 자리의 숫자보다 항상 작은 $@$자리 자연수의 개수는?`,
    ],
    args: [
      [false, 3, 1],
      [false, 7, 2],
      [true, 5, 3],
      [true, 4, 4],
      [true, 3, 5],
    ] as [down: boolean, r: number, at: At][],
    make(down: boolean, r: number, at: At) {
      const D = down ? 10 : 9;
      const v = C(D, r);
      const other = C(down ? 9 : 10, r);
      return {
        form: down ? 0 : 1,
        branch: down ? "0을 쓸 수 있음" : "0을 쓸 수 없음",
        slots: [r],
        answer: `$${v}$`,
        steps: [
          `조건에 맞는 수는 각 자리의 숫자가 모두 다르고, 서로 다른 숫자 $${r}$개를 고르면 ${down ? "큰" : "작은"} 숫자부터 높은 자리에 놓는 한 가지로만 늘어놓을 수 있다. 거꾸로 조건에 맞는 수는 그 수에 쓰인 숫자의 묶음으로 정해지므로, 수의 개수는 숫자 $${r}$개를 고르는 경우의 수와 같다.`,
          down
            ? `$0$을 고르면 $0$은 가장 작으므로 일의 자리에 놓이고 맨 앞자리에는 오지 않는다. 따라서 $0$부터 $9$까지의 숫자 $10$개 가운데 어느 $${r}$개를 골라도 된다.`
            : `$0$을 고르면 $0$은 가장 작으므로 맨 앞자리에 놓여 $${r}$자리 자연수가 되지 않는다. 따라서 $1$부터 $9$까지의 숫자 $9$개 가운데에서 $${r}$개를 고른다.`,
          `구하는 개수는 $${cEq(D, r)}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              other,
              down
                ? `$0$은 쓸 수 없다고 보아 $1$부터 $9$까지에서 골라 $${cEq(9, r)}$로 구했다.`
                : `$0$도 고를 수 있다고 보아 $${cEq(10, r)}$으로 구했다.`,
            ],
            [
              down ? 11 - r : 10 - r,
              `높은 자리부터 숫자가 $1$씩 ${down ? "작아지는" : "커지는"} 수만 세어 $${down ? 11 - r : 10 - r}$로 구했다.`,
            ],
            [
              C(down ? 9 : 8, r - 1),
              down
                ? `일의 자리에는 $0$이 와야 한다고 보아 나머지 $${r - 1}$개를 $1$부터 $9$까지에서 골라 $${cWays(9, r - 1)}$로 구했다.`
                : `일의 자리에는 $9$가 와야 한다고 보아 나머지 $${r - 1}$개를 $1$부터 $8$까지에서 골라 $${cWays(8, r - 1)}$로 구했다.`,
            ],
            [
              P(D, r),
              `고른 숫자를 늘어놓는 차례까지 세어 $${pEq(D, r)}$로 구했다.`,
            ],
            [
              9 * P(9, r - 1),
              `자리의 크기 조건을 쓰지 않고 각 자리의 숫자가 서로 다른 $${r}$자리 자연수를 모두 세어 $${timesT([9, ...range(0, r - 2).map((i) => 9 - i)])}=${9 * P(9, r - 1)}$으로 구했다.`,
            ],
            [
              C(10, r) + C(9, r),
              `높은 자리의 숫자가 큰 수와 작은 수를 모두 세어 $${C(10, r)}+${C(9, r)}=${C(10, r) + C(9, r)}$로 구했다.`,
            ],
            [
              (9 * P(9, r - 1)) / fact(r),
              `각 자리의 숫자가 서로 다른 $${r}$자리 자연수 $${9 * P(9, r - 1)}$개에서 늘어놓는 차례를 지우려고 $${9 * P(9, r - 1)}\\div ${r}!=${(9 * P(9, r - 1)) / fact(r)}$로 구했다.`,
            ],
            [
              D * C(D - 1, r - 1),
              `맨 앞자리의 숫자를 먼저 $${D}$가지로 정하고 나머지 $${r - 1}$개를 남은 $${D - 1}$개에서 골라 $${D}\\times ${C(D - 1, r - 1)}=${D * C(D - 1, r - 1)}$로 구했다.`,
            ],
          ]),
          at,
          9 * 10 ** (r - 1),
        ),
      };
    },
    check([r], form) {
      fresh();
      const R = int(r);
      need(R >= 3 && R <= 9, "조건이 알맞지 않습니다.");
      const down = form === 0;
      // 맨 앞자리(0이 아닌 숫자)부터 한 자리씩, 바로 앞자리와의 크기 조건에 맞는 숫자만 이어 붙여 센다.
      const grow = (prev: number, left: number): number =>
        left === 0
          ? 1
          : range(0, 9)
              .filter((u) => (down ? prev > u : prev < u))
              .reduce((s, u) => s + grow(u, left - 1), 0);
      return res(range(1, 9).reduce((s, d) => s + grow(d, R - 1), 0));
    },
  }),
  spec({
    key: "twins-never-together",
    format: "객관식",
    difficulty: "심화중",
    title: "어느 쌍둥이도 함께 뽑히지 않도록 뽑기",
    ability: "reasoning",
    plan: "먼저 사람을 뽑을 쌍을 조합으로 고르고, 고른 쌍마다 두 사람 가운데 한 명을 정하는 경우를 곱한다.",
    why: "«쌍마다 한 명 이하»를 «쌍을 고르고 그 안에서 한 명»의 두 단계로 바꾸어야 한다.",
    concepts: [2, 1],
    pre: [PRODUCT_RULE, ROLES],
    prompt: `쌍둥이 $@$쌍 가운데에서 $@$명을 뽑을 때, 어느 쌍둥이도 함께 뽑히지 않는 경우의 수는?`,
    args: [
      [7, 3, 1],
      [4, 3, 2],
      [6, 3, 3],
      [7, 4, 4],
      [6, 4, 5],
    ] as [k: number, r: number, at: At][],
    make(k: number, r: number, at: At) {
      const pick = C(k, r);
      const v = pick * 2 ** r;
      const down = range(0, r - 1).map((i) => 2 * k - 2 * i);
      const raw = down.reduce((s, x) => s * x, 1);
      return {
        branch: r === 3 ? "세 명을 뽑음" : "네 명을 뽑음",
        slots: [k, r],
        answer: `$${v}$`,
        steps: [
          `어느 쌍둥이도 함께 뽑히지 않으려면 뽑힌 $${r}$명은 서로 다른 쌍에서 한 명씩 나와야 한다. 그러므로 먼저 사람을 뽑을 쌍 $${r}$개를 고르고, 고른 쌍마다 두 사람 가운데 한 명을 정한다.`,
          `쌍 $${k}$개 가운데에서 $${r}$개를 고르는 경우는 $${cEq(k, r)}$가지이다.`,
          `고른 쌍마다 두 사람 가운데 한 명을 정하는 경우는 $${timesT(Array(r).fill(2))}=${2 ** r}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${pick}\\times ${2 ** r}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              pick,
              `쌍을 고르기만 하고 쌍에서 누구를 뽑을지는 세지 않아 $${pick}$로 구했다.`,
            ],
            [
              pick * 2,
              `쌍에서 누구를 뽑을지를 한 번만 생각해 $${pick}\\times 2=${pick * 2}$로 구했다.`,
            ],
            [
              pick * 2 * r,
              `쌍마다 두 가지씩이므로 $2$를 $${r}$번 곱해야 할 것을 $2\\times ${r}$을 곱해 $${pick}\\times ${2 * r}=${pick * 2 * r}$로 구했다.`,
            ],
            [
              C(2 * k, r),
              `쌍둥이 조건을 쓰지 않고 $${2 * k}$명 가운데에서 $${r}$명을 뽑아 $${cEq(2 * k, r)}$로 구했다.`,
            ],
            ...(r >= 4
              ? [
                  [
                    C(2 * k, r) - k * C(2 * k - 2, r - 2),
                    `어느 한 쌍이 함께 뽑히는 경우를 쌍마다 $${C(2 * k - 2, r - 2)}$가지씩 $${k}\\times ${C(2 * k - 2, r - 2)}=${k * C(2 * k - 2, r - 2)}$가지로 보고 빼어 $${C(2 * k, r)}-${k * C(2 * k - 2, r - 2)}=${C(2 * k, r) - k * C(2 * k - 2, r - 2)}$로 구했다. 두 쌍이 함께 뽑히는 경우가 두 번 빠진다.`,
                  ] as const,
                ]
              : []),
            [
              raw,
              `첫째 사람부터 차례로 뽑으며 이미 뽑힌 사람의 쌍을 빼 나가 $${timesT(down)}=${raw}$로 구하고 뽑는 차례를 지우지 않았다.`,
            ],
            [
              P(k, r) * 2 ** r,
              `쌍을 고르는 차례까지 구별해 $${pT(k, r)}\\times ${2 ** r}=${P(k, r) * 2 ** r}$로 구했다.`,
            ],
            [
              C(2 * k, r) - k,
              `쌍둥이가 함께 뽑히는 경우를 쌍의 수만큼만 빼어 $${C(2 * k, r)}-${k}=${C(2 * k, r) - k}$로 구했다.`,
            ],
            [
              2 * k * C(2 * k - 2, r - 1),
              `한 명을 먼저 뽑고 그 쌍둥이를 뺀 $${2 * k - 2}$명 가운데에서 나머지 $${r - 1}$명을 뽑아 $${2 * k}\\times ${C(2 * k - 2, r - 1)}=${2 * k * C(2 * k - 2, r - 1)}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([k, r]) {
      fresh();
      const [K, R] = [int(k), int(r)];
      need(R >= 3 && R <= K && K <= 7, "조건이 알맞지 않습니다.");
      // 사람 2i와 2i+1이 쌍둥이이다.
      return res(
        count(
          picks(range(0, 2 * K - 1), R),
          (t) => new Set(t.map((x) => Math.floor(x / 2))).size === R,
        ),
        [picks(range(1, K), R).length],
      );
    },
  }),
  spec({
    key: "points-with-one-collinear-row",
    format: "단답형",
    difficulty: "심화중",
    title: "한 직선 위에 여러 점이 있을 때 직선이나 삼각형의 개수",
    ability: "reasoning",
    plan: "두 점이나 세 점을 고르는 조합의 수에서, 직선 l 위의 점만으로 고른 것을 따로 처리한다.",
    why: "한 직선 위의 점끼리 고른 것이 같은 직선이 되거나 삼각형이 되지 않는다는 것을 판단해 빼고 더해야 한다.",
    concepts: [5, 2],
    pre: [COLLINEAR, SUM_RULE],
    prompt: [
      `평면 위에 서로 다른 점 $@$개가 있고, 이 가운데 $@$개는 직선 $l$ 위에 있다. 이 점들 가운데 세 점 이상을 지나는 직선은 $l$뿐일 때, 이 점들 가운데 두 점을 지나는 서로 다른 직선의 개수를 구하시오.`,
      `평면 위에 서로 다른 점 $@$개가 있고, 이 가운데 $@$개는 직선 $l$ 위에 있다. 이 점들 가운데 세 점 이상을 지나는 직선은 $l$뿐일 때, 이 점들 가운데 세 점을 꼭짓점으로 하는 삼각형 가운데 직선 $l$ 위에 있는 꼭짓점이 하나 이상인 것의 개수를 구하시오.`,
    ],
    args: [
      [false, 10, 4],
      [false, 9, 5],
      [false, 12, 4],
      [true, 8, 4],
      [true, 11, 3],
    ] as [tri: boolean, n: number, k: number][],
    make(tri: boolean, n: number, k: number) {
      const u = n - k;
      const one = k * C(u, 2);
      const two = C(k, 2) * u;
      const v = tri ? one + two : C(n, 2) - C(k, 2) + 1;
      return {
        form: tri ? 1 : 0,
        branch: tri ? "삼각형" : "직선",
        slots: [n, k],
        answer: `$${v}$`,
        steps: tri
          ? [
              `세 점이 한 직선 위에 있지 않으면 삼각형이 하나 정해진다. 세 점 이상을 지나는 직선은 $l$뿐이므로, 삼각형이 되지 않는 세 점은 $l$ 위의 점만으로 고른 세 점뿐이다.`,
              `그러므로 $l$ 위에 있는 꼭짓점의 개수로 나누면 $1$개인 경우와 $2$개인 경우가 있다. $3$개이면 세 점이 $l$ 위에 있어 삼각형이 되지 않는다. $l$ 위의 꼭짓점의 개수가 다르면 다른 삼각형이므로 두 경우는 겹치지 않는다.`,
              `$l$ 위의 꼭짓점이 $1$개이면 $l$ 위의 점 하나와 $l$ 밖의 점 $${u}$개 가운데 두 개를 골라 $${k}\\times ${cT(u, 2)}=${k}\\times ${C(u, 2)}=${one}$개이고, $2$개이면 $l$ 위의 점 두 개와 $l$ 밖의 점 하나를 골라 $${cT(k, 2)}\\times ${u}=${C(k, 2)}\\times ${u}=${two}$개이다. 어느 경우에도 세 점은 한 직선 위에 있지 않으므로 모두 삼각형이 된다.`,
              `따라서 합의 법칙에 의하여 구하는 개수는 $${one}+${two}=${v}$이다.`,
            ]
          : [
              `서로 다른 두 점은 직선 하나를 정한다. $${n}$개의 점 가운데 두 점을 고르는 경우는 $${cEq(n, 2)}$가지이다.`,
              `$l$ 위의 $${k}$개의 점 가운데에서 고른 두 점 $${cEq(k, 2)}$가지는 모두 같은 직선 $l$을 정하므로, 이것을 빼고 직선 $l$ 하나를 더한다.`,
              `그 밖의 두 점이 정하는 직선은 세 점 이상을 지나지 않으므로 고른 두 점이 다르면 직선도 다르다.`,
              `따라서 직선의 개수는 $${C(n, 2)}-${C(k, 2)}+1=${v}$이다.`,
            ],
      };
    },
    check([n, k], form) {
      fresh();
      const [N, K] = [int(n), int(k)];
      need(K >= 3 && K < N && N <= 12, "조건이 알맞지 않습니다.");
      // 점 1부터 K까지가 l 위의 점이다. 세 점 이상을 지나는 직선은 l뿐이다.
      const onL = (x: number) => x <= K;
      if (form === 1)
        return res(
          count(picks(range(1, N), 3), (t) => !t.every(onL) && t.some(onL)),
          [count(picks(range(1, N), 3), (t) => t.filter(onL).length === 1)],
        );
      const kinds = new Set(
        picks(range(1, N), 2).map(([x, y]) =>
          onL(x) && onL(y) ? "l" : `${x}-${y}`,
        ),
      );
      return res(kinds.size, [picks(range(1, N), 2).length]);
    },
  }),
  spec({
    key: "two-classes-at-least-t",
    format: "단답형",
    difficulty: "심화중",
    title: "두 반에서 각각 정해진 인원 이상 뽑기",
    ability: "reasoning",
    plan: "뽑히는 오전반 학생의 수로 경우를 나누되, 두 반 모두 정해진 인원 이상이고 반마다 있는 학생 수를 넘지 않는 경우만 남겨 조합의 수를 곱하고 더한다.",
    why: "조건이 두 반에 모두 걸려 있어 경우의 범위를 위아래로 잘라야 하고, 학생이 모자라 생기지 않는 경우도 가려야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `오전반 학생 $@$명과 오후반 학생 $@$명 가운데에서 $@$명을 뽑을 때, 오전반 학생과 오후반 학생이 각각 $@$명 이상 뽑히는 경우의 수를 구하시오.`,
    args: [
      [5, 4, 5, 2],
      [6, 5, 6, 2],
      [6, 4, 5, 2],
      [7, 5, 6, 2],
      [6, 3, 6, 2],
    ] as [a: number, b: number, r: number, t: number][],
    make(a: number, b: number, r: number, t: number) {
      const lo = Math.max(t, r - b);
      const hi = Math.min(a, r - t);
      need(lo <= hi, "경우가 없습니다.");
      const cases = range(lo, hi);
      const parts = cases.map((i) => C(a, i) * C(b, r - i));
      const v = parts.reduce((s, x) => s + x, 0);
      const cut = r - t > b;
      return {
        branch: cut
          ? "오후반 학생 수가 경우를 줄임"
          : "인원 조건만으로 경우가 정해짐",
        slots: [a, b, r, t],
        answer: `$${v}$`,
        steps: [
          `뽑히는 오전반 학생의 수로 경우를 나눈다. 오전반 학생이 $i$명이면 오후반 학생은 $${r}-i$명이고, 오전반 학생의 수가 다르면 다른 뽑기이므로 경우들은 겹치지 않는다.`,
          `두 반이 각각 $${t}$명 이상이려면 $i\\geq ${t}$이고 $${r}-i\\geq ${t}$이어야 한다.${cut ? ` 또 오후반 학생은 $${b}$명뿐이므로 $${r}-i\\leq ${b}$, 곧 $i\\geq ${r - b}$이어야 한다.` : ""} 따라서 $i$는 ${cases.map((i) => `$${i}$`).join(", ")}이다.`,
          `${cases
            .map((i) =>
              r - i === b
                ? `오전반 $${i}$명을 뽑고 오후반 $${b}$명을 모두 뽑는 경우는 $${cWays(a, i)}$가지`
                : i === a
                  ? `오전반 $${a}$명을 모두 뽑고 오후반 $${r - i}$명을 뽑는 경우는 $${cWays(b, r - i)}$가지`
                  : `오전반 $${i}$명과 오후반 $${r - i}$명을 뽑는 경우는 $${cT(a, i)}\\times ${cT(b, r - i)}=${C(a, i)}\\times ${C(b, r - i)}=${C(a, i) * C(b, r - i)}$가지`,
            )
            .join(", ")}이다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([a, b, r, t]) {
      fresh();
      const [A, B, R, T] = [a, b, r, t].map(int);
      need(T >= 1 && 2 * T <= R && A + B <= 12, "조건이 알맞지 않습니다.");
      return res(
        count(picks(crowd(A, B), R), (x) => ones(x) >= T && R - ones(x) >= T),
      );
    },
  }),
  spec({
    key: "triangles-sharing-no-side",
    format: "서술형",
    difficulty: "심화중",
    title: "정다각형과 변을 공유하지 않는 삼각형",
    ability: "problem_solving",
    plan: "전체 삼각형을 정다각형과 공유하는 변의 개수로 나누어, 한 변을 공유하는 것과 두 변을 공유하는 것을 세어 전체에서 뺀다.",
    why: "공유하는 변의 개수로 빠짐없이 나누고, 한 변만 공유하는 삼각형의 셋째 꼭짓점이 될 수 없는 점을 가려야 한다.",
    concepts: [5, 2],
    pre: [DIAGONAL, SUM_RULE],
    prompt: `정$@$각형의 세 꼭짓점을 꼭짓점으로 하는 삼각형 가운데, 이 정다각형과 변을 하나도 공유하지 않는 삼각형의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [[8], [9], [10], [12], [13]] as [n: number][],
    make(n: number) {
      const all = C(n, 3);
      const one = n * (n - 4);
      const v = all - one - n;
      const per = C(n - 3, 2) - (n - 4);
      need(v !== one && v !== all - one, "정답이 중간값과 같습니다.");
      return {
        branch: n % 2 ? "꼭짓점이 홀수 개" : "꼭짓점이 짝수 개",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `세 꼭짓점을 고르면 삼각형이 하나 정해지므로 삼각형은 모두 $${cEq(n, 3)}$개이다. 이 삼각형들을 정$${n}$각형과 공유하는 변의 개수로 나눈다. 꼭짓점이 셋보다 많으므로 세 변을 모두 공유하는 삼각형은 없어서 공유하는 변은 $0$개, $1$개, $2$개 가운데 하나이고, 공유하는 변의 개수가 다르면 다른 삼각형이므로 겹치지 않는다.`,
          row(
            `변 하나만 공유하는 삼각형은 그 변을 고르는 $${n}$가지마다 셋째 꼭짓점을 그 변의 두 끝점과 이웃하지 않는 꼭짓점 $${n - 4}$개 가운데에서 고르므로 $${n}\\times ${n - 4}=${one}$개이다.`,
            `공유하는 변으로 나누었으나 셋째 꼭짓점으로 고를 수 없는 꼭짓점을 잘못 셌다.`,
            startOf(
              `이웃하지 않는 세 꼭짓점을 바로 세는 방법이면, 한 꼭짓점을 정할 때 나머지 두 꼭짓점은 그 꼭짓점과 이웃하지 않는 $${n - 3}$개 가운데 서로 이웃하지 않는 두 개이므로 $${cT(n - 3, 2)}-${n - 4}=${C(n - 3, 2)}-${n - 4}=${per}$가지이다. 변과 나머지 꼭짓점을 고르는 방법이면, 변 $${n}$개마다 셋째 꼭짓점을 변의 두 끝점을 뺀 $${n - 2}$개 가운데에서 골라 $${n}\\times ${n - 2}=${n * (n - 2)}$가지이고, 두 변을 공유하는 삼각형은 두 변에서 한 번씩 두 번 세어진다.`,
              per,
            ),
            [
              `변의 두 끝점을 뺀 꼭짓점을 모두 셋째 꼭짓점으로 보고, 두 번 세어진 것을 고치지 않고 $${n}\\times ${n - 2}=${n * (n - 2)}$개를 변을 공유하는 삼각형의 개수로 셌다.`,
              n * (n - 2),
            ],
            one,
          ),
          row(
            `두 변을 공유하는 삼각형은 이웃한 세 꼭짓점으로 이루어지므로 가운데 꼭짓점을 고르는 $${n}$개이다. 따라서 변을 공유하지 않는 삼각형은 $${all}-${one}-${n}=${v}$개이다.`,
            `한 변을 공유하는 것은 바르게 셌으나 두 변을 공유하는 것을 잘못 세었거나 빼지 않았다.`,
            [
              `앞에서 센 $${per}$가지를 꼭짓점 $${n}$개에 대해 모두 세면 한 삼각형이 세 꼭짓점에서 한 번씩 세 번 세어지므로 $${n}\\times ${per}\\div 3=${v}$이다. 변과 나머지 꼭짓점을 고른 방법이면, 두 번 세어진 $${n}$개를 한 번 빼어 변을 공유하는 삼각형은 $${n * (n - 2)}-${n}=${n * (n - 3)}$개이므로 $${all}-${n * (n - 3)}=${v}$이다.`,
              v,
            ],
            [
              `두 변을 공유하는 삼각형을 빼지 않아 $${all}-${one}=${all - one}$으로 구했다.`,
              all - one,
            ],
            v,
          ),
          `공유하는 변이 $1$개인 것과 $2$개인 것을 모두 뺐으므로 남은 것은 변을 하나도 공유하지 않는 삼각형뿐이다.`,
          `따라서 구하는 삼각형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([n]) {
      fresh();
      const N = int(n);
      need(N >= 6 && N <= 13, "조건이 알맞지 않습니다.");
      const next = (x: number, y: number) =>
        (y - x + N) % N === 1 || (x - y + N) % N === 1;
      const sides = (t: number[]) =>
        [
          [t[0], t[1]],
          [t[1], t[2]],
          [t[0], t[2]],
        ].filter(([x, y]) => next(x, y)).length;
      const all = picks(range(0, N - 1), 3);
      const v = count(all, (t) => sides(t) === 0);
      return res(v, [count(all, (t) => sides(t) === 1)], [v]);
    },
  }),
  spec({
    key: "rectangles-not-squares-in-grid",
    format: "서술형",
    difficulty: "심화중",
    title: "모눈 도형에서 정사각형이 아닌 직사각형",
    ability: "problem_solving",
    plan: "직사각형은 세로선 두 개와 가로선 두 개로 정해지므로 조합의 수를 곱해 모두 세고, 정사각형은 한 변의 칸 수로 나누어 세어 뺀다.",
    why: "직사각형을 선의 고르기로 바꾸고, 정사각형을 크기별로 빠짐없이 세어 빼야 한다.",
    concepts: [5, 1],
    pre: [PRODUCT_RULE, SUM_RULE],
    figure: { both: "가로와 세로의 칸 수" },
    prompt: `그림과 같이 크기가 같은 정사각형을 가로로 $@$개, 세로로 $@$개씩 이어 붙인 모양의 도형이 있다. 이 도형의 선분으로 만들어지는 직사각형 가운데 정사각형이 아닌 것의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [6, 4],
      [4, 2],
      [4, 3],
      [5, 3],
      [5, 2],
    ] as [w: number, h: number][],
    make(w: number, h: number) {
      const R = C(w + 1, 2) * C(h + 1, 2);
      const sq = range(1, Math.min(w, h)).map((s) => (w - s + 1) * (h - s + 1));
      const S = sq.reduce((s, x) => s + x, 0);
      const v = R - S;
      // 가로 칸 수별로 정사각형이 아닌 직사각형
      const byWidth = range(1, w).map(
        (i) => (w - i + 1) * (C(h + 1, 2) - (i <= h ? h - i + 1 : 0)),
      );
      const allByWidth = range(1, w).map((i) => (w - i + 1) * C(h + 1, 2));
      return {
        branch: h === 2 ? "세로가 두 칸" : "세로가 세 칸 이상",
        slots: [w, h],
        answer: `$${v}$`,
        steps: [
          `도형의 세로선은 $${w + 1}$개, 가로선은 $${h + 1}$개이다. 세로선 두 개와 가로선 두 개를 고르면 그 네 선으로 둘러싸인 직사각형이 하나 정해지고, 거꾸로 직사각형 하나는 네 변이 놓인 선으로 정해진다.`,
          row(
            `세로선 $${w + 1}$개 가운데 두 개, 가로선 $${h + 1}$개 가운데 두 개를 고르면 직사각형은 $${cT(w + 1, 2)}\\times ${cT(h + 1, 2)}=${C(w + 1, 2)}\\times ${C(h + 1, 2)}=${R}$개이다.`,
            `선을 두 개씩 고른다는 것은 썼으나 선의 개수나 조합의 수를 잘못 셌다.`,
            startOf(
              `가로 칸 수로 나누어 세는 방법이면, 가로가 $i$칸인 직사각형은 가로로 놓는 자리 $${w}-i+1$가지와 세로 방향의 변을 고르는 $${C(h + 1, 2)}$가지를 곱해, 가로가 $1$칸부터 $${w}$칸까지인 것이 차례로 ${allByWidth.map((x) => `$${x}$개`).join(", ")}이다.`,
              allByWidth.join(", "),
            ),
            [
              `방향을 가리지 않고 선 $${w + h + 2}$개 가운데 네 개를 골라 $${cT(w + h + 2, 4)}=${C(w + h + 2, 4)}$개로 셌다.`,
              C(w + h + 2, 4),
            ],
            R,
          ),
          row(
            `정사각형은 한 변의 칸 수로 나누어 놓는 자리를 세면 ${sq.map((x, i) => `$${i + 1}$칸인 것이 $${w - i}\\times ${h - i}=${x}$개`).join(", ")}이므로 $${sumT(sq)}$개이다. 따라서 정사각형이 아닌 직사각형은 $${R}-${S}=${v}$개이다.`,
            `정사각형을 빼야 한다는 것은 썼으나 정사각형의 개수를 잘못 셌다.`,
            [
              `가로 칸 수마다 세로도 같은 칸 수인 정사각형을 빼면 가로가 $1$칸부터 $${w}$칸까지인 것이 차례로 ${byWidth.map((x) => `$${x}$개`).join(", ")}이므로 $${sumT(byWidth)}$이다.`,
              v,
            ],
            [
              `한 칸짜리 정사각형만 빼어 $${R}-${w * h}=${R - w * h}$로 구했다.`,
              R - w * h,
            ],
            v,
          ),
          `크기가 다른 정사각형은 서로 다르므로 크기별로 센 것을 더하면 정사각형이 빠짐없이 한 번씩 세어진다.`,
          `따라서 구하는 개수는 $${v}$이다.`,
        ],
        figure: gridFigure(w, h, [], []),
      };
    },
    check([w, h], _form, _choices, _graph, figure) {
      fresh();
      const [W, H] = [int(w), int(h)];
      need(W >= 2 && H >= 2 && W <= 6 && H <= 6, "조건이 알맞지 않습니다.");
      const streets = readStreets(figure);
      // 그림의 선분이 가로 W칸, 세로 H칸의 모눈을 빠짐없이, 그 밖으로 나가지 않게 덮는지 본다.
      const key = (x: number, y: number, u: number, v: number) =>
        `${x},${y}|${u},${v}`;
      let unit = 0;
      for (let y = 0; y <= H; y++)
        for (let x = 0; x <= W; x++) {
          if (x < W) {
            need(
              streets.steps.has(key(x, y, x + 1, y)),
              "그림이 모눈이 아닙니다.",
            );
            unit++;
          }
          if (y < H) {
            need(
              streets.steps.has(key(x, y, x, y + 1)),
              "그림이 모눈이 아닙니다.",
            );
            unit++;
          }
        }
      need(streets.steps.size === unit, "그림이 모눈이 아닙니다.");
      // 네 변이 모두 그려진 직사각형을 늘어놓아 센다.
      let all = 0;
      let notSquare = 0;
      for (const [x1, x2] of picks(range(0, W), 2))
        for (const [y1, y2] of picks(range(0, H), 2)) {
          const edges = [
            ...range(x1, x2 - 1).flatMap((x) => [
              key(x, y1, x + 1, y1),
              key(x, y2, x + 1, y2),
            ]),
            ...range(y1, y2 - 1).flatMap((y) => [
              key(x1, y, x1, y + 1),
              key(x2, y, x2, y + 1),
            ]),
          ];
          if (!edges.every((e) => streets.steps.has(e))) continue;
          all++;
          if (x2 - x1 !== y2 - y1) notSquare++;
        }
      return {
        answer: notSquare,
        facts: [[all], [notSquare]],
        drawn: streets.drawn,
      };
    },
  }),
];
