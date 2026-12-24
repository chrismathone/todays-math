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
import { retext } from "../../more";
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
  lessDone,
  lin2,
  mismatch,
  pairUp,
  reboxWhy,
  rewrite,
} from "./xkit";
import { x01Extra } from "./x01extra";

const base = baseOf(c01.specs);
const canon = (...vs: number[]) => vs.join(",");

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
  const kept = [-r, -s].filter((x) => v(x));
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
    [flipped, flipText(r, s, kept)],
  ];
}
/** «두 근의 부호를 반대로 읽었다»의 설명. 버린 값이 없으면 버렸다고 쓰지 않고 더한 식을 적는다(HC10201 고침 요청 95). */
function flipText(r: number, s: number, kept: readonly number[]): string {
  const sum = (vs: readonly number[]) =>
    vs.map((v, i) => (i && v < 0 ? `(${v})` : `${v}`)).join("+");
  const total = kept.reduce((a, b) => a + b, 0);
  return kept.length === 2
    ? `실수부분을 인수분해한 식에서 두 근의 부호를 반대로 읽어 $${sum(kept)}=${total}$로 구했다.`
    : `실수부분을 인수분해한 식에서 두 근의 부호를 반대로 읽어 $${-r}$, $${-s}$를 얻고, 그 가운데 허수부분이 $0$이 되는 값을 버렸다.`;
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
      // 객관식은 다섯이면 정답 번호 다섯이 모두 달라야 해 한 자리가 둘이 되기 쉽다. 한 자리 둘까지 되는 여섯으로 둔다
      // (갈래마다 다섯 이하).
      count: 6,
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
      // 늘린 유형은 다섯을 기준으로 한다(판단이 같은 묶음 다섯까지).
      count: 5,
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
      // 두 갈래(정수 · 분수에서 실수가 됨)의 풀이의 판단이 같다. 같은 판단의 묶음은 다섯까지(HC10201 고침 요청 1).
      count: 5,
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
                a1 * b2 - a2 * b1 !== 0 &&
                // 정리한 한 식에 문자가 하나뿐이면 공개한 기준 2(«한 문자를 없애 …»)가 풀이와 맞지 않는다(59 · 61 · 65).
                a1 * b1 * a2 * b2 !== 0,
            )
            .map(
              ([a, b, c, d]) =>
                [a, b, c, d] as [string, string, string, string],
            ),
          "equal-with-letters-on-both-sides",
        ).slice(0, 3000);
      },
      // 두 갈래 모두 정리한 연립방정식을 푸는 같은 판단이다. 다섯까지.
      count: 5,
      // 정리한 두 식(계수와 상수)이 같으면 같은 문항이다. 두 식의 차례는 정해져 있다(실수부분 · 허수부분).
      twin: (a, b, c, d) => {
        const row = (u: string, w: string) => {
          const f = P.of(u).minus(P.of(w));
          return [f.at("x", 1).n, f.at("y", 1).n, f.put("x", 0).put("y", 0).n];
        };
        // 한 식에 수를 곱한 것(실수배 · 부호)도 같은 연립방정식이다(검토 공통 결정). 정리한 두 식이 같으면 이 열쇠도
        // 같으므로 이 열쇠 하나로 둔다.
        const unit = (r: number[]) => {
          const g = r.reduce((t, v) => gcd(t, Math.abs(v)), 0) || 1;
          const s = (r.find(Boolean) ?? 1) < 0 ? -1 : 1;
          return r.map((v) => (s * v) / g || 0);
        };
        return JSON.stringify([unit(row(a, c)), unit(row(b, d))]);
      },
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(item, [
          [
            "실수부분과 허수부분의 등식 가운데 하나를 바르게 세우고 정리하였다.",
            "실수부분과 허수부분의 등식 가운데 하나만 세우고 다른 하나는 세우지 못했다.",
          ],
          [
            "한 문자를 없애 일차방정식 하나를 바르게 얻었다.",
            "한 문자를 없앴으나 두 문자의 값을 모두 구하지 못했다.",
          ],
        ]),
    }),
    // real-pure-never-zero는 늘리지 않는다(HC10201 고침 요청 67~75). 발문이 «z=0이 되는 k가 없는 이유»를 묻는데 공개한
    // 판의 채점 기준에 그 기준이 없고 답에도 이유가 없다. 기준을 더하면 검산의 사실 줄 수가 공개한 판과 달라져
    // `patch`로 고칠 수 없고, 공개한 차시 파일은 고치지 않는다. 공개한 판의 같은 흠은 보고서에 적는다.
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
      // 객관식은 다섯이면 정답 번호 다섯이 모두 달라야 해 한 자리가 둘이 되었고, 여섯은 공개한 다섯과 합쳐 한 갈래가
      // 절반을 넘는다. 셋으로 둔다.
      count: 3,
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
          [flipText(
            r,
            s,
            [-r, -s].filter((x) => v(x)),
          )]: [-r, -s].filter((x) => v(x)).reduce((p, q) => p + q, 0),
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
            // ㄷ(둘째 틀)의 «0개이다»는 «없다»로 읽혀야 자연스러워(87) 두지 않는다.
            .filter(([form, , , , , count]) => (form ? count > 0 : count === 1))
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
      // 객관식은 다섯이면 정답 번호 다섯이 모두 달라야 해 한 자리가 둘이 되었고, 여섯은 공개한 다섯과 합쳐 한 갈래가
      // 절반을 넘는다. 셋으로 둔다.
      count: 3,
      // z가 같으면(ㄱ, ㄴ의 값과 ㄷ만 다르면) 같은 문항이다(91 · 93과 공개한 문항). k를 -k로 바꾼 것도 같다.
      twin: (_form, m, c) => `${m}|${Math.abs(c)}`,
      // 공개한 판의 오답 설명은 처음으로 잘못 판단한 진술 하나만 적는다. 그 묶음이 거꾸로 읽은 진술마다 까닭을 적는다.
      patch(item, form, m, c, a, b, count) {
        const pure = [m, -m].filter((k) => k !== c);
        const ok = [
          a === c,
          b * b === m * m && b !== c,
          form ? pure.length === count : c === m || c === -m,
        ];
        const why = (i: number, saidTrue: boolean): string => {
          if (i === 0)
            return saidTrue
              ? a * a === m * m
                ? `$k=${a}$이면 실수부분이 $0$인데, 실수부분이 $0$이면 실수라고 보았다.`
                : `$k=${a}$이면 허수부분이 $0$이 아닌 $${a - c}$인데 실수라고 보았다.`
              : a * a === m * m
                ? `$k=${a}$이면 두 부분이 모두 $0$이어서 $z=0$이고 $0$은 실수인데, 실수가 아니라고 보았다.`
                : `$k=${a}$이면 허수부분이 $0$이어서 실수인데, 실수부분이 $0$이 아니라 실수가 아니라고 보았다.`;
          if (i === 1)
            return saidTrue
              ? b === c
                ? `$k=${b}$이면 허수부분도 $0$이어서 $z=0$인데 순허수라고 보았다.`
                : `$k=${b}$이면 실수부분이 $0$이 아닌 $${b * b - m * m}$인데 순허수라고 보았다.`
              : `$k=${b}$이면 실수부분이 $0$이고 허수부분이 $0$이 아닌 $${b - c}$이므로 순허수인데 아니라고 보았다.`;
          if (!form)
            return saidTrue
              ? `실수부분이 $0$이 되는 값(${[m, -m].map((k) => `$${k}$`).join(", ")})과 허수부분이 $0$이 되는 값($${c}$)이 달라 $z=0$이 될 수 없는데 있다고 보았다.`
              : `$k=${c}$이면 두 부분이 모두 $0$이 되는 것을 빠뜨렸다.`;
          return pure.length < count
            ? `$k=${c}$이면 허수부분도 $0$이어서 순허수가 아닌데 세었다.`
            : saidTrue
              ? `순허수가 되는 값 ${pure.map((k) => `$k=${k}$`).join(", ")} 가운데 하나를 빠뜨렸다.`
              : // 옳은 개수를 틀렸다고 본 까닭(검토 40 ~ 42): 값이 하나이면 z=0이 되는 값까지 세었고, 둘이면 하나만 세었다.
                pure.length === 1
                ? `$z=0$이 되는 $k=${c}$까지 세어 $2$개로 보았다.`
                : "실수부분이 $0$이 되는 두 값 가운데 하나만 세었다.";
        };
        const boxed = reboxWhy(item, ok, why, [form, m, c, a, b, count]);
        // ㄷ이 «z=0이 되는 k가 있다»이면 순허수가 되는 값은 물은 것이 아니다. 결론을 z=0으로 맺는다(91 · 93).
        return form
          ? boxed
          : retext(
              boxed,
              /고, 순허수가 되는 값은 .*?(?:하나이다|개이다)\./,
              "다.",
            );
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
      // 늘린 유형은 다섯을 기준으로 한다(판단이 같은 묶음 다섯까지).
      count: 5,
      // s를 -s로 바꾼 것(x, y의 부호를 함께 바꿈)은 같은 문항이다.
      twin: (form, s, m) => `${form}|${Math.abs(s)}|${m}`,
    }),
    // absolute-value-real-part는 늘리지 않는다(HC10201 고침 요청 110~118). 우변이 실수인 것은 모두 같은 풀이여서 하나만
    // 두어야 하는데 공개한 판에 이미 하나 있고, 남는 «우변이 허수» 갈래는 공개한 다섯 가운데 넷이어서 더하면 한 갈래가
    // 절반을 넘는다.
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
      // 갈래 안은 상수만 달라 판단이 같다. 다섯까지.
      count: 5,
      // 답(남는 자연수)과 뺀 수가 같으면 실수부분의 수와 허수부분의 범위 밖의 근만 다른 같은 문항이다.
      twin: (a, b, [r, s]) => {
        const top = Math.floor(a / b);
        return `${top}|${[r, s].filter((k) => k >= 1 && k <= top)}`;
      },
      // 공개한 판의 글 두 곳을 고친다(148~156): «…를 빼면»은 뺄셈으로 읽혀 «제외하면»으로, 약분되지 않은
      // 분수(k<30/4)는 약분한다.
      patch(item, a, b) {
        const g = gcd(a, b);
        const frac = `\\dfrac{${a}}{${b}}`;
        const reduced = g === 1 ? frac : `\\dfrac{${a / g}}{${b / g}}`;
        // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
        return lessDone(
          retext(retext(item, /([을를]) 빼면/, "$1 제외하면"), frac, reduced),
          [
            [
              "실수부분에 대한 부등식을 바르게 세웠다.",
              "실수부분에 대한 부등식은 세웠으나 만족하는 자연수를 모두 구하지 못했다.",
            ],
            [
              "허수부분이 $0$이 되는 값을 구하였다.",
              "허수부분이 $0$이 되는 값은 구했으나 그 값을 범위에서 제외하지 않았다.",
            ],
          ],
        );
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
      // 갈래는 배수 m의 부호만 가르므로 풀이의 판단이 같다. 다섯까지.
      count: 5,
      // 정해지는 z와 (x, y)가 같으면 두 식의 계수만 다른 같은 문항이다. 합의 부호만 바꾼 것(z, x, y의 부호가 모두
      // 뒤집힘 — 162 · 165)도 같다.
      twin: (f, g, m, s) => `${m}|${Math.abs(s / (m + 1))}`,
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(item, [
          [
            "두 조건을 $a$, $b$에 대한 등식으로 바르게 나타내었다.",
            "두 조건을 $a$, $b$에 대한 등식으로 나타내었으나 $a$, $b$의 값을 구하지 못했다.",
          ],
          [
            "$x$, $y$에 대한 연립방정식을 바르게 세웠다.",
            "$x$, $y$에 대한 연립방정식은 세웠으나 그 해를 바르게 구하지 못했다.",
          ],
        ]),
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
      // 인수분해 뒤 일차 연립방정식 하나로 끝나 표시(심화하)보다 쉽다(166~174). 꼴마다 하나, 셋으로 줄인다.
      count: 3,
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
      // k의 계수를 0으로 놓는 해석 하나와 일차 연립방정식뿐이라 표시(심화하)보다 쉽다(185~192). 셋으로 줄인다(공개한 다섯과 합쳐 한 갈래가 절반을 넘지 않는 데까지).
      count: 3,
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
      // 갈래는 허수부분의 부호만 가르므로 풀이의 판단이 같다. 다섯까지.
      count: 5,
      // 실수부분이 정하는 (a, b)가 같으면 마지막 대입식만 다른 같은 문항이다(194 · 200). 부호와 x, y의 이름을 바꾼
      // 것도 같다.
      twin: (a, b) => `${[Math.abs(a), Math.abs(b)].sort((p, q) => p - q)}`,
    }),
    // why-real-is-needed는 늘리지 않는다(HC10201 고침 요청 232~240). 발문이 «항상 옳은 것은 아님을 설명»하라는데
    // 공개한 판의 채점 기준에 반례를 설명하는 기준이 없고, 조건만 쓴 답이 1점을 잃는다. 배점과 기준의 짜임은 공개한
    // 판이 정해 `patch`(글 고침)로 바꿀 수 없다. y=0인 갈래는 발문에 준 식이 그대로 답이기도 했다(233 · 234 · 236 ·
    // 238 · 240).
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
      // 갈래는 두 값의 크기만 가르므로 풀이의 판단이 같다. 다섯까지.
      count: 5,
      // 해가 같으면 두 식의 계수만 다른 같은 문항이다.
      twin: (f, g) => {
        const [x, y] = solve([E(f), E(g)], ["x", "y"]).map((q) => int(rat(q)));
        return `${x}|${y}`;
      },
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(item, [
          [
            "$B$가 $0$이 아니라고 하고 $i$를 두 실수의 나눗셈으로 나타내었다.",
            "$B$가 $0$이 아니라고 하고 $i$를 두 실수의 나눗셈으로 나타내었으나 그것이 있을 수 없는 까닭을 쓰지 않았다.",
          ],
          [
            "연립방정식에서 한 문자를 바르게 없앴다.",
            "연립방정식에서 한 문자를 없앴으나 두 문자의 값을 모두 구하지 못했다.",
          ],
        ]),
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
      // 갈래는 두 수의 부호 관계만 가르므로 풀이의 판단이 같다. 다섯까지.
      count: 5,
      // y의 부호를 바꾸면 합이 차가 되므로(263과 공개한 문항) 꼴은 열쇠에 넣지 않는다. x, y를 함께 실수배한 것도
      // 같다(검토 공통 결정 — 123 · 125).
      twin: (_form, a, b) => {
        const g = gcd(a, Math.abs(b));
        return `${a / g}|${Math.abs(b) / g}`;
      },
    }),
    // three-reals-from-one-equality는 늘리지 않는다(HC10201 고침 요청 266~274). 세 계수의 절댓값이 같은 것은 x=y=z 꼴을
    // 넣어 보면 바로 맞아 표시(심화중)보다 쉽고 공개한 문항의 배수 · 부호 변형이다. 남는 «계수가 다름» 갈래는 공개한
    // 다섯 가운데 넷이어서 더하면 한 갈래가 절반을 넘는다.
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
      // 갈래 안은 상수만 다르고, 값이 하나인 갈래는 표시(심화중)보다 쉽다(285~287). 다섯까지.
      count: 5,
      // x를 -x로 바꾼 것은 같은 문항이다.
      twin: (a, q, [r, s]) => least(canon(a, q, r, s), canon(-a, q, -s, -r)),
      // 공개한 판의 글을 고친다(285~293): 기준 1의 만점 문장에 발문이 요구한 결론을 넣고, 값이 하나이면 «모두»를 뺀다.
      patch(item, _a, _q, [r, s]) {
        const out = retext(
          retext(
            item,
            "따라서 실수부분은 항상 양수이다.",
            "따라서 실수부분은 항상 양수이고, 실수부분이 $0$이 될 수 없으므로 $z$는 순허수가 될 수 없다.",
          ),
          "순허수는 실수부분이 $0$이어야 하는데 실수부분이 항상 양수이므로 $z$는 순허수가 될 수 없다.",
          "이제 $z$가 실수가 되는 경우를 구한다.",
        );
        // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
        return lessDone(
          r === s
            ? retext(out, "구한 $z$의 값은 모두", "구한 $z$의 값은")
            : out,
          [
            [
              "실수부분을 완전제곱식과 상수의 합으로 바르게 고쳤다.",
              "실수부분을 완전제곱식과 상수의 합으로 고쳤으나 실수부분이 $0$이 될 수 없는 까닭을 쓰지 않았다.",
            ],
            [
              "허수부분을 $0$으로 놓아 $x$의 값을 바르게 구하였다.",
              "허수부분을 $0$으로 놓아 $x$의 값은 구했으나 $z$의 값을 구하지 못했다.",
            ],
          ],
        );
      },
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
      // 갈래는 공통인 해의 부호만 가르므로 풀이의 판단이 같다. 셋까지(배수로 같아지는 것을 막고 나면 남는 수가 적다).
      count: 3,
      // x=λt, k=λm′으로 놓으면 (m, a)를 같은 배로 늘린 문항은 공개한 문항과 같은 식이 된다(295 · 300 · 294/296/297).
      // 부호도 함께 지운 비 m:a로 가른다.
      twin: (m, a) => {
        const g = gcd(Math.abs(m), Math.abs(a));
        return `${Math.abs(m) / g}|${Math.abs(a) / g}`;
      },
      // 기준 1이 허용한 «k에 대하여 풀어 대입»은 삼차식을 낳는다. 그 풀이를 기준 2의 허용 풀이에 더한다(294~302).
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(
          retext(
            item,
            "근의 공식에서 근호 안의 수가 음수가 됨을 보여도 된다.",
            "근의 공식에서 근호 안의 수가 음수가 됨을 보여도 되고, 한 식을 $k$에 대하여 풀어 대입해 얻은 삼차식을 인수분해하여 남은 이차식이 $0$이 되는 실수가 없음을 보여도 된다.",
          ),
          [
            [
              "두 식을 빼어 이차항을 없앴다.",
              "두 식을 빼어 이차항을 없앴으나 인수분해하여 두 경우로 나누지 못했다.",
            ],
            [
              "이 경우의 이차방정식을 바르게 세웠다.",
              "이 경우의 이차방정식은 세웠으나 실수인 해가 없음을 보이지 못했다.",
            ],
            [
              "공통인 해를 식에 대입하여 $k$에 대한 등식을 세웠다.",
              "공통인 해를 식에 대입하여 $k$에 대한 등식은 세웠으나 $k$의 값을 바르게 구하지 못했다.",
            ],
          ],
        ),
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
      // 갈래는 두 근의 부호만 가르므로 풀이의 판단이 같다. 객관식은 다섯이면 정답 번호 다섯이 모두 달라야 해 한 자리가
      // 둘이 되었고, 여섯은 공개한 다섯과 합쳐 한 갈래가 절반을 넘는다. 셋으로 둔다.
      count: 3,
      // 실수부분의 두 근이 같으면 허수부분의 상수만 다른 같은 문항이다(306 · 307). x를 -x로 바꾼 것도 같다.
      twin: (a, b) => least(canon(a, b), canon(-b, -a)),
      // 공개한 판의 «순허수가 될 수 있는 실수는»은 실수가 순허수가 된다는 말로 읽힌다(303~311).
      patch: (item, a, b, m) =>
        retext(
          keep(5)(item, a, b, m),
          "이므로 순허수가 될 수 있는 실수는",
          "이므로 주어진 복소수가 순허수가 될 수 있는 $x$의 값은",
        ),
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
      // 갈래는 두 수의 곱의 부호만 가르므로 풀이의 판단이 같다. c만 다른 것을 막으면 공개한 문항과 다른 |a|가 하나뿐이다.
      count: 1,
      // 상수 c만 다른 것은 같은 문항이다(347~355, 공개한 문항과도). a를 -a로 바꾼 것(x, y의 부호를 함께 바꿈)도 같다.
      twin: (a) => `${Math.abs(a)}`,
      // 첫 줄에 두 부분을 견줄 수 있는 까닭(x, y가 실수)을 적는다(347~355).
      patch: (item) =>
        retext(
          item,
          "양변의 두 부분을 각각 견주면",
          "$x$, $y$가 실수이므로 실수부분끼리, 허수부분끼리 견주면",
        ),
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
      // 뺄 것이 없는 갈래는 표시(심화상)보다 쉽다(328~336). 다섯까지 두어 그 갈래를 줄인다.
      count: 5,
      // 상한 N만 다른 것은 같은 문항이다. 함께 맞는 수가 없으면 나머지는 답을 세는 데만 쓰이고 판단은 두 나누는
      // 수의 홀짝으로 끝나 (u, v)로 가른다(328 · 335, 332 · 336).
      twin: (N, u, v, r, s) =>
        range(1, N).some((k) => k % u === r && k % v === s)
          ? `${u}|${v}|${r}|${s}`
          : `${u}|${v}|없음`,
      // 함께 맞는 수가 없으면 공개한 판의 마지막 줄이 «15-0=15»가 된다. 뺄 것이 없다고 고쳐 적는다.
      patch(item, N, u, _v, r) {
        const A = range(1, N).filter((k) => k % u === r).length;
        return retext(
          item,
          `그러므로 순허수가 되는 $n$의 개수는 $${A}-0=${A}$이다.`,
          `뺄 수가 없으므로 순허수가 되는 $n$의 개수는 $a=${r}$인 수의 개수와 같은 $${A}$이다.`,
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
        // 짝이 하나뿐이고 버릴 값도 없으면 표시(심화상)보다 쉽다(357 · 359 · 363).
        const ns = rows.map((k) => ((d / k - k) / 2) ** 2 - a);
        if (rows.length === 1 && ns[0] > 0) return "짝이 하나";
        return ns.some((v) => v > 900) && "n이 큼";
      },
      // 갈래마다 판단이 다르지만 같은 갈래 안은 상수만 다르다. 다섯까지.
      count: 5,
      // 두 근호 안의 수를 같은 만큼 옮긴 것은 약수의 짝이 같은 같은 문항이다: 차 d로 가른다.
      twin: (a, b) => `${b - a}`,
      // 공개한 판의 글을 고친다(356~364). 버린 값을 맺음 앞에 적고, 확인 문장은 구한 값 바로 뒤에 둔다. 흔한
      // 오류 «홀짝이 다른 짝에서 …»는 d가 홀수이면 일어날 수 없어 그 풀이에서 생기는 오류로 바꾼다.
      patch(item, a, b) {
        const d = b - a;
        const rows = range(1, Math.floor(Math.sqrt(d)))
          .filter((k) => d % k === 0 && k * k !== d && (k + d / k) % 2 === 0)
          .map((k) => ((d / k - k) / 2) ** 2 - a);
        const bad = rows.filter((v) => v <= 0);
        let out = retext(
          item,
          /( \S+(?:, \S+)*은 자연수가 아니므로 버린다\.) (이 값을 넣으면 두 근호 안의 수가 모두 제곱수가 된다\.)/,
          " $2$1",
        );
        if (rows.length && bad.length === rows.length)
          out = retext(
            out,
            "그러므로 두 부분이 모두 자연수가 되는 자연수 $n$은 없다.",
            `얻은 $n$의 값(${bad.map((v) => `$${v}$`).join(", ")})이 모두 자연수가 아니므로 버린다. 그러므로 두 부분이 모두 자연수가 되는 자연수 $n$은 없다.`,
          );
        // 검토 156: «t-s와 t+s를 바꾸어 놓았다»대로 하면 s의 부호만 바뀌어 n이 같다. 짝 하나만 찾은 오류로 바꾼다.
        const first = range(1, Math.floor(Math.sqrt(d))).find(
          (k) => d % k === 0 && k * k !== d && (k + d / k) % 2 === 0,
        );
        if (d % 2)
          out = retext(
            out,
            "홀짝이 다른 짝에서 자연수가 아닌 값을 얻고도 버리지 않았다.",
            bad.length
              ? `자연수가 아닌 값($n=${bad[0]}$)을 버리지 않았다.`
              : `$t-s=${first}$, $t+s=${d / first!}$인 짝만 찾고 나머지 짝을 빠뜨렸다.`,
          );
        // 검토 155: 기준 2의 흔한 오류가 «자연수가 아닌 값을 버리지 않았다»이므로, 버리는 문장을 기준 2의 만점에 둔다.
        if (bad.length && bad.length < rows.length) {
          const cut = / ?(\S+(?:, \S+)*[은는] 자연수가 아니므로 버린다\.)/;
          const said = out.steps
            .filter((l): l is string => typeof l === "string")
            .map((l) => cut.exec(l)?.[1])
            .find(Boolean);
          if (said)
            out = {
              ...out,
              steps: out.steps.map((l) =>
                typeof l === "string"
                  ? l.replace(cut, "")
                  : l[0].includes("짝을 모두 조사하면")
                    ? ([
                        `${l[0]} ${said}`,
                        ...l.slice(1),
                      ] as unknown as typeof l)
                    : l,
              ),
            };
        }
        // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정). 홀짝이 같은 짝이 없으면 고를 짝도 구할 n도 없으므로, 바르게 푼
        // 답이 부분 점수에 들지 않게 «없음을 밝히지 않았다»로 쓴다(마지막 재검토 HC10201 1).
        out = retext(
          out,
          /(\$\d+\$의 약수의 짝을 빠짐없이 )썼다\./,
          rows.length
            ? "$1썼으나 홀짝이 같은 짝을 골라 $n$을 구하지 못했다."
            : "$1썼으나 홀짝이 달라 자연수 $s$, $t$가 없음을 밝히지 않았다.",
        );
        // 기준 1의 다른 풀이(n을 s²+a로 나타내어 대입)는 기준 2의 다른 풀이(t=s+k)로 이어져 인수분해를 하지 않는다. 그
        // 풀이가 부분 점수에 들지 않게 둘 다 하지 않은 상태로 쓴다(마지막 재검토 HC10201 2).
        return lessDone(out, [
          [
            "근호를 없애고 두 식에서 $n$을 없앴다.",
            "근호를 없애고 두 식에서 $n$을 없앴으나 두 수의 곱으로 나타내지도, $t=s+k$로 놓지도 않았다.",
          ],
        ]);
      },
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
      // 갈래는 문자의 부호만 가르므로 풀이의 판단이 같다. 다섯까지.
      count: 5,
      // 남은 두 인수가 같으면 공통인 인수만 다른 같은 문항이다(377 · 382). x를 -x로, k를 -k로 바꾼 것도 같다.
      twin: (_r, a, m, b) => `${m}|${least(canon(a, b), canon(-a, -b))}`,
      // 공개한 판의 글을 고친다(375~383): 두 나머지 항이 같으면 한 번만 적고, 두 부분을 그대로 빼는 풀이를 허용한다.
      // 부분 점수는 덜 한 상태로 적는다(검토 공통 결정).
      patch: (item) =>
        lessDone(
          retext(
            retext(item, /이때 \$([^$]+)=0\$, \$\1=0\$도/, "이때 $$$1=0$$도"),
            "한 식에서 $x$를 $k$의 식으로 나타내어 다른 식에 대입해도 된다.",
            "한 식에서 $x$를 $k$의 식으로 나타내어 다른 식에 대입해도 되고, 두 부분을 그대로 빼어 얻은 식을 인수분해하여 $k$를 먼저 구한 뒤 한 부분에 넣어 $x$를 구해도 된다.",
          ),
          [
            [
              "두 부분을 $k$에 대하여 바르게 정리하였다.",
              "두 부분을 $k$에 대하여 정리하였으나 $k$의 계수와 나머지 항을 모두 $0$으로 놓지 못했다.",
            ],
            [
              "공통인 인수를 뺀 나머지 두 인수를 모두 $0$으로 놓았다.",
              "공통인 인수를 뺀 나머지 두 인수를 $0$으로 놓았으나 두 식을 함께 만족하는 값을 구하지 못했다.",
            ],
          ],
        ),
    }),
  },
  extra: x01Extra,
};
