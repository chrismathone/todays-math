/**
 * HC10303 조합 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `counting/k03a · k03b · k03c.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고,
 * 새 구조는 `x303extra.ts`에 둔다. HC10104 검토 뒤의 기준을 처음부터 따른다.
 * - 차시 전체 «같은 수» 열쇠(`More.same`): 세는 식의 수를 열쇠로 쓴다. 조합의 수는 `{}_{n}\mathrm{C}_{r}`와
 *   `{}_{n}\mathrm{C}_{n-r}`를 같게 본다. 곱으로 끝나는 셈(두 무리에서 뽑기 · 두 방향의 직선 · 평행한 두 직선 위의
 *   점)은 인수의 묶음(`prod:`)을 열쇠로 써서 다른 유형이라도 세는 식이 같으면 고르지 않는다.
 * - 유형 안의 열쇠(`twin`): 답에 쓰이는 값만. 두 무리의 이름만 바꾼 것(남학생과 여학생 · 두 방향의 직선 · 두 직선
 *   l과 m), 조합의 수가 같은 짝(`{}_{n}\mathrm{C}_{r}={}_{n}\mathrm{C}_{n-r}`)을 같게 본다.
 * - 판단이 같은 묶음(유형)은 늘린 것 다섯까지. 갈래의 판단이 정말 다른 유형(교사가 모자람 · 한 과목만으로 고를 수
 *   없음 · 직선과 삼각형 · 오후반이 경우를 줄임 · 직각삼각형이 아닌 것)만 갈래마다 다섯까지 둔다.
 * - 객관식의 정답 자리(`at`)는 다섯 자리를 모두 후보로 내고, 고르는 단계가 덜 쓰인 자리를 고른다.
 *
 * 늘리지 않는 유형: 없음. 조건이 좁은 유형(monotone-digit-numbers · triangles-sharing-no-side ·
 * diagonal-pairs-not-crossing · handshakes-except-partner)은 남은 조건만큼만 늘린다.
 */
import { remark, retext, seat } from "../more";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { C, P, cEq, pEq } from "./counting/kit";
import { k03a } from "./counting/k03a";
import { k03b } from "./counting/k03b";
import { k03c } from "./counting/k03c";
import { grid, span, spread } from "./grid";
import { firm, firmSpecs } from "./steady";
import { x303Extra } from "./x303extra";
import { x303Fill } from "./x303fill";
import { x303Fill2 } from "./x303fill2";
import { reviewed303 } from "./x303reviewed";

/** 조합의 수의 열쇠: n개에서 r개와 n-r개를 고르는 것은 같은 수 */
const cKey = (n: number, r: number) => `C${n},${Math.min(r, n - r)}`;
/** 곱으로 끝나는 셈의 열쇠(인수의 차례는 보지 않는다) */
export const prodKey = (...terms: readonly string[]) =>
  `prod:${[...terms]
    .filter((t) => t !== "C1,0" && !/^C\d+,0$/.test(t))
    .sort()
    .join("·")}`;
/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다. 처음 자리는 조건의 해시로 돌린다. */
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
/** 채점 줄 `at`의 다른 풀이 뒤에 다른 방법 하나를 더 적는다(늘린 판에서만 — HC10303 검토). */
const addAlt = (item: HighCase, at: number, text: string): HighCase => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return remark(item, at, 2, `${line[2]} ${text}`);
};
/** 평행한 두 줄(또는 l 위와 밖)의 점 p개, q개에서 세 점을 섞어 고르는 셈 p·qC2 + pC2·q 의 열쇠 */
const twoRowsKey = (p: number, q: number) =>
  `two3:${[p, q].sort((x, y) => x - y).join(",")}`;
/** 1~n 에서 세 수의 합의 홀짝: 셋을 고르는 무리 a개와 둘을 고르는 무리 b개로 aC3 + a·bC2 */
const parityKey = (n: number, odd: boolean) => {
  const [o, e] = [Math.ceil(n / 2), Math.floor(n / 2)];
  return odd ? `${o},${e}` : `${e},${o}`;
};
/** 두 무리 a명, b명에서 p명, q명을 뽑는 짝을 무리의 이름과 상관없이 */
const twoGroups = (a: number, p: number, b: number, q: number) =>
  [cKey(a, p), cKey(b, q)].sort().join("·");

