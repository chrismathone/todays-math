/**
 * HC10303 조합 — 확장 판의 새 구조 셋째 묶음(경우의 수 단원 3,000 계획, 2026-12-24).
 *
 * 공개한 30유형 · 첫 묶음 18(`x303extra.ts`) · 둘째 묶음 12(`x303fill.ts`)와 결정적인 판단이 다른 것만 둔다.
 * - 줄지어 놓인 점: 가로 · 세로뿐 아니라 비스듬한 방향마다 점이 셋 이상 놓인 줄을 찾는다(그림 읽기).
 * - 원과 직선의 교점: 짝의 종류(원끼리 · 원과 직선 · 직선끼리)마다 생기는 교점의 수가 다르다.
 * - 서로 다른 줄의 칸: 가로줄과 세로줄을 따로 고른 뒤 짝 짓는다(고른 뒤 늘어놓기).
 * - 두 가지로 나뉜 표: 학년과 성별, 두 조건이 함께 어긋나는 경우가 두 번 빠진다.
 * - 순열의 수와 조합의 수: ${}_{n}\mathrm{P}_{r}={}_{n}\mathrm{C}_{r}\times r!$ 로 r 부터 정한다.
 *
 * 검산은 발문의 수만 읽어 모든 경우를 늘어놓아 센다(공식을 쓰지 않는다).
 * 쓰지 않는 것: 조 나누기(HC10304), 같은 것이 있는 순열의 공식, 중복조합, 이항정리, 확률, 여사건이라는 말,
 * 도형의 방정식(공통수학2). 사람은 A, B, D로 부른다.
 */
import { res } from "../check";
import { seat } from "../more";
import { more, spec, type HighSpec } from "../spec";
import {
  count,
  fresh,
  gcd,
  int,
  need,
  picks,
  range,
  tuples,
} from "./counting/check";
import {
  C,
  P,
  cEq,
  cT,
  fact,
  factEq,
  placed,
  row,
  type At,
} from "./counting/kit";
import {
  COLLINEAR,
  FACTORIAL,
  OVERLAP,
  PERMUTATION,
  PRODUCT_RULE,
  SUM_RULE,
} from "./counting/names";
import { span, spread } from "./grid";

/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다(`x303fill.ts`와 같음). */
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
/** 잘못된 풀이의 값이 정답과 같으면 그 조건을 쓰지 않는다. */
const strict = (v: number, slips: readonly (readonly [number, string])[]) =>
  slips.filter(([x]) => x !== v);
/** `식=값`. 식이 값과 같은 글이면 값만 쓴다. */
const eqT = (expr: string, v: number) =>
  expr === `${v}` ? `${v}` : `${expr}=${v}`;

/* ── 줄지어 놓인 점 ───────────────────────────────────────────────────── */

/**
 * 가로 a개 · 세로 b개씩 놓인 점에서, 오른쪽으로 p칸 · 위로 q칸씩 옮겨 가는 비스듬한 방향마다 점이 셋 이상인 줄의
 * 점의 개수. 아래로 q칸씩 옮겨 가는 방향은 위아래를 뒤집은 것이라 같다. (p, q)는 서로소이고 2p ≤ a-1, 2q ≤ b-1.
 */
function latticeSlants(a: number, b: number) {
  const out: { p: number; q: number; lens: number[] }[] = [];
  for (let q = 1; 2 * q <= b - 1; q++)
    for (let p = 1; 2 * p <= a - 1; p++) {
      if (gcd(p, q) !== 1) continue;
      const lens: number[] = [];
      for (let x = 0; x < a; x++)
        for (let y = 0; y < b; y++) {
          if (x - p >= 0 && y - q >= 0) continue;
          let k = 0;
          for (let u = x, w = y; u < a && w < b; u += p, w += q) k++;
          if (k >= 3) lens.push(k);
        }
      out.push({ p, q, lens: lens.sort((s, t) => t - s) });
    }
  return out;
}
/** 줄의 점의 개수 목록을 «점이 k개인 줄 c개» 묶음으로 */
const lenGroups = (lens: readonly number[]) =>
  [...new Set(lens)].map(
    (k) => [k, lens.filter((x) => x === k).length] as [number, number],
  );
/** «점이 5개인 줄 1개, 4개인 줄 2개와 3개인 줄 2개» */
function lenList(lens: readonly number[]) {
  const parts = lenGroups(lens).map(
    ([k, c], i) => `${i === 0 ? "점이 " : ""}$${k}$개인 줄 $${c}$개`,
  );
  return parts.length === 1
    ? parts[0]
    : `${parts.slice(0, -1).join(", ")}와 ${parts[parts.length - 1]}`;
}
/** 줄 위에서 세 점을 고르는 수의 합과 그 식 */
function onRows(lens: readonly number[]) {
  const gs = lenGroups(lens);
  const total = gs.reduce((s, [k, c]) => s + c * C(k, 3), 0);
  const tex = gs
    .map(([k, c]) => `${c === 1 ? "" : `${c}\\times `}${cT(k, 3)}`)
    .join("+");
  const mid = gs
    .map(([k, c]) => `${c === 1 ? "" : `${c}\\times `}${C(k, 3)}`)
    .join("+");
  return { total, text: `${tex}=${eqT(mid, total)}` };
}
const LATTICE: [number, number][] = [
  [5, 3],
  [6, 3],
  [5, 4],
  [6, 4],
  [7, 3],
  [8, 3],
  [7, 4],
  [5, 5],
  [6, 5],
  [9, 3],
  [10, 3],
  [8, 4],
  [11, 3],
];

/* ── 두 가지로 나뉜 표 ─────────────────────────────────────────────────── */

