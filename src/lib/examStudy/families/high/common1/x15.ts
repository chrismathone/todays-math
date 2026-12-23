/**
 * HC10215 삼차방정식과 사차방정식(2) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `cubics/c15*.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x15extra.ts`에 둔다. 처음부터 차시 전체 «같은 수» 열쇠(`xcubic.ts`)를 쓴다: 방정식 하나를 다루는 문항은 그
 * 방정식의 꼴(x→ax+b, 상수배를 지운 것), «=k» 꼴은 도함수의 꼴이다. 그래서 다른 유형이라도 같은 방정식에서 묻는
 * 값만 바꾼 문항, 평행이동 · 배수 · 부호만 다른 문항은 고르지 않는다.
 *
 * 한 유형에서 늘리는 수는 다섯 이하이다(총괄 기준: 상수만 달라 판단이 같은 묶음은 늘린 문항만 세어 다섯까지).
 * 갈래가 풀이의 판단을 정말 바꾸는 유형(허근을 버리는 쪽과 버리지 않는 쪽 등)만 여섯 이상이다.
 *
 * 늘리지 않는 유형과 까닭:
 * - four-consecutive-naturals-from-product: 조건이 «연속하는 네 자연수»뿐이라 곱만 다른 문항은 상수만 다른
 *   같은 방정식 x(x+1)(x+2)(x+3)=k이다.
 * - integer-count-for-all-imaginary-roots-of-biquadratic: 바뀌는 것이 상수항 m(m+1) 하나뿐이다.
 * - coefficient-sum-for-odd-count-of-real-roots-of-common-part-quartic-with-imaginary-root: x=y-p/2로 옮기면
 *   식이 y²(y²+n²)=0이고, y를 ny로 바꾸면 n도 지워진다. 어떤 (p, n)도 공개한 문항의 평행이동 · 배수이다.
 * - largest-integer-for-four-distinct-real-roots-of-symmetric-quartic은 |h|≥4면 늘 «두 근이 한쪽» 갈래라 하나만,
 *   coefficient-total-when-real-root-equals-linear-coefficient는 r=(m²+n²)/(1-2m)이 정수인 꼴이 드물고 부호만
 *   다른 짝(정답과 −정답)을 걷으면 자리가 겹쳐 하나만 늘린다.
 * - real-root-product-by-common-part: 공개한 오답 셋이 정답이나 그 부호를 바꾼 값과 같아, 부호만 다른 짝을 걷으면
 *   정답이 ②·③에만 놓인다. 공개한 다섯 가운데 넷이 한 갈래라 셋 이상 늘려야 갈래 상한(절반)을 지키는데, 셋이면
 *   정답 자리가 둘뿐이 된다(«한 유형의 객관식 정답 자리 셋 이상»). 늘리지 않는다.
 * - imaginary-part-of-root-by-square-difference: 조건이 스물넷뿐이고 x⁴+ax²+b 꼴을 다른 유형 · 새 구조와 «같은 수»
 *   열쇠로 나눠 쓴다. 남는 조건이 모두 «가운데 항이 양수»인데 공개한 문항이 이미 그 갈래로 절반이다.
 * - imaginary-product-by-pairing-four-factors: 같은 까닭(공개한 다섯 가운데 넷이 한 갈래 · 정답이 ③·④에만 놓인다).
 * - real-root-product-from-imaginary-root-product-of-four-factors: 정답이 ①·②에만 놓이고, 공개한 검산이 느리다.
 * - integer-count-for-four-distinct-real-roots-of-four-factor-product,
 *   integer-count-for-exactly-two-distinct-real-roots-of-biquadratic: 공개한 검산이 k를 넓게 훑어 문항마다 수 초가
 *   들고(변조 시험은 그 열 배), 공용 시험의 시간 상한(20초)을 넘긴다. 공개한 검산은 고치지 않으므로 늘리지 않는다.
 */
import { remark, signSafe, vague } from "../more";
import { more, type HighCase, type HighExpansion } from "../spec";
import { c15 } from "./cubics";
import { grid, spread } from "./grid";
import {
  conjCubic,
  eqKey,
  eqTwin,
  fourFactors,
  isSquare,
  levelKey,
  levelTwin,
  mulc,
  nested,
  nonzero,
  ratioKey,
  seated,
  span,
  squareFree,
  symmetric,
} from "./xcubic";
import { x15Extra } from "./x15extra";