/** 검토(9872d8d8c) 뒤에는 검토받은 조건 안에서만 고른다(`x303reviewed.ts`). */
export const x303: HighExpansion = reviewed303({
  lesson: "HC10303",
  // 발문의 수 하나를 1 늘려도 답이 같은 조건은 고르지 않는다(`steady.ts`).
  more: firm([...k03a, ...k03b, ...k03c], {
    /* ── 기본 ── */
    "boys-and-girls-representatives": more<
      [number, number, number, number, number]
    >({
      domain:
        "남학생 4~9명, 여학생 3~8명(합 14 이하), 뽑는 남학생 1~3명 · 여학생 1~3명",
      when: "뽑는 인원이 무리의 인원보다 적다. 오답의 «남녀를 바꾸어 뽑음»이 성립하려면 q ≤ a, p ≤ b.",
      branch: "여학생 한 명 / 두 명 이상",
      load: "남녀 합 14명 이하",
      each: () =>
        withAt(
          grid(span(4, 9), span(3, 8), span(1, 3), span(1, 3)).filter(
            ([a, b, p, q]) =>
              a + b <= 14 && p < a && q < b && q <= a && p <= b && p + q >= 3,
          ),
          "boys-and-girls-representatives",
        ),
      twin: (a, b, p, q) => twoGroups(a, p, b, q),
      same: (a, b, p, q) => [prodKey(cKey(a, p), cKey(b, q))],
      count: 5,
    }),
    "polygons-from-points-on-circle": more<[number, number, number]>({
      domain: "원 위의 점 6~13개, 삼각형 또는 사각형",
      when: "점이 꼭짓점의 수보다 많다.",
      branch: "삼각형 / 사각형",
      load: "점 13개 이하",
      each: () =>
        withAt(grid(span(6, 13), [3, 4]), "polygons-from-points-on-circle"),
      twin: (n, k) => cKey(n, k),
      same: (n, k) => [prodKey(cKey(n, k))],
      count: 5,
    }),
    "combination-equation-for-n": more<[number]>({
      domain: "(n-1)(n-2)=6a인 자연수 n(4~17)",
      when: "n이 3 이상이고 다른 근은 음수이다. 곱하는 수가 1이면 «1×»로 찍히므로 쓰지 않는다.",
      branch: "n이 홀수 / 짝수",
      load: "n은 17 이하",
      each: () =>
        spread(
          span(2, 45).map((a) => [a] as [number]),
          "combination-equation-for-n",
        ),
      test: (a) => {
        const n = span(3, 18).find((m) => (m - 1) * (m - 2) === 6 * a);
        return n === undefined && "n이 자연수가 아님";
      },
      twin: (a) => `${a}`,
      same: (a) => [`ceq3:${a}`],
      count: 3,
    }),
    "choose-most-souvenirs": more<[number, number]>({
      domain: "기념품 5~16개, 남기는 것 2개 또는 3개",
      when: "고르는 개수가 전체보다 적다.",
      branch: "두 개를 남김 / 세 개를 남김",
      load: "16개 이하",
      each: () =>
        spread(
          grid(span(6, 16), [2, 3]).map(
            ([n, m]) => [n, n - m] as [number, number],
          ),
          "choose-most-souvenirs",
        ),
      twin: (n, r) => cKey(n, r),
      same: (n, r) => [prodKey(cKey(n, r))],
      count: 5,
    }),
    "include-one-exclude-another": more<[number, number]>({
      domain: "학생 6~12명, 뽑는 학생 3~5명",
      when: "뽑는 학생은 전체보다 적다.",
      branch: "뽑는 인원 3 · 4 · 5명",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(6, 12), span(3, 5)).filter(([n, r]) => r < n - 1),
          "include-one-exclude-another",
        ),
      twin: (n, r) => cKey(n - 2, r - 1),
      same: (n, r) => [`fix1:${cKey(n - 2, r - 1)}`],
      // HC10303 검토: 기준 1의 흔한 오류(«A를 후보에 남겨 n-1명»)가 «B를 뺀 n-1명»에서 시작하는 맞는 풀이와 후보가
      // 같았다. 값이 맞는 풀이와 갈리는 오류로 바꾸고, A가 뽑히는 경우에서 A, B가 함께 뽑히는 경우를 빼는 풀이를
      // 두 기준의 다른 풀이에 더한다.
      patch: (item, n, r) => {
        const [a, b] = [C(n - 1, r - 1), C(n - 2, r - 2)];
        let out = remark(
          item,
          1,
          3,
          `A를 뽑아 두고도 A를 후보에 남겨 $${n - 1}$명 가운데에서 $${r - 1}$명을 뽑았다.`,
        );
        out = addAlt(
          out,
          1,
          `A가 뽑히는 경우에서 빼는 방법이면, A를 먼저 뽑아 두고 A를 뺀 나머지 $${n - 1}$명 가운데에서 $${r - 1}$명을 뽑는 경우는 $${cEq(n - 1, r - 1)}$가지이다.`,
        );
        return addAlt(
          out,
          2,
          `A가 뽑히는 경우에서 빼는 방법이면, 그 가운데 B도 함께 뽑히는 경우 $${cEq(n - 2, r - 2)}$가지를 빼어 $${a}-${b}=${a - b}$이다.`,
        );
      },
      count: 5,
    }),
    "polygon-diagonals": more<[number]>({
      domain: "6~16각형",
      when: "대각선이 꼭짓점의 수와 다르다(오각형은 대각선이 5개라 정답이 발문에 있다).",
      branch: "꼭짓점이 홀수 개 / 짝수 개",
      load: "16각형 이하",
      each: () =>
        spread(
          span(6, 16).map((n) => [n] as [number]),
          "polygon-diagonals",
        ),
      twin: (n) => `${n}`,
      same: (n) => [`diag:${n}`],
      count: 1,
    }),

    /* ── 응용 ── */
    "club-at-least-one": more<[number, number, number, number]>({
      domain:
        "수학 동아리 3~9명, 과학 동아리 2~6명(합 12 이하), 뽑는 인원 3명 또는 4명",
      when: "뽑는 인원이 수학 동아리 인원 이하이다(과학 동아리 회원이 없는 뽑기가 있다).",
      branch: "세 명 / 네 명을 뽑음",
      load: "합 12명 이하",
      each: () =>
        withAt(
          grid(span(3, 9), span(2, 6), [3, 4]).filter(
            ([a, b, r]) => a + b <= 12 && r <= a,
          ),
          "club-at-least-one",
        ),
      twin: (a, b, r) => `${a},${b},${r}`,
      same: (a, b, r) => [`comp:${a + b},${r},${a}`],
      count: 5,
    }),
    "pair-not-chosen-together": more<[number, number, number]>({
      domain: "학생 6~12명, 뽑는 학생 3명 또는 4명",
      when: "뽑는 학생이 전체보다 적다.",
      branch: "세 명 / 네 명을 뽑음",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(6, 12), [3, 4]).filter(([n, r]) => r < n),
          "pair-not-chosen-together",
        ),
      twin: (n, r) => `${n},${r}`,
      same: (n, r) => [`comp:${n},${r},${n - 2}|2`],
      count: 5,
    }),
    "handshakes-except-partner": more<[number]>({
      domain: "부부 3~9쌍",
      when: "악수한 두 사람이 있다. 공개한 판이 다섯 가운데 짝수 쌍을 넷 써서, 홀수 쌍을 늘려도 쓸 수 있는 것이 둘뿐이라 합쳐서 한 갈래가 절반을 넘는다. 늘리지 않는다.",
      branch: "부부가 홀수 쌍 / 짝수 쌍",
      load: "부부 10쌍 이하",
      each: () =>
        spread(
          span(3, 9)
            .filter((k) => k % 2 === 1)
            .map((k) => [k] as [number]),
          "handshakes-except-partner",
        ),
      twin: (k) => `${k}`,
      same: (k) => [`hand:${k}`],
      count: 0,
    }),
    "officers-and-committee": more<[number, number]>({
      domain: "학생 5~9명, 위원 2~4명",
      when: "회장 · 부회장을 뽑고 남은 학생이 위원 수 이상이다.",
      branch: "위원 두 명 / 세 명 이상",
      load: "학생 9명 이하",
      each: () =>
        spread(
          grid(span(5, 9), span(2, 4)).filter(
            ([n, r]) => r <= n - 2 && r < n - 2,
          ),
          "officers-and-committee",
        ),
      twin: (n, r) => `${n},${cKey(n - 2, r)}`,
      same: (n, r) => [prodKey(`P${n},2`, cKey(n - 2, r))],
      count: 3,
    }),
    "parallelograms-from-two-line-families": more<[number, number]>({
      domain: "두 방향의 직선 3~8개씩",
      when: "방향마다 직선이 둘 이상이다.",
      branch: "둘째 방향이 홀수 개 / 짝수 개",
      load: "직선 8개 이하",
      each: () =>
        spread(
          grid(span(3, 8), span(3, 8)).filter(([a, b]) => a !== b),
          "parallelograms-from-two-line-families",
        ),
      twin: (a, b) => [cKey(a, 2), cKey(b, 2)].sort().join("·"),
      same: (a, b) => [prodKey(cKey(a, 2), cKey(b, 2))],
      count: 3,
    }),
    "choose-performers-then-order": more<[number, number, number, number]>({
      domain:
        "가수 3~6명, 무용수 3~6명(합 9 이하), 뽑는 가수 1~3명 · 무용수 1~2명(합 4 이하)",
      when: "뽑는 인원이 무리의 인원보다 적다.",
      branch: "무용수 한 명 / 두 명",
      load: "공연하는 사람 4명 이하",
      each: () =>
        spread(
          grid(span(3, 6), span(3, 6), span(1, 3), [1, 2]).filter(
            ([a, b, p, q]) =>
              a + b <= 9 && p < a && q < b && p + q <= 4 && p + q >= 3,
          ),
          "choose-performers-then-order",
        ),
      twin: (a, b, p, q) => twoGroups(a, p, b, q),
      same: (a, b, p, q) => [prodKey(cKey(a, p), cKey(b, q), `F${p + q}`)],
      count: 5,
    }),

    /* ── 심화하 ── */
    "smallest-and-largest-fixed": more<[number, number, number, number]>({
      domain: "1~N(9~14)에서 3~5개, 가장 큰 수와 가장 작은 수의 차 d",
      when: "d ≥ r-1, d < N",
      branch: "사이에서 한 개 / 여러 개를 고름",
      load: "N은 14 이하",
      each: () =>
        withAt(
          grid(span(9, 14), span(3, 5), span(3, 12)).filter(
            ([N, r, d]) => d >= r && d < N - 1,
          ),
          "smallest-and-largest-fixed",
        ),
      twin: (N, r, d) => `${N - d},${cKey(d - 1, r - 2)}`,
      same: (N, r, d) => [prodKey(`n${N - d}`, cKey(d - 1, r - 2))],
      count: 5,
    }),
    "more-teachers-than-students": more<[number, number, number, number]>({
      domain: "교사 3~7명, 학생 3~7명(합 11 이하), 위원 3~6명",
      when: "교사가 학생보다 많은 뽑기가 있다. 학생이 위원보다 적으면 «학생만 뽑는 경우»가 0이라 오답이 «0을 뺀» 식이 되므로 학생은 위원 이상이다.",
      branch:
        "교사가 모자란 경우가 있음 / 없음 — 모자라면 그 경우를 지우는 판단이 더 든다",
      load: "합 11명 이하",
      each: () =>
        withAt(
          grid(span(3, 7), span(3, 7), span(3, 6)).filter(
            ([a, b, r]) => a + b <= 11 && r < a + b && b >= r,
          ),
          "more-teachers-than-students",
        ),
      twin: (a, b, r) => `${a},${b},${r}`,
      same: (a, b, r) => [`maj:${a},${b},${r}`],
      count: 3,
    }),
    "three-numbers-sum-parity": more<[number, boolean]>({
      domain: "1~N(6~14)에서 세 수, 합이 홀수 또는 짝수",
      when: "홀수와 짝수가 모두 셋 이상이거나 고를 수 있다.",
      branch: "합이 홀수 / 짝수",
      load: "N은 14 이하",
      each: () =>
        spread(grid(span(6, 14), [false, true]), "three-numbers-sum-parity"),
      // 세는 식 aC3 + a·bC2 의 (a, b)로 본다. 상한이 짝수이면 «합이 홀수»와 «합이 짝수»가 같은 셈이다(HC10303 검토).
      twin: (n, odd) => parityKey(n, odd),
      same: (n, odd) => [`par3:${parityKey(n, odd)}`],
      count: 5,
    }),
    "intersections-with-parallel-lines": more<[number, number, number]>({
      domain: "직선 7~14개, 평행한 직선 3~5개, 한 점에서 만나는 직선 3~5개",
      when: "평행한 직선과 한 점에서 만나는 직선의 합이 전체 이하. 평행한 직선은 셋 이상이다(재검토 165 · 167 · 168 — 둘이면 «평행한 짝을 빼지 않음»과 «한 점을 다시 더하지 않음»이 1 씩 지워져 정답이 된다).",
      branch: "세 직선 / 네 직선 이상이 한 점에서 만남",
      load: "직선 14개 이하",
      each: () =>
        spread(
          grid(span(7, 13), span(2, 5), span(3, 5)).filter(
            ([n, k, t]) => k + t <= n - 1,
          ),
          "intersections-with-parallel-lines",
        ),
      test: (_n, k) =>
        k < 3 && "평행한 직선이 둘이면 두 실수가 지워져 정답이 된다",
      twin: (n, k, t) => `${n},${k},${t}`,
      // 교점의 수 C(n,2) − C(k,2) − (C(t,2) − 1)은 평행한 직선과 한 점에서 만나는 직선의 수를 맞바꾸어도 같다.
      // 맞바꾼 것은 같은 문항으로 본다(공개 [12,4,5]와 늘린 [12,5,4] — 둘 다 51).
      same: (n, k, t) => [
        `meet:${n},${[k, t].sort((a, b) => a - b).join(",")}`,
      ],
      count: 5,
    }),
    "triangles-from-points-on-two-lines": more<[number, number]>({
      domain: "평행한 두 직선 위의 점 3~8개씩(합 11 이하)",
      when: "두 직선에 점이 셋 이상씩 있다.",
      branch: "m 위의 점이 세 개 / 네 개",
      load: "점 11개 이하",
      each: () =>
        spread(
          grid(span(3, 8), span(3, 8)).filter(
            ([p, q]) => p + q <= 11 && p !== q,
          ),
          "triangles-from-points-on-two-lines",
        ),
      twin: (p, q) => [p, q].sort().join(","),
      // points-with-one-collinear-row 의 삼각형(l 위와 밖에서 섞어 고름)과 같은 셈이다(HC10303 검토).
      same: (p, q) => [twoRowsKey(p, q)],
      count: 3,
    }),
    "at-least-two-subjects": more<[number, number, number, number]>({
      domain: "세 과목 문제집 2~6권(합 13 이하), 고르는 권수 3~4",
      when: "고르는 권수가 전체보다 적다.",
      branch:
        "한 과목만으로 고를 수 없는 과목이 있음 / 없음 — 그 과목의 경우를 지우는 판단이 더 든다",
      load: "합 13권 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 6), span(2, 6), [3, 4]).filter(
            ([a, b, c, r]) =>
              a + b + c <= 13 && a >= b && b >= c && r < a + b + c,
          ),
          "at-least-two-subjects",
        ),
      twin: (a, b, c, r) => `${[a, b, c].sort().join(",")},${r}`,
      same: (a, b, c, r) => [`mix:${[a, b, c].sort().join(",")},${r}`],
      // HC10303 검토: 판단이 같은 갈래가 다섯을 넘었다. 세 변 위의 점의 삼각형(새 구조)과 같은 수인 것은 열쇠가
      // 막고, 둘을 줄인다.
      count: 5,
    }),

    /* ── 심화중 ── */
    "monotone-digit-numbers": more<[boolean, number, number]>({
      domain: "자리의 숫자가 커지거나 작아지는 3~8자리 수",
      when: "고르는 숫자의 수가 쓸 수 있는 숫자보다 적다.",
      branch: "0을 쓸 수 있음 / 없음",
      load: "8자리 이하",
      each: () =>
        withAt(grid([false, true], span(3, 8)), "monotone-digit-numbers"),
      twin: (down, r) => (down ? cKey(10, r) : cKey(9, r)),
      same: (down, r) => [`mono:${down ? cKey(10, r) : cKey(9, r)}`],
      count: 1,
    }),
    "twins-never-together": more<[number, number, number]>({
      domain: "쌍둥이 3~7쌍, 뽑는 사람 3~6명",
      when: "뽑는 사람이 쌍의 수 이하이다.",
      branch: "세 명 / 네 명 이상을 뽑음",
      load: "쌍 7개 이하",
      each: () =>
        withAt(
          grid(span(3, 7), span(3, 6)).filter(([k, r]) => r <= k && r < k),
          "twins-never-together",
        ),
      twin: (k, r) => `${cKey(k, r)},${r}`,
      same: (k, r) => [prodKey(cKey(k, r), `T${r}`)],
      count: 1,
    }),
    "points-with-one-collinear-row": more<[boolean, number, number]>({
      domain: "점 6~12개, 한 직선 위의 점 3~7개",
      when: "한 직선 위의 점이 전체보다 적다.",
      branch:
        "직선 / 삼각형 — 직선은 l을 하나로 다시 세고, 삼각형은 l 위의 꼭짓점의 수로 나눈다",
      load: "점 12개 이하",
      each: () =>
        spread(
          grid([false, true], span(6, 12), span(3, 7)).filter(
            ([, n, k]) => k < n - 1,
          ),
          "points-with-one-collinear-row",
        ),
      // 삼각형은 l 위 k개와 밖 n-k개에서 섞어 고르는 셈이라 두 무리의 수만 본다(HC10303 검토 — 둘을 맞바꾼 것,
      // 평행한 두 직선 위의 점의 삼각형과 같은 수).
      twin: (tri, n, k) => (tri ? twoRowsKey(k, n - k) : `${tri},${n},${k}`),
      same: (tri, n, k) => [
        tri ? twoRowsKey(k, n - k) : `row1:${tri},${n},${k}`,
      ],
      count: 9,
    }),
    "two-classes-at-least-t": more<[number, number, number, number]>({
      domain:
        "오전반 3~8명, 오후반 3~8명(합 12 이하), 뽑는 인원 4~7명, 반마다 2명 이상",
      when: "두 반에서 각각 t명 이상 뽑는 경우가 있다.",
      branch: "오후반 학생 수가 경우를 줄임 / 인원 조건만으로 정해짐",
      load: "합 12명 이하",
      each: () =>
        spread(
          grid(span(3, 8), span(3, 8), span(4, 7), [2, 3]).filter(
            ([a, b, r, t]) =>
              a + b <= 12 &&
              2 * t <= r &&
              r < a + b &&
              t <= b &&
              t <= a &&
              // 나누는 경우가 하나뿐이거나 조건이 저절로 성립하는 것은 뺀다(HC10303 검토).
              span(t, r - t).filter((i) => i <= a && r - i <= b).length >= 2 &&
              !(Math.max(0, r - b) >= t && Math.max(0, r - a) >= t),
          ),
          "two-classes-at-least-t",
        ),
      twin: (a, b, r, t) => `${a},${b},${r},${t}`,
      same: (a, b, r, t) => [`least2:${a},${b},${r},${t}`],
      // 넷째는 공개한 판과 합쳐 두 갈래가 모두 절반에 닿아 고를 수 없다(갈래 절반 상한).
      count: 3,
    }),
    "triangles-sharing-no-side": more<[number]>({
      domain: "정6~13각형",
      when: "정답이 중간값과 다르다.",
      branch: "꼭짓점이 홀수 개 / 짝수 개",
      load: "13각형 이하",
      each: () =>
        spread(
          span(6, 13).map((n) => [n] as [number]),
          "triangles-sharing-no-side",
        ),
      twin: (n) => `${n}`,
      same: (n) => [`noside:${n}`],
      count: 0,
    }),
    "rectangles-not-squares-in-grid": more<[number, number]>({
      domain: "가로 2~6칸, 세로 2~5칸",
      when: "가로가 세로 이상이다(돌린 모눈은 같은 문항).",
      branch: "세로가 두 칸 / 세 칸 이상",
      load: "6칸 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 5)).filter(([w, h]) => w >= h),
          "rectangles-not-squares-in-grid",
        ),
      twin: (w, h) => [w, h].sort().join(","),
      same: (w, h) => [`rect:${[w, h].sort().join(",")}`],
      count: 3,
    }),

    /* ── 심화상 ── */
    "no-two-consecutive-numbers": more<[number, number, number]>({
      domain: "1~N(7~14)에서 3~6개",
      when: "N ≥ 2r",
      branch: "자리가 고를 수의 두 배 이상 / 적음",
      load: "N은 14 이하",
      each: () =>
        withAt(
          // 답이 10 이하이면 몇 가지를 적어 보기만 해도 정답이 남는다(HC10303 검토).
          grid(span(7, 14), span(3, 6)).filter(
            ([n, r]) => n >= 2 * r && C(n - r + 1, r) > 10,
          ),
          "no-two-consecutive-numbers",
        ),
      twin: (n, r) => cKey(n - r + 1, r),
      same: (n, r) => [`gap:${cKey(n - r + 1, r)}`],
      // 자리를 «고르지 않은 수 + 2»로 센 오답에 까닭을 적는다(HC10303 검토).
      patch: (item) => ({
        ...item,
        wrong: (item.wrong ?? []).map((w): Wrong =>
          w[1].startsWith("자리를 $")
            ? [
                w[0],
                `고르지 않은 수마다 자리를 하나씩 두고 양 끝의 자리 둘을 따로 더해 ${w[1]}`,
              ]
            : w,
        ),
      }),
      count: 3,
    }),
    "right-triangles-in-regular-polygon": more<[number, boolean, number]>({
      domain: "꼭짓점이 4의 배수인 정8~24각형",
      when: "원의 중심이 쓸모 있는 조건이다(꼭짓점이 4의 배수). 공개한 판이 다섯 가운데 «중심을 꼭짓점으로 쓸 수 있음»을 넷 써서, 다른 갈래로 늘릴 수 있는 것이 하나뿐이라 합쳐서 한 갈래가 절반을 넘는다. 늘리지 않는다.",
      branch: "직각삼각형이 아닌 것 / 직각삼각형",
      load: "24각형 이하",
      each: () =>
        withAt(
          grid([8, 12, 16, 20, 24], [false, true]),
          "right-triangles-in-regular-polygon",
        ),
      twin: (n, not) => `${n},${not}`,
      same: (n, not) => [`rtri:${n},${not}`],
      count: 0,
    }),
    "three-numbers-sum-multiple-of-three": more<[number, number]>({
      domain: "lo 이상 hi 이하(1~20, 7개 이상)",
      when: "세 수를 고를 수 있다.",
      branch: "세 무리의 개수가 같음 / 다름",
      load: "hi는 20 이하",
      each: () =>
        spread(
          grid(span(1, 12), span(8, 20)).filter(([lo, hi]) => hi - lo >= 6),
          "three-numbers-sum-multiple-of-three",
        ),
      // 답은 나머지가 0 · 1 · 2인 수의 개수로만 정해진다. 개수의 묶음(차례 없이)이 같으면 같은 문항이다.
      twin: (lo, hi) =>
        [0, 1, 2]
          .map((r) => span(lo, hi).filter((v) => v % 3 === r).length)
          .sort()
          .join(","),
      // 세 수의 묶음을 «짝»이라 하지 않는다(HC10303 검토).
      patch: (item) => retext(item, "나머지의 짝이", "나머지의 구성이"),
      same: (lo, hi) => [
        `mod3:${[0, 1, 2]
          .map((r) => span(lo, hi).filter((v) => v % 3 === r).length)
          .sort()
          .join(",")}`,
      ],
      count: 3,
    }),
    "every-team-represented": more<[number, number, number, number]>({
      domain: "세 팀 2~6명(합 13 이하), 뽑는 인원 4~5명",
      when: "세 팀에서 모두 뽑힐 수 있다.",
      branch: "팀의 인원이 모자란 짝이 있음 / 모든 짝이 가능함",
      load: "합 13명 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 6), span(2, 6), [4, 5]).filter(
            ([a, b, c, r]) => a + b + c <= 13 && r < a + b + c,
          ),
          "every-team-represented",
        ),
      twin: (a, b, c, r) => `${[a, b, c].sort().join(",")},${r}`,
      same: (a, b, c, r) => [`team3:${[a, b, c].sort().join(",")},${r}`],
      // 세 팀의 인원을 «짝»이라 하지 않는다(HC10303 검토).
      patch: (item) =>
        retext(
          retext(item, /합이 (\$\d+\$)인 짝은/g, "합이 $1인 인원의 구성은"),
          "인원의 짝이",
          "인원의 구성이",
        ),
      count: 5,
    }),
    "choose-and-seat-children-apart": more<[number, number, number, number]>({
      domain:
        "어른 3~7명, 어린이 3~6명(합 10 이하), 어른 2~4명 · 어린이 2~3명(합 6 이하)",
      when: "어린이 수가 어른 수 + 1 이하이다.",
      branch: "어린이 두 명 / 세 명",
      load: "줄에 서는 사람 6명 이하",
      each: () =>
        spread(
          grid(span(3, 7), span(3, 6), span(2, 4), [2, 3]).filter(
            ([a, b, p, q]) =>
              a + b <= 10 && p + q <= 6 && q <= p + 1 && p < a && q < b,
          ),
          "choose-and-seat-children-apart",
        ),
      twin: (a, b, p, q) => `${cKey(a, p)},${cKey(b, q)},${p},${q}`,
      same: (a, b, p, q) => [
        prodKey(cKey(a, p), cKey(b, q), `F${p}`, `P${p + 1},${q}`),
      ],
      // HC10303 검토: 뽑으면서 바로 세우는 맞는 풀이에는 «뽑는 경우의 수»가 나오지 않는다. 두 기준의 다른 풀이에 더한다.
      patch: (item, a, b, p, q) => {
        const out = addAlt(
          item,
          1,
          `뽑으면서 바로 세우는 방법이면, 어른 $${p}$명을 뽑아 한 줄로 세우는 경우는 $${pEq(a, p)}$가지이다.`,
        );
        return addAlt(
          out,
          2,
          `뽑으면서 바로 세우는 방법이면, 세운 어른 사이와 양 끝의 자리 $${p + 1}$개 가운데 어린이가 설 $${q}$개를 고르는 $${cEq(p + 1, q)}$가지에, 어린이 $${q}$명을 뽑아 그 자리에 차례로 세우는 $${pEq(b, q)}$가지를 곱해 $${P(a, p)}\\times ${C(p + 1, q)}\\times ${P(b, q)}=${P(a, p) * C(p + 1, q) * P(b, q)}$이다.`,
        );
      },
      count: 5,
    }),
    "diagonal-pairs-not-crossing": more<[number]>({
      domain: "볼록 5~12각형",
      when: "대각선이 둘 이상이고 검산의 같음 조건을 지난다.",
      branch: "꼭짓점이 홀수 개 / 짝수 개",
      load: "12각형 이하",
      each: () =>
        spread(
          span(5, 12).map((n) => [n] as [number]),
          "diagonal-pairs-not-crossing",
        ),
      twin: (n) => `${n}`,
      same: (n) => [`dcross:${n}`],
      count: 0,
    }),
  }),
  // 둘째 묶음(`x303fill.ts`)은 첫 묶음 뒤에, 셋째 묶음(`x303fill2.ts`)은 둘째 묶음 뒤에 고른다 — 앞의 문항이 고른
  // 조건과 정답 자리는 그대로이다.
  extra: firmSpecs([...x303Extra, ...x303Fill, ...x303Fill2]),
  same: {},
});
