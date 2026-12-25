/**
 * HC10212 이차함수의 최대·최소(1) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `q12.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x12extra.ts`에
 * 둔다. 차시 전체 «같은 꼴» 열쇠(`xsame.ts`의 `core` · `geo`)로 평행이동 · 좌우 대칭 · 함숫값의 배수와 더하는 상수만
 * 다른 문항, 같은 함수와 범위에서 묻는 값만 다른 문항, 조건과 답을 맞바꾼 문항을 막는다. 범위에서 최댓값과
 * 최솟값을 구하는 단순한 유형은 열쇠(`f:`)를 함께 써서 차시 전체에서 같은 꼴을 한 번만 쓴다.
 *
 * 한 유형에서 «상수만 달라 판단이 같은 묶음»은 늘린 문항만 세어 갈래마다 다섯까지다(총괄 기준). 좌우 대칭이나
 * 부호만 다른 갈래는 한 갈래로 센다.
 *
 * 늘리지 않는 유형과 까닭:
 * - statements-on-moving-axis: 발문 다섯이 공개한 판의 `movings` 표에 얼려 있어 조건으로 늘릴 수 없다.
 * - largest-gap-between-graphs: 답이 이차항의 계수와 두 교점 사이의 거리로만 정해지고(|a|d²/4), 직선과 교점의 자리는
 *   답에 닿지 않는다. 계수와 거리를 바꾼 것은 모두 함숫값의 배수이다.
 * - larger-of-two-functions(HC10212 재검토 4로 뺐다): 위로 볼록한 늘린 문항은 h(x)의 최댓값과 최솟값이 모두 범위의 양
 *   끝(직선 위)에서 나와 직선의 양 끝 값만 더하면 답이었다. 꼭짓점이 최댓값을 정하는 조건은 그림의 정수 끝과 정수 답으로는
 *   없고(꼭짓점의 값이 분수이거나 직선의 끝 값과 같다), 아래로 볼록인 «꼭짓점이 없음» 갈래는 공개한 판이 이미 반을 채웠다.
 */
import { reline, remark, retext, rewrong } from "../../more";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { grid, span } from "../grid";
import {
  at,
  compare,
  ends,
  factorT,
  lineT,
  opens,
  peak,
  quadT,
  split,
  top,
  vertexT,
  type Tri,
} from "./kit";
import {
  axisInCriterion,
  core,
  eul,
  geo,
  keepFive,
  pick,
  ranges,
  within,
} from "./xsame";
import { q12 } from "./q12";
import { x12Extra } from "./x12extra";
import { guarded } from "./xmut";

const A = [1, -1, 2, -2, 3, -3];
const UNDER = [0, 1, 2, 3, 4];
/** 축이 범위의 끝에 있지 않다 */
const off = (h: number, lo: number, hi: number) => h !== lo && h !== hi;
const inside = (h: number, lo: number, hi: number) => lo < h && h < hi;
/**
 * 오답을 다시 지을 때 실제 잘못이 넷보다 적으면 보기를 비운다(고르는 단계가 `realWrong`으로 버린다). 공개한 조건을
 * 다시 만들 때(갈래와 답을 셀 때)는 보기를 쓰지 않으므로 던지지 않는다.
 */
const resplit = (item: HighCase, make: () => HighCase["wrong"]): HighCase => {
  try {
    return { ...item, wrong: make() };
  } catch {
    return { ...item, wrong: [] };
  }
};
/** 꼭짓점과 양 끝의 함숫값 */
const values = (f: Tri, lo: number, hi: number) => [
  at(f, lo),
  at(f, hi),
  top(f)[1],
];
/** (a, h, k, [lo, hi], under)의 후보 */
const basic = (salt: string, maxL = 7, ks = span(-5, 5)) =>
  pick(
    grid(A, span(-3, 4), ks, ranges(-4, 3, maxL), UNDER).map(
      ([a, h, k, [lo, hi], u]) =>
        [a, h, k, lo, hi, u] as [
          number,
          number,
          number,
          number,
          number,
          number,
        ],
    ),
    salt,
  );
type Six = [
  a: number,
  h: number,
  k: number,
  lo: number,
  hi: number,
  under: number,
];

