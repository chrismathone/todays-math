/**
 * HC10225 절댓값을 포함한 일차부등식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `inequalities/i25.ts`는 고치지 않는다. HC10215 · HC10218 확장 판과 같은 방법을 쓴다.
 * - 판단이 같은 묶음(유형)은 늘린 것 다섯까지. 갈래 이름은 공개한 `make`의 것을 그대로 쓴다(공개 포함 절반 · 같은 답
 *   삼분의 일은 `pickMore`가 지킨다).
 * - 배수 · 부호(x를 -x로) · 평행이동(x를 x+t로, t는 정수)으로 같아지는 두 조건은 한 문항으로 본다(`twin`). 공개한
 *   다섯 문항의 열쇠와 같은 것도 고르지 않는다. 정수해를 세는 유형도 정수만큼 옮기면 판단이 같으므로 같은 열쇠이다.
 * - 객관식의 정답 자리는 공개한 `make`의 마지막 칸(`under`)으로 정한다. 그 자리에 놓을 수 없으면 `make`가 던져
 *   후보가 빠진다.
 * - 이차부등식의 결과(HC10226)와 해의 조건 · 제한된 범위 · 연립이차부등식 · 근의 위치(HC10228~HC10232)는 쓰지 않는다 —
 *   공개한 `make`의 풀이 · 오답 · 채점 기준이 이미 그것들을 쓰지 않으므로, 조건만 바꾼다.
 *
 * 늘리지 않는 유형과 까닭은 아래 `x25` 머리에 적는다.
 */
import { remark } from "../more";
import { more, type HighCase, type HighExpansion } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { inequalityLessons } from "./inequalities";
import {
  F,
  flip,
  fv,
  holds,
  lin,
  linear,
  meet,
  num,
  regionT,
  rs,
  type Frac,
  type Rel,
} from "./inequalities/kit";
import { audited, x25Extra } from "./x25extra";

const I25 = inequalityLessons.find((l) => l.lesson === "HC10225")!;
const PUB = new Map(I25.specs.map((s) => [s.key, s]));
/** 앞에서 n개(후보가 많으면 고르는 단계가 모두 만들어 보느라 느리다) */
const few = <T>(list: readonly T[], n = 300) => list.slice(0, n);
/** 공개한 two-abs-sum-cases 의 두 점과 x를 -x로 바꾼 두 점 */
const TWO_ABS_PUBLIC = new Set(
  (
    PUB.get("two-abs-sum-cases")!.args as readonly (readonly number[])[]
  ).flatMap(([a, b]) => [`${a}|${b}`, `${-b}|${-a}`]),
);
/** 공개한 bus-stop-two-distances 의 학교 위치와 배수 */
const BUS_PUBLIC = new Set(
  (
    PUB.get("bus-stop-two-distances")!.args as readonly (readonly number[])[]
  ).map(([b, k]) => `${b}|${k}`),
);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const mod = (a: number, m: number) => ((a % m) + m) % m;
const PLACES = span(0, 4);
const INSIDE = ["<", "\\le"] as const;
const OUTSIDE = [">", "\\ge"] as const;
const ALL = ["<", "\\le", ">", "\\ge"] as const;

/**
 * |px+q| ? k 의 열쇠: 배수(세 수의 최대공약수)를 지우고, x를 -x로 바꾸면 p의 부호가, 정수 t만큼 옮기면 q가 p의
 * 배수만큼 바뀐다 — 남는 것은 p, q를 p로 나눈 나머지(또는 그 부호를 바꾼 것), k이다.
 */
function lineKey(p: number, q: number, k: number) {
  const g = gcd(gcd(Math.abs(p), Math.abs(q)), Math.abs(k)) || 1;
  const [P, Q, K] = [Math.abs(p) / g, (Math.sign(p) * q) / g, k / g];
  const r = mod(Q, P);
  return `${P}|${Math.min(r, mod(-r, P))}|${K}`;
}

/* ── 독립 검토(msg_aaa5dff023b0) 뒤 고침의 도구 ───────────────────────────────── */

/** a (rel) b */
const holdsAt = (a: number, rel: string, b: number) => holds(a - b, rel as Rel);
/** -60~60의 정수 가운데 ok 인 것 */
const intsWhere = (ok: (x: number) => boolean) => span(-60, 60).filter(ok);
const sumOf = (z: readonly number[]) => z.reduce((s, v) => s + v, 0);
/** m (r1) |px+q| (r2) M 의 정수해의 합 */
const betweenSum = (
  p: number,
  q: number,
  m: number,
  r1: string,
  M: number,
  r2: string,
) =>
  sumOf(
    intsWhere(
      (x) =>
        holdsAt(m, r1, Math.abs(p * x + q)) &&
        holdsAt(Math.abs(p * x + q), r2, M),
    ),
  );
/** 기준 1의 흔한 오류(|px+q|≥m 을 -m≤px+q≤m 으로 풂)를 끝까지 따라간 합 */
const betweenSlip = (
  p: number,
  q: number,
  m: number,
  r1: string,
  M: number,
  r2: string,
) =>
  sumOf(
    intsWhere(
      (x) =>
        holdsAt(Math.abs(p * x + q), r1, m) &&
        holdsAt(Math.abs(p * x + q), r2, M),
    ),
  );
/** 기준 2의 흔한 오류(각 변에 -q 대신 q 를 더함): 그 해와, 첫째 해와의 공통부분의 정수의 합 */
function addSlip(p: number, q: number, m: number, r1: Rel, M: number, r2: Rel) {
  const W = meet(linear(p, flip(r2), -M + q), linear(p, r2, M + q));
  const ok = (x: number) =>
    holdsAt(p * x, flip(r2), -M + q) && holdsAt(p * x, r2, M + q);
  const sum = sumOf(
    intsWhere((x) => ok(x) && holdsAt(m, r1, Math.abs(p * x + q))),
  );
  return { W, sum };
}
const alsoAlt = (item: HighCase, at: number, text: string): HighCase => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return remark(item, at, 2, `${line[2]} ${text}`);
};
const partOf = (item: HighCase, at: number, part: 0 | 1 | 2 | 3) => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return line[part];
};
/**
 * 줄 `at` 앞에 배점 없는 풀이 줄을 넣는다. 별책 풀이 높이(228.6mm): 채점 줄 하나는 풀이 · 기준 · 만점에 세 번 찍히므로,
 * 긴 셈은 이 줄로 옮겨 한 번만 찍히게 하고 채점 줄에는 점수를 주는 까닭과 결론을 남긴다(2026-12-25).
 */