const cOr0 = (n: number, r: number) => (n < r ? 0 : C(n, r));
/** 학년과 성별로 나뉜 동아리. 넷째 칸까지의 이름 */
const CELLS = [
  "$1$학년 남학생",
  "$1$학년 여학생",
  "$2$학년 남학생",
  "$2$학년 여학생",
] as const;
function tables() {
  const out: [number, number, number, number, number, number][] = [];
  for (const a of span(1, 6))
    for (const b of span(1, 6))
      for (const c of span(1, 6))
        for (const d of span(1, 6)) {
          const T = a + b + c + d;
          if (T > 13) continue;
          for (const r of [3, 4]) {
            if ([a + b, c + d, a + c, b + d].some((x) => x < r)) continue;
            if ([a, b, c, d].some((x) => x >= r)) out.push([0, a, b, c, d, r]);
            if (a >= r || c >= r) out.push([1, a, b, c, d, r]);
          }
          if ([a, b, c, d].every((x) => x >= 2)) out.push([2, a, b, c, d, 4]);
        }
  return out;
}

export const x303Fill2: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "permutation-over-combination",
    format: "단답형",
    difficulty: "기본",
    title: "순열의 수와 조합의 수가 주어질 때 n과 r 구하기",
    ability: "understanding",
    plan: "순열의 수는 조합의 수에 고른 것을 늘어놓는 r!을 곱한 것이므로 두 수의 몫으로 r을 정하고, 순열의 수로 n을 정한다.",
    why: "순열의 수와 조합의 수의 관계 ${}_{n}\\mathrm{P}_{r}=r!\\times {}_{n}\\mathrm{C}_{r}$로 r부터 정해야 한다. 한 가지 수만으로는 n과 r이 정해지지 않는다.",
    concepts: [2, 1],
    pre: [PERMUTATION, FACTORIAL],
    prompt: `자연수 $n$, $r$에 대하여 ${"$"}{}_{n}\\mathrm{P}_{r}=@${"$"}, ${"$"}{}_{n}\\mathrm{C}_{r}=@${"$"}일 때, $n+r$의 값을 구하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "n 5~12, r 3~5",
      when: "r이 셋 이상이다(r이 2이면 r!과 r이 같아 «순열의 수는 조합의 수의 r배»로 잘못 읽어도 답이 같다).",
      branch: "r = 3 / 4 / 5",
      load: "순열의 수 6720 이하(같은 r끼리는 두 수의 비가 r!로 같아, 조합의 수가 서로의 배수인 것은 한 문항으로 본다)",
      each: () =>
        spread(
          span(5, 12).flatMap((n) =>
            span(3, 5)
              .filter((r) => r < n && P(n, r) <= 6720)
              .map((r) => [n, r] as [number, number]),
          ),
          "permutation-over-combination",
        ),
      twin: (n, r) => `${n},${r}`,
      same: (n, r) => [`pc:${n},${r}`],
      count: 10,
    }),
    make(n: number, r: number) {
      const p = P(n, r);
      const c = C(n, r);
      const prod = ["n", ...range(1, r - 1).map((i) => `(n-${i})`)].join("");
      return {
        branch: `r = ${r}`,
        slots: [p, c],
        answer: `$${n + r}$`,
        steps: [
          `$n$개에서 $r$개를 고르는 ${"$"}{}_{n}\\mathrm{C}_{r}${"$"}가지마다 고른 $r$개를 한 줄로 늘어놓는 경우가 $r!$가지씩이므로 ${"$"}{}_{n}\\mathrm{P}_{r}=r!\\times {}_{n}\\mathrm{C}_{r}${"$"}이다.`,
          `따라서 $r!=${p}\\div ${c}=${fact(r)}$이고, $${factEq(r)}$이므로 $r=${r}$이다.`,
          `${"$"}{}_{n}\\mathrm{P}_{${r}}=${prod}=${p}${"$"}이고 $${range(
            0,
            r - 1,
          )
            .map((i) => n - i)
            .join(
              "\\times ",
            )}=${p}$이며, $n$이 커지면 이 곱도 커지므로 $n=${n}$이다.`,
          `이때 $${cEq(n, r)}$로 주어진 조건과 맞는다. 따라서 $n+r=${n}+${r}=${n + r}$이다.`,
        ],
      };
    },
    check([s, t]) {
      fresh();
      const [p, c] = [int(s), int(t)];
      const found: [number, number][] = [];
      for (let n = 1; n <= 40; n++)
        for (let r = 1; r <= n; r++) {
          // 순열의 수는 n부터 하나씩 줄여 r개를 곱하고, 조합의 수는 r개짜리 고르기를 센다.
          let q = 1;
          for (let i = 0; i < r; i++) q *= n - i;
          if (q !== p) continue;
          if (n <= 14 && picks(range(1, n), r).length === c) found.push([n, r]);
          else if (n > 14) {
            let f = 1;
            for (let i = 2; i <= r; i++) f *= i;
            if (q / f === c) found.push([n, r]);
          }
        }
      need(found.length === 1, "n과 r이 하나로 정해지지 않습니다.");
      const [n, r] = found[0];
      let f = 1;
      for (let i = 2; i <= r; i++) f *= i;
      return res(n + r, [f]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "cells-in-different-rows-and-columns",
    format: "객관식",
    difficulty: "응용",
    title: "모눈에서 서로 다른 가로줄 · 세로줄에 있는 칸 고르기",
    ability: "understanding",
    plan: "고른 칸이 놓인 가로줄과 세로줄을 먼저 조합으로 고르고, 고른 줄끼리 짝 지어 칸을 정한다. 세로줄이 같아도 되면 가로줄마다 칸을 따로 고른다.",
    why: "칸을 하나씩 고르면 차례가 생기므로 가로줄과 세로줄을 따로 고르는 조합으로 바꾸고, 고른 줄끼리 짝 짓는 늘어놓기를 곱해야 한다.",
    concepts: [4, 1],
    pre: [PRODUCT_RULE, PERMUTATION],
    prompt: [
      `가로로 $@$칸, 세로로 $@$칸인 직사각형 모양의 모눈에서 $@$칸을 고를 때, 고른 칸 가운데 어느 두 칸도 같은 가로줄에 있지 않고 같은 세로줄에도 있지 않은 경우의 수는?`,
      `가로로 $@$칸, 세로로 $@$칸인 직사각형 모양의 모눈에서 $@$칸을 고를 때, 고른 칸 가운데 어느 두 칸도 같은 가로줄에 있지 않은 경우의 수는?`,
    ],
    args: [],
    more: more<[number, number, number, number, At]>({
      domain: "가로 3~6칸, 세로 3~6칸(30칸 이하), 고르는 칸 2~3",
      when: "고르는 칸의 수가 가로 · 세로의 칸 수보다 작다. 가로줄만 다른 꼴은 가로와 세로의 칸 수가 다르다.",
      branch: "두 칸 / 세 칸 / 가로줄만 다름",
      load: "칸 30개 이하",
      each: () =>
        withAt(
          [0, 1].flatMap((form) =>
            span(3, 6).flatMap((w) =>
              span(3, 6).flatMap((h) =>
                [2, 3]
                  .filter(
                    (k) =>
                      w * h <= 30 &&
                      k < Math.min(w, h) &&
                      (form === 0 || w !== h),
                  )
                  .map(
                    (k) => [form, w, h, k] as [number, number, number, number],
                  ),
              ),
            ),
          ),
          "cells-in-different-rows-and-columns",
        ) as [number, number, number, number, At][],
      // 가로와 세로를 맞바꾼 모눈은 가로줄 · 세로줄이 모두 다른 꼴에서 같은 셈이다.
      twin: (form, w, h, k) =>
        `${form}:${form === 0 ? [w, h].sort((x, y) => x - y).join(",") : `${w},${h}`}:${k}`,
      same: (form, w, h, k) => [
        `cells:${form}:${form === 0 ? [w, h].sort((x, y) => x - y).join(",") : `${w},${h}`}:${k}`,
      ],
      count: 10,
    }),
    make(form: number, w: number, h: number, k: number, at: At) {
      const rowsC = C(h, k);
      const colsC = C(w, k);
      const v = form === 0 ? rowsC * colsC * fact(k) : rowsC * w ** k;
      const slips: [number, string][] =
        form === 0
          ? [
              [
                P(w, k),
                `가로줄을 고르는 경우를 곱하지 않고 세로줄을 차례대로 정하는 $${P(w, k)}$가지만 세어 $${P(w, k)}$로 구했다.`,
              ],
              [
                rowsC * colsC,
                `가로줄과 세로줄을 고른 뒤 짝 짓는 경우를 곱하지 않아 $${rowsC}\\times ${colsC}=${rowsC * colsC}$으로 구했다.`,
              ],
              [
                rowsC * w ** k,
                `같은 세로줄에 있지 않다는 조건을 빠뜨려 $${rowsC}\\times ${w}^{${k}}=${rowsC * w ** k}$로 구했다.`,
              ],
              [
                P(h, k) * P(w, k),
                `가로줄과 세로줄을 고르는 차례까지 세어 $${P(h, k)}\\times ${P(w, k)}=${P(h, k) * P(w, k)}$로 구했다.`,
              ],
              [
                C(w * h, k),
                `줄의 조건을 빠뜨려 $${w * h}$칸에서 $${k}$칸을 고르는 $${cEq(w * h, k)}$로 구했다.`,
              ],
            ]
          : [
              [
                w ** k,
                `가로줄을 고르는 경우를 곱하지 않아 $${w}^{${k}}=${w ** k}$으로 구했다.`,
              ],
              [
                rowsC * colsC * fact(k),
                `같은 세로줄에도 있지 않아야 한다고 보아 $${rowsC}\\times ${colsC}\\times ${fact(k)}=${rowsC * colsC * fact(k)}$로 구했다.`,
              ],
              [
                colsC * h ** k,
                `가로와 세로를 바꾸어 세로줄을 먼저 골라 $${colsC}\\times ${h}^{${k}}=${colsC * h ** k}$으로 구했다.`,
              ],
              [
                P(h, k) * w ** k,
                `가로줄을 고르는 차례까지 세어 $${P(h, k)}\\times ${w}^{${k}}=${P(h, k) * w ** k}$으로 구했다.`,
              ],
              [
                C(w * h, k),
                `줄의 조건을 빠뜨려 $${w * h}$칸에서 $${k}$칸을 고르는 $${cEq(w * h, k)}$로 구했다.`,
              ],
            ];
      return {
        branch: form === 1 ? "가로줄만 다름" : k === 2 ? "두 칸" : "세 칸",
        form,
        slots: [w, h, k],
        answer: `$${v}$`,
        steps:
          form === 0
            ? [
                `고른 $${k}$칸은 서로 다른 가로줄에 하나씩, 서로 다른 세로줄에 하나씩 놓이므로, 칸이 놓인 가로줄 $${k}$개와 세로줄 $${k}$개를 먼저 고른다. 가로줄은 $${h}$개 가운데에서 $${cEq(h, k)}$가지, 세로줄은 $${w}$개 가운데에서 $${cEq(w, k)}$가지이다.`,
                `고른 가로줄마다 고른 세로줄을 하나씩 짝 지으면 칸이 정해지고, 짝 짓는 경우는 고른 세로줄을 한 줄로 늘어놓는 $${factEq(k)}$가지이다.`,
                `따라서 구하는 경우의 수는 $${rowsC}\\times ${colsC}\\times ${fact(k)}=${v}$이다.`,
              ]
            : [
                `고른 $${k}$칸은 서로 다른 가로줄에 하나씩 놓이므로, 칸이 놓인 가로줄 $${k}$개를 먼저 고르는 경우는 $${h}$개 가운데에서 $${cEq(h, k)}$가지이다.`,
                `세로줄은 같아도 되므로 고른 가로줄마다 칸을 $${w}$가지씩 고를 수 있어 $${w}^{${k}}=${w ** k}$가지이다.`,
                `따라서 구하는 경우의 수는 $${rowsC}\\times ${w ** k}=${v}$이다.`,
              ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([s, t, u], form) {
      fresh();
      const [w, h, k] = [int(s), int(t), int(u)];
      need(
        w >= 2 && h >= 2 && w * h <= 36 && k >= 2 && k <= 3,
        "조건이 알맞지 않습니다.",
      );
      const cells = tuples([range(1, w), range(1, h)]);
      const apart = (xs: number[]) => new Set(xs).size === xs.length;
      const v = count(
        picks(cells, k),
        (t3) =>
          apart(t3.map((c) => c[1])) &&
          (form === 1 || apart(t3.map((c) => c[0]))),
      );
      return res(v, [picks(range(1, h), k).length]);
    },
  }),
  spec({
    key: "circles-and-lines-most-intersections",
    format: "서술형",
    difficulty: "응용",
    title: "원과 직선이 섞여 있을 때 교점의 개수가 가장 많은 경우",
    ability: "understanding",
    plan: "두 도형을 고르는 짝을 원끼리 · 원과 직선 · 직선끼리로 나누어, 짝마다 생길 수 있는 교점의 개수를 곱해 더한다. 만나지 않는 짝과 한 점에서 겹치는 교점은 고친다.",
    why: "두 원과 원과 직선은 두 점까지, 두 직선은 한 점까지 만나므로 짝의 종류마다 교점의 수를 달리 세야 하고, 평행하거나 한 점을 지나는 직선은 그 짝의 교점을 고쳐야 한다.",
    concepts: [5, 1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: [
      `평면 위에 서로 다른 원 $@$개와 서로 다른 직선 $@$개가 있다. 이 원과 직선들이 만나서 생기는 교점의 개수가 가장 많을 때, 교점의 개수를 구하고, 그 과정을 서술하시오.`,
      `평면 위에 서로 다른 원 $@$개와 서로 다른 직선 $@$개가 있고, 직선 가운데 $@$개는 서로 평행하다. 이 원과 직선들이 만나서 생기는 교점의 개수가 가장 많을 때, 교점의 개수를 구하고, 그 과정을 서술하시오.`,
      `평면 위에 서로 다른 원 $@$개와, 모두 한 점을 지나는 서로 다른 직선 $@$개가 있다. 이 원과 직선들이 만나서 생기는 교점의 개수가 가장 많을 때, 교점의 개수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [],
    more: more<[number, number, number, number]>({
      domain: "원 3~5개, 직선 2~6개, 평행한 직선 2~4개",
      when: "평행한 직선 말고 직선이 둘 이상 있다. 한 점을 지나는 직선은 셋 이상이다(둘이면 저절로 한 점에서 만난다).",
      branch: "원과 직선 / 평행한 직선이 섞임 / 한 점을 지나는 직선",
      load: "도형 11개 이하",
      each: () =>
        spread(
          [
            ...span(3, 5).flatMap((a) =>
              span(2, 6).map(
                (b) => [0, a, b, 0] as [number, number, number, number],
              ),
            ),
            ...span(3, 5).flatMap((a) =>
              span(4, 6).flatMap((b) =>
                span(2, b - 2).map(
                  (k) => [1, a, b, k] as [number, number, number, number],
                ),
              ),
            ),
            ...span(3, 5).flatMap((a) =>
              span(3, 6).map(
                (b) => [2, a, b, 0] as [number, number, number, number],
              ),
            ),
          ],
          "circles-and-lines-most-intersections",
        ),
      twin: (form, a, b, k) => `${form}:${a},${b},${k}`,
      same: (form, a, b, k) => [`circline:${form}:${a},${b},${k}`],
      count: 10,
    }),
    make(form: number, a: number, b: number, k: number) {
      const cc = 2 * C(a, 2);
      const cl = 2 * a * b;
      const ll = form === 0 ? C(b, 2) : form === 1 ? C(b, 2) - C(k, 2) : 1;
      const v = cc + cl + ll;
      const grow = (m: number) => range(1, m - 1).join("+");
      const place =
        form === 2
          ? `원이 직선들이 지나는 점을 지나지 않고, 그 점 말고는 어느 세 도형도 한 점을 지나지 않게 놓으면 이 교점들이 모두 서로 다르므로`
          : `어느 세 도형도 한 점을 지나지 않게 놓으면 이 교점들이 모두 서로 다르므로`;
      const lines =
        form === 0
          ? row(
              `서로 다른 두 직선은 평행하지 않으면 한 점에서 만나므로 직선끼리의 교점은 $${cEq(b, 2)}$개이다. ${place}, 교점은 가장 많을 때 $${cc}+${cl}+${ll}=${v}$개이다.`,
              `직선끼리의 교점을 구했으나 교점이 모두 서로 다르게 놓을 수 있음을 밝히지 않았거나 더한 값을 잘못 구했다.`,
              [
                `직선을 하나씩 그어 나가면 새 직선은 앞의 직선과 한 점씩 만나므로 직선끼리의 교점은 $${grow(b) === "1" ? "1" : `${grow(b)}=${ll}`}$개이고, 모두 더하면 $${cc}+${cl}+${ll}=${v}$개이다.`,
                v,
              ],
              [
                `직선끼리의 짝마다 교점을 두 개로 세어 $${cc}+${cl}+${2 * C(b, 2)}=${cc + cl + 2 * C(b, 2)}$개로 구했다.`,
                cc + cl + 2 * C(b, 2),
              ],
              v,
            )
          : form === 1
            ? row(
                `평행한 $${k}$개의 직선끼리는 만나지 않으므로, 직선끼리의 교점은 두 직선을 고르는 $${cEq(b, 2)}$가지에서 평행한 두 직선을 고르는 $${cEq(k, 2)}$가지를 뺀 $${C(b, 2)}-${C(k, 2)}=${ll}$개이다. ${place}, 교점은 가장 많을 때 $${cc}+${cl}+${ll}=${v}$개이다.`,
                `평행한 직선끼리는 만나지 않음을 밝혔으나 직선끼리의 교점의 개수를 잘못 구했다.`,
                [
                  `평행한 직선 $${k}$개는 나머지 직선 $${b - k}$개와 한 점씩 만나 $${k}\\times ${b - k}=${k * (b - k)}$개, 나머지 직선끼리는 $${cEq(b - k, 2)}$개의 교점이 생긴다. 모두 더하면 $${cc}+${cl}+${k * (b - k)}+${C(b - k, 2)}=${v}$개이다.`,
                  v,
                ],
                [
                  `평행한 직선끼리의 짝을 빼지 않아 $${cc}+${cl}+${C(b, 2)}=${cc + cl + C(b, 2)}$개로 구했다.`,
                  cc + cl + C(b, 2),
                ],
                v,
              )
            : row(
                `직선 $${b}$개는 모두 한 점을 지나므로 어느 두 직선도 그 점에서만 만나 직선끼리의 교점은 $1$개이다. ${place}, 교점은 가장 많을 때 $${cc}+${cl}+1=${v}$개이다.`,
                `직선끼리의 교점이 한 점뿐임을 밝혔으나 더한 값을 잘못 구했다.`,
                [
                  `두 직선을 고르는 $${cEq(b, 2)}$가지가 모두 같은 점에서 만나므로 이 짝들의 교점은 하나로 겹친다. 모두 더하면 $${cc}+${cl}+1=${v}$개이다.`,
                  v,
                ],
                [
                  `직선끼리의 교점을 두 직선을 고르는 경우의 수로 세어 $${cc}+${cl}+${C(b, 2)}=${cc + cl + C(b, 2)}$개로 구했다.`,
                  cc + cl + C(b, 2),
                ],
                v,
              );
      return {
        branch: ["원과 직선", "평행한 직선이 섞임", "한 점을 지나는 직선"][
          form
        ],
        form,
        slots: form === 1 ? [a, b, k] : [a, b],
        answer: `$${v}$`,
        steps: [
          `교점은 두 도형이 만나서 생기므로 두 도형의 짝을 원끼리 · 원과 직선 · 직선끼리로 나누어, 짝마다 생길 수 있는 교점의 개수를 더한다.`,
          row(
            `서로 다른 두 원은 많아야 두 점에서 만나므로, 원 $${a}$개에서 두 원을 고르는 $${cEq(a, 2)}$가지마다 교점이 $2$개씩 생겨 $${C(a, 2)}\\times 2=${cc}$개이다.`,
            `두 원을 고르는 경우의 수는 구했으나 두 원이 두 점까지 만남을 쓰지 않았거나 교점의 개수를 잘못 구했다.`,
            [
              `원을 하나씩 그려 나가면 새로 그린 원은 앞에 그린 원과 두 점씩 만나므로 원끼리의 교점은 $2\\times (${grow(a)})=${cc}$개이다.`,
              cc,
            ],
            [`두 원의 교점을 한 개로 보아 $${C(a, 2)}$개로 셌다.`, C(a, 2)],
            cc,
          ),
          row(
            `원과 직선은 많아야 두 점에서 만나므로, 원 하나와 직선 하나를 고르는 $${a}\\times ${b}=${a * b}$가지마다 교점이 $2$개씩 생겨 $${a * b}\\times 2=${cl}$개이다.`,
            `원과 직선의 짝을 세었으나 두 점까지 만남을 쓰지 않았거나 교점의 개수를 잘못 구했다.`,
            [
              `직선 하나는 원 $${a}$개와 두 점씩 만나 교점이 $${2 * a}$개씩 생기므로 직선 $${b}$개에서 $${2 * a}\\times ${b}=${cl}$개이다.`,
              cl,
            ],
            [
              `원과 직선의 교점을 한 개로 보아 $${a}\\times ${b}=${a * b}$개로 셌다.`,
              a * b,
            ],
            cl,
          ),
          lines,
          `따라서 교점의 개수는 가장 많을 때 $${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const [a, b, k] = [...slots.map(int), 0];
      need(
        a >= 1 && b >= 2 && a + b <= 12 && (form !== 1 || (k >= 2 && k < b)),
        "조건이 알맞지 않습니다.",
      );
      // 도형마다 종류를 붙여 두 도형의 짝을 모두 늘어놓고, 짝마다 생길 수 있는 교점을 센다.
      const shapes = [
        ...range(1, a).map(() => "원"),
        ...range(1, b).map((i) => (form === 1 && i <= k ? "평행" : "직선")),
      ];
      const pairs = picks(range(0, shapes.length - 1), 2).map(([i, j]) => [
        shapes[i],
        shapes[j],
      ]);
      const circles = 2 * count(pairs, ([x, y]) => x === "원" && y === "원");
      const mixed = 2 * count(pairs, ([x, y]) => (x === "원") !== (y === "원"));
      const meet = count(
        pairs,
        ([x, y]) => x !== "원" && y !== "원" && !(x === "평행" && y === "평행"),
      );
      const v = circles + mixed + (form === 2 ? (meet > 0 ? 1 : 0) : meet);
      return res(v, [circles], [mixed], [v]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "triangles-from-lattice-points",
    format: "객관식",
    difficulty: "심화중",
    title: "가로 · 세로로 줄지어 놓인 점으로 만드는 삼각형",
    ability: "problem_solving",
    plan: "세 점을 고르는 모든 경우에서 한 직선 위의 세 점을 뺀다. 한 직선 위의 세 점은 가로줄 · 세로줄과 비스듬한 방향마다 점이 셋 이상인 줄을 찾아, 줄의 점의 개수에 따라 센다.",
    why: "가로 · 세로뿐 아니라 비스듬한 방향의 줄에도 점이 셋 이상 놓일 수 있어 방향마다 따져야 하고, 한 방향 안에서도 줄마다 점의 개수가 달라 세 점을 고르는 수를 줄마다 달리 세어야 한다.",
    concepts: [5, 1],
    pre: [COLLINEAR, SUM_RULE],
    prompt: `점이 가로로 $@$개씩, 세로로 $@$개씩 줄을 맞추어 같은 간격으로 놓여 있다. 이 점 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수는?`,
    args: [],
    more: more<[number, number, At]>({
      domain: "가로 5~11개, 세로 3~5개(점 33개 이하)",
      when: "가로의 점이 세로의 점보다 적지 않고(가로와 세로를 바꾼 것은 같은 문항), 기울기가 ±1이 아닌 비스듬한 줄에도 점이 세 개 이상 놓인다(그런 줄이 없으면 그 방향을 빠뜨려도 답이 같다).",
      branch: "비스듬한 방향 둘 / 셋 / 넷 이상",
      load: "점 33개 이하",
      each: () =>
        withAt(LATTICE, "triangles-from-lattice-points") as [
          number,
          number,
          At,
        ][],
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`lattice:${a},${b}`],
      count: 10,
    }),
    make(a: number, b: number, at: At) {
      const N = a * b;
      const total = C(N, 3);
      const rowsT = b * C(a, 3);
      const colsT = a * C(b, 3);
      const slants = latticeSlants(a, b).map((s) => ({
        ...s,
        ...onRows(s.lens),
      }));
      const slantT = slants.reduce((s, x) => s + 2 * x.total, 0);
      const X = rowsT + colsT + slantT;
      const v = total - X;
      const lineCount =
        b + a + slants.reduce((s, x) => s + 2 * x.lens.length, 0);
      const pairs =
        b * C(a, 2) +
        a * C(b, 2) +
        slants.reduce(
          (s, x) => s + 2 * x.lens.reduce((t, k) => t + C(k, 2), 0),
          0,
        );
      const first = slants[0];
      const slips: [number, string][] = [
        [
          total - rowsT - colsT,
          `비스듬한 방향의 줄 위의 세 점을 빼지 않아 $${total}-${rowsT}-${colsT}=${total - rowsT - colsT}$으로 구했다.`,
        ],
        [
          total - rowsT - colsT - slantT / 2,
          `비스듬한 줄을 오른쪽 위로 올라가는 방향만 세어 $${total}-${rowsT + colsT + slantT / 2}=${total - rowsT - colsT - slantT / 2}$로 구했다.`,
        ],
        ...(slants.length > 1
          ? ([
              [
                total - rowsT - colsT - 2 * first.total,
                `비스듬한 줄을 오른쪽으로 $1$칸, 위나 아래로 $1$칸씩 옮겨 가는 방향만 세어 $${total}-${rowsT + colsT + 2 * first.total}=${total - rowsT - colsT - 2 * first.total}$로 구했다.`,
              ],
            ] as [number, string][])
          : []),
        [
          total - lineCount,
          `점이 셋 이상인 줄마다 한 가지씩만 빼어 $${total}-${lineCount}=${total - lineCount}$으로 구했다.`,
        ],
        [total, `한 직선 위의 세 점을 빼지 않아 $${total}$로 구했다.`],
        [
          total - a * C(a, 3) - b * C(b, 3) - slantT,
          `가로줄과 세로줄의 개수를 맞바꾸어 $${total}-${a * C(a, 3)}-${b * C(b, 3)}-${slantT}=${total - a * C(a, 3) - b * C(b, 3) - slantT}$으로 구했다.`,
        ],
        [
          total - pairs,
          `한 줄 위에서 세 점 대신 두 점을 고르는 수를 빼어 $${total}-${pairs}=${total - pairs}$으로 구했다.`,
        ],
        [
          total - 2 * X,
          `한 줄을 양쪽 끝에서 한 번씩 세어 한 직선 위의 세 점을 두 번씩 빼어 $${total}-2\\times ${X}=${total - 2 * X}$로 구했다.`,
        ],
      ];
      const dir = (p: number, q: number, up: boolean) =>
        `오른쪽으로 $${p}$칸, ${up ? "위로" : "아래로"} $${q}$칸씩`;
      return {
        branch:
          slants.length === 2
            ? "비스듬한 방향 둘"
            : slants.length === 3
              ? "비스듬한 방향 셋"
              : "비스듬한 방향 넷 이상",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `점은 모두 $${N}$개이고 세 점을 고르는 경우는 $${cEq(N, 3)}$가지이다. 이 가운데 세 점이 한 직선 위에 있으면 삼각형이 되지 않으므로 그런 경우를 뺀다. 아래에서 이웃한 두 점 사이를 한 칸이라고 한다.`,
          `가로줄 $${b}$개에는 점이 $${a}$개씩 있으므로 한 가로줄 위의 세 점은 $${b}\\times ${cT(a, 3)}=${rowsT}$가지이고, 세로줄 $${a}$개에는 점이 $${b}$개씩 있으므로 한 세로줄 위의 세 점은 $${a}\\times ${cT(b, 3)}=${colsT}$가지이다.`,
          ...slants.map(
            (s) =>
              `${dir(s.p, s.q, true)} 옮겨 가는 줄 가운데 점이 세 개 이상인 것은 ${lenList(s.lens)}이므로 그 위의 세 점은 $${s.text}$가지이다. ${dir(s.p, s.q, false)} 옮겨 가는 줄도 같으므로 두 방향에서 $${s.total}\\times 2=${2 * s.total}$가지이다.`,
          ),
          `비스듬한 다른 방향의 줄은 다음 점까지 오른쪽으로 $p$칸, 위나 아래로 $q$칸씩 옮겨 가는데, 점이 세 개 놓이려면 가로로 $2p$칸, 세로로 $2q$칸이 있어야 한다. 가로는 $${a - 1}$칸, 세로는 $${b - 1}$칸뿐이므로 점이 세 개 이상 놓이는 비스듬한 방향은 위에서 센 것뿐이다.`,
          `한 직선 위의 세 점은 모두 $${[rowsT, colsT, ...slants.map((s) => 2 * s.total)].join("+")}=${X}$가지이므로 삼각형의 개수는 $${total}-${X}=${v}$이다.`,
        ],
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([s, t]) {
      fresh();
      const [a, b] = [int(s), int(t)];
      need(a >= 3 && b >= 3 && a * b <= 33, "조건이 알맞지 않습니다.");
      const pts = tuples([range(0, a - 1), range(0, b - 1)]);
      const all = picks(pts, 3);
      // 세 점이 한 직선 위에 있는지는 두 변의 기울기를 곱셈으로 견준다.
      const flat = ([p, q, r]: number[][]) =>
        (q[0] - p[0]) * (r[1] - p[1]) === (q[1] - p[1]) * (r[0] - p[0]);
      const bad = count(all, flat);
      return res(all.length - bad, [bad]);
    },
  }),

  /* ── 심화상 ── */
  spec({
    key: "two-classifications-both-mixed",
    format: "단답형",
    difficulty: "심화상",
    title:
      "학년과 성별, 두 가지로 나뉜 모임에서 두 조건을 함께 만족시키도록 뽑기",
    ability: "reasoning",
    plan: "전체에서 한 학년에서만 뽑는 경우와 한 성별에서만 뽑는 경우를 빼고, 두 번 빠진 «한 학년의 한 성별에서만 뽑는 경우»를 되돌려 더한다. 성별을 정해 뽑으면 학년이 모두 뽑히지 않는 경우만 뺀다.",
    why: "학년과 성별이라는 두 가지 나눔이 겹쳐 있어, 두 조건이 함께 어긋나는 경우(한 칸에서만 뽑는 경우)가 두 번 빠지는 것을 찾아 고쳐야 한다.",
    concepts: [2, 1],
    pre: [OVERLAP, SUM_RULE],
    prompt: [
      `어느 동아리는 $1$학년 남학생 $@$명, $1$학년 여학생 $@$명, $2$학년 남학생 $@$명, $2$학년 여학생 $@$명으로 이루어져 있다. 이 동아리에서 $@$명을 뽑을 때, $1$학년과 $2$학년이 모두 뽑히고 남학생과 여학생도 모두 뽑히는 경우의 수를 구하시오.`,
      `어느 동아리는 $1$학년 남학생 $@$명, $1$학년 여학생 $@$명, $2$학년 남학생 $@$명, $2$학년 여학생 $@$명으로 이루어져 있다. 이 동아리에서 $@$명을 뽑을 때, $1$학년과 $2$학년이 모두 뽑히고 여학생이 적어도 한 명 뽑히는 경우의 수를 구하시오.`,
      `어느 동아리는 $1$학년 남학생 $@$명, $1$학년 여학생 $@$명, $2$학년 남학생 $@$명, $2$학년 여학생 $@$명으로 이루어져 있다. 이 동아리에서 남학생 $2$명과 여학생 $2$명을 뽑을 때, $1$학년과 $2$학년이 모두 뽑히는 경우의 수를 구하시오.`,
    ],
    args: [],
    more: more<[number, number, number, number, number, number]>({
      domain: "칸마다 1~6명(모두 13명 이하), 뽑는 사람 3~4명",
      when: "학년 · 성별마다 뽑는 사람 수 이상이다. 두 번 빠지는 경우가 실제로 있다(어느 한 칸이 뽑는 사람 수 이상). 남녀 두 명씩이면 칸마다 둘 이상이다.",
      branch: "두 조건 모두 / 학년과 여학생 / 남녀 두 명씩",
      load: "13명 이하",
      each: () => spread(tables(), "two-classifications-both-mixed"),
      // 표를 뒤집은 것(학년끼리 · 성별끼리 맞바꿈)은 같은 셈이다.
      twin: (form, a, b, c, d, r) =>
        `${form}:${r}:${form === 0 ? [a, b, c, d].sort((x, y) => x - y).join(",") : [a, b, c, d].join(",")}`,
      same: (form, a, b, c, d, r) => [`grid2:${form}:${r}:${a},${b},${c},${d}`],
      count: 10,
    }),
    make(form: number, a: number, b: number, c: number, d: number, r: number) {
      const T = a + b + c + d;
      const cells = [a, b, c, d];
      if (form === 2) {
        const all = C(a + c, 2) * C(b + d, 2);
        const one = C(a, 2) * C(b, 2);
        const two = C(c, 2) * C(d, 2);
        const v = all - one - two;
        return {
          branch: "남녀 두 명씩",
          form,
          slots: [a, b, c, d],
          answer: `$${v}$`,
          steps: [
            `남학생은 $${a}+${c}=${a + c}$명, 여학생은 $${b}+${d}=${b + d}$명이므로 남학생 $2$명과 여학생 $2$명을 뽑는 경우는 $${cT(a + c, 2)}\\times ${cT(b + d, 2)}=${C(a + c, 2)}\\times ${C(b + d, 2)}=${all}$가지이다.`,
            `이 가운데 $1$학년과 $2$학년이 모두 뽑히지 않는 것은 네 명이 모두 $1$학년이거나 모두 $2$학년인 경우이다. 모두 $1$학년이면 $1$학년 남학생 $${a}$명에서 $2$명, $1$학년 여학생 $${b}$명에서 $2$명을 뽑아 $${cT(a, 2)}\\times ${cT(b, 2)}=${C(a, 2)}\\times ${C(b, 2)}=${one}$가지이고, 모두 $2$학년이면 $${cT(c, 2)}\\times ${cT(d, 2)}=${C(c, 2)}\\times ${C(d, 2)}=${two}$가지이다.`,
            `따라서 구하는 경우의 수는 $${all}-${one}-${two}=${v}$이다.`,
          ],
        };
      }
      const g1 = C(a + b, r);
      const g2 = C(c + d, r);
      const m = C(a + c, r);
      const f = C(b + d, r);
      const back = form === 0 ? [0, 1, 2, 3] : [0, 2];
      const add = back.reduce((s, i) => s + cOr0(cells[i], r), 0);
      const v = C(T, r) - g1 - g2 - m - (form === 0 ? f : 0) + add;
      const live = back.filter((i) => cells[i] >= r);
      const dead = back.filter((i) => cells[i] < r);
      const backText = `${live.map((i) => `${CELLS[i]}에서만 뽑는 $${cEq(cells[i], r)}$가지`).join(", ")}${
        dead.length
          ? `(${dead.map((i) => CELLS[i]).join(" · ")}${dead.length === 1 ? "은" : "은 모두"} $${r}$명이 안 되어 그런 경우가 없다)`
          : ""
      }`;
      return {
        branch: form === 0 ? "두 조건 모두" : "학년과 여학생",
        form,
        slots: [a, b, c, d, r],
        answer: `$${v}$`,
        steps: [
          `동아리는 모두 $${T}$명이므로 $${r}$명을 뽑는 경우는 $${cEq(T, r)}$가지이다.`,
          `$1$학년과 $2$학년이 모두 뽑히지 않는 것은 한 학년에서만 뽑는 경우로, $1$학년 $${a + b}$명에서만 $${cEq(a + b, r)}$가지, $2$학년 $${c + d}$명에서만 $${cEq(c + d, r)}$가지이다.`,
          form === 0
            ? `남학생과 여학생이 모두 뽑히지 않는 것은 한 성별에서만 뽑는 경우로, 남학생 $${a + c}$명에서만 $${cEq(a + c, r)}$가지, 여학생 $${b + d}$명에서만 $${cEq(b + d, r)}$가지이다.`
            : `여학생이 한 명도 뽑히지 않는 것은 남학생 $${a + c}$명에서만 뽑는 경우로 $${cEq(a + c, r)}$가지이다.`,
          `이것들을 전체에서 모두 빼면, ${form === 0 ? "한 학년의 한 성별에서만 뽑는 경우" : "한 학년의 남학생에서만 뽑는 경우"}는 한 학년에서만 뽑는 경우에도 들고 ${
            form === 0 ? "한 성별에서만" : "남학생에서만"
          } 뽑는 경우에도 들어 두 번 빠진다. 그런 경우는 ${backText}${live.length > 1 ? `로 모두 $${live.map((i) => C(cells[i], r)).join("+")}=${add}$가지` : ""}이므로 한 번씩 되돌려 더한다.`,
          `따라서 구하는 경우의 수는 $${C(T, r)}-(${g1}+${g2})-${form === 0 ? `(${m}+${f})` : `${m}`}+${add}=${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const [a, b, c, d, r0] = slots.map(int);
      const r = form === 2 ? 4 : r0;
      need(a + b + c + d <= 14 && r >= 2, "조건이 알맞지 않습니다.");
      // 사람마다 [학년, 성별]을 붙여 모두 늘어놓는다. 성별 0 은 남학생.
      const people = [
        ...range(1, a).map(() => [1, 0]),
        ...range(1, b).map(() => [1, 1]),
        ...range(1, c).map(() => [2, 0]),
        ...range(1, d).map(() => [2, 1]),
      ];
      const all = picks(range(0, people.length - 1), r).map((t) =>
        t.map((i) => people[i]),
      );
      const kinds = (t: number[][], j: number) =>
        new Set(t.map((p) => p[j])).size;
      const girls = (t: number[][]) => t.filter((p) => p[1] === 1).length;
      const ok = (t: number[][]) =>
        kinds(t, 0) === 2 &&
        (form === 0
          ? kinds(t, 1) === 2
          : form === 1
            ? girls(t) >= 1
            : girls(t) === 2);
      return res(count(all, ok), [
        form === 2 ? count(all, (t) => girls(t) === 2) : all.length,
      ]);
    },
  }),
];
