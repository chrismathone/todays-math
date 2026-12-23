/**
 * HC10201 복소수 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c01.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x01extra.ts`에 둔다.
 *
 * 늘리지 않은 공개 유형(까닭)
 * - count-kinds: 조건이 여섯 수의 목록이고, 오답 «i²이 들어 있는 실수를 허수로 세었다», «근호가 있는 실수를 허수로
 *   세었다»는 그런 수가 한 개일 때만 +1, +2가 된다. 목록마다 오답을 다시 세어야 하는데 그 꼴을 바꾸면 다른 문항이다.
 * - least-real-part-when-real: 4abq가 제곱수인 조건이 좁고, 공개한 오답(«곱의 계수를 절반만 더했다» → r/2 등)이
 *   설명대로 계산한 값이 아니다. 늘리면 오답을 모두 다시 지어야 하므로 새 구조로 칸을 채운다.
 * - both-parts-prime: 두 후보 n이 b+1, a-1로 정해져 a, b의 차만 다른 문항이 대부분이고, 오답 «소수의 값까지 더했다»
 *   (a+b+소수)는 그런 풀이가 없다.
 * - count-neither-real-nor-pure: 설명대로 센 오답이 정답 둘레에 고르게 서지 않아(정답보다 작은 오답이 셋 이상인 조건이
 *   드묾) 정답이 ③에 몰렸다. 작은 쪽의 오답을 둘 더 지어도 여섯 가운데 ③이 넷이었다.
 * - natural-pairs-from-parts: 오답을 설명대로 센 값으로 다시 지으면 정답보다 큰 오답이 적어 정답이 ③ · ④에 몰리고,
 *   공개한 다섯과 합쳐 한 갈래가 절반을 넘지 않게 고르면 셋도 서지 않았다(한 자리가 삼분의 일을 넘음).
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다.
 * - 객관식 오답은 공개한 판의 이웃한 수(`near`)를 걷고, 설명대로 계산한 값만 쓴다. `audit`이 인쇄된 발문에서 그 값을
 *   다시 계산해 견준다(<보기>는 `rebox`가 거꾸로 읽은 진술로 설명을 다시 쓴다).
 * - `twin`은 답에 쓰이는 값만으로 적는다. x를 -x로, 두 문자의 이름을 맞바꿈, 더하는 상수만 다름, 범위의 끝만 다름을
 *   같은 열쇠로 본다.
 */
import { E, int, put, range, solve, rat } from "../../check";
import { rebox, retext } from "../../more";
import { P } from "../../mp";
import {
  more,
  type HighCase,
  type HighExpansion,
  type Wrong,
} from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { c01 } from "./c01";
import { bothRoots, at, parts } from "./check";
import { cnum } from "./kit";
import {
  baseOf,
  gcd,
  keep,
  least,
  lin2,
  mismatch,
  pairUp,
  rewrite,
} from "./xkit";
import { x01Extra } from "./x01extra";

const base = baseOf(c01.specs);
const canon = (...vs: number[]) => vs.join(",");
/** x를 -x로 바꾼 꼴과 같은 열쇠 */
const mirror = (vs: readonly number[], flip: readonly number[]) =>
  least(canon(...vs), canon(...vs.map((v, i) => (flip.includes(i) ? -v : v))));

/* ── read-parts ── */
type Read = [
  form: number,
  t: string,
  a: number,
  b: number,
  u: number,
  v: number,
];
/** 복소수 a+bi를 쓰는 꼴: 0 그대로, 1 허수부분을 앞에, 2 · 3 분수로 묶음 */
function readText(kind: number, a: number, b: number): string {
  if (kind === 0) return cnum(a, b);
  if (kind === 1) return `${cnum(0, b)}${a > 0 ? "+" : ""}${a}`;
  const k = kind;
  return `\\dfrac{${cnum(k * a, k * b)}}{${k}}`;
}
const READ = {
  sign: "허수부분의 부호를 반대로 읽었다.",
  swap: "실수부분과 허수부분을 바꾸어 읽었다.",
  noRe: "실수부분을 식에 넣지 않았다.",
  noIm: "허수부분을 식에 넣지 않았다.",
} as const;

/* ── pure-from-two-quadratics ── */
type Pure2 = [rs: [number, number], tu: [number, number]];
function pureWrong(
  [r, s]: [number, number],
  [t, u]: [number, number],
): Wrong[] {
  const v = (x: number) => (x - t) * (x - u);
  const good = [r, s].filter((x) => v(x));
  const bad = [r, s].find((x) => !v(x));
  const flipped = [-r, -s].filter((x) => v(x)).reduce((a, b) => a + b, 0);
  const out: Wrong[] =
    bad === undefined
      ? [
          [r, `실수부분이 $0$이 되는 두 값 가운데 $x=${r}$만 답했다.`],
          [s, `실수부분이 $0$이 되는 두 값 가운데 $x=${s}$만 답했다.`],
        ]
      : [
          [r + s, "허수부분이 $0$이 되는 근을 버리지 않았다."],
          [bad, "버려야 할 근을 답했다."],
        ];
  void good;
  return [
    ...out,
    [t + u, "허수부분이 $0$이 되는 값의 합을 구했다."],
    [r * s, "실수부분이 $0$이 되는 두 값의 합 대신 곱을 구했다."],
    [
      flipped,
      "실수부분을 인수분해한 식에서 두 근의 부호를 반대로 읽고, 허수부분이 $0$이 되는 값을 버렸다.",
    ],
  ];
}