const insertLine = (item: HighCase, at: number, text: string): HighCase => ({
  ...item,
  steps: [...item.steps.slice(0, at), text, ...item.steps.slice(at)],
});
/** 모든 줄 · 채점 칸의 글에서 from 을 to 로 바꾼다 */
const swapAll = (item: HighCase, from: RegExp, to: string): HighCase => ({
  ...item,
  steps: item.steps.map((line) =>
    typeof line === "string"
      ? line.replace(from, to)
      : (line.map((p) =>
          typeof p === "string" ? p.replace(from, to) : p,
        ) as unknown as typeof line),
  ),
});
/** 줄의 수 글(정수 · \dfrac{a}{b} · -\dfrac{a}{b}) */
const valueOf = (s: string) => {
  const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(s.trim());
  return f ? ((f[1] ? -1 : 1) * Number(f[2])) / Number(f[3]) : Number(s);
};
/** 정수 x의 부등식에서 «<k»는 «≤k-1»이다 — 등호를 지운 위 끝 */
const closedUpper = (rel: string, k: number) => (rel === "<" ? k - 1 : k);
/** |x-c| 의 글(c는 분수일 수 있다) */
const distT = (letter: string, c: Frac) =>
  fv(c) === 0
    ? `|${letter}|`
    : `\\left|${letter}${fv(c) < 0 ? "+" : "-"}${num(F(Math.abs(c.n), c.d))}\\right|`;

/*
 * 늘리지 않는 유형과 까닭:
 * - distance-sum-always-letter: 답(a의 범위)은 «|a-b|와 k의 비교» 하나로 정해져, 두 점 b를 옮긴 것은 평행이동이고
 *   남는 것은 (등호, k)뿐이다. 공개한 다섯이 이미 그 짝을 쓰고, 남은 k는 수만 바꾼 것이다.
 * - distance-ratio-integers · temperature-tolerance: 공개한 발문 틀의 표기(«점 $\mathrm{P}(x)$», 온도 단위
 *   «$C\,{}^{\circ}\mathrm{C}$»)가 확장 판의 기계 표기 검사(문자 하나에 괄호 · 빈 묶음)에 걸린다. 발문 틀은 공개한
 *   판의 것이라 고치지 않으므로 늘리지 않는다. 거리의 비 · 활용은 새 구조(`x25extra.ts`)에서 다른 표기로 다룬다.
 */