/** 계수의 절댓값이 모두 lim 이하 */
const small = (cs: readonly number[], lim: number) => cs.every((c) => Math.abs(c) <= lim);
/** 두 수의 묶음(순서를 지움) */
const both = (a: number, b: number) => [a, b].sort((u, w) => u - w).join(",");
/** (a, b)와 (-a, -b) 가운데 작은 글 */
const flip = (a: number, b: number) => [both(a, b), both(-a, -b)].sort()[0];
/** x²+px-t=0의 판별식 */
const discOf = (p: number, t: number) => p * p + 4 * t;
/**
 * 확장 판 안에서만 갈래 이름을 다시 붙인다. 공개한 판의 `make`가 갈래를 하나만 내는 유형은 «공개 포함 절반» 규칙에
 * 막혀 하나도 늘지 않는다. 발문에서 보이는 차이(부호 · 정수와 무리수 등)로 이름을 붙여 고르게 뽑되, 판단이 같은
 * 묶음이므로 늘리는 수는 다섯 이하로 둔다. 공개한 문항의 글은 바뀌지 않는다(공개한 묶음은 원래 `make`를 쓴다).
 * 객관식이면 `safe`도 건다.
 */
const tag =
  <A extends unknown[]>(name: (...a: A) => string) =>
  (item: HighCase, ...a: A): HighCase => safe({ ...item, branch: name(...a) }, a);
/**
 * 공개한 조건(글). 고르기는 공개한 조건도 확장 판의 `patch`로 다시 만들어 갈래를 세므로(공개한 문항은 `patch`를
 * 지나지 않고 그대로 나간다), 공개한 조건에서는 자리가 바뀌어도 버리지 않는다.
 */
const PUBLISHED = new Set(c15.specs.flatMap((s) => s.args.map((a) => JSON.stringify(a))));
/** 정수인 보기의 값 */
const intOf = (v: unknown) => {
  const t = String(v).replace(/\$/g, "").trim();
  return /^-?\d+$/.test(t) ? Number(t) : null;
};
/**
 * 객관식의 보기 다섯 가운데 부호만 다른 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 그 오답을 걷고 같은 정답 자리로
 * 다시 놓는다(`signSafe` — HC10104 d77aaeef4 재검토 5). 정답 자리는 앞에서부터 고른 오답 넷 가운데 정답보다 작은
 * 것의 수이다.
 */
const safe = (item: HighCase, args: readonly unknown[]): HighCase => {
  const below = belowOf(item);
  if (below === null) return item;
  if (PUBLISHED.has(JSON.stringify(args))) return signSafe(item, below);
  // 확장한 객관식은 모두 `seated`로 마지막 칸에 바라는 자리를 둔다. 공개한 `make`는 놓을 수 없는 자리를 가장
  // 가까운 자리로 옮기므로, 바라는 자리에 놓이지 않은 후보는 버린다. 그래야 한 조건이 같은 자리로 다섯 번 후보에
  // 들어 고르기의 여섯 후보를 채우지 않는다.
  const place = args[args.length - 1];
  return seatSafe(item, typeof place === "number" && place >= 0 && place <= 4 ? place : below);
};
/** 앞에서부터 고른 오답 넷 가운데 정답보다 작은 것의 수(정답 자리). 정수 답의 객관식이 아니면 null */
function belowOf(item: HighCase): number | null {
  const a = intOf(item.answer);
  if (!item.wrong || a === null) return null;
  const seen = new Set([a]);
  let below = 0;
  let k = 0;
  for (const w of item.wrong) {
    const v = intOf(w[0]);
    if (v === null || seen.has(v) || vague(w[1])) continue;
    seen.add(v);
    if (v < a) below++;
    if (++k === 4) break;
  }
  return below;
}
/**
 * `signSafe`로 놓되 정답이 바라는 자리에 오지 않으면 이 조건을 버린다(던진다). 조건마다 다섯 자리를 모두 후보로
 * 두므로(`seated`), 버린 자리는 다른 조건이 채운다. 부호 짝을 걷어 자리가 바뀐 문항이 한 번호에 몰리지 않게 한다.
 */
function seatSafe(item: HighCase, place: number): HighCase {
  const out = signSafe(item, place);
  if (belowOf(out) !== place) throw Error(`정답을 ${place + 1}번 자리에 둘 수 없습니다.`);
  return out;
}
const sign = (v: number, plus: string, minus: string, zero = minus) => (v > 0 ? plus : v < 0 ? minus : zero);
/**
 * 상수항의 합이 같은 두 짝으로 지을 수 있는 네 수(작은 것부터). 바깥 둘과 안쪽 둘의 합이 같다.
 */
