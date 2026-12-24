/**
 * HC10211 이차방정식과 이차함수의 관계 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `q11.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x11extra.ts`에
 * 둔다. 공개한 객관식은 보기를 실제 잘못의 값으로 짓고(`split`) 정답 자리는 넷째 수 `under`가 정하므로, 늘린 문항도
 * 같은 식을 그대로 쓴다(오답 설명의 값은 공개한 판과 같은 식에서 나온다).
 *
 * - «같은 수» 열쇠: 유형마다 x를 -x로 바꾼 것(그래프를 y축에 대해 뒤집은 것), 이차항의 계수만 배로 늘린 것(답이 그
 *   배가 되거나 그대로인 것), 답에 들어가지 않는 수(그림만 바꾸는 직선 등)만 다른 것을 같은 문항으로 본다.
 * - 정답 자리의 씨앗(`under`)은 열쇠에 넣지 않는다(같은 문제의 보기 차례만 다른 문항을 막는다).
 *
 * 늘리지 않는 유형과 까닭:
 * - judge-position-statements: 보기 묶음(명제 셋)이 공개한 판에 얼려 있어 새 묶음을 더할 수 없다.
 */
import { more, type HighExpansion } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { settle } from "../roots/xhkit";
import { q11 } from "./q11";
import { x11Extra } from "./x11extra";

/** 여러 표현 가운데 사전 차례로 가장 앞의 것(뒤집은 것과 원래 것을 같은 열쇠로) */
const canon = (...forms: readonly (readonly unknown[])[]) =>
  forms.map((f) => JSON.stringify(f)).sort()[0];
/** 서로 다른 두 수 p<r */
const pairs = (lo: number, hi: number) =>
  grid(span(lo, hi), span(lo, hi)).filter(([p, r]) => p < r);
/** 조건마다 정해지는 0 이상 n 미만의 수(정답 자리의 씨앗, 답에 들어가지 않는 직선을 고를 때) */
const hash = (v: readonly number[], n: number) =>
  Math.abs(v.reduce((s, x) => (s * 31 + x + 17) % 1000003, 7)) % n;
/** 정답 자리의 씨앗을 조건에서 정해 붙인다(같은 문제의 자리만 다른 후보를 만들지 않는다). */
const withSeat = <T extends readonly number[]>(v: T) =>
  [...v, hash(v, 5)] as [...T, number];
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