export const x25: HighExpansion = {
  lesson: "HC10225",
  more: {
    /* ── 기본 ── */
    "abs-direct-solve": more<[number, number, string, number]>({
      domain:
        "x의 계수 p는 -4~5(0 제외), 상수항 q는 ±1~9, 비교하는 수 k는 1~12, 부등호 넷",
      when: "k가 양수여야 절댓값의 뜻으로 바로 벗긴다.",
      branch: "절댓값이 작다 / 크다",
      load: "끝점의 분모 5 이하",
      each: () =>
        few(
          spread(
            grid([-4, -3, -2, -1, 1, 2, 3, 4, 5], nonzero(9), ALL, span(1, 12)),
            "x25-direct",
          ),
        ),
      twin: (p, q, rel, k) => `${lineKey(p, q, k)}|${rel}`,
      count: 5,
    }),
    "abs-direct-integer-sum": more<[number, number, string, number, number]>({
      domain: "p는 1~5, q는 ±1~9, k는 2~12, 부등호 <, ≤, 정답 자리 0~4",
      when: "해가 유한한 범위라 정수를 모두 더할 수 있다.",
      branch: "끝점 포함 / 제외",
      load: "정수 열둘 이하",
      each: () =>
        few(
          spread(
            grid(span(1, 5), nonzero(9), INSIDE, span(2, 12), PLACES),
            "x25-direct-sum",
          ),
          400,
        ),
      test: (p, _q, _rel, k) => (2 * k) / p > 12 && "정수가 많음",
      twin: (p, q, rel, k) => `${lineKey(p, q, k)}|${rel}`,
      count: 5,
    }),
    "distance-integer-count": more<[number, number, number]>({
      domain: "가운데 a는 -9~9, 거리 b는 2~15, 등호 있음 · 없음",
      when: "b가 양수이다. 정수의 개수는 a를 옮겨도 같다.",
      branch: "끝점 포함 / 제외",
      load: "개수 31 이하",
      each: () =>
        spread(grid(span(-9, 9), span(2, 15), [0, 1]), "x25-distance"),
      twin: (_a, b, form) => `${b}|${form}`,
      count: 5,
    }),
    "abs-against-linear-least-integer": more<
      [number, number, string, number, number]
    >({
      domain:
        "p는 1~4, q는 ±1~8, 오른쪽 일차식의 기울기 m은 1~3, 상수 c는 -3~10, 부등호 <, ≤",
      when: "해가 아래로 막힌 한 범위이다(공개한 `make`가 확인한다).",
      branch: "양쪽이 막힌 해 / 한쪽이 열린 해",
      load: "끝점의 분모 7 이하",
      each: () =>
        few(
          spread(
            grid(span(1, 4), nonzero(8), INSIDE, span(1, 3), span(-3, 10)),
            "x25-least",
          ),
        ),
      twin: (p, q, rel, m, c) => {
        const t = Math.floor(q / p);
        return `${p}|${m}|${q - p * t}|${c - m * t}|${rel}`;
      },
      count: 5,
    }),
    "two-abs-sum-cases": more<[number, number, string, number]>({
      domain: "두 점 a<b는 -6~8, 합과 비교하는 수 c는 b-a+1~14, 부등호 넷",
      when: "c가 두 점 사이의 거리보다 커야 가운데 범위 밖에도 해가 있다. 끝점 (a+b±c)/2가 정수이다(a+b+c가 짝수).",
      branch: "합이 작다 / 크다",
      load: "끝점이 정수",
      each: () =>
        spread(
          grid(span(-6, 8), span(-6, 8), ALL, span(2, 14)).filter(
            ([a, b, , c]) => a < b && c > b - a,
          ),
          "x25-two-abs",
        ),
      // 별책 풀이 높이(228.6mm): 끝점이 분수이면 분수가 든 줄이 열 줄 남짓이라 287.5mm였다(분수만으로 54mm). 끝점이
      // 정수인 조건만 쓴다 — 고른 다섯 가운데 끝점이 분수였던 다섯째만 바뀐다(총괄 msg_43dc27fe61e6). 바뀐 수가 공개한
      // 문항과 같은 두 점(또는 x를 -x로 바꾼 두 점)이 되지 않게 한다.
      test: (a, b, _rel, c) =>
        ((a + b + c) % 2 !== 0 && "끝점이 분수") ||
        (TWO_ABS_PUBLIC.has(`${a}|${b}`) && "공개 문항과 같은 두 점"),
      twin: (a, b, rel, c) => `${b - a}|${c}|${rel}`,
      // 검토 4: 거리의 합을 한꺼번에 읽는 풀이(바깥으로 d만큼 나가면 합이 (b−a)+2d)를 바깥 두 범위의 기준과 합치는 기준의
      // 대안에 둔다.
      patch: (item, a, b, rel, c) => {
        const at = `두 점 $${a}$, $${b}$ 사이에서는 거리의 합이 $${b - a}$로 일정하고, 두 점의 바깥으로 $d$만큼 떨어진 점에서는 합이 $${b - a}+2d$이므로 $${b - a}+2d${rs(rel as Rel)}${c}$, 곧 $d${rs(rel as Rel)}${num(F(c - (b - a), 2))}$에서 양쪽 바깥을 함께 읽은 풀이는`;
        let x = alsoAlt(item, 1, `${at} 이 기준의 점수를 준다.`);
        x = alsoAlt(x, 3, `${at} 이 기준의 점수를 준다.`);
        return alsoAlt(
          x,
          4,
          "양쪽 바깥을 함께 읽은 풀이는 그 범위와 가운데 범위의 판단을 합쳐 답을 적어도 된다.",
        );
      },
      count: 5,
    }),
    "abs-between-two-bounds": more<
      [number, number, number, string, number, string]
    >({
      domain:
        "p는 1~3, q는 ±1~6, 아래 수 m은 1~5, 위 수 M은 m+2~m+8, 두 부등호",
      when: "m<M이고 둘 다 양수이다.",
      branch: "아래 수 제외 / 포함",
      load: "정수 스물 이하",
      each: () =>
        few(
          spread(
            grid(
              span(1, 3),
              nonzero(6),
              span(1, 5),
              INSIDE,
              span(3, 13),
              INSIDE,
            ).filter(
              ([p, , m, , M]) => M - m >= 2 && M - m <= 8 && (2 * M) / p <= 20,
            ),
            "x25-between",
          ),
        ),
      // 검토 msg_aaa5dff023b0 의 1: 정수 x에서 |px+q|도 정수이므로 «m<»은 «m+1≤», «<M»은 «≤M-1»이다 — 등호를 지우고
      // 답에 쓰이는 절댓값의 정수 범위로 견준다(1<|x+6|<5 는 공개한 2≤|x-1|≤4 와 같다). 겹친 하나를 빼고 채우지 않는다.
      twin: (p, q, m, r1, M, r2) => {
        const [lo, hi] = [r1 === "<" ? m + 1 : m, r2 === "<" ? M - 1 : M];
        const g = gcd(gcd(gcd(Math.abs(p), Math.abs(q)), lo), hi) || 1;
        return `${lineKey(p / g, q / g, 0)}|${lo / g}|${hi / g}`;
      },
      // 검토 3: 기준 1의 흔한 오류대로 끝까지 해도 합이 같으면(|2x+1|≥5 를 −3≤x≤2 로) 버린다. 기준 2의 오류는 끝까지
      // 이어지는 «각 변에 q를 더한» 잘못으로 바꾸고(합이 정답과 같으면 버린다), 한 번에 둘로 나누는 풀이를 이어지는
      // 기준마다 대안에 둔다(검토 4).
      test: (p, q, m, r1, M, r2) => {
        const s = betweenSum(p, q, m, r1, M, r2);
        if (betweenSlip(p, q, m, r1, M, r2) === s)
          return "기준 1의 오류가 정답";
        return (
          addSlip(p, q, m, r1 as Rel, M, r2 as Rel).sum === s &&
          "기준 2의 오류가 정답"
        );
      },
      patch: (item, p, q, m, r1, M, r2) => {
        const e = lin(p, q);
        const { W, sum } = addSlip(p, q, m, r1 as Rel, M, r2 as Rel);
        const once = `$${m}${rs(r1 as Rel)}|${e}|${rs(r2 as Rel)}${M}$을 $${-M}${rs(r2 as Rel)}${e}${rs(r1 as Rel)}${-m}$ 또는 $${m}${rs(r1 as Rel)}${e}${rs(r2 as Rel)}${M}$로 한 번에 나누어 푼 풀이는`;
        let x = alsoAlt(item, 1, `${once} 이 기준의 점수를 준다.`);
        x = alsoAlt(x, 2, `${once} 이 기준의 점수를 준다.`);
        x = alsoAlt(
          x,
          3,
          `${once} 얻은 두 범위를 그대로 공통부분으로 써도 된다.`,
        );
        return remark(
          x,
          2,
          3,
          `$${-M}${rs(r2 as Rel)}${e}${rs(r2 as Rel)}${M}$의 각 변에 $${-q}$가 아니라 $${q}$를 더해 ${regionT(W)}를 얻고, 첫째 부등식의 해와의 공통부분에 있는 정수의 합을 $${sum}$로 구했다.`,
        );
      },
      count: 3,
    }),

    /* ── 응용 ── */
    "abs-difference-solution": more<[number, number, string, number]>({
      domain: "두 점 a, b는 -6~6, 차와 비교하는 수 c는 ±1~6, 부등호 넷",
      when: "|c|가 두 점 사이의 거리보다 작아야 해가 한쪽으로 열린 범위이다.",
      branch: "오른쪽으로 열린 해 / 왼쪽으로 열린 해",
      load: "끝점의 분모 2",
      each: () =>
        few(
          spread(
            grid(span(-6, 6), span(-6, 6), ALL, nonzero(6)).filter(
              ([a, b, , c]) => a !== b && Math.abs(c) < Math.abs(a - b),
            ),
            "x25-difference",
          ),
        ),
      twin: (a, b, rel, c) => `${b - a}|${c}|${rel}`,
      count: 5,
    }),
    "abs-constants-from-solution": more<
      [number, number, number, number, number]
    >({
      domain:
        "x의 계수 p는 2~6, 상수 a는 ±1~12, b는 1~9, 등호 있음 · 없음, 정답 자리 0~4",
      when: "b가 양수이다.",
      branch: "끝점 포함 / 제외",
      load: "ab의 절댓값 100 이하",
      each: () =>
        few(
          spread(
            grid(span(2, 6), [0, 1], nonzero(12), span(1, 9), PLACES),
            "x25-constants",
          ),
          400,
        ),
      test: (_p, _f, a, b) => Math.abs(a * b) > 100 && "ab가 큼",
      twin: (p, form, a, b) =>
        `${p}|${form}|${Math.min(mod(a, p), mod(-a, p))}|${b}`,
      count: 5,
    }),
    "abs-system-integer-count": more<
      [number, number, string, number, number, number, string, number]
    >({
      domain:
        "첫째 |p₁x+q₁|<k₁(p₁ 1~3, k₁ 3~14), 둘째 |p₂x+q₂|>k₂(p₂ 1~3, k₂ 1~7), 상수항 ±1~8",
      when: "둘째 부등식이 첫째의 해에서 정수를 덜어 낸다(공개한 `make`가 정수가 남는지 본다).",
      branch: "두 조각 / 한 조각",
      load: "정수 스물 이하",
      each: () =>
        few(
          spread(
            grid(
              span(1, 3),
              nonzero(8),
              INSIDE,
              span(3, 14),
              span(1, 3),
              nonzero(8),
              OUTSIDE,
              span(1, 7),
            ).filter(
              ([p1, , , k1, p2, , , k2]) =>
                (2 * k1) / p1 <= 20 && k2 / p2 < k1 / p1,
            ),
            "x25-system",
          ),
          500,
        ),
      twin: (p1, q1, r1, k1, p2, q2, r2, k2) => {
        const t = Math.floor(q1 / p1);
        return [p1, q1 - p1 * t, r1, k1, p2, q2 - p2 * t, r2, k2].join("|");
      },
      // 검토 3: 둘째 부등식이 첫째의 정수해에서 하나도 덜어 내지 않으면(빼는 구간에 정수가 없거나 두 구간이 만나지
      // 않으면) 둘째가 답에 쓰이지 않는다.
      test: (p1, q1, r1, k1, p2, q2, r2, k2) =>
        !intsWhere((x) => holdsAt(Math.abs(p1 * x + q1), r1, k1)).some(
          (x) => !holdsAt(Math.abs(p2 * x + q2), r2, k2),
        ) && "둘째 부등식이 정수를 덜지 않음",
      count: 5,
    }),
    "abs-overlap-letter-range": more<
      [number, number, string, number, string, number]
    >({
      domain:
        "p는 1~3, q는 ±1~9, k는 2~10, 둘째 부등식의 반지름 d는 1~4, 두 부등호",
      when: "첫째 부등식의 해가 비지 않는다.",
      branch: "끝점 포함 / 제외",
      load: "끝점의 분모 3 이하",
      each: () =>
        few(
          spread(
            grid(
              span(1, 3),
              nonzero(9),
              INSIDE,
              span(2, 10),
              INSIDE,
              span(1, 4),
            ),
            "x25-overlap",
          ),
        ),
      // 검토 1: 실수 x라 평행이동 · 배수(x를 몇 배)로 같아지는 것은 두 반지름의 비뿐이다 — 등호도 지운다
      // (|x+7|≤3, |x−a|≤1 과 |x+2|≤6, |x−a|≤2 가 같다). 겹친 것은 빼고 채우지 않는다.
      twin: (p, _q, _r1, k, _r2, d) => {
        const g = gcd(k, p * d) || 1;
        return `${k / g}:${(p * d) / g}`;
      },
      // 검토 4: 중심과 반지름으로 바로 세우는 풀이(두 구간이 만날 조건 = 중심 사이의 거리와 반지름의 합)를 대안에 둔다.
      patch: (item, p, q, r1, k, r2, d) => {
        const both = r1 === "\\le" && r2 === "\\le";
        const c = F(-q, p);
        const R = num(F(k, p));
        const at = `두 해를 중심이 $${num(c)}$, 반지름이 $${R}$인 범위와 중심이 $a$, 반지름이 $${d}$인 범위로 읽고, 두 범위가 만날 조건 $${distT("a", c)}${both ? "\\le " : "<"}${R}+${d}$를 바로 세운 풀이는`;
        // 별책 풀이 높이(228.6mm — 231.8mm이던 것): 기준 1 · 2에는 같은 풀이를 수 없이 적는다. 중심과 반지름의 수(분수일 수
        // 있다)를 적은 식은 그 식을 푸는 기준 3에만 둔다.
        const brief = `두 해를 중심과 반지름으로 읽고 두 범위가 만날 조건(중심 사이의 거리가 반지름의 합${both ? " 이하" : "보다 작음"})을 바로 세운 풀이는 이 기준의 점수를 준다.`;
        let x = alsoAlt(item, 1, brief);
        x = alsoAlt(x, 2, brief);
        return alsoAlt(x, 3, `${at} 이 식을 풀어 $a$의 범위를 얻어도 된다.`);
      },
      count: 3,
    }),

    /* ── 심화하 ── */
    "nested-abs-integer-count": more<[number, number, string, number, number]>({
      domain: "a는 1~9, b는 1~8, c는 1~b, 부등호 <, ≤, 정답 자리 0~4",
      when: "c≤b여야 안쪽 절댓값의 아래 조건이 생긴다. 자연수만 세므로 a를 옮기면 답이 바뀐다.",
      branch: "두 조각 / 한 점을 뺀 범위",
      load: "자연수 스물 이하",
      each: () =>
        few(
          spread(
            grid(span(1, 9), span(1, 8), INSIDE, span(1, 8), PLACES).filter(
              ([, b, , c]) => c <= b,
            ),
            "x25-nested",
          ),
          400,
        ),
      twin: (a, b, rel, c) => `${a}|${b}|${rel}|${c}`,
      // 검토 1 · 3: 해가 모두 양수이면 «자연수» 조건이 쓰이지 않고, 그러면 a를 옮긴 것은 평행이동이다(||x−8|−2|<2 는
      // 공개한 ||x−2|−2|<2 와 같다). 0 이하의 정수가 해에 들어야 한다. 그렇게 빠진 하나는 채우지 않는다.
      test: (a, b, rel, c) =>
        !intsWhere(
          (x) => x <= 0 && holdsAt(Math.abs(Math.abs(x - a) - b), rel, c),
        ).length && "자연수 조건이 쓰이지 않음",
      // 공개한 다섯 가운데 «두 조각»이 넷이다. 둘을 늘리면 합이 일곱이라 갈래 상한이 셋이어서, 늘린 둘을 모두 «한 점을
      // 뺀 범위»로 골라도 «두 조각» 넷이 상한을 넘는다(공용 시험 «갈래 절반»). 셋이면 정답 자리가 두 곳에 몰린다(공용 시험
      // «세 곳 이상»). 그래서 늘리지 않는다.
      count: 0,
    }),
    "abs-count-to-k-range": more<[number, number, string, number]>({
      domain: "p는 1~4, q는 ±1~9, 부등호 <, ≤, 정수의 개수 N은 2~9",
      when: "개수가 N에서 N+1로 바뀌는 k가 N-1에서 N으로 바뀌는 k보다 커야 한다(공개한 `make`가 본다).",
      branch: "등호 포함 / 제외",
      load: "k의 분모 1",
      each: () =>
        few(
          spread(
            grid(span(1, 4), nonzero(9), INSIDE, span(2, 9)),
            "x25-count-k",
          ),
        ),
      twin: (p, q, rel, N) => `${lineKey(p, q, 1)}|${rel}|${N}`,
      count: 5,
    }),
    "three-abs-integer-count": more<[number, number, number, string, number]>({
      domain:
        "세 점 z₁<z₂<z₃는 -4~6, 부등호 <, ≤, 합과 비교하는 수 m은 가장 작은 합+1~가장 작은 합+12",
      when: "m이 세 거리의 합의 가장 작은 값보다 커야 해가 있다.",
      branch: "끝점 포함 / 제외",
      load: "정수 스물 이하",
      each: () =>
        few(
          spread(
            grid(
              span(-4, 6),
              span(-4, 6),
              span(-4, 6),
              INSIDE,
              span(4, 20),
            ).filter(
              ([a, b, c, , m]) =>
                a < b && b < c && m > c - a && m <= c - a + 12,
            ),
            "x25-three",
          ),
        ),
      // 검토 1: 정수 x에서 좌변도 정수이므로 «<m»은 «≤m−1»이다 — 등호를 지운 위 끝으로 견준다(공개한 <10 과 ≤9).
      twin: (a, b, c, rel, m) =>
        [[b - a, c - b].join(","), [c - b, b - a].join(",")].sort()[0] +
        `|${closedUpper(rel, m)}`,
      count: 3,
    }),
    "abs-letter-coefficient-from-solution": more<
      [number, string, number, number]
    >({
      domain: "상수항 m은 ±1~6, 부등호 <, ≤, 정할 두 수 a는 ±1~6, b는 2~9",
      when: "해의 가운데가 0이 아니어야 a가 정해진다(공개한 `make`가 본다).",
      branch: "끝점 포함 / 제외",
      load: "끝점의 분모 6 이하",
      each: () =>
        few(
          spread(
            grid(nonzero(6), INSIDE, nonzero(6), span(2, 9)),
            "x25-letter-coef",
          ),
        ),
      twin: (m, rel, a, b) => {
        // |ax+m|<b 를 -1배 하면 |-ax-m|<b — 부호만 바뀐 같은 문항
        const s = Math.sign(a);
        return `${s * a}|${s * m}|${rel}|${b}`;
      },
      count: 5,
    }),
    "budget-tolerance-naturals": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "한 개 값 p는 500~2000(100 간격), 배송비 c는 2000~5000, 기준 B는 p의 배수, 허용 차 t, 기준 금액 S는 p의 배수",
      when: "배송비를 낼 때와 내지 않을 때 모두 자연수 x가 있다(공개한 `make`가 본다).",
      branch: "끝점 포함 / 제외",
      load: "자연수 x 스물 이하",
      each: () =>
        few(
          spread(
            grid(
              span(5, 20),
              span(4, 10),
              span(8, 16),
              span(2, 6),
              span(6, 14),
              [0, 1],
            )
              .map(
                ([p, c, B, t, S, f]) =>
                  [
                    p * 100,
                    c * 500,
                    B * p * 100,
                    (t * p * 100) / 2,
                    S * p * 100,
                    f,
                  ] as [number, number, number, number, number, number],
              )
              .filter(([p, c, B, , S]) => S < B && c < B - S + p * 4),
            "x25-budget",
          ),
          500,
        ),
      twin: (p, c, B, t, S, form) =>
        [c / p, B / p, t / p, S / p, form].join("|"),
      // 검토 4: 한 경우에서 구한 범위의 자연수가 모두 그 경우의 조건을 만족시키면 «그 경우인 것만 고르지 못했다»는
      // 일어날 수 없다 — 그때는 «그 안의 자연수를 빠뜨리거나 더 넣었다»로 둔다.
      patch: (item) => {
        let x = item;
        item.steps.forEach((line, at) => {
          if (typeof line === "string") return;
          const m = /^\$x(<|\\ge )(\d+)\$일 때 \$x\$의 범위는 구했으나 /.exec(
            line[1],
          );
          const r = /에서 \$(.+?)(\\le |<)x(\\le |<)(.+?)\$이므로/.exec(
            line[0],
          );
          if (!m || !r || !line[1].endsWith("인 것만 고르지 못했다.")) return;
          const [lo, hi, B] = [valueOf(r[1]), valueOf(r[4]), Number(m[2])];
          const xs = span(1, 200).filter(
            (v) =>
              (r[2] === "<" ? v > lo : v >= lo) &&
              (r[3] === "<" ? v < hi : v <= hi),
          );
          if (xs.every((v) => (m[1] === "<" ? v < B : v >= B)))
            x = remark(
              x,
              at,
              1,
              `$x${m[1]}${B}$일 때 $x$의 범위는 구했으나 그 안의 자연수를 빠뜨리거나 더 넣었다.`,
            );
        });
        return x;
      },
      count: 5,
    }),

    /* ── 심화중 ── */
    "abs-containment-integer-a": more<
      [number, number, string, number, string, number, number]
    >({
      domain:
        "바깥 |px+q|<k(p 1~3, q ±1~6, k 4~12), 안쪽 |x-a|<d(d 1~3), 정답 자리 0~4",
      when: "정수 a가 둘 이상이다(공개한 `make`가 본다).",
      branch: "끝점의 등호 조합(공개한 갈래)",
      load: "정수 a 열 이하",
      each: () =>
        few(
          spread(
            grid(
              span(1, 3),
              nonzero(6),
              INSIDE,
              span(4, 12),
              INSIDE,
              span(1, 3),
              PLACES,
            ),
            "x25-contain",
          ),
          500,
        ),
      twin: (p, q, r1, k, r2, d) => `${lineKey(p, q, k)}|${r1}|${r2}|${d}`,
      count: 5,
    }),
    "sum-abs-count-k-values": more<[number, number, string, number, number]>({
      domain:
        "두 점 a<0<b(a -4~-1, b 1~7), 부등호 <, ≤, 자연수의 개수 N은 2~9, 정답 자리 0~4",
      when: "자연수만 세므로 두 점을 옮기면 답이 바뀐다.",
      branch: "끝점 포함 / 제외",
      load: "k 서른 이하",
      each: () =>
        few(
          spread(
            grid(span(-4, -1), span(1, 7), INSIDE, span(2, 9), PLACES),
            "x25-sum-k",
          ),
          400,
        ),
      twin: (a, b, rel, N) => `${a}|${b}|${rel}|${N}`,
      count: 5,
    }),
    "weighted-abs-integer-sum": more<
      [number, number, number, string, number, number, string, number]
    >({
      domain:
        "첫째 |x+q|+r|x|의 꼴(p 2~3, q ±1~9, r ±1~4), 위 수 m 8~16, 둘째 |x+s|>d(s ±1~2, d 1~2)",
      when: "둘째 해가 두 조각이고 정수를 덜어 낸다(공개한 `make`가 본다).",
      branch: "끝점 포함 / 제외",
      load: "정수 스물 이하",
      each: () =>
        few(
          spread(
            grid(
              span(2, 3),
              nonzero(9),
              nonzero(4),
              INSIDE,
              span(8, 16),
              [-2, -1, 1, 2],
              OUTSIDE,
              span(1, 2),
            ),
            "x25-weighted-sum",
          ),
          500,
        ),
      twin: (...a) => a.join("|"),
      count: 5,
    }),
    "weighted-abs-unique-solution": more<
      [number, number, number, number, number, number]
    >({
      domain: "세 항 w₁|x-a|+w₂|x-b|+w₃|x-c|(무게 1~3, 점 -6~6)",
      when: "가장 작은 값이 한 점에서만 나오고 그 값이 정수이다(공개한 `make`가 본다).",
      branch: "가운데 점 / 끝 점",
      load: "k 서른 이하",
      each: () =>
        few(
          spread(
            grid(
              span(1, 3),
              span(-6, 6),
              span(1, 3),
              span(-6, 6),
              span(1, 3),
              span(-6, 6),
            ).filter(([, a, , b, , c]) => a < b && b < c),
            "x25-unique",
          ),
          500,
        ),
      twin: (w1, a, w2, b, w3, c) => `${w1},${b - a},${w2},${c - b},${w3}`,
      count: 5,
    }),
    "abs-system-letter-integer-count": more<
      [number, number, string, number, string, number]
    >({
      domain:
        "p는 1~3, q는 ±1~6, k는 3~12, 둘째 부등호 넷, 남길 정수의 개수 N은 1~6",
      when: "첫째 해의 정수가 N보다 많다(공개한 `make`가 본다).",
      branch: "위에서부터 남김 / 아래에서부터 남김",
      load: "정수 스물 이하",
      each: () =>
        few(
          spread(
            grid(span(1, 3), nonzero(6), INSIDE, span(3, 12), ALL, span(1, 6)),
            "x25-letter-count",
          ),
        ),
      twin: (p, q, r1, k, r2, N) => `${lineKey(p, q, k)}|${r1}|${r2}|${N}`,
      count: 5,
    }),
    "bus-stop-two-distances": more<[number, number, number]>({
      domain:
        "학교의 위치 b는 4~12, 배수 k는 2~4, 거리의 합의 상한 s는 b+1~b+14",
      when: "s가 b보다 커야 두 거리의 합 조건이 뜻이 있다.",
      branch: "두 갈래 / 한 갈래",
      load: "정수 위치 서른 이하",
      each: () =>
        spread(
          grid(span(4, 12), span(2, 4), span(5, 26)).filter(
            ([b, , s]) => s > b && s <= b + 14,
          ),
          "x25-bus",
        ),
      // 별책 풀이 높이(228.6mm): 두 조건의 해의 네 끝 b/(k-1) · b/(k+1) · (b±s)/2 가운데 셋 이상이 분수이면 분수가 든 줄이
      // 풀이와 채점에 열 번 넘게 찍혀 글을 줄여도 234mm였다. 그런 수는 쓰지 않는다 — 고른 다섯 가운데 둘만 바뀐다
      // (총괄 msg_43dc27fe61e6). 바뀐 수의 첫째 조건이 공개한 문항과 같아지지 않게 한다.
      test: (b, k, s) =>
        ((b % (k - 1) ? 1 : 0) +
          (b % (k + 1) ? 1 : 0) +
          ((b + s) % 2 ? 2 : 0) >=
          3 &&
          "분수인 끝이 많음") ||
        (BUS_PUBLIC.has(`${b}|${k}`) && "공개 문항과 같은 첫째 조건"),
      twin: (b, k, s) => `${b}|${k}|${s}`,
      // 검토 4: 두 조건을 절댓값 부등식으로 옮긴 판단(해설 첫 줄)만 바르게 한 답도 기준 1의 부분 점수를 받는다.
      // 별책 풀이 높이(228.6mm — 242.7 ~ 270.4mm이던 것): 범위마다 벗겨 푼 셈은 조건마다 배점 없는 풀이 줄로 옮기고,
      // 기준 1 · 2의 채점 줄에는 점수를 주는 까닭(가운데 범위에서 |x-b|의 부호 · 거리의 합이 b로 일정)과 두 조건의 해를
      // 남긴다. 검산이 읽는 두 조건의 해의 끝은 그대로 그 줄에 있다.
      patch: (item: HighCase, b: number, _k: number, s: number) => {
        let out = remark(
          item,
          1,
          1,
          `${partOf(item, 1, 1).replace(/다\.$/, "")}거나, 두 조건을 절댓값 부등식으로 옮겼으나 범위를 나누지 못했다.`,
        );
        const cut = (at: number) => {
          const m = /^(.+) 따라서 (\S+ 조건의 해는 .+이다\.)$/.exec(
            partOf(out, at, 0),
          );
          if (!m) throw Error(`${at}번 줄을 가를 수 없습니다.`);
          return [m[1], m[2]] as const;
        };
        const [work1, end1] = cut(1);
        const [work2, end2] = cut(2);
        out = remark(
          out,
          1,
          0,
          `$0\\le x<${b}$에서 $|x-${b}|=${b}-x$임에 주의하여 세 범위의 해를 합치면 ${end1}`,
        );
        out = remark(
          out,
          2,
          0,
          `가운데 범위에서 일정한 좌변 $${b}$는 $${s}$ 이하라 모두 해이므로, 세 범위의 해를 합치면 ${end2}`,
        );
        return insertLine(insertLine(out, 2, work2), 1, work1);
      },
      count: 5,
    }),

    /* ── 심화상 ── */
    "weighted-abs-length-k": more<
      [number, number, number, number, boolean, number]
    >({
      domain:
        "무거운 항 w|x-p|(w 2~4), 가벼운 항 |x-q|, 두 점 -3~7, 해의 길이 L 3~10, 정답 자리 0~4",
      when: "k가 정수이고 한 경우만 맞는다(공개한 `make`가 본다).",
      branch: "끝이 두 점 사이 / 끝이 바깥",
      load: "k 서른 이하",
      each: () =>
        few(
          spread(
            grid(
              span(2, 4),
              span(-3, 7),
              span(-3, 7),
              span(3, 10),
              [false, true],
              PLACES,
            ).filter(([, p, q]) => p !== q),
            "x25-length",
          ),
          500,
        ),
      twin: (w, p, q, L) => `${w}|${Math.abs(q - p)}|${L}`,
      // 늘리지 않는다: 공개한 검산이 k 를 240번 풀어 문항마다 3초 가까이 들고, 공용 변조 시험(수마다 다시 검산)이
      // 차시의 시간 상한(20초)을 넘긴다. 공개한 검산은 고치지 않는다(HC10215 의 서로 다른 실근 개수 유형과 같은 까닭).
      count: 0,
    }),
    "warehouse-cost-integer-count": more<
      [number, number, number, number, number]
    >({
      domain:
        "공장 B의 위치 b는 4~10, 오가는 횟수 m, k는 1~5(서로 다름), 더 드는 비용 E는 5~20, 정답 자리 0~4",
      when: "두 횟수가 달라야 가장 싼 곳이 한 점이다.",
      branch: "A 쪽이 무거움 / B 쪽이 무거움",
      load: "정수 위치 서른 이하",
      each: () =>
        few(
          spread(
            grid(
              span(4, 10),
              span(1, 5),
              span(1, 5),
              span(5, 20),
              PLACES,
            ).filter(([, m, k]) => m !== k),
            "x25-warehouse",
          ),
          500,
        ),
      twin: (b, m, k, E) => `${b}|${Math.max(m, k)}|${Math.min(m, k)}|${E}`,
      count: 5,
    }),
    "nested-abs-count-to-k": more<[number, number, string, number]>({
      domain:
        "안쪽 점 p는 -3~3, 바깥 수 q는 1~5, 부등호 <, ≤, 정수의 개수 N은 6~20",
      when: "개수가 N인 자연수 k가 하나뿐이다(공개한 `make`가 본다).",
      branch: "(i) · (ii)의 경우(공개한 갈래)",
      load: "k 스물 이하",
      each: () =>
        spread(
          grid(span(-3, 3), span(1, 5), INSIDE, span(6, 20)),
          "x25-nested-k",
        ),
      // 검토 1: 정수 x에서 «<k»는 «≤k−1»이라 등호만 다른 둘은 답만 하나 다른 같은 문항이다 — 등호를 지운다.
      twin: (_p, q, _rel, N) => `${q}|${N}`,
      count: 3,
    }),
    "abs-ratio-solution-sum": more<[number, string, number, number]>({
      domain: "배수 m은 2~4, 부등호 넷, 해의 끝 s<t는 -4~10",
      when: "a, b가 정수로 정해진다(공개한 `make`가 본다).",
      branch: "해가 바깥쪽 / 사이",
      load: "a+b의 절댓값 서른 이하",
      each: () =>
        few(
          spread(
            grid(span(2, 4), ALL, span(-4, 10), span(-4, 10)).filter(
              ([, , s, t]) => s < t,
            ),
            "x25-ratio-sum",
          ),
        ),
      twin: (m, rel, s, t) => `${m}|${rel}|${s}|${t}`,
      // 늘리지 않는다(검토 msg_aaa5dff023b0 의 1): |x−a| ? m|x−b| 는 끝점을 바꾸어도 평행이동 · 배수로 공개한 문항과
      // 같고, 공개한 판이 배수 2, 3, 4 를 이미 쓴다. 다섯을 모두 빼고 채우지 않는다.
      count: 0,
    }),
    "abs-below-line-k-range": more<[number, number, number, number, string]>({
      domain: "두 항 w₁|x+c₁|+w₂|x+c₂|(무게 1~3, 상수 -5~5), 부등호 <, ≤",
      when: "양 끝의 k에서 해가 있다(공개한 `make`가 본다).",
      branch: "오른쪽 · 왼쪽의 경계가 꺾인 점 / 기울기",
      load: "k의 분모 6 이하",
      each: () =>
        few(
          spread(
            grid(span(1, 3), span(-5, 5), span(1, 3), span(-5, 5), [
              "\\le",
              "<",
            ]).filter(([, a, , b]) => a !== b),
            "x25-below",
          ),
          500,
        ),
      // 별책 풀이 높이(228.6mm): k의 범위의 끝이 분수이면 분수가 든 줄이 풀이와 채점에 열 번 넘게 찍혀 245.8mm였다(끝이
      // 정수인 문항은 174.8mm). 끝이 분수인 수는 쓰지 않는다 — 고른 셋 가운데 하나만 바뀐다(총괄 msg_43dc27fe61e6).
      test: (...args) => {
        try {
          const made = (
            PUB.get("abs-below-line-k-range")!.make as (
              ...a: unknown[]
            ) => HighCase
          )(...args);
          return made.answer.includes("frac") && "k의 끝이 분수";
        } catch {
          return false;
        }
      },
      // 검토 1: x를 몇 배 하면 kx 의 k는 그대로이고 두 상수가 함께 배로 바뀐다. x를 −x로 바꾸면 상수의 부호가 바뀐다.
      // 등호도 지운다(|x+4|+|x−4|≤kx 와 |x−5|+|x+5|<kx 가 같다).
      // 두 무게를 함께 배로 늘인 것(3|x+4|+3|x−4|)도 k만 배가 되는 같은 문항이다.
      twin: (w1, c1, w2, c2) => {
        const g = gcd(c1, c2) || 1;
        const h = gcd(w1, w2) || 1;
        const [u, v] = [w1 / h, w2 / h];
        const forms = [
          [u, c1 / g, v, c2 / g],
          [v, c2 / g, u, c1 / g],
          [u, -c1 / g, v, -c2 / g],
          [v, -c2 / g, u, -c1 / g],
        ].map((f) => f.join(","));
        return forms.sort()[0];
      },
      // 검토 4 · 6: «해가 아니므로 두 경우를 합친 …이다»는 주어가 없다. x=0 을 밝히지 않고 두 범위를 바르게 합친 답은
      // 부분 점수로 본다(다른 풀이에도 같이 적는다).
      patch: (item) => {
        const x = swapAll(
          item,
          /해가 아니므로 두 경우를 합친 /g,
          "해가 아니다. 두 경우를 합치면 ",
        );
        const at = x.steps.findIndex(
          (l) => typeof l !== "string" && l[0].includes("두 경우를 합치면"),
        );
        if (at < 0) throw Error("두 경우를 합치는 줄이 없습니다.");
        const y = remark(
          x,
          at,
          1,
          `${partOf(x, at, 1).replace(/다\.$/, "")}거나, 두 범위를 바르게 합쳤으나 $x=0$이 해가 아님을 밝히지 않았다.`,
        );
        return alsoAlt(y, at, "이때도 $x=0$이 해가 아님을 밝혀야 만점이다.");
      },
      count: 3,
    }),
    "turnaround-point-distance-time": more<
      [number, number, number, number, number]
    >({
      domain:
        "P의 빠르기 u는 2~4, 되돌아오는 점 L은 u의 배수 12~24, Q의 출발점 c는 -4~20, Q의 빠르기 v는 ±1~2, 거리 d는 1~4",
      when: "되돌아오는 시각이 정수이다(공개한 `make`가 본다).",
      branch: "두 구간 / 한 구간",
      load: "시각 열둘 이하",
      each: () =>
        few(
          spread(
            grid(
              span(2, 4),
              span(12, 24),
              span(-4, 20),
              [-2, -1, 1, 2],
              span(1, 4),
            ).filter(([u, L]) => L % u === 0),
            "x25-turn",
          ),
          500,
        ),
      twin: (...a) => a.join("|"),
      // 검토 6: 더할 것이 하나이면 «모두 17/2=17/2(초)»처럼 같은 수를 등호로 잇는다 — 그 수만 쓴다.
      patch: (item) =>
        swapAll(item, /모두 \$([^$=]+)=\1\$\(초\)/g, "모두 $$$1$(초)"),
      count: 5,
    }),
  },
  extra: x25Extra,
};
// 공개한 조건에서는 맞던 오답 설명 · 채점 기준이 늘린 조건에서 어긋나면 그 조건을 버린다(예: 정수가 하나뿐인 범위의
// «합»은 계산이 보이지 않는다). 공개한 `make`는 그대로 두고 고르는 단계에서 거른다.
// 발문의 수 하나를 바꿔도 답과 중간값이 같아지는 조건(변조 시험)이 나온 유형은 그것도 미리 거른다.
const MUTATE = new Set([
  "abs-direct-integer-sum",
  "abs-against-linear-least-integer",
  "weighted-abs-unique-solution",
]);
x25.more = Object.fromEntries(
  Object.entries(x25.more).map(([key, m]) => [
    key,
    { ...m, audit: audited(PUB.get(key)!, MUTATE.has(key)) },
  ]),
);
