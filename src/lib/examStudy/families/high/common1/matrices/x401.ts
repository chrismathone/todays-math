/**
 * HC10401 행렬 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `m01a.ts` · `m01b.ts` · `m01c.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새
 * 구조는 `x401extra.ts`에 둔다. 행렬의 연산(덧셈, 실수배, 곱셈)은 쓰지 않는다.
 *
 * 총괄 기준(2026-12-24)을 처음부터 따른다.
 * - 늘린 문항은 유형마다 다섯 이하이다(상수만 다른 묶음은 다섯까지).
 * - 성분을 맞바꾸거나 행과 열을 맞바꾼 것, 실수배 · 부호만 다른 것은 같은 문항이다: `twin`이 자리 · 부호 · 공약수를
 *   지운 열쇠(`bag`, `signed`)로 막는다.
 * - 발문의 수 하나를 바꾸어도 답이 그대로인 조건은 고르지 않는다(`steady`).
 *
 * 늘리지 않는 유형과 까닭은 `x401.ts`의 `SKIP`에 적는다.
 */
import { pair } from "../same";
import { remark, retext, rewrong } from "../../more";
import { more, type HighExpansion, type HighSpec } from "../../spec";
import { m01a } from "./m01a";
import { m01b } from "./m01b";
import { m01c } from "./m01c";
import {
  bag,
  digits,
  entriesOf,
  fn,
  gcdAll,
  matKey,
  mix,
  nz,
  seats,
  shape,
  signPair,
  signed,
  steady,
  sumTerms,
} from "./xkit";
import { x401Extra } from "./x401extra";
import { x401Cells } from "./x401cells";
import { x401Fill } from "./x401fill";

const SPECS: readonly HighSpec[] = [...m01a, ...m01b, ...m01c];
const by = (key: string) => {
  const s = SPECS.find((v) => v.key === key);
  if (!s) throw Error(`없는 유형 ${key}`);
  return s;
};
/** 공개한 유형의 변조 검사(`steady`)를 `test`로 쓴다. */
const still = (key: string) => {
  const f = steady(by(key));
  return (...a: readonly unknown[]) => f(...a);
};
/** 오답에 정답의 부호를 바꾼 값이 있는 조건(`signPair`) */
const quadPair = signPair(by("equal-quadratic-pick"));
const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const grid2 = <A, B>(as: readonly A[], bs: readonly B[]) =>
  as.flatMap((a) => bs.map((b) => [a, b] as const));

type Term = [c: number, i: number, j: number];
/** 2×3 행렬과 세 항(서로 다른 자리)의 후보 */
const positions = (t: number): Term[] => {
  const d = digits("entries-by-position:at", t, 9, 1000);
  const order = [0, 1, 2, 3, 4, 5].sort((u, w) => d[u] - d[w] || u - w);
  const cs = digits("entries-by-position:c", t, 3, 6).map((v) => nz(v, 3));
  return order
    .slice(0, 3)
    .map((k, n) => [cs[n], Math.floor(k / 3) + 1, (k % 3) + 1]);
};
/** 성분의 식(i, j의 일차식 · 곱 · 제곱)의 글 */
const FORMULAS = [
  ...grid2([-2, -1, 1, 2, 3], [-2, -1, 1, 2, 3]).flatMap(([a, b]) =>
    span(-3, 3).map((c) =>
      sumTerms([
        [a, "i"],
        [b, "j"],
        [c, ""],
      ]),
    ),
  ),
  ...[-2, -1, 1, 2].flatMap((a) =>
    span(-3, 3).map((c) =>
      sumTerms([
        [a, "ij"],
        [c, ""],
      ]),
    ),
  ),
  ...[-2, -1, 1, 2].flatMap((b) =>
    span(-3, 3).map((c) =>
      sumTerms([
        [1, "i^2"],
        [b, "j"],
        [c, ""],
      ]),
    ),
  ),
  ...[-2, -1, 1, 2, 3].flatMap((a) =>
    span(-3, 3).map((c) =>
      sumTerms([
        [a, "i"],
        [-1, "j^2"],
        [c, ""],
      ]),
    ),
  ),
];
/** 표의 수(3~21) */
const cellOf = (d: number) => 3 + (d % 19);

/**
 * 늘리지 않은 공개 유형과 까닭(보고서의 표와 같다). 그림이 있는 두 유형 말고는 고르기를 돌려 잰 것이 아니라
 * 유형을 읽고 짐작한 까닭이다 — 다음 확장에서 고르기를 써 보면 바뀔 수 있다. 이 칸은 대신 새 구조로 채웠다.
 */
