/**
 * HC10219 미지수가 2개인 연립이차방정식(1) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `s19*.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x19extra.ts`에
 * 둔다. HC10104 이후 검토의 기준을 처음부터 따른다.
 * - 차시 전체 «같은 수» 열쇠(`xkit.ts`의 `systemKey` · `familyKey`): 같은 연립방정식을 평행이동(x를 a-x로 바꾼 것
 *   포함) · 배수 · 부호 · x와 y의 맞바꿈으로 옮긴 것, 묻는 값만 다른 것, 조건과 답을 맞바꾼 것을 한 문항으로 본다.
 *   상수가 남은 유형은 상수를 정한 연립방정식의 열쇠도 함께 쓴다.
 * - 상수만 달라 판단이 같은 묶음(유형)은 늘린 것 다섯까지.
 * - 객관식 정답 자리는 `seat`로 조건마다 돌리고, 고르는 단계가 유형 안에서 덜 쓰인 번호를 먼저 고른다.
 *
 * 늘리지 않는 유형과 까닭:
 * - judge-statements-on-parameter-system: 조건이 <보기> 표의 차례(0~4)뿐이다. 표를 늘리는 것은 새 저작이다.
 */
import { seat } from "../../more";
import { frac } from "../same";
import { more, type HighExpansion } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { intoY, lineEq, quadIn, rootsOf, times1, xy, yEq } from "./kit";
import { familyKey, keys, lonePair, steady, systemKey } from "./xkit";
import { x19Extra } from "./x19extra";
import { applied, basics } from "./s19a";
import { deepLow } from "./s19b";
import { deepMid } from "./s19c";
import { deepHigh } from "./s19d";

const S19 = [...basics, ...applied, ...deepLow, ...deepMid, ...deepHigh];
/** 공개한 유형의 변조 검사(발문의 수나 부호를 하나 바꾸어도 같은 답이면 버린다) */
const firm = (key: string) => {
  const s = S19.find((x) => x.key === key);
  if (!s) throw Error(`${key} 유형이 없습니다.`);
  return steady(s);
};
/** 공개한 객관식 유형의 보기 검사(부호만 다른 짝이 정답과 그 부호를 바꾼 값뿐이면 버린다) */
const lone = (key: string) => lonePair(S19.find((x) => x.key === key)!);

type N = number;
/** 정해진 차례로 섞어 앞의 일부만 쓴다(후보마다 열쇠를 구하므로). */
const pick = <T>(list: readonly T[], salt: string, cap = 1500): T[] => spread(list, salt).slice(0, cap);
const gcd = (a: N, b: N): N => (b ? gcd(b, a % b) : Math.abs(a));
/** 배수를 지운 수의 묶음 */
const ratio = (...vs: N[]) => {
  const g = vs.reduce((a, v) => gcd(a, v), 0) || 1;
  return vs.map((v) => v / g).join(",");
};
/** 이차식의 두 근(유리수가 아니면 빈 목록) */
const roots2 = (cs: readonly N[]) => {
  try {
    return rootsOf(cs).map(([u, v]) => u / v);
  } catch {
    return [];
  }
};
const square = (v: N) => v >= 0 && Number.isInteger(Math.sqrt(v));
const quad = (Q: readonly N[], r: N | string) => `${xy(Q)}=${r}`;
/** 끝에 자리 수(under)를 붙인다. */
const seated = <T extends unknown[]>(list: readonly T[]) => list.map((a) => [...a, seat(a)] as [...T, N]);
const Q6 = (...v: N[]) => v;