/** 고르기 전에 발문 변조 거름(`xmut.ts`)을 지나게 한다. */
export const x12: HighExpansion = guarded(
  {
    lesson: "HC10212",
    more: {
      "sum-of-extremes": more<Six>({
        domain: "a는 ±1~3, 축 -3~4, k는 -5~5, 범위의 길이 2~7",
        when: "축이 범위의 끝에 있지 않다. 함숫값의 절댓값 30 이하",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 30 이하",
        each: () => basic("sum-of-extremes"),
        test: (a, h, k, lo, hi) =>
          (!off(h, lo, hi) && "축이 끝") ||
          (!within(30, ...values(peak(a, h, k), lo, hi)) && "값이 큼"),
        twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
        same: (_a, h, _k, lo, hi) => [core(h, lo, hi)],
        // 늘리지 않는다(HC10212 검토): 공개한 다섯 가운데 넷이 축이 범위 안이라 늘릴 수 있는 것은 축이 밖인 꼴뿐인데,
        // 축이 밖이라 양 끝만 견주는 문항은 차시 전체에서 다섯까지이고 같은 꼴(`f:`)을 앞 유형들이 썼다.
        count: 0,
      }),
      "range-read-from-graph": more<Six>({
        domain: "a는 ±1~3, 축 -3~4, k는 -5~5, 범위의 길이 2~6",
        when: "축이 범위의 끝에 있지 않다. 함숫값의 절댓값 20 이하(그림의 높이)",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 20 이하",
        each: () => basic("range-read-from-graph", 6),
        // HC10212 검토: 범위의 끝이 0이면 그림의 원점에 «0»과 «O»가 함께 적힌다.
        test: (a, h, k, lo, hi) =>
          (!off(h, lo, hi) && "축이 끝") ||
          (!within(20, ...values(peak(a, h, k), lo, hi)) && "값이 큼") ||
          ((lo === 0 || hi === 0) && "끝이 0") ||
          // 공개한 다섯 가운데 셋이 축이 범위 안이어서, 하나를 더하면 그 갈래가 절반을 넘는다.
          (lo < h && h < hi && "축이 안(갈래 상한)"),
        twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
        same: (_a, h, _k, lo, hi) => [core(h, lo, hi)],
        // 공개한 판의 «꼭짓점과 가까운 끝의 함숫값을 썼다» · 절댓값을 씌운 합과 곱은 설명대로 계산한 값이 아니다.
        patch: (
          item: HighCase,
          a: number,
          h: number,
          k: number,
          lo: number,
          hi: number,
          under: number,
        ) => {
          const f = peak(a, h, k);
          const e = ends(f, lo, hi);
          const gaps = [lo, hi].map((x) => Math.abs(at(f, x) - k));
          const v = e.max - e.min;
          // 공개한 판과 합쳐 정답이 ④에 쏠려(늘리기 전 시험에서 4/8) 늘린 판은 정답이 ④(작은 오답 셋)에 오지 않게 고른다.
          const seat = (w: HighCase["wrong"]) =>
            (w ?? []).filter(([x]) => Number(x) < v).length;
          return resplit(item, () => {
            const w = pickSeat(under);
            if (seat(w) !== 3) return w;
            const other = pickSeat(under < 2 ? 4 : 1);
            if (seat(other) === 3) throw Error("정답이 ④에만 놓인다");
            return other;
          });
          function pickSeat(u: number) {
            return split(
              v,
              [
                [
                  Math.abs(at(f, hi) - at(f, lo)),
                  "꼭짓점을 살피지 않고 양 끝의 함숫값의 차를 구했다.",
                ],
                [
                  Math.min(...gaps),
                  "꼭짓점의 함숫값과 꼭짓점에 더 가까운 끝의 함숫값의 차를 구했다.",
                ],
                [
                  Math.max(...gaps),
                  "꼭짓점이 범위에 드는지 살피지 않고 꼭짓점의 함숫값과 축에서 먼 끝의 함숫값의 차를 구했다.",
                ],
                [e.max + e.min, "두 값의 차가 아니라 합을 구했다."],
                [e.max, "최솟값을 빼지 않고 최댓값만 답했다."],
                [hi - lo, "함숫값이 아니라 범위의 양 끝의 차를 구했다."],
                [Math.abs(e.max) + Math.abs(e.min), "두 값의 절댓값을 더했다."],
                [e.max * e.min, "두 값의 차가 아니라 곱을 구했다."],
              ],
              u,
              0,
            );
          }
        },
        // 공개한 다섯 가운데 넷이 축이 범위 안이라 늘린 문항은 축이 밖인 꼴이다. 그림에서 범위를 읽는 문항이라 축이
        // 밖인 다섯과 따로 센다(HC10212 검토). 그림의 높이(20 이하) 안에서 차시 전체 `f:` 꼴과 겹치지 않는 것은 하나인데,
        // 공개한 다섯 가운데 넷이 축이 안이어서 여섯이 되면 그 갈래가 절반을 넘는다. 늘리지 않는다(검토 반영 뒤 0).
        count: 0,
      }),
      "difference-when-axis-outside": more<
        [number, number, number, number, number]
      >({
        domain: "a는 ±1~3, 축 -3~4, k는 -5~5, 범위의 길이 2~6",
        when: "축이 범위 밖에 있다(끝도 아님). 함숫값의 절댓값 40 이하",
        branch: "축이 범위의 왼쪽 / 오른쪽(좌우 대칭이므로 한 갈래로 센다)",
        load: "함숫값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(A, span(-3, 4), span(-5, 5), ranges(-4, 4, 6)).map(
              ([a, h, k, [lo, hi]]) =>
                [a, h, k, lo, hi] as [number, number, number, number, number],
            ),
            "difference-when-axis-outside",
            60000,
          ),
        // 차시 전체 `f:` 꼴을 피하려고 축에서 먼 끝이 더 먼 꼴까지 본다(함숫값 50 이하).
        test: (a, h, k, lo, hi) =>
          (!(h < lo || h > hi) && "축이 범위 안") ||
          (!within(50, ...values(peak(a, h, k), lo, hi)) && "값이 큼"),
        twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
        same: (_a, h, _k, lo, hi) => [core(h, lo, hi)],
        // 축이 밖이라 양 끝만 견주는 문항은 차시 전체에서 다섯까지이다(HC10212 검토). 차시 전체 `f:` 꼴과 겹치지
        // 않는 것은 하나이다.
        count: 1,
      }),
      "minimum-from-given-maximum": more<
        [number, number, number, number, number]
      >({
        domain: "a는 ±1~2, 축 -3~3, 범위의 길이 2~6, k는 ±1~6",
        when: "축이 범위 안에 있다(공개한 판의 해설이 꼭짓점의 함숫값을 견준다).",
        branch: "양 끝에서 최댓값(a>0) / 꼭짓점에서 최댓값(a<0)",
        load: "함숫값의 절댓값 30 이하",
        each: () =>
          pick(
            grid([1, -1, 2, -2], span(-3, 3), ranges(-4, 2, 6), [
              ...span(-6, -1),
              ...span(1, 6),
            ]).map(
              ([a, h, [lo, hi], k]) =>
                [a, h, lo, hi, k] as [number, number, number, number, number],
            ),
            "minimum-from-given-maximum",
          ),
        test: (a, h, lo, hi, k) =>
          (!inside(h, lo, hi) && "축이 범위 밖") ||
          (!within(30, ...values(peak(a, h, k), lo, hi)) && "값이 큼") ||
          (at(peak(a, h, 0), lo) === at(peak(a, h, 0), hi) &&
            "두 끝 값이 같음"),
        twin: (_a, h, lo, hi) => core(h, lo, hi),
        same: (_a, h, lo, hi) => [core(h, lo, hi)],
        // 늘리지 않는다: 축이 범위 안에 있는 «같은 꼴»(`f:`)을 공개한 문항과 앞 유형들이 모두 썼다(HC10212 검토로
        // 차시 전체 열쇠를 켠 뒤 남는 것이 없다).
        count: 0,
      }),
      "extremes-with-positions": more<[number, number, number, number, number]>(
        {
          domain: "a는 ±1~3, 축 -3~4, k는 -5~5, 범위의 길이 2~7",
          when: "축이 범위의 끝에 있지 않고 두 끝 값이 다르다(최댓값을 가지는 x가 하나).",
          branch: "꼭짓점이 범위 안에 있음 / 없음",
          load: "함숫값의 절댓값 30 이하",
          each: () =>
            pick(
              grid(A, span(-3, 4), span(-5, 5), ranges(-4, 3, 7)).map(
                ([a, h, k, [lo, hi]]) =>
                  [a, h, k, lo, hi] as [number, number, number, number, number],
              ),
              "extremes-with-positions",
              60000,
            ),
          test: (a, h, k, lo, hi) => {
            const f = peak(a, h, k);
            return (
              (!off(h, lo, hi) && "축이 끝") ||
              (at(f, lo) === at(f, hi) && "두 끝 값이 같음") ||
              (!within(50, ...values(f, lo, hi)) && "값이 큼")
            );
          },
          twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
          same: (_a, h, _k, lo, hi) => [core(h, lo, hi)],
          // 공개한 다섯이 축이 안 셋 · 밖 둘이라 하나를 더하면 축이 밖인 꼴이다. 축이 밖인 다섯에 든다(HC10212 검토).
          // 축이 범위 밖이라 꼭짓점을 빼는 까닭을 채점 기준에 넣는다.
          // 공개 판의 «최댓값 $33$를»은 조사가 수의 소리와 맞지 않는다. 늘린 판에서는 두 줄로 나누며 조사를 고친다.
          patch: (
            item: HighCase,
            a: number,
            h: number,
            k: number,
            lo: number,
            hi: number,
          ) => {
            const e = ends(peak(a, h, k), lo, hi);
            const i = item.steps.findIndex(
              (l) => typeof l === "string" && l.includes("를 가지고, $x="),
            );
            const steps = [...item.steps];
            if (i >= 0)
              steps.splice(
                i,
                1,
                `$x=${e.maxAt}$에서 최댓값 $${e.max}$${eul(e.max)} 가진다.`,
                `$x=${e.minAt}$에서 최솟값 $${e.min}$${eul(e.min)} 가진다.`,
              );
            // 이미 꼭짓점이 보이는 식(일차항이 없는 식)을 «완전제곱식으로 고치면»이라 하지 않는다(HC10212 검토 8).
            const head = steps[0];
            if (h === 0 && typeof head !== "string")
              steps[0] = [
                head[0].replace(
                  /^완전제곱식으로 고치면 (\$f\(x\)=[^$]+\$)(이므로|이다\. 따라서)/,
                  "$1에는 일차항이 없으므로",
                ),
                // HC10212 재검토 2: 식을 옮겨 적기만 해서 받는 부분 점수, 일어나지 않는 오류(상수항 보정)를 두지 않는다.
                "축과 볼록한 방향 가운데 하나만 밝혔다.",
                head[2],
                `이차항의 계수의 부호를 보지 않고 그래프가 ${opens(-a)}하다고 보았다.`,
                ...head.slice(4),
              ] as unknown as HighCase["steps"][number];
            return axisInCriterion({ ...item, steps });
          },
          count: 1,
        },
      ),
      "open-endpoint-extremes": more<
        [number, number, number, number, number, "lo" | "hi"]
      >({
        // 발문에 이차항의 계수만 쓰이므로 계수가 같으면 발문이 같다(그림만 다름). 공개한 판이 쓰지 않은 계수만 쓴다.
        domain:
          "a는 -3, ±4, 축 -3~3, k는 -5~6, 범위의 길이 2~6, 빈 점은 왼쪽 또는 오른쪽 끝",
        when: "축이 범위 안에 있고 두 끝 값이 다르다. 그림의 높이 20 이하",
        branch: "빈 점 때문에 한 값이 없음 / 두 값이 모두 있음",
        load: "함숫값의 절댓값 20 이하",
        each: () =>
          pick(
            grid([-3, 4, -4], span(-3, 3), span(-5, 6), ranges(-5, 2, 6), [
              "lo",
              "hi",
            ] as const).map(
              ([a, h, k, [lo, hi], o]) =>
                [a, h, k, lo, hi, o] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  "lo" | "hi",
                ],
            ),
            "open-endpoint-extremes",
          ),
        test: (a, h, k, lo, hi) => {
          const f = peak(a, h, k);
          return (
            (!inside(h, lo, hi) && "축이 범위 밖") ||
            (at(f, lo) === at(f, hi) && "두 끝 값이 같음") ||
            (!within(20, ...values(f, lo, hi)) && "값이 큼")
          );
        },
        // 빈 점이 축에서 먼 끝인지(값이 없는 갈래)까지 열쇠에 넣는다.
        twin: (a, h, k, lo, hi, o) =>
          `o:${geo(h, lo, hi)}|${far(a, h, k, lo, hi) === (o === "lo" ? lo : hi)}`,
        same: (a, h, k, lo, hi, o) => [
          `o:${geo(h, lo, hi)}|${far(a, h, k, lo, hi) === (o === "lo" ? lo : hi)}`,
        ],
        // 늘리지 않는다: 발문에 쓰이는 수가 이차항의 계수 하나뿐이어서(꼭짓점 · 범위는 그림에만 있다) 발문의 꼴 열쇠가
        // 공개한 다섯과 모두 같다. 그림만 다른 문항은 같은 발문이다. 끝점이 빠진 범위는 새 구조(x12extra)에서 다룬다.
        count: 0,
      }),
      "coefficients-from-two-extremes": more<Six>({
        domain: "a는 ±1~3, 축 ±1~3, b는 -5~5, 범위의 길이 2~6",
        when: "축이 0이 아니고(발문의 일차항) 범위의 끝에 있지 않다.",
        branch: "이차항의 계수가 양수 / 음수",
        load: "함숫값의 절댓값 30 이하",
        each: () => basic("coefficients-from-two-extremes", 6),
        test: (a, h, b, lo, hi) =>
          (h === 0 && "축이 0") ||
          (!off(h, lo, hi) && "축이 끝") ||
          (!within(30, ...values([a, -2 * a * h, b], lo, hi)) && "값이 큼"),
        twin: (_a, h, _b, lo, hi) => core(h, lo, hi),
        same: (_a, h, _b, lo, hi) => [`cf:${geo(h, lo, hi)}`],
        // 공개한 판의 «최솟값을 상수항으로 보았다» · «최댓값을 상수항으로 보았다»는 그 생각대로 a를 구하면 a가 달라져
        // 보기의 값에 이르지 않는다. 실제 잘못을 끝까지 풀어 얻은 값으로 다시 짓는다.
        patch: (
          item: HighCase,
          a: number,
          h: number,
          b: number,
          lo: number,
          hi: number,
          under: number,
        ) =>
          resplit(item, () =>
            split(a + b, coefficientWrongs(a, h, b, lo, hi), under),
          ),
        count: 3,
      }),
      "sum-on-range-from-graph": more<Six>({
        domain: "a는 ±1~3, 축 ±1~3, k는 -5~5, 범위의 길이 2~6",
        when: "축이 0이 아니고(꼭짓점과 y절편이 다른 점) 범위의 끝에 있지 않다. 그림의 높이 20 이하",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값과 y절편의 절댓값 20 이하",
        each: () => basic("sum-on-range-from-graph", 6),
        test: (a, h, k, lo, hi) => {
          const f = peak(a, h, k);
          return (
            (h === 0 && "축이 0") ||
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(20, ...values(f, lo, hi), f[2]) && "값이 큼")
          );
        },
        twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
        same: (_a, h, _k, lo, hi) => [core(h, lo, hi)],
        // 공개한 판의 설명은 범위의 양 끝만 더한 것을 말하지 않는다.
        patch: (item: HighCase) =>
          rewrong(
            item,
            "꼭짓점의 부호를 식에 그대로 옮겼다.",
            "꼭짓점의 $x$좌표의 부호를 바꾸어 식을 세우고 범위의 양 끝의 함숫값만 더했다.",
          ),
        // 늘리지 않는다(HC10212 검토): 공개한 다섯이 축이 안 셋 · 밖 둘이라 늘릴 수 있는 것은 축이 밖인 꼴인데, 그림의
        // 높이(20 이하) 안에서 차시 전체 `f:` 꼴과 겹치지 않는 것이 남지 않는다.
        count: 0,
      }),
      "even-quartic-on-range": more<[number, number, number, number]>({
        domain:
          "범위의 양 끝 -4~4(길이 1~6), x²의 계수 p는 ±2~10의 짝수, 상수항 -10~10",
        when: "새 문자 t의 축이 t의 범위의 끝에 있지 않다.",
        branch: "범위에 0이 속함 / 속하지 않음",
        load: "함숫값의 절댓값 60 이하",
        each: () =>
          pick(
            grid(
              span(-4, 3),
              span(1, 6),
              [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10],
              span(-10, 10),
            ).map(
              ([lo, L, p, q]) =>
                [lo, lo + L, p, q] as [number, number, number, number],
            ),
            "even-quartic-on-range",
          ),
        test: (lo, hi, p, q) => {
          if (hi > 4) return "범위가 큼";
          const { tl, th, zero } = tRange(lo, hi);
          const G: Tri = [1, p, q];
          return (
            (!off(-p / 2, tl, th) && "새 문자의 축이 끝") ||
            (!within(60, ...values(G, tl, th)) && "값이 큼") ||
            (!zero && tl === th && "범위가 한 점")
          );
        },
        twin: (lo, hi, p) => quarticKey(lo, hi, p),
        same: (lo, hi, p) => [quarticKey(lo, hi, p)],
        count: 3,
      }),
      "vertex-condition-then-range": more<
        [number, number, number, number, number]
      >({
        domain:
          "이차항의 계수 ±1~2, 꼭짓점 (h, k)는 h가 -3~4, k가 -6~6, 범위의 길이 2~6",
        when: "축이 범위의 끝에 있지 않다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 30 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2],
              span(-3, 4),
              span(-6, 6),
              ranges(-4, 3, 6),
            ).map(
              ([c, h, k, [lo, hi]]) =>
                [c, h, k, lo, hi] as [number, number, number, number, number],
            ),
            "vertex-condition-then-range",
          ),
        test: (c, h, k, lo, hi) =>
          (!off(h, lo, hi) && "축이 끝") ||
          (!within(30, ...values(peak(c, h, k), lo, hi), peak(c, h, k)[1]) &&
            "값이 큼"),
        twin: (_c, h, _k, lo, hi) => core(h, lo, hi),
        same: (_c, h, _k, lo, hi) => [`vc:${geo(h, lo, hi)}`],
        // HC10212 검토: 축이 범위 안인지 밖인지 밝히는 판단을 채점 기준에 넣는다.
        patch: (item: HighCase) => axisInCriterion(item),
        count: 3,
      }),
      "constant-below-difference": more<
        [number, number, number, number, number, number]
      >({
        domain:
          "a는 ±1~2, 축 -3~3, k는 -6~6, 범위의 길이 2~6, 오른쪽 일차식의 계수 ±1~4",
        when: "축이 범위의 끝에 있지 않다.",
        branch:
          "a의 부호(최솟값 · 최댓값을 쓰는 두 꼴은 부호만 다르다) × 꼭짓점이 범위 안 / 밖",
        load: "함숫값의 절댓값 30 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2],
              span(-3, 3),
              span(-6, 6),
              ranges(-3, 3, 6),
              [-4, -3, -2, -1, 1, 2, 3, 4],
            ).map(
              ([a, h, k, [lo, hi], m]) =>
                [a, h, k, lo, hi, m] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
            "constant-below-difference",
          ),
        test: (a, h, k, lo, hi, m) => {
          const g = peak(a, h, k);
          return (
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(30, ...values(g, lo, hi), g[1] + m) && "값이 큼")
          );
        },
        twin: (_a, h, _k, lo, hi) => core(h, lo, hi),
        same: (a, h, _k, lo, hi) => [`cb:${Math.sign(a)}|${geo(h, lo, hi)}`],
        // HC10212 검토: 꼭짓점이 범위 밖인데 허용 풀이가 «꼭짓점과 양 끝을 표로 견준다»였다(그대로 하면 틀린다). 축의
        // 위치를 밝히는 판단 · 조건을 최댓값(최솟값)으로 옮기는 판단 · k의 범위가 채점 기준에 없었다. 이미 완전제곱
        // 꼴인 식을 «고치면»이라 하지 않는다.
        patch: (
          item: HighCase,
          a: number,
          h: number,
          k0: number,
          lo: number,
          hi: number,
        ) => {
          const g = peak(a, h, k0);
          const e = ends(g, lo, hi);
          const up = a > 0;
          const v = up ? e.min : e.max;
          const [where, vals] = compare(g, lo, hi, "g");
          const name = up ? "최솟값" : "최댓값";
          const side = up ? "이상" : "이하";
          const first = item.steps[0];
          const third = item.steps[3];
          if (typeof first === "string" || typeof third === "string")
            throw Error("채점 줄이 아닙니다.");
          return {
            ...item,
            steps: [
              [
                first[0].replace(
                  /라는 것이다\.$/,
                  `라는 것이고, 곧 범위에서 $g(x)$의 ${name}이 $k$ ${side}${up ? "이라는" : "라는"} 것이다.`,
                ),
                first[1],
                first[2],
                first[3],
              ],
              h === 0
                ? `$g(x)=${vertexT(a, h, k0)}$에는 일차항이 없다.`
                : `완전제곱식으로 고치면 $g(x)=${vertexT(a, h, k0)}$이다.`,
              `따라서 $g(x)$의 그래프의 축은 $x=${h}$이고 ${up ? "아래로" : "위로"} 볼록하다.`,
              [
                `${where} ${vals} 이 범위에서 $g(x)$의 ${name}은 $${v}$이므로 $k\\${up ? "le" : "ge"} ${v}$이다.`,
                `함숫값을 견주어 $g(x)$의 ${name}을 구했으나 축이 범위에 속하는지 밝히지 않았다.`,
                e.inside
                  ? `꼭짓점이 범위에 속함을 밝히고 꼭짓점과 양 끝의 함숫값을 표로 만들어 견주어도 된다.`
                  : `축이 범위 밖에 있음을 밝히고 양 끝의 함숫값만 견주어도 된다.`,
                third[3],
              ],
              `따라서 구하는 $k$의 ${up ? "최댓값" : "최솟값"}은 $${v}$이다.`,
            ],
          };
        },
        count: 3,
      }),
      "square-of-function-from-graph": more<
        [number, number, number, number, number, number, number, number]
      >({
        domain:
          "a는 ±1~2, 꼭짓점 (h, k)는 h가 ±1~3, k가 -4~4, 범위의 길이 2~4, 새 식 t²+pt+q의 p는 ±2~8의 짝수, q는 -6~6",
        when: "f(x)의 축과 새 문자의 축이 각 범위의 끝에 있지 않다. 그림의 높이 20 이하",
        branch: "새 문자의 꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 60 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2],
              [-3, -2, -1, 1, 2, 3],
              span(-4, 4),
              ranges(-3, 2, 4),
              [-8, -6, -4, -2, 2, 4, 6, 8],
              span(-6, 6),
              UNDER,
            ).map(
              ([a, h, k, [lo, hi], p, q, u]) =>
                [a, h, k, lo, hi, p, q, u] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
            "square-of-function-from-graph",
          ),
        test: (a, h, k, lo, hi, p, q) => {
          const f = peak(a, h, k);
          const s = ends(f, lo, hi);
          const G: Tri = [1, p, q];
          return (
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(20, ...values(f, lo, hi), f[2]) && "그림이 큼") ||
            (!off(-p / 2, s.min, s.max) && "새 문자의 축이 끝") ||
            (!within(60, ...values(G, s.min, s.max)) && "값이 큼") ||
            (q === 0 && "상수항 0")
          );
        },
        twin: (a, h, k, lo, hi, p) =>
          nestKey("sq", h, lo, hi, ends(peak(a, h, k), lo, hi), p),
        same: (a, h, k, lo, hi, p) => [
          nestKey("sq", h, lo, hi, ends(peak(a, h, k), lo, hi), p),
        ],
        // 공개한 판의 «새 문자의 범위를 생각하지 않았다»는 최댓값까지 범위 밖에서 구하는 것으로 읽힌다. 실제 값은
        // 꼭짓점의 함숫값을 최솟값으로 쓰고 최댓값은 바르게 구한 것이다.
        // HC10212 검토: «함숫값의 범위 대신 양 끝의 함숫값만 넣었다»는 무엇의 양 끝인지 흐리고, «f(x)»가 수식으로
        // 적히지 않았다.
        patch: (item: HighCase) =>
          rewrong(
            rewrong(
              rewrong(
                item,
                "새 문자의 범위를 생각하지 않았다.",
                "새 문자의 꼭짓점이 범위에 드는지 확인하지 않고 꼭짓점의 함숫값을 최솟값으로 썼다.",
              ),
              "함숫값의 범위 대신 양 끝의 함숫값만 넣었다.",
              "$x$의 범위의 양 끝에서 얻은 $f(x)$의 값만 넣어 두 결과를 더했다.",
            ),
            "f(x)의 최댓값과 최솟값의 합을 답했다.",
            "$f(x)$의 최댓값과 최솟값의 합을 답했다.",
          ),
        count: 3,
      }),
      "square-sum-of-real-roots": more<[number, number]>({
        domain: "k의 계수 p는 ±2~8의 짝수, 상수항 q는 -24~24",
        when: "답이 정수이다(k=p/2 또는 k=-q/p에서의 값).",
        branch: "꼭짓점이 실근의 조건에 맞음 / 맞지 않음",
        load: "답의 절댓값 80 이하",
        each: () =>
          pick(
            grid([-8, -6, -4, -2, 2, 4, 6, 8], span(-24, 24)),
            "square-sum-of-real-roots",
          ),
        test: (p, q) => {
          if (q === 0) return "상수항 0";
          const S: Tri = [2, -2 * p, -2 * q];
          const [h, bound] = [p / 2, -q / p];
          const ok = p < 0 ? h >= bound : h <= bound;
          const v = at(S, ok ? h : bound);
          return (
            (!within(80, v) && "답이 정수가 아니거나 큼") ||
            (!Number.isInteger(bound) && "경계가 정수가 아님")
          );
        },
        // k를 -k로(x를 -x로) 바꾸면 p의 부호가, k를 t배로 바꾸면 (p, q)가 (tp, t²q)가 된다. q/p²만 남는다.
        twin: (p, q) => `r2:${ratioKey(q, p * p)}`,
        same: (p, q) => [`r2:${ratioKey(q, p * p)}`],
        // 늘리지 않는다(HC10212 검토): 꼭짓점이 실근의 조건에 맞는 갈래는 실근 조건을 빠뜨려도 답이 나오고 상수항만
        // 다른 같은 문항이 된다(공개한 판에 둘). 조건이 답을 정하는 갈래(경계에서 최소)는 공개한 다섯 가운데 셋이라
        // 갈래마다 절반을 넘지 않게 더할 수 있는 것이 없다.
        count: 0,
      }),
      "maximum-of-the-minimum": more<[number, number, number, number, number]>({
        domain:
          "f(x)=x²-2kx+(uk²+pk+q)의 u는 -2, -1, 0, 2, 3, p는 ±1~8, q는 -6~6, 범위의 길이 2~6",
        when: "g(k)=(u-1)k²+pk+q의 축이 정수이고 범위의 끝에 있지 않다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "g(k)의 값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [-2, -1, 0, 2, 3],
              [...span(-8, -1), ...span(1, 8)],
              span(-6, 6),
              ranges(-4, 3, 6),
            ).map(
              ([u, p, q, [lo, hi]]) =>
                [u, p, q, lo, hi] as [number, number, number, number, number],
            ),
            "maximum-of-the-minimum",
          ),
        test: (u, p, q, lo, hi) => {
          const G: Tri = [u - 1, p, q];
          const h = top(G)[0];
          return (
            (!Number.isInteger(h) && "축이 정수가 아님") ||
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(40, ...values(G, lo, hi)) && "값이 큼")
          );
        },
        twin: (u, p, q, lo, hi) => core(top([u - 1, p, q])[0], lo, hi),
        same: (u, p, q, lo, hi) => [`mm:${geo(top([u - 1, p, q])[0], lo, hi)}`],
        count: 3,
      }),
      "absolute-value-on-range": more<[number, number, number, number]>({
        domain:
          "왼쪽 끝 -5~-1, 오른쪽 끝 1~5, 일차항 p는 ±2~10의 짝수, 상수항 ±1~9",
        when: "새 문자 t=|x|의 축이 0과 범위의 끝에 있지 않다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              span(-5, -1),
              span(1, 5),
              [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10],
              [...span(-9, -1), ...span(1, 9)],
            ),
            "absolute-value-on-range",
          ),
        test: (lo, hi, p, q) => {
          const T = Math.max(-lo, hi);
          const G: Tri = [1, p, q];
          return (
            (!off(-p / 2, 0, T) && "축이 끝") ||
            (!within(40, ...values(G, 0, T)) && "값이 큼")
          );
        },
        twin: (lo, hi, p) => `ab:${geo(-p / 2, 0, Math.max(-lo, hi))}`,
        same: (lo, hi, p) => [`ab:${geo(-p / 2, 0, Math.max(-lo, hi))}`],
        // HC10212 검토: 새 문자의 축이 범위 밖이라 양 끝에서 최댓값과 최솟값을 가진다는 까닭을 채점 기준에 넣는다.
        patch: (item: HighCase) => axisInCriterion(item),
        count: 3,
      }),
      "possible-right-ends": more<[number, number, number, number]>({
        domain:
          "이차항의 계수 ±1~2, 왼쪽 끝 -3~2, 축은 왼쪽 끝보다 1~6 크다, k는 -5~9",
        when: "꼭짓점이 왼쪽 끝보다 오른쪽에 있다.",
        branch:
          "그래프가 아래로 볼록 / 위로 볼록(부호만 다르므로 한 갈래로 센다)",
        load: "왼쪽 끝의 함숫값의 절댓값 40 이하",
        each: () =>
          pick(
            grid([1, -1, 2, -2], span(-3, 2), span(1, 6), span(-5, 9)).map(
              ([c, lo, d, k]) =>
                [c, lo, lo + d, k] as [number, number, number, number],
            ),
            "possible-right-ends",
          ),
        test: (c, lo, h, k) =>
          !within(40, at(peak(c, h, k), lo), k) && "값이 큼",
        // 답은 축과 왼쪽 끝 사이의 거리로만 정해진다(평행이동 · 함숫값의 배수와 더하는 상수 · 볼록한 방향을 지운다).
        twin: (_c, lo, h) => `pr:${h - lo}`,
        same: (_c, lo, h) => [`pr:${h - lo}`],
        // HC10212 검토: 구한 범위의 모든 a가 조건을 만족하는지 확인하는 마지막 단계를 보는 기준이 없었다. 이미 꼭짓점이
        // 보이는 식(축 x=0)을 «완전제곱식으로 고치면»이라 하지 않는다.
        patch: (
          item: HighCase,
          c: number,
          lo: number,
          h: number,
          k: number,
        ) => {
          const f = peak(c, h, k);
          const last = item.steps[4];
          if (typeof last !== "string") throw Error("확인 줄이 채점 줄입니다.");
          const head =
            h === 0
              ? `일차항이 없으므로 그래프의 꼭짓점은 $(0, ${k})$이고, 왼쪽 끝에서의 함숫값은 $f(${lo})=${at(f, lo)}$이다.`
              : undefined;
          const out = head ? reline(item, 0, head) : item;
          // 확인 줄을 바로 앞 채점 줄(기준 2)의 만점 문장에 넣는다(공개 판의 검산이 채점 줄 수를 정해 새 채점 줄은 못
          // 더한다). HC10212 재검토 3: 앞 판은 확인 줄 앞에 채점 줄이 아닌 줄이 있어 합쳐지지 않았다.
          const [s0, m1, m2, both] = out.steps;
          if (typeof m2 === "string" || typeof both !== "string")
            throw Error("기준 2의 자리가 다릅니다.");
          const full = `${m2[0]} ${both.replace(/이다\.$/, "이고,")} ${last}`;
          const partial = m2[1].replace(
            /까닭을 밝히지 않았다\.$/,
            "까닭이나, 구한 범위의 모든 $$a$$에서 조건을 만족하는지를 밝히지 않았다.",
          );
          if (partial === m2[1]) throw Error("기준 2의 부분 점수가 다릅니다.");
          return {
            ...out,
            steps: [
              s0,
              m1,
              [
                full,
                partial,
                ...m2.slice(2),
              ] as unknown as HighCase["steps"][number],
              "곧 구한 범위의 모든 $a$에서 최댓값과 최솟값이 주어진 값이 된다.",
              `따라서 구하는 $a$의 값의 범위는 ${out.answer}이다.`,
            ],
          };
        },
        count: 3,
      }),
      "count-integers-two-roots": more<Six>({
        domain: "a는 ±1~3, 축 -3~3, k는 -6~6, 범위의 길이 3~7",
        when: "축이 범위 안에 있고 두 끝이 축에서 떨어진 거리가 다르다.",
        branch:
          "그래프가 아래로 볼록 / 위로 볼록(부호만 다르므로 한 갈래로 센다)",
        load: "함숫값의 절댓값 40 이하",
        each: () => basic("count-integers-two-roots", 7, span(-6, 6)),
        test: (a, h, k, lo, hi) =>
          (!inside(h, lo, hi) && "축이 범위 밖") ||
          (h - lo === hi - h && "두 끝이 같은 거리") ||
          (!within(40, ...values(peak(a, h, k), lo, hi)) && "값이 큼"),
        // 답은 |a|와 축에서 가까운 끝까지의 거리로 정해진다(|a|d²).
        twin: (a, h, _k, lo, hi) =>
          `ci:${Math.abs(a)},${Math.min(h - lo, hi - h)}`,
        same: (a, h, _k, lo, hi) => [
          `ci:${Math.abs(a)},${Math.min(h - lo, hi - h)}`,
        ],
        // HC10212 검토: «한 점에서만 만나는 경우»는 꼭짓점을 지나는 직선도 들어 적힌 대로 세면 하나가 많다. 보기의 값은
        // 두 끝 값 사이의 k, 곧 축의 한쪽에서만 만나는 경우이다. «4부터 4까지 1개»처럼 한 수뿐인 개수를 고친다.
        patch: (item: HighCase) =>
          retext(
            rewrong(
              rewrong(
                item,
                "한 점에서만 만나는 경우를 세었다.",
                "축의 한쪽에서만 만나는 경우(두 끝 값 사이의 $k$)를 세었다.",
              ),
              "직선이 꼭짓점을 지나는 경우와 한 점에서만 만나는 경우까지 모두 세었다.",
              "직선이 꼭짓점을 지나는 경우와 축의 한쪽에서만 만나는 경우(두 끝 값 사이의 $k$)까지 모두 세었다.",
            ),
            /정수 \$k\$는 \$(-?\d+)\$부터 \$\1\$까지 \$1\$개이다/,
            // 바꿀 글의 `$$`는 `$` 하나, `$1`은 잡은 수이다.
            "정수 $$k$$는 $$$1$$뿐이므로 $$1$$개이다",
          ),
        count: 3,
      }),
      "nested-square-on-range": more<
        [number, number, number, number, number, number]
      >({
        domain:
          "공통부분 x²-2hx의 h는 -3~3, 범위의 길이 2~5, 새 식 t²+pt+q의 p는 ±2~10의 짝수, q는 ±1~9",
        when: "x의 축과 새 문자의 축이 각 범위의 끝에 있지 않다.",
        branch: "새 문자의 꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 60 이하",
        each: () =>
          pick(
            grid(
              span(-3, 3),
              ranges(-3, 3, 5),
              [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10],
              [...span(-9, -1), ...span(1, 9)],
              UNDER,
            ).map(
              ([h, [lo, hi], p, q, u]) =>
                [h, lo, hi, p, q, u] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
            "nested-square-on-range",
          ),
        test: (h, lo, hi, p, q) => {
          const s = ends([1, -2 * h, 0], lo, hi);
          const G: Tri = [1, p, q];
          return (
            (h === 0 && "공통부분이 x²") ||
            (!off(h, lo, hi) && "축이 끝") ||
            (!off(-p / 2, s.min, s.max) && "새 문자의 축이 끝") ||
            (!within(60, ...values(G, s.min, s.max)) && "값이 큼")
          );
        },
        twin: (h, lo, hi, p) =>
          nestKey("n", h, lo, hi, ends([1, -2 * h, 0], lo, hi), p),
        same: (h, lo, hi, p) => [
          nestKey("n", h, lo, hi, ends([1, -2 * h, 0], lo, hi), p),
        ],
        // 공개한 판의 «새 문자의 범위를 x의 범위와 같게 두었다»의 값은 그 범위의 양 끝만 넣은 것이어서, 그 범위에서
        // 꼭짓점까지 견준 값으로 다시 계산한다.
        patch: (
          item: HighCase,
          h: number,
          lo: number,
          hi: number,
          p: number,
          q: number,
          under: number,
        ) => {
          const u: Tri = [1, -2 * h, 0];
          const s = ends(u, lo, hi);
          const G: Tri = [1, p, q];
          const e = ends(G, s.min, s.max);
          const asX = ends(G, lo, hi);
          return resplit(item, () =>
            split(
              e.max + e.min,
              [
                [
                  at(G, at(u, lo)) + at(G, at(u, hi)),
                  "공통부분의 값의 범위를 양 끝의 함숫값만으로 정했다.",
                ],
                [
                  at(G, s.min) + at(G, s.max),
                  "새 문자의 범위에서 꼭짓점을 살피지 않았다.",
                ],
                [
                  asX.max + asX.min,
                  "새 문자의 범위를 $x$의 범위와 같게 두었다.",
                ],
                [
                  top(G)[1] + e.max,
                  "새 문자의 꼭짓점이 범위에 드는지 확인하지 않고 꼭짓점의 함숫값을 최솟값으로 썼다.",
                ],
                [e.max - e.min, "두 값의 합이 아니라 차를 구했다."],
                [s.max + s.min, "공통부분의 최댓값과 최솟값의 합을 답했다."],
                [e.max, "최댓값만 구했다."],
                [e.min, "최솟값만 구했다."],
              ],
              under,
            ),
          );
        },
        count: 3,
      }),
      "every-pair-inequality": more<
        [number, number, number, number, number, number, number, number, number]
      >({
        domain:
          "왼쪽 식 a(s-h)²+k(a는 1~3, h는 -3~4, k는 -5~5), 오른쪽 식 a₂(t²-2h₂t)(a₂는 ±1~3, h₂는 -3~3), 두 범위의 길이 2~5",
        when: "두 축이 각 범위의 끝에 있지 않다.",
        branch: "왼쪽 식의 꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 30 이하",
        each: () =>
          pick(
            grid(
              [1, 2, 3],
              span(-3, 4),
              span(-5, 5),
              ranges(-3, 3, 5),
              A,
              span(-3, 3),
              ranges(-3, 2, 5),
            ).map(
              ([a, h, k, [lo, hi], a2, h2, [lo2, hi2]]) =>
                [a, h, k, lo, hi, a2, h2, lo2, hi2] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
            "every-pair-inequality",
          ),
        test: (a, h, k, lo, hi, a2, h2, lo2, hi2) => {
          const g: Tri = [a2, -2 * a2 * h2, 0];
          return (
            (!off(h, lo, hi) && "축이 끝") ||
            (!off(h2, lo2, hi2) && "축이 끝") ||
            (h2 === 0 && "오른쪽 식에 일차항이 없음") ||
            (!within(
              30,
              ...values(peak(a, h, k), lo, hi),
              ...values(g, lo2, hi2),
            ) &&
              "값이 큼")
          );
        },
        twin: (_a, h, _k, lo, hi, a2, h2, lo2, hi2) =>
          `ep:${geo(h, lo, hi)}|${geo(h2, lo2, hi2)}|${Math.sign(a2)}`,
        same: (_a, h, _k, lo, hi, a2, h2, lo2, hi2) => [
          `ep:${geo(h, lo, hi)}|${geo(h2, lo2, hi2)}|${Math.sign(a2)}`,
        ],
        count: 3,
      }),
      "function-from-difference-identity": more<
        [number, number, number, number, number]
      >({
        domain: "a는 ±1~2, 축 -3~3, f(0)은 -6~7, 범위의 길이 1~5",
        when: "축이 범위의 끝에 있지 않고, 최댓값과 최솟값이 0이 아니다(곱이 0이면 한 값만 구해도 된다).",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 20 이하, 곱의 절댓값 200 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2],
              span(-3, 3),
              span(-6, 7),
              ranges(-4, 3, 5),
            ).map(
              ([a, h, c, [lo, hi]]) =>
                [a, h, c, lo, hi] as [number, number, number, number, number],
            ),
            "function-from-difference-identity",
          ),
        test: (a, h, c, lo, hi) => {
          const f: Tri = [a, -2 * a * h, c];
          const e = ends(f, lo, hi);
          return (
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(20, ...values(f, lo, hi)) && "값이 큼") ||
            ((e.max === 0 || e.min === 0) && "곱이 0") ||
            (Math.abs(e.max * e.min) > 200 && "곱이 큼")
          );
        },
        twin: (_a, h, _c, lo, hi) => core(h, lo, hi),
        same: (_a, h, _c, lo, hi) => [`fd:${geo(h, lo, hi)}`],
        count: 3,
      }),
      "product-of-four-factors": more<
        [number, number, number, number, number, number]
      >({
        domain:
          "상수항의 합이 같은 두 짝(r₁+r₂=r₃+r₄, 네 수는 -7~8의 서로 다른 정수), 범위의 길이 2~5",
        when: "공통부분 x²-sx의 s가 짝수이고(축이 정수), 두 축이 각 범위의 끝에 있지 않다.",
        branch: "새 문자의 꼭짓점이 범위 안에 있음 / 없음",
        load: "함숫값의 절댓값 80 이하",
        each: () =>
          pick(
            grid(span(-7, 8), span(-7, 8), span(-7, 8), ranges(-3, 3, 5))
              .filter(([r1, r2, r3]) => r1 < r2 && r1 < r3)
              .map(
                ([r1, r2, r3, [lo, hi]]) =>
                  [r1, r2, r3, r1 + r2 - r3, lo, hi] as [
                    number,
                    number,
                    number,
                    number,
                    number,
                    number,
                  ],
              ),
            "product-of-four-factors",
            // 간격 열쇠(pg:)로 거르면 남는 꼴이 적어, 섞은 앞 2000개로는 모자란다.
            60000,
          ),
        test: (r1, r2, r3, r4, lo, hi) => {
          if (new Set([r1, r2, r3, r4]).size < 4 || r4 < -7 || r4 > 8)
            return "같은 수";
          const s = r1 + r2;
          if (s % 2) return "축이 정수가 아님";
          const w = ends([1, -s, 0], lo, hi);
          const [A0, B0] = [r1 * r2, r3 * r4];
          if ((A0 + B0) % 2) return "새 문자의 축이 정수가 아님";
          const G: Tri = [1, A0 + B0, A0 * B0];
          return (
            (!off(s / 2, lo, hi) && "축이 끝") ||
            (!off(-(A0 + B0) / 2, w.min, w.max) && "새 문자의 축이 끝") ||
            (!within(80, ...values(G, w.min, w.max)) && "값이 큼")
          );
        },
        twin: (r1, r2, r3, r4, lo, hi) => fourKey(r1, r2, r3, r4, lo, hi),
        // HC10212 검토: 공개한 문항을 평행이동한 것(x의 범위만 달라도 새 문자의 범위가 같으면 답이 같다)과 인수의 차례만
        // 바꾸거나 옮긴 같은 함수를 막는다. 네 근의 간격(평행이동 · 좌우 대칭을 지운 것)이 같으면 범위만 다른 같은
        // 함수이므로 한 번만 쓴다.
        // 새 문자의 꼭짓점이 그 범위 안인지 밖인지는 판단이 달라 따로 센다.
        same: (r1, r2, r3, r4, lo, hi) => {
          const w = ends([1, -(r1 + r2), 0], lo, hi);
          const t = -(r1 * r2 + r3 * r4) / 2;
          return [
            `pg:${gapsKey([r1, r2, r3, r4])}|${w.min < t && t < w.max ? "in" : "out"}`,
          ];
        },
        // HC10212 재검토 8: 양 끝의 함숫값이 같으면 «양 끝 가운데 작은 것» · «양 끝만으로 정한 범위»가 수와 맞지 않는다.
        // 그때는 그 같은 값만 보고 꼭짓점을 빠뜨린 잘못으로 적는다.
        patch: (
          item: HighCase,
          r1: number,
          r2: number,
          r3: number,
          r4: number,
          lo: number,
          hi: number,
        ) => {
          const s = r1 + r2;
          const u: Tri = [1, -s, 0];
          const [ul, uh, uk] = [at(u, lo), at(u, hi), top(u)[1]];
          const w = ends(u, lo, hi);
          const G: Tri = [1, r1 * r2 + r3 * r4, r1 * r2 * r3 * r4];
          const [gl, gh] = [at(G, w.min), at(G, w.max)];
          const row = (it: HighCase, text: string) =>
            it.steps.findIndex((l) => typeof l !== "string" && l[3] === text);
          let out = item;
          const i = row(out, "양 끝의 함숫값만으로 새 문자의 범위를 정했다.");
          if (ul === uh && i >= 0)
            out = remark(
              out,
              i,
              3,
              `양 끝의 함숫값 $${ul}$만 보고 꼭짓점의 값 $${uk}$${eul(uk)} 빠뜨렸다.`,
            );
          const j = row(
            out,
            "꼭짓점을 살피지 않고 양 끝의 함숫값 가운데 작은 것을 최솟값으로 썼다.",
          );
          if (gl === gh && j >= 0)
            out = remark(
              out,
              j,
              3,
              `양 끝의 함숫값이 모두 $${gl}$이므로 최솟값도 그 값으로 보았다.`,
            );
          return out;
        },
        count: 3,
      }),
      "axis-cases-minimum": more<[number, number, number, number]>({
        domain:
          "범위 [lo, hi]는 -3~5(길이 1~5), 상수항 c는 -6~6, 최솟값 c-d의 d는 1, 4, 9, 16, 25",
        when: "조건에 맞는 a의 값이 하나 이상이고 모두 정수이다.",
        branch: "조건에 맞는 값이 하나 / 둘",
        load: "a의 절댓값 10 이하",
        each: () =>
          pick(
            grid(ranges(-3, 3, 5), span(-6, 6), [1, 4, 9, 16, 25]).map(
              ([[lo, hi], c, d]) =>
                [lo, hi, c, d] as [number, number, number, number],
            ),
            "axis-cases-minimum",
          ),
        test: (lo, hi, c, d) => {
          if (c - d === 0) return "최솟값 0";
          if (lo === 0 || hi === 0) return "끝이 0(해설의 분모)";
          const found = axisCases(lo, hi, d);
          return (
            (!found.length && "맞는 값이 없음") ||
            (!found.every((v) => Number.isInteger(v) && Math.abs(v) <= 10) &&
              "정수가 아님")
          );
        },
        // x를 -x로 바꾸면 범위가 [-hi, -lo]가 되고 답의 부호가 바뀐다.
        twin: (lo, hi, c, d) =>
          `ac:${[`${lo},${hi}`, `${-hi},${-lo}`].sort()[0]},${c},${d}`,
        same: (lo, hi, c, d) => [
          `ac:${[`${lo},${hi}`, `${-hi},${-lo}`].sort()[0]},${c},${d}`,
        ],
        count: 3,
      }),
      "peak-of-piecewise-extreme": more<Six>({
        domain:
          "s는 ±1, 범위 [lo, hi]는 -3~4(길이 2~5), 일차항 p는 짝수, 상수항 q는 -6~6",
        when: "가운데 구간의 축 t=p/(2s)가 범위 안에 있다.",
        branch: "양쪽 구간에서 값이 바뀜 / 한쪽 구간에서 값이 일정함",
        load: "답의 절댓값 30 이하",
        each: () =>
          pick(
            grid(
              [1, -1],
              ranges(-3, 2, 5),
              [-8, -6, -4, -2, 0, 2, 4, 6, 8],
              span(-6, 6),
              UNDER,
            ).map(([s, [lo, hi], p, q, u]) => [s, lo, hi, p, q, u] as Six),
            "peak-of-piecewise-extreme",
          ),
        test: (s, lo, hi, p, q) => {
          const h = p / (2 * s);
          const v = at([-s, p, q], h);
          return (
            (!inside(h, lo, hi) && "축이 범위 밖") ||
            (!within(30, v, q) && "값이 큼") ||
            (q === 0 && "상수항 0")
          );
        },
        twin: (s, lo, hi, p) => `pp:${geo(p / (2 * s), lo, hi)}`,
        same: (s, lo, hi, p) => [`pp:${geo(p / (2 * s), lo, hi)}`],
        // 늘리지 않는다: 공개한 다섯 가운데 넷이 «양쪽 구간에서 값이 바뀜»이라 그 갈래는 절반을 채웠고, 다른 갈래
        // «한쪽 구간에서 값이 일정함»은 축이 범위의 끝에 있는 꼴 하나뿐인데(평행이동 · 배수를 지우면 모두 같다) 공개한
        // 판이 썼다.
        count: 0,
      }),
      "gap-of-extremes-fixed": more<[number, number, number]>({
        domain: "범위 [lo, hi]는 -4~7(길이 2~8), 차 d는 1~80",
        when: "조건에 맞는 a가 꼭 둘이고 둘 다 정수이다.",
        branch: "축이 범위 밖에 있음 / 안에 있음",
        load: "a의 절댓값 15 이하",
        each: () =>
          pick(
            grid(ranges(-4, 3, 8), span(1, 80)).map(
              ([[lo, hi], d]) => [lo, hi, d] as [number, number, number],
            ),
            "gap-of-extremes-fixed",
          ),
        test: (lo, hi, d) => {
          const L = hi - lo;
          const mid = (lo + hi) / 2;
          // HC10212 검토: 두 a 가운데 하나가 0이면 곱이 0이어서 다른 하나를 놓쳐도 정답이 된다.
          if (d >= L * L) {
            const s = d / (2 * L);
            return (
              (!within(15, mid - s, mid + s) && "정수가 아님") ||
              ((mid - s === 0 || mid + s === 0) && "곱이 0")
            );
          }
          const r = Math.sqrt(d);
          return (
            (!Number.isInteger(r) && "제곱수가 아님") ||
            (!within(15, hi - r, lo + r) && "정수가 아님") ||
            (d === L * L && "경계") ||
            ((hi - r === 0 || lo + r === 0) && "곱이 0")
          );
        },
        // 평행이동하면 두 a가 같은 수만큼 옮겨 곱만 바뀐다. 범위의 길이와 차만 남긴다.
        twin: (lo, hi, d) => `gf:${hi - lo},${d}`,
        same: (lo, hi, d) => [`gf:${hi - lo},${d}`],
        count: 3,
      }),
      "complex-root-coefficients": more<[number, number, number]>({
        domain: "p-q=d(d는 ±1~9의 홀수), p의 범위 [lo, hi](길이 1~4, -4~6)",
        when: "q=p-d가 범위의 모든 p에서 0이 아니다(d가 범위 밖). S(p)의 축 (d+1)/2가 범위의 끝에 있지 않다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "a+b의 절댓값 60 이하",
        each: () =>
          pick(
            grid([-9, -7, -5, -3, -1, 1, 3, 5, 7, 9], ranges(-4, 5, 4)).map(
              ([d, [lo, hi]]) => [d, lo, hi] as [number, number, number],
            ),
            "complex-root-coefficients",
          ),
        test: (d, lo, hi) => {
          const S: Tri = [2, -(2 * d + 2), d * d];
          return (
            (inside(d, lo - 1, hi + 1) && "q가 0인 p가 범위에 있음") ||
            (!off((d + 1) / 2, lo, hi) && "축이 끝") ||
            (!within(60, ...values(S, lo, hi)) && "값이 큼")
          );
        },
        twin: (d, lo, hi) => `cr:${d - lo},${hi - lo}`,
        same: (d, lo, hi) => [`cr:${d - lo},${hi - lo}`],
        count: 3,
      }),
      "moving-range-fixed-maximum": more<
        [number, number, number, number, number]
      >({
        domain:
          "이차항의 계수 ±1~2, 축 -3~4, k는 -6~7, 범위의 폭 w는 1~5, 최댓값의 자리 s는 1~4",
        when: "아래로 볼록이면 w<2s(두 답이 서로 다르고 각 경우의 조건에 맞는다).",
        branch: "양 끝 가운데 먼 쪽에서 최대 / 축에 가까운 끝에서 최대",
        load: "최댓값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2],
              span(-3, 4),
              span(-6, 7),
              span(1, 5),
              span(1, 4),
            ),
            "moving-range-fixed-maximum",
          ),
        test: (c, h, k, w, s) =>
          (c > 0 && w >= 2 * s && "폭이 큼") ||
          (!within(40, k + c * s * s, k) && "값이 큼"),
        // 축의 자리 · 함숫값의 배수와 더하는 상수를 지운다. 볼록한 방향은 판단이 달라 남긴다.
        twin: (c, _h, _k, w, s) => `mr:${c > 0 ? "u" : "d"}|${w},${s}`,
        same: (c, _h, _k, w, s) => [`mr:${c > 0 ? "u" : "d"}|${w},${s}`],
        // HC10212 검토: 위로 볼록할 때 «축이 범위에 속하는 경우를 버리는 까닭»이 채점 기준에 없었다(첫 경우의 기준에
        // 넣는다). «축에서 0만큼 떨어져 있어»는 «축 위에 있어»로 쓴다. 이미 꼭짓점이 보이는 식을 «고치면»이라 하지 않는다.
        patch: (item: HighCase, c: number, h: number, k: number) => {
          let out = retext(
            item,
            /축에서 \$0\$만큼 떨어져 있어/g,
            "축 위에 있어",
          );
          if (h === 0)
            out = reline(
              out,
              0,
              `일차항이 없으므로 $f(x)=${quadT(peak(c, h, k))}$의 축은 $x=0$이고 그래프는 ${c > 0 ? "아래로" : "위로"} 볼록하다.`,
            );
          const why = out.steps[1];
          const first = out.steps[2];
          if (c > 0 || typeof why !== "string" || typeof first === "string")
            return out;
          return keepFive({
            ...out,
            steps: [
              out.steps[0],
              [
                `${why} ${first[0]}`,
                ...first.slice(1),
              ] as unknown as HighCase["steps"][number],
              ...out.steps.slice(3),
            ],
          });
        },
        count: 3,
      }),
      "symmetric-function-both-signs": more<
        [number, number, number, number, number]
      >({
        domain: "대칭축 h는 ±1~3, 범위의 길이 1~5, a는 1~3, 최솟값 m은 -6~6",
        when: "축이 범위의 끝에 있지 않다.",
        branch: "축이 범위 안에 있음 / 밖에 있음",
        load: "최댓값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [-3, -2, -1, 1, 2, 3],
              ranges(-4, 3, 5),
              [1, 2, 3],
              span(-6, 6),
            ).map(
              ([h, [lo, hi], a, m]) =>
                [h, lo, hi, a, m] as [number, number, number, number, number],
            ),
            "symmetric-function-both-signs",
          ),
        test: (h, lo, hi, a, m) => {
          const d = [lo, hi].map((x) => (x - h) ** 2);
          const least = inside(h, lo, hi) ? 0 : Math.min(...d);
          const M = m + a * (Math.max(...d) - least);
          return (
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(40, M, m) && "값이 큼") ||
            (d[0] === d[1] && !inside(h, lo, hi) && "같은 거리")
          );
        },
        twin: (h, lo, hi) => `sy:${geo(h, lo, hi)}`,
        same: (h, lo, hi) => [`sy:${geo(h, lo, hi)}`],
        // HC10212 검토: 축이 범위 밖(안)이라 어디서 최댓값과 최솟값을 가지는지의 까닭을 채점 기준에 넣는다. 두 경우
        // 모두 최댓값과 최솟값의 자리를 바꾸면 두 답이 서로 뒤바뀌어 최종 답은 맞으므로, 구한 a의 부호를 확인하지 않은
        // 것을 흔한 오류에 더한다.
        patch: (item: HighCase) => {
          // 끝 줄 «두 경우의 식을 전개하면 …, …이다.»를 경우마다 한 줄로 나눈다(채점 줄을 합쳐도 다섯 줄을 지킨다).
          const end =
            /^두 경우의 식을 전개하면 (\$f\(x\)=[^$]+\$), (\$f\(x\)=[^$]+\$)이다\.$/;
          const steps = item.steps.flatMap((l) => {
            const m = typeof l === "string" ? l.match(end) : null;
            return m
              ? [
                  `$a$가 양수인 경우의 식을 전개하면 ${m[1]}이다.`,
                  `$a$가 음수인 경우의 식을 전개하면 ${m[2]}이다.`,
                ]
              : [l];
          });
          const out = axisInCriterion({ ...item, steps });
          const at = out.steps
            .map((l, i) => (typeof l === "string" ? -1 : i))
            .filter((i) => i > 0);
          return at.reduce((acc, i) => {
            const l = acc.steps[i];
            if (typeof l === "string") return acc;
            return remark(
              acc,
              i,
              3,
              `${l[3].replace(/다\.$/, "거나,")} 구한 $a$의 부호가 그 경우의 조건과 어긋나는데 확인하지 않았다.`,
            );
          }, out);
        },
        count: 3,
      }),
    },
    extra: x12Extra,
    // 차시 전체 «같은 수» 열쇠를 켠다(HC10212 검토 — 묻는 값만 다르고 식과 범위가 이동 · 부호 · 배수로 겹치는 짝이
    // 유형을 건너 나왔다). 범위에서 최댓값 · 최솟값을 구하기만 하는 유형끼리 `f:`를 함께 쓰고, 판단이 더 있는
    // 유형은 제 머리글자를 쓴다.
    same: {},
  },
  q12,
);

