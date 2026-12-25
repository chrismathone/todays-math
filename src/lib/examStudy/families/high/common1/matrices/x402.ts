/**
 * HC10402 행렬의 덧셈, 뺄셈, 실수배 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `m02a.ts` · `m02b.ts` · `m02c.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새
 * 구조는 `x402extra.ts`에 둔다. 행렬의 곱셈 · 단위행렬 · 거듭제곱은 쓰지 않는다.
 *
 * 총괄 기준(2026-12-24)을 처음부터 따른다.
 * - 늘린 문항은 유형마다 다섯 이하이다(상수만 다른 묶음은 다섯까지).
 * - 성분을 맞바꾸거나 행과 열을 맞바꾼 것, 실수배 · 부호만 다른 것은 같은 문항이다: `twin`이 자리 · 부호 · 공약수를
 *   지운 열쇠(`bag`, `signed`)로 막는다.
 * - 발문의 수 하나를 바꾸어도 답이 그대로인 조건은 고르지 않는다(`steady`).
 */
import { remark, retext } from "../../more";
import { more, type HighExpansion, type HighSpec } from "../../spec";
import { m02a } from "./m02a";
import { m02b } from "./m02b";
import { m02c } from "./m02c";
import { bag, digits, nz, seats, signed, steady } from "./xkit";
import { x402Cells } from "./x402cells";
import { x402Extra } from "./x402extra";
import { x402Fill } from "./x402fill";
import type { M } from "./kit";

const SPECS: readonly HighSpec[] = [...m02a, ...m02b, ...m02c];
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
const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** −k~k의 정수 넷으로 만든 2×2 행렬 */
const m2 = (salt: string, t: number, k: number): M => {
  const d = digits(salt, t, 4, 2 * k + 1).map((v) => v - k);
  return [d.slice(0, 2), d.slice(2, 4)];
};
/** 1~k의 자연수 넷으로 만든 2×2 행렬 */
const n2 = (salt: string, t: number, lo: number, hi: number): M => {
  const d = digits(salt, t, 4, hi - lo + 1).map((v) => v + lo);
  return [d.slice(0, 2), d.slice(2, 4)];
};
const flat = (...ms: readonly M[]) => ms.flatMap((m) => m.flat());
/** 행렬 둘의 성분이 모두 0이 아니고, 두 행렬이 서로의 실수배가 아니다. */
const fair = (A: M, B: M) => {
  const [a, b] = [A.flat(), B.flat()];
  return (
    (a.every((v) => v === 0) && "A가 영행렬") ||
    (b.every((v) => v === 0) && "B가 영행렬") ||
    (a.every((u, k) => a.every((w, l) => u * b[l] === w * b[k])) &&
      "두 행렬이 나란함")
  );
};

/**
 * 늘리지 않은 공개 유형과 까닭(보고서의 표와 같다). «잼:»으로 시작하는 것만 고르기를 돌려 잰 까닭이고, 나머지는 이번 판에서
 * 손대지 못한 것이다(조건의 짜임이 손으로 고른 글 · 표 · 보기에 묶여 있어 수만 바꾸는 고르기를 쓰려면 유형을 더 읽어야 한다).
 */
export const SKIP: Readonly<Record<string, string>> = {
  "lattice-count":
    "잼: 풀이가 «네 부등식은 x의 범위»로 적혀 있어 네 성분 모두에 x가 있는 조건만 쓸 수 있는데, 그러면 갈래가 하나뿐이라 pickMore 가 셋 이상을 고르지 못한다(정답 값 상한 floor(count/3))",
  "sq-sum-range-min":
    "잼: 최솟값을 묻는 객관식이라 실제 잘못의 값이 대개 정답보다 커서 정답이 ① · ②에 몰린다(늘린 다섯 가운데 넷이 ②). ②를 빼고 2만 조건을 보아도 셋뿐(꼭짓점이 정수인 조건이 드물다)",
  "equation-entry-sum":
    "이번 판에서 손대지 못함(X의 계수 · 이항 실수의 글이 조건마다 따로)",
  "formula-combination-sum":
    "이번 판에서 손대지 못함(성분의 식을 합친 글 merged 를 조건마다 맞춰야 함)",
  "combination-equal-unknowns":
    "이번 판에서 손대지 못함(문자 성분의 행렬과 답의 넷을 함께 맞춰야 함)",
  "simplify-then-compute":
    "이번 판에서 손대지 못함(괄호를 푼 식 · 흔한 오류의 식이 글로 주어짐)",
  "zero-combination-letters": "이번 판에서 손대지 못함",
  "combination-statements":
    "이번 판에서 손대지 못함(<보기> 세 명제의 참 · 거짓)",
  "price-rate-table": "이번 판에서 손대지 못함(표의 이름 · 비율이 글로 주어짐)",
  "bracket-equation": "이번 판에서 손대지 못함(괄호를 푼 식이 글로 주어짐)",
  "consistency-scalar": "이번 판에서 손대지 못함",
  "quadratic-scalar-common": "이번 판에서 손대지 못함",
  "club-two-terms": "이번 판에서 손대지 못함(두 표와 동아리 이름)",
  "many-solutions-k": "이번 판에서 손대지 못함(문자가 든 행렬)",
  "formula-params": "이번 판에서 손대지 못함(구간으로 나눈 식)",
  "weighted-scores": "이번 판에서 손대지 못함(두 표와 과목 이름)",
  "pair-system-statements": "이번 판에서 손대지 못함(<보기>)",
  "system-product-extreme": "이번 판에서 손대지 못함",
  "quadratic-entry-statements": "이번 판에서 손대지 못함(<보기>)",
  "common-root-param": "이번 판에서 손대지 못함",
};

