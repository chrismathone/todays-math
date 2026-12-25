/**
 * HC10303 조합 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 30유형과 풀이의 첫 판단이 다른 구조만 둔다. 유형마다 다섯 문항이고 조건은 `more`로 고른다.
 * 저작은 `counting/kit.ts`의 도구로 답 · 오답 · 채점 줄의 값을 실제로 계산하고, 검산은 `counting/check.ts`로
 * 발문의 수만 읽어 경우를 늘어놓아 센다(공식을 쓰지 않는다).
 *
 * 쓰지 않는 것: 조를 나누는 것(HC10304), 중복조합 · 같은 것이 있는 순열 · 이항정리 · 확률, 바둑판 길을 조합으로
 * 세는 것, 수학1의 수열(«등차수열» 대신 «한 수가 나머지 두 수의 평균»으로 쓴다). 사람은 A, B, D로 부르고 C는 조합의
 * 기호와 헷갈려 쓰지 않는다(공개한 판과 같게).
 */
import { res } from "../check";
import { seat } from "../more";
import { more, spec, type HighSpec, type Wrong } from "../spec";
import { count, fresh, int, need, picks, range } from "./counting/check";
import {
  C,
  P,
  cEq,
  cT,
  fact,
  pT,
  placed,
  row,
  startOf,
  sumT,
  type At,
} from "./counting/kit";
import {
  COLLINEAR,
  DIAGONAL,
  INSCRIBED,
  MULTIPLE,
  PART_LINE,
  PERMUTATION,
  PRODUCT_RULE,
  QUAD_FACTOR,
  ROLES,
  SUM_RULE,
  FACTORIAL,
} from "./counting/names";
import { grid, span, spread } from "./grid";

/** 조합의 수의 열쇠: n개에서 r개와 n-r개를 고르는 것은 같은 수 */
const cKey = (n: number, r: number) => `C${n},${Math.min(r, n - r)}`;
/** 하나를 고를 때는 그 수만, 아무것도 고르지 않을 때는 1 */
const cW = (n: number, r: number) => (r === 1 ? `${n}` : cEq(n, r));
/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다(`x303.ts`와 같음). */
const withAt = <T extends readonly unknown[]>(
  list: readonly T[],
  salt: string,
) =>
  spread(list, salt).flatMap((args) => {
    const s = seat(args);
    return [0, 1, 2, 3, 4].map(
      (i) => [...args, ((s + i) % 5) + 1] as [...T, number],
    );
  });
/** 잘못된 풀이의 값이 정답과 같으면 그 조건을 쓰지 않는다(특정한 수에서 «오류»가 맞는 계산이 되는 것). */
const strict = (v: number, slips: readonly (readonly [number, string])[]) =>
  slips.filter(([x]) => x !== v);
/** 채점 줄의 흔한 오류의 값이 정답이나 맞는 풀이의 중간값과 같으면 쓰지 않는다. */
const apart = (facts: readonly number[], errors: readonly number[]) => {
  for (const e of errors)
    need(
      !facts.includes(e),
      `흔한 오류의 값 ${e}가 맞는 풀이의 값과 같습니다.`,
    );
};
const people = (n: number) => range(1, n);
const crowd = (a: number, b: number) => [
  ...range(1, a).map((i) => `a${i}`),
  ...range(1, b).map((i) => `b${i}`),
];
const girls = (xs: readonly string[]) => xs.filter((s) => s[0] === "b").length;
/** 고를 수 있는 선이나 열의 범위: `$0$번부터 $2$번까지 $3$가지`, 하나뿐이면 `$0$번 한 가지` */
const run = (a: number, b: number, unit: string) =>
  a === b
    ? `$${a}$${unit} 한 가지`
    : `$${a}$${unit}부터 $${b}$${unit}까지 $${b - a + 1}$가지`;
/** 세 점이 한 직선 위에 있는지 */
const straight = (
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
) =>
  Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) <
  1e-9;