/** 축에서 먼 끝(그 끝의 함숫값이 꼭짓점의 반대쪽 끝 값) */
function far(a: number, h: number, k: number, lo: number, hi: number) {
  const f = peak(a, h, k);
  return a > 0 === at(f, lo) > at(f, hi) ? lo : hi;
}
/** x²=t의 범위 */
function tRange(lo: number, hi: number) {
  const zero = lo < 0 && hi > 0;
  const ts = [lo * lo, hi * hi];
  return { tl: zero ? 0 : Math.min(...ts), th: Math.max(...ts), zero };
}
const quarticKey = (lo: number, hi: number, p: number) => {
  const { tl, th, zero } = tRange(lo, hi);
  return `e4:${geo(-p / 2, tl, th)}|${zero}`;
};
/** 두 겹의 문항: 안쪽 식의 꼴과 새 문자의 꼴 */
const nestKey = (
  tag: string,
  h: number,
  lo: number,
  hi: number,
  s: { min: number; max: number },
  p: number,
) => `${tag}:${geo(h, lo, hi)}|${geo(-p / 2, s.min, s.max)}`;
const fourKey = (
  r1: number,
  r2: number,
  r3: number,
  r4: number,
  lo: number,
  hi: number,
) => {
  const s = r1 + r2;
  const w = ends([1, -s, 0], lo, hi);
  const [A0, B0] = [r1 * r2, r3 * r4];
  return `pf:${geo(s / 2, lo, hi)}|${geo(-(A0 + B0) / 2, w.min, w.max)}`;
};
/** 네 근의 간격: 평행이동과 좌우 대칭을 지운 꼴 */
const gapsKey = (roots: number[]) => {
  const s = [...roots].sort((u, v) => u - v);
  const one = s.map((r) => r - s[0]).join(",");
  const two = s
    .map((r) => s[3] - r)
    .sort((u, v) => u - v)
    .join(",");
  return [one, two].sort()[0];
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const ratioKey = (n: number, d: number) => {
  const g = gcd(n, d) || 1;
  return `${n / g}/${d / g}`;
};
/** axis-cases-minimum에서 조건에 맞는 a의 값(공개한 판의 make와 같은 판정) */
function axisCases(lo: number, hi: number, d: number): number[] {
  const root = Math.sqrt(d);
  const left = (lo * lo + d) / (2 * lo);
  const right = (hi * hi + d) / (2 * hi);
  return [
    ...(lo !== 0 && left < lo ? [left] : []),
    ...[-root, root].filter((v) => v >= lo && v <= hi),
    ...(hi !== 0 && right > hi ? [right] : []),
  ];
}
/**
 * coefficients-from-two-extremes의 실제 잘못. 각 잘못대로 두 식을 세워 끝까지 푼 a+b이다. 정수가 아니면 뺀다.
 */
function coefficientWrongs(
  a: number,
  h: number,
  b: number,
  lo: number,
  hi: number,
): [number, string][] {
  const f: Tri = [a, -2 * a * h, b];
  const e = ends(f, lo, hi);
  const [M, m] = [e.max, e.min];
  const up = a > 0;
  /** 단위식(이차항의 계수 1, 상수항 0)의 두 값을 최댓값 · 최솟값의 자리로 삼아 푼 a+b */
  const fit = (uBig: number, uSmall: number): number | undefined => {
    if (uBig === uSmall) return undefined;
    // a>0이면 단위식이 큰 곳에서 최댓값, a<0이면 단위식이 작은 곳에서 최댓값
    const [uM, um] = up ? [uBig, uSmall] : [uSmall, uBig];
    const a1 = (M - m) / (uM - um);
    const b1 = M - a1 * uM;
    return Number.isInteger(a1) && Number.isInteger(b1) ? a1 + b1 : undefined;
  };
  const unit = (x: number, c: number) => x * x - 2 * c * x;
  const list: [number, string][] = [
    [a - b, "두 상수의 합이 아니라 차를 구했다."],
    [-a + M + m - b, "최댓값과 최솟값을 가지는 자리를 바꾸어 연립했다."],
    [b, "$b$의 값만 구하고 $a$를 더하지 않았다."],
    [a * b, "두 상수의 합이 아니라 곱을 구했다."],
    [M + m, "주어진 최댓값과 최솟값을 더했다."],
  ];
  if (e.inside) {
    const us = [unit(lo, h), unit(hi, h)];
    const v = fit(Math.max(...us), Math.min(...us));
    if (v !== undefined)
      list.push([
        v,
        "꼭짓점을 살피지 않고 범위의 양 끝에서 최댓값과 최솟값을 가진다고 보았다.",
      ]);
  }
  // 축을 x=-h로 잘못 구하면 단위식이 x²+2hx가 된다.
  const wrongUnit = [lo, hi, ...(inside(-h, lo, hi) ? [-h] : [])].map((x) =>
    unit(x, -h),
  );
  const v2 = fit(Math.max(...wrongUnit), Math.min(...wrongUnit));
  if (v2 !== undefined) list.push([v2, `축을 $x=${-h}$로 잘못 구했다.`]);
  return list;
}