export const SKIP: Readonly<Record<string, string>> = {
  "roads-figure-matrix":
    "그림(도로망)이 있는 유형이라 그림 없이 고르는 변조 검사(`steady`)를 쓸 수 없다",
  "club-table-statements":
    "<보기>의 참 · 거짓이 표의 수마다 따로 갈려, 정답 번호와 판단을 함께 맞출 고르기를 이번에 쓰지 못했다",
  "sales-table-unknowns":
    "표의 미지수가 놓이는 자리가 공개한 다섯과 겹치지 않는 조건이 적고, 겹치면 성분 맞바꿈의 쌍둥이다",
  "equal-off-diagonal-max":
    "최댓값을 주는 자리가 하나뿐인 조건이 드물어 «한 수를 바꾸어도 답이 같다»(steady)에 거의 다 걸렸다",
  "equal-pair-sums-count":
    "개수 문항이 상수만 다른 묶음이 되어, 다섯 넘게 늘리면 총괄 기준(상수만 다른 묶음 다섯)을 넘는다",
  "natural-entries-lattice-count":
    "같은 까닭(상수만 다른 격자점 개수)으로 공개한 다섯과 다른 판단을 만들 조건이 없다",
  "symmetric-entry-range-extremes":
    "범위의 두 끝 가운데 한 끝은 조금 옮겨도 답이 같아 변조 검사에 걸리고, 그 자리를 비우면 문항이 달라진다",
  "transposed-table-count":
    "표를 행과 열로 바꾸어 읽는 것이 핵심이라 늘리면 행과 열을 맞바꾼 쌍둥이가 된다",
  "equal-cubic-reciprocal-sum":
    "심화상: 조건마다 손으로 고른 세제곱 · 역수 관계라 수만 바꾸면 해가 정수에서 벗어난다",
  "formula-statements-parameter":
    "심화상 <보기>: 세 명제의 참 · 거짓을 한꺼번에 맞출 조건 고르기를 이번에 쓰지 못했다",
  "ordered-distinct-entries-count":
    "심화상 개수: 상수만 다른 묶음이 되어 새 판단이 생기지 않는다",
  "equal-pairs-count-sum":
    "심화상: «가능한 모든 값의 합»에서 두 경우가 같은 값을 내는 조건이 섞여 총괄 기준에 걸린다",
  "roads-balanced-count": "심화상: 그림이 있는 유형이라 변조 검사를 쓸 수 없다",
  "equal-sum-product-extreme":
    "심화상 서술형: 최댓값 · 최솟값의 두 끝 가운데 하나가 변조에 둔감하다 — 대신 새 구조 equal-abs-sum-cases 를 두었다",
};