/* ── difference-of-squares-part ── */
const DIFF = {
  other: "두 수의 곱 대신 나머지 인수의 값을 답했다.",
  squares: "곱 대신 제곱의 합 $x^2+y^2$을 구했다.",
  sum: "곱 대신 합 $x+y$를 구했다.",
  gap: "곱 대신 차 $x-y$를 구했다.",
  sign: "$y$의 값의 부호를 반대로 구했다.",
} as const;
/** 형식마다 (x, y)에서 발문의 두 수(a, b) */
function diffArgs(form: number, x: number, y: number): [number, number] {
  const [given, other] =
    form === 0
      ? [x + y, x - y]
      : form === 1
        ? [x - y, x + y]
        : [2 * x + y, 2 * x - y];
  return [given * other, given];
}
function diffPatch(
  item: HighCase,
  form: number,
  a: number,
  b: number,
): HighCase {
  const k = form === 2 ? 2 : 1;
  const c = a / b;
  const x = (b + c) / (2 * k);
  const y = form === 1 ? (c - b) / 2 : (b - c) / 2;
  const wrong: Wrong[] = [
    [c, DIFF.other],
    [x * x + y * y, DIFF.squares],
    [x + y, DIFF.sum],
    [x - y, DIFF.gap],
    [-x * y, DIFF.sign],
  ];
  return rewrite(item, wrong, [form, a, b]);
}

/* ── exactly-one-pure-value ── */
const ONE = {
  missV: "뒤의 근이 버려지는 경우를 빠뜨렸다.",
  missU: "앞의 근이 버려지는 경우를 빠뜨렸다.",
  sign: "허수부분을 $k$에 대하여 풀 때 부호를 반대로 했다.",
  roots: "문자 $k$가 아니라 실수부분의 근을 더했다.",
  product: "두 값의 합 대신 곱을 구했다.",
} as const;

/* ── 문자식 문자열 ── */
/** 계수 [α, β, γ]의 αa+βb+γ에 k를 곱한 글(k의 항만) */
function kTerms([al, be, ga]: readonly number[]): string {
  const t = (c: number, l: string, first: boolean) =>
    !c
      ? ""
      : `${c < 0 ? "-" : first ? "" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${l}`;
  const one = t(al, "ak", true);
  const two = t(be, "bk", !one);
  const three = ga
    ? `${ga < 0 ? "-" : "+"}${Math.abs(ga) === 1 ? "" : Math.abs(ga)}k`
    : "";
  return `${one}${two}${three}`;
}
/** 상수 부분 δa+εb+ζ를 앞에 부호를 붙여 이어 쓴다. */
function rest([de, ep, ze]: readonly number[]): string {
  const t = (c: number, l: string) =>
    !c ? "" : `${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${l}`;
  return `${t(de, "a")}${t(ep, "b")}${ze ? `${ze < 0 ? "-" : "+"}${Math.abs(ze)}` : ""}`;
}