export const x402: HighExpansion = {
  lesson: "HC10402",
  same: {},
  more: {
    "combination-of-two": more<[M, M, number, number]>({
      domain: "2×2 행렬의 성분은 −5~5, 곱하는 수 p, q는 ±1~4(|p|≠|q|)",
      when: "실제 잘못(부호를 바꿈, 곱할 수를 바꿈, 음수끼리의 곱, 계수를 빠뜨림, 한 행만 실수배)의 행렬이 넷 이상 다르다.",
      branch: "앞의 계수가 양수 / 음수",
      load: "성분의 절댓값 5 이하, 곱하는 수 4 이하",
      each: () =>
        span(0, 399).map((t) => {
          const d = digits("combination-of-two:pq", t, 2, 8).map((v) =>
            nz(v, 4),
          );
          return [
            m2("combination-of-two:A", t, 5),
            m2("combination-of-two:B", t, 5),
            d[0],
            d[1],
          ] as [M, M, number, number];
        }),
      test: (A, B, p, q) =>
        (Math.abs(p) === Math.abs(q) && "계수의 절댓값이 같음") ||
        ([A, B].some((m) => m.flat().filter((v) => v === 0).length > 1) &&
          "0인 성분이 둘 이상") ||
        fair(A, B) ||
        still("combination-of-two")(A, B, p, q),
      twin: (A, B, p, q) =>
        signed(flat(A, B).map((a, k) => (k < 4 ? p * a : q * a))),
      count: 5,
    }),
    "scalars-combination": more<[M, M, number, number, string]>({
      domain:
        "2×2 행렬의 성분은 −3~3, x, y는 ±1~5, 묻는 식은 x+y, x−y, xy, 2x+y, x+2y",
      when: "어느 성분이든 두 문자 가운데 하나는 있고, x, y가 하나로 정해진다.",
      branch: "문자가 하나뿐인 성분이 있음 / 모든 성분에 두 문자가 있음",
      load: "연립일차방정식 하나",
      each: () =>
        span(0, 399).map((t) => {
          const d = digits("scalars-combination:xy", t, 3, 10);
          const asks = ["x+y", "x-y", "xy", "2x+y", "x+2y"];
          return [
            m2("scalars-combination:A", t, 3),
            m2("scalars-combination:B", t, 3),
            nz(d[0], 5),
            nz(d[1], 5),
            asks[d[2] % 5],
          ] as [M, M, number, number, string];
        }),
      test: (A, B, x, y, ask) =>
        fair(A, B) || still("scalars-combination")(A, B, x, y, ask),
      twin: (A, B, x, y) => `${Math.abs(x)},${Math.abs(y)}`,
      count: 5,
    }),
    "two-equations-two-matrices": more<[M, M, number, number]>({
      domain: "2×2 행렬 A, B의 성분은 −4~4, 계수 k, m은 1~3",
      when: "흔한 오류의 계수가 0이 아니다.",
      branch: "공개한 유형과 같다",
      load: "한 행렬을 없애는 결합 하나",
      each: () =>
        span(0, 299).map((t) => {
          const d = digits("two-equations-two-matrices:km", t, 2, 3).map(
            (v) => v + 1,
          );
          return [
            m2("two-equations-two-matrices:A", t, 4),
            m2("two-equations-two-matrices:B", t, 4),
            d[0],
            d[1],
          ] as [M, M, number, number];
        }),
      test: (A, B, k, m) =>
        fair(A, B) || still("two-equations-two-matrices")(A, B, k, m),
      twin: (A, B) => `${bag(A.flat())}|${bag(B.flat())}`,
      // 성분을 문자로 놓고 자리마다 두 등식을 연립하는 풀이도 맞다(검토 16~20).
      patch: (item) => {
        const add = `$A$, $B$의 성분을 문자로 놓고 같은 자리끼리 두 등식을 연립하여 구해도 이 기준의 점수를 준다.`;
        let out = item;
        for (const at of out.steps
          .flatMap((l, i) => (typeof l === "string" ? [] : [i]))
          .slice(0, 2)) {
          const line = out.steps[at] as readonly string[];
          out = remark(out, at, 2, `${line[2]} ${add}`);
        }
        return out;
      },
      count: 5,
    }),
    "two-entry-conditions": more<
      [
        M,
        M,
        [number, number],
        [number, number],
        [number, number],
        number,
        number,
      ]
    >({
      domain:
        "2×2 행렬 A, B의 성분은 −4~4, 주는 두 자리와 묻는 자리는 서로 다른 세 자리, x, y는 ±1~5",
      when: "주는 두 자리의 등식으로 x, y가 하나로 정해진다.",
      branch: "한 조건에 문자가 하나뿐 / 두 조건에 모두 두 문자",
      load: "연립일차방정식 하나와 대입 한 번",
      each: () =>
        span(0, 799).map((t) => {
          const d = digits("two-entry-conditions:s", t, 4, 24);
          const order = [0, 1, 2, 3].sort(
            (u, w) =>
              digits("two-entry-conditions:o", t + u * 1000, 1, 97)[0] -
                digits("two-entry-conditions:o", t + w * 1000, 1, 97)[0] ||
              u - w,
          );
          const at = (k: number) =>
            [Math.floor(k / 2), k % 2] as [number, number];
          return [
            m2("two-entry-conditions:A", t, 4),
            m2("two-entry-conditions:B", t, 4),
            at(order[0]),
            at(order[1]),
            at(order[2]),
            nz(d[0] % 10, 5),
            nz(d[1] % 10, 5),
          ] as [
            M,
            M,
            [number, number],
            [number, number],
            [number, number],
            number,
            number,
          ];
        }),
      test: (A, B, p1, p2, q, x, y) => {
        const [i1, j1] = p1;
        const [i2, j2] = p2;
        return (
          (A[i1][j1] * B[i2][j2] - A[i2][j2] * B[i1][j1] === 0 &&
            "두 조건으로 x, y가 정해지지 않음") ||
          fair(A, B) ||
          still("two-entry-conditions")(A, B, p1, p2, q, x, y)
        );
      },
      twin: (A, B, p1, p2, q, x, y) =>
        `${Math.abs(x)},${Math.abs(y)}|${bag([A[q[0]][q[1]], B[q[0]][q[1]]])}`,
      count: 5,
    }),
    "largest-entry-minimum": more<[M, M]>({
      domain: "2×2 행렬 A, B의 성분은 −3~9",
      when: "공개한 유형의 조건(가장 큰 성분이 바뀌는 자리가 범위 안)을 만족시킨다.",
      branch: "공개한 유형과 같다",
      load: "일차함수 넷의 최댓값",
      each: () =>
        span(0, 599).map((t) => [
          n2("largest-entry-minimum:A", t, -3, 9),
          n2("largest-entry-minimum:B", t, -3, 9),
        ]) as [M, M][],
      test: (A, B) => fair(A, B) || still("largest-entry-minimum")(A, B),
      twin: (A, B) => `${bag(A.flat())}|${bag(B.flat())}`,
      count: 5,
    }),
    "natural-split-count": more<[M, number, number]>({
      domain: "2×2 행렬 A의 성분은 4~12, 조건 (다)의 계수 c는 1~3, p는 1~2",
      when: "공개한 유형의 조건을 만족시킨다.",
      branch: "공개한 유형과 같다",
      load: "성분마다 자연수의 개수를 세어 곱한다",
      each: () =>
        span(0, 399).map((t) => {
          const d = digits("natural-split-count:cp", t, 2, 6);
          return [
            n2("natural-split-count:A", t, 4, 12),
            1 + (d[0] % 3),
            1 + (d[1] % 2),
          ];
        }) as [M, number, number][],
      test: (A, c, p) => still("natural-split-count")(A, c, p),
      twin: (A, c, p) => `${bag(A.flat())}|${c}|${p}`,
      count: 5,
    }),
    "abs-equal-entries": more<[M, M, number]>({
      domain: "2×2 행렬 A, B의 성분은 −9~9",
      when: "공개한 유형의 조건을 만족시킨다.",
      branch: "공개한 유형과 같다",
      load: "절댓값이 같은 두 경우",
      each: () =>
        seats(
          span(0, 599).map(
            (t) =>
              [
                m2("abs-equal-entries:A", t, 9),
                m2("abs-equal-entries:B", t, 4),
              ] as [M, M],
          ),
        ) as Iterable<[M, M, number]>,
      test: (A, B, u) => fair(A, B) || still("abs-equal-entries")(A, B, u),
      twin: (A, B) => `${bag(A.flat())}|${bag(B.flat())}`,
      // 새 구조 abs-equal-entry-value와 같은 두 행렬을 막는 열쇠(공개한 다섯도 이 열쇠로 센다).
      same: (A, B) => [`abs-equal:${bag(A.flat())}|${bag(B.flat())}`],
      // 늘리지 않는다(검토 25~29): 공개한 풀이 함수는 크기 조건이 언제나 한 값만 남겨 «모든 t의 값의 합»이 그 t이고,
      // 보기를 t에 넣어 보기만 해도 정답만 남는다. 묻는 것을 바꾼 새 구조 abs-equal-entry-value로 이 칸을 채운다.
      count: 0,
    }),
    "abs-sum-min": more<[M, M]>({
      domain: "2×2 행렬 A의 성분은 −6~6, B의 성분은 −3~3",
      when: "공개한 유형의 조건을 만족시킨다.",
      branch: "공개한 유형과 같다",
      load: "꺾인 점 넷에서의 값",
      // 성분 a + tb 가 0이 되는 t(경계)가 정수이고 서로 다르도록, B의 성분 b와 경계 k를 먼저 고르고 a = −bk로 둔다.
      each: () =>
        span(0, 1999).flatMap((t) => {
          const b = digits("abs-sum-min:B", t, 4, 6).map((v) => nz(v, 3));
          const k = digits("abs-sum-min:k", t, 4, 9).map((v) => v - 4);
          if (new Set(k).size < 4) return [];
          const a = b.map((v, i) => -v * k[i]);
          return [
            [
              [a.slice(0, 2), a.slice(2, 4)],
              [b.slice(0, 2), b.slice(2, 4)],
            ] as [M, M],
          ];
        }),
      test: (A, B) => fair(A, B) || still("abs-sum-min")(A, B),
      twin: (A, B) => `${bag(A.flat())}|${bag(B.flat())}`,
      // 적힌 값은 식의 차례가 아니라 크기의 차례다(검토 40~44).
      patch: (item) =>
        retext(
          item,
          "$0$이 되는 $t$는 차례로",
          "$0$이 되는 $t$는 작은 것부터 차례로",
        ),
      count: 5,
    }),
    "integer-sq-min": more<[M, M, M]>({
      domain: "2×2 행렬 A, B의 성분은 −2~2, C의 성분은 −6~6",
      when: "공개한 유형의 조건을 만족시킨다.",
      branch: "공개한 유형과 같다",
      load: "이차식의 최솟값과 정수 격자점",
      // 공개한 유형은 같은 자리 성분의 곱의 합이 0인 A, B를 쓴다(x, y의 항이 갈린다). 그 짝만 먼저 남긴다.
      each: () =>
        span(0, 5999).flatMap((t) => {
          const A = m2("integer-sq-min:A", t, 2);
          const B = m2("integer-sq-min:B", t, 2);
          const dot = A.flat().reduce((s, a, k) => s + a * B.flat()[k], 0);
          return dot === 0
            ? [[A, B, m2("integer-sq-min:C", t, 6)] as [M, M, M]]
            : [];
        }),
      test: (A, B, C) => fair(A, B) || still("integer-sq-min")(A, B, C),
      twin: (A, B, C) => `${bag(A.flat())}|${bag(B.flat())}|${bag(C.flat())}`,
      patch: (item, A, B) => {
        // 0인 곱을 빼고 적는 틀이 곱이 모두 0일 때 식을 통째로 지웠다(검토 46 — «곱의 합이 $=0$»). 그때는 까닭을 글로 적는다
        // («0을 더함»을 막는 표기 검사가 있어 0인 곱을 늘어놓지 않는다).
        let out = retext(
          item,
          "같은 자리 성분의 곱의 합이 $=0$이므로",
          "같은 자리 성분은 어느 자리에서나 한쪽이 $0$이어서 곱이 모두 $0$이고, 곱의 합이 $0$이므로",
        );
        // 가장 가까운 정수를 까닭과 함께 고르면 끝나므로 반대쪽 정수의 확인은 만점의 조건이 아니다(검토 45~49 기준 3).
        const line = out.steps[3] as readonly string[];
        const opposite = / (꼭짓점의 반대쪽에 있는 정수 .*더 크다\.)$/.exec(
          line[0],
        );
        if (!opposite)
          throw Error("반대쪽 정수의 확인 문장을 찾지 못했습니다.");
        out = remark(out, 3, 0, line[0].slice(0, opposite.index));
        // 해설에는 남긴다(채점 줄이 아닌 줄로).
        return {
          ...out,
          steps: [
            ...out.steps.slice(0, 4),
            `참고로 ${opposite[1]}`,
            ...out.steps.slice(4),
          ],
        };
      },
      count: 5,
    }),
  },
  extra: [...x402Extra, ...x402Cells, ...x402Fill],
};