const quads = (lo: number, hi: number) =>
  grid(span(lo, hi), span(lo, hi), span(lo, hi))
    .filter(([a, b, c]) => a < b && b < c && b + c - a > c && b + c - a <= hi)
    .map(([a, b, c]) => [a, b, c, b + c - a]);
/** u에서 바깥 둘 · 안쪽 둘의 곱 */
const pq = (u: readonly number[]) => [u[0] * u[3], u[1] * u[2]];
/** 무리수 p±a√q의 곱이 1인 짝(p>0, a>0, q는 제곱 인수가 없음) */
const UNITS = grid(span(2, 12), span(1, 6), span(2, 40)).filter(
  ([p, a, q]) => p * p - a * a * q === 1 && squareFree(q),
);

export const x15: HighExpansion = {
  lesson: "HC10215",
  same: {
    "four-consecutive-naturals-from-product": () => [levelKey(fourFactors([0, 1, 2, 3]))],
    "integer-count-for-all-imaginary-roots-of-biquadratic": (m: number) => [`allimag:${m}`],
    "coefficient-sum-for-odd-count-of-real-roots-of-common-part-quartic-with-imaginary-root": (p: number, n: number) =>
      [eqKey(nested(p, n * n + (p * p) / 2, (n * n + (p * p) / 4) * ((p * p) / 4)))],
  },
  more: {
    "imaginary-product-of-biquadratic": more<[number, number]>({
      domain: "x²의 두 값 t1은 1~12, t2는 -12~-1",
      when: "t1은 양수(실근), t2는 음수(허근)이다.",
      branch: "실근이 정수 / 무리수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 60 이하",
      each: () => spread(grid(span(1, 12), span(-12, -1)), "x15-biquadratic"),
      test: (t1, t2) => !small([t1 + t2, t1 * t2], 60) && "계수가 큼",
      // x를 상수배하면 두 값이 같은 배로 바뀐다.
      twin: (t1, t2) => ratioKey(t1, t2),
      same: (t1, t2) => [eqKey([1, 0, -(t1 + t2), 0, t1 * t2])],
      patch: tag((t1) => (isSquare(t1) ? "실근이 정수" : "실근이 무리수")),
      count: 5,
    }),
    "all-roots-by-common-part-product": more<[number, number, number, number]>({
      domain: "p는 ±1~5, 치환한 두 값 t1, t2는 ±1~10(서로 다름), 왼쪽 괄호의 상수 a는 ±1~6",
      when: "우변이 0이 아니고(0이면 «우변을 옮기지 않은» 풀이가 맞는 풀이가 된다), 두 괄호의 상수가 서로 다르고 0이 아니다. 근에 허근 · 중근 · 무리수인 근 가운데 하나가 있다.",
      branch: "허근이 있음 / 중근이 있음 / 무리수인 근이 있음 — 근의 종류마다 푸는 판단이 다르다",
      load: "우변의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(10), nonzero(10), nonzero(6)).filter(([, a, b]) => a !== b),
          "x15-common-part-product",
        ),
      test: (p, t1, t2, a) => {
        const b = -(t1 + t2) - a;
        const k = a * b - t1 * t2;
        if (b === 0 || a === b || k === 0 || Math.abs(k) > 60) return "괄호 · 우변";
        const kinds = [t1, t2].map((t) => {
          const d = discOf(p, t);
          return d < 0 ? "i" : d === 0 ? "d" : isSquare(d) ? "r" : "q";
        });
        return kinds.every((k2) => k2 === "r") && "근이 모두 유리수";
      },
      // 왼쪽 괄호의 상수 a는 같은 방정식을 다르게 나누어 쓴 것뿐이다.
      twin: (p, t1, t2) => eqTwin(nested(p, -(t1 + t2), t1 * t2)),
      same: (p, t1, t2) => [eqKey(nested(p, -(t1 + t2), t1 * t2))],
      // 공개한 판의 기준 1 대안 «전개하여 정수인 근을 찾아 조립제법으로»는 정수인 근이 없는 조건에서 따라 할 수
      // 없다. 확장 판은 이 기준 안에서 따라 할 수 있는 대안으로 바꾼다.
      patch: (item: HighCase, p: number, t1: number, t2: number) => {
        const kinds = [t1, t2].map((t) => discOf(p, t));
        const branch = kinds.some((d) => d < 0)
          ? "허근이 있음"
          : kinds.some((d) => d === 0)
            ? "중근이 있음"
            : "무리수인 근이 있음";
        return { ...remark(item, 1, 2, "$t$에 대한 이차방정식을 근의 공식으로 풀어도 된다."), branch };
      },
      count: 5,
    }),
    "all-roots-of-symmetric-quartic": more<[number, number]>({
      domain: "치환한 두 값 t1, t2는 -8~8(서로 다름)",
      when: "적어도 한 값의 절댓값이 2 이하(허근이나 중근이 나옴)이다 — 발문이 «실근과 허근» 또는 «중근까지»를 묻는다.",
      branch: "중근이 있음 / 허근이 있음(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 40 이하",
      each: () => spread(grid(span(-8, 8), span(-8, 8)).filter(([a, b]) => a !== b), "x15-symmetric-all"),
      test: (t1, t2) =>
        (Math.min(Math.abs(t1), Math.abs(t2)) > 2 && "허근 · 중근 없음") ||
        (!small(symmetric(t1, t2), 40) && "계수가 큼"),
      twin: (t1, t2) => flip(t1, t2),
      same: (t1, t2) => [eqKey(symmetric(t1, t2))],
      patch: tag((t1, t2) => ([t1, t2].some((t) => Math.abs(t) === 2) ? "중근이 있음" : "허근이 있음")),
      count: 5,
    }),
    "coefficient-sum-from-given-imaginary-root": more<[number, number, number, number]>({
      domain: "허근 m±ni의 m은 ±1~4, n은 1~4, 실근 r는 ±1~6, 정답 자리 0~4",
      patch: tag((_m, _n, r) => sign(r, "실근이 양수", "실근이 음수")),
      when: "상수항이 0이 아니다(r≠0).",
      branch: "실근이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 60 이하",
      each: () => seated(spread(grid(nonzero(4), span(1, 4), nonzero(6)), "x15-coefficient-sum")),
      test: (m, n, r) => !small(conjCubic(m, n, r), 60) && "계수가 큼",
      twin: (m, n, r) => eqTwin(conjCubic(m, n, r)),
      same: (m, n, r) => [eqKey(conjCubic(m, n, r))],
      count: 5,
    }),
    "real-root-sum-of-symmetric-quartic": more<[number, number, number]>({
      domain: "실근을 주는 값 tr은 ±3~9, 허근을 주는 값 ti는 -1, 0, 1, 정답 자리 0~4",
      when: "|tr|>2에서 두 실근, |ti|<2에서 허근이 나온다.",
      branch: "실근의 합이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 40 이하",
      each: () =>
        seated(spread(grid([...span(3, 9), ...span(-9, -3)], [-1, 0, 1]), "x15-symmetric-real-sum")),
      test: (tr, ti) => !small(symmetric(tr, ti), 40) && "계수가 큼",
      twin: (tr, ti) => flip(tr, ti),
      same: (tr, ti) => [eqKey(symmetric(tr, ti))],
      patch: tag((tr) => sign(tr, "실근의 합이 양수", "실근의 합이 음수")),
      // 부호만 다른 짝을 걷고 나면 정답을 놓을 수 있는 조건이 드물다(실제로 고를 수 있는 것이 하나).
      count: 1,
    }),
    "remaining-real-root-from-imaginary-root": more<[number, number, number]>({
      domain: "허근 m±ni의 m은 ±1~4, n은 1~4, 실근 r는 ±1~6",
      patch: tag((_m, _n, r) => sign(r, "실근이 양수", "실근이 음수")),
      when: "이차항의 계수 -2m-r가 0이 아니다(0이면 그 계수를 비교할 수 없다).",
      branch: "실근이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "이차항의 계수의 절댓값 12 이하",
      each: () => spread(grid(nonzero(4), span(1, 4), nonzero(6)), "x15-remaining-root"),
      test: (m, _n, r) => -2 * m - r === 0 && "이차항이 없음",
      twin: (m, n, r) => eqTwin(conjCubic(m, n, r)),
      same: (m, n, r) => [eqKey(conjCubic(m, n, r))],
      count: 5,
    }),
    "solve-quartic-by-difference-of-squares": more<[number, number]>({
      domain: "p는 1~12, q는 1~6",
      when: "q²<4p(두 이차식이 모두 허근), 가운데 항 2p-q²가 0이 아니다.",
      branch: "가운데 항이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "상수항 p² 144 이하",
      each: () => spread(grid(span(1, 12), span(1, 6)), "x15-difference-solve"),
      test: (p, q) => (q * q >= 4 * p && "실근") || (2 * p === q * q && "가운데 항 없음"),
      twin: (p, q) => ratioKey(q * q, p),
      same: (p, q) => [eqKey([1, 0, 2 * p - q * q, 0, p * p])],
      patch: tag((p, q) => sign(2 * p - q * q, "가운데 항이 양수", "가운데 항이 음수", "가운데 항이 없음")),
      count: 5,
    }),
    "distinct-real-sum-of-common-part-equation": more<[number, number, number]>({
      domain: "p는 ±1~6, 치환한 두 값 t1, t2는 ±1~12(서로 다름)",
      when: "두 값의 합 · 곱이 0이 아니다(우변이 0이면 «우변을 옮기지 않은» 풀이가 맞는 풀이가 된다). 실근이 하나 이상 있다.",
      branch: "중근과 허근 / 중근과 두 실근 / 두 실근과 허근 / 네 실근 — 버리는 것과 한 번만 세는 것이 다르다",
      load: "계수의 절댓값 60 이하",
      each: () =>
        spread(grid(nonzero(6), nonzero(12), nonzero(12)).filter(([, a, b]) => a !== b), "x15-distinct-real-sum"),
      test: (p, t1, t2) => {
        if (t1 + t2 === 0) return "괄호";
        if (discOf(p, t1) < 0 && discOf(p, t2) < 0) return "실근 없음";
        return !small([t1 + t2, t1 * t2], 60) && "계수가 큼";
      },
      twin: (p, t1, t2) => eqTwin(nested(p, -(t1 + t2), t1 * t2)),
      same: (p, t1, t2) => [eqKey(nested(p, -(t1 + t2), t1 * t2))],
      count: 5,
    }),
    "coefficient-total-when-real-root-equals-linear-coefficient": more<[number, number, number]>({
      domain: "허근 m±ni의 m은 -9~9, n은 1~12, 정답 자리 0~4",
      when: "다른 한 근 r=(m²+n²)/(1-2m)이 정수이다.",
      branch: "허근의 실수부분이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 300 이하",
      each: () => seated(spread(grid(span(-9, 9), span(1, 12)), "x15-real-root-equals")),
      test: (m, n) => {
        const r = (m * m + n * n) / (1 - 2 * m);
        return (!Number.isInteger(r) && "정수 아님") || (!small(conjCubic(m, n, r), 300) && "계수가 큼");
      },
      twin: (m, n) => eqTwin(conjCubic(m, n, (m * m + n * n) / (1 - 2 * m))),
      same: (m, n) => [eqKey(conjCubic(m, n, (m * m + n * n) / (1 - 2 * m)))],
      patch: tag((m) => sign(m, "허근의 실수부분이 양수", "허근의 실수부분이 음수", "허근의 실수부분이 0")),
      // 조건이 셋뿐이고, 부호만 다른 짝(정답과 −정답)을 걷으면 정답을 놓을 수 있는 자리가 조건마다 하나뿐이고 서로
      // 겹친다. 하나만 늘린다.
      count: 1,
    }),
    "square-sum-of-real-roots-with-hidden-common-part": more<[number, number, number]>({
      domain: "p는 ±1~4, 실근을 주는 값 tr, 허근을 주는 값 ti는 ±1~10",
      when: "p²+4tr>0, p²+4ti<0",
      branch: "공통부분의 일차항이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 40 이하",
      each: () => spread(grid(nonzero(4), nonzero(10), nonzero(10)), "x15-hidden-common"),
      test: (p, tr, ti) =>
        (!(discOf(p, tr) > 0 && discOf(p, ti) < 0) && "갈리지 않음") ||
        (!small(nested(p, -(tr + ti), tr * ti), 40) && "계수가 큼") ||
        // 일차항이 없으면 x³의 부호만 바꾼 식(x를 -x로 바꾼 식)도 실근의 제곱의 합이 같아 변조가 드러나지 않는다.
        (tr + ti === 0 && "일차항이 없음"),
      twin: (p, tr, ti) => eqTwin(nested(p, -(tr + ti), tr * ti)),
      same: (p, tr, ti) => [eqKey(nested(p, -(tr + ti), tr * ti))],
      patch: tag((p) => sign(p, "공통부분의 일차항이 양수", "공통부분의 일차항이 음수")),
      count: 5,
    }),
    "middle-coefficient-of-symmetric-quartic-from-irrational-root": more<[number, number, number, number]>({
      domain: "x³의 계수 A는 ±1~8, 근 p±a√q는 (p+a√q)(p-a√q)=1인 것(p 2~12)",
      when: "역수가 켤레 무리수가 되려면 p²-a²q=1이어야 한다. q는 제곱 인수가 없다.",
      branch: "근의 무리수 부분이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "답의 절댓값 200 이하",
      each: () =>
        spread(
          grid(nonzero(8), UNITS, [1, -1]).map(([A, [p, a, q], s]) => [A, p, s * a, q] as [number, number, number, number]),
          "x15-irrational-root",
        ),
      test: (A, p) => Math.abs(2 - 4 * p * p - 2 * A * p) > 200 && "답이 큼",
      twin: (A, p, _a, q) => `${A},${p},${q}`,
      same: (A, p) => [eqKey([1, A, 2 - 4 * p * p - 2 * A * p, A, 1])],
      patch: tag((_A, _p, a) => sign(a, "근의 무리수 부분이 양수", "근의 무리수 부분이 음수")),
      count: 5,
    }),
    "coefficients-of-two-cubics-with-swapped-coefficients-sharing-an-imaginary-root": more<[number, number, number]>({
      domain: "공통인 이차식 x²-x+t의 t는 2~9, 두 실근 -r, -r2는 r+r2=t+1",
      when: "r≠r2, 두 상수항이 0이 아니다. a, b는 -20~20(검산이 찾는 범위).",
      branch: "한 삼차식의 실근이 양수 / 두 삼차식의 실근이 모두 음수(같은 판단 — 다섯까지)",
      load: "a, b의 절댓값 20 이하",
      each: () =>
        spread(
          grid(span(2, 9), span(-8, 10)).map(([t, r]) => [t, r, t + 1 - r] as [number, number, number]),
          "x15-swapped",
        ),
      test: (_t, r, r2) =>
        (r >= r2 && "차례") || ((r === 0 || r2 === 0) && "상수항 0") || ((Math.abs(r - 1) > 20 || Math.abs(r2 - 1) > 20) && "범위"),
      twin: (t, r, r2) => `${t}|${both(r, r2)}`,
      same: (t, r) => [eqKey(mulc([1, -1, t], [1, r]))],
      patch: tag((_t, r, r2) => (r < 0 || r2 < 0 ? "한 삼차식의 실근이 양수" : "두 삼차식의 실근이 모두 음수")),
      count: 5,
    }),
    "shortest-side-of-right-triangle-from-hypotenuse-and-area": more<[number, number]>({
      domain: "빗변이 아닌 두 변 a<b는 1~24이고 서로소, 넓이 ab/2가 자연수",
      when: "두 변의 비가 같으면 같은 문항이다(닮음).",
      branch: "빗변이 자연수 / 무리수(같은 판단 — 다섯까지)",
      load: "넓이 210 이하",
      each: () =>
        spread(
          grid(span(1, 12), span(2, 24)).filter(([a, b]) => {
            const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
            return a < b && g(a, b) === 1 && (a * b) % 2 === 0 && a * b <= 420;
          }),
          "x15-right-triangle",
        ),
      twin: (a, b) => ratioKey(a, b),
      same: (a, b) => [`tri:${ratioKey(a, b)}`],
      patch: tag((a, b) => (isSquare(a * a + b * b) ? "빗변이 자연수" : "빗변이 무리수")),
      count: 5,
    }),
    "constant-from-imaginary-root-and-coefficient-total": more<[number, number, number, number]>({
      domain: "허근 m±ni의 m은 ±1~4, n은 1~4, 실근 r는 ±1~6, 정답 자리 0~4",
      when: "세 계수의 합 K=(1+a+b+c)-1이 정해진다.",
      patch: tag((m) => sign(m, "허근의 실수부분이 양수", "허근의 실수부분이 음수")),
      branch: "허근의 실수부분이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 60 이하",
      each: () => seated(spread(grid(nonzero(4), span(1, 4), nonzero(6)), "x15-coefficient-total")),
      test: (m, n, r) => !small(conjCubic(m, n, r), 60) && "계수가 큼",
      twin: (m, n, r) => eqTwin(conjCubic(m, n, r)),
      same: (m, n, r) => [eqKey(conjCubic(m, n, r))],
      count: 5,
    }),
    "coefficient-when-cube-of-imaginary-root-is-real": more<["x" | "x2", number, number]>({
      domain: "허근의 실수부분 p는 ±1~3, 실근 -m의 m은 ±1~9",
      when: "주어진 두 계수가 0이 아니고, p에 대한 삼차방정식의 다른 실근이 없다.",
      branch: "미지수가 일차항의 계수 / 이차항의 계수 — 비교할 계수를 고르는 판단이 다르다",
      load: "상수항의 절댓값 200 이하",
      each: () => spread(grid(["x", "x2"] as const, nonzero(3), nonzero(9)), "x15-cube-real"),
      test: (unknown, p, m) => {
        const P2 = 4 * p * p;
        const [c, e, d] = [m - 2 * p, P2 - 2 * p * m, P2 * m];
        if (c === 0 || e === 0 || Math.abs(d) > 200) return "계수";
        const cubic = unknown === "x" ? [8, 4 * c, 0, -d] : [8, 0, -2 * e, -d];
        const rest = [8, cubic[1] + 8 * p, cubic[2] + p * (cubic[1] + 8 * p)];
        return rest[1] * rest[1] - 4 * rest[0] * rest[2] >= 0 && "p가 하나가 아님";
      },
      twin: (unknown, p, m) => `${unknown},${eqTwin(mulc([1, -2 * p, 4 * p * p], [1, m]))}`,
      same: (_u, p, m) => [eqKey(mulc([1, -2 * p, 4 * p * p], [1, m]))],
      // 공개한 검산이 p에 대한 삼차방정식을 넓게 훑어 느리다(문항마다 1초 남짓 · 변조 시험은 그 열 배). 남은 조건도 하나뿐이다.
      count: 1,
    }),
    "constant-for-exactly-three-distinct-real-roots": more<[number, number]>({
      domain: "p는 ±2, ±4, ±6, ±8(짝수), a는 ±1~20",
      when: "중근이 되는 값 h=-p²/4보다 다른 근 -a-h가 크다(a<p²/2).",
      branch: "일차항의 계수가 양수 / 음수(같은 판단 — 다섯까지)",
      load: "답의 절댓값 300 이하",
      each: () => spread(grid([2, -2, 4, -4, 6, -6, 8, -8], nonzero(20)), "x15-three-reals"),
      test: (p, a) => {
        const h = -(p * p) / 4;
        return (-a - h <= h && "다른 근") || (Math.abs(-h * h - a * h) > 300 && "답이 큼");
      },
      twin: (p, a) => levelTwin(nested(p, a, 0)),
      same: (p, a) => [levelKey(nested(p, a, 0))],
      patch: tag((p) => sign(p, "공통부분의 일차항이 양수", "공통부분의 일차항이 음수")),
      count: 5,
    }),
    "largest-integer-for-four-distinct-real-roots-of-symmetric-quartic": more<[number]>({
      domain: "대칭축 h는 ±6~10",
      when: "공개한 판이 |h|=1~5를 썼다. x를 -x로 바꾸면 h의 부호가 바뀐다.",
      branch: "두 근이 한쪽에 있는 경우가 최대 — |h|≥4면 늘 이 갈래라, 공개한 다섯과 합쳐 절반을 넘지 않게 둘만",
      load: "답 101 이하",
      each: () => spread([...span(6, 10), ...span(-10, -6)], "x15-largest-integer").map((h) => [h] as [number]),
      twin: (h) => `${Math.abs(h)}`,
      // 새 구조 «실근을 갖지 않는 최솟값»과 같은 식의 묶음(x³ · x의 계수 a=-2h)
      same: (h) => [`sym4a:${2 * Math.abs(h)}`],
      count: 1,
    }),
    "positive-root-sum-of-quartic-by-difference-of-squares": more<[number, number]>({
      domain: "p는 1~9, q는 1~5",
      when: "q²+4p가 제곱수이면 근이 유리수여서 «√9»처럼 쓰게 되므로 뺀다.",
      branch: "일차항의 계수가 1 / 1이 아님(같은 판단 — 다섯까지)",
      load: "상수항 p² 81 이하",
      each: () => spread(grid(span(1, 9), span(1, 5)), "x15-positive-sum"),
      test: (p, q) => isSquare(q * q + 4 * p) && "제곱수",
      twin: (p, q) => ratioKey(q * q, p),
      same: (p, q) => [eqKey([1, 0, -(2 * p + q * q), 0, p * p])],
      patch: tag((_p, q) => (q === 1 ? "일차항의 계수가 1" : "일차항의 계수가 1이 아님")),
      count: 5,
    }),
    "middle-coefficient-for-single-real-root-of-symmetric-quartic": more<[number, number]>({
      domain: "양 끝의 계수 c는 2~5, x³의 계수 A는 ±1~12",
      when: "t=2가 근인 경우와 t=-2가 근인 경우 가운데 정확히 하나만 다른 근에서 실근을 더 만들지 않는다.",
      branch: "t=2가 근인 경우 / t=-2가 근인 경우(x를 -x로 바꾸면 맞바뀐다 — 다섯까지)",
      patch: tag((c, A) => {
        const other = -A / c - 2;
        return Math.abs(other) < 2 || other === 2 ? "t=2가 근인 경우" : "t=-2가 근인 경우";
      }),
      load: "답의 절댓값 60 이하",
      each: () => spread(grid(span(2, 5), nonzero(12)), "x15-single-real"),
      test: (c, A) => {
        const kPlus = -2 * A - 2 * c;
        const kMinus = 2 * A - 2 * c;
        const otherPlus = -A / c - 2;
        const otherMinus = 2 - A / c;
        const okPlus = Math.abs(otherPlus) < 2 || otherPlus === 2;
        const okMinus = Math.abs(otherMinus) < 2 || otherMinus === -2;
        if (okPlus === okMinus) return "경우가 하나가 아님";
        return Math.abs(okPlus ? kPlus : kMinus) > 60 && "답이 큼";
      },
      twin: (c, A) => `${c},${Math.abs(A)}`,
      same: (c, A) => {
        const otherPlus = -A / c - 2;
        const okPlus = Math.abs(otherPlus) < 2 || otherPlus === 2;
        return [eqKey([c, A, okPlus ? -2 * A - 2 * c : 2 * A - 2 * c, A, c])];
      },
      count: 5,
    }),
    "sum-of-constants-giving-real-double-root-of-four-factor-product": more<[number[]]>({
      domain: "네 수 u는 -7~7에서 바깥 둘과 안쪽 둘의 합이 같은 것",
      when: "치환한 이차방정식의 중근이 경곗값보다 크다.",
      branch: "경곗값이 정수 / 분수(같은 판단 — 다섯까지)",
      load: "답의 절댓값 300 이하",
      each: () => spread(quads(-7, 7), "x15-double-root-sum").map((u) => [u] as [number[]]),
      test: (u) => {
        const [P, Q] = pq(u);
        const s = u[0] + u[3];
        const h = -(s * s) / 4;
        const v = (h + P) * (h + Q) - ((P - Q) ** 2) / 4;
        return (-(P + Q) / 2 <= h && "중근") || (Math.abs(v) > 300 && "답이 큼");
      },
      twin: (u) => levelTwin(fourFactors(u)),
      same: (u) => [levelKey(fourFactors(u))],
      patch: tag((u) => ((u[0] + u[3]) % 2 === 0 ? "경곗값이 정수" : "경곗값이 분수")),
      count: 5,
    }),
    "coefficients-of-symmetric-quartic-from-real-and-imaginary-roots": more<[number, number]>({
      domain: "실근 r는 ±2~8, 허근을 주는 값 ti는 -1, 0, 1",
      when: "|ti|<2이어야 x²-ti·x+1=0이 허근을 가진다.",
      patch: tag((r) => sign(r, "실근이 양수", "실근이 음수")),
      branch: "실근이 양수 / 음수(같은 판단 — 다섯까지)",
      load: "계수의 절댓값 80 이하",
      each: () => spread(grid([...span(2, 8), ...span(-8, -2)], [-1, 0, 1]), "x15-symmetric-roots"),
      test: (r, ti) => {
        const L = Math.abs(r);
        const Ltr = Math.sign(r) * (r * r + 1);
        return !small([-(Ltr + L * ti), 2 * L + Ltr * ti], 80) && "계수가 큼";
      },
      twin: (r, ti) => flip(r, ti),
      same: (r, ti) => {
        const L = Math.abs(r);
        const Ltr = Math.sign(r) * (r * r + 1);
        const a = -(Ltr + L * ti);
        return [eqKey([L, a, 2 * L + Ltr * ti, a, L])];
      },
      count: 5,
    }),
  },
  extra: x15Extra,
};