export const x01: HighExpansion = {
  lesson: "HC10201",
  more: {
    "read-parts": more<Read>({
      domain:
        "a는 -6~6, b는 ±1~9, 식의 계수 u는 1~3, v는 ±1~3. 쓰는 꼴은 그대로 · 허수부분을 앞에 · 분수로 묶음(2, 3으로 나눔)",
      when: "a가 0이면 그대로 쓰는 꼴만 쓴다(순허수). 둘째 틀(a@b)은 u가 1이다. 오답 넷(허수부분의 부호, 두 부분을 맞바꿈, 한 부분을 넣지 않음)이 서로 다르고 정답과 달라야 한다.",
      branch: "분수로 묶인 꼴 / 두 부분이 모두 있음 / 실수부분이 0",
      load: "식의 값의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            [0, 1],
            [0, 1, 2, 3],
            span(-6, 6),
            nonzero(9),
            [1, 2, 3],
            nonzero(3),
          )
            .filter(
              ([form, kind, a, , u]) => (a || kind === 0) && (!form || u === 1),
            )
            .map(
              ([form, kind, a, b, u, v]) =>
                [form, readText(kind, a, b), a, b, u, v] as Read,
            ),
          "read-parts",
        ),
      test: (_f, _t, a, b, u, v) => Math.abs(u * a + v * b) > 40 && "값이 큼",
      count: 9,
      // 쓰는 꼴만 다른 것(그대로 · 분수), b와 v의 부호를 함께 바꾼 것, 식의 두 계수를 같은 배로 늘린 것은 같은 문항이다.
      twin: (_f, _t, a, b, u, v) => {
        const g = gcd(u, Math.abs(v));
        return `${a}|${Math.abs(b)}|${u / g}|${Math.abs(v) / g}|${Math.sign(b * v)}`;
      },
      patch: keep(4),
      audit(form, t, a, b, u, v) {
        // 인쇄될 복소수를 검산 쪽 도구로 다시 읽어 두 부분을 얻는다.
        const [re, im] = parts(t).map(int);
        if (re !== a || im !== b) return "쓴 꼴과 두 부분이 다름";
        return mismatch(
          keep(4)(base("read-parts", form, t, a, b, u, v), form, t, a, b, u, v),
          {
            [READ.sign]: u * re - v * im,
            [READ.swap]: u * im + v * re,
            [READ.noRe]: v * im,
            [READ.noIm]: u * re,
          },
        );
      },
    }),
    "equal-one-letter-each": more<
      [number, [number, number], [number, number], number, number]
    >({
      domain:
        "x의 식 px+c, y의 식 qy+d에서 p, q는 ±1~4, c, d는 ±1~8, 답 x, y는 ±1~6",
      when: "c, d가 0이면 «(x)»가 남는다. 둘째 틀(양변에 미지수가 나뉨)은 우변의 허수부분이 0이 아니다.",
      branch: "양변에 미지수가 나뉘어 있음 / 우변이 허수 / 우변이 실수",
      load: "우변의 수의 절댓값 30 이하",
      each: () =>
        pairUp(
          spread(
            grid([0, 1], nonzero(4), nonzero(8), nonzero(6)),
            "equal-one-letter-each-x",
          ),
          // y가 0이면 y의 계수를 바꾸어도 답이 그대로여서 두지 않는다.
          spread(
            grid(nonzero(4), nonzero(8), nonzero(6)),
            "equal-one-letter-each-y",
          ),
        )
          .map(
            ([[form, p, c, x], [q, d, y]]) =>
              [form, [p, c], [q, d], p * x + c, q * y + d] as [
                number,
                [number, number],
                [number, number],
                number,
                number,
              ],
          )
          .filter(([form, , , a, b]) => (form ? b !== 0 : true) && a !== 0),
      test: (_form, f, g, a, b) =>
        (Math.abs(a) > 30 || Math.abs(b) > 30) && "수가 큼",
      count: 9,
      // x, y의 값(부호를 잊음)이 같으면 계수와 더하는 상수만 다른 같은 문항이다.
      twin: (_form, f, g, a, b) =>
        `${Math.abs((a - f[1]) / f[0])}|${Math.abs((b - g[1]) / g[0])}`,
    }),
    "value-when-real": more<[[number, number], [number, number]]>({
      domain:
        "실수부분 pk+c(p는 1~6과 -2~-6, c는 ±1~9), 허수부분 qk+d(q는 1~6, d는 ±1~9)",
      when: "k=-d/q가 분수이면 p가 q의 배수여야 z가 정수이다. p가 -1이면 «-1×»가 남아 두지 않는다.",
      branch: "정수에서 실수가 됨 / 분수에서 실수가 됨",
      load: "z의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3, 4, 5, 6, -2, -3, -4, -5, -6],
            nonzero(9),
            span(1, 6),
            nonzero(9),
          ).map(
            ([p, c, q, d]) =>
              [
                [p, c],
                [q, d],
              ] as [[number, number], [number, number]],
          ),
          "value-when-real",
        ),
      test([p, c], [q, d]) {
        const z = (-d * p) / q + c;
        if (!Number.isInteger(z)) return "z가 정수가 아님";
        if (d % q !== 0 && Math.abs(p) === 1) return "분수";
        // 공개한 풀이는 분수를 \dfrac{-d}{q}로 쓴다. 음수 분수는 «\dfrac{-1}{6}»으로 찍히므로 두지 않는다.
        if (d % q !== 0 && d > 0) return "음수 분수";
        return Math.abs(z) > 40 && "z가 큼";
      },
      count: 9,
      // 더하는 상수 c만 다른 것과 허수부분을 같은 배로 늘린 것은 같은 문항이다: k와 p로 가른다.
      twin: ([p], [q, d]) => `${-d / q}|${p}`,
    }),
    "equal-with-letters-on-both-sides": more<[string, string, string, string]>({
      domain:
        "좌변 px+qy, 우변은 문자 하나와 상수(mx+t, ny+u 꼴). p, q는 ±1~3, m, n은 1, 2, -1, 답 x, y는 ±1~4",
      when: "두 식을 정리한 연립방정식의 해가 하나이고 상수가 0이 아니다.",
      branch: "한 문자의 계수의 부호가 다름 / 한 문자의 계수의 부호가 같음",
      load: "상수의 절댓값 25 이하",
      each: () => {
        const side = (k: number, l: "x" | "y", t: number) =>
          k > 0
            ? lin2(l === "x" ? k : 0, l === "y" ? k : 0, t)
            : `${t}${k === -1 ? "-" : k}${l}`;
        return spread(
          grid(
            nonzero(4),
            nonzero(4),
            [1, 2, 3],
            nonzero(2),
            [1, 2, -1],
            [1, 2, 3],
            nonzero(3),
            [1, 2, -1],
          )
            .map(([x, y, p1, q1, m1, p2, q2, m2]) => {
              const t1 = p1 * x + q1 * y - m1 * x;
              const t2 = p2 * x + q2 * y - m2 * y;
              return [
                lin2(p1, q1),
                lin2(p2, q2),
                side(m1, "x", t1),
                side(m2, "y", t2),
                t1,
                t2,
                p1 - m1,
                q1,
                p2,
                q2 - m2,
              ] as const;
            })
            .filter(
              ([, , , , t1, t2, a1, b1, a2, b2]) =>
                t1 &&
                t2 &&
                Math.abs(t1) <= 25 &&
                Math.abs(t2) <= 25 &&
                a1 * b2 - a2 * b1 !== 0,
            )
            .map(
              ([a, b, c, d]) =>
                [a, b, c, d] as [string, string, string, string],
            ),
          "equal-with-letters-on-both-sides",
        ).slice(0, 3000);
      },
      count: 9,
      // 정리한 두 식(계수와 상수)이 같으면 같은 문항이다. 두 식의 차례는 정해져 있다(실수부분 · 허수부분).
      twin: (a, b, c, d) => {
        const row = (u: string, w: string) => {
          const f = P.of(u).minus(P.of(w));
          return [f.at("x", 1).n, f.at("y", 1).n, f.put("x", 0).put("y", 0).n];
        };
        return JSON.stringify([row(a, c), row(b, d)]);
      },
    }),
    "real-pure-never-zero": more<[[number, number], [number, number]]>({
      domain:
        "실수부분 pk+c, 허수부분 qk+d에서 p, q는 ±1~5, 0이 되는 값은 ±1~6(서로 다름)",
      when: "실수부분과 허수부분이 0이 되는 값이 같으면 z=0이 될 수 있다.",
      branch: "실수가 되는 값이 더 큼 / 순허수가 되는 값이 더 큼",
      load: "상수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(6), nonzero(5), nonzero(6))
            .filter(([, a, , b]) => a !== b)
            .map(
              ([p, a, q, b]) =>
                [
                  [p, -p * a],
                  [q, -q * b],
                ] as [[number, number], [number, number]],
            ),
          "real-pure-never-zero",
        ),
      test: ([, c], [, d]) =>
        (Math.abs(c) > 30 || Math.abs(d) > 30) && "상수가 큼",
      count: 9,
      // 답에 쓰이는 두 값(실수 · 순허수가 되는 k). k를 -k로 바꾼 것도 같은 문항이다.
      twin: ([p, c], [q, d]) => mirror([-c / p, -d / q], [0, 1]),
    }),
    "pure-from-two-quadratics": more<Pure2>({
      domain: "실수부분의 두 근 r, s와 허수부분의 두 근 t, u는 ±1~6",
      when: "r, s가 다르고 t, u가 다르다. r, s가 모두 허수부분의 근이면 순허수가 되는 값이 없다.",
      branch: "두 근이 모두 맞음 / 한 근을 버림",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6), nonzero(6))
            .filter(
              ([r, s, t, u]) =>
                r < s && t < u && ![r, s].every((x) => x === t || x === u),
            )
            .map(
              ([r, s, t, u]) =>
                [
                  [r, s],
                  [t, u],
                ] as Pure2,
            ),
          "pure-from-two-quadratics",
        ),
      count: 9,
      // 답에 쓰이는 것은 실수부분의 두 근과 버리는 근뿐이다(허수부분은 거르는 데만 쓰인다). x를 -x로 바꾼 것도 같다.
      twin: ([r, s], [t, u]) => {
        const bad = [r, s].find((x) => x === t || x === u) ?? 0;
        return least(canon(r, s, bad), canon(-s, -r, -bad));
      },
      // 공개한 판의 «근의 부호를 반대로 읽었다»(−합)는 한 근을 버리는 갈래에서 그 값이 나오지 않는다. 오답을 설명대로
      // 다시 계산한다.
      patch: (item, rs, tu) => rewrite(item, pureWrong(rs, tu), [rs, tu]),
      audit(rs, tu) {
        // 인쇄될 두 이차식을 검산 쪽 도구로 다시 풀어 설명대로 계산한다.
        const item = rewrite(
          base("pure-from-two-quadratics", rs, tu),
          pureWrong(rs, tu),
          [rs, tu],
        );
        const [F, G] = item.slots.map((t) => E(String(t)));
        const [r, s] = bothRoots(F);
        const [t, u] = bothRoots(G);
        const v = (x: number) => at(G, "x", x);
        const bad = [r, s].find((x) => !v(x));
        return mismatch(item, {
          ...(bad === undefined
            ? {
                [`실수부분이 $0$이 되는 두 값 가운데 $x=${r}$만 답했다.`]: r,
                [`실수부분이 $0$이 되는 두 값 가운데 $x=${s}$만 답했다.`]: s,
              }
            : {
                "허수부분이 $0$이 되는 근을 버리지 않았다.": r + s,
                "버려야 할 근을 답했다.": bad,
              }),
          "허수부분이 $0$이 되는 값의 합을 구했다.": t + u,
          "실수부분이 $0$이 되는 두 값의 합 대신 곱을 구했다.": r * s,
          "실수부분을 인수분해한 식에서 두 근의 부호를 반대로 읽고, 허수부분이 $0$이 되는 값을 버렸다.":
            [-r, -s].filter((x) => v(x)).reduce((p, q) => p + q, 0),
        });
      },
    }),
    "judge-statements-by-k": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "실수부분 k²-m²(m은 1~6), 허수부분 k-c(c는 ±1~6), ㄱ의 값 a와 ㄴ의 값 b는 ±1~6, ㄷ(둘째 틀)의 개수는 1, 2",
      when: "옳은 것이 하나 이상이다. c=0이면 허수부분이 «k» 하나여서 두지 않는다.",
      branch: "0이 되는 값이 있음 / 0이 되는 값이 없음",
      load: "실수부분의 값의 절댓값 35 이하",
      each: () =>
        spread(
          grid(
            [0, 1],
            span(1, 6),
            nonzero(6),
            nonzero(6),
            nonzero(6),
            [0, 1, 2],
          )
            .filter(([form, , , , , count]) => form || count === 1)
            .map(
              ([form, m, c, a, b, count]) =>
                [form, m, c, a, b, form ? count : 0] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          "judge-statements-by-k",
        ),
      test(form, m, c, a, b, count) {
        const ok = [
          a === c,
          b * b === m * m && b !== c,
          form
            ? [m, -m].filter((k) => k !== c).length === count
            : c === m || c === -m,
        ];
        // 발문의 수 하나를 바꾸면 답이나 해설의 값이 달라져야 한다. ㄱ, ㄴ의 값을 한 칸 옮겨 다른 진술의 값이 되거나,
        // 틀린 개수를 하나 늘려도 틀리면 그 수가 답에 닿지 않는다.
        const step = (v: number) => (v < 0 ? v - 1 : v + 1);
        const pureCount = [m, -m].filter((k) => k !== c).length;
        if (step(a) === b || step(b) === a)
          return "한 칸 옮긴 값이 다른 진술의 값";
        if (form && count !== pureCount && count + 1 !== pureCount)
          return "개수를 바꾸어도 틀림";
        return !ok.some(Boolean) && "옳은 것이 없음";
      },
      count: 9,
      // k를 -k로 바꾼 것(c, a, b의 부호를 함께 바꿈)은 같은 문항이다.
      twin: (form, m, c, a, b, count) =>
        `${form}|${m}|${count}|${mirror([c, a, b], [0, 1, 2])}`,
      // 공개한 판의 오답 설명은 처음으로 잘못 판단한 진술 하나만 적는다. 그 묶음이 거꾸로 읽은 진술을 모두 적는다.
      patch(item, form, m, c, a, b, count) {
        const ok = [
          a === c,
          b * b === m * m && b !== c,
          form
            ? [m, -m].filter((k) => k !== c).length === count
            : c === m || c === -m,
        ];
        return rebox(item, ok, [form, m, c, a, b, count]);
      },
    }),
    "square-sum-from-equality": more<[number, number, number]>({
      domain: "주어진 합(또는 차) s는 ±1~9, 곱 m은 ±1~12",
      when: "합과 곱이 주어지면 두 실수가 있으려면 s²-4m>0, 차와 곱이 주어지면 s²+4m>0이어야 한다(서로 다른 두 실수 x, y).",
      branch: "합과 곱이 주어짐 / 차와 곱이 주어짐",
      load: "답의 절댓값 110 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(9), nonzero(12)),
          "square-sum-from-equality",
        ),
      test: (form, s, m) =>
        (form ? s * s + 4 * m : s * s - 4 * m) <= 0 && "두 실수가 없음",
      count: 9,
      // s를 -s로 바꾼 것(x, y의 부호를 함께 바꿈)은 같은 문항이다.
      twin: (form, s, m) => `${form}|${Math.abs(s)}|${m}`,
    }),
    "absolute-value-real-part": more<[number, number, number]>({
      domain: "|x-a|에서 a는 ±1~6, 실수부분 r은 1~8, 허수부분 s는 -6~6",
      when: "y의 두 값의 곱이 0이면 두지 않는다.",
      branch: "우변이 허수 / 우변이 실수",
      load: "곱의 절댓값 100 이하",
      each: () =>
        spread(
          grid(nonzero(6), span(1, 8), span(-6, 6)),
          "absolute-value-real-part",
        ),
      test(a, r, s) {
        const v = (s - a) ** 2 - r * r;
        return (!v || Math.abs(v) > 100) && "곱이 0이거나 큼";
      },
      count: 9,
      // 답은 (s-a)²-r²이다. a와 s를 함께 옮긴 것, s-a의 부호만 다른 것은 같은 문항이다.
      twin: (a, r, s) => `${Math.abs(s - a)}|${r}`,
    }),
    "imaginary-with-positive-real-part": more<
      [number, number, [number, number]]
    >({
      domain:
        "실수부분 a-bk에서 b는 2~5, a는 b의 배수가 아닌 7~30, 허수부분의 두 근 r, s는 -3~9(서로 다름)",
      when: "범위의 자연수는 2~8개, 허수부분의 근 가운데 하나 이상이 범위 안에 있고, 남는 수가 하나 이상이다.",
      branch: "범위에서 두 수를 뺌 / 범위에서 한 수를 뺌",
      load: "허수부분의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(7, 30), span(2, 5), span(-3, 9), span(-3, 9))
            .filter(([a, b, r, s]) => a % b !== 0 && r < s)
            .map(
              ([a, b, r, s]) =>
                [a, b, [r, s]] as [number, number, [number, number]],
            ),
          "imaginary-with-positive-real-part",
        ),
      test(a, b, [r, s]) {
        const top = Math.floor(a / b);
        const cut = [r, s].filter((k) => k >= 1 && k <= top);
        if (top < 2 || top > 8) return "범위";
        if (!cut.length || cut.length === top) return "빼는 수";
        return Math.abs(r * s) > 30 && "계수가 큼";
      },
      count: 9,
      // 답(남는 자연수)과 뺀 수가 같으면 실수부분의 수와 허수부분의 범위 밖의 근만 다른 같은 문항이다.
      twin: (a, b, [r, s]) => {
        const top = Math.floor(a / b);
        return `${top}|${[r, s].filter((k) => k >= 1 && k <= top)}`;
      },
    }),
    "ratio-and-sum-of-parts": more<[string, string, number, number]>({
      domain:
        "실수부분 px+qy, 허수부분 rx+ty(계수는 ±1~3), 답 x, y는 ±1~4, 배수 m은 ±2, ±3, 4",
      when: "실수부분이 허수부분의 m배이고 합 s가 0이 아니다. m=1이면 두 부분의 역할을 바꾸어도 같은 식이 되어 채점 기준의 오류가 정답을 낸다.",
      branch: "두 부분의 부호가 같음 / 두 부분의 부호가 다름",
      load: "두 부분의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3],
            nonzero(3),
            [1, 2, 3],
            nonzero(3),
            nonzero(4),
            nonzero(4),
          )
            .map(([p, q, r, t, x, y]) => {
              const [a, b] = [p * x + q * y, r * x + t * y];
              return [
                lin2(p, q),
                lin2(r, t),
                b ? a / b : 0,
                a + b,
                p * t - q * r,
                a,
                b,
              ] as const;
            })
            .filter(
              ([, , m, s, det, a, b]) =>
                [2, -2, 3, -3, 4].includes(m) &&
                s &&
                det &&
                Math.abs(a) <= 20 &&
                Math.abs(b) <= 20,
            )
            .map(
              ([f, g, m, s]) =>
                [f, g, m, s] as [string, string, number, number],
            ),
          "ratio-and-sum-of-parts",
        ),
      count: 9,
      // 정해지는 z와 (x, y)가 같으면 두 식의 계수만 다른 같은 문항이다.
      twin: (f, g, m, s) => {
        const b = s / (m + 1);
        return `${m * b}|${b}`;
      },
    }),
    "difference-of-squares-part": more<[number, number, number]>({
      domain:
        "답이 되는 x, y는 ±1~7. 주어진 합(차)과 제곱의 차는 (x, y)에서 만든다.",
      when: "주어진 일차식과 나머지 인수가 0이 아니다(x≠±y, 셋째 틀은 2x≠±y).",
      branch: "합이 주어짐 / 차가 주어짐 / 계수가 있는 합이 주어짐",
      load: "제곱의 차의 절댓값 120 이하",
      each: () =>
        spread(
          grid([0, 1, 2], nonzero(7), nonzero(7))
            .map(
              ([form, x, y]) =>
                [form, ...diffArgs(form, x, y)] as [number, number, number],
            )
            .filter(([, a, b]) => a !== 0 && b !== 0),
          "difference-of-squares-part",
        ),
      test: (_form, a) => Math.abs(a) > 120 && "수가 큼",
      count: 9,
      // x, y의 부호를 함께 바꾼 것(a는 그대로, b의 부호만 바뀜)은 같은 문항이다.
      twin: (form, a, b) => `${form}|${a}|${Math.abs(b)}`,
      // 공개한 판의 «합»(x+y가 곱과 같으면 곱+4)은 설명과 값이 어긋난다. 오답을 설명대로 다시 짓는다.
      patch: diffPatch,
      audit(form, a, b) {
        const item = diffPatch(
          base("difference-of-squares-part", form, a, b),
          form,
          a,
          b,
        );
        // 검산 쪽 도구로 두 식을 연립해 x, y를 구한다.
        const [A, B] = parts(String(item.slots[0])).map(int);
        const lhs = [
          ["x^2-y^2", "x+y"],
          ["x^2-y^2", "x-y"],
          ["4x^2-y^2", "2x+y"],
        ][form];
        const sols = range(-20, 20).flatMap((x) =>
          range(-20, 20)
            .filter(
              (y) =>
                at(put(E(lhs[0]), "x", x), "y", y) === A &&
                at(put(E(lhs[1]), "x", x), "y", y) === B,
            )
            .map((y) => [x, y] as const),
        );
        if (sols.length !== 1) return "해가 하나가 아님";
        const [x, y] = sols[0];
        const other = form === 0 ? x - y : form === 1 ? x + y : 2 * x - y;
        return mismatch(item, {
          [DIFF.other]: other,
          [DIFF.squares]: x * x + y * y,
          [DIFF.sum]: x + y,
          [DIFF.gap]: x - y,
          [DIFF.sign]: -x * y,
        });
      },
    }),
    "constant-for-every-k": more<[string, string]>({
      domain:
        "실수부분 (αa+βb+γ)k+(δa+εb+ζ), 허수부분도 같은 꼴. α는 1, 2, β는 -1~1, 상수는 ±1~8, 정해지는 a, b는 ±1~4",
      when: "k의 두 계수를 0으로 놓은 연립방정식의 해가 정수 하나이다. 일정한 복소수의 두 부분이 모두 0이면 뺀다.",
      branch: "한 문자가 바로 정해짐 / 두 식을 연립함",
      load: "상수의 절댓값 20 이하",
      each: () =>
        pairUp(
          spread(
            grid([1, 2], [-1, 0, 1], [1, 2], [-1, 1], nonzero(4), nonzero(4)),
            "constant-for-every-k-u",
          ),
          spread(
            grid([0, 1, 2, 3], span(-6, 6), [0, 1, 2, 3], span(-6, 6)),
            "constant-for-every-k-c",
          ),
        )
          .map(([[al, be, ga, de, a, b], [c1, z1, c2, z2]]) => {
            const u = [al, be, -(al * a + be * b)];
            const v = [ga, de, -(ga * a + de * b)];
            const cs = [
              [1, 0],
              [0, 1],
              [2, 0],
              [1, -1],
            ];
            const r0 = [...cs[c1], z1];
            const s0 = [...cs[c2], z2];
            return [
              `${kTerms(u)}${rest(r0)}`,
              `${kTerms(v)}${rest(s0)}`,
              u,
              v,
              r0,
              s0,
              a,
              b,
            ] as const;
          })
          .filter(([, , u, v, r0, s0, a, b]) => {
            const r = r0[0] * a + r0[1] * b + r0[2];
            const s = s0[0] * a + s0[1] * b + s0[2];
            return (
              u[2] &&
              v[2] &&
              u[0] * v[1] - u[1] * v[0] !== 0 &&
              (r || s) &&
              Math.abs(u[2]) <= 20 &&
              Math.abs(v[2]) <= 20 &&
              r0[2] &&
              s0[2]
            );
          })
          .map(([f, g]) => [f, g] as [string, string]),
      count: 9,
      // 정해지는 a, b와 일정한 복소수가 같으면 같은 문항이다.
      twin: (f, g) => {
        const [u, v] = [P.of(f).at("k", 1), P.of(g).at("k", 1)];
        const sol = solve([E(u.tex), E(v.tex)], ["a", "b"]).map((q) =>
          int(rat(q)),
        );
        const last = (h: string) =>
          int(put(put(put(E(h), "a", sol[0]), "b", sol[1]), "k", 0));
        return `${sol}|${last(f)}|${last(g)}`;
      },
    }),
    "pure-by-completing-squares": more<
      [number, number, number, number, number]
    >({
      domain:
        "실수부분 (x-a)²+(y-b)²을 펼친 식(a, b는 ±1~5), 허수부분 ux+vy+w(u, v는 ±1~3, w는 -6~6)",
      when: "허수부분의 값 ua+vb+w가 0이 아니다.",
      branch: "허수부분이 양수 / 허수부분이 음수",
      load: "허수부분의 값의 절댓값 25 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(3), nonzero(3), span(-6, 6)),
          "pure-by-completing-squares",
        ),
      test: (a, b, u, v, w) => {
        const r = u * a + v * b + w;
        return (!r || Math.abs(r) > 25) && "허수부분";
      },
      count: 9,
      // 답에 쓰이는 값은 실수부분이 정하는 (a, b)와 허수부분의 값이다. x, y의 이름을 바꾼 것도 같다.
      twin: (a, b, u, v, w) =>
        `${[Math.abs(a), Math.abs(b)].sort((p, q) => p - q)}|${u * a + v * b + w}`,
    }),
    "why-real-is-needed": more<[number, number, number]>({
      domain: "등식의 우변 a+bi(a는 -6~6, b는 ±1~8), 대입하는 y의 값은 -3~5",
      when: "y의 값이 b와 같으면 x=a가 실수가 되어 반례가 아니다.",
      branch: "한 문자에 0이 아닌 실수를 넣음 / 한 문자에 0을 넣음",
      load: "수의 절댓값 10 이하",
      each: () =>
        spread(
          grid(span(-6, 6), nonzero(8), span(-3, 5)).filter(
            ([, b, y]) => y !== b,
          ),
          "why-real-is-needed",
        ),
      count: 9,
      // 반례의 x가 같으면 같은 문항이다(우변과 대입하는 값이 함께 옮겨진 것).
      twin: (a, b, y) => `${a}|${b - y}`,
      // 공개한 판은 대입한 식을 «x+(yi)»로 적어, y가 0이면 «x+0», 음수이면 «x+-»가 된다. 그 식만 고쳐 적는다.
      patch(item, a, b, y) {
        const z = cnum(a, b);
        if (y === 0)
          return retext(
            item,
            `$x+0=${z}$이고, 이 등식이`,
            `$yi=0$이므로 $x=${z}$이고, 이 등식이`,
          );
        if (y < 0) return retext(item, `$x+${cnum(0, y)}=`, `$x${cnum(0, y)}=`);
        return item;
      },
    }),
    "prove-zero-needs-both-zero": more<[string, string]>({
      domain: "두 일차식 px+qy+c(p는 1~3, q는 ±1~4), 해 x, y는 ±1~5(서로 다름)",
      when: "상수항이 0이 아니고 해가 하나이다.",
      branch: "앞의 값이 더 큼 / 뒤의 값이 더 큼",
      load: "상수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3],
            nonzero(4),
            [1, 2, 3],
            nonzero(4),
            nonzero(5),
            nonzero(5),
          )
            .filter(([p, q, r, t, x, y]) => x !== y && p * t - q * r !== 0)
            .map(
              ([p, q, r, t, x, y]) =>
                [
                  lin2(p, q, -(p * x + q * y)),
                  lin2(r, t, -(r * x + t * y)),
                  p * x + q * y,
                  r * x + t * y,
                ] as const,
            )
            .filter(
              ([, , c1, c2]) =>
                c1 && c2 && Math.abs(c1) <= 20 && Math.abs(c2) <= 20,
            )
            .map(([f, g]) => [f, g] as [string, string]),
          "prove-zero-needs-both-zero",
        ),
      count: 9,
      // 해가 같으면 두 식의 계수만 다른 같은 문항이다.
      twin: (f, g) => {
        const [x, y] = solve([E(f), E(g)], ["x", "y"]).map((q) => int(rat(q)));
        return `${x}|${y}`;
      },
    }),
    "sum-of-absolute-values": more<[number, number, number]>({
      domain: "|x|+|y|=a(3~14), 합 또는 차 b(|b|<a, a와 홀짝이 같음, 0이 아님)",
      when: "|b|=a이면 부호 관계가 정해지지 않는다. a, b의 홀짝이 같아야 x, y가 정수이다.",
      branch: "두 수의 부호가 같음 / 두 수의 부호가 다름",
      load: "답 100 이하",
      each: () =>
        spread(
          grid([0, 1], span(3, 14), nonzero(13)).filter(
            ([, a, b]) => Math.abs(b) < a && (a - b) % 2 === 0,
          ),
          "sum-of-absolute-values",
        ),
      test: (_f, a, b) => (a * a + b * b) / 2 > 100 && "답이 큼",
      count: 9,
      twin: (form, a, b) => `${form}|${a}|${Math.abs(b)}`,
    }),
    "three-reals-from-one-equality": more<[number, number, number, number]>({
      domain: "일차식 ax+by+cz의 계수는 ±1~3, 비례상수 t는 ±1, ±2",
      when: "x의 계수 a는 양수로 둔다(전체에 -1을 곱한 것과 같은 문항). 실수부분의 값은 120 이하.",
      branch: "계수가 모두 같음 / 계수가 다름",
      load: "실수부분 120 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(3), nonzero(3), [1, -1, 2, -2]).filter(
            ([a, b, c, t]) => (a * a + b * b + c * c) * t * t <= 120,
          ),
          "three-reals-from-one-equality",
        ),
      count: 9,
      // 세 문자의 이름을 바꾼 것과 문자 하나의 부호를 바꾼 것(그 계수의 부호와 함께)은 같은 문항이다.
      twin: (a, b, c, t) =>
        `${[a, b, c].map(Math.abs).sort((p, q) => p - q)}|${Math.abs(t)}|${Math.sign(a * b * c * t)}`,
    }),
    "never-pure-imaginary": more<[number, number, [number, number]]>({
      domain: "실수부분 (x-a)²+q(a는 ±1~5, q는 1~9), 허수부분의 근 r≤s는 -5~6",
      when: "a가 0이면 «(x)²»가 남는다.",
      branch: "실수가 되는 값이 둘 / 실수가 되는 값이 하나",
      load: "z의 값 100 이하",
      each: () =>
        spread(
          grid(nonzero(5), span(1, 9), span(-5, 6), span(-5, 6))
            .filter(([, , r, s]) => r <= s)
            .map(
              ([a, q, r, s]) =>
                [a, q, [r, s]] as [number, number, [number, number]],
            ),
          "never-pure-imaginary",
        ),
      test: (a, q, [r, s]) =>
        Math.max((r - a) ** 2, (s - a) ** 2) + q > 100 && "값이 큼",
      count: 9,
      // x를 -x로 바꾼 것은 같은 문항이다.
      twin: (a, q, [r, s]) => least(canon(a, q, r, s), canon(-a, q, -s, -r)),
    }),
    "zero-at-a-common-root": more<[number, number]>({
      domain: "공통인 해 m은 ±1~5, a는 m과 부호가 같고 |a|<4|m|",
      when: "k=a인 경우의 이차방정식 x²+ax+ma=0에 실수인 해가 없어야 한다(a²<4ma).",
      branch: "공통인 해가 양수 / 공통인 해가 음수",
      load: "상수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(19)).filter(
            ([m, a]) => m * a > 0 && a * a < 4 * m * a && Math.abs(m * a) <= 60,
          ),
          "zero-at-a-common-root",
        ),
      count: 9,
      // x를 -x로 바꾼 것(m, a의 부호를 함께 바꿈)은 같은 문항이다.
      twin: (m, a) => `${Math.abs(m)}|${Math.abs(a)}`,
    }),
    "exactly-one-pure-value": more<[number, number, number]>({
      domain: "실수부분의 두 근 a<b는 ±1~6, 허수부분 x²+kx-m에서 m은 ±1~36",
      when: "k=(m-a²)/a, (m-b²)/b가 정수이고 서로 다르며, 각 경우 다른 근에서 허수부분이 0이 아니다.",
      branch: "두 근의 부호가 같음 / 두 근의 부호가 다름",
      load: "k의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(36)).filter(([a, b]) => a < b),
          "exactly-one-pure-value",
        ),
      test(a, b, m) {
        const [u, v] = [(m - a * a) / a, (m - b * b) / b];
        if (!Number.isInteger(u) || !Number.isInteger(v) || u === v)
          return "k가 정수가 아님";
        if (Math.abs(u) > 30 || Math.abs(v) > 30) return "k가 큼";
        const im = (x: number, k: number) => x * x + k * x - m;
        return (!im(b, u) || !im(a, v)) && "두 근이 함께 버려짐";
      },
      count: 9,
      // x를 -x로 바꾼 것(k의 부호가 바뀜)은 같은 문항이다.
      twin: (a, b, m) => least(canon(a, b, m), canon(-b, -a, m)),
      patch: keep(5),
      audit(a, b, m) {
        const item = keep(5)(base("exactly-one-pure-value", a, b, m), a, b, m);
        // 인쇄될 두 식에서 다시 구한다.
        const [F, G] = item.slots.map((t) => E(String(t)));
        const [p, q] = bothRoots(F);
        const kOf = (x: number) => int(rat(solve([put(G, "x", x)], ["k"])[0]));
        const [u, v] = [kOf(p), kOf(q)];
        return mismatch(item, {
          [ONE.missV]: u,
          [ONE.missU]: v,
          [ONE.sign]: -u - v,
          [ONE.roots]: p + q,
          [ONE.product]: u * v,
        });
      },
    }),
    "symmetric-pair-of-equations": more<[number, number]>({
      domain: "x²+ay=c, y²+ax=c에서 a는 ±1~6, c는 -10~40",
      when: "서로 다른 두 실수가 있으려면 (x-y)²=4c-3a²>0이다. 두 수의 곱 a²-c가 0이면 뺀다.",
      branch: "두 수의 곱이 양수 / 두 수의 곱이 음수",
      load: "답의 절댓값 300 이하",
      each: () =>
        spread(grid(nonzero(6), span(-10, 40)), "symmetric-pair-of-equations"),
      test(a, c) {
        const q = a * a - c;
        if (4 * c - 3 * a * a <= 0 || !q) return "두 실수가 없음";
        return Math.abs(a ** 3 - 3 * a * q) > 300 && "답이 큼";
      },
      count: 9,
      // a를 -a로 바꾼 것(x, y의 부호를 함께 바꿈)은 같은 문항이다.
      twin: (a, c) => `${Math.abs(a)}|${c}`,
    }),
    "count-by-remainders": more<[number, number, number, number, number]>({
      domain:
        "n의 상한 N은 60~200, 나누는 수 u, v는 3~10, 나머지 r, s는 1 이상",
      when: "두 나머지가 함께 맞는 수가 없는 갈래의 해설은 «u가 짝수이고 r이 홀수, v가 짝수이고 s가 짝수»일 때만 맞다. 그 밖의 «없음»은 뺀다. 함께 맞는 수는 여섯 개 이하.",
      branch:
        "두 나머지가 함께 맞는 수가 있음 / 두 나머지가 함께 맞는 수가 없음",
      load: "함께 맞는 수 여섯 개 이하",
      each: () =>
        spread(
          grid(
            [60, 80, 90, 100, 120, 150, 180, 200],
            span(3, 10),
            span(3, 10),
            span(1, 9),
            span(1, 9),
          ).filter(([, u, v, r, s]) => u !== v && r < u && s < v),
          "count-by-remainders",
        ).slice(0, 6000),
      test(N, u, v, r, s) {
        const B = range(1, N).filter((k) => k % u === r && k % v === s);
        if (B.length > 6) return "함께 맞는 수가 많음";
        if (
          !B.length &&
          !(u % 2 === 0 && r % 2 === 1 && v % 2 === 0 && s % 2 === 0)
        )
          return "없음의 까닭이 홀짝이 아님";
        return false;
      },
      count: 9,
      // 상한 N만 다른 것은 같은 문항이다.
      twin: (_N, u, v, r, s) => `${u}|${v}|${r}|${s}`,
      // 함께 맞는 수가 없으면 공개한 판의 마지막 줄이 «15-0=15»가 된다. 뺄 것이 없다고 고쳐 적는다.
      patch(item, N, u, _v, r) {
        const A = range(1, N).filter((k) => k % u === r).length;
        return retext(
          item,
          `$${A}-0=${A}$이다.`,
          `뺄 수가 없으므로 $a=${r}$인 수의 개수와 같은 $${A}$이다.`,
        );
      },
    }),
    "both-parts-natural-roots": more<[number, number]>({
      domain: "√(n+a), √(n+b)에서 a는 ±1~9, 차 d=b-a는 4~60",
      when: "d가 4로 나눈 나머지가 2이면 홀짝이 맞는 짝이 없다. a가 0이면 «n+0»이 생긴다.",
      branch:
        "홀짝이 맞는 짝이 없음 / 모든 짝이 맞음 / 자연수가 아닌 값을 버림",
      load: "n의 값 900 이하",
      each: () =>
        spread(
          grid(nonzero(9), span(4, 60))
            .map(([a, d]) => [a, a + d] as [number, number])
            .filter(([, b]) => b !== 0),
          "both-parts-natural-roots",
        ),
      test(a, b) {
        const d = b - a;
        const pairs = range(1, Math.floor(Math.sqrt(d))).filter(
          (k) => d % k === 0 && k * k !== d,
        );
        const rows = pairs.filter((k) => (k + d / k) % 2 === 0);
        if (!pairs.length || rows.length > 4) return "짝의 수";
        return rows.some((k) => ((d / k - k) / 2) ** 2 - a > 900) && "n이 큼";
      },
      count: 9,
      // 두 근호 안의 수를 같은 만큼 옮긴 것은 약수의 짝이 같은 같은 문항이다: 차 d로 가른다.
      twin: (a, b) => `${b - a}`,
    }),
    "zero-for-every-k-and-once-more": more<[number, number, number, number]>({
      domain:
        "항상 0이 되는 값 r은 ±1~4, 남은 인수 x+k+a, x-mk+b에서 a는 ±1~5, m은 ±2, 1, 3, b는 ±1~6",
      when: "k=(b-a)/(m+1)이 정수이고, 그때의 x=-k-a가 r과 다르다. m=-1이면 남은 두 인수가 평행하여 해가 없다.",
      branch:
        "남은 두 인수의 문자의 부호가 다름 / 남은 두 인수의 문자의 부호가 같음",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(5), [1, 2, 3, -2, -3], nonzero(6)).filter(
            ([r, a, m, b]) =>
              (b - a) % (m + 1) === 0 && -(b - a) / (m + 1) - a !== r,
          ),
          "zero-for-every-k-and-once-more",
        ),
      test: (r, a, m, b) =>
        (Math.abs(r * a) > 30 ||
          Math.abs(r * b) > 30 ||
          Math.abs(r * m) > 30) &&
        "계수가 큼",
      count: 9,
      // x를 -x로, k를 -k로 바꾼 것(r, a, b의 부호를 함께 바꿈)은 같은 문항이다.
      twin: (r, a, m, b) => `${m}|${least(canon(r, a, b), canon(-r, -a, -b))}`,
    }),
  },
  extra: x01Extra,
};