export const x19: HighExpansion = {
  lesson: "HC10219",
  more: {
    /* ── 기본 ── */
    "larger-sum-of-two-pairs": more<[N, N, N, N, N]>({
      domain: "x+ky²의 k는 2~5, y의 두 값은 -5~5, 묻는 것은 최댓값 / 최솟값",
      when: "첫째 식의 상수 d가 0이 아닌 정수, 둘째 식의 우변이 양수. x+y의 두 값이 0이 아니다(«한 값이 0»은 공개한 판에 없는 갈래).",
      branch: "x+y의 두 값의 부호가 같음 / 다름",
      load: "둘째 식의 우변 120 이하",
      each: () =>
        pick(
          seated(grid(span(2, 5), span(-5, 5), span(-5, 5), [0, 1]).filter(([, a, b]) => a < b)),
          "larger-sum",
        ).map(([k, a, b, f, u]) => [k, a, b, f, u]),
      test: (k, y1, y2) => {
        const d = (-(1 + k) * (y1 + y2)) / 2;
        const c = d * d - (1 + k) * y1 * y2;
        const s = [y1 + d + y1, y2 + d + y2];
        return (
          (!Number.isInteger(d) && "d가 정수가 아님") ||
          (d === 0 && "d가 0") ||
          ((c <= 0 || c > 120) && "우변") ||
          (s[0] * s[1] === 0 && "x+y가 0")
        );
      },
      same: keys((k: N, y1: N, y2: N) => {
        const d = (-(1 + k) * (y1 + y2)) / 2;
        return [systemKey([lineEq(1, -1, d), quad([1, 0, k, 0, 0, 0], d * d - (1 + k) * y1 * y2)])];
      }),
      count: 5,
    }),
    "y-of-pair-with-larger-x": more<[N, N, N, N, N, N]>({
      domain: "이차식 a(x-r1)(x-r2)+mx+n의 a는 ±1, 2, r1<r2는 -4~4, 일차식 y=mx+n의 m은 ±1~3, n은 ±1~5",
      when: "n이 0이 아니다(«상수항을 빠뜨렸다»가 뜻이 있게). 이차식의 계수는 절댓값 12 이하.",
      branch: "일차식의 기울기가 양수 / 음수",
      load: "이차식의 계수의 절댓값 12 이하",
      each: () =>
        pick(
          seated(
            grid([1, -1, 2], span(-4, 4), span(-4, 4), nonzero(3), nonzero(5)).filter(([, r1, r2]) => r1 < r2),
          ),
          "y-of-pair",
        ),
      test: (a, r1, r2, m, n) => {
        const cs = [a, -a * (r1 + r2) + m, a * r1 * r2 + n];
        return (cs.some((c) => Math.abs(c) > 12) && "계수가 큼") || (cs[1] === 0 && cs[2] === 0 && "항이 하나");
      },
      audit: lone("y-of-pair-with-larger-x"),
      same: keys((a: N, r1: N, r2: N, m: N, n: N) => [
        systemKey([`y=${quadIn([a, -a * (r1 + r2) + m, a * r1 * r2 + n])}`, yEq(m, n)]),
      ]),
      count: 5,
    }),
    "integer-solution-only": more<[N, N, N, N]>({
      domain: "일차식 ax+y=d의 a는 1~3, d는 ±1~8, 이차식 kx²+y²의 k는 1~6, 정수인 근 r은 ±1~4",
      when: "다른 해는 x도 y도 정수가 아니다(해설의 «x, y가 정수가 아니므로»가 참이게).",
      branch: "정수인 근이 큰 쪽 / 작은 쪽",
      load: "둘째 식의 우변의 절댓값 150 이하",
      each: () => pick(grid(span(1, 3), span(1, 6), nonzero(8), nonzero(4)), "integer-only"),
      test: (a, k, d, r) => {
        const M = k + a * a;
        const u = 2 * a * d - r * M;
        const c = d * d - r * u;
        const other = u / M;
        return (
          (d - a * r === 0 && "정수인 해의 y가 0(답이 0)") ||
          (Number.isInteger(other) && "다른 근도 정수") ||
          (Number.isInteger(d - a * other) && "다른 해의 y가 정수") ||
          (Math.abs(c) > 150 && "우변이 큼") ||
          (c <= 0 && "우변이 양수가 아님")
        );
      },
      same: keys((a: N, k: N, d: N, r: N) => {
        const M = k + a * a;
        const u = 2 * a * d - r * M;
        return [systemKey([lineEq(a, 1, d), quad([k, 0, 1, 0, 0, 0], d * d - r * u)])];
      }),
      count: 5,
    }),
    "difference-of-squares-and-difference": more<[N, N, N]>({
      domain: "x-py=b의 p는 1~4, b는 ±1~6, x+py의 값 t는 ±1~12(둘째 식의 우변은 bt)",
      when: "t가 ±b가 아니다(해의 x나 y가 0이면 αβ가 0으로 정해진다).",
      branch: "해가 정수 / 해에 분수가 있음",
      load: "둘째 식의 우변의 절댓값 60 이하",
      each: () => pick(grid(span(1, 4), nonzero(6), nonzero(12)), "diff-squares").map(([p, b, t]) => [p, b, b * t]),
      test: (p, b, a) => {
        const t = a / b;
        return (Math.abs(t) === Math.abs(b) && "x나 y가 0") || (Math.abs(a) > 60 && "우변이 큼");
      },
      same: keys((p: N, b: N, a: N) => [systemKey([lineEq(1, -p, b), quad([1, 0, -p * p, 0, 0, 0], a)])]),
      count: 5,
    }),
    "solve-every-pair": more<[N, N, N, N, N, N]>({
      domain: "x=py+d의 p는 ±1~3, d는 ±1~4, 이차식 x²+exy+fy²의 e는 -2~2, f는 ±1~2, y의 한 값 y1은 -4~4",
      when: "y의 두 값의 합은 p, d, e, f로 정해진다. 다른 값이 정수이고 y1과 다르다.",
      branch: "y의 두 값의 절댓값이 다름 / 같음",
      load: "둘째 식의 우변의 절댓값 60 이하",
      each: () =>
        pick(
          grid(nonzero(3), span(-2, 2), nonzero(2), nonzero(4), span(-4, 4)).flatMap(([p, e, f, d, y1]) => {
            const A = p * p + e * p + f;
            const B = 2 * d * p + e * d;
            if (!A || B % A) return [];
            const y2 = -B / A - y1;
            return y2 === y1 ? [] : [[p, e, f, d, y1, y2] as [N, N, N, N, N, N]];
          }),
          "every-pair",
        ),
      test: (p, e, f, d, y1, y2) => {
        const A = p * p + e * p + f;
        const c = d * d - A * y1 * y2;
        return (Math.abs(c) > 60 && "우변이 큼") || (c === 0 && "우변이 0") || (y1 > y2 && "차례");
      },
      same: keys((p: N, e: N, f: N, d: N, y1: N, y2: N) => {
        const A = p * p + e * p + f;
        return [systemKey([lineEq(1, -p, d), quad([1, e, f, 0, 0, 0], d * d - A * y1 * y2)])];
      }),
      count: 5,
    }),
    "count-real-pairs-by-discriminant": more<[N, N, N]>({
      domain: "y=x-d의 d는 ±1~6, x²+ay=c의 a는 ±1~6, c는 -12~12",
      when: "판별식이 양수이면 근이 유리수(제곱수)여야 인수분해로 푼다.",
      branch: "실수인 해가 두 쌍 / 없음 / 한 쌍",
      load: "판별식의 절댓값 150 이하",
      each: () => pick(grid(nonzero(6), nonzero(6), span(-12, 12)), "count-by-disc"),
      test: (d, a, c) => {
        const D = a * a - 4 * (-a * d - c);
        return (D > 0 && !square(D) && "근이 무리수") || (Math.abs(D) > 150 && "판별식이 큼") || (c === 0 && "우변이 0");
      },
      same: keys((d: N, a: N, c: N) => [systemKey([lineEq(1, -1, d), `x^2${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}y=${c}`])]),
      count: 5,
    }),
    /* ── 응용 ── */
    "product-of-y-by-vieta": more<[N, N, N, N[], N, N]>({
      domain: "일차식 ax+by=c의 a는 1~3, b는 ±1, c는 ±1~4, 이차식 x²+exy+dx의 e는 ±1~2, d는 ±1~5, 우변 r은 ±1~6",
      when: "대입한 이차방정식이 서로 다른 두 실근을 갖고 그 근이 무리수다(해설의 «두 근이 무리수이므로»가 참이게). 답은 정수.",
      branch: "y의 일차식의 두 계수의 부호가 같음 / 다름",
      load: "답의 절댓값 40 이하",
      each: () =>
        pick(
          seated(grid(span(1, 3), [1, -1], nonzero(4), nonzero(2), nonzero(5), nonzero(6))).map(
            ([a, b, c, e, d, r, u]) => [a, b, c, Q6(1, e, 0, d, 0, 0), r, u] as [N, N, N, N[], N, N],
          ),
          "product-of-y",
        ),
      test: (a, b, c, Q, r) => {
        const [lam, mu] = [-a / b, c / b];
        const raw = intoY(Q, lam, mu);
        raw[2] -= r;
        const D = raw[1] * raw[1] - 4 * raw[0] * raw[2];
        if (!raw[0] || D <= 0 || square(D)) return "근이 무리수인 두 실근이 아님";
        const [S, P] = [-raw[1] / raw[0], raw[2] / raw[0]];
        const ans = lam * lam * P + lam * mu * S + mu * mu;
        return (!Number.isInteger(ans) && "답이 정수가 아님") || (Math.abs(ans) > 40 && "답이 큼");
      },
      same: keys((a: N, b: N, c: N, Q: N[], r: N) => [systemKey([lineEq(a, b, c), quad(Q, r)])]),
      count: 5,
    }),
    "other-pair-from-given-pair": more<[N, N, N, N, N]>({
      domain: "주어진 해 (s, t)의 s, t는 ±1~4, 상수 a는 ±1~3, b는 ±1~3",
      when: "다른 해가 하나 있다(주어진 해가 중근이 아니다). 첫째 식의 우변이 0이 아니다.",
      branch: "다른 해가 정수 / 분수",
      load: "둘째 식의 우변의 절댓값 50 이하",
      each: () => pick(seated(grid(nonzero(4), nonzero(4), nonzero(3), nonzero(3))), "other-pair"),
      test: (s, t, a, b) => {
        const [p, q] = [s + a * t, s * s + b * t * t];
        return (p === 0 && "첫째 식의 우변이 0") || ((q === 0 || Math.abs(q) > 50) && "둘째 식의 우변");
      },
      audit: lone("other-pair-from-given-pair"),
      same: keys((s: N, t: N, a: N, b: N) => [
        systemKey([lineEq(1, a, s + a * t), quad([1, 0, b, 0, 0, 0], s * s + b * t * t)]),
      ]),
      count: 5,
    }),
    "constant-for-single-pair": more<[N, N[], N, N]>({
      domain: "y=mx+k의 m은 ±1~2, 이차식 x²+exy+fy²+dx+gy의 e, f는 -2~2, d, g는 -2~2, 우변 r은 ±1~4",
      when: "부호 조건(양수 / 음수)에 맞는 k가 하나다. 대입한 식의 x의 계수에 k가 있다.",
      branch: "양수 조건 / 음수 조건",
      load: "판별식의 계수의 절댓값 200 이하",
      each: () =>
        pick(
          grid(nonzero(2), span(-2, 2), span(-2, 2), span(-2, 2), span(-2, 2), nonzero(4), [0, 1]).map(
            ([m, e, f, d, g, r, form]) => [m, [e, f, d, g], r, form] as [N, N[], N, N],
          ),
          "single-pair",
          2500,
        ),
      test: (m, [e, f, d, g]) =>
        (f === 0 && e === 0 && "이차항이 x²뿐") || (1 + e * m + f * m * m === 0 && "이차항이 없어짐"),
      // k의 두 값이 부호만 다르면 k의 부호를 바꾼 발문도 같은 답이 된다(확장 시험의 변조 시험).
      audit: firm("constant-for-single-pair"),
      same: keys((m: N, [e, f, d, g]: N[], r: N, form: N) => {
        const Q = [1, e, f, d, g, 0];
        const lin = `y=${times1(m, "x")}+k`;
        // 판별식 = 0에서 부호 조건에 맞는 k(풀이 함수와 같은 식)
        const raw = [1 + e * m + f * m * m, e + 2 * f * m, d + g * m, f, g, -r];
        const [A, L, M, F, G, R] = raw;
        const ks = roots2([L * L - 4 * A * F, 2 * L * M - 4 * A * G, M * M - 4 * A * R]).filter((v) =>
          form ? v < 0 : v > 0,
        );
        if (ks.length !== 1) throw Error("k");
        const k = ks[0];
        if (!Number.isInteger(k)) throw Error("k가 정수가 아님");
        return [familyKey([lin, quad(Q, r)]), systemKey([yEq(m, k), quad(Q, r)])];
      }),
      count: 5,
    }),
    "rectangle-from-diagonal": more<[N, N, N]>({
      domain: "두 변의 길이가 정수이고 대각선도 정수인 직사각형(서로소인 직각삼각형 변의 비 열 가지와 그 배수), 대각선 70 이하",
      when: "두 변의 길이가 다르다. 둘레로 주는 갈래는 둘레가 100 이하.",
      branch: "두 변의 길이의 차 / 둘레",
      load: "대각선 70 이하",
      each: () => {
        const prim = [
          [3, 4, 5],
          [5, 12, 13],
          [8, 15, 17],
          [7, 24, 25],
          [20, 21, 29],
          [12, 35, 37],
          [9, 40, 41],
          [28, 45, 53],
          [11, 60, 61],
          [33, 56, 65],
        ];
        return prim.flatMap(([a, b, c]) =>
          span(1, 6).flatMap((k) => [
            [0, k * (b - a), k * c] as [N, N, N],
            [1, 2 * k * (a + b), k * c] as [N, N, N],
          ]),
        );
      },
      test: (form, h, d) => (d > 70 && "대각선이 큼") || (form === 1 && h > 100 && "둘레가 큼"),
      same: keys((form: N, h: N, d: N) => {
        const cs = form ? [2, -h, h * h / 4 - d * d] : [2, 2 * h, h * h - d * d];
        const [u, v] = roots2(cs);
        const [x, y] = form ? [u, v] : [v + h, v];
        return [`rect${form}:${ratio(Math.min(x, y), Math.max(x, y))}`];
      }),
      count: 3,
    }),
    "sum-of-products-by-vieta": more<[N, N, N, N[], N]>({
      domain: "일차식 ax+by=c의 a는 1~2, b는 ±1, c는 ±1~4, 이차식 x²+exy+fy²+dx의 e는 ±1~2, f는 -1~1, d는 -2~2, 우변 ±1~5",
      when: "대입한 이차방정식이 서로 다른 두 실근을 갖고 근이 무리수다(근과 계수의 관계를 쓸 까닭이 있게). 답은 정수.",
      branch: "두 근의 합이 0이 아님 / 0",
      load: "답의 절댓값 60 이하",
      each: () =>
        pick(
          grid([1, 2], [1, -1], nonzero(4), nonzero(2), span(-1, 1), span(-2, 2), nonzero(5)).map(
            ([a, b, c, e, f, d, r]) => [a, b, c, Q6(1, e, f, d, 0, 0), r] as [N, N, N, N[], N],
          ),
          "sum-of-products",
          2500,
        ),
      test: (a, b, c, Q, r) => {
        const [lam, mu] = [-a / b, c / b];
        const raw = intoY(Q, lam, mu);
        raw[2] -= r;
        const D = raw[1] * raw[1] - 4 * raw[0] * raw[2];
        if (!raw[0] || D <= 0 || square(D)) return "근이 무리수인 두 실근이 아님";
        const [S1, P] = [-raw[1] / raw[0], raw[2] / raw[0]];
        const ans = lam * (S1 * S1 - 2 * P) + mu * S1;
        return (!Number.isInteger(ans) && "답이 정수가 아님") || (!Number.isInteger(S1) && "합이 분수") || (Math.abs(ans) > 60 && "답이 큼");
      },
      same: keys((a: N, b: N, c: N, Q: N[], r: N) => [systemKey([lineEq(a, b, c), quad(Q, r)])]),
      count: 5,
    }),
    "constants-and-other-pair": more<[N, N, N, N]>({
      domain: "주어진 해 (s, t)의 s는 ±1~3, t는 ±1~4, 상수 a는 ±1~3, b는 ±1~3",
      when: "다른 해가 하나 있다. 첫째 식의 우변 · 둘째 식의 우변이 0이 아니다.",
      branch: "다른 해가 정수 / 분수",
      load: "둘째 식의 우변의 절댓값 40 이하",
      each: () => pick(grid(nonzero(3), nonzero(4), nonzero(3), nonzero(3)), "constants-other"),
      test: (s, t, a, b) => {
        const [p, q] = [a * s - t, s * s + b * s * t];
        return (p === 0 && "첫째 식의 우변이 0") || ((q === 0 || Math.abs(q) > 40) && "둘째 식의 우변");
      },
      same: keys((s: N, t: N, a: N, b: N) => [
        systemKey([lineEq(a, -1, a * s - t), quad([1, b, 0, 0, 0, 0], s * s + b * s * t)]),
      ]),
      count: 5,
    }),
    /* ── 심화하 ── */
    "extreme-constant-for-real-pairs": more<[N, N, N, N[], N]>({
      domain: "일차식 ax+by=c의 a는 1~2, b는 ±1, c는 ±1~3, 이차식 Px²+exy+dx+gy의 P는 ±1~2, e는 -2~2, d, g는 -4~4",
      when: "x=0 또는 y=0인 해가 생기는 k가 끝의 정수를 막아야 한다(풀이 함수가 확인한다).",
      branch: "x=0인 해가 끝의 정수를 막음 / y=0인 해가 끝의 정수를 막음",
      load: "풀이 함수의 조건",
      each: () =>
        pick(
          seated(grid([1, 2], [1, -1], nonzero(3), [1, -1, 2, -2], span(-2, 2), span(-4, 4), span(-4, 4))).map(
            ([a, b, c, P, e, d, g, u]) => [a, b, c, Q6(P, e, 0, d, g, 0), u] as [N, N, N, N[], N],
          ),
          "extreme-constant",
          3000,
        ),
      audit: lone("extreme-constant-for-real-pairs"),
      same: keys((a: N, b: N, c: N, Q: N[]) => [familyKey([lineEq(a, b, c), quad(Q, "k")])]),
      count: 5,
    }),
    "constant-from-sum-of-x": more<[N, N[], N, N, N]>({
      domain: "y=mx+a의 m은 ±1~2, 이차식 x²+bxy+cy²+ey의 b는 -3~3, c는 ±1~2, e는 ±1~6, 우변 r은 ±1~8, 곱 p는 -12~12",
      when: "a의 두 후보가 정수이고 하나만 서로 다른 두 실근을 준다(풀이 함수가 확인한다).",
      branch: "큰 값을 남김 / 작은 값을 남김",
      load: "풀이 함수의 조건",
      // a의 두 후보 a1<a2에서 거꾸로 세운다: c a²+e a-(r+pA)=0의 두 근이 a1, a2이므로 e=-c(a1+a2), r=-c a1a2-pA.
      each: () =>
        pick(
          seated(
            grid(nonzero(2), span(-3, 3), nonzero(2), span(-4, 4), span(-4, 4), span(-12, 12)).flatMap(
              ([m, b, c, a1, a2, p]) => {
                const A = 1 + b * m + c * m * m;
                const e = -c * (a1 + a2);
                const r = -c * a1 * a2 - p * A;
                return a1 < a2 && A > 0 && e && r && Math.abs(e) <= 8 && Math.abs(r) <= 12
                  ? [[m, Q6(1, b, c, 0, e, 0), r, p] as [N, N[], N, N]]
                  : [];
              },
            ),
          ),
          "constant-from-sum",
          30000,
        ),
      same: keys((m: N, Q: N[], r: N, p: N) => {
        const [, b, c, , e] = Q;
        const A = 1 + b * m + c * m * m;
        const L = b + 2 * c * m;
        const D = (v: N) => (L * v + e * m) ** 2 - 4 * A * (c * v * v + e * v - r);
        const live = roots2([c, e, -(r + p * A)]).filter((v) => D(v) > 0);
        if (live.length !== 1) throw Error("a");
        return [familyKey([`y=${times1(m, "x")}+k`, quad(Q, r)]), systemKey([yEq(m, live[0]), quad(Q, r)])];
      }),
      count: 5,
    }),
    "two-squares-by-side-relation": more<[N, N, N, N]>({
      domain: "큰 정사각형의 변 = k×(작은 변) - j의 k는 2~4, j는 1~20, 넓이의 차 S는 1~120, 묻는 것은 넓이의 합 / 둘레의 합",
      when: "작은 변으로 나온 두 값이 모두 양수이고 그 가운데 하나에서 큰 변이 음수다(풀이 함수가 확인한다).",
      branch: "버리는 근이 정수 / 분수",
      load: "넓이의 차 120 이하",
      each: () => pick(grid(span(2, 4), span(1, 20), span(1, 120), [0, 1]), "two-squares", 4000),
      same: keys((k: N, j: N, S: N) => {
        const good = roots2([k * k - 1, -2 * k * j, j * j - S]).filter((v) => k * v - j > v);
        if (good.length !== 1) throw Error("길이");
        return [`sq:${frac(k * good[0] - j, good[0])}`];
      }),
      count: 5,
    }),
    "other-pair-when-one-pair-on-a-relation": more<[N, N, N, N]>({
      domain: "x+my=p의 m은 ±1~3, p는 ±1~15, 관계 x=cy의 c는 ±1~3, 둘째 식의 우변 r은 ±1~60",
      when: "한 해가 정수이고 상수 k가 0이 아닌 정수, 다른 해가 하나다(풀이 함수가 확인한다).",
      branch: "두 제곱항의 부호가 같음 / 다름",
      load: "우변의 절댓값 60 이하, 답 αβ의 절댓값 60 이하이고 분모 9 이하",
      each: () => pick(grid(nonzero(3), nonzero(15), nonzero(3), nonzero(60)), "on-a-relation", 20000),
      test: (m, p, c, r) => {
        if (c + m === 0) return "관계식과 첫째 식이 평행";
        // 풀이 함수와 같은 식: (m²+k)y²-2pmy+p²-r=0의 다른 근 β, α=p-mβ
        const y0 = p / (c + m);
        const k = (r - c * c * y0 * y0) / (y0 * y0);
        if (!Number.isInteger(y0) || !Number.isInteger(k) || m * m + k === 0) return "풀이 함수의 조건";
        const beta = (p * p - r) / ((m * m + k) * y0);
        const ab = (p - m * beta) * beta;
        const nice = [1, 2, 3, 4, 5, 6, 7, 8, 9].some((d) => Math.abs(ab * d - Math.round(ab * d)) < 1e-9);
        return (!nice || Math.abs(ab) > 60) && "답이 크거나 분모가 큼";
      },
      same: keys((m: N, p: N, c: N, r: N) => {
        const y0 = p / (c + m);
        const k = (r - c * c * y0 * y0) / (y0 * y0);
        if (!Number.isInteger(k)) throw Error("k");
        return [systemKey([lineEq(1, m, p), quad([1, 0, k, 0, 0, 0], r)])];
      }),
      count: 5,
    }),
    "garden-by-wall": more<[N, N, N, N]>({
      domain: "벽에 수직인 변의 두 값 y1<y2(1~15의 정수), 철망 L=2(y1+y2), 넓이 A=2y1y2, 기준 W는 두 값의 가운데",
      when: "두 쌍 가운데 기준을 만족시키는 것이 하나다.",
      branch: "평행한 변의 조건 / 수직인 변의 조건",
      load: "철망의 길이 50 이하",
      each: () =>
        grid(span(1, 15), span(1, 15), [0, 1])
          .filter(([a, b]) => a < b)
          .map(([a, b, form]) => {
            const [u, v] = form ? [a, b] : [2 * a, 2 * b];
            return [2 * (a + b), 2 * a * b, Math.floor((u + v) / 2), form] as [N, N, N, N];
          }),
      test: (L) => L > 50 && "철망이 긺",
      same: keys((L: N, A: N) => {
        const [a, b] = roots2([2, -L, A]);
        return [`garden:${ratio(a, b)}`];
      }),
      count: 5,
    }),
    "count-real-pairs-by-constant-range": more<[N, N, N[]]>({
      domain: "y=mx+k0의 m은 ±1~2, k0은 ±1~3, 이차식 x²+exy+fy²+dx+gy의 e는 -3~3, f는 ±1, d는 -1~1, g는 -2~2",
      when: "판별식이 0인 k가 정수이고 완전제곱식의 꼴이 정수이며, 전개의 실수로 경계가 실제로 달라진다(풀이 함수가 확인한다).",
      branch: "판별식이 상수와 함께 커짐 / 작아짐",
      load: "풀이 함수의 조건",
      each: () =>
        pick(
          grid(nonzero(2), nonzero(3), span(-3, 3), [1, -1], span(-1, 1), span(-2, 2)).map(
            ([m, k0, e, f, d, g]) => [m, k0, Q6(1, e, f, d, g, 0)] as [N, N, N[]],
          ),
          "count-by-range",
        ),
      same: keys((m: N, k0: N, Q: N[]) => [familyKey([yEq(m, k0), quad(Q, "k")])]),
      count: 5,
    }),
    /* ── 심화중 ── */
    "constants-from-square-sum-of-x": more<[N, N[], N, N, N]>({
      domain: "y=mx+k의 m은 ±1~2, 이차식 x²+exy+fy²+dx+gy의 e는 -3~3, f는 -1~1, d, g는 -4~4, 우변 r은 -8~8, 제곱의 합 T는 1~20",
      when: "k의 두 후보 가운데 하나만 서로 다른 두 실근을 준다(풀이 함수가 확인한다).",
      branch: "이차항의 계수가 1 / -1",
      load: "풀이 함수의 조건",
      // 이차항의 계수가 ±1인 식만 쓰고, k의 방정식이 정수인 근 k0을 갖도록 T를 거꾸로 정한다(다른 근도 정수).
      each: () =>
        pick(
          seated(
            grid(nonzero(2), span(-3, 3), span(-1, 1), span(-4, 4), span(-3, 3), span(-8, 8), span(-5, 5)).flatMap(
              ([m, e, f, d, g, r, k0]) => {
                const A = 1 + e * m + f * m * m;
                if (A !== 1 && A !== -1) return [];
                const [L, d1, c1, e1, r1] = [A * (e + 2 * f * m), A * (d + g * m), A * f, A * g, -A * r];
                const [a2, a1] = [L * L - 2 * c1, 2 * L * d1 - 2 * e1];
                if (!a2) return [];
                const T = a2 * k0 * k0 + a1 * k0 + d1 * d1 - 2 * r1;
                const k1 = -a1 / a2 - k0;
                return T >= 1 && T <= 30 && Number.isInteger(k1) && k1 !== k0
                  ? [[m, Q6(1, e, f, d, g, 0), r, T] as [N, N[], N, N]]
                  : [];
              },
            ),
          ),
          "square-sum",
          4000,
        ),
      audit: lone("constants-from-square-sum-of-x"),
      same: keys((m: N, Q: N[], r: N) => [familyKey([`y=${times1(m, "x")}+k`, quad(Q, r)])]),
      count: 5,
    }),
    "coefficients-from-sum-and-product-of-x": more<[N, N, N, N, N, N]>({
      domain: "y=mx+k의 m은 ±1~2, k는 ±1~3, 이차식 x²+axy+cy²=b의 c는 ±1~2, 두 근의 합 s는 -5~5, 곱 p는 -6~6",
      when: "s²-4p>0(서로 다른 두 실근), a는 0이 아닌 정수(풀이 함수가 확인한다).",
      branch: "이차항의 계수가 양수 / 음수",
      load: "풀이 함수의 조건",
      each: () =>
        pick(
          seated(grid(nonzero(2), nonzero(3), nonzero(2), span(-5, 5), span(-6, 6))).filter(
            ([, , , s, p]) => s * s - 4 * p > 0,
          ),
          "sum-and-product",
        ),
      same: keys((m: N, k: N, c: N, s: N, p: N) => {
        const a = -(s + s * c * m * m + 2 * c * m * k) / (s * m + k);
        const A = 1 + a * m + c * m * m;
        const b = c * k * k - p * A;
        if (!Number.isInteger(a)) throw Error("a");
        return [systemKey([yEq(m, k), quad([1, a, c, 0, 0, 0], b)])];
      }),
      count: 5,
    }),
    "slopes-for-exactly-one-real-pair": more<[N, N[], N]>({
      domain: "y=mx+k의 k는 ±1~2, 이차식 x²+bxy+cy²+dx의 b는 -3~3, c는 ±1~2, d는 -3~3, 우변 r은 -6~6",
      when: "판별식이 m의 이차식이고, 이차항의 계수가 0이 되는 m과 중근이 되는 m이 풀이 함수의 조건을 만족시킨다.",
      branch: "이차항의 계수가 0이 되는 m이 있음 / 없음",
      load: "풀이 함수의 조건",
      each: () =>
        pick(
          grid(nonzero(2), span(-3, 3), nonzero(2), span(-3, 3), span(-6, 6)).map(
            ([k, b, c, d, r]) => [k, Q6(1, b, c, d, 0, 0), r] as [N, N[], N],
          ),
          "slopes-one",
        ),
      // 일차항이 없거나 이차항의 계수가 0이 되는 m이 없으면 중근의 m의 합이 우변 · y²의 계수와 상관없다(변조 시험).
      audit: firm("slopes-for-exactly-one-real-pair"),
      same: keys((k: N, Q: N[], r: N) => [familyKey([`y=kx${k > 0 ? "+" : "-"}${Math.abs(k)}`, quad(Q, r)])]),
      count: 5,
    }),
    "rectangle-kept-area-and-diagonal": more<[N, N, N, N, N]>({
      domain: "대각선이 정수인 직사각형의 가로 x, 세로 y(30 이하), 늘이는 길이와 줄이는 길이 a, b는 1~12",
      when: "넓이가 그대로이게 b=ay/(x+a)(가로를 늘임)나 b=ay/(x-a)(가로를 줄임)가 정수이다.",
      branch: "가로를 늘임 / 가로를 줄임",
      load: "변의 길이 30 이하",
      each: () => {
        const rects = [
          [3, 4],
          [5, 12],
          [8, 15],
          [7, 24],
          [20, 21],
        ].flatMap(([u, v]) =>
          span(1, 6).flatMap((k) => [
            [k * u, k * v],
            [k * v, k * u],
          ]),
        );
        return rects
          .filter(([x, y]) => x <= 30 && y <= 30)
          .flatMap(([x, y]) =>
            span(1, 12).flatMap((a) => {
              const out: [N, N, N, N, N][] = [];
              const b0 = (a * y) / (x + a);
              if (Number.isInteger(b0) && b0 < y) out.push([x, y, a, b0, 0]);
              const b1 = (a * y) / (x - a);
              if (a < x && Number.isInteger(b1)) out.push([x, y, a, b1, 1]);
              return out;
            }),
          );
      },
      // 가로 · 세로의 비가 같은 직사각형(배수 포함)은 늘이고 줄이는 길이가 달라도 한 문항으로 본다(같은 모양에서 넓이만 답).
      same: keys((x: N, y: N) => [`keep:${ratio(x, y)}`]),
      count: 5,
    }),
    "constants-from-gap-of-x": more<[N, N[], N, N]>({
      domain: "y=mx+k의 m은 ±1~2, 이차식 x²+exy+fy²+dx의 e는 -3~3, f는 -2~2, d는 -4~4, 우변 r은 -8~8, 차 1~5",
      when: "k의 두 값이 서로 다른 정수이고 판별식이 차의 제곱과 같다(풀이 함수가 확인한다).",
      branch: "이차항의 계수가 1 / -1",
      load: "풀이 함수의 조건",
      each: () =>
        pick(
          grid(nonzero(2), span(-3, 3), span(-2, 2), span(-4, 4), span(-8, 8), span(1, 5)).map(
            ([m, e, f, d, r, g]) => [m, Q6(1, e, f, d, 0, 0), r, g] as [N, N[], N, N],
          ),
          "gap-of-x",
          4000,
        ),
      same: keys((m: N, Q: N[], r: N) => [familyKey([`y=${times1(m, "x")}+k`, quad(Q, r)])]),
      count: 5,
    }),
    "constants-from-common-solution": more<[N, N, N, N, N, N]>({
      domain: "공통인 해 (x0, y0)의 x0, y0은 ±1~3, 상수 a, b는 ±1~4, 두 일차식의 기울기 m1 · m2는 ±1~3(서로 다름)",
      when: "첫째 연립방정식의 나머지 해가 정수인 한 쌍이다(풀이 함수가 확인한다).",
      branch: "첫째 식의 x^2의 계수가 양수 / 음수",
      load: "나머지 해의 절댓값 10 이하",
      each: () =>
        pick(
          grid(nonzero(3), nonzero(3), nonzero(4), nonzero(4), nonzero(3), nonzero(3)).filter(
            ([, , , , m1, m2]) => m1 !== m2,
          ),
          "common-solution",
          3000,
        ),
      test: (x0, y0, a, b) => {
        const [c1, c2] = [a * x0 * x0 + b * y0 * y0, b * x0 * x0 - a * y0 * y0];
        return (c1 === 0 || c2 === 0) && "우변이 0";
      },
      same: keys((x0: N, y0: N, a: N, b: N, m1: N, m2: N) => {
        const [c1, c2] = [a * x0 * x0 + b * y0 * y0, b * x0 * x0 - a * y0 * y0];
        return [
          systemKey([yEq(m1, y0 - m1 * x0), quad([a, 0, b, 0, 0, 0], c1)]),
          systemKey([yEq(m2, y0 - m2 * x0), quad([b, 0, -a, 0, 0, 0], c2)]),
        ];
      }),
      count: 5,
    }),
    /* ── 심화상 ── */
    "minimum-square-sum-of-x-over-constant": more<[N, N[], N, N]>({
      domain: "y=mx+k의 m은 ±1~3, 이차식 x²+bxy+cy²+dx+ey(b²=4c)의 b는 -4~4, d, e는 -4~4, 우변 r은 -8~8",
      when: "이차항의 계수가 양수이고 판별식이 k의 일차식이다(풀이 함수가 확인한다).",
      branch: "꼭짓점이 범위 안에 있음 / 범위의 끝에서 최솟값",
      load: "풀이 함수의 조건",
      each: () =>
        pick(
          seated(grid(nonzero(3), [-4, -2, 2, 4], span(-4, 4), span(-4, 4), span(-8, 8))).map(
            ([m, b, d, e, r, u]) => [m, Q6(1, b, (b * b) / 4, d, e, 0), r, u] as [N, N[], N, N],
          ),
          "min-square-sum",
        ),
      audit: firm("minimum-square-sum-of-x-over-constant"),
      same: keys((m: N, Q: N[], r: N) => [familyKey([`y=${times1(m, "x")}+k`, quad(Q, r)])]),
      count: 5,
    }),
    "rectangle-in-right-triangle-by-area": more<[N, N, N, N]>({
      domain: "직각을 낀 두 변 a, b는 4~20, 직사각형의 넓이 S, 고르는 것은 CP>CQ / CP<CQ",
      when: "두 쌍 가운데 대소 조건으로 한 쌍이 정해지고 길이가 정수다(풀이 함수가 확인한다).",
      branch: "가로가 더 긴 쌍을 고름 / 세로가 더 긴 쌍을 고름",
      load: "변의 길이 20 이하",
      each: () =>
        grid(span(4, 20), span(4, 20), [0, 1]).flatMap(([a, b, form]) =>
          span(1, a - 1).flatMap((x) => {
            const y = b - (b * x) / a;
            return Number.isInteger(y) && y > 0 ? [[a, b, x * y, form] as [N, N, N, N]] : [];
          }),
        ),
      same: keys((a: N, b: N, S: N) => [`tri:${ratio(a, b)}:${frac(S, a * b)}`]),
      count: 5,
    }),
    "intercepts-for-single-pair-at-given-x": more<[N, N, N]>({
      domain: "x²+cy²=r의 c는 ±1~6, 해의 x0은 ±1~3, y0은 1~3",
      when: "c<0이면 -c가 제곱수여서 기울기가 유리수다. 중근일 때 이차항의 계수가 0이 아니다(풀이 함수가 확인한다).",
      branch: "일차방정식이 되는 경우가 있음 / 중근인 경우뿐",
      load: "우변의 절댓값 60 이하",
      each: () => grid(nonzero(6), nonzero(3), span(1, 3)),
      test: (c, x0, y0) => Math.abs(x0 * x0 + c * y0 * y0) > 60 && "우변이 큼",
      same: keys((c: N, x0: N, y0: N) => [`int:${c}:${ratio(x0, y0)}`]),
      count: 5,
    }),
    "coefficient-for-single-pair-and-its-solution": more<[N, N, N, N, N]>({
      domain: "y=px+k의 p는 ±1~3, k는 ±1~4, 이차식 ax²+bxy+cy²=d의 b는 -4~4, c는 -3~3, d는 -20~20",
      when: "이차항의 계수가 0인 a와 중근이 되는 a가 다르고, 두 경우의 해가 모두 정수다(풀이 함수가 확인한다).",
      branch: "상수항이 양수 / 음수",
      load: "우변의 절댓값 20 이하",
      each: () => pick(grid(nonzero(3), nonzero(4), span(-4, 4), span(-3, 3), span(-20, 20)), "single-and-solution", 4000),
      same: keys((p: N, k: N, b: N, c: N, d: N) => [
        familyKey([yEq(p, k), `kx^2${b > 0 ? "+" : ""}${xy([0, b, c, 0, 0, 0])}=${d}`]),
      ]),
      count: 5,
    }),
    "speeds-from-meeting-and-time-gap": more<[N, N, N, N, N]>({
      domain: "느린 자동차 x와 빠른 자동차 y의 속력(시속 20~120킬로미터, 10의 배수), 만난 시간 t는 1~6시간",
      when: "두 지점 사이를 가는 시간의 차가 분 단위로 떨어진다.",
      branch: "시간의 차가 정수 / 시간의 차에 분이 있음",
      load: "두 지점 사이 600킬로미터 이하",
      each: () =>
        grid(span(2, 12), span(2, 12), span(1, 6)).flatMap(([u, v, t]) => {
          const [x, y] = [10 * u, 10 * v];
          if (x >= y) return [];
          const D = t * (x + y);
          // 시간의 차 D/x - D/y = D(y-x)/(xy)
          const [top0, bot0] = [D * (y - x), x * y];
          const g = gcd(top0, bot0);
          const [top, bottom] = [top0 / g, bot0 / g];
          return 60 % bottom === 0 ? [[x, y, t, top, bottom] as [N, N, N, N, N]] : [];
        }),
      test: (x, y, t) => t * (x + y) > 600 && "거리가 긺",
      same: keys((x: N, y: N) => [`speed:${frac(x, y)}`]),
      count: 3,
    }),
  },
  extra: x19Extra,
  // 차시 전체 «같은 수» 열쇠를 쓴다(늘린 유형의 `more.same`이 공개한 문항의 열쇠도 만든다).
  same: {},
};