export const x11: HighExpansion = {
  lesson: "HC10211",
  more: settle(q11.specs, {
    /* ── 기본 ── */
    "constant-touching-x-axis": more<[number, number, number]>({
      domain: "이차항의 계수 a는 ±1~3, 일차항의 계수 b는 ±1~12",
      when: "접점의 x좌표 -b/(2a)와 k=b²/(4a)가 정수이다. b의 부호만 바꾼 것은 x를 -x로 바꾼 것이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "k의 절댓값 40 이하",
      // 후보가 적어 해시 자리로는 정답이 ②③에만 놓였다. 자리를 |b|와 볼록의 방향으로 돌린다.
      each: () =>
        spread(
          grid(nonzero(3), nonzero(12)).map(
            ([a, b]) =>
              [a, b, (Math.abs(b) / 2 + (a < 0 ? 2 : 0)) % 4] as const,
          ),
          "constant-touching-x-axis",
        ),
      test: (a, b) =>
        (b % (2 * a) !== 0 && "접점이 정수 아님") ||
        (Math.abs((b * b) / (4 * a)) > 40 && "값이 큼"),
      same: (a, b) => [`touch:${a},${Math.abs(b)}`],
      count: 5,
    }),
    "shifted-roots-from-graph": more<[number, number, number, number, number]>({
      domain:
        "그래프의 x절편 p<r은 -6~6(0이 아님), 이차항의 계수 a는 ±1, 옮기는 수 h는 ±1~4",
      when: "y절편 apr이 0이 아니고 12 이하이다. 답 p+r-2h가 0이 아니다.",
      branch: "두 근이 모두 작아짐 / 커짐",
      load: "y절편의 절댓값 12 이하",
      each: () =>
        spread(
          grid(nonzero(1), pairs(-6, 6), nonzero(4)).map(([a, [p, r], h]) =>
            withSeat([a, p, r, h] as const),
          ),
          "shifted-roots-from-graph",
        ),
      test: (a, p, r, h) =>
        ((p === 0 || r === 0) && "y절편이 0") ||
        (Math.abs(a * p * r) > 12 && "값이 큼") ||
        (p + r - 2 * h === 0 && "답이 0"),
      same: (_a, p, r, h) => [`shift:${canon([p, r, h], [-r, -p, -h])}`],
      // 발문의 글에는 옮기는 수 h 하나만 나와(두 근은 그림에서 읽는다) 글이 같은 문항을 막으면 h의 값만큼만 늘릴 수
      // 있고, 공개한 판이 h 다섯을 썼다(--probe 1/5).
      count: 1,
    }),
    "coefficients-from-x-intercepts": more<[number, number, number]>({
      domain: "이차항의 계수 k는 ±1, ±2, x절편 p<r은 -6~6",
      when: "답 a+b=k(pr-p-r)이 0이 아니다. k만 바꾼 것은 답이 배가 되므로 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], pairs(-6, 6)).map(([k, [p, r]]) => [k, p, r]),
          "coefficients-from-x-intercepts",
        ),
      test: (k, p, r) => {
        const v = k * (p * r - p - r);
        return (v === 0 && "답이 0") || (Math.abs(v) > 40 && "값이 큼");
      },
      same: (_k, p, r) => [`xcut:${canon([p, r], [-r, -p])}`],
      count: 5,
    }),
    "extreme-constant-meeting-line": more<[number, number, number, number]>({
      domain:
        "이차함수 ax²+bx+c(a는 ±1, ±2, b는 ±1~7, c는 ±1~6), 직선의 기울기 m은 ±1~4",
      when: "B=b-m이 0이 아니고 B²/(4a)가 정수이다. 답은 c와 B로만 정해지므로 같은 (a, |B|, c)는 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 30 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], nonzero(7), nonzero(6), nonzero(4)),
          "extreme-constant-meeting-line",
        ),
      test: (a, b, c, m) => {
        const B = b - m;
        const v = c - (B * B) / (4 * a);
        return (
          (B === 0 && "직선과 일차항이 같음") ||
          (!isInt(v) && "정수 아님") ||
          (Math.abs(v) > 30 && "값이 큼")
        );
      },
      same: (a, b, c, m) => [`extreme:${a},${Math.abs(b - m)},${c}`],
      count: 5,
    }),
    "judge-position-with-x-axis": more<[number, number, number, number?]>({
      domain:
        "x축과 만나는 꼴 a(x-p)(x-r)(a는 ±1~3, p≤r은 -5~5) 또는 만나지 않는 꼴 a(x-p)²+k(ak>0, k는 ±1~6)",
      when: "x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "만나지 않음 / 접함 / 두 점에서 만남",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          [
            ...grid([1, -1, 2, -2, 3, -3], span(-5, 5), span(-5, 5))
              .filter(([, p, r]) => p <= r)
              .map(
                ([a, p, r]) => [a, p, r] as [number, number, number, number?],
              ),
            ...grid([1, -1, 2, -2, 3, -3], nonzero(4), nonzero(6))
              .filter(([a, , k]) => a * k > 0)
              .map(
                ([a, p, k]) =>
                  [a, p, 0, k] as [number, number, number, number?],
              ),
          ],
          "judge-position-with-x-axis",
        ),
      test: (a, p, r, k) => {
        const f = k
          ? [a, -2 * a * p, a * p * p + k]
          : [a, -a * (p + r), a * p * r];
        return (
          (f.some((v) => Math.abs(v) > 30) && "값이 큼") ||
          (!k && f[2] === 0 && "상수항이 0")
        );
      },
      same: (a, p, r, k) => [
        k
          ? `judge:${a},${Math.abs(p)},${k}`
          : `judge:${a},${canon([p, r], [-r, -p])}`,
      ],
      count: 5,
    }),
    "coordinates-of-line-intersections": more<
      [number, number, number, number, number]
    >({
      domain: "a(x-p)(x-r)+mx+k(a는 ±1, ±2, p≤r은 -4~4, m은 ±1~3, k는 -5~5)",
      when: "x를 -x로 바꾼 것(p, r, m의 부호를 바꾼 것)은 같은 문항이다.",
      branch: "두 점에서 만남 / 접함",
      load: "계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            [1, -1, 2, -2],
            span(-4, 4),
            span(-4, 4),
            nonzero(3),
            span(-3, 3),
          )
            .filter(([, p, r]) => p <= r)
            .map(([a, p, r, m, k]) => [a, p, r, m, k]),
          "coordinates-of-line-intersections",
        ),
      test: (a, p, r, m, k) => {
        const f = [a, -a * (p + r) + m, a * p * r + k];
        return f.some((v) => Math.abs(v) > 20) && "값이 큼";
      },
      same: (a, p, r, m, k) => [
        `cross:${a},${k},${canon([p, r, m], [-r, -p, -m])}`,
      ],
      count: 5,
    }),
    /* ── 응용 ── */
    "tangent-with-given-slope": more<[number, number, number, number, number]>({
      domain:
        "기울기 m은 ±1~6, 이차함수 ax²+bx+c(a는 ±1, ±2, b는 ±1~6, c는 ±1~6)",
      when: "B=b-m이 0이 아니고 접점의 x좌표 -B/(2a)가 정수이다. 답은 a, |B|, c로만 정해진다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(6), [1, -1, 2, -2], nonzero(6), nonzero(6)).map(
            withSeat,
          ),
          "tangent-with-given-slope",
        ),
      test: (m, a, b, c) => {
        const B = b - m;
        const v = c - (B * B) / (4 * a);
        return (
          (B === 0 && "직선과 일차항이 같음") ||
          (B % (2 * a) !== 0 && "접점이 정수 아님") ||
          (Math.abs(v) > 30 && "값이 큼")
        );
      },
      same: (m, a, b, c) => [`slope:${a},${Math.abs(b - m)},${c}`],
      count: 5,
    }),
    "coefficients-from-line-graph": more<
      [number, number, number, number, number]
    >({
      domain: "교점의 x좌표 p<r은 -4~4, 직선 y=mx+k(m은 ±1~4, k는 -4~4)",
      when: "답 a-b가 0이 아니다. x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "두 근의 부호가 다름 / 같음",
      load: "답의 절댓값 30 이하",
      each: () =>
        spread(
          grid(pairs(-4, 4), nonzero(4), span(-4, 4)).map(([[p, r], m, k]) =>
            withSeat([p, r, m, k] as const),
          ),
          "coefficients-from-line-graph",
        ),
      test: (p, r, m, k) => {
        const v = -(p + r) + m - (p * r + k);
        return (
          ((p === 0 || r === 0) && "교점이 y축 위") ||
          (v === 0 && "답이 0") ||
          (Math.abs(v) > 30 && "값이 큼")
        );
      },
      same: (p, r, m, k) => [
        `linegraph:${k},${canon([p, r, m], [-r, -p, -m])}`,
      ],
      count: 5,
    }),
    "axis-and-root-gap": more<[number, number, number]>({
      domain:
        "이차항의 계수 k는 ±1~3, 축 x=h(h는 ±1~5), 두 x절편의 차 d는 2, 4, 6, 8",
      when: "두 x절편 h±d/2가 정수이다. k만 바꾼 것과 h의 부호만 바꾼 것은 같은 문항이다.",
      branch: "두 근의 부호가 다름 / 같음",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(grid(nonzero(3), nonzero(5), [2, 4, 6, 8]), "axis-and-root-gap"),
      test: (k, h, d) => {
        const [p, r] = [h - d / 2, h + d / 2];
        const v = k * p * r + 2 * k * h;
        return (
          ((p === 0 || r === 0) && "x절편이 0") ||
          (v === 0 && "답이 0") ||
          (Math.abs(v) > 60 && "값이 큼")
        );
      },
      same: (_k, h, d) => [`axis:${Math.abs(h)},${d}`],
      count: 5,
    }),
    "larger-slope-of-two-tangents": more<
      [number, number, number, number, number]
    >({
      domain:
        "이차함수 ax²+bx+c(a는 ±1, ±2, b는 -4~4, c는 -4~4), 두 접점의 x좌표 s<t(-4~4, s+t는 짝수)",
      when: "x를 -x로 바꾼 것은 같은 문항이다(두 기울기의 부호가 바뀐다).",
      branch: "아래로 볼록 / 위로 볼록",
      load: "기울기의 절댓값 20 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], span(-4, 4), span(-4, 4), pairs(-4, 4))
            .filter(([, , , [s, t]]) => (s + t) % 2 === 0)
            .map(([a, b, c, [s, t]]) => [a, b, c, s, t]),
          "larger-slope-of-two-tangents",
        ),
      test: (a, b, c, s, t) => {
        const ms = [2 * a * s + b, 2 * a * t + b];
        return ms.some((m) => Math.abs(m) > 20) && "값이 큼";
      },
      same: (a, b, c, s, t) => [
        `twotan:${a},${c},${canon([b, s, t], [-b, -t, -s])}`,
      ],
      count: 5,
    }),
    "root-product-from-vertex-graph": more<[number, number, number, number]>({
      domain:
        "꼭짓점 (h, k)(h는 ±1~4, k는 ±1~5), 이차항의 계수 a는 ±1, ±2, 직선 y=v(v는 -6~6)",
      when: "f(x)=v가 서로 다른 두 실근을 갖고(a(v-k)>0) 두 근의 곱 (c-v)/a가 정수이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "y절편의 절댓값 40 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], nonzero(4), nonzero(5), span(-6, 6)),
          "root-product-from-vertex-graph",
        ),
      test: (a, h, k, v) => {
        const c = a * h * h + k;
        const w = (c - v) / a;
        return (
          (a * (v - k) <= 0 && "실근이 둘이 아님") ||
          (!isInt(w) && "정수 아님") ||
          (v === c && "직선이 y절편을 지남") ||
          (w === 0 && "답이 0") ||
          (Math.abs(c) > 40 && "값이 큼")
        );
      },
      same: (a, h, k, v) => [`vertex:${a},${Math.abs(h)},${k},${v}`],
      count: 5,
    }),
    "touching-x-axis-through-point": more<[number, number, number]>({
      domain:
        "이차항의 계수 k는 ±1, ±2, 지나는 점의 x좌표 p는 -5~5, 접점과의 거리 r은 1~4",
      when: "지나는 점의 x좌표의 부호만 바꾼 것은 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], span(-5, 5), span(1, 4)),
          "touching-x-axis-through-point",
        ),
      test: (k, p, r) =>
        [p - r, p + r].some(
          (h) => Math.abs(k * h * h) > 60 || Math.abs(2 * k * h) > 60,
        ) && "값이 큼",
      same: (k, p, r) => [`touchpt:${k},${Math.abs(p)},${r}`],
      count: 5,
    }),
    /* ── 심화하 ── */
    "difference-function-from-graph": more<
      [number, number, number, number, number, number, number]
    >({
      domain:
        "이차항의 계수 a는 ±1, ±2, 교점의 x좌표 p<r은 -4~4, 직선 y=mx+k(m은 ±1~3, k는 -4~4), 우변 v는 ±1~12",
      when: "v가 a의 배수이고, f(x)-g(x)=v가 실근을 가진다. 직선은 답에 들어가지 않으므로 열쇠에서 뺀다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          // 직선 y=mx+k는 답에 들어가지 않고 그림만 바꾸므로 조건에서 정한다.
          grid([1, -1, 2, -2], pairs(-4, 4), nonzero(12)).map(
            ([a, [p, r], v]) => {
              const m = [1, -1, 2, -2, 3, -3][hash([a, p, r, v], 6)];
              const k = hash([v, r, p, a], 7) - 3;
              return withSeat([a, p, r, m, k, v] as const);
            },
          ),
          "difference-function-from-graph",
        ),
      test: (a, p, r, _m, _k, v) => {
        const w = p * r - v / a;
        return (
          (v % a !== 0 && "정수 아님") ||
          (a * a * (p - r) ** 2 + 4 * a * v < 0 && "실근이 없음") ||
          (w === 0 && "답이 0") ||
          (Math.abs(w) > 40 && "값이 큼")
        );
      },
      same: (a, p, r, _m, _k, v) => [
        `diff:${a},${v},${canon([p, r], [-r, -p])}`,
      ],
      count: 5,
    }),
    "common-tangent-of-two-parabolas": more<
      [number, number, number, number, number]
    >({
      domain:
        "이차항의 계수 a는 ±1, ±2, 두 접점의 x좌표 s<t는 -4~4, 공통접선 y=mx+k(m은 ±1~4, k는 -5~5)",
      when: "답 m+k가 0이 아니다. x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], pairs(-4, 4), nonzero(3), span(-3, 3)).map(
            ([a, [s, t], m, k]) => [a, s, t, m, k],
          ),
          "common-tangent-of-two-parabolas",
        ),
      test: (a, s, t, m, k) =>
        (m + k === 0 && "답이 0") ||
        ([s, t].some(
          (u) => Math.abs(a * u * u + k) > 40 || Math.abs(-2 * a * u + m) > 40,
        ) &&
          "값이 큼"),
      same: (a, s, t, m, k) => [
        `common:${a},${k},${canon([s, t, m], [-t, -s, -m])}`,
      ],
      count: 5,
    }),
    "integers-between-two-lines": more<[number, number, number]>({
      domain: "일차항의 계수 b는 ±1~6, 두 직선의 기울기 m, w는 ±1~8",
      when: "만나는 직선 쪽의 경계가 만나지 않는 직선 쪽의 경계보다 크고, 정수 k가 1개 이상 15개 이하이다. 답은 (b-m)², (b-w)²로만 정해진다.",
      branch: "경계가 분수 / 정수",
      load: "정수의 개수 15 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(8), nonzero(8)),
          "integers-between-two-lines",
        ),
      test: (b, m, w) => {
        const [U, L] = [(b - m) ** 2, (b - w) ** 2];
        const count = Math.ceil(U / 4) - 1 - (Math.floor(L / 4) + 1) + 1;
        return (
          (m === w && "두 직선이 같음") ||
          (count < 1 && "정수가 없음") ||
          (count > 15 && "값이 큼")
        );
      },
      same: (b, m, w) => [`between:${(b - m) ** 2},${(b - w) ** 2}`],
      count: 5,
    }),
    "every-line-through-inner-point": more<[number, number, number, number]>({
      domain:
        "이차함수 x²+bx+c(b는 -4~4, c는 -4~4), 지나는 점의 x좌표 p는 ±1~3, 그래프 위로의 높이 t²(t는 1~3)",
      when: "x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "가장 짧을 때의 기울기가 0 / 0이 아님",
      load: "지나는 점의 y좌표의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(-4, 4), nonzero(3), span(1, 3)),
          "every-line-through-inner-point",
        ),
      test: (b, c, p, t) =>
        Math.abs(p * p + b * p + c + t * t) > 30 && "값이 큼",
      same: (b, c, p, t) => [`inner:${c},${t},${canon([b, p], [-b, -p])}`],
      count: 5,
    }),
    "tangent-to-graph-with-labeled-cuts": more<
      [number, number, number, number]
    >({
      domain:
        "이차항의 계수 a는 ±1, ±2, x절편 p<r은 -4~4(0이 아님), 접선의 기울기 m은 ±1~6",
      when: "접점의 x좌표가 정수이고 접선이 일차항과 다르다. x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], pairs(-4, 4), nonzero(6)).map(
            ([a, [p, r], m]) => [a, p, r, m],
          ),
          "tangent-to-graph-with-labeled-cuts",
        ),
      test: (a, p, r, m) => {
        const B = -a * (p + r) - m;
        const t = -B / (2 * a);
        const k = a * p * r - a * t * t;
        return (
          ((p === 0 || r === 0) && "x절편이 0") ||
          (B === 0 && "직선과 일차항이 같음") ||
          (!isInt(t) && "접점이 정수 아님") ||
          (Math.abs(k) > 40 && "값이 큼")
        );
      },
      same: (a, p, r, m) => [`labeled:${a},${canon([p, r, m], [-r, -p, -m])}`],
      // 발문의 글에는 기울기 m 하나만 나와(그래프는 그림) 글이 같은 문항을 막으면 m의 값만큼만 늘릴 수 있다(--probe 3/5).
      count: 3,
    }),
    /* ── 심화중 ── */
    "roots-of-composed-linear": more<[number, number, number, number, number]>({
      domain:
        "두 근의 합 s는 -6~6, 곱 t는 ±1~8, 안쪽 일차식 ux+w(u는 ±1~3, w는 -3~3)",
      when: "f(x)=0이 서로 다른 두 실근을 갖고, 새 두 근의 합과 곱이 정수이며 안쪽 식이 x가 아니다.",
      branch: "x의 계수가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-6, 6), nonzero(8), nonzero(3), span(-3, 3)).map(withSeat),
          "roots-of-composed-linear",
        ),
      test: (s, t, u, w) => {
        const P = (s - 2 * w) / u;
        const Q = (t - w * s + w * w) / (u * u);
        return (
          (s * s - 4 * t <= 0 && "실근이 둘이 아님") ||
          (u === 1 && w === 0 && "안쪽 식이 x") ||
          ((!isInt(P) || !isInt(Q)) && "정수 아님") ||
          (P + Q === 0 && "답이 0") ||
          (Math.abs(P + Q) > 40 && "값이 큼")
        );
      },
      same: (s, t, u, w) => [`compose:${s},${t},${u},${w}`],
      count: 5,
    }),
    "count-pairs-missing-line": more<[number, number, number]>({
      domain: "자연수의 상한 N은 5~30, 직선의 기울기 m은 ±2~±8의 짝수",
      when: "센 순서쌍이 1개 이상이다.",
      branch: "센 순서쌍이 상한의 절반 아래 / 위",
      load: "N 30 이하",
      each: () =>
        spread(
          grid(span(5, 30), [-8, -6, -4, -2, 2, 4, 6, 8]).map(withSeat),
          "count-pairs-missing-line",
        ),
      same: (N, m) => [`pairs:${N},${m}`],
      count: 5,
    }),
    "tangent-from-complex-root": more<[number, number, number, number]>({
      domain:
        "이차항의 계수 a는 ±1, ±2, 허근 p+si(p는 ±1~4, s는 1~3), 접선의 기울기 m은 2a의 배수(±2~8)",
      when: "x를 -x로 바꾼 것(p, m의 부호를 바꾼 것)은 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], nonzero(4), span(1, 3), nonzero(8)),
          "tangent-from-complex-root",
        ),
      test: (a, p, s, m) => {
        const B = -2 * a * p - m;
        const t = -B / (2 * a);
        const k = a * p * p + a * s * s - a * t * t;
        return (
          (m % (2 * a) !== 0 && "접점이 정수 아님") ||
          (Math.abs(k) > 60 && "값이 큼")
        );
      },
      same: (a, p, s, m) => [`complex:${a},${s},${canon([p, m], [-p, -m])}`],
      count: 5,
    }),
    "sum-of-two-functions-from-graph": more<
      [number, number, number, number, number, number, number]
    >({
      domain:
        "두 이차항의 계수 a≠c(±1~3), 교점의 x좌표 p<r(-3~3), 직선 y=mx+k(m은 ±1~3, k는 -3~3), 묻는 x=t(-3~4)",
      when: "t는 교점이 아니다. 두 함수를 바꾼 것(a와 c를 바꾼 것)은 같은 문항이다.",
      branch: "이차항이 남음 / 없어짐",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          // 직선의 기울기는 조건에서 정한다(후보가 너무 많으면 고르는 단계가 느리다).
          grid(nonzero(3), nonzero(3), pairs(-3, 3), span(-3, 3), span(-3, 4))
            .filter(([a, c]) => a !== c)
            .map(([a, c, [p, r], k, t]) => {
              const m = [1, -1, 2, -2, 3, -3][hash([a, c, p, r, k, t], 6)];
              return [a, c, p, r, m, k, t] as [
                number,
                number,
                number,
                number,
                number,
                number,
                number,
              ];
            }),
          "sum-of-two-functions-from-graph",
        ),
      test: (a, c, p, r, m, k, t) => {
        const v = 2 * (m * t + k) + (a + c) * (t - p) * (t - r);
        return (
          ([p, r].includes(t) && "묻는 수가 교점") ||
          (Math.abs(v) > 60 && "값이 큼") ||
          (v === 0 && "답이 0")
        );
      },
      same: (a, c, p, r, m, k, t) => [
        `twosum:${[a, c].sort().join(",")},${p},${r},${m},${k},${t}`,
      ],
      count: 5,
    }),
    "parabola-touching-two-lines": more<
      [number, number, number, number, number]
    >({
      domain:
        "이차함수 kx²+ax+b(k는 ±1, ±2, a는 -4~4, b는 -4~4), 두 접점의 x좌표 s<t(-3~3)",
      when: "x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "직선의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], span(-4, 4), span(-4, 4), pairs(-3, 3)).map(
            ([k, a, b, [s, t]]) => [k, a, b, s, t],
          ),
          "parabola-touching-two-lines",
        ),
      test: (k, a, b, s, t) =>
        [s, t].some(
          (u) => Math.abs(2 * k * u + a) > 30 || Math.abs(b - k * u * u) > 30,
        ) && "값이 큼",
      same: (k, a, b, s, t) => [
        `twoline:${k},${b},${canon([a, s, t], [-a, -t, -s])}`,
      ],
      count: 5,
    }),
    "remainder-from-line-intersections": more<
      [number, number, number, number, number, number, number, number]
    >({
      domain:
        "직선 y=mx+k(m은 ±1, ±2, k는 -3~3), 교점의 x좌표 p<r(-2~3), 값을 아는 x=w(0~4), 이차항의 계수 a는 ±1, ±2, 나누는 식 (x-s)(x-t)(s<t, -2~3)",
      when: "w는 교점이 아니고, 나누는 식이 (x-p)(x-r)이 아니다(그러면 나머지가 직선 그대로이다).",
      branch: "아래로 볼록 / 위로 볼록",
      load: "값의 절댓값 40 이하",
      each: () =>
        spread(
          // 직선의 기울기와 이차항의 계수는 조건에서 정한다(후보가 너무 많으면 고르는 단계가 느리다).
          grid(span(-3, 3), pairs(-2, 3), span(0, 4), pairs(-2, 3)).map(
            ([k, [p, r], w, [s, t]]) => {
              const m = [1, -1, 2, -2][hash([k, p, r, w, s, t], 4)];
              const a = [1, -1, 2, -2][hash([t, s, w, r, p, k], 4)];
              return [m, k, p, r, w, a, s, t] as [
                number,
                number,
                number,
                number,
                number,
                number,
                number,
                number,
              ];
            },
          ),
          "remainder-from-line-intersections",
        ),
      test: (m, k, p, r, w, a, s, t) => {
        const f = (x: number) => a * (x - p) * (x - r) + m * x + k;
        return (
          ([p, r].includes(w) && "값을 아는 수가 교점") ||
          (s === p && t === r && "나누는 식이 교점의 식") ||
          ([w, s, t].some((x) => Math.abs(f(x)) > 40) && "값이 큼")
        );
      },
      same: (m, k, p, r, w, a, s, t) => [
        `remainder:${[m, k, p, r, w, a, s, t].join(",")}`,
      ],
      count: 5,
    }),
    /* ── 심화상 ── */
    "integer-x-intercepts": more<[number, number, number]>({
      domain: "상수항 mk+c(m은 ±1~4, c는 ±1~20)",
      when: "x를 -x로 바꾼 것(m과 k의 부호를 바꾼 것)은 같은 문항이다. 알맞은 k가 둘 이상이다.",
      branch: "두 일차식의 부호가 같음 / 다름",
      load: "k의 절댓값 300 미만",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(20)).map(withSeat),
          "integer-x-intercepts",
        ),
      test: (m, c) => {
        const N = m * m + c;
        return N === 0 && "모든 k";
      },
      same: (m, c) => [`intcut:${Math.abs(m)},${c}`],
      count: 5,
    }),
    "quadratic-in-function-from-graph": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "꼭짓점 (h, k)(h는 ±1~3, k는 -4~4), 이차항의 계수 a는 ±1, ±2, f(x)가 될 두 값 s<t(-5~5)",
      when: "두 값 가운데 적어도 하나에서 그래프와 만난다. h의 부호만 바꾼 것은 같은 문항이다(답의 부호가 바뀐다).",
      branch: "만나는 점이 넷 / 셋 / 둘",
      load: "y절편의 절댓값 30 이하",
      each: () =>
        spread(
          grid([1, -1, 2, -2], nonzero(3), span(-4, 4), pairs(-5, 5)).map(
            ([a, h, k, [s, t]]) => withSeat([a, h, k, s, t] as const),
          ),
          "quadratic-in-function-from-graph",
        ),
      test: (a, h, k, s, t) => {
        const cut = (y: number) => 1 + Math.sign((y - k) * a);
        const total = cut(s) + cut(t);
        return (
          (total < 2 && "실근이 하나 이하") ||
          (s + t === 0 && "일차항이 0") ||
          (s * t === 0 && "상수항이 0") ||
          (Math.abs(a * h * h + k) > 30 && "값이 큼") ||
          (a * h * h + k === k && "y절편이 꼭짓점")
        );
      },
      same: (a, h, k, s, t) => [`inner-fn:${a},${Math.abs(h)},${k},${s},${t}`],
      count: 5,
    }),
    "slopes-with-fixed-root-gap": more<
      [number, number, number, number, number]
    >({
      domain:
        "지나는 점의 x좌표 p는 -3~3, 이차함수 x²+bx+c(b, c는 -4~4), 그래프와의 높이 차 up은 ±1~4(음수면 점이 그래프 아래), 두 교점의 x좌표의 차 d는 1~6",
      when: "m의 값이 서로 다른 두 실수이다. x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "점이 그래프보다 위에 있음 / 아래에 있음",
      load: "지나는 점의 y좌표의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(-3, 3), span(-4, 4), span(-4, 4), nonzero(4), span(1, 6)),
          "slopes-with-fixed-root-gap",
        ),
      test: (p, b, c, up) => Math.abs(p * p + b * p + c + up) > 30 && "값이 큼",
      same: (p, b, c, up, d) => [
        `gap:${c},${up},${d},${canon([p, b], [-p, -b])}`,
      ],
      count: 5,
    }),
    "line-roots-multiple-of-x-roots": more<[number, number, number]>({
      domain: "배수 u는 ±2, ±3, x²+ax+b(a는 ±1~5, b는 ±1~6)",
      when: "x축과 서로 다른 두 점에서 만난다(a²>4b). a의 부호만 바꾼 것은 같은 문항이다(답의 부호가 바뀐다).",
      branch: "두 근의 부호가 같음 / 다름",
      load: "답의 절댓값 200 이하",
      each: () =>
        spread(
          grid([2, -2, 3, -3], nonzero(5), nonzero(6)),
          "line-roots-multiple-of-x-roots",
        ),
      test: (_u, a, b) =>
        (a * a <= 4 * b && "실근이 둘이 아님") ||
        (Math.abs(-(a ** 3) + 3 * a * b) > 200 && "값이 큼"),
      same: (u, a, b) => [`multiple:${u},${Math.abs(a)},${b}`],
      count: 5,
    }),
    "three-points-with-two-lines": more<[number, number, number, number]>({
      domain:
        "이차함수 x²+bx+c(b, c는 -4~4), 두 직선의 기울기 m≠w(±1~5, b-m과 b-w는 짝수)",
      when: "두 직선을 바꾼 것과 x를 -x로 바꾼 것은 같은 문항이다.",
      branch: "두 직선이 동시에 접함 / 한 직선이 먼저 접함",
      load: "답의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(-4, 4), nonzero(5), nonzero(5)).filter(
            ([b, , m, w]) => m < w && (b - m) % 2 === 0 && (b - w) % 2 === 0,
          ),
          "three-points-with-two-lines",
        ),
      // 일차항이 0이고 두 기울기가 부호만 다르면 x를 -x로 바꾸어도 같은 그림이라, 일차항의 부호를 바꾸어도 답이 같다.
      test: (b, c, m, w) =>
        (b !== 0 && m === -w && "두 기울기가 부호만 다름") ||
        ([m, w].some((s) => Math.abs(c - (b - s) ** 2 / 4) > 30) && "값이 큼"),
      same: (b, c, m, w) => [`three:${c},${canon([b, m, w], [-b, -w, -m])}`],
      count: 5,
    }),
    "parallel-line-with-root-ratio": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "이차항의 계수 a는 ±1, ±2, 교점의 x좌표 p<r(-4~6), 직선 y=mx+k(m은 ±1~3, k는 -3~3), 비 u는 2~4",
      when: "새 두 교점 s, us가 양수이고 정수이다(s=(p+r)/(1+u)). 새 직선은 주어진 직선과 다르다.",
      branch: "아래로 볼록 / 위로 볼록",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            [1, -1, 2, -2],
            pairs(-4, 6),
            nonzero(3),
            span(-3, 3),
            span(2, 4),
          ).map(([a, [p, r], m, k, u]) => [a, p, r, m, k, u]),
          "parallel-line-with-root-ratio",
        ),
      test: (a, p, r, _m, k, u) => {
        const s = (p + r) / (1 + u);
        const v = a * (p * r - s * u * s) + k;
        return (
          ((!isInt(s) || s <= 0) && "새 교점이 양의 정수 아님") ||
          ([p, r].includes(s) && [p, r].includes(u * s) && "같은 직선") ||
          (Math.abs(v) > 60 && "값이 큼")
        );
      },
      same: (a, p, r, m, k, u) => [`parallel:${a},${p},${r},${m},${k},${u}`],
      count: 5,
    }),
  }),
  extra: x11Extra,
};