export const x401: HighExpansion = {
  lesson: "HC10401",
  same: {},
  more: {
    "entries-by-position": more<[number[][], Term[], number]>({
      domain:
        "2×3 행렬의 성분은 ±1~7, 식은 서로 다른 세 자리의 성분에 ±1~3을 곱한 합",
      when: "실제 잘못(행과 열을 바꿈, 두 행을 바꿈, 계수를 빠뜨림, 부호를 빠뜨림, 뺄 것을 더함)의 값이 넷 이상 다르다.",
      branch: "음수인 성분을 뺌 / 빼지 않음",
      load: "성분과 계수가 작아 한 줄 계산",
      each: () =>
        seats(
          span(0, 299).map((t) => {
            const d = digits("entries-by-position:A", t, 6, 14).map((v) =>
              nz(v, 7),
            );
            return [[d.slice(0, 3), d.slice(3, 6)], positions(t)] as const;
          }),
        ) as Iterable<[number[][], Term[], number]>,
      test: (...a) =>
        signPair(by("entries-by-position"))(...a) ||
        still("entries-by-position")(...a),
      twin: (A) => bag(A.flat()),
      // 행렬이 같으면(자리 · 부호 · 평행이동 · 배수를 지우고) 묻는 식만 달라도 같은 문항이다(검토 결정 2026-12-24).
      same: (A) => matKey(A.flat()),
      count: 5,
    }),
    "matrix-from-formula": more<
      [number, number, string, (i: number, j: number) => number]
    >({
      domain: "2×3 또는 3×2, 성분의 식은 i, j의 일차식 · ij · i² · j²을 쓴 식",
      when: "식이 i, j에 대하여 대칭이 아니고(바꾸어 넣은 행렬이 같지 않다) 실제 잘못의 행렬이 넷 다르다.",
      branch: "열이 행보다 많음 / 행이 열보다 많음",
      load: "성분의 절댓값 15 이하",
      each: () =>
        mix(
          grid2(
            [
              [2, 3],
              [3, 2],
            ] as const,
            FORMULAS,
          ).map(([[m, n], t]) => [m, n, t, fn(t)] as const),
          "matrix-from-formula",
        ).slice(0, 400) as [
          number,
          number,
          string,
          (i: number, j: number) => number,
        ][],
      test: (m, n, t, f) =>
        span(1, m).some((i) =>
          span(1, n).some((j) => Math.abs(f(i, j)) > 15),
        ) && "성분이 큼",
      // 행의 차례를 뒤집거나 전치하고 상수를 더한 식은 같은 문항이다(검토: 6 · 9 · 10, 7과 공개 10).
      twin: (m, n, t, f) => [
        bag(entriesOf(m, n, f)),
        shape(entriesOf(m, n, f)),
      ],
      same: (m, n, t, f) => matKey(entriesOf(m, n, f)),
      // 얼린 조건은 JSON 이라 함수가 null 이다. 식의 글에서 다시 만든다(문항은 그대로 — 2026-12-24 x1 올리기).
      revive: (m: number, n: number, t: string) => [m, n, t, fn(t)],
      count: 5,
    }),
    "piecewise-entries-sum": more<
      [number, number, string[], ((i: number, j: number) => number)[]]
    >({
      domain:
        "2×3 또는 3×2, 세 식은 서로 다른 i, j의 일차식 · ij · i² · j² · 상수",
      when: "세 식이 서로 다르다.",
      branch: "열이 행보다 많음 / 행이 열보다 많음",
      load: "성분의 절댓값 15 이하",
      each: () =>
        span(0, 399).map((t) => {
          const d = digits("piecewise-entries-sum", t, 4, FORMULAS.length);
          const [m, n] = d[3] % 2 ? [2, 3] : [3, 2];
          const texts = [FORMULAS[d[0]], FORMULAS[d[1]], FORMULAS[d[2]]];
          return [m, n, texts, texts.map(fn)];
        }),
      test: (m, n, texts, fs) =>
        (new Set(texts).size < 3 && "같은 식") ||
        (span(1, m).some((i) =>
          span(1, n).some(
            (j) => Math.abs(fs[i < j ? 0 : i === j ? 1 : 2](i, j)) > 15,
          ),
        ) &&
          "성분이 큼") ||
        still("piecewise-entries-sum")(m, n, texts, fs),
      twin: (m, n, texts, fs) => {
        const vs = entriesOf(m, n, (i, j) =>
          fs[i < j ? 0 : i === j ? 1 : 2](i, j),
        );
        return [bag(vs), shape(vs)];
      },
      same: (m, n, texts, fs) =>
        matKey(
          entriesOf(m, n, (i, j) => fs[i < j ? 0 : i === j ? 1 : 2](i, j)),
        ),
      // 얼린 조건은 JSON 이라 함수가 null 이다. 식의 글에서 다시 만든다(문항은 그대로 — 2026-12-24 x1 올리기).
      revive: (m: number, n: number, texts: string[]) => [
        m,
        n,
        texts,
        texts.map(fn),
      ],
      count: 5,
    }),
    "table-with-swapped-roles": more<[number[], number[], number, number]>({
      domain: "표의 수 3~21, 묻는 줄은 행(과일) 또는 열(가게)",
      when: "묻는 줄의 수가 정답과 달리 표의 같은 번호의 줄에서 읽히지 않는다(표 그대로 읽은 합이 다르다).",
      branch: "행의 합 / 열의 합",
      load: "두 수나 세 수의 합",
      each: () =>
        span(0, 199).map((t) => {
          const d = digits("table-with-swapped-roles", t, 8, 1000);
          const form = d[6] % 2;
          return [
            d.slice(0, 3).map(cellOf),
            d.slice(3, 6).map(cellOf),
            form,
            form ? 1 + (d[7] % 2) : 1 + (d[7] % 3),
          ];
        }),
      test: (first, second, form, k) => {
        const A = [0, 1, 2].map((i) => [first[i], second[i]]);
        const right = form
          ? A.reduce((s, r) => s + r[k - 1], 0)
          : A[k - 1].reduce((s, v) => s + v, 0);
        const T = [first, second];
        const flipped = form
          ? k <= 2
            ? T.reduce((s, r) => s + r[k - 1], 0)
            : NaN
          : k <= 2
            ? T[k - 1].reduce((s, v) => s + v, 0)
            : NaN;
        return right === flipped && "표 그대로 읽어도 같은 합";
      },
      twin: (first, second, form, k) => {
        const A = [0, 1, 2].map((i) => [first[i], second[i]]);
        const cells = form ? A.map((r) => r[k - 1]) : A[k - 1];
        return `${form}|${bag(cells)}`;
      },
      count: 3,
    }),
    "equal-with-three-letters": more<
      [number, number, number, number, number, number, number]
    >({
      domain: "a, b, c는 ±1~5, 계수 p, r, t는 2~4, (2, 2) 성분 ±1~6",
      when: "1−pr≠0(부호를 바꾸지 않은 풀이가 한 값으로 정해진다), tb−c≠0",
      branch: "c가 양수 / 음수",
      load: "연립일차방정식 한 번과 대입 한 번",
      each: () =>
        mix(
          span(0, 999).map((t) => {
            const d = digits("equal-with-three-letters", t, 7, 1000);
            return [
              nz(d[0] % 10, 5),
              nz(d[1] % 10, 5),
              nz(d[2] % 10, 5),
              2 + (d[3] % 3),
              2 + (d[4] % 3),
              2 + (d[5] % 3),
              nz(d[6] % 12, 6),
            ];
          }),
          "equal-with-three-letters",
        ),
      test: (a, b, c, p, r, t) =>
        (1 - p * r === 0 && "부호 실수의 풀이가 정해지지 않음") ||
        (t * b - c === 0 && "상수항 없음"),
      twin: (a, b, c, p, r, t) => `${p},${r},${t}|${signed([a, b, c])}`,
      count: 5,
    }),
    "equal-quadratic-pick": more<
      [number, number, number, number, number, number]
    >({
      domain: "x²=px+q의 두 정수근 ±1~6, y는 ±1~6, (2, 1) 성분 ±1~5",
      when: "두 근 가운데 하나만 y²의 조건을 만족시킨다. x, y는 0이 아니다.",
      branch: "큰 근이 맞음 / 작은 근이 맞음",
      load: "인수분해 한 번, 대입 두 번",
      each: () =>
        seats(
          mix(
            span(0, 1499).map((t) => {
              const d = digits("equal-quadratic-pick", t, 5, 1000);
              const [x1, x2, y, c] = [
                nz(d[0] % 12, 6),
                nz(d[1] % 12, 6),
                nz(d[2] % 12, 6),
                nz(d[3] % 10, 5),
              ];
              const x = d[4] % 2 ? x1 : x2;
              return [x1 + x2, -x1 * x2, x + y, y * y, c, x1, x2] as const;
            }),
            "equal-quadratic-pick",
          )
            .map(([p, q, r, s, c]) => [p, q, r, s, c] as const)
            .slice(0, 800),
        ) as Iterable<[number, number, number, number, number, number]>,
      // 검산이 x, y를 모두 넣어 보아 무거우므로 고르는 단계의 변조 검사는 쓰지 않는다(낸 문항에 변조 시험이 돈다).
      test: (...a) => (a[0] === 0 && "x의 항이 없음") || quadPair(...a),
      // x, y의 부호를 함께 바꾸면 p, r의 부호만 바뀐다.
      twin: (p, q, r, s) =>
        [`${p},${r}`, `${-p},${-r}`].sort()[0] + `|${q},${s}`,
      count: 5,
    }),
    "formula-with-unknowns": more<
      [number, number, number, number, [number, number], [number, number]]
    >({
      domain:
        "2×3 또는 3×2, m, n은 ±1~5, 주어진 성분과 묻는 성분은 서로 다른 자리",
      when: "주어진 성분의 식과 모든 성분의 합의 식이 한 쌍의 m, n을 정한다.",
      branch: "열이 행보다 많음 / 행이 열보다 많음",
      load: "연립일차방정식 한 번",
      each: () =>
        span(0, 599).map((t) => {
          const d = digits("formula-with-unknowns", t, 7, 1000);
          const [r, c] = d[0] % 2 ? [2, 3] : [3, 2];
          const at = (v: number) =>
            [1 + (v % r), 1 + (Math.floor(v / r) % c)] as [number, number];
          return [r, c, nz(d[1] % 10, 5), nz(d[2] % 10, 5), at(d[3]), at(d[4])];
        }),
      test: (m, n, p, q, g, a) =>
        (g.join() === a.join() && "같은 자리") ||
        still("formula-with-unknowns")(m, n, p, q, g, a),
      twin: (m, n, p, q) => `${m}${n}|${signed([p, q])}`,
      // «m에 곱해지는 행의 번호는 6이 … 더해지므로»는 주어와 서술어가 맞지 않는다(검토 47~51).
      patch: (item) =>
        retext(
          retext(
            item,
            "모든 성분에서 $m$에 곱해지는 행의 번호는 ",
            "행의 번호의 합 ",
          ),
          "같은 방법으로 $n$에 곱해지는 열의 번호는 ",
          "같은 방법으로 열의 번호의 합 ",
        ),
      count: 5,
    }),
    "absolute-entries-extremes": more<
      [number, number, [number, number], number]
    >({
      domain: "2×3 또는 3×2, 식 |ai+bj+k|의 a, b는 ±1~4, k는 ±1~9",
      when: "a₁₁의 값에서 나온 두 후보 가운데 부호의 조건이 하나만 고르고, 다른 후보로는 답이 달라진다.",
      branch: "가장 작은 값이 양수 / 0",
      load: "성분 여섯 개의 절댓값",
      each: () =>
        span(0, 599).map((t) => {
          const d = digits("absolute-entries-extremes", t, 4, 1000);
          const [m, n] = d[0] % 2 ? [2, 3] : [3, 2];
          return [m, n, [nz(d[1] % 8, 4), nz(d[2] % 8, 4)], nz(d[3] % 18, 9)];
        }),
      // 가장 작은 값이 0이면 가장 큰 값만 답해도 정답이 된다(검토 43~46). 늘린 문항은 0이 아닌 것만 고른다.
      test: (m, n, [a, b], k) =>
        (Math.min(...entriesOf(m, n, (i, j) => Math.abs(a * i + b * j + k))) ===
          0 &&
          "가장 작은 값이 0") ||
        still("absolute-entries-extremes")(m, n, [a, b], k),
      // 행렬을 뒤집은 것(2×3과 3×2, a와 b를 바꿈)과 식 전체의 부호를 바꾼 것은 같은 행렬이다.
      twin: (m, n, [a, b], k) => [
        [
          `${m}${n}|${signed([a, b, k])}`,
          `${n}${m}|${signed([b, a, k])}`,
        ].sort()[0],
        shape(entriesOf(m, n, (i, j) => Math.abs(a * i + b * j + k))),
      ],
      same: (m, n, [a, b], k) =>
        matKey(entriesOf(m, n, (i, j) => Math.abs(a * i + b * j + k))),
      // a+b=0이면 a₁₁=|k|라 «k=… 또는 k=…»가 두 번 적힌다(검토 45).
      patch: (item, m, n, [a, b]) =>
        a + b
          ? item
          : retext(
              item,
              /(\$k=-?\d+\$ 또는 \$k=-?\d+\$)이고, \$k=-?\d+\$ 또는 \$k=-?\d+\$이다\./,
              "$1이다.",
            ),
      // 늘리지 않는다(검토 2026-12-24 뒤): 가장 작은 값이 0인 조건을 빼면 남는 갈래가 «양수» 하나인데, 공개한 다섯 가운데
      // 넷이 이미 그 갈래라 한 갈래 절반 이하를 지키며 더할 수 있는 문항이 없다(고르기가 1/5에서 멈춘다).
      count: 0,
    }),
    "equal-power-sums": more<[number, number, number]>({
      domain: "x+y=s(±1~6), x²+y²=q(s²/2 이상 40 이하), (2, 1) 성분 ±1~6",
      when: "xy=(s²−q)/2가 0이 아닌 정수이고 판별식 s²−4xy가 0 이상이다(두 실수가 있다).",
      branch: "두 수의 곱이 양수 / 음수",
      load: "곱셈 공식의 변형 두 번",
      each: () =>
        mix(
          [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].flatMap((s) =>
            span(1, 40)
              .filter(
                (q) => 2 * q >= s * s && (s * s - q) % 2 === 0 && s * s !== q,
              )
              .flatMap((q) =>
                [-3, 2, 5].map((c) => [s, q, c] as [number, number, number]),
              ),
          ),
          "equal-power-sums",
        ),
      test: still("equal-power-sums"),
      twin: (s, q) => pair(s * s, 2 * q - s * s),
      same: (s, q) => [pair(s * s, 2 * q - s * s)],
      // x, y를 직접 구하는 풀이도 맞다(검토 52~56). 그 풀이에는 xy가 나오지 않으므로 두 기준의 다른 풀이로 둔다.
      patch: (item, s) => {
        const at = (k: number) => item.steps[k] as readonly string[];
        const elim = `$y=${s}-x$를 $x^2+y^2$의 식에 넣은 $x$에 대한 이차방정식을 풀어 $x$, $y$를 직접 구해도 이 기준의 점수를 준다.`;
        const cube = `구한 두 값을 각각 세제곱하여 더해도 된다.`;
        return remark(
          remark(item, 2, 2, `${at(2)[2]} ${elim}`),
          4,
          2,
          `${at(4)[2]} ${cube}`,
        );
      },
      count: 5,
    }),
    "equal-absolute-cases": more<
      [number, number, number, number, number, number, number, number]
    >({
      domain: "|x−p|=q, |y−r|=s의 p, r은 ±1~5, q, s는 1~6, (2, 1) 성분 ±1~5",
      when: "네 짝 가운데 x+y의 값이 주어진 값인 것이 하나뿐이다.",
      branch: "x가 큰 값 / 작은 값",
      load: "절댓값 방정식 둘, 네 짝의 합",
      each: () =>
        seats(
          span(0, 599).map((t) => {
            const d = digits("equal-absolute-cases", t, 7, 1000);
            return [
              nz(d[0] % 10, 5),
              1 + (d[1] % 6),
              nz(d[2] % 10, 5),
              1 + (d[3] % 6),
              d[4] % 2 ? 1 : -1,
              d[5] % 2 ? 1 : -1,
              nz(d[6] % 10, 5),
            ] as const;
          }),
        ) as Iterable<
          [number, number, number, number, number, number, number, number]
        >,
      test: still("equal-absolute-cases"),
      // x와 y를 바꾼 것, x, y의 부호를 함께 바꾼 것, 모든 수를 같은 배로 늘린 것, 절댓값 안의 식을 X=x−p,
      // Y=y−r로 옮긴 것(평행이동)은 같은 문항이다(검토 64 · 65). 남는 것은 두 우변의 비와 답이 되는 부호의 짝이다.
      twin: (p, q, r, s, sx, sy) => {
        const g = gcdAll([q, s]);
        const [a, b] = [(q / g) * sx, (s / g) * sy];
        return [
          [a, b],
          [b, a],
          [-a, -b],
          [-b, -a],
        ]
          .map((v) => v.join(","))
          .sort()[0];
      },
      count: 5,
    }),
    "real-root-count-entries": more<[number, number, [number, number], number]>(
      {
        domain: "2×3 또는 3×2, q=kj+c의 k는 −2~4(0 아님), c는 −6~6",
        when: "실제 잘못(중근을 둘로, 판별식의 부호, i와 j를 바꿈 …)의 값이 넷 이상 다르다.",
        branch: "중근인 성분이 있음 / 없음",
        load: "성분마다 판별식 하나",
        each: () =>
          seats(
            mix(
              grid2(
                [
                  [2, 3],
                  [3, 2],
                ] as const,
                grid2([-2, -1, 1, 2, 3, 4], span(-6, 6)),
              ).map(([[m, n], [k, c]]) => [m, n, [k, c]] as const),
              "real-root-count-entries",
            ),
          ) as Iterable<[number, number, [number, number], number]>,
        test: still("real-root-count-entries"),
        twin: (m, n, [k, c]) =>
          `${m}${n}|${JSON.stringify(span(1, m).map((i) => span(1, n).map((j) => Math.sign(i * i - (k * j + c)))))}`,
        count: 5,
      },
    ),
    "equal-no-solution": more<[number, number, number]>({
      domain: "m은 4, 9, 16, 25, 36, c는 −5~6(1 아님), d는 ±√m(c−1)",
      when: "k²=m인 두 k 가운데 하나에서만 해가 없다(다른 하나는 해가 무수히 많다).",
      branch: "양수인 k / 음수인 k",
      load: "대입 한 번, 경우 둘",
      each: () =>
        mix(
          [4, 9, 16, 25, 36].flatMap((m) =>
            span(-5, 6)
              .filter((c) => c !== 1)
              .flatMap((c) =>
                [1, -1].map(
                  (e) =>
                    [m, c, e * Math.sqrt(m) * (c - 1)] as [
                      number,
                      number,
                      number,
                    ],
                ),
              ),
          ),
          "equal-no-solution",
        ),
      test: still("equal-no-solution"),
      twin: (m, c) => `${m}|${c}`,
      count: 5,
    }),
    "equal-difference-of-squares": more<[number, number]>({
      domain: "a+b가 제곱수 d²(d는 1~8), a/d, a/d−d가 정수",
      when: "a, b는 0이 아니다(두 식을 나누는 다른 풀이가 쓰인다).",
      branch: "두 식의 값이 모두 양수 / 한 식의 값이 음수",
      load: "완전제곱식 하나, 경우 둘",
      each: () =>
        mix(
          span(-40, 60).flatMap((a) =>
            span(-40, 60).map((b) => [a, b] as [number, number]),
          ),
          "equal-difference-of-squares",
        ).filter(
          ([a, b]) =>
            a !== 0 &&
            b !== 0 &&
            Number.isInteger(Math.sqrt(a + b)) &&
            a + b > 0,
        ),
      test: still("equal-difference-of-squares"),
      // 두 수를 같은 배로 늘이면 두 값이 같은 제곱수배, x와 y를 바꾸면 두 값이 맞바뀐다.
      twin: (a, b) => {
        let g = 1;
        for (let k = 2; k * k <= Math.max(Math.abs(a), Math.abs(b)); k++)
          if (a % (k * k) === 0 && b % (k * k) === 0) g = k * k;
        return [a / g, b / g].sort((u, w) => u - w).join(",");
      },
      // 두 경우의 값이 같으면 «y를 0, 0으로»가 아니라 «두 경우 모두 y=0으로»라 쓴다(검토 78).
      patch: (item) =>
        retext(
          item,
          /\$y\$를 \$(-?\d+)\$, \$\1\$(으로|로) 구했다\./,
          "두 경우 모두 $y=$1$로 구했다.",
        ),
      count: 5,
    }),
    "identity-coefficients": more<[number, number, string]>({
      domain: "c의 두 후보 r, s는 ±1~6, 조건은 a, b의 부호나 크기",
      when: "r+s≠0, rs≠0이고 조건이 두 후보 가운데 하나만 고른다.",
      branch: "큰 근을 고름 / 작은 근을 고름",
      load: "계수 비교 셋, 이차방정식 하나",
      each: () =>
        mix(
          grid2(span(-6, 6), span(-6, 6)).flatMap(([r, s]) =>
            ["a>0", "a<0", "b>0", "b<0", "a<b", "a>b"].map(
              (c) => [r, s, c] as [number, number, string],
            ),
          ),
          "identity-coefficients",
        ).filter(([r, s]) => r !== s && r && s),
      // x, a, c의 부호를 함께 바꾸면 두 후보의 부호가 바뀐다(검토: 84와 공개 86).
      twin: (r, s) =>
        [
          [r, s],
          [-r, -s],
        ]
          .map((v) => v.sort((u, w) => u - w).join(","))
          .sort()[0],
      // c를 없애 b의 이차방정식으로 푸는 풀이도 맞다(검토 82~86).
      patch: (item, r, s) => {
        const p = r + s;
        const [lo, hi] = [Math.min(r, s), Math.max(r, s)];
        const at = (k: number) => item.steps[k] as readonly string[];
        const one = `$c$ 대신 $b$를 남겨 $b=${p === 1 ? "" : p === -1 ? "-" : p}c$에서 얻은 $c$를 $(1, 2)$ 성분의 등식에 넣고 $b$에 대한 이차방정식을 풀어 $b=${p * lo}$ 또는 $b=${p * hi}$를 구해도 이 기준의 점수를 준다.`;
        const two = `$b$의 두 후보로 풀었다면 후보마다 $c$, $a$를 구해 조건을 따져 하나를 골라도 된다.`;
        return remark(
          remark(item, 1, 2, `${at(1)[2]} ${one}`),
          2,
          2,
          `${at(2)[2]} ${two}`,
        );
      },
      count: 5,
    }),
    "equal-diagonal-natural-pairs": more<[number, number, number, number]>({
      domain: "xy=bx+ay+c의 a, b는 2~8, c는 ±1~24",
      when: "(x−a)(y−b)=c+ab>0이고 실제 잘못(음수인 짝을 빠뜨림, 0을 자연수로 …)의 개수가 넷 이상 다르다.",
      branch: "음수인 인수의 짝도 답이 됨 / 양수인 인수의 짝만 답이 됨",
      load: "약수 열두 개 이하",
      each: () =>
        seats(
          mix(
            grid2(
              grid2(span(2, 8), span(2, 8)),
              span(-24, 24).filter((c) => c),
            ).map(([[b, a], c]) => [b, a, c] as const),
            "equal-diagonal-natural-pairs",
          ).slice(0, 150),
        ) as Iterable<[number, number, number, number]>,
      // 검산이 x, y를 400까지 모두 넣어 보므로 고르는 단계의 변조 검사(`steady`)는 쓰지 않는다. 변조 시험은 낸 문항에 돈다.
      // x와 y를 바꾸면 a와 b가 맞바뀐다.
      twin: (b, a, c) => `${Math.min(a, b)},${Math.max(a, b)},${c}`,
      // «순서를 생각하지 않아»의 값이 양수인 짝만 센 것과 같으면 음수인 짝도 빠뜨린 것이다(검토 88 ①).
      patch: (item, b, a, c) => {
        const N = c + a * b;
        const sols: [number, number][] = [];
        for (let X = 1 - a; X <= Math.abs(N); X++)
          if (X && N % X === 0 && N / X >= 1 - b) sols.push([X, N / X]);
        const unordered = (list: [number, number][]) =>
          new Set(list.map(([u, w]) => [u, w].sort((x, y) => x - y).join()))
            .size;
        const all = unordered(sols);
        const pos = unordered(sols.filter(([X]) => X > 0));
        const from = `$${N}$을 두 정수의 곱으로 나타낼 때 순서를 생각하지 않아 $1\\times ${N}$과 $${N}\\times 1$을 한 가지로 보았다.`;
        return rewrong(item, from, (v) =>
          Number(String(v).replace(/\$/g, "")) === pos && pos !== all
            ? `두 수가 모두 음수인 경우를 따지지 않고, 순서도 생각하지 않아 $1\\times ${N}$과 $${N}\\times 1$을 한 가지로 보았다.`
            : from,
        );
      },
      count: 5,
    }),
    "absolute-entries-sum-parameter": more<
      [number, number, string, (i: number, j: number) => number, number]
    >({
      domain:
        "2×3 또는 3×2, 성분의 식은 i, j의 일차식 · ij · i² · j²을 쓴 식, 합 S는 가장 작은 합보다 큰 수",
      when: "f(k)=S인 k가 둘이고, 두 k가 기울기의 크기가 다른 구간에 있다.",
      branch: "값이 같은 성분이 있음 / 성분이 모두 다름",
      load: "성분 여섯 개, 구간 둘",
      each: () =>
        mix(
          grid2(
            [
              [2, 3],
              [3, 2],
            ] as const,
            FORMULAS,
          ).flatMap(([[m, n], t]) =>
            span(4, 30).map(
              (S) =>
                [m, n, t, fn(t), S] as [
                  number,
                  number,
                  string,
                  (i: number, j: number) => number,
                  number,
                ],
            ),
          ),
          "absolute-entries-sum-parameter",
        ).slice(0, 1500),
      test: still("absolute-entries-sum-parameter"),
      // 모든 성분에 같은 수를 더한 것(평행이동), 부호를 바꾼 것, 같은 배로 늘린 것은 같은 문항이고, 식이 같으면
      // 합만 달라도 같은 문항이다(검토 결정 — 94 · 96, 92 · 93 · 95와 공개 102 · 105).
      twin: (m, n, t, f) => shape(entriesOf(m, n, f)),
      // 늘리지 않는다(검토 2026-12-24 뒤): 합만 다른 것을 같은 문항으로 보면 «성분이 모두 다름» 갈래에 공개한 것과 꼴이
      // 다른 조건이 하나뿐이고(계수 4 · 5의 일차식과 합 40까지 넓혀도 같다), «값이 같은 성분이 있음»은 공개한 셋에
      // 하나만 더할 수 있어 고르기가 1/5에서 멈춘다. 다섯을 채우지 못하는 수로 한 갈래만 늘리지 않는다.
      count: 0,
    }),
  },
  // 둘째 묶음(x401cells · x401fill — 8b20506c1)은 맨 뒤에 붙인다 — 공개한 98문항의 고르기가 바뀌지 않는다.
  extra: [...x401Extra, ...x401Cells, ...x401Fill],
};