export const x303Extra: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "committee-then-leaders",
    format: "객관식",
    difficulty: "기본",
    title: "위원을 뽑은 뒤 위원 가운데에서 대표 뽑기",
    ability: "understanding",
    plan: "위원을 뽑는 경우와 뽑힌 위원 가운데에서 대표를 뽑는 경우를 각각 조합의 수로 구하고 곱의 법칙으로 곱한다.",
    why: "대표의 후보는 전체 학생이 아니라 먼저 뽑힌 위원이라는 것을 가려 두 단계를 곱하면 된다.",
    concepts: [1],
    pre: [PRODUCT_RULE, ROLES],
    prompt: `학생 $@$명 가운데에서 위원 $@$명을 뽑고, 뽑힌 위원 가운데에서 대표 $@$명을 뽑는 경우의 수는?`,
    args: [],
    more: more<[number, number, number, At]>({
      domain: "학생 6~10명, 위원 3~5명, 대표 1~2명",
      when: "대표가 위원보다 적고, 대표를 먼저 뽑은 뒤 남은 학생에서 위원을 또 뽑는 오답이 성립한다(n-k ≥ r).",
      branch: "대표 한 명 / 두 명",
      load: "학생 10명 이하",
      each: () =>
        withAt(
          grid(span(6, 10), span(3, 5), [1, 2]).filter(
            ([n, r, k]) => k < r && n - k >= r && r < n - 1,
          ),
          "committee-then-leaders",
        ) as [number, number, number, At][],
      twin: (n, r, k) => `${cKey(n, r)},${cKey(r, k)}`,
      same: (n, r, k) => [`lead:${cKey(n, r)},${cKey(r, k)}`],
      count: 4,
    }),
    make(n: number, r: number, k: number, at: At) {
      const x = C(n, r);
      const y = C(r, k);
      const v = x * y;
      const slips: [number, string][] = [
        [
          x * C(n, k),
          `대표를 뽑힌 위원 가운데가 아니라 학생 $${n}$명 가운데에서 뽑아 $${x}\\times ${C(n, k)}=${x * C(n, k)}$로 구했다.`,
        ],
        [
          x + y,
          `곱의 법칙 대신 합의 법칙을 써서 $${x}+${y}=${x + y}$로 구했다.`,
        ],
        [x, `대표를 뽑는 경우를 곱하지 않아 $${x}$로 구했다.`],
        [
          C(n, k) * C(n - k, r),
          `대표 $${k}$명을 먼저 뽑은 뒤 남은 $${n - k}$명 가운데에서 위원 $${r}$명을 또 뽑아 $${C(n, k)}\\times ${C(n - k, r)}=${C(n, k) * C(n - k, r)}$로 구했다. 이렇게 하면 대표가 위원에 들지 않는다.`,
        ],
        ...(k >= 2
          ? ([
              [
                x * P(r, k),
                `대표를 뽑는 차례까지 구별해 $${x}\\times ${pT(r, k)}=${x}\\times ${P(r, k)}=${x * P(r, k)}$로 구했다.`,
              ],
            ] as [number, string][])
          : []),
        [
          P(n, r),
          `위원을 뽑는 차례까지 구별하고 대표는 따로 뽑지 않아 $${pT(n, r)}=${P(n, r)}$로 구했다.`,
        ],
      ];
      return {
        branch: k === 1 ? "대표 한 명" : "대표 두 명",
        slots: [n, r, k],
        answer: `$${v}$`,
        steps: [
          `${k === 1 ? "위원끼리는 맡는 자리가 같으므로" : "위원끼리는 맡는 자리가 같고 대표끼리도 그러하므로"} 뽑는 차례를 생각하지 않는 조합으로 센다. 대표의 후보는 전체 학생이 아니라 먼저 뽑힌 위원 $${r}$명이다.`,
          `학생 $${n}$명 가운데에서 위원 $${r}$명을 뽑는 경우는 $${cEq(n, r)}$가지이고, 뽑힌 위원 $${r}$명 가운데에서 대표 $${k}$명을 뽑는 경우는 $${cW(r, k)}$가지이다.`,
          `두 일은 함께 일어나므로 곱의 법칙에 의하여 구하는 경우의 수는 $${x}\\times ${y}=${v}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([n, r, k]) {
      fresh();
      const [N, R, K] = [n, r, k].map(int);
      need(K < R && R < N && N <= 10, "조건이 알맞지 않습니다.");
      let v = 0;
      const boards = picks(people(N), R);
      for (const g of boards) v += picks(g, K).length;
      return res(v, [boards.length]);
    },
  }),
  spec({
    key: "league-two-divisions",
    format: "객관식",
    difficulty: "기본",
    title: "두 리그의 리그전과 상위 팀끼리의 리그전에서 치르는 경기 수",
    ability: "understanding",
    plan: "리그전의 경기 하나는 두 팀의 조합 하나이므로 리그마다 두 팀을 고르는 조합의 수를 구하고, 다시 모인 팀끼리의 경기도 같은 방법으로 세어 모두 더한다.",
    why: "경기 하나를 맞붙는 두 팀의 조합으로 보고, 단계가 나뉘어 차례로 치르므로 경기 수를 더한다는 것을 가리면 된다.",
    concepts: [1],
    pre: [SUM_RULE, ROLES],
    prompt: `A리그에 $@$개 팀, B리그에 $@$개 팀이 있다. 리그마다 같은 리그의 모든 팀이 서로 한 번씩 경기를 한 뒤, 두 리그에서 상위 $@$개 팀씩 다시 모여 서로 한 번씩 경기를 한다. 치르는 경기는 모두 몇 경기인가?`,
    args: [],
    more: more<[number, number, number, At]>({
      domain: "A리그 4~9팀, B리그 4~9팀, 다시 모이는 팀 리그마다 2~3팀",
      when: "다시 모이는 팀이 리그의 팀보다 적다. 두 리그의 팀 수가 다르다(같으면 리그의 이름만 바꾼 짝이 나온다).",
      branch: "상위 두 팀씩 / 세 팀씩",
      load: "리그마다 9팀 이하",
      each: () =>
        withAt(
          grid(span(4, 9), span(4, 9), [2, 3]).filter(
            ([a, b, k]) => a < b && k < a,
          ),
          "league-two-divisions",
        ) as [number, number, number, At][],
      twin: (a, b, k) => `${[a, b].sort().join(",")},${k}`,
      same: (a, b, k) => [`league:${[a, b].sort().join(",")},${k}`],
      count: 4,
    }),
    make(a: number, b: number, k: number, at: At) {
      const [x, y, z] = [C(a, 2), C(b, 2), C(2 * k, 2)];
      const v = x + y + z;
      const slips: [number, string][] = [
        [
          x + y,
          `다시 모인 팀끼리의 경기를 빠뜨려 $${x}+${y}=${x + y}$로 구했다.`,
        ],
        [
          P(a, 2) + P(b, 2) + P(2 * k, 2),
          `두 팀이 맞붙는 경기를 팀의 차례까지 구별해 $${pT(a, 2)}+${pT(b, 2)}+${pT(2 * k, 2)}=${P(a, 2) + P(b, 2) + P(2 * k, 2)}$로 구했다.`,
        ],
        [
          C(a + b, 2) + z,
          `처음부터 두 리그의 팀이 모두 서로 경기를 한다고 보아 $${cT(a + b, 2)}+${cT(2 * k, 2)}=${C(a + b, 2)}+${z}=${C(a + b, 2) + z}$로 구했다.`,
        ],
        [
          x + y + C(k, 2),
          `다시 모인 팀을 $${2 * k}$개가 아니라 $${k}$개로 보아 $${x}+${y}+${C(k, 2)}=${x + y + C(k, 2)}$로 구했다.`,
        ],
        [
          x + y + k * k,
          `다시 모인 팀 가운데 같은 리그였던 팀끼리는 다시 경기하지 않는다고 보아 $${x}+${y}+${k}\\times ${k}=${x + y + k * k}$로 구했다.`,
        ],
        [
          x * y + z,
          `두 리그의 경기 수를 곱하여 $${x}\\times ${y}+${z}=${x * y + z}$로 구했다.`,
        ],
      ];
      return {
        branch: k === 2 ? "상위 두 팀씩" : "상위 세 팀씩",
        slots: [a, b, k],
        answer: `$${v}$`,
        steps: [
          `서로 한 번씩 경기를 하는 리그전에서 경기 하나는 맞붙는 두 팀으로 정해지고 두 팀의 차례와는 상관이 없으므로, 경기의 수는 두 팀을 고르는 조합의 수이다.`,
          `A리그의 경기는 $${cEq(a, 2)}$경기, B리그의 경기는 $${cEq(b, 2)}$경기이다.`,
          `다시 모인 팀은 $${k}\\times 2=${2 * k}$개이므로 이 팀들의 경기는 $${cEq(2 * k, 2)}$경기이다.`,
          `세 리그전의 경기는 따로 치르므로 합의 법칙에 의하여 모두 $${x}+${y}+${z}=${v}$경기이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([a, b, k]) {
      fresh();
      const [A, B, K] = [a, b, k].map(int);
      need(K < A && K < B && A <= 9 && B <= 9, "조건이 알맞지 않습니다.");
      const games = picks(range(1, A), 2).length + picks(range(1, B), 2).length;
      const final = picks(range(1, 2 * K), 2).length;
      return res(games + final, [final]);
    },
  }),
  spec({
    key: "segments-then-triangles",
    format: "단답형",
    difficulty: "기본",
    title: "선분의 개수로 점의 개수를 구한 뒤 삼각형의 개수 세기",
    ability: "calculation",
    plan: "두 점을 이은 선분의 개수가 두 점의 조합의 수임을 써서 점의 개수를 구하고, 세 점의 조합의 수로 삼각형의 개수를 구한다.",
    why: "조합의 수로 세운 방정식에서 점의 개수를 구한 뒤 같은 점으로 다른 조합의 수를 계산하는 두 걸음이다.",
    concepts: [5, 1],
    pre: [QUAD_FACTOR, PART_LINE],
    prompt: `평면 위에 서로 다른 점이 여러 개 있고, 이 가운데 어느 세 점도 한 직선 위에 있지 않다. 두 점을 이은 선분이 모두 $@$개일 때, 이 점들 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수를 구하시오.`,
    args: [],
    more: more<[number]>({
      domain: "점 6~14개(선분의 개수로 준다)",
      when: "선분의 개수와 삼각형의 개수가 다르다(점이 5개이면 둘 다 10이다).",
      branch: "점이 홀수 개 / 짝수 개",
      load: "점 14개 이하",
      each: () =>
        spread(
          span(6, 14).map((n) => [n] as [number]),
          "segments-then-triangles",
        ),
      twin: (n) => `${n}`,
      same: (n) => [`seg3:${n}`],
      count: 4,
    }),
    make(n: number) {
      const s = C(n, 2);
      const v = C(n, 3);
      return {
        branch: n % 2 ? "점이 홀수 개" : "점이 짝수 개",
        slots: [s],
        answer: `$${v}$`,
        steps: [
          `점의 개수를 $n$이라 하면, 선분은 양 끝점 두 개를 고르면 하나 정해지고 고르는 차례와는 상관이 없으므로 선분의 개수는 ${"$"}{}_{n}\\mathrm{C}_{2}=\\dfrac{n(n-1)}{2}${"$"}이다.`,
          `$\\dfrac{n(n-1)}{2}=${s}$에서 $n(n-1)=${2 * s}$, $n^{2}-n-${2 * s}=0$, $(n-${n})(n+${n - 1})=0$이고 $n$은 자연수이므로 $n=${n}$이다.`,
          `어느 세 점도 한 직선 위에 있지 않으므로 세 점을 고르면 삼각형이 하나 정해진다. 따라서 삼각형의 개수는 $${cEq(n, 3)}$이다.`,
        ],
      };
    },
    check([s]) {
      fresh();
      const S = int(s);
      const ok = range(3, 20).filter((m) => picks(range(1, m), 2).length === S);
      need(ok.length === 1, "점의 개수가 하나로 정해지지 않습니다.");
      return res(picks(range(1, ok[0]), 3).length, [ok[0]]);
    },
  }),
  spec({
    key: "quadrilaterals-on-parallel-lines",
    format: "서술형",
    difficulty: "기본",
    title: "평행한 두 직선 위의 점으로 만드는 사각형",
    ability: "understanding",
    plan: "한 직선 위의 세 점이 꼭짓점이면 사각형이 되지 않으므로 두 직선에서 두 점씩 골라야 함을 밝히고, 두 조합의 수를 곱한다.",
    why: "네 점이 사각형이 되는 고르기를 «직선마다 두 점»으로 줄이는 판단 하나와 곱의 법칙이다.",
    concepts: [5, 1],
    pre: [PRODUCT_RULE, COLLINEAR],
    prompt: `서로 평행한 두 직선 $l$, $m$이 있다. 직선 $l$ 위에 서로 다른 점 $@$개, 직선 $m$ 위에 서로 다른 점 $@$개가 있을 때, 이 점들 가운데 네 점을 꼭짓점으로 하는 사각형의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "두 직선 위의 점 3~8개씩(합 12 이하)",
      when: "두 직선 위의 점의 수가 다르다(같으면 두 직선의 이름만 바꾼 짝).",
      branch: "l 위의 점이 더 많음 / m 위의 점이 더 많음",
      load: "점 12개 이하",
      each: () =>
        spread(
          grid(span(3, 8), span(3, 8)).filter(
            ([p, q]) => p !== q && p + q <= 12,
          ),
          "quadrilaterals-on-parallel-lines",
        ),
      twin: (p, q) => [cKey(p, 2), cKey(q, 2)].sort().join("·"),
      same: (p, q) => [`prod:${[cKey(p, 2), cKey(q, 2)].sort().join("·")}`],
      count: 4,
    }),
    make(p: number, q: number) {
      const [x, y] = [C(p, 2), C(q, 2)];
      const v = x * y;
      const all = C(p + q, 4);
      // 전체에서 빼는 풀이: 한 직선에서 세 점 이상을 고른 경우
      const bad = [
        p >= 4 ? C(p, 4) : 0,
        C(p, 3) * q,
        q >= 4 ? C(q, 4) : 0,
        C(q, 3) * p,
      ];
      const badSum = bad.reduce((t, b) => t + b, 0);
      const badText = [
        ...(p >= 4 ? [`$l$에서 네 점 $${cT(p, 4)}=${C(p, 4)}$가지`] : []),
        `$l$에서 세 점과 $m$에서 한 점 $${cT(p, 3)}\\times ${q}=${C(p, 3) * q}$가지`,
        ...(q >= 4 ? [`$m$에서 네 점 $${cT(q, 4)}=${C(q, 4)}$가지`] : []),
        `$m$에서 세 점과 $l$에서 한 점 $${cT(q, 3)}\\times ${p}=${C(q, 3) * p}$가지`,
      ].join(", ");
      apart([x, y, v], [all, x + y]);
      return {
        branch: p > q ? "l 위의 점이 더 많음" : "m 위의 점이 더 많음",
        slots: [p, q],
        answer: `$${v}$`,
        steps: [
          `고른 네 점 가운데 세 점 이상이 한 직선 위에 있으면 그 세 점은 사각형의 꼭짓점이 될 수 없다. 그러므로 한 직선에서 세 점 이상을 고르면 안 되고, 두 직선에서 두 점씩 골라야 한다. 두 직선은 평행하여 만나지 않으므로, 이렇게 고른 네 점을 차례로 이으면 사각형이 하나 정해진다.`,
          row(
            `한 직선에서 세 점 이상을 고르면 그 세 점이 한 직선 위에 있어 사각형이 되지 않으므로 두 직선에서 두 점씩 고른다. $l$ 위의 $${p}$개 가운데 두 점을 고르는 경우는 $${cEq(p, 2)}$가지, $m$ 위의 $${q}$개 가운데 두 점을 고르는 경우는 $${cEq(q, 2)}$가지이다.`,
            `직선마다 두 점을 고르는 경우의 수는 구했으나 두 점씩 골라야 하는 까닭(한 직선 위의 세 점은 사각형의 꼭짓점이 될 수 없음)을 밝히지 않았거나, 까닭은 밝혔으나 경우의 수를 구하지 않았다.`,
            startOf(
              `$l$에서 고르는 점의 수로 빠짐없이 나누는 방법이면, $l$에서 고르는 점이 두 개가 아니면 두 직선 가운데 한쪽에서 세 점 이상을 고르게 되므로 모두 빼고 $l$에서 두 점을 고르는 경우만 남긴다. 이때 $l$에서 두 점을 고르는 경우는 $${cEq(p, 2)}$가지이다. 전체에서 빼는 방법이면, 네 점을 고르는 $${cEq(p + q, 4)}$가지 가운데 한 직선 위의 세 점이 꼭짓점이 되어 사각형이 되지 않는 것은 ${badText}로 모두 $${sumT(bad)}$가지이다.`,
              x,
            ),
            [
              `한 직선 위의 세 점도 꼭짓점이 될 수 있다고 보아 $${p + q}$개 가운데 네 점을 고르는 $${cEq(p + q, 4)}$가지를 빼지 않고 그대로 답으로 썼다.`,
              all,
            ],
            `${x},${y}`,
          ),
          row(
            `두 직선에서 고르는 일은 함께 일어나므로 곱의 법칙에 의하여 $${x}\\times ${y}=${v}$이다.`,
            `직선마다 고르는 경우의 수는 구했으나 둘을 곱하지 않았다.`,
            [
              `남은 $m$에서 두 점을 고르는 $${y}$가지를 앞의 $${x}$가지와 곱하면 $${x}\\times ${y}=${v}$이다. 전체에서 빼는 방법이면 $${all}-${badSum}=${v}$이다.`,
              v,
            ],
            [
              `곱의 법칙 대신 합의 법칙을 써서 $${x}+${y}=${x + y}$로 구했다.`,
              x + y,
            ],
            v,
          ),
          `고른 네 점이 다르면 사각형도 다르므로 같은 사각형이 두 번 세어지지 않는다.`,
          `따라서 사각형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([p, q]) {
      fresh();
      const [Pn, Q] = [int(p), int(q)];
      need(Pn >= 3 && Q >= 3 && Pn + Q <= 12, "조건이 알맞지 않습니다.");
      // l은 y=0, m은 y=1인 평행한 두 직선이다. 세 점이 한 직선 위에 있는 네 점은 사각형이 아니다.
      const dots = [
        ...range(1, Pn).map((i) => [i, 0]),
        ...range(1, Q).map((j) => [j, 1]),
      ];
      const quads = picks(dots, 4).filter(
        (t) => !picks(t, 3).some(([a, b, c]) => straight(a, b, c)),
      );
      return res(
        quads.length,
        [picks(range(1, Pn), 2).length, picks(range(1, Q), 2).length],
        [quads.length],
      );
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "height-order-position",
    format: "객관식",
    difficulty: "응용",
    title: "키 순서로 세울 때 정한 학생이 서는 자리",
    ability: "understanding",
    plan: "키 순서로 세우므로 뽑힌 학생이 정해지면 줄은 하나로 정해진다. A가 j번째에 서는 것을 «A보다 키가 작은 학생 가운데 j-1명, 큰 학생 가운데 나머지가 뽑힌다»로 바꾸어 곱한다.",
    why: "줄을 세우는 문제를 뽑는 문제로 바꾸고, A의 자리를 A보다 작은 학생과 큰 학생의 수로 나누어 세는 판단이 필요하다.",
    concepts: [4, 1],
    pre: [PRODUCT_RULE, PERMUTATION],
    prompt: `키가 모두 다른 학생 $@$명 가운데에서 $@$명을 뽑아 키가 작은 학생부터 차례로 한 줄로 세우려고 한다. 이 학생들 가운데 학생 A보다 키가 작은 학생은 $@$명이다. A가 앞에서 $@$번째에 서는 경우의 수는?`,
    args: [],
    more: more<[number, number, number, number, At]>({
      domain:
        "학생 7~12명, 뽑는 학생 3~6명, A보다 작은 학생 2~10명, A의 자리 2~5번째",
      when: "A의 앞과 뒤에 설 학생을 모두 고를 수 있고, 고르는 수가 후보보다 적다.",
      branch: "A 앞에 한 명 / 여러 명",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(7, 12), span(3, 6), span(2, 10), span(2, 5)).filter(
            ([n, r, m, j]) =>
              j < r && m > j - 1 && n - 1 - m > r - j && m <= n - 2,
          ),
          "height-order-position",
        ) as [number, number, number, number, At][],
      twin: (n, r, m, j) =>
        [cKey(m, j - 1), cKey(n - 1 - m, r - j)].sort().join("·"),
      same: (n, r, m, j) => [
        `height:${[cKey(m, j - 1), cKey(n - 1 - m, r - j)].sort().join("·")}`,
      ],
      count: 4,
    }),
    make(n: number, r: number, m: number, j: number, at: At) {
      const big = n - 1 - m;
      const [x, y] = [C(m, j - 1), C(big, r - j)];
      const v = x * y;
      const slips: [number, string][] = [
        [
          C(n - 1, r - 1),
          `A를 먼저 뽑아 두고 나머지 $${n - 1}$명 가운데에서 $${r - 1}$명을 아무렇게나 뽑아 $${cEq(n - 1, r - 1)}$로 구했다.`,
        ],
        [
          x + y,
          `곱의 법칙 대신 합의 법칙을 써서 $${x}+${y}=${x + y}$로 구했다.`,
        ],
        [
          v * fact(r),
          `키 순서로 세운다는 것을 쓰지 않고 뽑은 학생을 줄 세우는 $${r}!$가지를 더 곱하여 $${v}\\times ${fact(r)}=${v * fact(r)}$로 구했다.`,
        ],
        ...(r - j - 1 >= 0 && m >= j
          ? ([
              [
                C(m, j) * C(big, r - j - 1),
                `A가 $${j}$번째이면 A 앞에 $${j}$명이 선다고 보아 $${cW(m, j)}$와 $${cW(big, r - j - 1)}$를 곱해 $${C(m, j) * C(big, r - j - 1)}$로 구했다.`,
              ],
            ] as [number, string][])
          : []),
        [
          C(m, j - 1) * C(n - m, r - j),
          `A보다 키가 큰 학생을 A까지 넣어 $${n - m}$명으로 세어 $${x}\\times ${C(n - m, r - j)}=${C(m, j - 1) * C(n - m, r - j)}$로 구했다.`,
        ],
        [
          C(n, r),
          `A가 뽑히는지와 A의 자리를 생각하지 않고 $${cEq(n, r)}$로 구했다.`,
        ],
      ];
      return {
        branch: j === 2 ? "A 앞에 한 명" : "A 앞에 여러 명",
        slots: [n, r, m, j],
        answer: `$${v}$`,
        steps: [
          `키가 모두 다르고 키가 작은 학생부터 세우므로, 뽑힌 학생이 정해지면 줄은 한 가지로 정해진다. 그러므로 줄 세우는 경우의 수는 뽑는 경우의 수와 같다.`,
          `A가 앞에서 $${j}$번째에 서려면 A가 뽑히고, A보다 키가 작은 학생 $${m}$명 가운데 $${j - 1}$명, A보다 키가 큰 학생 $${big}$명 가운데 $${r - j}$명이 뽑혀야 한다.`,
          `A보다 작은 학생을 뽑는 경우는 $${cW(m, j - 1)}$가지, 큰 학생을 뽑는 경우는 $${cW(big, r - j)}$가지이다.`,
          `두 일은 함께 일어나므로 곱의 법칙에 의하여 구하는 경우의 수는 $${x}\\times ${y}=${v}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([n, r, m, j]) {
      fresh();
      const [N, R, M, J] = [n, r, m, j].map(int);
      need(R < N && N <= 12 && M < N && J <= R, "조건이 알맞지 않습니다.");
      // 학생 i의 키 순위가 i이다. A는 키 순위가 M+1인 학생이다.
      const A = M + 1;
      const v = count(picks(people(N), R), (t) => t.indexOf(A) === J - 1);
      return res(v, [picks(range(1, M), J - 1).length]);
    },
  }),
  spec({
    key: "symmetry-two-cases",
    format: "단답형",
    difficulty: "응용",
    title: "조합의 수가 같은 두 경우로 나누어 r 구하기",
    ability: "reasoning",
    plan: "같은 n에 대한 두 조합의 수가 같으면 아래 첨자가 같거나 그 합이 n이다. 두 경우마다 r을 구하고, 아래 첨자가 0 이상 n 이하인지 확인하여 남는 값만 더한다.",
    why: "조합의 수의 성질로 경우를 둘로 나누고, 각 경우에서 구한 r이 조합의 수가 정의되는 범위에 드는지를 따로 확인해야 한다.",
    concepts: [3, 1],
    pre: [PERMUTATION, FACTORIAL],
    prompt: `등식 ${"$"}{}_{@}\\mathrm{C}_{r+@}={}_{@}\\mathrm{C}_{2r-@}${"$"}을 만족시키는 모든 자연수 $r$의 값의 합을 구하시오.`,
    args: [],
    more: more<[number, number, number]>({
      domain: "n은 8~16, 더하는 수 a는 1~6, 빼는 수 b는 1~6",
      when: "두 경우의 r이 서로 다르고(같으면 «모든 값의 합»이 갈린다) 둘 다 알맞다 — 한 경우만 알맞으면 다른 경우를 빠뜨려도 정답이 나온다(HC10303 검토 두 번).",
      branch: "(i)의 r이 더 큼 / (ii)의 r이 더 큼",
      load: "n은 16 이하",
      each: () =>
        spread(grid(span(8, 16), span(1, 6), span(1, 6)), "symmetry-two-cases"),
      test: (n, a, b) => {
        const rs = solveSym(n, a, b);
        if (!rs.length) return "만족시키는 r이 없음";
        const r1 = a + b;
        const r2 = (n - a + b) / 3;
        if (r1 === r2) return "두 경우의 r이 같음";
        if (!rs.includes(r2)) return "둘째 경우의 r이 없음";
        if (!rs.includes(r1)) return "첫째 경우의 r이 알맞지 않음";
        return false;
      },
      twin: (n, a, b) => `${n},${a},${b}`,
      same: (n, a, b) => [`sym:${n},${a},${b}`],
      count: 4,
    }),
    make(n: number, a: number, b: number) {
      const rs = solveSym(n, a, b);
      need(rs.length > 0, "r이 없습니다.");
      const r1 = a + b;
      const t = n - a + b;
      const r2 = t / 3;
      const ok1 = rs.includes(r1);
      const ok2 = Number.isInteger(r2) && rs.includes(r2);
      const v = rs.reduce((s, x) => s + x, 0);
      const range1 = `$r+${a}=${r1 + a}$, $2r-${b}=${2 * r1 - b}$`;
      const first = ok1
        ? `$r=${r1}$이면 ${range1}이고 둘 다 $0$ 이상 $${n}$ 이하이므로 알맞다.`
        : `$r=${r1}$이면 ${range1}인데 $${n}$보다 큰 아래 첨자가 있어 조합의 수가 정의되지 않으므로 알맞지 않다.`;
      const second = !Number.isInteger(r2)
        ? `$3r=${t}$인데 $${t}$은 $3$의 배수가 아니므로 이 경우를 만족시키는 자연수 $r$은 없다.`
        : ok2
          ? `$3r=${t}$, $r=${r2}$이고, 이때 $r+${a}=${r2 + a}$, $2r-${b}=${2 * r2 - b}$로 둘 다 $0$ 이상 $${n}$ 이하이므로 알맞다.`
          : `$3r=${t}$, $r=${r2}$인데 이때 $2r-${b}=${2 * r2 - b}$로 $0$보다 작거나 아래 첨자가 $${n}$보다 커서 조합의 수가 정의되지 않으므로 알맞지 않다.`;
      return {
        branch: r1 > r2 ? "(i)의 r이 더 큼" : "(ii)의 r이 더 큼",
        slots: [n, a, n, b],
        answer: `$${v}$`,
        steps: [
          `$${n}$개에서 $x$개를 고르는 것은 고르지 않을 $${n}-x$개를 고르는 것과 같으므로 $x+y=${n}$이면 두 조합의 수가 같다. 또 아래 첨자가 $0$부터 $${n}$까지 커질 때 조합의 수는 가운데까지 커졌다가 같은 값을 거꾸로 되풀이하며 작아지므로, 같은 값은 이 두 자리에서만 나온다. 그러므로 $0\\leq x\\leq ${n}$, $0\\leq y\\leq ${n}$일 때 ${"$"}{}_{${n}}\\mathrm{C}_{x}={}_{${n}}\\mathrm{C}_{y}${"$"}이면 $x=y$ 또는 $x+y=${n}$이다. 따라서 두 경우로 나누고, 구한 $r$마다 두 아래 첨자가 $0$ 이상 $${n}$ 이하인지 확인한다.`,
          `(i) $r+${a}=2r-${b}$일 때 $r=${r1}$이다. ${first}`,
          `(ii) $(r+${a})+(2r-${b})=${n}$일 때 ${second}`,
          ok1 && ok2
            ? `두 경우의 $r$은 서로 다르므로 구하는 합은 $${r1}+${r2}=${v}$이다.`
            : `따라서 알맞은 자연수 $r$은 $${v}$ 하나뿐이고 구하는 합은 $${v}$이다.`,
        ],
      };
    },
    check([n, a, n2, b]) {
      fresh();
      const [N, A, B] = [n, a, b].map(int);
      need(int(n2) === N && N <= 16, "조건이 알맞지 않습니다.");
      const sizes = range(0, N).map((k) => picks(range(1, N), k).length);
      const ok = range(1, N + 6).filter((r) => {
        const [x, y] = [r + A, 2 * r - B];
        return x >= 0 && x <= N && y >= 0 && y <= N && sizes[x] === sizes[y];
      });
      need(ok.length > 0, "만족시키는 r이 없습니다.");
      return res(ok.reduce((s, x) => s + x, 0));
    },
  }),
  spec({
    key: "include-one-at-least-one-girl",
    format: "서술형",
    difficulty: "응용",
    title: "한 학생은 반드시 뽑히고 여학생은 적어도 한 명 뽑히는 경우",
    ability: "understanding",
    plan: "반드시 뽑히는 학생을 먼저 뽑아 두고 남은 후보에서 뽑는 경우를 센 뒤, 그 가운데 여학생이 한 명도 없는 경우를 뺀다.",
    why: "«반드시 뽑힌다»를 먼저 처리한 뒤 «적어도 한 명»을 전체에서 빼는 두 조건을 차례로 써야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, ROLES],
    prompt: `남학생 $@$명과 여학생 $@$명 가운데에서 $@$명을 뽑을 때, 남학생 A는 반드시 뽑히고 여학생은 적어도 한 명 뽑히는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number, number]>({
      domain: "남학생 4~7명, 여학생 3~6명(합 12 이하), 뽑는 학생 3~5명",
      when: "여학생이 한 명도 없는 뽑기가 있다(r ≤ a).",
      branch: "세 명 / 네 명 이상을 뽑음",
      load: "합 12명 이하",
      each: () =>
        spread(
          grid(span(4, 7), span(3, 6), span(3, 5)).filter(
            ([a, b, r]) => a + b <= 12 && r <= a,
          ),
          "include-one-at-least-one-girl",
        ),
      twin: (a, b, r) => `${a},${b},${r}`,
      same: (a, b, r) => [`fixgirl:${a},${b},${r}`],
      count: 4,
    }),
    make(a: number, b: number, r: number) {
      const x = C(a + b - 1, r - 1);
      const y = C(a - 1, r - 1);
      const v = x - y;
      const cases = range(1, Math.min(b, r - 1)).map(
        (i) => C(b, i) * C(a - 1, r - 1 - i),
      );
      const e1 = C(a + b, r - 1);
      const e2 = x - C(a, r - 1);
      apart([x, y, v], [e1, e2]);
      return {
        branch: r === 3 ? "세 명을 뽑음" : "네 명 이상을 뽑음",
        slots: [a, b, r],
        answer: `$${v}$`,
        steps: [
          `A는 반드시 뽑히므로 A를 먼저 뽑아 두고, 나머지 학생 가운데에서 $${r - 1}$명을 더 뽑는다. 그 가운데 여학생이 한 명도 없는 경우를 빼면 여학생이 적어도 한 명 뽑히는 경우가 남는다.`,
          row(
            `A를 먼저 뽑아 두면 남은 학생 $${a + b - 1}$명 가운데에서 $${r - 1}$명을 뽑는 경우는 $${cEq(a + b - 1, r - 1)}$가지이다.`,
            `A를 먼저 뽑아 두어야 한다는 것은 밝혔으나 남은 학생과 더 뽑을 인원으로 경우의 수를 구하지 않았다.`,
            startOf(
              `뽑히는 여학생의 수로 나누는 방법이면, 여학생이 $1$명 뽑히는 경우는 여학생 $${b}$명 가운데 $1$명, A를 뺀 남학생 $${a - 1}$명 가운데 $${r - 2}$명을 뽑아 $${b}\\times ${C(a - 1, r - 2)}=${cases[0]}$가지이다.`,
              cases[0],
            ),
            [
              `A를 먼저 뽑아 두고도 A를 후보에 남겨 $${a + b}$명 가운데에서 $${r - 1}$명을 뽑는 $${cEq(a + b, r - 1)}$가지로 셌다.`,
              e1,
            ],
            x,
          ),
          row(
            `이 가운데 여학생이 한 명도 없는 경우는 A를 뺀 남학생 $${a - 1}$명 가운데에서 $${r - 1}$명을 뽑는 $${cEq(a - 1, r - 1)}$가지이므로, 구하는 경우의 수는 $${x}-${y}=${v}$이다.`,
            `여학생이 한 명도 없는 경우를 빼야 한다는 것은 밝혔으나 그 경우의 수를 구하지 않았다.`,
            [
              cases.length === 1
                ? `여학생은 $1$명까지만 뽑힐 수 있으므로 구하는 경우의 수는 $${v}$이다.`
                : `여학생이 ${range(2, cases.length)
                    .map((i) => `$${i}$명`)
                    .join(
                      ", ",
                    )} 뽑히는 경우도 같은 방법으로 세어 모두 더하면 $${sumT(cases)}$이다.`,
              v,
            ],
            [
              `여학생이 한 명도 없는 경우를 A까지 넣어 남학생 $${a}$명 가운데에서 $${r - 1}$명을 뽑는 $${C(a, r - 1)}$가지로 세어 $${x}-${C(a, r - 1)}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `A가 들어 있고 여학생이 한 명 이상인 뽑기는 모두 이렇게 한 번씩 세어진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, r]) {
      fresh();
      const [A, B, R] = [a, b, r].map(int);
      need(R >= 3 && R <= A && A + B <= 12, "조건이 알맞지 않습니다.");
      // 남학생 a1이 A이다.
      const withA = picks(crowd(A, B), R).filter((t) => t.includes("a1"));
      return res(
        count(withA, (t) => girls(t) >= 1),
        [withA.length],
        [count(withA, (t) => girls(t) >= 1)],
      );
    },
  }),

  /* ── 심화하 ── */
  spec({
    key: "two-conditions-on-b",
    format: "객관식",
    difficulty: "심화하",
    title: "두 사람이 뽑히려면 정한 사람도 뽑혀야 하는 경우",
    ability: "reasoning",
    plan: "B가 뽑히는지로 경우를 나눈다. B가 뽑히면 A, D는 아무래도 되고, B가 뽑히지 않으면 A와 D도 뽑히지 않아야 한다.",
    why: "«A가 뽑히면 B도 뽑힌다»를 B를 기준으로 다시 읽어 경우를 나누고, B가 빠지는 경우에 A, D를 함께 빼는 두 판단이 필요하다.",
    concepts: [2, 1],
    pre: [SUM_RULE, ROLES],
    prompt: `학생 $@$명 가운데에서 $@$명을 뽑을 때, A가 뽑히면 B도 반드시 뽑히고, D가 뽑히면 B도 반드시 뽑히는 경우의 수는? (단, A, B, D는 이 학생들 가운데 서로 다른 세 학생이다.)`,
    args: [],
    more: more<[number, number, At]>({
      domain: "학생 7~12명, 뽑는 학생 3~5명",
      when: "B가 뽑히지 않는 뽑기가 있다(r ≤ n-3).",
      branch: "세 명 / 네 명 이상을 뽑음",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(7, 12), span(3, 5)).filter(([n, r]) => r <= n - 3),
          "two-conditions-on-b",
        ) as [number, number, At][],
      twin: (n, r) => `${n},${r}`,
      same: (n, r) => [`impl2:${n},${r}`],
      count: 4,
    }),
    make(n: number, r: number, at: At) {
      const x = C(n - 1, r - 1);
      const y = C(n - 3, r);
      const v = x + y;
      const slips: [number, string][] = [
        [x, `B가 뽑히는 경우만 세어 $${cEq(n - 1, r - 1)}$로 구했다.`],
        [
          x + C(n - 1, r),
          `B가 뽑히지 않는 경우에 A, D를 후보에서 빼지 않아 $${x}+${C(n - 1, r)}=${x + C(n - 1, r)}$로 구했다.`,
        ],
        [
          x + C(n - 2, r),
          `B가 뽑히지 않는 경우에 A만 빼고 D는 후보에 남겨 $${x}+${C(n - 2, r)}=${x + C(n - 2, r)}$로 구했다.`,
        ],
        [
          C(n - 3, r - 3) + y,
          `세 학생 A, B, D가 모두 뽑히거나 모두 뽑히지 않는 경우만 세어 $${C(n - 3, r - 3)}+${y}=${C(n - 3, r - 3) + y}$로 구했다.`,
        ],
        [
          C(n - 3, r - 3) + C(n - 1, r),
          `조건을 거꾸로 읽어 B가 뽑히면 A, D가 뽑힌다고 보아 $${C(n - 3, r - 3)}+${C(n - 1, r)}=${C(n - 3, r - 3) + C(n - 1, r)}$로 구했다.`,
        ],
        [y, `B가 뽑히지 않는 경우만 세어 $${cEq(n - 3, r)}$으로 구했다.`],
        [
          C(n, r) - x,
          `B가 뽑히는 경우를 전체에서 빼어 $${C(n, r)}-${x}=${C(n, r) - x}$로 구했다.`,
        ],
      ];
      return {
        branch: r === 3 ? "세 명을 뽑음" : "네 명 이상을 뽑음",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `두 조건은 모두 B에 대한 것이므로 B가 뽑히는지로 경우를 나눈다. 두 경우는 겹치지 않는다.`,
          `B가 뽑히면 A, D가 뽑히든 뽑히지 않든 두 조건이 지켜지므로, B를 먼저 뽑아 두고 나머지 $${n - 1}$명 가운데에서 $${r - 1}$명을 뽑는 $${cEq(n - 1, r - 1)}$가지이다.`,
          `B가 뽑히지 않으면 A가 뽑혀도, D가 뽑혀도 조건이 깨지므로 A와 D도 뽑히지 않아야 한다. 따라서 A, B, D를 뺀 $${n - 3}$명 가운데에서 $${r}$명을 뽑는 $${cEq(n - 3, r)}$가지이다.`,
          `합의 법칙에 의하여 구하는 경우의 수는 $${x}+${y}=${v}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 3 && R <= N - 3 && N <= 12, "조건이 알맞지 않습니다.");
      // 1이 A, 2가 B, 3이 D
      const all = picks(people(N), R);
      const ok = (t: number[]) =>
        (!t.includes(1) || t.includes(2)) && (!t.includes(3) || t.includes(2));
      return res(count(all, ok), [count(all, (t) => t.includes(2))]);
    },
  }),
  spec({
    key: "triangles-on-crossing-lines",
    format: "단답형",
    difficulty: "심화하",
    title: "한 점에서 만나는 두 직선 위의 점으로 만드는 삼각형",
    ability: "reasoning",
    plan: "모든 점에서 세 점을 고르는 경우에서 한 직선 위의 세 점을 고르는 경우를 뺀다. 두 직선이 만나는 점은 두 직선 위에 모두 있으므로 두 직선의 점의 개수에 함께 넣는다.",
    why: "두 직선이 만나는 점이 두 직선에 모두 놓인다는 것을 보고, 한 직선 위의 세 점을 직선마다 세되 두 직선에 모두 놓인 세 점은 없음을 확인해야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, COLLINEAR],
    prompt: `두 직선 $l$, $m$이 한 점에서 만난다. 직선 $l$ 위에 두 직선이 만나는 점이 아닌 서로 다른 점 $@$개, 직선 $m$ 위에 두 직선이 만나는 점이 아닌 서로 다른 점 $@$개가 있다. 두 직선이 만나는 점과 이 점들을 합한 점 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수를 구하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "만나는 점이 아닌 점이 직선마다 3~7개(합 12 이하)",
      when: "두 직선의 점의 수가 다르다(같으면 이름만 바꾼 짝).",
      branch: "l 위의 점이 더 많음 / m 위의 점이 더 많음",
      load: "점 13개 이하",
      each: () =>
        spread(
          grid(span(3, 7), span(3, 7)).filter(
            ([a, b]) => a !== b && a + b <= 12,
          ),
          "triangles-on-crossing-lines",
        ),
      twin: (a, b) => [a, b].sort().join(","),
      same: (a, b) => [`cross:${[a, b].sort().join(",")}`],
      count: 4,
    }),
    make(a: number, b: number) {
      const all = C(a + b + 1, 3);
      const [x, y] = [C(a + 1, 3), C(b + 1, 3)];
      const v = all - x - y;
      return {
        branch: a > b ? "l 위의 점이 더 많음" : "m 위의 점이 더 많음",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `점은 모두 $${a}+${b}+1=${a + b + 1}$개이고, 그 가운데 세 점을 고르는 경우는 $${cEq(a + b + 1, 3)}$가지이다.`,
          `세 점이 한 직선 위에 있으면 삼각형이 되지 않는다. 두 직선이 만나는 점은 $l$과 $m$ 위에 모두 있으므로 $l$ 위의 점은 만나는 점을 포함해 $${a + 1}$개, $m$ 위의 점은 만나는 점을 포함해 $${b + 1}$개이다.`,
          `$l$ 위의 세 점을 고르는 경우는 $${cEq(a + 1, 3)}$가지, $m$ 위의 세 점을 고르는 경우는 $${cEq(b + 1, 3)}$가지이다. 두 직선은 한 점에서만 만나므로 두 직선 위에 모두 있는 세 점은 없어 두 경우는 겹치지 않는다.`,
          `두 직선 밖의 점은 없으므로 이 밖에 한 직선 위에 놓이는 세 점은 없다. 따라서 삼각형의 개수는 $${all}-${x}-${y}=${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(A >= 2 && B >= 2 && A + B <= 12, "조건이 알맞지 않습니다.");
      // O는 원점, l은 x축, m은 직선 y=2x이다.
      const dots = [
        [0, 0],
        ...range(1, A).map((i) => [i, 0]),
        ...range(1, B).map((j) => [j, 2 * j]),
      ];
      const tri = picks(dots, 3).filter(([p, q, s]) => !straight(p, q, s));
      return res(tri.length, [picks(dots, 3).length]);
    },
  }),
  spec({
    key: "rectangles-containing-two-cells",
    format: "서술형",
    difficulty: "심화하",
    title: "모눈에서 정한 두 칸을 모두 포함하는 직사각형",
    ability: "problem_solving",
    plan: "직사각형은 세로선 두 개와 가로선 두 개로 정해진다. 두 칸을 모두 포함하려면 왼쪽 변은 더 왼쪽 칸의 왼쪽에, 오른쪽 변은 더 오른쪽 칸의 오른쪽에 있어야 하므로 고를 수 있는 선을 방향마다 세어 곱한다.",
    why: "직사각형을 선의 고르기로 바꾸고, 두 칸 가운데 어느 칸이 왼쪽 · 오른쪽 · 아래 · 위의 경계를 정하는지를 방향마다 따로 판단해야 한다.",
    concepts: [5, 1],
    pre: [PRODUCT_RULE, PART_LINE],
    prompt: `크기가 같은 정사각형을 가로로 $@$개, 세로로 $@$개씩 이어 붙인 모양의 도형이 있다. 이 도형의 선분으로 만들어지는 직사각형 가운데, 왼쪽에서 $@$번째 · 아래에서 $@$번째 칸과 왼쪽에서 $@$번째 · 아래에서 $@$번째 칸을 모두 포함하는 것의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number, number, number, number, number]>({
      domain: "가로 4~6칸, 세로 3~5칸, 서로 다른 두 칸",
      when: "두 칸이 서로 다른 열에 있고, 방향마다 고를 수 있는 선이 한 가지뿐인 것이 아니다. 한 가지로 정해지는 변은 넷 가운데 많아야 하나이다(구석 칸 제외).",
      branch: "두 칸이 같은 행 / 다른 행",
      load: "6칸 이하",
      each: () =>
        spread(
          grid(
            span(4, 6),
            span(3, 5),
            span(1, 6),
            span(1, 5),
            span(1, 6),
            span(1, 5),
          ).filter(
            ([w, h, i1, j1, i2, j2]) =>
              i1 <= w &&
              i2 <= w &&
              j1 <= h &&
              j2 <= h &&
              i1 < i2 &&
              Math.min(i1, i2) * (w - Math.max(i1, i2) + 1) > 1 &&
              Math.min(j1, j2) * (h - Math.max(j1, j2) + 1) > 1 &&
              !(Math.min(j1, j2) === 1 && Math.max(j1, j2) === h) &&
              !(i1 === 1 && i2 === w) &&
              // 두 방향의 변이 한 가지로 정해지는 구석 칸은 다른 문항보다 뚜렷이 쉽다(HC10303 검토).
              [
                Math.min(i1, i2),
                w - Math.max(i1, i2) + 1,
                Math.min(j1, j2),
                h - Math.max(j1, j2) + 1,
              ].filter((t) => t === 1).length <= 1,
          ),
          "rectangles-containing-two-cells",
        ),
      twin: (w, h, i1, j1, i2, j2) => {
        const lr = [Math.min(i1, i2), w - Math.max(i1, i2) + 1]
          .sort()
          .join(",");
        const bt = [Math.min(j1, j2), h - Math.max(j1, j2) + 1]
          .sort()
          .join(",");
        return [lr, bt].sort().join("|");
      },
      same: (w, h, i1, j1, i2, j2) => {
        const lr = [Math.min(i1, i2), w - Math.max(i1, i2) + 1]
          .sort()
          .join(",");
        const bt = [Math.min(j1, j2), h - Math.max(j1, j2) + 1]
          .sort()
          .join(",");
        return [`cell2:${[lr, bt].sort().join("|")}`];
      },
      count: 4,
    }),
    make(w: number, h: number, i1: number, j1: number, i2: number, j2: number) {
      const [L, R] = [Math.min(i1, i2), w - Math.max(i1, i2) + 1];
      const [B, T] = [Math.min(j1, j2), h - Math.max(j1, j2) + 1];
      const x = L * R;
      const y = B * T;
      const v = x * y;
      const e1 = i1 * (w - i1 + 1);
      const e2 = x * C(h + 1, 2);
      need(e1 !== x, "한 칸만 보아도 세로선의 수가 같습니다.");
      apart([x, y, v], [e1, e2]);
      const [lo, hi] = [Math.min(i1, i2), Math.max(i1, i2)];
      const [down, up] = [Math.min(j1, j2), Math.max(j1, j2)];
      return {
        branch: j1 === j2 ? "두 칸이 같은 행" : "두 칸이 다른 행",
        slots: [w, h, i1, j1, i2, j2],
        answer: `$${v}$`,
        steps: [
          `도형의 세로선을 왼쪽부터 $0$번, $1$번, $\\cdots$, $${w}$번, 가로선을 아래부터 $0$번, $1$번, $\\cdots$, $${h}$번이라 부른다. 직사각형은 세로선 두 개와 가로선 두 개를 고르면 하나 정해지고, 왼쪽에서 $p$번째 열의 칸은 $(p-1)$번과 $p$번 세로선 사이에 있다.`,
          row(
            `두 칸을 모두 포함하려면 왼쪽 변은 더 왼쪽 칸(왼쪽에서 $${lo}$번째)의 왼쪽 선 또는 그보다 왼쪽에 있어 ${run(0, lo - 1, "번")}, 오른쪽 변은 더 오른쪽 칸(왼쪽에서 $${hi}$번째)의 오른쪽 선 또는 그보다 오른쪽에 있어 ${run(hi, w, "번")}이다. 따라서 세로선을 고르는 경우는 $${L}\\times ${R}=${x}$가지이다.`,
            `왼쪽 변과 오른쪽 변을 두 칸의 바깥쪽에서 골라야 한다는 것은 밝혔으나 고를 수 있는 세로선의 수를 세지 않았다.`,
            [
              `직사각형이 차지하는 열을 시작하는 열과 끝나는 열로 보면, 시작하는 열은 ${run(1, lo, "번째")}, 끝나는 열은 ${run(hi, w, "번째")}이므로 $${L}\\times ${R}=${x}$가지이다.`,
              x,
            ],
            [
              `왼쪽에서 $${i1}$번째 칸 하나만 포함하도록 세로선을 골라 $${i1}\\times ${w - i1 + 1}=${e1}$가지로 셌다.`,
              e1,
            ],
            x,
          ),
          row(
            `같은 방법으로 아래 변은 ${run(0, down - 1, "번")}, 위 변은 ${run(up, h, "번")}이므로 가로선을 고르는 경우는 $${B}\\times ${T}=${y}$가지이고, 곱의 법칙에 의하여 구하는 개수는 $${x}\\times ${y}=${v}$이다.`,
            `가로선을 고르는 경우의 수는 구했으나 세로선을 고르는 경우의 수와 곱하지 않았다.`,
            [
              `직사각형이 차지하는 행을 시작하는 행과 끝나는 행으로 보면 $${B}\\times ${T}=${y}$가지이므로 $${x}\\times ${y}=${v}$이다.`,
              v,
            ],
            [
              `가로선은 두 칸을 생각하지 않고 $${h + 1}$개 가운데 두 개를 골라 $${x}\\times ${C(h + 1, 2)}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `고른 네 선이 다르면 직사각형도 다르므로 같은 직사각형이 두 번 세어지지 않는다.`,
          `따라서 구하는 직사각형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([w, h, i1, j1, i2, j2]) {
      fresh();
      const [W, H, I1, J1, I2, J2] = [w, h, i1, j1, i2, j2].map(int);
      need(
        W <= 6 &&
          H <= 6 &&
          [I1, I2].every((i) => i >= 1 && i <= W) &&
          [J1, J2].every((j) => j >= 1 && j <= H),
        "조건이 알맞지 않습니다.",
      );
      need(I1 !== I2 || J1 !== J2, "두 칸이 같습니다.");
      const has = (
        x1: number,
        x2: number,
        y1: number,
        y2: number,
        i: number,
        j: number,
      ) => x1 <= i - 1 && x2 >= i && y1 <= j - 1 && y2 >= j;
      let v = 0;
      let cols = 0;
      for (const [x1, x2] of picks(range(0, W), 2)) {
        if (has(x1, x2, 0, H, I1, 1) && has(x1, x2, 0, H, I2, 1)) cols++;
        for (const [y1, y2] of picks(range(0, H), 2))
          if (has(x1, x2, y1, y2, I1, J1) && has(x1, x2, y1, y2, I2, J2)) v++;
      }
      return res(v, [cols], [v]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "product-multiple-of-four",
    format: "객관식",
    difficulty: "심화중",
    title: "고른 수의 곱이 4의 배수인 경우",
    ability: "reasoning",
    plan: "수를 홀수, 4의 배수가 아닌 짝수, 4의 배수의 세 무리로 나누고, 곱이 4의 배수가 아닌 경우(홀수만 · 4의 배수가 아닌 짝수 하나와 나머지 홀수)를 전체에서 뺀다.",
    why: "«4의 배수»를 «2를 두 번 이상 곱함»으로 읽어 수를 세 무리로 나누고, 4의 배수가 아닌 짝수 두 개의 곱도 4의 배수가 된다는 것을 놓치지 않아야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, MULTIPLE],
    prompt: [
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고를 때, 고른 두 수의 곱이 $4$의 배수인 경우의 수는?`,
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 세 수를 고를 때, 고른 세 수의 곱이 $4$의 배수인 경우의 수는?`,
    ],
    args: [],
    more: more<[number, number, At]>({
      domain: "두 수는 1~N(10~20), 세 수는 1~N(8~14)",
      when: "세 무리가 모두 둘 이상이다.",
      branch: "두 수 / 세 수",
      load: "세 수는 N 14 이하",
      each: () =>
        withAt(
          [...grid(span(10, 20), [2]), ...grid(span(8, 14), [3])] as [
            number,
            number,
          ][],
          "product-multiple-of-four",
        ) as [number, number, At][],
      twin: (N, r) => `${N},${r}`,
      same: (N, r) => [`m4:${N},${r}`],
      count: 4,
    }),
    make(N: number, r: number, at: At) {
      const O = Math.ceil(N / 2);
      const F = Math.floor(N / 4);
      const T = Math.floor(N / 2) - F;
      const all = C(N, r);
      const bad = r === 2 ? C(O, 2) + O * T : C(O, 3) + T * C(O, 2);
      const v = all - bad;
      const word = r === 2 ? "두" : "세";
      const badT =
        r === 2
          ? `홀수 두 개를 고르는 $${cEq(O, 2)}$가지와, $4$의 배수가 아닌 짝수 하나와 홀수 하나를 고르는 $${T}\\times ${O}=${O * T}$가지`
          : `홀수 세 개를 고르는 $${cEq(O, 3)}$가지와, $4$의 배수가 아닌 짝수 하나와 홀수 두 개를 고르는 $${T}\\times ${C(O, 2)}=${T * C(O, 2)}$가지`;
      const slips: [number, string][] =
        r === 2
          ? [
              [
                all - C(O, 2),
                `곱이 짝수인 경우를 구해 $${all}-${C(O, 2)}=${all - C(O, 2)}$로 구했다.`,
              ],
              [
                all - C(N - F, 2),
                `$4$의 배수가 적어도 하나 있는 경우만 세어 $${all}-${cT(N - F, 2)}=${all}-${C(N - F, 2)}=${all - C(N - F, 2)}$로 구했다. $4$의 배수가 아닌 짝수 두 개의 곱도 $4$의 배수이다.`,
              ],
              [
                v - C(T, 2),
                `$4$의 배수가 아닌 짝수 두 개를 고른 경우까지 빼어 $${v}-${C(T, 2)}=${v - C(T, 2)}$로 구했다.`,
              ],
              [
                all - O * T,
                `홀수 두 개를 고른 경우를 빼지 않아 $${all}-${O * T}=${all - O * T}$로 구했다.`,
              ],
              [
                P(N, 2) - P(O, 2) - 2 * O * T,
                `고르는 차례까지 구별해 $${P(N, 2)}-${P(O, 2)}-${2 * O * T}=${P(N, 2) - P(O, 2) - 2 * O * T}$로 구했다.`,
              ],
              [
                F * (N - 1),
                `$4$의 배수 하나를 먼저 고르고 나머지 하나를 아무렇게나 골라 $${F}\\times ${N - 1}=${F * (N - 1)}$로 구했다. 이렇게 하면 $4$의 배수 두 개를 고른 경우가 두 번 세어지고, $4$의 배수가 아닌 짝수 두 개를 고른 경우는 빠진다.`,
              ],
            ]
          : [
              [
                all - C(O, 3),
                `곱이 짝수인 경우를 구해 $${all}-${C(O, 3)}=${all - C(O, 3)}$으로 구했다.`,
              ],
              [
                all - C(N - F, 3),
                `$4$의 배수가 적어도 하나 있는 경우만 세어 $${all}-${cT(N - F, 3)}=${all}-${C(N - F, 3)}=${all - C(N - F, 3)}$으로 구했다. $4$의 배수가 아닌 짝수 두 개를 곱해도 $4$의 배수이다.`,
              ],
              [
                v - C(T, 2) * O,
                `$4$의 배수가 아닌 짝수 두 개와 홀수 하나를 고른 경우까지 빼어 $${v}-${C(T, 2) * O}=${v - C(T, 2) * O}$로 구했다.`,
              ],
              [
                all - T * C(O, 2),
                `홀수 세 개를 고른 경우를 빼지 않아 $${all}-${T * C(O, 2)}=${all - T * C(O, 2)}$로 구했다.`,
              ],
              [
                all - C(O, 3) - T * O,
                `$4$의 배수가 아닌 짝수 하나와 홀수 두 개를 고르는 경우를 $${T}\\times ${O}$가지로 세어 $${all}-${C(O, 3)}-${T * O}=${all - C(O, 3) - T * O}$로 구했다.`,
              ],
              [
                all - C(O, 3) - T * P(O, 2),
                `홀수 두 개를 고르는 차례까지 구별해 $${all}-${C(O, 3)}-${T}\\times ${P(O, 2)}=${all - C(O, 3) - T * P(O, 2)}$로 구했다.`,
              ],
            ];
      return {
        form: r === 2 ? 0 : 1,
        branch: r === 2 ? "두 수" : "세 수",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          `$1$부터 $${N}$까지의 자연수를 홀수 $${O}$개, $4$의 배수가 아닌 짝수 $${T}$개, $4$의 배수 $${F}$개로 나눈다. $4$의 배수가 아닌 짝수는 $2$를 꼭 한 번 곱한 수이므로 그런 수 두 개를 곱해도 $4$의 배수가 된다.`,
          `곱이 $4$의 배수가 아닌 것은 곱에 $2$가 한 번 이하 들어 있는 경우이므로, $4$의 배수를 고르지 않고 $4$의 배수가 아닌 짝수를 한 개 이하로 고른 경우이다. 그 수는 ${badT}로, 모두 $${bad}$가지이다.`,
          `${word} 수를 고르는 전체 경우는 $${cEq(N, r)}$가지이므로 구하는 경우의 수는 $${all}-${bad}=${v}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([N], form) {
      fresh();
      const n = int(N);
      const r = form === 0 ? 2 : 3;
      need(n >= 6 && n <= 20, "조건이 알맞지 않습니다.");
      const all = picks(range(1, n), r);
      return res(
        count(all, (t) => t.reduce((s, x) => s * x, 1) % 4 === 0),
        [all.length],
      );
    },
  }),
  spec({
    key: "triangles-from-two-parallel-families",
    format: "단답형",
    difficulty: "심화중",
    title: "평행한 직선의 묶음이 둘 있을 때 세 직선으로 둘러싸인 삼각형",
    ability: "reasoning",
    plan: "어느 세 직선도 한 점에서 만나지 않으므로 세 직선이 삼각형을 만들 조건은 어느 두 직선도 평행하지 않은 것이다. 전체에서 같은 묶음의 직선을 두 개 이상 고른 경우를 묶음마다 빼고, 두 묶음에서 동시에 두 개씩 고를 수는 없음을 확인한다.",
    why: "세 직선이 삼각형을 만드는 조건을 «평행한 두 직선이 없다»로 바꾸고, 빼는 두 경우가 겹치지 않는지 판단해야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PART_LINE],
    prompt: `평면 위에 서로 다른 직선 $@$개가 있다. 이 가운데 $@$개는 서로 평행하고, 다른 $@$개도 서로 평행하다. 이 밖의 어느 두 직선도 평행하지 않고, 어느 세 직선도 한 점에서 만나지 않는다. 이 직선들 가운데 세 직선으로 둘러싸인 삼각형의 개수를 구하시오.`,
    args: [],
    more: more<[number, number, number]>({
      domain: "평행한 묶음 2~4개씩, 나머지 직선 2~5개(합 12 이하)",
      when: "두 묶음의 직선 수가 다르다(같으면 묶음의 이름만 바꾼 짝).",
      branch:
        "작은 묶음이 두 개(세 개를 고르는 경우가 한 묶음에만) / 두 묶음 모두 세 개 이상",
      load: "직선 12개 이하",
      each: () =>
        spread(
          grid(span(2, 4), span(2, 4), span(2, 5)).filter(
            ([p, q, g]) => p > q && p + q + g <= 12,
          ),
          "triangles-from-two-parallel-families",
        ),
      twin: (p, q, g) => `${p},${q},${g}`,
      same: (p, q, g) => [`tri2fam:${p},${q},${g}`],
      count: 4,
    }),
    make(p: number, q: number, g: number) {
      const n = p + q + g;
      const all = C(n, 3);
      const three = (k: number) => (k >= 3 ? C(k, 3) : 0);
      const fromP = C(p, 2) * (n - p) + three(p);
      const fromQ = C(q, 2) * (n - q) + three(q);
      const v = all - fromP - fromQ;
      const part = (k: number, name: string) =>
        k >= 3
          ? `${name}에서 두 개와 다른 직선 하나를 고르는 $${cT(k, 2)}\\times ${n - k}=${C(k, 2) * (n - k)}$가지와 세 개를 고르는 $${cEq(k, 3)}$가지로 $${C(k, 2) * (n - k) + C(k, 3)}$가지`
          : `${name}에서 두 개와 다른 직선 하나를 고르는 $${C(k, 2)}\\times ${n - k}=${C(k, 2) * (n - k)}$가지`;
      return {
        branch: q === 2 ? "작은 묶음이 두 개" : "두 묶음 모두 세 개 이상",
        slots: [n, p, q],
        answer: `$${v}$`,
        steps: [
          `어느 세 직선도 한 점에서 만나지 않으므로, 고른 세 직선 가운데 평행한 두 직선이 없으면 세 직선은 세 점에서 만나 삼각형을 하나 만든다. 평행한 두 직선이 있으면 삼각형이 생기지 않는다.`,
          `직선 $${n}$개 가운데 세 개를 고르는 경우는 $${cEq(n, 3)}$가지이다.`,
          `평행한 $${p}$개의 묶음에서 두 개 이상을 고르는 경우는 ${part(p, "이 묶음")}이고, 평행한 $${q}$개의 묶음에서 두 개 이상을 고르는 경우는 ${part(q, "이 묶음")}이다. 세 직선으로 두 묶음에서 두 개씩을 고를 수는 없으므로 두 경우는 겹치지 않는다.`,
          `따라서 삼각형의 개수는 $${all}-${fromP}-${fromQ}=${v}$이다.`,
        ],
      };
    },
    check([n, p, q]) {
      fresh();
      const [N, Pn, Q] = [n, p, q].map(int);
      need(
        Pn >= 2 && Q >= 2 && Pn + Q < N && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      // 직선 i의 방향: 앞의 Pn개는 방향 0, 다음 Q개는 방향 1, 나머지는 저마다 다른 방향
      const dir = (i: number) => (i <= Pn ? 0 : i <= Pn + Q ? 1 : i);
      const all = picks(range(1, N), 3);
      return res(
        count(all, (t) => new Set(t.map(dir)).size === 3),
        [all.length],
      );
    },
  }),
  spec({
    key: "mean-of-two-triples",
    format: "서술형",
    difficulty: "심화중",
    title: "한 수가 나머지 두 수의 평균인 세 수 고르기",
    ability: "reasoning",
    plan: "가장 작은 수와 가장 큰 수를 고르면 평균이 되는 가운데 수는 하나로 정해지므로, 평균이 자연수가 되도록 양 끝을 고르는 경우를 센다. 양 끝의 합이 짝수이려면 둘 다 홀수이거나 둘 다 짝수이다.",
    why: "세 수의 고르기를 양 끝 두 수의 고르기로 바꾸는 판단과, 평균이 자연수가 되는 조건을 홀짝으로 나누는 판단이 필요하다.",
    concepts: [2, 1],
    pre: [SUM_RULE, ROLES],
    prompt: `$@$ 이상 $@$ 이하의 자연수 가운데에서 서로 다른 세 수를 고를 때, 고른 세 수 가운데 한 수가 나머지 두 수의 평균이 되는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "lo 1~9, hi는 lo+7~lo+14(20 이하)",
      when: "홀수와 짝수가 둘 이상씩 있다.",
      branch: "양 끝의 홀짝이 같음(홀수와 짝수의 개수가 다름) / 다름",
      load: "hi 20 이하",
      each: () =>
        spread(
          grid(span(1, 9), span(8, 20)).filter(
            ([lo, hi]) => hi - lo >= 7 && hi - lo <= 14,
          ),
          "mean-of-two-triples",
        ),
      twin: (lo, hi) => {
        const o = span(lo, hi).filter((x) => x % 2).length;
        return [o, hi - lo + 1 - o].sort().join(",");
      },
      same: (lo, hi) => {
        const o = span(lo, hi).filter((x) => x % 2).length;
        return [`mean3:${[o, hi - lo + 1 - o].sort().join(",")}`];
      },
      count: 4,
    }),
    make(lo: number, hi: number) {
      const N = hi - lo + 1;
      const o = span(lo, hi).filter((x) => x % 2).length;
      const e = N - o;
      const [x, y] = [C(o, 2), C(e, 2)];
      const v = x + y;
      const mids = span(lo + 1, hi - 1).map((m) => Math.min(m - lo, hi - m));
      const e1 = o * e;
      const e2 = C(N, 2);
      apart([o, e, x, y, v], [e1, e2]);
      return {
        branch: o === e ? "양 끝의 홀짝이 다름" : "양 끝의 홀짝이 같음",
        slots: [lo, hi],
        answer: `$${v}$`,
        steps: [
          `고른 세 수를 작은 것부터 $a$, $b$, $c$라 하면, 한 수가 나머지 두 수의 평균이 되는 것은 가운데 수 $b$가 $\\dfrac{a+c}{2}$인 경우뿐이다. 가장 작은 수나 가장 큰 수는 다른 두 수의 평균보다 작거나 크기 때문이다.`,
          row(
            `$a$, $c$를 고르면 $b=\\dfrac{a+c}{2}$는 $a$와 $c$ 사이의 수로 하나 정해지므로, 양 끝 $a$, $c$를 고르는 경우를 세면 된다. $b$가 자연수이려면 $a+c$가 짝수, 곧 $a$, $c$가 둘 다 홀수이거나 둘 다 짝수여야 한다. $${lo}$ 이상 $${hi}$ 이하의 자연수 가운데 홀수는 $${o}$개, 짝수는 $${e}$개이다.`,
            `가운데 수가 양 끝 두 수로 정해진다는 것은 밝혔으나 평균이 자연수가 되도록 양 끝의 홀짝을 따지지 않았다.`,
            startOf(
              `가운데 수로 나누는 방법이면, 가운데 수가 $m$일 때 양 끝은 $m$에서 같은 거리만큼 떨어진 두 수이므로 그 거리는 $1$부터 $m-${lo}$와 $${hi}-m$ 가운데 작은 수까지이다.`,
              mids[0],
            ),
            [
              `평균이 자연수가 되려면 양 끝의 홀짝이 달라야 한다고 보아 홀수와 짝수를 하나씩 고르는 $${o}\\times ${e}=${e1}$가지로 셌다.`,
              e1,
            ],
            `${o},${e}`,
          ),
          row(
            `양 끝을 홀수 $${o}$개에서 고르는 경우는 $${cEq(o, 2)}$가지, 짝수 $${e}$개에서 고르는 경우는 $${cEq(e, 2)}$가지이고 두 경우는 겹치지 않으므로 구하는 경우의 수는 $${x}+${y}=${v}$이다.`,
            `양 끝이 둘 다 홀수이거나 둘 다 짝수여야 한다는 것은 밝혔으나 두 경우의 수를 구하여 더하지 않았다.`,
            [
              `가운데 수가 $${lo + 1}$부터 $${hi - 1}$까지일 때 고를 수 있는 거리의 수를 차례로 더하면 $${sumT(mids)}$이다.`,
              v,
            ],
            [
              `양 끝의 홀짝을 따지지 않고 두 수를 고르는 $${cEq(N, 2)}$가지로 구했다.`,
              e2,
            ],
            v,
          ),
          `양 끝이 다르면 고른 세 수도 다르므로 같은 고르기가 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([lo, hi]) {
      fresh();
      const [L, H] = [int(lo), int(hi)];
      need(L >= 1 && H - L >= 6 && H <= 20, "조건이 알맞지 않습니다.");
      const nums = range(L, H);
      const v = count(picks(nums, 3), ([a, b, c]) => a + c === 2 * b);
      const o = nums.filter((x) => x % 2).length;
      return res(v, [o, nums.length - o], [v]);
    },
  }),

  spec({
    key: "triangles-from-points-on-triangle-sides",
    format: "서술형",
    // HC10303 검토: 전체에서 같은 변의 세 점을 빼는 한 단계라 같은 셈인 at-least-two-subjects(심화하)와 맞춘다.
    difficulty: "심화하",
    title: "삼각형의 세 변 위의 점으로 만드는 삼각형",
    ability: "reasoning",
    plan: "점 전체에서 세 점을 고르는 경우에서 한 변 위의 세 점을 고르는 경우를 변마다 뺀다. 서로 다른 변 위의 세 점은 한 직선 위에 있을 수 없음을 밝힌다.",
    why: "한 직선 위의 세 점이 «같은 변 위의 세 점»뿐임을 보이려면, 변을 품지 않는 직선은 둘레와 두 점까지만 만나고 한 변을 품는 직선은 다른 변과 꼭짓점에서만 만난다는 판단이 필요하다.",
    concepts: [5, 2],
    pre: [SUM_RULE, COLLINEAR],
    prompt: `삼각형의 세 변 위에 꼭짓점이 아닌 서로 다른 점이 각각 $@$개, $@$개, $@$개 있다. 이 점들 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number, number]>({
      domain: "변마다 3~6개(합 14 이하)",
      when: "세 변의 점의 수를 작은 것부터 놓는다(차례만 바꾼 것은 같은 문항).",
      branch: "세 변의 점의 수가 모두 다름 / 두 변의 점의 수가 같음",
      load: "점 14개 이하",
      each: () =>
        spread(
          grid(span(3, 6), span(3, 6), span(3, 6)).filter(
            ([a, b, c]) =>
              a <= b && b <= c && a + b + c <= 14 && !(a === b && b === c),
          ),
          "triangles-from-points-on-triangle-sides",
        ),
      twin: (a, b, c) => `${a},${b},${c}`,
      // 전체에서 «한 무리에서만 셋»을 빼는 셈은 at-least-two-subjects(세 권을 고름)와 같다(HC10303 검토 — 공개-84 와 같은 수).
      same: (a, b, c) => [`mix:${[a, b, c].sort().join(",")},3`],
      count: 4,
    }),
    make(a: number, b: number, c: number) {
      const N = a + b + c;
      const all = C(N, 3);
      const lineT = [a, b, c];
      const same = C(a, 3) + C(b, 3) + C(c, 3);
      const v = all - same;
      const pairs = [a, b, c].map((x) => C(x, 2) * (N - x));
      const each = a * b * c;
      // 점이 가장 많은 변의 세 점만 뺀 값. 다른 풀이의 중간값(두 점 · 한 점의 합)과 겹치면 쓰지 않는다.
      const e2 = all - C(c, 3);
      apart([all, v, pairs.reduce((s, x) => s + x, 0)], [C(N + 3, 3), e2]);
      return {
        branch:
          a < b && b < c
            ? "세 변의 점의 수가 모두 다름"
            : "두 변의 점의 수가 같음",
        slots: [a, b, c],
        answer: `$${v}$`,
        steps: [
          `세 점이 한 직선 위에 있지 않으면 삼각형이 하나 정해지고, 한 직선 위에 있으면 삼각형이 되지 않는다. 어느 변도 품지 않는 직선은 삼각형의 둘레와 많아야 두 점에서 만나고, 한 변을 품는 직선은 다른 두 변과 꼭짓점에서만 만난다. 꼭짓점은 고르는 점이 아니므로, 서로 다른 두 변이나 세 변에 걸친 세 점은 한 직선 위에 있지 않다. 따라서 한 직선 위의 세 점은 같은 변 위의 세 점뿐이다.`,
          row(
            `점은 모두 $${sumT(lineT)}$개이므로 세 점을 고르는 경우는 $${cEq(N, 3)}$가지이다.`,
            `전체에서 빼는 방법을 밝혔으나 세 점을 고르는 전체 경우의 수를 구하지 않았다.`,
            startOf(
              `고른 세 점이 놓인 변으로 나누는 방법이면, 한 변에서 두 점과 다른 변에서 한 점을 고르는 경우는 $${cT(a, 2)}\\times ${N - a}+${cT(b, 2)}\\times ${N - b}+${cT(c, 2)}\\times ${N - c}=${sumT(pairs)}$가지이다.`,
              pairs.reduce((s, x) => s + x, 0),
            ),
            [
              `삼각형의 꼭짓점 세 개도 점에 넣어 $${cT(N + 3, 3)}=${C(N + 3, 3)}$가지로 셌다.`,
              C(N + 3, 3),
            ],
            all,
          ),
          row(
            `같은 변 위의 세 점을 고르는 경우는 $${cT(a, 3)}+${cT(b, 3)}+${cT(c, 3)}=${sumT([C(a, 3), C(b, 3), C(c, 3)])}$가지이므로, 삼각형의 개수는 $${all}-${same}=${v}$이다.`,
            `같은 변 위의 세 점을 빼야 한다는 것은 밝혔으나 그 경우의 수를 바르게 구하여 빼지 않았다.`,
            [
              `여기에 세 변에서 한 점씩 고르는 $${a}\\times ${b}\\times ${c}=${each}$가지를 더하면 $${pairs.reduce((s, x) => s + x, 0)}+${each}=${v}$이다.`,
              v,
            ],
            [
              `같은 변 위의 세 점을 점이 $${c}$개인 변에서만 빼어 $${all}-${cT(c, 3)}=${all}-${C(c, 3)}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `고른 세 점이 다르면 삼각형도 다르므로 같은 삼각형이 두 번 세어지지 않는다.`,
          `따라서 삼각형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      fresh();
      const [A, B, Cc] = [a, b, c].map(int);
      need(
        A >= 2 &&
          B >= 2 &&
          Cc >= 2 &&
          A <= 11 &&
          B <= 11 &&
          Cc <= 11 &&
          A + B + Cc <= 15,
        "조건이 알맞지 않습니다.",
      );
      // 꼭짓점이 (0,0), (12,0), (0,12)인 삼각형의 세 변 위에 점을 놓는다.
      const dots = [
        ...range(1, A).map((i) => [i, 0]),
        ...range(1, B).map((j) => [12 - j, j]),
        ...range(1, Cc).map((k) => [0, k]),
      ];
      const all = picks(dots, 3);
      return res(
        count(all, ([p, q, r]) => !straight(p, q, r)),
        [all.length],
        [count(all, ([p, q, r]) => !straight(p, q, r))],
      );
    },
  }),

  /* ── 심화상 ── */
  spec({
    key: "quadrilaterals-from-points-on-triangle-sides",
    format: "서술형",
    difficulty: "심화상",
    title: "삼각형의 세 변 위의 점으로 만드는 사각형",
    ability: "problem_solving",
    plan: "네 점 가운데 세 점이 한 변 위에 있으면 사각형이 되지 않으므로, 한 변에서 고르는 점을 두 개 이하로 하여 «두 변에서 두 점씩»과 «한 변에서 두 점, 나머지 두 변에서 한 점씩»으로 나누어 센다.",
    why: "네 점이 사각형이 되는 조건을 «한 변에서 많아야 두 점»으로 바꾸고, 네 점을 세 변에 나누는 방법을 빠짐없이 두 갈래로 나누어 갈래마다 변을 고르는 경우까지 세어야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `삼각형의 세 변 위에 꼭짓점이 아닌 서로 다른 점이 각각 $@$개, $@$개, $@$개 있다. 이 점들 가운데 네 점을 꼭짓점으로 하는 사각형의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number, number]>({
      domain: "변마다 2~5개(합 12 이하)",
      when: "세 변의 점의 수를 작은 것부터 놓는다(차례만 바꾼 것은 같은 문항). 세 변의 점의 수가 모두 같지 않다.",
      branch: "점이 두 개뿐인 변이 있음 / 모든 변에 점이 세 개 이상",
      load: "점 12개 이하",
      each: () =>
        spread(
          grid(span(2, 5), span(2, 5), span(2, 5)).filter(
            ([a, b, c]) =>
              a <= b && b <= c && a + b + c <= 12 && !(a === b && b === c),
          ),
          "quadrilaterals-from-points-on-triangle-sides",
        ),
      twin: (a, b, c) => `${a},${b},${c}`,
      same: (a, b, c) => [`side4:${a},${b},${c}`],
      count: 4,
    }),
    make(a: number, b: number, c: number) {
      const N = a + b + c;
      const [x, y, z] = [C(a, 2), C(b, 2), C(c, 2)];
      const twoTwo = [x * y, y * z, z * x];
      const s1 = twoTwo.reduce((s, t) => s + t, 0);
      const twoOne = [x * b * c, a * y * c, a * b * z];
      const s2 = twoOne.reduce((s, t) => s + t, 0);
      const v = s1 + s2;
      const four = (k: number) => (k >= 4 ? C(k, 4) : 0);
      const three = (k: number) => (k >= 3 ? C(k, 3) : 0);
      const bad4 = [a, b, c].map(four);
      const bad3 = [a, b, c].map((k) => three(k) * (N - k));
      const all = C(N, 4);
      const e1 = P(a, 2) * P(b, 2) + P(b, 2) * P(c, 2) + P(c, 2) * P(a, 2);
      const e2 = s1 + twoOne[0];
      const sum4 = bad4.reduce((s, t) => s + t, 0);
      const sum3 = bad3.reduce((s, t) => s + t, 0);
      apart([s1, v, all], [e1, e2]);
      return {
        branch:
          a === 2 ? "점이 두 개뿐인 변이 있음" : "모든 변에 점이 세 개 이상",
        slots: [a, b, c],
        answer: `$${v}$`,
        steps: [
          `어느 변도 품지 않는 직선은 삼각형의 둘레와 많아야 두 점에서 만나고, 한 변을 품는 직선은 다른 두 변과 꼭짓점에서만 만난다. 꼭짓점은 고르는 점이 아니므로, 서로 다른 변에 걸친 세 점은 한 직선 위에 있지 않고 한 직선 위에 있는 세 점은 같은 변 위의 세 점뿐이다. 따라서 고른 네 점 가운데 어느 세 점도 한 변 위에 있지 않으면, 네 점을 삼각형의 둘레를 따라 차례로 이어 사각형이 하나 정해진다. 그러므로 한 변에서 고르는 점은 많아야 두 개이고, 네 점을 세 변에 나누는 방법은 «두 변에서 두 점씩»과 «한 변에서 두 점, 나머지 두 변에서 한 점씩» 두 갈래이다.`,
          row(
            `세 변의 점이 $${a}$개, $${b}$개, $${c}$개인 변에서 두 점을 고르는 경우는 차례로 $${cW(a, 2)}$, $${cW(b, 2)}$, $${cW(c, 2)}$가지이다. 두 변에서 두 점씩 고르는 경우는 두 변을 고르는 세 가지마다 곱하여 $${x}\\times ${y}+${y}\\times ${z}+${z}\\times ${x}=${s1}$가지이다.`,
            `한 변에서 많아야 두 점을 고른다는 것은 밝혔으나 두 변에서 두 점씩 고르는 경우를 빠짐없이 세지 않았다.`,
            startOf(
              `전체에서 빼는 방법이면, 네 점을 고르는 전체 경우는 $${cEq(N, 4)}$가지이다.`,
              all,
            ),
            [
              `두 점을 고르는 차례까지 구별해 $${pT(a, 2)}\\times ${pT(b, 2)}+${pT(b, 2)}\\times ${pT(c, 2)}+${pT(c, 2)}\\times ${pT(a, 2)}=${e1}$가지로 셌다.`,
              e1,
            ],
            s1,
          ),
          row(
            `한 변에서 두 점, 나머지 두 변에서 한 점씩 고르는 경우는 두 점을 고르는 변이 어느 것인지에 따라 $${x}\\times ${b}\\times ${c}+${a}\\times ${y}\\times ${c}+${a}\\times ${b}\\times ${z}=${s2}$가지이므로, 사각형의 개수는 $${s1}+${s2}=${v}$이다.`,
            `두 갈래를 모두 밝혔으나 둘째 갈래를 빠짐없이 세지 않았거나 두 갈래를 더하지 않았다.`,
            [
              sum4
                ? `그 가운데 한 변 위의 네 점을 고르는 $${sumT(bad4)}$가지와, 한 변 위의 세 점과 다른 변의 한 점을 고르는 $${sumT(bad3)}$가지는 사각형이 되지 않으므로 빼면 $${all}-${sum4}-${sum3}=${v}$이다.`
                : `한 변 위에 네 점이 있을 수는 없고, 한 변 위의 세 점과 다른 변의 한 점을 고르는 $${sumT(bad3)}$가지는 사각형이 되지 않으므로 빼면 $${all}-${sum3}=${v}$이다.`,
              v,
            ],
            [
              `둘째 갈래에서 두 점을 고르는 변을 점이 $${a}$개인 변 하나로만 보아 $${s1}+${twoOne[0]}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `고른 네 점이 다르면 사각형도 다르므로 같은 사각형이 두 번 세어지지 않는다.`,
          `따라서 사각형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      fresh();
      const [A, B, Cc] = [a, b, c].map(int);
      need(
        A >= 2 &&
          B >= 2 &&
          Cc >= 2 &&
          A <= 11 &&
          B <= 11 &&
          Cc <= 11 &&
          A + B + Cc <= 13,
        "조건이 알맞지 않습니다.",
      );
      // 꼭짓점이 (0,0), (12,0), (0,12)인 삼각형의 세 변 위에 점을 놓는다.
      const dots = [
        ...range(1, A).map((i) => [i, 0]),
        ...range(1, B).map((j) => [12 - j, j]),
        ...range(1, Cc).map((k) => [0, k]),
      ];
      const ok = picks(dots, 4).filter(
        (t) => !picks(t, 3).some(([p, q, r]) => straight(p, q, r)),
      );
      // 두 변에서 두 점씩: 네 점이 놓인 변이 둘뿐인 것
      const sideOf = (d: number[]) => (d[1] === 0 ? 0 : d[0] === 0 ? 2 : 1);
      const twoSides = count(ok, (t) => new Set(t.map(sideOf)).size === 2);
      return res(ok.length, [twoSides], [ok.length]);
    },
  }),
  spec({
    key: "couples-by-gender",
    format: "객관식",
    difficulty: "심화상",
    title: "부부 가운데에서 남자와 여자를 뽑을 때 함께 뽑히는 부부의 수",
    ability: "problem_solving",
    plan: "남자를 먼저 뽑으면 그 아내는 여자의 후보에서 빠진다. 함께 뽑힌 부부가 적어도 한 쌍이면 전체에서 함께 뽑힌 부부가 없는 경우를 빼고, 꼭 한 쌍이면 그 부부를 먼저 정하고 나머지에 «없음»을 쓴다.",
    why: "남자를 고른 뒤 여자의 후보가 줄어든다는 판단에 더해, «적어도 한 쌍»은 한 쌍을 정한 뒤 나머지를 아무렇게나 뽑으면 여러 번 세어지므로 반대쪽을 빼는 판단이, «꼭 한 쌍»은 «한 쌍을 정하고 나머지에는 함께 뽑힌 부부가 없게»로 바꾸는 판단이 필요하다.",
    concepts: [2, 1],
    pre: [PRODUCT_RULE, ROLES],
    prompt: [
      `부부 $@$쌍 가운데에서 남자 $@$명과 여자 $@$명을 뽑을 때, 함께 뽑히는 부부가 적어도 한 쌍인 경우의 수는?`,
      `부부 $@$쌍 가운데에서 남자 $@$명과 여자 $@$명을 뽑을 때, 함께 뽑히는 부부가 꼭 한 쌍인 경우의 수는?`,
    ],
    args: [],
    more: more<[boolean, number, number, number, At]>({
      domain: "부부 4~8쌍, 남자 2~4명, 여자 2~4명",
      when: "함께 뽑히지 않게 고를 수 있다(남자 + 여자 ≤ 쌍의 수, 꼭 한 쌍이면 남자 + 여자 - 1 ≤ 쌍의 수). «없음»만 묻는 갈래는 두 단계 곱뿐이라 심화상에 못 미쳐 «적어도 한 쌍»으로 바꾸었다(HC10303 검토). 조건을 «함께 뽑히는 부부가 없다»로 잘못 읽은 값이 정답과 같은 조건은 쓰지 않는다.",
      branch:
        "함께 뽑히는 부부가 적어도 한 쌍 / 꼭 한 쌍 — 적어도 한 쌍은 전체에서 «없음»을 빼고, 꼭 한 쌍은 그 부부를 정한 뒤 나머지에 «없음»을 쓴다",
      load: "부부 8쌍 이하",
      each: () =>
        withAt(
          grid([false, true], span(4, 8), span(2, 4), span(2, 4)).filter(
            ([one, k, p, q]) =>
              p >= q &&
              (one ? p + q - 1 < k : p + q < k) &&
              // 잘못 읽은 값(«없음», «꼭 한 쌍» · «적어도 한 쌍»을 서로 바꿈)이 정답과 같으면 쓰지 않는다.
              ![
                C(k, p) * C(k - p, q),
                one
                  ? C(k, p) * C(k, q) - C(k, p) * C(k - p, q)
                  : k * C(k - 1, p - 1) * C(k - p, q - 1),
              ].includes(
                one
                  ? k * C(k - 1, p - 1) * C(k - p, q - 1)
                  : C(k, p) * C(k, q) - C(k, p) * C(k - p, q),
              ),
          ),
          "couples-by-gender",
        ) as [boolean, number, number, number, At][],
      twin: (one, k, p, q) => `${one},${k},${[p, q].sort().join(",")}`,
      same: (one, k, p, q) => [`couple:${one},${k},${[p, q].sort().join(",")}`],
      count: 8,
    }),
    make(one: boolean, k: number, p: number, q: number, at: At) {
      const none = C(k, p) * C(k - p, q);
      const free = C(k, p) * C(k, q);
      const exact = k * C(k - 1, p - 1) * C(k - p, q - 1);
      const v = one ? exact : free - none;
      const slips: [number, string][] = one
        ? [
            [
              k * C(k - 1, p - 1) * C(k - 1, q - 1),
              `함께 뽑히는 부부 한 쌍을 정한 뒤 나머지 남자와 여자를 아무렇게나 뽑아 $${k}\\times ${C(k - 1, p - 1)}\\times ${C(k - 1, q - 1)}=${k * C(k - 1, p - 1) * C(k - 1, q - 1)}$로 구했다. 이렇게 하면 함께 뽑힌 부부가 두 쌍 이상인 경우가 들고 여러 번 세어진다.`,
            ],
            [
              free - none,
              `함께 뽑히는 부부가 적어도 한 쌍인 경우를 구해 $${free}-${none}=${free - none}$으로 구했다.`,
            ],
            [
              C(k - 1, p - 1) * C(k - p, q - 1),
              `함께 뽑히는 부부를 고르는 $${k}$가지를 곱하지 않아 $${C(k - 1, p - 1)}\\times ${C(k - p, q - 1)}=${C(k - 1, p - 1) * C(k - p, q - 1)}$로 구했다.`,
            ],
            [
              k * C(k - 1, p - 1) * C(k - p + 1, q - 1),
              `함께 뽑힌 부부를 정한 뒤 여자를 뽑을 때 다른 남자의 아내만 빼고 그 부부의 아내도 다시 후보에 넣어 $${k}\\times ${C(k - 1, p - 1)}\\times ${C(k - p + 1, q - 1)}=${k * C(k - 1, p - 1) * C(k - p + 1, q - 1)}$로 구했다.`,
            ],
            [
              none,
              `함께 뽑히는 부부가 없는 경우를 구해 $${C(k, p)}\\times ${C(k - p, q)}=${none}$으로 구했다.`,
            ],
            [
              k * none,
              `함께 뽑히는 부부를 고르는 $${k}$가지에 함께 뽑히는 부부가 없는 경우를 곱해 $${k}\\times ${none}=${k * none}$으로 구했다.`,
            ],
          ]
        : [
            [
              free,
              `함께 뽑히는 부부가 있는지를 생각하지 않고 $${C(k, p)}\\times ${C(k, q)}=${free}$로 구했다.`,
            ],
            [
              none,
              `함께 뽑히는 부부가 없는 경우를 구해 $${C(k, p)}\\times ${C(k - p, q)}=${none}$으로 구했다.`,
            ],
            [
              exact,
              `함께 뽑히는 부부가 꼭 한 쌍인 경우만 세어 $${k}\\times ${C(k - 1, p - 1)}\\times ${C(k - p, q - 1)}=${exact}$로 구했다.`,
            ],
            [
              k * C(k - 1, p - 1) * C(k - 1, q - 1),
              `함께 뽑히는 부부 한 쌍을 정한 뒤 나머지 남자와 여자를 아무렇게나 뽑아 $${k}\\times ${C(k - 1, p - 1)}\\times ${C(k - 1, q - 1)}=${k * C(k - 1, p - 1) * C(k - 1, q - 1)}$로 구했다. 이렇게 하면 함께 뽑힌 부부가 두 쌍 이상인 경우가 여러 번 세어진다.`,
            ],
            [
              free - C(k, p) * C(k - 1, q),
              `함께 뽑히는 부부가 없는 경우를 셀 때 뽑힌 남자의 아내를 한 명만 후보에서 빼어 $${free}-${C(k, p)}\\times ${C(k - 1, q)}=${free - C(k, p) * C(k - 1, q)}$로 구했다.`,
            ],
            [
              free - C(k, p) - C(k - p, q),
              `함께 뽑히는 부부가 없는 경우를 곱의 법칙 대신 합의 법칙으로 세어 $${free}-(${C(k, p)}+${C(k - p, q)})=${free - C(k, p) - C(k - p, q)}$로 구했다.`,
            ],
          ];
      return {
        form: one ? 1 : 0,
        branch: one ? "꼭 한 쌍" : "적어도 한 쌍",
        slots: [k, p, q],
        answer: `$${v}$`,
        steps: one
          ? [
              `먼저 함께 뽑힐 부부 한 쌍을 고르는 경우는 $${k}$가지이다. 이 부부의 남편과 아내는 뽑힌 것으로 정해 둔다.`,
              `나머지 부부 $${k - 1}$쌍에서는 함께 뽑히는 부부가 없어야 한다. 남자 $${p - 1}$명을 $${k - 1}$쌍의 남편 가운데에서 뽑는 경우는 $${cW(k - 1, p - 1)}$가지이다.`,
              `여자 $${q - 1}$명은 정한 부부와 뽑힌 남자의 부부를 뺀 $${k - p}$쌍의 아내 가운데에서 뽑아야 하므로 $${cW(k - p, q - 1)}$가지이다.`,
              `곱의 법칙에 의하여 구하는 경우의 수는 $${k}\\times ${C(k - 1, p - 1)}\\times ${C(k - p, q - 1)}=${v}$이다.`,
            ]
          : [
              `함께 뽑히는 부부 한 쌍을 정한 뒤 나머지를 아무렇게나 뽑으면 두 쌍 이상인 경우가 여러 번 세어지므로, 뽑는 모든 경우에서 함께 뽑히는 부부가 없는 경우를 뺀다.`,
              `남자 $${p}$명과 여자 $${q}$명을 뽑는 모든 경우는 $${C(k, p)}\\times ${C(k, q)}=${free}$가지이다.`,
              `함께 뽑히는 부부가 없으려면 남자 $${p}$명을 먼저 뽑고, 뽑힌 남자의 아내 $${p}$명을 뺀 나머지 $${k - p}$쌍의 아내 가운데에서 여자 $${q}$명을 뽑아야 하므로 $${C(k, p)}\\times ${C(k - p, q)}=${none}$가지이다.`,
              `따라서 구하는 경우의 수는 $${free}-${none}=${v}$이다.`,
            ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([k, p, q], form) {
      fresh();
      const [K, Pn, Q] = [k, p, q].map(int);
      need(K <= 8 && Pn <= K && Q <= K, "조건이 알맞지 않습니다.");
      // 남편 i와 아내 i가 부부이다.
      // 꼭 한 쌍이면 함께 뽑힌 부부가 1쌍, 적어도 한 쌍이면 1쌍 이상
      const ok = (c: number) => (form === 1 ? c === 1 : c >= 1);
      const men = picks(range(1, K), Pn);
      const women = picks(range(1, K), Q);
      let v = 0;
      let none = 0;
      for (const m of men)
        for (const w of women) {
          const c = count(w, (x) => m.includes(x));
          if (ok(c)) v++;
          if (c === 0) none++;
        }
      // 함께 뽑힐 부부를 정한 뒤 남은 남편에서 남자를 뽑는 수(꼭 한 쌍) 또는 함께 뽑힌 부부가 없는 수(적어도 한 쌍)
      return res(v, [
        form === 1 ? picks(range(1, K - 1), Pn - 1).length : none,
      ]);
    },
  }),
  spec({
    key: "pair-product-multiple-of-two-primes",
    format: "단답형",
    difficulty: "심화상",
    title: "두 수의 곱이 서로 다른 두 소수의 곱의 배수인 경우",
    ability: "problem_solving",
    plan: "곱이 배수가 아닌 경우는 «두 수가 모두 첫째 소수의 배수가 아님» 또는 «두 수가 모두 둘째 소수의 배수가 아님»이다. 두 경우를 더하고 겹치는 경우를 한 번 빼어 전체에서 뺀다.",
    why: "곱이 소수의 배수가 아닌 조건을 «두 수 모두 그 소수의 배수가 아님»으로 바꾸고, 두 소수의 조건이 겹치는 경우를 빼고 더하는 판단이 필요하다.",
    concepts: [2, 1],
    pre: [SUM_RULE, MULTIPLE],
    prompt: `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 두 수를 고를 때, 고른 두 수의 곱이 $@$의 배수인 경우의 수를 구하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "1~N(10~20), 곱이 6 · 10 · 15의 배수",
      when: "두 소수의 배수가 모두 둘 이상이다.",
      branch: "6의 배수 / 10 또는 15의 배수",
      load: "N 20 이하",
      each: () =>
        spread(
          grid(span(10, 20), [6, 10, 15]),
          "pair-product-multiple-of-two-primes",
        ),
      test: (N, m) =>
        (m === 15 && N < 15) || (m === 10 && N < 12) ? "배수가 모자람" : false,
      twin: (N, m) => `${N},${m}`,
      same: (N, m) => [`pq:${N},${m}`],
      count: 4,
    }),
    make(N: number, m: number) {
      const [p, q] = m === 6 ? [2, 3] : m === 10 ? [2, 5] : [3, 5];
      const notP = N - Math.floor(N / p);
      const notQ = N - Math.floor(N / q);
      const notPQ =
        N - Math.floor(N / p) - Math.floor(N / q) + Math.floor(N / m);
      const all = C(N, 2);
      const [x, y, z] = [C(notP, 2), C(notQ, 2), C(notPQ, 2)];
      const bad = x + y - z;
      const v = all - bad;
      return {
        branch: m === 6 ? "6의 배수" : "10 또는 15의 배수",
        slots: [N, m],
        answer: `$${v}$`,
        steps: [
          `$${m}=${p}\\times ${q}$이고 $${p}$, $${q}$는 소수이므로 두 수의 곱이 $${m}$의 배수가 아닌 것은 곱이 $${p}$의 배수가 아니거나 $${q}$의 배수가 아닌 경우이다. 곱이 소수 $${p}$의 배수가 아니려면 두 수가 모두 $${p}$의 배수가 아니어야 한다($${q}$도 같다).`,
          `$1$부터 $${N}$까지의 자연수 가운데 $${p}$의 배수가 아닌 수는 $${notP}$개, $${q}$의 배수가 아닌 수는 $${notQ}$개, $${p}$의 배수도 $${q}$의 배수도 아닌 수는 $${notPQ}$개이다.`,
          `두 수가 모두 $${p}$의 배수가 아닌 경우는 $${cEq(notP, 2)}$가지, 모두 $${q}$의 배수가 아닌 경우는 $${cEq(notQ, 2)}$가지이고, 두 조건을 함께 만족하는 경우 $${cEq(notPQ, 2)}$가지가 두 번 세어졌으므로 곱이 $${m}$의 배수가 아닌 경우는 $${x}+${y}-${z}=${bad}$가지이다.`,
          `두 수를 고르는 전체 경우는 $${cEq(N, 2)}$가지이므로 구하는 경우의 수는 $${all}-${bad}=${v}$이다.`,
        ],
      };
    },
    check([N, m]) {
      fresh();
      const [n, M] = [int(N), int(m)];
      need(n <= 20 && [6, 10, 15].includes(M), "조건이 알맞지 않습니다.");
      const all = picks(range(1, n), 2);
      return res(
        count(all, ([a, b]) => (a * b) % M === 0),
        [all.length],
      );
    },
  }),
  spec({
    key: "triangles-containing-center",
    format: "서술형",
    difficulty: "심화상",
    title: "정다각형의 꼭짓점으로 만든 삼각형 가운데 중심을 내부에 포함하는 것",
    ability: "problem_solving",
    plan: "중심을 내부에 포함하지 않는 삼각형은 세 꼭짓점이 한 반원 안에 있는 것이다. 이런 삼각형마다 원을 따라 가장 먼저 오는 꼭짓점을 정해 세고 전체에서 뺀다.",
    why: "«중심을 포함하지 않는다»를 «세 꼭짓점이 반원 안에 있다»로 바꾸는 판단과, 그런 삼각형을 한 번씩만 세는 기준 꼭짓점을 정하는 판단이 필요하다.",
    concepts: [5, 2],
    pre: [INSCRIBED, DIAGONAL],
    prompt: `원에 내접하는 정$@$각형의 꼭짓점 가운데 세 점을 꼭짓점으로 하는 삼각형 가운데, 원의 중심을 내부에 포함하는 것의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number]>({
      domain: "꼭짓점이 홀수인 정7~17각형",
      when: "꼭짓점이 홀수여서 지름의 양 끝이 되는 두 꼭짓점이 없다(중심이 변 위에 놓이는 삼각형이 없다).",
      branch: "꼭짓점을 4로 나눈 나머지가 1 / 3",
      load: "17각형 이하",
      each: () =>
        spread(
          [7, 9, 11, 13, 15, 17].map((n) => [n] as [number]),
          "triangles-containing-center",
        ),
      twin: (n) => `${n}`,
      same: (n) => [`center:${n}`],
      count: 4,
    }),
    make(n: number) {
      const m = (n - 1) / 2;
      const all = C(n, 3);
      const out = n * C(m, 2);
      const v = all - out;
      // 중심을 품는 삼각형을 직접 세는 풀이: 꼭짓점마다 1+2+…+m 가지, 한 삼각형이 세 번 세어진다.
      const per = C(m + 1, 2);
      const e1 = n * C(m - 1, 2);
      const e2 = n * C(n - 1, 2) - out;
      apart([all, out, v, per, n * per], [e1, e2]);
      return {
        branch:
          n % 4 === 1
            ? "꼭짓점을 4로 나눈 나머지가 1"
            : "꼭짓점을 4로 나눈 나머지가 3",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `꼭짓점이 $${n}$개로 홀수이므로 지름의 양 끝이 되는 두 꼭짓점은 없고, 중심이 삼각형의 변 위에 놓이는 경우는 없다. 따라서 삼각형은 중심을 내부에 포함하거나 포함하지 않는다.`,
          row(
            `중심을 내부에 포함하지 않는 삼각형은 세 꼭짓점이 한 반원 안에 있는 삼각형이다. 이런 삼각형마다 시계 반대 방향으로 가장 먼저 오는 꼭짓점을 기준 꼭짓점으로 정하면, 나머지 두 꼭짓점은 기준 꼭짓점 다음의 $${m}$개 꼭짓점 가운데에 있다. 기준 꼭짓점은 $${n}$가지이므로 이런 삼각형은 $${n}\\times ${cT(m, 2)}=${n}\\times ${C(m, 2)}=${out}$개이다.`,
            `중심을 포함하지 않는 삼각형이 세 꼭짓점이 한 반원 안에 있는 삼각형이라는 것은 밝혔으나 그런 삼각형을 세지 않았다.`,
            startOf(
              `기준 꼭짓점을 시계 방향으로 가장 먼저 오는 꼭짓점으로 정해도, 나머지 두 꼭짓점은 기준 꼭짓점에서 시계 방향으로 $${m}$개 가운데에 있어 $${n}\\times ${C(m, 2)}=${out}$개이다. 중심을 포함하는 삼각형을 직접 세는 방법이면, 꼭짓점 하나를 정하고 시계 방향으로 그다음 꼭짓점을 $i$번째($1\\leq i\\leq ${m}$) 꼭짓점으로 고를 때, 나머지 한 꼭짓점은 세 꼭짓점 사이의 세 호가 모두 반원보다 작게 되는 $i$가지이다. 그다음 꼭짓점이 $${m}$번째보다 멀면 그 사이의 호가 반원보다 커서 중심을 포함하지 않으므로, 꼭짓점 하나마다 $${range(1, m).join("+")}=${per}$가지이다.`,
              per,
            ),
            [
              `반원 안의 꼭짓점에서 반원의 끝 꼭짓점을 빠뜨려 $${m - 1}$개로 보아 $${n}\\times ${cT(m - 1, 2)}=${e1}$개로 셌다.`,
              e1,
            ],
            out,
          ),
          row(
            `세 꼭짓점을 고르는 전체 삼각형은 $${cEq(n, 3)}$개이므로 중심을 내부에 포함하는 삼각형은 $${all}-${out}=${v}$개이다.`,
            `전체에서 빼야 한다는 것은 밝혔으나 전체 삼각형의 수를 구하지 않았다.`,
            [
              `전체 삼각형을 꼭짓점 하나를 정해 세면 $${n}\\times ${cT(n - 1, 2)}=${n * C(n - 1, 2)}$인데 한 삼각형이 꼭짓점마다 세 번 세어지므로 $${n * C(n - 1, 2)}\\div 3=${all}$개이고, $${all}-${out}=${v}$이다. 직접 세는 방법이면 한 삼각형이 세 꼭짓점에서 한 번씩 세 번 세어지므로 $${n}\\times ${per}\\div 3=${v}$이다.`,
              v,
            ],
            [
              `전체 삼각형을 $${n}\\times ${cT(n - 1, 2)}=${n * C(n - 1, 2)}$개로 세고 세 번 세어진 것을 나누지 않아 $${n * C(n - 1, 2)}-${out}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `세 꼭짓점이 다르면 삼각형도 다르므로 같은 삼각형이 두 번 세어지지 않는다.`,
          `따라서 중심을 내부에 포함하는 삼각형은 $${v}$개이다.`,
        ],
      };
    },
    check([n]) {
      fresh();
      const N = int(n);
      need(N >= 5 && N <= 17, "조건이 알맞지 않습니다.");
      const dots = range(0, N - 1).map((i) => [
        Math.cos((2 * Math.PI * i) / N),
        Math.sin((2 * Math.PI * i) / N),
      ]);
      const side = (a: number[], b: number[]) =>
        Math.sign(a[0] * b[1] - a[1] * b[0]);
      const inside = ([i, j, l]: number[]) => {
        const [a, b, c] = [dots[i], dots[j], dots[l]];
        const sub = (u: number[], w: number[]) => [u[0] - w[0], u[1] - w[1]];
        const s1 = side(sub(b, a), sub([0, 0], a));
        const s2 = side(sub(c, b), sub([0, 0], b));
        const s3 = side(sub(a, c), sub([0, 0], c));
        return s1 !== 0 && s1 === s2 && s2 === s3;
      };
      const all = picks(range(0, N - 1), 3);
      const v = count(all, inside);
      return res(v, [all.length - v], [v]);
    },
  }),
];

/** «C(n, r+a) = C(n, 2r-b)»를 만족시키는 자연수 r(작은 것부터) */
function solveSym(n: number, a: number, b: number): number[] {
  return range(1, n + 6).filter((r) => {
    const [x, y] = [r + a, 2 * r - b];
    return x >= 0 && x <= n && y >= 0 && y <= n && C(n, x) === C(n, y);
  });
}
