/**
 * HC10101 다항식의 덧셈과 뺄셈 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 칸(난이도 × 형식)마다 하나씩, 공개한 유형과 뼈대와 첫 판단이 모두 다른 구조를 둔다. `args`는 비우고 `more`로
 * 조건을 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»를 적는다.
 */
import {
  E,
  coef,
  degree,
  eq,
  int,
  minus,
  n,
  need,
  plus,
  product,
  put,
  rat,
  res,
  same,
  scale,
  solve,
  val,
  type Sum,
} from "../check";
import { aim, idle, seat } from "../more";
import { P, p, sgn, wrap } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";

const q0 = Q0();
function Q0() {
  return val(n(0));
}
const SUM = "m2-01-07-c2";
const DIFF = "m2-01-07-c3";
const PUT = "m2-01-08-c6";
const VALUE = "m2-01-08-c3";
const X = P.v("x");
const Y = P.v("y");
const q = (...c: number[]) => P.coef(c).tex;
/** 검산 쪽에서 식을 «(계수)x^k+…» 꼴로 다시 쓴다. 답 비교는 식의 값으로 한다. */
const tx = (s: Sum) =>
  [3, 2, 1, 0]
    .map((e) => `(${val(coef(s, "x", e))})x^${e}`)
    .join("+")
    .replace("x^0", "")
    .replace("x^1", "x");
/** x에 대하여 오름차순으로 쓴 식 */
function asc(f: P): string {
  const out: string[] = [];
  for (let e = 0; e <= f.deg(); e++) {
    const t = f.at("x", e).times(X.pow(e));
    if (t.zero) continue;
    out.push(out.length && !t.tex.startsWith("-") ? `+${t.tex}` : t.tex);
  }
  return out.join("");
}
/** x에 대하여 내림차순으로 묶은 식. 항이 둘 이상인 계수는 괄호로 묶는다. */
const byX = (f: P) =>
  Array.from({ length: f.deg() + 1 }, (_, i) => f.deg() - i)
    .map((e) => {
      const k = f.at("x", e);
      return e && /[+-]/.test(k.tex.slice(1))
        ? `(${k.tex})${X.pow(e).tex}`
        : k.times(X.pow(e)).tex;
    })
    .filter((t) => t !== "0")
    .map((t, i) => (i && !t.startsWith("-") ? `+${t}` : t))
    .join("");
/** 식을 빼는 글. 항이 하나이고 음수가 아니면 괄호를 쓰지 않는다(검토 70 «(x³)-», 75 «(7)-»). */
const minusTerm = (t: string) =>
  /[+-]/.test(t) ? `-(${t})` : `-${t}`;
/** 항을 이어 쓴 글. 쓴 차례를 그대로 둔다. */
const joinTerms = (ts: readonly string[]) =>
  ts.map((t, i) => (i && !t.startsWith("-") ? `+${t}` : t)).join("");
/** 쓴 차례대로의 항(계수와 차수) */
const termsOf = (t: string) =>
  [...t.matchAll(/[+-]?[^+-]+/g)].map((m) => {
    const f = p(m[0]);
    const e = f.deg();
    return { c: f.at("x", e).n, e };
  });
/** parity-count의 개수를 조건을 하나씩 빼거나 바꾸어 센다. 오답 보기를 설명대로 만드는 데 쓴다. */
function tally(
  t2: number,
  t1: number,
  t0: number,
  M: number,
  o: {
    parity?: boolean;
    quad?: boolean;
    flip?: boolean;
    from?: number;
    to?: number;
    lead?: boolean;
  } = {},
) {
  const { parity = true, quad = true, flip = false, from = 0, to = M } = o;
  const ok = (d: number, t: number, top = false) =>
    !parity || (o.lead && !top) || ((d - t) % 2 === 0) !== flip;
  let c = 0;
  for (let d2 = from; d2 <= to; d2++)
    for (let d1 = from; d1 <= to; d1++)
      for (let d0 = from; d0 <= to; d0++)
        if (
          ok(d2, t2, true) &&
          ok(d1, t1) &&
          ok(d0, t0) &&
          (!quad || t2 + d2 !== 0)
        )
          c++;
  return c;
}
/** vanishing-term-values의 서로 다른 k의 값 */
const ksOf = (a: string, b: string) => {
  const [A, B] = [p(a), p(b)];
  const ks = [3, 2, 1, 0].flatMap((e) => {
    const v = B.at("x", e).n;
    return v ? [-A.at("x", e).n / v] : [];
  });
  return [...new Set(ks)];
};
const ORD = ["", "첫째", "둘째", "셋째", "넷째"];
/** 음이 아닌 두 정수의 최대공약수 */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const KN = ["", "일", "이", "삼", "사"];
const two = (u: number, v: number, a = "A", b = "B") =>
  P.v(a).times(u).plus(P.v(b).times(v)).tex;

export const x01Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 오름차순. 동류항을 모은 뒤 «앞에서 몇째 항»을 센다. 빠진 차수나 모아서 없어진 항이 있으면
   * 차수와 자리가 어긋난다. collect-by-letter(두 문자, 내림차순, x의 계수)와 첫 판단이 다르다. */
  spec<[string, number]>({
    key: "ascending-nth-term",
    format: "객관식",
    difficulty: "기본",
    title: "오름차순으로 정리한 식의 몇째 항",
    ability: "understanding",
    plan: "동류항을 모아 낮은 차수부터 쓰고, 없는 차수는 건너뛰며 센다.",
    why: "정리한 뒤 빠진 차수를 건너뛰어야 몇째 항인지 바르게 셀 수 있다.",
    concepts: [1, 2],
    pre: ["m2-01-07-c1", SUM],
    prompt:
      "다항식 $@$을 $x$에 대하여 오름차순으로 정리하였을 때, 앞에서부터 @ 항의 계수는?",
    args: [],
    more: {
      domain:
        "정리한 식의 계수는 표에서(삼차 이하), 한 차수를 두 항으로 나누어 쓰고, 0인 차수에 서로 지워지는 두 항을 넣기도 한다. 묻는 자리는 둘째 또는 셋째",
      when: "정리한 식의 항이 묻는 자리보다 많다. 동류항이 적어도 한 쌍 있다.",
      branch: "앞의 차수가 빠짐 / 차례대로 있음",
      load: "항 일곱 개 이하, 계수의 절댓값 9 이하",
      each: function* () {
        const rows = spread(
          grid(
            [0, 1, 2, -1, -3],
            [0, -2, 3, 1, 4],
            [0, 5, -1, -4, 2],
            [3, -6, 1, -2, 0],
            [0, 1, 2, 3],
            [0, 1],
            [2, 3],
          ),
          "ascending-nth-term",
        );
        for (const [c3, c2, c1, c0, split, ghost, ord] of rows) {
          const cs = [c0, c1, c2, c3];
          const terms: [number, number][] = [];
          cs.forEach((c, e) => {
            if (!c) return;
            if (e === split) terms.push([c + 2, e], [-2, e]);
            else terms.push([c, e]);
          });
          if (ghost) {
            const e = cs.findIndex((c, i) => !c && i < cs.length - 1);
            if (e < 0) continue;
            terms.push([3, e], [-3, e]);
          }
          if (terms.length < 4 || terms.some(([c]) => !c)) continue;
          const text = joinTerms(
            spread(terms, `${cs}`).map(([c, e]) => P.num(c).times(X.pow(e)).tex),
          );
          if (cs.filter(Boolean).length > ord) yield [text, ord];
        }
      },
      count: 10,
      // 정리한 식에서 묻는 자리까지의 항이 같으면, 답에 쓰이지 않는 뒤의 계수만 다른 같은 문항이다(재검토 2 · 10, 4 · 6).
      twin(t, ord) {
        const f = p(t);
        return [0, 1, 2, 3]
          .filter((e) => f.at("x", e).n)
          .slice(0, ord)
          .map((e) => `${f.at("x", e).n}x${e}`)
          .join(",");
      },
    },
    make(t, ord) {
      const f = p(t);
      const list = [0, 1, 2, 3].filter((e) => f.at("x", e).n);
      const e = list[ord - 1];
      const k = f.at("x", e).n;
      const term = P.num(k).times(X.pow(e)).tex;
      const gone = [0, 1, 2].filter(
        (d) => d < e && !f.at("x", d).n,
      );
      const written = termsOf(t);
      const say = gone.length
        ? `${gone.map((d) => (d ? `$x^${d}$`.replace("^1", "") : "상수")).join(", ")}항이 없으므로 건너뛰고 세면 `
        : "";
      return {
        branch: gone.length ? "앞의 차수가 빠짐" : "차례대로 있음",
        slots: [t, ORD[ord]],
        answer: `$${k}$`,
        steps: [
          `동류항끼리 모아 $x$에 대하여 오름차순으로 정리하면 $${asc(f)}$이다.`,
          `${say}앞에서부터 ${ORD[ord]} 항은 $${term}$이므로 계수는 $${k}$이다.`,
        ],
        wrong: [
          [f.at("x", ord - 1).n, "빠진 차수의 자리도 한 항으로 세었다."],
          [
            f.at("x", [...list].reverse()[ord - 1]).n,
            "내림차순으로 정리하여 세었다.",
          ],
          [written[ord - 1].c, "동류항을 모으지 않고 주어진 차례대로 세었다."],
          [
            written.find((w) => w.e === e)!.c,
            "동류항을 모으지 않고 그 차수의 첫 항만 읽었다.",
          ],
          [-k, "계수의 부호를 바꾸었다."],
          [e, "계수 대신 차수를 썼다."],
        ],
      };
    },
    check([t, word]) {
      const ord = ORD.indexOf(word);
      need(ord > 0);
      const s = E(t);
      const list = [0, 1, 2, 3, 4, 5].filter((e) => val(coef(s, "x", e)).n);
      const k = int(coef(s, "x", list[ord - 1]));
      return res(k, s);
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 두 문자 다항식의 뺄셈을 한 뒤, 정리할 문자를 정하고 나머지 문자를 계수로 묶는다. zero-sum-third(두
   * 식의 합의 부호)와 collect-by-letter(주어진 식의 x의 계수만)는 «뺀 뒤 전체를 한 문자로 다시 묶는» 판단이 없다. */
  spec<[string, string]>({
    key: "difference-arranged-by-x",
    format: "단답형",
    difficulty: "기본",
    title: "두 문자 다항식의 차를 한 문자로 정리하기",
    ability: "calculation",
    plan: "괄호를 풀어 동류항을 모은 뒤 y를 수처럼 보고 x의 차수별로 묶는다.",
    why: "뺄셈의 부호를 모든 항에 적용한 다음, 정리할 문자에 맞게 계수를 다시 묶어야 한다.",
    concepts: [1, 2],
    pre: ["m2-01-07-c1", DIFF],
    prompt:
      "두 다항식 $A=@$, $B=@$에 대하여 $A-B$를 $x$에 대하여 내림차순으로 정리하시오.",
    args: [],
    more: {
      domain: "x², xy, y², x, y, 상수항의 계수가 표에서 온 두 문자 이차식 두 개",
      when: "A-B의 x²의 계수가 0이 아니다. x의 계수나 상수항이 y의 식이다.",
      branch: "y가 든 계수가 하나 / 둘",
      load: "계수의 절댓값 9 이하",
      each: () => {
        const rows = [
          [1, -3, 2, 4, -1, 5],
          [3, 2, -1, -2, 4, 0],
          [2, 0, 3, 1, -5, -4],
          [-1, 4, 1, 3, 2, -6],
          [4, -2, 0, -5, 1, 3],
          [2, 5, -3, 0, -2, 1],
          [-3, 1, 4, 2, 0, -1],
          [1, -1, -2, -4, 3, 7],
        ];
        const f = ([a, b, c, d, e, g]: number[]) =>
          X.pow(2)
            .times(a)
            .plus(X.times(Y).times(b))
            .plus(Y.pow(2).times(c))
            .plus(X.times(d))
            .plus(Y.times(e))
            .plus(g).tex;
        // 둘째 값이 참이면 B의 xy의 계수를 A와 같게 두어 x의 계수에서 y가 지워지게 한다.
        return spread(
          grid(rows, rows, [false, true])
            .filter(([u, v]) => u !== v)
            .map(
              ([u, v, same]) =>
                [f(u), f(same ? [v[0], u[1], ...v.slice(2)] : v)] as [
                  string,
                  string,
                ],
            ),
          "difference-arranged-by-x",
        );
      },
      test(a, b) {
        const d = p(a).minus(p(b));
        return (
          (d.deg() !== 2 && "x²항이 없음") ||
          (![0, 1].some((e) => d.at("x", e).deg("y") > 0) && "y가 든 계수가 없음")
        );
      },
      count: 10,
      // xy의 계수 하나만 달라 x²의 계수와 상수항(y의 식)이 같으면 같은 문항으로 본다(검토 29 · 30).
      twin(a, b) {
        const d = p(a).minus(p(b));
        return `${d.at("x", 2).tex}|${d.at("x", 0).tex}`;
      },
    },
    make(a, b) {
      const d = p(a).minus(p(b));
      const lit = [2, 1, 0].filter((e) => d.at("x", e).deg("y") > 0).length;
      const c = (e: number) => d.at("x", e).tex;
      return {
        branch: lit > 1 ? "y가 든 계수가 둘" : "y가 든 계수가 하나",
        slots: [a, b],
        answer: `$${byX(d)}$`,
        steps: [
          `$A-B$는 $B$의 모든 항의 부호를 바꾸어 더한 것이므로 동류항끼리 모으면 $A-B=${d.tex}$이다.`,
          `$y$를 수처럼 보고 $x$의 차수별로 묶으면 $x^2$의 계수는 $${c(2)}$, $x$의 계수는 $${c(1)}$, 상수항은 $${c(0)}$이다.`,
          `따라서 $A-B=${byX(d)}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const d = minus(E(a), E(b));
      return res(d, coef(d, "x", 1), coef(d, "x", 0));
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 합과 차가 주어진 두 식을 각각 구한다. 두 등식을 더하고 빼어 한 문자를 없앤다. wrong-operation(잘못한
   * 연산을 되돌림)과 missing-term-coefficients(계수 조건)와 달리 «두 등식을 변끼리 더하고 빼는» 판단이 처음이다. */
  spec<[string, string]>({
    key: "sum-and-difference",
    format: "서술형",
    difficulty: "기본",
    title: "합과 차로 두 다항식 구하기",
    ability: "reasoning",
    plan: "두 등식을 변끼리 더하고 빼어 한 다항식씩 남긴다.",
    why: "두 등식을 더하면 B가, 빼면 A가 없어진다는 점을 써서 각 식을 구해야 한다.",
    concepts: [2, 3],
    pre: [SUM, DIFF],
    prompt:
      "두 다항식 $A$, $B$에 대하여 $A+B=@$, $A-B=@$일 때, 두 다항식 $A$, $B$를 각각 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "A는 이차식 또는 삼차식 표, B는 이차식 또는 일차식 표",
      when: "A+B와 A-B가 모두 0이 아니다. A와 B는 서로 다르다.",
      branch: "B의 차수가 A보다 낮음 / 같음",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(
            [
              q(2, -1, 3), q(1, 4, -2), q(-3, 2, 5), q(1, 0, -2, 3), q(4, 3, -1), q(-1, 2, 0, -4),
              q(2, 5, -1), q(-2, -3, 4), q(3, 0, -5), q(2, -1, 3, 1), q(-1, -3, 1, 2), q(5, -2, 2),
            ],
            [
              q(1, 3, -2), q(-2, 1, 4), q(3, -5, 1), q(2, -3), q(-4, 1), q(5, 2, -3),
              q(-1, -4, 3), q(3, 2), q(-2, 5), q(1, -2, 6), q(2, -1, -5), q(-3, -4),
            ],
          ).filter(([a, b]) => a !== b),
          "sum-and-difference",
        ),
      test: (a, b) =>
        (p(a).plus(p(b)).zero || p(a).minus(p(b)).zero) && "식이 0",
      count: 10,
      // 답의 A나 B가 같은 문항이 한 시험지에 실리면 답이 겹친다(재검토 66 · 67 · 70 · 74, 69 · 72 · 74).
      twin: (a, b) => [`A|${a}`, `B|${b}`],
    },
    make(a, b) {
      const [A, B] = [p(a), p(b)];
      const [s, d] = [A.plus(B), A.minus(B)];
      return {
        branch: B.deg() < A.deg() ? "B의 차수가 낮음" : "차수가 같음",
        slots: [s.tex, d.tex],
        answer: `$A=${a}$, $B=${b}$`,
        steps: [
          `두 등식 $A+B=${s.tex}$, $A-B=${d.tex}$은 좌변에서 $B$의 부호만 다르므로, 두 등식을 변끼리 더하거나 빼면 한 다항식이 없어진다.`,
          [
            `두 등식을 변끼리 더하면 $B$가 없어지므로 $2A=${A.times(2).tex}$이고 $A=${a}$이다.`,
            `두 등식을 더하여 $B$를 없애는 식을 세웠다.`,
            `$A+B$에서 $B$를 $A$로 나타내어 둘째 등식에 대입해도 된다.`,
            `두 등식을 더한 뒤 $2$로 나누지 않았다.`,
          ],
          [
            `첫째 등식에서 둘째 등식을 빼면 $A$가 없어지므로 $2B=${B.times(2).tex}$이고 $B=${b}$이다.`,
            `두 등식을 빼어 $A$를 없애는 식을 세웠다.`,
            `구한 $A$를 첫째 등식에 대입하여 $B=${s.tex}${minusTerm(a)}$로 구해도 된다.`,
            `빼는 등식의 모든 항의 부호를 바꾸지 않았다.`,
          ],
          `구한 두 식을 더하면 $${s.tex}$, 빼면 $${d.tex}$이므로 주어진 조건에 맞는다.`,
          `따라서 $A=${a}$, $B=${b}$이다.`,
        ],
      };
    },
    check([s, d]) {
      const A = product(plus(E(s), E(d)), n(1, 2));
      const B = product(minus(E(s), E(d)), n(1, 2));
      return res(
        `$A=${tx(A)}$, $B=${tx(B)}$`,
        eq("2A", scale(A, 2)),
        eq("2B", scale(B, 2)),
      );
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 두 문자 식을 «y에 대하여» 정리할 때의 상수항은 x의 식이다. 배수와 뺄셈을 한 뒤 정리할 문자를 바꾸어
   * 본다. collect-by-letter는 주어진 한 식에서 x의 계수만 읽는다. */
  spec<[string, string, number]>({
    key: "constant-in-y",
    format: "객관식",
    difficulty: "응용",
    title: "다른 문자에 대하여 정리한 식의 상수항",
    ability: "understanding",
    plan: "식을 계산한 뒤 y가 없는 항을 모두 모은다.",
    why: "y에 대한 상수항에는 x가 든 항도 들어간다는 뜻을 알아야 한다.",
    concepts: [1, 2],
    pre: ["m2-01-07-c1", DIFF],
    prompt:
      "두 다항식 $A=@$, $B=@$에 대하여 $@A-B$를 $y$에 대하여 내림차순으로 정리하였을 때, 상수항은?",
    args: [],
    more: {
      domain: "A, B는 x, y의 이차식 표, A에 곱하는 수는 2~4",
      when: "y에 대한 상수항이 x를 포함한다. 다섯 보기가 서로 다르다.",
      branch: "상수항이 x의 이차식 / 일차식",
      load: "계수의 절댓값 15 이하",
      each: () => {
        const rows = [
          [2, -1, 3, 1, 4, -2],
          [1, 3, -2, -3, 1, 5],
          [-1, 2, 1, 4, -3, 1],
          [3, -2, 0, -1, 2, -4],
          [2, 1, -1, 5, 0, 3],
          [-2, 4, 2, -3, -1, 2],
        ];
        // x², xy, y², x, y, 상수항
        const f = ([a, b, c, d, e, g]: number[]) =>
          X.pow(2)
            .times(a)
            .plus(X.times(Y).times(b))
            .plus(Y.pow(2).times(c))
            .plus(X.times(d))
            .plus(Y.times(e))
            .plus(g).tex;
        // 끝 값이 참이면 B의 x²의 계수를 kA의 것과 같게 두어 상수항이 x의 일차식이 되게 한다.
        return spread(
          grid(rows, rows, [2, 3, 4], [false, true])
            .filter(([u, v]) => u !== v)
            .map(
              ([u, v, k, cut]) =>
                [f(u), f(cut ? [k * u[0], ...v.slice(1)] : v), k] as [
                  string,
                  string,
                  number,
                ],
            ),
          "constant-in-y",
        );
      },
      test(a, b, k) {
        const s = p(a).times(k).minus(p(b));
        return s.at("y", 0).deg("x") < 1 && "상수항에 x가 없음";
      },
      count: 10,
      // 정답(y에 대한 상수항)의 x²의 계수만 다르면 같은 문항으로 본다(검토 85 · 90).
      twin(a, b, k) {
        const c = p(a).times(k).minus(p(b)).at("y", 0);
        return `${k}|${c.at("x", 1).n}|${c.at("x", 0).n}`;
      },
    },
    make(a, b, k) {
      const [A, B] = [p(a), p(b)];
      const s = A.times(k).minus(B);
      const c = s.at("y", 0);
      return {
        branch: c.deg("x") === 2 ? "상수항이 이차식" : "상수항이 일차식",
        slots: [a, b, k],
        answer: `$${c.tex}$`,
        steps: [
          `$${k}A-B=${s.tex}$이다.`,
          `$y$에 대하여 정리할 때 상수항은 $y$가 곱해지지 않은 항을 모두 모은 것이므로 $${c.tex}$이다.`,
        ],
        wrong: [
          [s.at("y", 0).at("x", 0).tex, "$x$가 든 항을 상수항에서 뺐다."],
          [A.times(k).plus(B).at("y", 0).tex, "$B$의 항의 부호를 바꾸지 않았다."],
          [A.minus(B).at("y", 0).tex, `$A$에 $${k}$를 곱하지 않았다.`],
          [s.at("y", 1).tex, "$y$의 계수를 골랐다."],
          [s.at("x", 0).tex, "$x$에 대하여 정리한 상수항을 골랐다."],
          [s.at("y", 2).tex, "$y^2$의 계수를 골랐다."],
        ],
      };
    },
    check([a, b, k]) {
      const s = minus(scale(E(a), int(k)), E(b));
      return res(coef(s, "y", 0), s);
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 새로 정한 연산을 두 번 거듭한다. 순서를 바꾸면 결과가 달라지는 연산이어서 정의대로 차례를 지켜
   * 문자식을 먼저 정리해야 한다. simplify-letters-first는 주어진 문자식 하나를 정리할 뿐이다. */
  spec<[number, number, string, string]>({
    key: "defined-operation",
    format: "단답형",
    difficulty: "응용",
    title: "새로 정한 연산을 거듭한 식",
    ability: "problem_solving",
    plan: "정의대로 안쪽 결과를 문자식으로 쓰고, 바깥 연산을 다시 적용해 정리한 뒤 대입한다.",
    why: "두 자리를 바꾸면 결과가 달라지는 연산이어서 정의의 차례를 지켜 두 번 적용해야 한다.",
    concepts: [2, 3],
    pre: ["m2-01-07-c5", PUT],
    prompt: [
      "두 다항식 $X$, $Y$에 대하여 $X\\star Y=@X-Y$로 정한다. $A=@$, $B=@$일 때, $(A\\star B)\\star (B\\star A)$를 $x$에 대한 식으로 나타내시오.",
      "두 다항식 $X$, $Y$에 대하여 $X\\star Y=@X-Y$로 정한다. $A=@$, $B=@$일 때, $(A\\star B)\\star A$를 $x$에 대한 식으로 나타내시오.",
      "두 다항식 $X$, $Y$에 대하여 $X\\star Y=@X-Y$로 정한다. $A=@$, $B=@$일 때, $A\\star (B\\star A)$를 $x$에 대한 식으로 나타내시오.",
    ],
    args: [],
    more: {
      domain: "연산의 수 k는 2, 3, -2, -3, 묻는 식은 세 가지, A, B는 식 표에서",
      when: "k=1이면 연산이 뺄셈이 되고 k=-1이면 A가 없어지는 식이 생기므로 쓰지 않는다. 결과가 0이 아니다.",
      branch: "두 결과를 다시 연산 / 앞의 결과에 A / 뒤의 결과를 A에",
      load: "결과의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            [0, 1, 2],
            [2, 3, -2, -3],
            [q(1, -2, 3), q(2, 1, -1), q(-1, 3, 2), q(1, 4, 0)],
            [q(1, 1, -2), q(-2, 0, 1), q(3, -1, -1), q(1, -3, 4)],
          ).filter(([, , a, b]) => a !== b),
          "defined-operation",
        ),
      count: 9,
      // 연산의 수 k만 다르면 같은 문항으로 본다(검토 122 · 128).
      twin: (form, k, a, b) => `${form}|${a}|${b}`,
    },
    make(form, k, a, b) {
      const op = (u: P, v: P) => u.times(k).minus(v);
      const [VA, VB] = [P.v("A"), P.v("B")];
      const AB = op(VA, VB);
      const BA = op(VB, VA);
      const w = [op(AB, BA), op(AB, VA), op(VA, BA)][form];
      const r = w.put("A", p(a)).put("B", p(b));
      const asked = [
        `(A\\star B)\\star (B\\star A)`,
        `(A\\star B)\\star A`,
        `A\\star (B\\star A)`,
      ][form];
      const inner = [
        `${k}(${AB.tex})-(${BA.tex})`,
        `${k}(${AB.tex})-A`,
        `${k}A-(${BA.tex})`,
      ][form];
      return {
        branch: [
          "두 결과를 다시 연산",
          "앞의 결과에 다시 연산",
          "뒤의 결과에 다시 연산",
        ][form],
        form,
        slots: [k, a, b],
        answer: `$${r.tex}$`,
        steps: [
          // 묻는 식에 쓰이는 안쪽 결과만 적는다(검토 122 · 125 · 128의 B★A, 124 · 127 · 130의 A★B).
          [
            `정의에 따라 $A\\star B=${AB.tex}$, $B\\star A=${BA.tex}$이다.`,
            `정의에 따라 $A\\star B=${AB.tex}$이다.`,
            `정의에 따라 $B\\star A=${BA.tex}$이다.`,
          ][form],
          `따라서 $${asked}=${inner}=${w.tex}$이다.`,
          `$A$, $B$를 대입하면 $${w.tex}=${r.tex}$이다.`,
        ],
      };
    },
    check([k, a, b], form) {
      const m = int(k);
      const op = (u: Sum, v: Sum) => minus(scale(u, m), v);
      const [VA, VB] = [E("A"), E("B")];
      const w = [
        op(op(VA, VB), op(VB, VA)),
        op(op(VA, VB), VA),
        op(VA, op(VB, VA)),
      ][form];
      const r = put(put(w, "A", E(a)), "B", E(b));
      return res(r, w);
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 남의 풀이에서 처음 잘못된 줄을 찾는다. 바른 계산과 줄마다 견주어야 하고, 결과가 틀린 줄이 아니라
   * «처음» 틀린 줄을 가려야 한다. bracket-order는 괄호의 자리가 다른 결과로 식을 찾는다. */
  spec<[string, string, string, number]>({
    key: "first-wrong-line",
    format: "서술형",
    difficulty: "응용",
    title: "다항식 계산에서 처음 잘못된 곳 찾기",
    ability: "reasoning",
    plan: "괄호를 푸는 규칙과 동류항의 계산을 줄마다 바른 계산과 견준다.",
    why: "결과만 보지 않고 각 줄이 앞 줄과 같은 식인지 따져 처음 어긋난 곳을 가려야 한다.",
    concepts: [2, 3],
    pre: [DIFF, "m2-01-07-c5"],
    prompt:
      "$A=@$, $B=@$, $C=@$일 때 $A-(B-C)$를 다음과 같이 계산하였다.\n㉠ $A-(B-C)=A-B@C$\n㉡ $=(@)-(@)@(@)$\n㉢ $=@$\n처음 잘못된 곳의 기호와 그 까닭을 쓰고, 바르게 계산한 결과를 구하시오.",
    args: [],
    more: {
      domain:
        "A, B, C는 이차식 표에서, 잘못은 ㉠(괄호 안 둘째 항의 부호), ㉡(C를 옮겨 쓸 때 앞의 부호), ㉢(B의 x항의 부호) 가운데 하나",
      when: "B의 x의 계수가 0이 아니다(㉢의 잘못이 결과에 나타난다). C가 0이 아니다(㉠ · ㉡의 잘못이 결과에 나타난다). 잘못된 결과가 바른 결과와 다르다.",
      branch: "괄호를 풀 때 잘못 / 옮겨 쓸 때 잘못 / 동류항을 모을 때 잘못",
      load: "계수의 절댓값 15 이하",
      each: () =>
        spread(
          grid(
            [q(2, -3, 1), q(1, 4, -5), q(-3, 2, 6), q(4, -1, -2)],
            [q(1, 2, -3), q(-2, -3, 1), q(3, 1, 4), q(-1, 5, 2)],
            [q(1, -1, 2), q(-2, 3, -1), q(3, 0, -4), q(2, 5, 1)],
            [0, 1, 2],
          ).filter(([a, b, c]) => new Set([a, b, c]).size === 3),
          "first-wrong-line",
        ),
      count: 10,
      // 대안 «x에 수를 넣어 견주기»가 처음 잘못된 줄을 찾으려면 바른 식과 잘못된 줄의 값이 갈리는 수가 있어야
      // 한다(검토 159는 x=1에서 C가 0이어서 모든 줄이 같았다).
      audit(a, b, c, kind) {
        const [A, B, C] = [a, b, c].map(p);
        const r = A.minus(B).plus(C);
        const w = kind === 1 ? r.plus(X.times(2 * B.at("x", 1).n)) : A.minus(B).minus(C);
        return (
          ![1, -1, 2, 0, 3].some((v) => w.put("x", v).n !== r.put("x", v).n) &&
          "값으로 견줄 수 있는 x가 없음"
        );
      },
    },
    make(a, b, c, kind) {
      const [A, B, C] = [a, b, c].map(p);
      const r = A.minus(B).plus(C);
      const b1 = B.at("x", 1).n;
      // kind 0: ㉠의 잘못, 1: ㉢의 잘못, 2: ㉡의 잘못
      const w = kind === 1 ? r.plus(X.times(2 * b1)) : A.minus(B).minus(C);
      const [s1, s2] = [kind ? "+" : "-", kind === 1 ? "+" : "-"];
      const mark = ["㉠", "㉢", "㉡"][kind];
      // 바른 식과 잘못된 줄의 값이 갈리는 x. 이 값을 넣어야 «대입하여 견주기»가 처음 잘못된 줄을 찾는다(검토 159).
      const at = [1, -1, 2, 0, 3].find((v) => w.put("x", v).n !== r.put("x", v).n)!;
      // 대입만으로는 까닭이 나오지 않아 부분 점수와 부딪쳤다(마지막 고침 6). 줄을 찾은 뒤 잘못된 곳을 밝히게 한다.
      const look = `각 줄에 $x=${at}$을 대입한 값을 견주어 처음 달라지는 줄을 찾고, 그 줄에서 부호가 잘못된 곳을 밝혀도 된다.`;
      return {
        branch: [
          "괄호를 풀 때 잘못",
          "동류항을 모을 때 잘못",
          "옮겨 쓸 때 잘못",
        ][kind],
        slots: [a, b, c, s1, a, b, s2, c, w.tex],
        answer: `${mark}, $${r.tex}$`,
        steps: [
          `각 줄이 바로 앞 줄과 같은 식인지 차례로 확인한다.`,
          [
            // 만점 글에 ㉠이 맞는지의 판단을 넣어 «견주지 않았다»와 갈리게 한다(재검토 158~167 기준 1).
            `괄호 앞의 부호가 $-$이면 괄호 안의 모든 항의 부호를 바꾸어 풀므로 $A-(B-C)=A-B+C$이다. ` +
              (kind === 0 ? `㉠의 $A-B-C$는 이와 다르다.` : `㉠은 이와 같으므로 맞다.`),
            `괄호를 푸는 규칙만 쓰고 ㉠이 맞는지 판단하지 않았다.`,
            `$B-C$를 먼저 계산한 뒤 $A$에서 빼어 견주어도 된다.`,
            `괄호 안의 둘째 항의 부호를 바꾸지 않았다.`,
          ],
          kind === 1
            ? [
                // ㉠은 앞 기준에서 맞다고 했으므로 되풀이하지 않는다(마지막 고침 6).
                `㉡도 맞다. ㉢에서 $-(${b})$를 풀 때 $${P.num(b1).times(X).tex}$의 부호를 바꾸지 않아 $x$의 계수가 $${w.at("x", 1).n}$이 되었다. 바른 $x$의 계수는 $${r.at("x", 1).n}$이다.`,
                `㉢이 잘못되었다고 했으나 잘못된 항을 밝히지 않았다.`,
                look,
                `결과가 틀렸으므로 처음부터 틀렸다고 보고 ㉠을 골랐다.`,
              ]
            : kind === 2
              ? [
                  `㉡에서 $C$를 옮겨 쓸 때 앞의 부호를 더하기에서 빼기로 바꾸어 썼으므로 처음 잘못된 곳은 ㉡이다. ㉢은 ㉡의 식을 바르게 계산하여 $A-B-C=${w.tex}$을 얻은 것이다.`,
                  `㉡이 잘못되었다고 했으나 까닭을 쓰지 않았다.`,
                  look,
                  `결과가 틀렸으므로 마지막 줄인 ㉢이 잘못되었다고 보았다.`,
                ]
              : [
                  `㉠에서 $A-B-C$로 썼으므로 처음 잘못된 곳은 ㉠이다. ㉡과 ㉢은 ㉠의 식을 바르게 계산하여 $A-B-C=${w.tex}$을 얻은 것이다. 결과가 틀렸다고 마지막 줄이 처음 잘못된 곳인 것은 아니다.`,
                  `㉠이 잘못되었다고 했으나 까닭을 쓰지 않았다.`,
                  look,
                  `결과가 틀렸으므로 마지막 줄인 ㉢이 잘못되었다고 보았다.`,
                ],
          [
            `바르게 계산하면 $(${a})-(${b})+(${c})=${r.tex}$이다.`,
            `바른 식 $A-B+C$에 대입했으나 동류항을 모으는 계산이 틀렸다.`,
            `$B-C=${B.minus(C).tex}$를 먼저 구해 $A$에서 빼도 된다.`,
            `$C$의 항을 더하지 않고 뺐다.`,
          ],
          `따라서 처음 잘못된 곳은 ${mark}이고, 바른 결과는 $${r.tex}$이다.`,
        ],
      };
    },
    check([a, b, c, t1, a2, b2, t2, c2, w]) {
      const [A, B, C] = [a, b, c].map(E);
      // 문자나 괄호 앞의 부호 자리는 «+1»처럼 읽힌다.
      const [s1, s2] = [t1, t2].map((t) => t.replace(/1$/, ""));
      need(same(E(a2), A) && same(E(b2), B) && same(E(c2), C));
      need([s1, s2].every((s) => s === "+" || s === "-"));
      const r = plus(minus(A, B), C);
      // ㉠이 -이면 ㉡도 -여야 ㉡이 ㉠을 바르게 옮긴 줄이다. ㉠이 +인데 ㉡이 -이면 ㉡에서 처음 잘못되었다.
      need(!(s1 === "-" && s2 === "+"));
      const mark = s1 === "-" ? "㉠" : s2 === "-" ? "㉡" : "㉢";
      if (mark !== "㉢") need(same(E(w), minus(minus(A, B), C)));
      else {
        // ㉢의 잘못은 B의 x항의 부호를 바꾸지 않은 것 하나뿐이어야 풀이가 그 까닭을 다 말한다.
        const b1 = int(coef(B, "x", 1));
        need(b1 !== 0 && same(minus(E(w), r), scale(E("x"), 2 * b1)));
      }
      return res(
        `${mark}, $${tx(r)}$`,
        [E("A-B+C")],
        mark !== "㉢"
          ? [minus(minus(A, B), C)]
          : [coef(E(w), "x", 1), coef(r, "x", 1)],
        [r],
      );
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 한 상수로 «어느 한 항이라도» 없어지는 값을 항마다 따로 구해 모은다. B에 없는 항, 두 항이 같은 값에서
   * 함께 없어지는 경우를 가려야 한다. drop-degree-multiplier는 최고차항 하나만 본다. */
  spec<[string, string]>({
    key: "vanishing-term-values",
    format: "객관식",
    difficulty: "심화하",
    title: "어느 한 항이 없어지는 상수의 값",
    ability: "understanding",
    plan: "차수마다 A+kB의 계수가 0이 되는 k를 구하고, 겹치는 값과 생기지 않는 값을 가린다.",
    why: "항마다 따로 조건을 세우고, B에 없는 항과 같은 값이 겹치는 경우를 함께 따져야 한다.",
    concepts: [2, 4],
    pre: [SUM, "m1-02-04-c6"],
    prompt:
      "두 다항식 $A=@$, $B=@$에 대하여 $A+kB$를 정리하였을 때, $A$에 있던 항 가운데 적어도 하나가 없어지도록 하는 모든 상수 $k$의 값의 합은? (단, 상수항도 항으로 본다.)",
    args: [],
    more: {
      domain: "B의 계수는 표에서(0인 자리가 있기도 함), 없어지는 값 k는 ±1~4, A의 계수는 -kb(B에 없는 자리는 따로)",
      when: "A의 네 계수는 모두 0이 아니다. 두 자리가 같은 k에서 함께 없어지기도 한다. B에 없는 항은 A+kB에서 없어지지 않는다.",
      branch: "같은 값이 겹침 / B에 없는 항이 있음 / 네 값이 모두 다름",
      load: "A의 계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(
            [
              [1, -2, 3, 1],
              [2, 1, 0, -1],
              [-1, 0, 2, 3],
              [1, 3, -1, 0],
              [3, -1, 1, 2],
              [-2, 1, 1, -3],
            ],
            [
              [2, -1, 3, 1],
              [-3, 2, 2, -1],
              [1, -4, 2, 3],
              [-2, 3, -1, -1],
              [4, 1, -3, 2],
              [3, 3, -2, 1],
              [-1, 2, 4, -3],
              [2, 2, -1, 4],
              [-4, 1, 3, 3],
              [3, -2, 1, 4],
              [-3, 4, -1, 2],
              [1, 3, -4, 2],
              [2, -3, -2, 1],
              [4, -1, 2, -2],
              [-2, -1, 3, 4],
              [1, -3, -1, 2],
              [3, 2, -4, 1],
            ],
            [5, -4, 7, -6],
          ).map(([bs, ks, free]) => {
            const as = bs.map((b, i) => (b ? -ks[i] * b : free));
            return [q(...as), q(...bs)] as [string, string];
          }),
          "vanishing-term-values",
        ),
      test(a, b) {
        const A = p(a);
        return (
          ([0, 1, 2, 3].some((e) => !A.at("x", e).n) && "A에 없는 항") ||
          ([0, 1, 2, 3].some((e) => Math.abs(A.at("x", e).n) > 12) &&
            "계수가 큼") ||
          (p(b).zero && "B가 0") ||
          // 답이 0이면 k의 부호를 모두 반대로 구해도 합이 0이어서 오류가 정답이 된다(검토 194).
          (ksOf(a, b).reduce((s, k) => s + k, 0) === 0 && "답이 0") ||
          // 서로 다른 k의 개수가 합과 같으면 «k의 값의 개수를 구했다»가 정답이 된다(재검토 193).
          (ksOf(a, b).length === ksOf(a, b).reduce((s, k) => s + k, 0) && "개수와 합이 같음")
        );
      },
      count: 9,
      // 없어지는 k의 값들이 같으면 보기와 정답이 같다(검토 187 · 190 · 193, 188 · 191, 189 · 192).
      twin: (a, b) => [...ksOf(a, b)].sort((u, v) => u - v).join(","),
    },
    make(a, b) {
      const [A, B] = [p(a), p(b)];
      const rows = [3, 2, 1, 0].map((e) => {
        const [u, v] = [A.at("x", e).n, B.at("x", e).n];
        return { e, u, v, k: v ? -u / v : undefined };
      });
      const ks = rows.flatMap((r) => (r.k === undefined ? [] : [r.k]));
      const uniq = [...new Set(ks)];
      const sum = uniq.reduce((s, k) => s + k, 0);
      const name = (e: number) => (e ? `$x^${e}$`.replace("^1$", "$") : "상수항");
      const say = rows
        .map((r) =>
          r.k === undefined
            ? `${name(r.e)}${r.e ? "의 계수" : ""}는 $${r.u}$로 $k$에 관계없이 없어지지 않는다`
            : `${name(r.e)}${r.e ? "의 계수" : ""}는 $${P.num(r.u).plus(P.v("k").times(r.v)).tex}$이므로 $k=${r.k}$일 때 없어진다`,
        )
        .join(". ");
      return {
        branch:
          uniq.length < ks.length
            ? "같은 값이 겹침"
            : ks.length < 4
              ? "B에 없는 항이 있음"
              : "네 값이 모두 다름",
        slots: [a, b],
        answer: `$${sum}$`,
        steps: [
          `${say}.`,
          `서로 다른 $k$의 값은 ${uniq.map((k) => `$${k}$`).join(", ")}이므로 그 합은 $${sum}$이다.`,
        ],
        wrong: [
          [ks.reduce((s, k) => s + k, 0), "같은 값을 두 번 더했다."],
          [-sum, "$k$의 값을 부호를 반대로 구했다."],
          ...(rows[0].k === undefined
            ? []
            : ([[rows[0].k, "최고차항만 살폈다."]] as Wrong[])),
          [
            [...new Set(rows.slice(0, 3).flatMap((r) => (r.k === undefined ? [] : [r.k])))].reduce((s, k) => s + k, 0),
            "상수항을 항으로 보지 않았다.",
          ],
          [uniq.length, "$k$의 값의 개수를 구했다."],
          ...(rows[3].k === undefined
            ? []
            : ([[sum + rows[3].k, "상수항에서 얻은 값을 두 번 더했다."]] as Wrong[])),
        ] as Wrong[],
      };
    },
    check([a, b]) {
      const [A, B] = [E(a), E(b)];
      const ks = new Map<string, Sum>();
      // 차수마다 A+kB의 계수(B에 없는 항이면 A의 계수 그대로)도 중간값으로 본다.
      const coefs: Sum[] = [];
      for (const e of [0, 1, 2, 3]) {
        const [u, v] = [val(coef(A, "x", e)), val(coef(B, "x", e))];
        need(!u.eq(q0));
        coefs.push(plus(rat(u), product(rat(v), E("k"))));
        if (v.eq(q0)) continue;
        const k = rat(u.div(v).neg());
        ks.set(String(val(k)), k);
      }
      const list = [...ks.values()];
      const sum = list.reduce((s, k) => plus(s, k), n(0));
      return res(sum, ...list.map((k) => eq("k", k)), ...coefs);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: x=1과 x=-1을 함께 대입하여 홀수 차수와 짝수 차수의 계수의 합을 가른다. coefficient-total은 x=1과
   * x=0을 쓰고 대입한 값이 곧 구할 값이지만, 여기서는 두 값을 더하고 빼야 홀짝이 갈린다. */
  spec<[number, number, number, number]>({
    key: "odd-even-sums",
    format: "단답형",
    difficulty: "심화하",
    title: "x=1, x=-1의 값으로 홀수 · 짝수 차수의 계수의 합",
    ability: "reasoning",
    plan: "x=-1을 대입하면 홀수 차수의 항만 부호가 바뀜을 써서 두 합을 가른다.",
    why: "두 값을 더하고 빼어 홀수 차수와 짝수 차수의 계수의 합을 따로 얻은 뒤 차의 관계로 옮겨야 한다.",
    concepts: [2, 4],
    pre: [VALUE, PUT],
    prompt: [
      "두 다항식 $A$, $B$에 대하여 $A-B$에 $x=1$을 대입한 값은 $@$이고, $x=-1$을 대입한 값은 $@$이다. $A$의 홀수 차수의 항의 계수의 합이 $@$일 때, $B$의 홀수 차수의 항의 계수의 합을 구하시오.",
      "두 다항식 $A$, $B$에 대하여 $A-B$에 $x=1$을 대입한 값은 $@$이고, $x=-1$을 대입한 값은 $@$이다. $A$의 짝수 차수의 항의 계수와 상수항의 합이 $@$일 때, $B$의 짝수 차수의 항의 계수와 상수항의 합을 구하시오.",
    ],
    args: [],
    more: {
      domain: "두 값은 -9~12에서 홀짝이 같은 쌍, A의 합은 -6~8",
      when: "두 값의 홀짝이 같아야 합이 정수이다. 묻는 쪽의 A-B의 합이 0이면 답이 주어진 값과 같아지므로 뺀다.",
      branch: "홀수 차수 / 짝수 차수",
      load: "값의 절댓값 12 이하",
      each: () =>
        spread(
          grid([0, 1], span(-9, 12), span(-9, 12), span(-6, 8)).filter(
            ([, u, v]) => (u - v) % 2 === 0 && u !== v && u !== -v,
          ),
          "odd-even-sums",
        ),
      test: (form, u, v) => (form ? u + v : u - v) === 0 && "답이 주어진 값",
      count: 10,
    },
    make(form, u, v, s) {
      const [odd, even] = [(u - v) / 2, (u + v) / 2];
      const r = s - (form ? even : odd);
      const word = form ? "짝수 차수의 항의 계수와 상수항" : "홀수 차수의 항의 계수";
      return {
        branch: form ? "짝수 차수" : "홀수 차수",
        form,
        slots: [u, v, s],
        answer: `$${r}$`,
        steps: [
          `$A-B$의 홀수 차수의 항의 계수의 합을 $p$, 짝수 차수의 항의 계수와 상수항의 합을 $q$라 한다. $x=1$을 대입하면 모든 항이 계수만 남으므로 $q+p=${u}$이다. $x=-1$을 대입하면 홀수 차수의 항만 부호가 바뀌므로 $q-p=${v}$이다.`,
          `두 식을 더하고 빼면 $q=${even}$, $p=${odd}$이다.`,
          `$A-B$의 각 계수는 $A$와 $B$의 대응하는 계수의 차이므로 $B$의 ${word}의 합은 $${s}-${wrap(form ? even : odd)}=${r}$이다.`,
        ],
      };
    },
    check([u, v, s], form) {
      const [p1, q1] = solve(
        [E(`q+p-(${u})`), E(`q-p-(${v})`)],
        ["p", "q"],
      );
      const r = minus(E(s), rat(form ? q1 : p1));
      return res(r, eq("p", p1), eq("q", q1));
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: 구체적인 식 없이 두 배수의 합의 차수가 «동시에» 낮아지게 하는 상수를 찾는다. 두 조건에서 한 문자를
   * 없애 «그 문자가 0이 아니므로»로 상수를 정하고, 그 값에서 실제로 낮아지는 예를 든다. degree-of-combination은
   * A+B의 차수가 주어진 상태에서 다른 합의 차수를 읽는다. */
  spec<[number, number, number, number, number]>({
    key: "two-combinations-both-low",
    format: "서술형",
    difficulty: "심화하",
    title: "두 배수의 합의 차수가 함께 낮아지는 상수",
    ability: "reasoning",
    plan: "두 합의 최고차항의 계수를 a, b로 나타내어 함께 0이 되는 조건을 세우고, a, b가 0이 아님을 써서 k를 정한다.",
    why: "두 조건에서 한 문자를 없앤 뒤 «그 문자는 0이 아니다»를 근거로 상수를 정하고, 그 값에서 정말 낮아지는지 예로 확인해야 한다.",
    concepts: [2, 4],
    pre: [SUM, "m2-02-01-c3"],
    prompt:
      "두 다항식 $A$, $B$는 모두 $x$에 대한 @차식이다. 두 식 $@$와 $@$의 차수가 모두 $A$의 차수보다 낮을 수 있도록 하는 상수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "차수 2~4, 첫째 식의 배수 α, β는 0이 아닌 -3~3, 둘째 식은 cA+kB 또는 kA+cB(c는 0이 아닌 -3~3)",
      when: "k가 정수가 되는 것만 쓴다. 둘째 식이 k의 값에서 첫째 식과 같아지면 뺀다.",
      branch: "B의 배수가 미지수 / A의 배수가 미지수",
      load: "배수의 절댓값 9 이하",
      each: () =>
        spread(
          grid([2, 3, 4], nonzero(3), nonzero(3), nonzero(3), [0, 1]),
          "two-combinations-both-low",
        ),
      test(m, al, be, c, form) {
        const K = form ? (al * c) / be : (be * c) / al;
        return (
          (!Number.isInteger(K) && "k가 정수가 아님") ||
          ((form ? K === al && c === be : c === al && K === be) && "같은 식") ||
          (Math.abs(K) > 9 && "k가 큼") ||
          // 첫째 식이 A+B의 배수이면 둘째 식의 답 k가 발문에 보이는 수 그대로다(검토 241 · 247).
          ([al, be, c].includes(K) && "답이 발문의 수와 같음")
        );
      },
      count: 10,
      // 첫째 식의 배수의 비와 둘째 식이 같으면 같은 문항이다(검토 242 · 244의 3A+3B와 2A+2B). A와 B의 이름을
      // 맞바꾸거나 한 식에 -1을 곱한 것도 같은 문항으로 본다(재검토 242 · 245의 -A+B와 A-B).
      twin(m, al, be, c, form) {
        const key = (u: number, v: number, f: number) => {
          const g = gcd(Math.abs(u), Math.abs(v));
          const s = u < 0 ? -1 : 1;
          return `${f}|${(s * u) / g}:${(s * v) / g}|${Math.abs(c)}`;
        };
        return [key(al, be, form), key(be, al, 1 - form)].sort()[0];
      },
    },
    make(m, al, be, c, form) {
      const K = form ? (al * c) / be : (be * c) / al;
      const u = two(al, be);
      const v = form
        ? `kA${sgn(c)}B`
        : `${P.v("A").times(c).tex}+kB`;
      const L1 = two(al, be, "a", "b");
      const L2 = form ? `ka${sgn(c)}b` : `${P.v("a").times(c).tex}+kb`;
      const xm = X.pow(m).tex;
      const [ea, eb] = [X.pow(m).times(-be).plus(X), X.pow(m).times(al).plus(1)];
      const [ka, kb] = form ? [K, c] : [c, K];
      const sub = form
        ? `b=${P.v("a").times(-al).over(be).tex}`
        : `a=${P.v("b").times(-be).over(al).tex}`;
      const left = form ? "a" : "b";
      return {
        branch: form ? "A의 배수가 미지수" : "B의 배수가 미지수",
        slots: [KN[m], u, v],
        answer: `$k=${K}$`,
        steps: [
          `두 식의 차수가 $${m}$보다 낮으려면 두 식에서 $${xm}$항이 모두 없어져야 한다. 차수가 더 높은 항은 $A$, $B$ 어디에도 없으므로 $${xm}$의 계수만 따지면 된다.`,
          [
            `$A$, $B$의 $${xm}$의 계수를 각각 $a$, $b$라 하면 $a$, $b$는 모두 $0$이 아니다. $${u}$, $${v}$의 $${xm}$의 계수는 각각 $${L1}$, $${L2}$이다.`,
            `$a$, $b$를 정했으나 두 식의 $${xm}$의 계수를 나타내지 않았다.`,
            `$${xm}$항만 따로 떼어 두 식에 넣어 보아도 된다.`,
            `두 식의 차수는 언제나 $A$의 차수와 같다고 보았다.`,
          ],
          [
            `두 식의 차수가 모두 낮으려면 $${L1}=0$, $${L2}=0$이어야 한다. 앞의 식에서 $${sub}$이고, 이것을 뒤의 식에 대입하면 $(k${sgn(-K)})${left}=0$이다. $${left}$는 $0$이 아니므로 $k=${K}$이다.`,
            `두 조건식을 세웠으나 $k$를 구하지 못했다.`,
            `두 조건을 $a$, $b$에 대한 연립방정식으로 보고, $a=b=0$이 아닌 해가 있을 조건을 따져도 된다.`,
            `$${left}=0$인 경우를 빼지 않았다.`,
          ],
          [
            `실제로 $k=${K}$일 때 $A=${ea.tex}$, $B=${eb.tex}$로 잡으면 $${u}=${ea.times(al).plus(eb.times(be)).tex}$, $${v.replace("k", String(K)).replace(/^1A|(?<=[+-])1B$/, (t) => t.slice(1))}=${ea.times(ka).plus(eb.times(kb)).tex}$이므로 두 식의 차수가 모두 $${m}$보다 낮다.`,
            `예를 들었으나 두 식의 차수가 모두 낮아짐을 확인하지 않았다.`,
            // 비는 기약으로 적는다(재검토 238의 2:2).
            `$a:b=${(al < 0 ? be : -be) / gcd(Math.abs(al), Math.abs(be))}:${Math.abs(al) / gcd(Math.abs(al), Math.abs(be))}$인 다른 예를 들어도 된다.`,
            `예로 든 식이 ${KN[m]}차식이 아니다.`,
          ],
          `따라서 $k=${K}$이다.`,
        ],
      };
    },
    check([m, u, v]) {
      const M = KN.indexOf(m);
      need(M > 1);
      const al = int(coef(E(u), "A", 1));
      const be = int(coef(E(u), "B", 1));
      need(al !== 0 && be !== 0 && same(E(u), E(two(al, be))));
      const V = E(v);
      const [cA, cB] = [coef(V, "A", 1), coef(V, "B", 1)];
      need(same(V, plus(product(cA, E("A")), product(cB, E("B")))));
      const L1 = E(two(al, be, "a", "b"));
      const L2 = plus(product(cA, E("a")), product(cB, E("b")));
      const [K] = solve([minus(scale(cB, al), scale(cA, be))], ["k"]);
      const [ka, kb] = [put(cA, "k", rat(K)), put(cB, "k", rat(K))];
      need(!same(ka, n(0)) && !same(kb, n(0)));
      const ea = plus(scale(E(`x^${M}`), -be), E("x"));
      const eb = plus(scale(E(`x^${M}`), al), n(1));
      const r1 = plus(scale(ea, al), scale(eb, be));
      const r2 = plus(product(ka, ea), product(kb, eb));
      need(degree(r1) < M && degree(r2) < M);
      return res(`$k=${K}$`, [L1, L2], [eq("k", K)], [r1, r2]);
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: A=(T+D)/2에서 계수가 정수가 되는 홀짝 조건과, A가 이차식이라는 조건을 함께 써서 센다.
   * ordered-splits는 음이 아닌 계수를 나누어 세고 홀짝 조건이 없다. */
  spec<[number, number, number, number]>({
    key: "parity-count",
    format: "객관식",
    difficulty: "심화중",
    title: "합과 차의 계수 조건으로 다항식의 개수 세기",
    ability: "problem_solving",
    plan: "A를 합과 차로 나타내고, 계수마다 홀짝이 맞는 값을 센 뒤 이차식이 아닌 경우를 뺀다.",
    why: "정수 계수라는 조건을 홀짝 조건으로 바꾸고, A의 차수 조건으로 빠지는 경우를 스스로 찾아야 한다.",
    concepts: [2, 4],
    pre: [SUM, "m1-02-04-c1"],
    prompt:
      "계수와 상수항이 모두 정수인 두 다항식 $A$, $B$에 대하여 $A+B=@$이고, $A-B$의 $x^2$의 계수, $x$의 계수, 상수항은 모두 $0$ 이상 $@$ 이하의 정수이다. $A$가 $x$에 대한 이차식일 때, 다항식 $A$의 개수는?",
    args: [],
    more: {
      domain: "A+B의 x²의 계수는 -4~5(0 제외), x의 계수와 상수항은 -5~5, 위 한계 M은 3~6",
      when: "A+B의 x²의 계수가 음수이고 그 절댓값이 M 이하이면 A의 x²의 계수가 0이 되는 경우가 하나 생겨 뺀다. 답은 2 이상이다.",
      branch: "이차식이 아닌 경우를 뺌 / 빼는 경우 없음",
      load: "답 100 이하",
      each: () =>
        spread(
          grid([-4, -3, -2, -1, 1, 2, 3, 5], span(-5, 5), span(-5, 5), [3, 4, 5, 6]),
          "parity-count",
        ),
      test(t2, t1, t0, M) {
        const cnt = (t: number) =>
          span(0, M).filter((d) => (d - t) % 2 === 0).length;
        const all = cnt(t2) * cnt(t1) * cnt(t0);
        return (
          ((all > 100 || all < 3) && "답의 크기") ||
          // 위 한계를 하나 늘려도 개수가 같으면 그 조건이 답에 닿지 않는다(변조 시험).
          (tally(t2, t1, t0, M + 1) === tally(t2, t1, t0, M) && "한계가 답에 닿지 않음")
        );
      },
      count: 10,
    },
    make(t2, t1, t0, M) {
      const cnt = (t: number) =>
        span(0, M).filter((d) => (d - t) % 2 === 0).length;
      const [c2, c1, c0] = [cnt(t2), cnt(t1), cnt(t0)];
      const all = c2 * c1 * c0;
      const cut = -t2 >= 0 && -t2 <= M ? c1 * c0 : 0;
      const r = all - cut;
      const T = q(t2, t1, t0);
      const odd = (t: number) => (t % 2 ? "홀수" : "짝수");
      return {
        branch: cut ? "이차식이 아닌 경우를 뺌" : "빼는 경우 없음",
        slots: [T, M],
        answer: `$${r}$`,
        steps: [
          `$A-B=D$라 하면 $A=\\dfrac{(${T})+D}{2}$이다. $A$의 계수가 정수이려면 $D$의 각 계수가 $A+B$의 대응하는 계수와 홀짝이 같아야 한다.`,
          `$0$ 이상 $${M}$ 이하에서 $x^2$의 계수는 ${odd(t2)}인 $${c2}$가지, $x$의 계수는 ${odd(t1)}인 $${c1}$가지, 상수항은 ${odd(t0)}인 $${c0}$가지이므로 모두 $${c2}\\times ${c1}\\times ${c0}=${all}$가지이다.`,
          cut
            ? `이 가운데 $D$의 $x^2$의 계수가 $${-t2}$이면 $A$의 $x^2$의 계수가 $0$이 되어 이차식이 아니다. 이런 경우가 $${c1}\\times ${c0}=${cut}$가지이므로 구하는 개수는 $${all}-${cut}=${r}$이다.`
            : t2 > 0
              ? `$A+B$의 $x^2$의 계수가 양수이고 $D$의 $x^2$의 계수는 $0$ 이상이므로 $A$의 $x^2$의 계수는 언제나 양수이고, 구하는 개수는 $${r}$이다.`
              : // 검토 276: A+B의 x²의 계수가 음수인 갈래에서 «양수이므로»는 거짓이었다.
                `$D$의 $x^2$의 계수가 $${M}$ 이하이므로 $A+B$와 $D$의 $x^2$의 계수의 합은 $${t2}+${M}=${t2 + M}$ 이하의 음수이다. 따라서 $A$의 $x^2$의 계수는 $0$이 될 수 없고, 구하는 개수는 $${r}$이다.`,
        ],
        // 오답은 설명대로 다시 센 값이다(앞 묶음 검토의 흠 1).
        wrong: [
          [tally(t2, t1, t0, M, { parity: false }), "계수가 정수라는 조건을 쓰지 않았다."],
          [tally(t2, t1, t0, M, { quad: false }), "$A$가 이차식이라는 조건을 쓰지 않았다."],
          [tally(t2, t1, t0, M, { flip: true }), "$A+B$의 계수와 홀짝이 다른 값을 골랐다."],
          [tally(t2, t1, t0, M, { from: 1 }), "$0$을 세지 않았다."],

          [tally(t2, t1, t0, M, { to: M - 1 }), `$${M}$을 세지 않았다.`],
          [tally(t2, t1, t0, M, { lead: true }), "$x^2$의 계수만 홀짝을 맞추었다."],
          [
            tally(t2, t1, t0, M, { parity: false, quad: false }),
            "두 조건을 모두 쓰지 않았다.",
          ],
        ],
      };
    },
    check([T, M]) {
      const t = [2, 1, 0].map((e) => int(coef(E(T), "x", e)));
      const m = int(M);
      let count = 0;
      for (let d2 = 0; d2 <= m; d2++)
        for (let d1 = 0; d1 <= m; d1++)
          for (let d0 = 0; d0 <= m; d0++) {
            const a = [t[0] + d2, t[1] + d1, t[2] + d0];
            if (a.every((v) => v % 2 === 0) && a[0] !== 0) count++;
          }
      return res(count, product(plus(E(T), E("D")), n(1, 2)));
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: 두 차와 전체의 합이 주어진다. 한 식을 기준으로 나머지를 나타낸 뒤 3으로 나누고, 묻는 식으로 되돌린다.
   * pair-sums-to-total은 세 합을 모두 더해 2로 나누는 대칭 구조여서 기준을 고르는 판단이 없다. */
  spec<[number, string, string, string]>({
    key: "differences-and-total",
    format: "단답형",
    difficulty: "심화중",
    title: "두 차와 전체의 합으로 한 식 구하기",
    ability: "problem_solving",
    plan: "C를 기준으로 A와 B를 나타내어 전체의 합에 넣고, 3C를 구한 뒤 묻는 식으로 되돌린다.",
    why: "대칭이 아닌 조건에서 기준이 될 식을 정하고, 구한 식에서 다시 묻는 식으로 가는 두 단계가 필요하다.",
    concepts: [2, 3],
    pre: [SUM, DIFF],
    prompt: [
      "세 다항식 $A$, $B$, $C$에 대하여 $A-B=@$, $B-C=@$, $A+B+C=@$일 때, 다항식 $A$를 구하시오.",
      "세 다항식 $A$, $B$, $C$에 대하여 $A-B=@$, $B-C=@$, $A+B+C=@$일 때, 다항식 $B$를 구하시오.",
      "세 다항식 $A$, $B$, $C$에 대하여 $A-B=@$, $B-C=@$, $A+B+C=@$일 때, 다항식 $C$를 구하시오.",
    ],
    args: [],
    more: {
      domain: "A, B, C는 식 표에서 서로 다르게, 묻는 식은 셋 가운데 하나",
      when: "두 차와 전체의 합이 모두 0이 아니다.",
      branch: "A를 물음 / B를 물음 / C를 물음",
      load: "주어진 식의 계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            [0, 1, 2],
            [q(2, -1, 3), q(-1, 4, 2), q(3, 2, -5), q(1, -3, 0)],
            [q(1, 2, -4), q(-2, 3, 1), q(4, -1, -2), q(2, 0, 3)],
            [q(-1, 1, 5), q(3, -2, -1), q(1, 5, -3), q(-2, -4, 2)],
          ).filter(([, a, b, c]) => new Set([a, b, c]).size === 3),
          "differences-and-total",
        ),
      test(form, a, b, c) {
        const [A, B, C] = [a, b, c].map(p);
        return (
          [A.minus(B), B.minus(C), A.plus(B).plus(C)].some((f) => f.zero) &&
          "식이 0"
        );
      },
      count: 9,
    },
    make(form, a, b, c) {
      const [A, B, C] = [a, b, c].map(p);
      const [P1, Q1, S] = [A.minus(B), B.minus(C), A.plus(B).plus(C)];
      const W = P1.plus(Q1);
      const three = S.minus(P1).minus(Q1.times(2));
      const ask = ["A", "B", "C"][form];
      const last = [
        `$A=C+(${W.tex})=${a}$`,
        `$B=C+(${Q1.tex})=${b}$`,
        `$C=${c}$`,
      ][form];
      return {
        branch: `${ask}를 물음`,
        form,
        slots: [P1.tex, Q1.tex, S.tex],
        answer: `$${[a, b, c][form]}$`,
        steps: [
          `$C$를 기준으로 나타내면 $B=C+(${Q1.tex})$, $A=B+(${P1.tex})=C+(${W.tex})$이다.`,
          `$A+B+C=3C+(${P1.plus(Q1.times(2)).tex})=${S.tex}$이므로 $3C=${three.tex}$이고 $C=${c}$이다.`,
          // C를 물으면 앞 줄이 곧 답이어서 결론을 되풀이하지 않는다(검토 279 · 282 · 285).
          ...(form === 2 ? [] : [`따라서 ${last}이다.`]),
        ],
      };
    },
    check([d1, d2, s], form) {
      const [P1, Q1, S] = [E(d1), E(d2), E(s)];
      const three = minus(minus(S, P1), scale(Q1, 2));
      const C = product(three, n(1, 3));
      const B = plus(C, Q1);
      const A = plus(B, P1);
      return res([A, B, C][form], eq("3C", three));
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 두 배수의 합이 정해진 조건에서 최고차항을 없애는 배수의 쌍을 연립하여 구하고, 그 다음 계수까지
   * 없어지는지 확인한다. drop-degree-multiplier는 한 배수만 정하고, only-one-multiplier는 식이 주어지지 않는다. */
  spec<[string, string, number]>({
    key: "lowest-with-fixed-sum",
    format: "서술형",
    difficulty: "심화중",
    title: "두 배수의 합이 정해졌을 때 차수가 가장 낮은 식",
    ability: "reasoning",
    plan: "최고차항의 계수가 0이 되는 조건과 배수의 합의 조건을 연립하고, 다음 계수를 확인한다.",
    why: "차수를 낮추는 조건을 스스로 세워 주어진 조건과 연립하고, 그 다음 항까지 없어지는지 다시 따져야 한다.",
    concepts: [2, 4],
    pre: [SUM, "m2-02-03-c1"],
    prompt:
      "두 다항식 $A=@$, $B=@$에 대하여 상수 $m$, $n$이 $m+n=@$을 만족한다. $mA+nB$의 차수가 가장 낮을 때의 $m$, $n$의 값과 그때의 $mA+nB$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "m, n은 절댓값 1~3(합이 0이 아님), A, B의 x³의 계수는 n과 -m의 배수, x²의 계수는 함께 없어지게 잡거나 표에서",
      when: "A, B의 x³의 계수가 같으면 m+n이 0이 아닌 한 x³항이 없어지지 않으므로 쓰지 않는다. 차수가 가장 낮은 식이 0이거나 상수이면 뺀다.",
      branch: "x²항도 없어짐 / x²항이 남음",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            [1, -1, 2],
            [0, 1, -1, 2],
            [
              [3, -1, 2, 4],
              [-2, 5, 1, -3],
              [4, 2, -3, 1],
            ],
            [
              [1, 2],
              [-3, 1],
            ],
          ).flatMap(([m, k, t, u, [a1, a0, b1, b0], [g2, h2]]) => {
            if (m + k === 0) return [];
            const [a3, b3] = [k * t, -m * t];
            const [a2, b2] = u ? [k * u, -m * u] : [g2, h2];
            return [
              [q(a3, a2, a1, a0), q(b3, b2, b1, b0), m + k] as [
                string,
                string,
                number,
              ],
            ];
          }),
          "lowest-with-fixed-sum",
        ),
      test(a, b, s) {
        const [A, B] = [p(a), p(b)];
        const [a3, b3] = [A.at("x", 3).n, B.at("x", 3).n];
        if (a3 === b3) return "x³의 계수가 같음";
        const m = (-b3 * s) / (a3 - b3);
        const k = s - m;
        const R = A.times(m).plus(B.times(k));
        return (
          (!Number.isInteger(m) && "정수가 아님") ||
          (R.deg() < 1 && "상수") ||
          ([0, 1, 2, 3].some((e) => Math.abs(A.at("x", e).n) > 12 || Math.abs(B.at("x", e).n) > 12) &&
            "계수가 큼")
        );
      },
      count: 10,
    },
    make(a, b, s) {
      const [A, B] = [p(a), p(b)];
      const [a3, b3, a2, b2] = [
        A.at("x", 3).n,
        B.at("x", 3).n,
        A.at("x", 2).n,
        B.at("x", 2).n,
      ];
      const m = (-b3 * s) / (a3 - b3);
      const k = s - m;
      const R = A.times(m).plus(B.times(k));
      const v2 = a2 * m + b2 * k;
      const top = two(a3, b3, "m", "n");
      return {
        branch: v2 ? "x²항이 남음" : "x²항도 없어짐",
        slots: [a, b, s],
        answer: `$m=${m}$, $n=${k}$, $${R.tex}$`,
        steps: [
          [
            `$mA+nB$의 $x^3$의 계수는 $${top}$이다. 이 값이 $0$이 아니면 차수는 $3$이므로, 차수가 가장 낮으려면 먼저 $${top}=0$이어야 한다.`,
            `$x^3$의 계수를 $m$, $n$으로 나타내었다.`,
            `$A$, $B$의 $x^3$의 계수의 비로 $m$, $n$의 비를 먼저 구해도 된다.`,
            // «m=n으로 놓음»은 답이 m=n인 문항에서 정답이 된다(검토 309). 비를 거꾸로 놓는 오류는 언제나 답과 다르다.
            `$x^3$의 계수의 비를 거꾸로 보아 $m:n=${a3}:${wrap(b3)}$로 놓았다.`,
          ],
          [
            `$${top}=0$과 $m+n=${s}$을 연립하면 $m=${m}$, $n=${k}$이다.`,
            `두 조건을 연립하여 $m$, $n$ 가운데 하나를 구했다.`,
            `$n=${s}-m$을 첫째 식에 대입하여 풀어도 된다.`,
            `$m+n$의 조건을 쓰지 않아 $m$, $n$을 하나로 정하지 못했다.`,
          ],
          [
            `이때 $x^2$의 계수는 $${a2}\\times ${wrap(m)}+${wrap(b2)}\\times ${wrap(k)}=${v2}$이므로 ` +
              (v2
                ? `$x^2$항은 남는다. 따라서 $mA+nB=${R.tex}$이고 차수는 $2$이다.`
                : `$x^2$항도 없어진다. 따라서 $mA+nB=${R.tex}$이고 차수는 $${R.deg()}$이다.`),
            `구한 $m$, $n$으로 $x^2$의 계수를 확인하였다.`,
            `$m$, $n$을 $A$, $B$에 곱하여 더한 식을 직접 정리해도 된다.`,
            // x²항이 남는 갈래에서는 «언제나 이차식»이 맞는 판단이다(검토 306 · 308 · 310 · 312 · 314).
            v2
              ? `$x^2$의 계수도 $0$이 된다고 보고 $x^2$항을 지웠다.`
              : `$x^3$항이 없어지면 언제나 이차식이라고 보았다.`,
          ],
          `다른 $m$, $n$에서는 $x^3$항이 남아 차수가 $3$이므로, 차수가 가장 낮은 것은 이때뿐이다.`,
          `따라서 $m=${m}$, $n=${k}$이고, 이때 $mA+nB=${R.tex}$이다.`,
        ],
      };
    },
    check([a, b, s]) {
      const w = plus(product(E("m"), E(a)), product(E("n"), E(b)));
      const top = coef(w, "x", 3);
      const [m, k] = solve([top, minus(E("m+n"), E(s))], ["m", "n"]);
      const R = put(put(w, "m", rat(m)), "n", rat(k));
      need(degree(R) >= 1);
      return res(
        `$m=${m}$, $n=${k}$, $${tx(R)}$`,
        [top],
        [eq("m", m), eq("n", k)],
        [coef(R, "x", 2)],
      );
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: 정수 범위 안에서 x²의 계수의 조건을 만족하는 배수의 순서쌍을 모두 찾고, x의 계수까지 없어지는
   * 쌍을 뺀다. natural-multipliers-extreme은 자연수 쌍의 최댓값을 견주고, 음수 · 빼는 경우가 없다. */
  spec<[string, string, string, number]>({
    key: "integer-pairs-linear",
    format: "객관식",
    difficulty: "심화상",
    title: "정수 배수의 합이 일차식이 되는 순서쌍의 개수",
    ability: "reasoning",
    plan: "x²의 계수의 조건을 만족하는 정수의 순서쌍을 범위 안에서 모두 찾고, x의 계수가 0인 쌍을 뺀다.",
    why: "정수 조건과 범위로 쌍을 빠짐없이 나열하고, «일차식»의 뜻에서 x의 계수가 0인 경우를 스스로 빼야 한다.",
    concepts: [2, 4],
    pre: [SUM, "m1-02-04-c1"],
    prompt:
      "세 다항식 $A=@$, $B=@$, $C=@$와 절댓값이 $@$ 이하인 정수 $m$, $n$에 대하여 $mA+nB-C$가 $x$에 대한 일차식이 되도록 하는 순서쌍 $(m, n)$의 개수는?",
    args: [],
    more: {
      domain: "A, B의 x²의 계수는 ±1~3, C의 x²의 계수는 -6~6, 범위 L은 3~5, x의 계수는 표에서",
      when: "x의 계수까지 0이 되는 쌍이 있으면 일차식이 아니므로 뺀다. 답은 2 이상 9 이하이다.",
      branch: "빼는 쌍의 두 수의 부호가 다르거나 0이 있음 / 부호가 같음",
      load: "순서쌍 아홉 개 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3, -1, -2],
            [1, 2, -1, -3, 3],
            span(-6, 6),
            [3, 4, 5],
            [
              [2, 1, 3, 5, 4, -2],
              [-1, 3, 1, -4, 2, 1],
              [3, -2, 2, 1, 6, 3],
              [1, 1, -1, 2, -3, -5],
            ],
          ).map(
            ([a2, b2, c2, L, [a1, b1, c1, a0, b0, c0]]) =>
              [q(a2, a1, a0), q(b2, b1, b0), q(c2, c1, c0), L] as [
                string,
                string,
                string,
                number,
              ],
          ),
          "integer-pairs-linear",
        ),
      test(a, b, c, L) {
        const [A, B, C] = [a, b, c].map(p);
        if (a === b) return "같은 식";
        let cut = 0;
        const count = (l: number) => {
          let all = 0;
          cut = 0;
          for (let m = -l; m <= l; m++)
            for (let k = -l; k <= l; k++) {
              const s = A.times(m).plus(B.times(k)).minus(C);
              if (s.deg() === 1 && !s.at("x", 2).n) all++;
              else if (!s.at("x", 2).n) cut++;
            }
          return all;
        };
        const all = count(L);
        const dropped = cut;
        return (
          ((all < 2 || all > 9) && "답의 크기") ||
          // 빼는 쌍이 없으면 x의 계수를 살피지 않아도 답이 나온다(재검토 323 · 325 · 327 · 329 · 331).
          (dropped === 0 && "빼는 쌍 없음") ||
          // 범위를 하나 넓혀도 개수가 같으면 범위 조건이 답에 닿지 않는다(변조 시험).
          (count(L + 1) === all && "범위가 답에 닿지 않음")
        );
      },
      count: 10,
      // A와 C가 같으면 B의 부호만 바꾼 가까운 짝이 생긴다(재검토 322 · 328). 세 식의 x²의 계수의 부호를 함께
      // 뒤집은 것도 같은 셈이다(마지막 고침 7 — 321 · 323).
      twin: (a, b, c, L) => {
        const F = [a, b, c].map(p);
        const top = F.map((f) => f.at("x", 2).n);
        const s = top[0] < 0 ? -1 : 1;
        const rest = F.map((f) => `${f.at("x", 1).n},${f.at("x", 0).n}`).join(";");
        return [`${a}|${c}`, `뒤집음:${top.map((v) => v * s).join(",")}|${rest}|${L}`];
      },
    },
    make(a, b, c, L) {
      const [A, B, C] = [a, b, c].map(p);
      const at = (m: number, k: number) => A.times(m).plus(B.times(k)).minus(C);
      const pairs: [number, number][] = [];
      for (let m = -L; m <= L; m++)
        for (let k = -L; k <= L; k++) if (!at(m, k).at("x", 2).n) pairs.push([m, k]);
      const good = pairs.filter(([m, k]) => at(m, k).at("x", 1).n);
      const r = good.length;
      const [a2, b2, c2] = [A, B, C].map((f) => f.at("x", 2).n);
      const [a1, b1, c1] = [A, B, C].map((f) => f.at("x", 1).n);
      const show = (l: [number, number][]) =>
        l.map(([m, k]) => `$(${m}, ${k})$`).join(", ");
      const cut = pairs.filter((pp) => !good.includes(pp));
      // 정답이 ④ · ⑤에 묶여 있었다(검토 333~342). 실제 잘못 센 값 가운데에서 정답의 자리를 고르게 한다.
      return aim({
        branch: cut.some(([m, k]) => m * k <= 0) ? "빼는 쌍의 두 수의 부호가 다르거나 0이 있음" : "빼는 쌍의 두 수의 부호가 같음",
        slots: [a, b, c, L],
        answer: `$${r}$`,
        steps: [
          `$mA+nB-C=(${two(a2, b2, "m", "n")}${sgn(-c2)})x^2+(${two(a1, b1, "m", "n")}${sgn(-c1)})x+(${two(A.at("x", 0).n, B.at("x", 0).n, "m", "n")}${sgn(-C.at("x", 0).n)})$이다. $x^2$의 계수는 $${two(a2, b2, "m", "n")}${sgn(-c2)}$이고, 일차식이려면 이 값이 $0$이어야 하므로 $${two(a2, b2, "m", "n")}=${c2}$이다.`,
          `절댓값이 $${L}$ 이하인 정수 가운데 이 식을 만족하는 순서쌍 $(m, n)$은 ${show(pairs)}이다.`,
          `$x$의 계수 $${two(a1, b1, "m", "n")}${sgn(-c1)}$이 $0$이 아니어야 일차식이다. ` +
            (cut.length
              ? `${show(cut)}에서는 이 값이 $0$이므로 빼면 구하는 개수는 $${r}$이다.`
              : `모든 순서쌍에서 이 값이 $0$이 아니므로 구하는 개수는 $${r}$이다.`),
        ],
        wrong: [
          [pairs.length, "$x$의 계수가 $0$인 경우를 빼지 않았다."],
          [good.filter(([m, k]) => m >= 0 && k >= 0).length, "음의 정수를 세지 않았다."],
          [good.filter(([m, k]) => Math.abs(m) < L && Math.abs(k) < L).length, "절댓값이 $" + L + "$인 수를 세지 않았다."],
          [good.filter(([m, k]) => m && k).length, "$0$인 배수를 세지 않았다."],
          [
            new Set(good.map(([m, k]) => [m, k].sort((a, b) => a - b).join())).size,
            "순서쌍의 두 수를 바꾼 것을 같은 것으로 세었다.",
          ],
          [
            pairs.filter(([m, k]) => at(m, k).at("x", 1).n && at(m, k).at("x", 0).n).length,
            "상수항이 $0$인 경우도 일차식이 아니라고 보아 뺐다.",
          ],
          [
            good.filter(([m, k]) => m > 0 && k > 0).length,
            "양의 정수만 세었다.",
          ],
          [(2 * L + 1) ** 2 - r, "일차식이 되지 않는 순서쌍의 개수를 구했다."],
        ],
      }, seat([a, b, c, L]));
    },
    check([a, b, c, L]) {
      const l = int(L);
      let count = 0;
      for (let m = -l; m <= l; m++)
        for (let k = -l; k <= l; k++) {
          const s = minus(plus(scale(E(a), m), scale(E(b), k)), E(c));
          if (degree(s) === 1 && !val(coef(s, "x", 2)).n) count++;
        }
      const whole = minus(
        plus(product(E("m"), E(a)), product(E("n"), E(b))),
        E(c),
      );
      return res(count, whole, coef(whole, "x", 1));
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: 네 식이 고리처럼 이어진 합에서는 각 식이 정해지지 않는다. 번갈아 더하고 빼면 남는 관계로 상수를
   * 정하고, 정해지는 식(A-C)만 찾는다. pair-sums-to-total과 bracket-order는 각 식이 하나로 정해진다. */
  spec<[string, string, string, string]>({
    key: "four-cyclic-sums",
    format: "단답형",
    // 검토 361~370: 주어진 식을 한두 번 더하고 빼면 끝나 심화상보다 쉽다. 심화중으로 옮긴다.
    difficulty: "심화중",
    title: "고리처럼 이어진 네 합에서 정해지는 것",
    ability: "reasoning",
    plan: "네 등식을 번갈아 더하고 빼어 상수의 조건을 얻고, 두 등식의 차로 A-C를 구한다.",
    why: "각 다항식은 정해지지 않음을 알아채고, 번갈아 더한 관계로 상수를 정한 뒤 정해지는 식만 골라야 한다.",
    concepts: [2, 3],
    pre: [SUM, DIFF],
    prompt:
      "네 다항식 $A$, $B$, $C$, $D$에 대하여 $A+B=@$, $B+C=@$, $C+D=@$, $D+A=@+kx@$이다. 상수 $k$의 값과 다항식 $A-C$를 각각 구하시오.",
    args: [],
    more: {
      domain: "A, B, C, D는 식 표에서 서로 다르게",
      when: "D+A의 x²의 계수가 0이 아니다. k가 0이면 발문의 «kx»가 사라진 것과 같아 뺀다. A-C가 0이 아니다.",
      branch: "k가 양수 / 음수",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(
            [q(2, -1, 3), q(-1, 4, 2), q(3, 2, -5)],
            [q(1, 2, -4), q(-2, 3, 1), q(4, -1, -2)],
            [q(-1, 1, 5), q(3, -2, -1), q(1, 5, -3)],
            [q(2, -3, 1), q(-3, 1, 4), q(1, 4, 2)],
          ).filter((l) => new Set(l).size === 4),
          "four-cyclic-sums",
        ),
      test(a, b, c, d) {
        const [A, C, D] = [a, c, d].map(p);
        const S4 = D.plus(A);
        return (
          (!S4.at("x", 2).n && "x²항이 없음") ||
          (!S4.at("x", 1).n && "k가 0") ||
          (A.minus(C).zero && "A-C가 0")
        );
      },
      // 가까운 짝을 걷으면 갈래 하나에 넷씩 남는다. 채우려고 비슷한 문항을 더하지 않는다.
      count: 8,
      // A+B, B+C가 같으면 A-C를 구하는 부분이 같다(검토 364 · 367). 답의 A-C가 같거나 C+D, D+A가 같아도
      // 가까운 짝이다(재검토 278 · 281 · 283).
      twin: (a, b, c, d) => [
        `${p(a).plus(p(b)).tex}|${p(b).plus(p(c)).tex}`,
        `A-C|${p(a).minus(p(c)).tex}`,
        `${p(c).plus(p(d)).tex}|${p(d).plus(p(a)).tex}`,
      ],
    },
    make(a, b, c, d) {
      const [A, B, C, D] = [a, b, c, d].map(p);
      const [S1, S2, S3, S4] = [A.plus(B), B.plus(C), C.plus(D), D.plus(A)];
      const k = S4.at("x", 1).n;
      const alt = S1.minus(S2).plus(S3);
      const c0 = S4.at("x", 0).n;
      return {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [S1.tex, S2.tex, S3.tex, S4.at("x", 2).times(X.pow(2)).tex, sgn(c0)],
        answer: `$k=${k}$, $A-C=${A.minus(C).tex}$`,
        steps: [
          `네 식이 고리처럼 이어져 있어 각 다항식은 하나로 정해지지 않는다. 그러나 $(A+B)-(B+C)+(C+D)=A+D$이므로 $D+A=${alt.tex}$이어야 한다.`,
          `주어진 $D+A$와 $x$의 계수를 견주면 $k=${k}$이다.`,
          `또 $(A+B)-(B+C)=A-C$이므로 $A-C=(${S1.tex})-(${S2.tex})=${A.minus(C).tex}$이다.`,
        ],
      };
    },
    check([s1, s2, s3, top, c0]) {
      const alt = plus(minus(E(s1), E(s2)), E(s3));
      const w = minus(alt, E(`${top}+kx${c0}`));
      need(!val(coef(w, "x", 2)).n && !val(coef(w, "x", 0)).n);
      const [k] = solve([coef(w, "x", 1)], ["k"]);
      const d = minus(E(s1), E(s2));
      return res(`$k=${k}$, $A-C=${tx(d)}$`, eq("k", k), alt, d);
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: «0이 아닌 모든 k»에 대하여 A+kB의 차수가 A와 같도록 B의 계수를 정한다. k=0이 아닌 기준과 최고차항이
   * 지워지는 k를 함께 따져, A의 차수에 따라 조건이 달라지거나 조건이 없음을 밝혀야 한다. degree-by-parameter는
   * 주어진 상수에 따라 차수를 나눌 뿐 «모든 k»를 거꾸로 맞추지 않는다. */
  spec<[string, number, number, number, number]>({
    key: "same-degree-for-all-k",
    format: "서술형",
    difficulty: "심화상",
    title: "모든 k에서 차수가 같도록 계수 정하기",
    ability: "reasoning",
    plan: "B의 차수가 A보다 높으면 안 되고, 같으면 지워지는 k가 생김을 따져 계수를 정한다.",
    why: "«모든 k»의 조건을 B의 차수에 대한 조건으로 옮기고, A의 차수에 따라 조건이 달라지거나 불가능함을 밝혀야 한다.",
    concepts: [2, 4],
    pre: [SUM, "m1-02-04-c6"],
    idle: {
      slots: [0],
      why: "A는 차수가 판단을 정한다. 최고차항 아래의 계수나 상수항을 바꾸어도 a, b의 조건은 같다(일차식이면 지워지는 k의 값만 달라진다).",
    },
    prompt:
      "두 다항식 $A=@$, $B=(a@)x^3+(b@)x^2@x@$에 대하여 $0$이 아닌 모든 실수 $k$에서 $A+kB$의 차수가 $A$의 차수와 같도록 하는 상수 $a$, $b$가 있으면 그 조건을 구하고, 없으면 그 까닭을 밝히시오. 또 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "A는 일차식 · 이차식 · 삼차식 표, B의 x³, x²의 계수는 a, b에 0이 아닌 수를 더한 것, x의 계수 γ는 절댓값 2~4, 상수항은 0이 아님",
      when: "A가 일차식이면 B의 x항 때문에 지워지는 k가 생겨 조건을 만족하는 a, b가 없다(그 k가 정수가 되게 A의 x의 계수를 γ의 배수로 잡는다). 이차식이면 a, b가 하나씩, 삼차식이면 a만 정해진다.",
      branch: "A가 일차식(없음) / 이차식 / 삼차식",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid(
            [q(-2, 5), q(3, -1), q(2, -3, 1), q(-1, 4, 2), q(1, 0, -2, 3), q(-2, 1, 3, 1), q(4, -2), q(3, 1, -2)],
            [-3, -2, -1, 1, 2, 3, 4],
            [-3, -1, 1, 2, 4],
            [-4, -3, -2, 2, 3, 4],
            [-5, -2, 1, 3],
          ),
          "same-degree-for-all-k",
        ),
      test(a, al, be, ga) {
        const A = p(a);
        return (
          (A.deg() === 1 && A.at("x", 1).n % ga !== 0 && "k가 정수가 아님") ||
          (A.deg() === 1 && A.at("x", 1).n === ga * 0 && "x항이 없음")
        );
      },
      // A 하나에 한 문항이라 표의 A 여덟 개(일차식 둘 · 이차식 셋 · 삼차식 셋)에서 일곱이 남는다.
      count: 7,
      // 답에 쓰이지 않는 낮은 차수의 계수만 다르면 같은 문항이다(검토 408 · 414, 409 · 415). A가 같고 B의 높은
      // 계수 하나가 같아도 가까운 짝이다(재검토 353 · 356, 354 · 362, 357 · 360).
      twin(a, al, be, ga) {
        const A = p(a);
        const d = A.deg();
        // A가 같으면 B의 수만 바꾼 가까운 짝이다(마지막 고침 7: 368 · 375, 369 · 373, 371 · 377). A 하나에 한 문항.
        return [
          `A:${a}`,
          ...(d === 1
            ? [`1|${-A.at("x", 1).n / ga}`, `1|${a}|${al}|${be}`]
            : d === 2
              ? [`2|${al}|${be}`, `2|${a}|a${al}`, `2|${a}|b${be}`]
              : [`3|${al}`]),
        ];
      },
    },
    make(a, al, be, ga, de) {
      const A = p(a);
      const d = A.deg();
      const k1 = d === 1 ? -A.at("x", 1).n / ga : 0;
      // 검토 408 · 411 · 414: «없다»에 까닭을 붙인다. «k에서 차수가 낮아진다»는 a, b를 정한 갈래에서만 참이라
      // (재검토 364 · 368 — B에 x³항이 남으면 그 k에서 차수가 3이다) a, b와 관계없는 x의 계수로 까닭을 든다.
      const why1 = `$k=${k1}$이면 $a$, $b$의 값에 관계없이 $x$항이 없어져 차수가 $1$이 될 수 없다`;
      const alt1 = `${why1}는 것을 보이면 이 기준도 만점으로 한다.`;
      const answer =
        d === 1
          ? `조건을 만족하는 $a$, $b$는 없다(${why1}).`
          : d === 2
            ? `$a=${-al}$, $b=${-be}$`
            : `$a=${-al}$, $b$는 모든 실수`;
      const B3 = `(a${sgn(al)})`;
      const B2 = `(b${sgn(be)})`;
      const steps: (string | readonly [string, string, string, string])[] = [
        `$A$는 ${KN[d]}차식이다. $0$이 아닌 $k$에서 $A+kB$의 차수가 $${d}$보다 높아지거나, $A$의 최고차항이 $kB$의 항과 지워져 낮아지면 조건에 어긋난다. $B$의 계수를 높은 차수부터 따진다.`,
        [
          // 검토 406 · 410 · 413: 계수가 0이 되는 k와 그 k가 0이 아님을 적는다.
          d === 3
            ? `$A$의 $x^3$의 계수는 $${A.at("x", 3).n}$이므로 $A+kB$의 $x^3$의 계수는 $${A.at("x", 3).n}+${B3}k$이다. $a${sgn(al)}\\ne 0$이면 $k=${A.at("x", 3).n > 0 ? "-" : ""}\\dfrac{${Math.abs(A.at("x", 3).n)}}{a${sgn(al)}}$는 $0$이 아니고, 이 $k$에서 $x^3$항이 없어져 차수가 낮아진다. 따라서 $a${sgn(al)}=0$, 곧 $a=${-al}$이어야 한다.`
            : `$B$에 $x^3$항이 있으면 $0$이 아닌 $k$에서 $A+kB$의 차수가 $3$이 되어 $A$의 차수 $${d}$보다 높으므로 $a${sgn(al)}=0$, 곧 $a=${-al}$이어야 한다.`,
          // 부분 점수는 무엇이 빠졌는지 적는다(HC10101 마지막 고침 2).
          d === 3
            ? `$a${sgn(al)}=0$이라 썼으나 $x^3$항이 지워지는 $k$가 $0$이 아님을 밝히지 않았다.`
            : `$a${sgn(al)}=0$이라 썼으나 차수가 $3$이 되어 높아지는 까닭을 밝히지 않았다.`,
          d === 3
            ? `$x^3$의 계수를 $k$에 대한 식으로 보고, 그 식이 $0$이 되는 $0$이 아닌 $k$가 없을 조건을 따져도 된다.`
            : d === 1
              ? alt1
              : `$a${sgn(al)}$가 $0$이 아니면 $k=1$에서 이미 차수가 $3$이 됨을 보여도 된다.`,
          `$k=0$일 때만 보고 $a$, $b$가 어떤 값이어도 된다고 하였다.`,
        ],
        d === 3
          ? [
              `$a=${-al}$이면 $B=(b${sgn(be)})x^2${sgn(ga)}x${sgn(de)}$로 이차 이하이므로, $A+kB$의 $x^3$의 계수는 $${A.at("x", 3).n}$ 그대로 남는다. 따라서 $b$가 어떤 값이어도 $A+kB$의 차수는 $3$이다.`,
              // 부분 점수는 이 기준의 내용(x³항이 남음)만 센다(재검토 355 · 358 · 361 기준 2).
              `$B$가 이차 이하가 됨을 썼으나 $x^3$항이 그대로 남는 까닭을 밝히지 않았다.`,
              `$x^3$항이 남는 것을 먼저 보이고 $B$의 나머지 항은 차수를 높이지 않음을 들어도 된다.`,
              `$B$의 $x^2$항도 없어야 한다고 보아 $b=${-be}$로 정하였다.`,
            ]
          : [
              d === 2
                ? `$b${sgn(be)}$가 $0$이 아니면 $k=${A.at("x", 2).n < 0 ? "" : "-"}\\dfrac{${Math.abs(A.at("x", 2).n)}}{b${sgn(be)}}$는 $0$이 아니고, 이 $k$에서 $x^2$항이 없어져 차수가 낮아지므로 $b${sgn(be)}=0$, 곧 $b=${-be}$이어야 한다.`
                : `$B$에 $x^2$항이 있으면 $0$이 아닌 $k$에서 차수가 $2$가 되므로 $b${sgn(be)}=0$, 곧 $b=${-be}$이어야 한다.`,
              d === 2
                ? `$b${sgn(be)}=0$이라 썼으나 $x^2$항이 지워지는 $k$가 $0$이 아님을 밝히지 않았다.`
                : `$b${sgn(be)}=0$이라 썼으나 차수가 $2$가 되어 높아지는 까닭을 밝히지 않았다.`,
              d === 1 ? alt1 : `$a$의 값을 넣은 $B$로 $A+kB$를 정리해 보아도 된다.`,
              d === 2
                ? `$x^2$항이 지워지는 $k$를 살피지 않았다.`
                : `$B$의 $x^2$항은 $A+kB$의 차수를 높이지 않는다고 보았다.`,
            ],
        d === 3
          ? `$A$의 차수보다 높은 항은 없으므로 $b$는 어떤 값이어도 된다.`
          : d === 1
            ? [
                `그런데 이때 $B=${P.coef([ga, de]).tex}$이고, $A+kB$의 $x$의 계수 $${P.num(A.at("x", 1).n).plus(P.v("k").times(ga)).tex}$는 $k=${k1}$일 때 $0$이 되어 차수가 낮아진다.`,
                `$B$가 일차식이 됨을 썼으나 $x$항이 지워지는 $k$를 구하지 않았다.`,
                alt1,
                // 답이 바뀌는 잘못으로 적는다(재검토 367).
                `$a=${-al}$, $b=${-be}$를 답으로 하고 $x$항이 지워지는 $k$를 살피지 않았다.`,
              ]
            : [
                `이때 $B=${P.coef([ga, de]).tex}$은 일차식이므로 $0$이 아닌 모든 $k$에서 $A+kB$의 $x^2$항이 남고 차수는 $2$이다.`,
                // 부분 점수는 이 기준의 내용(x²항이 남음)만 센다(재검토 354 · 357 · 360 · 362 기준 3).
                `$B$가 일차식이 됨을 썼으나 $x^2$항이 남음을 밝히지 않았다.`,
                `조건을 만족하는 $B$로 $A+kB$를 정리해 보아도 된다.`,
                // 답이 바뀌는 잘못으로 적는다(재검토 362 · 365).
                `$B$에 일차항이 남아 있으면 $A+kB$의 차수가 달라진다고 보아 조건을 만족하는 $a$, $b$가 없다고 하였다.`,
              ],
        `따라서 ${d === 1 ? "조건을 만족하는 $a$, $b$는 없다" : d === 2 ? `$a=${-al}$, $b=${-be}$이다` : `$a=${-al}$이고 $b$는 모든 실수이다`}.`,
      ];
      return {
        branch: ["", "A가 일차식", "A가 이차식", "A가 삼차식"][d],
        slots: [a, sgn(al), sgn(be), sgn(ga), sgn(de)],
        answer,
        steps,
      };
    },
    check([a, al, be, ga, de]) {
      const A = E(a);
      const dA = degree(A);
      need(dA >= 1);
      const B = E(`(a${al})x^3+(b${be})x^2${ga}x${de}`);
      // 0이 아닌 k에서 A+kB의 차수가 dA이려면, 차수가 dA 이상인 B의 계수가 모두 0이어야 한다.
      // (A보다 높은 차수의 계수가 남으면 차수가 높아지고, 차수 dA의 계수 c가 0이 아니면 k=-(A의 계수)/c에서 낮아진다.)
      const must = [3, 2, 1, 0].filter((e) => e >= dA).map((e) => coef(B, "x", e));
      const stuck = must.find((c) => !c.size || (c.size === 1 && c.has("1|")));
      const constant = stuck && !val(stuck).eq(q0);
      const eqs = must.filter((c) => c.size && !(c.size === 1 && c.has("1|")));
      const letters = ["a", "b"].filter((l) => eqs.some((c) => degree(c, l) > 0));
      const sol = solve(eqs, letters);
      const at = (l: string) => sol[letters.indexOf(l)];
      need(letters.includes("a"));
      const fixed = letters.reduce((s, l) => put(s, l, rat(at(l))), B);
      if (constant) {
        // 상수인 계수가 0이 아니다: 그 차수의 항이 지워지는 k가 있다.
        need(dA === 1 && letters.includes("b"));
        const kk = rat(val(coef(A, "x", 1)).div(val(stuck!)).neg());
        return res(
          `조건을 만족하는 $a$, $b$는 없다($k=${val(kk)}$이면 $a$, $b$의 값에 관계없이 $x$항이 없어져 차수가 $1$이 될 수 없다).`,
          [eq("a", at("a"))],
          [eq("b", at("b"))],
          [eq("B", fixed), eq("k", kk)],
        );
      }
      if (letters.includes("b"))
        return res(
          `$a=${at("a")}$, $b=${at("b")}$`,
          [eq("a", at("a"))],
          [eq("b", at("b"))],
          [eq("B", fixed)],
        );
      // b가 든 계수가 조건에 없으면 b는 어떤 값이어도 된다.
      return res(`$a=${at("a")}$, $b$는 모든 실수`, [eq("a", at("a"))], [eq("B", fixed)]);
    },
  }),

  /* ── 심화상 · 단답형 (재검토 뒤 더함) ──
   * 새로운 것: 더하고 빼는 부호 여덟 가지를 모두 따져 상수가 되는 식만 고른다. x²의 계수만 보면 남는 식이 있어
   * x의 계수까지 살펴야 하고, 남은 식의 상수를 견주어야 답이 난다. 공개한 유형은 배수(수)를 구하거나
   * (two-coefficients-vanish) 계수를 바꾸어 놓은 합을 센다(six-arrangements). */
  spec<[string, string, string, string]>({
    key: "signs-to-constant",
    format: "단답형",
    difficulty: "심화상",
    title: "부호를 골라 상수가 되는 식",
    ability: "reasoning",
    plan: "여덟 식의 x²의 계수를 먼저 보고, 0인 것 가운데 x의 계수도 0인 식을 골라 상수를 견준다.",
    why: "여덟 경우를 빠짐없이 따지되, 차수가 높은 항부터 조건을 걸어 경우를 줄이는 전략을 스스로 세워야 한다.",
    concepts: [2, 4],
    pre: [SUM, DIFF],
    prompt:
      "네 다항식 $A=@$, $B=@$, $C=@$, $D=@$에 대하여 $A\\pm B\\pm C\\pm D$ 꼴의 여덟 식 가운데 상수인 식을 모두 찾을 때, 그 상수 가운데 가장 큰 값을 구하시오. (단, 복부호는 각각 따로 정한다.)",
    args: [],
    more: {
      domain: "A, B, C는 이차식 표(열 줄)에서 서로 다르게, D는 부호 하나를 골라 상수가 되도록 x², x의 계수를 정하고 상수항은 ±1~6",
      when: "x²의 계수만 0이고 x의 계수는 0이 아닌 식이 없으면 x의 계수를 살피지 않아도 되므로 뺀다. D의 x²의 계수가 0이거나 계수가 9보다 크면 뺀다.",
      branch: "상수가 되는 식이 둘 / 하나",
      load: "계수의 절댓값 9 이하",
      each: () => {
        const T = [
          [1, 3, -2],
          [2, -1, 4],
          [1, -2, 5],
          [3, 1, -1],
          [2, 4, -3],
          [1, -1, -4],
          [2, -3, 1],
          [1, 2, 3],
          [3, -2, 2],
          [2, 1, -5],
          // 위의 식과 x², x의 계수가 같고 상수항만 다른 식: B, C로 함께 고르면 상수가 되는 식이 둘이 된다.
          [1, 3, 4],
          [2, -1, -3],
          [2, -3, -4],
        ];
        const signs = grid([1, -1], [1, -1], [1, -1]);
        return spread(
          grid(T, T, T, signs, nonzero(6)).flatMap(([a, b, c, [e2, e3, e4], d0]) => {
            if (a === b || b === c || a === c) return [];
            const d = [0, 1].map((i) => -e4 * (a[i] + e2 * b[i] + e3 * c[i]));
            if (!d[0] || d.some((v) => Math.abs(v) > 9)) return [];
            return [[q(...a), q(...b), q(...c), q(d[0], d[1], d0)] as [string, string, string, string]];
          }),
          "signs-to-constant",
        );
      },
      test(a, b, c, d) {
        const s = signsToConstant([a, b, c, d]);
        return (
          (!s.good.length && "상수인 식 없음") ||
          (s.flat.length === s.good.length && "x의 계수를 살피지 않아도 됨") ||
          // 상수가 되는 식이 둘인데 두 값이 같으면 «가장 큰 값»이 뜻을 잃는다(마지막 고침 3 — 345).
          (s.good.length > 1 && new Set(s.good.map((t) => t.value)).size < s.good.length && "상수 두 값이 같음") ||
          (idle([a, b, c, d], (v) => String(signsToConstant(v).best)) && "계수 하나를 바꾸어도 답이 같음")
        );
      },
      count: 10,
      // B, C, D의 차례를 바꾼 것은 같은 문항이다. 네 식 가운데 셋이 같으면(이름만 바뀌어도) 나머지 한 식의 상수항만
      // 다른 가까운 짝이다(마지막 고침 7 — 337 · 341, 339 · 343). D의 상수항은 보지 않는다.
      twin: (a, b, c, d) => {
        const four = [a, b, c, p(d).minus(P.num(p(d).at("x", 0).n)).tex];
        return [
          [a, ...[b, c, d].sort()].join("|"),
          ...[0, 1, 2, 3].map((skip) => `셋:${four.filter((_, i) => i !== skip).sort().join("|")}`),
        ];
      },
    },
    make(a, b, c, d) {
      const s = signsToConstant([a, b, c, d]);
      const names = (l: readonly Pattern[]) => l.map((t) => `$${t.name}$`).join(", ");
      return {
        branch: s.good.length > 1 ? "상수가 되는 식이 둘" : "상수가 되는 식이 하나",
        slots: [a, b, c, d],
        answer: `$${s.best}$`,
        steps: [
          `상수이려면 $x^2$의 계수와 $x$의 계수가 모두 $0$이어야 한다. 여덟 식 가운데 $x^2$의 계수가 $0$인 것은 ${names(s.flat)}이다.`,
          `이 가운데 ${names(s.flat.filter((t) => !s.good.includes(t)))}는 $x$의 계수가 $0$이 아니므로 상수가 아니고, 상수인 식은 ${names(s.good)}이다.`,
          `${s.good.map((t) => `$${t.name}=${t.value}$`).join(", ")}이므로 가장 큰 값은 $${s.best}$이다.`,
        ],
      };
    },
    check(slots) {
      const F = slots.map((t) => E(t));
      let best: number | null = null;
      for (const [e2, e3, e4] of grid([1, -1], [1, -1], [1, -1])) {
        const sum = plus(plus(F[0], scale(F[1], e2)), plus(scale(F[2], e3), scale(F[3], e4)));
        if (degree(sum, "x") > 0) continue;
        const v = int(sum);
        best = best === null ? v : Math.max(best, v);
      }
      need(best !== null);
      return res(best!);
    },
  }),

  /* ── 심화상 · 서술형 (재검토 뒤 더함) ──
   * 새로운 것: 두 조건식이 «언제» 다항식 A, B를 정하지 못하는지 따진다. 한 문자를 없애는 식의 계수가 0이 되는
   * 경우와 아닌 경우를 나누어, 없는 까닭(0=0이 아닌 식)까지 보인다. 공개한 유형은 정해지는 A, B를 구하거나
   * (sum-and-difference) 배수의 합으로 나타낼 조건을 계수로 따진다(expressible-parameter). */
  spec<[string, string, number, string]>({
    key: "no-pair-for-k",
    format: "서술형",
    difficulty: "심화상",
    title: "두 조건을 만족하는 다항식이 없을 조건",
    ability: "reasoning",
    plan: "첫째 식에 p를 곱해 둘째 식에서 빼서 A를 없애고, B의 계수가 0인 경우와 아닌 경우로 나눈다.",
    why: "계수가 문자일 때 «나눌 수 있는가»로 경우를 나누고, 0=0이 아닌 식이 나오면 해가 없음을 스스로 판단해야 한다.",
    concepts: [2, 4],
    pre: [SUM, DIFF],
    prompt:
      "두 식 $@=@$, $@A+kB=@$를 모두 만족하는 두 다항식 $A$, $B$가 존재하지 않도록 하는 상수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "F, G는 이차식 표(여덟 줄), p는 2~4, m은 ±1~4",
      when: "G=pF이면 k=pm에서 A, B가 무수히 많으므로 뺀다.",
      branch: "B의 배수 m이 양수 / 음수",
      load: "계수의 절댓값 20 이하",
      each: () => {
        const T = [
          [2, -3, 1],
          [1, 4, -2],
          [3, 1, 5],
          [-1, 2, 3],
          [2, 5, -4],
          [1, -2, -6],
          [4, -1, 2],
          [-2, 3, 1],
        ];
        return spread(
          grid(nonzero(4), T, [2, 3, 4], T).map(
            ([m, f, pp, g]) =>
              [`A${m > 0 ? "+" : "-"}${Math.abs(m) === 1 ? "" : Math.abs(m)}B`, q(...f), pp, q(...g)] as [
                string,
                string,
                number,
                string,
              ],
          ),
          "no-pair-for-k",
        );
      },
      test(lhs, f, pp, g) {
        const H = p(g).minus(p(f).times(pp));
        return (H.zero && "G가 pF") || ([0, 1, 2].some((e) => Math.abs(H.at("x", e).n) > 20) && "계수가 큼");
      },
      // 답 k와 좌변(부호 빼고) 하나에 한 문항이어서 서로 다른 |k|=2, 3, 4, 6, 8, 9, 12, 16 여덟까지다.
      count: 8,
      // 답 k=pm이 같거나(재검토 359 · 361: 좌변이 같고 우변만 다름), B의 부호만 뒤집은 좌변(365 · 366: A-3B와
      // A+3B, 둘째 식이 같음)은 같은 풀이다.
      twin: (lhs, f, pp, g) => [`k:${pp * mOf(lhs)}`, `좌변:${pp}|${Math.abs(mOf(lhs))}`],
    },
    make(lhs, f, pp, g) {
      const m = mOf(lhs);
      const k = pp * m;
      const H = p(g).minus(p(f).times(pp));
      const pF = p(f).times(pp);
      return {
        branch: m > 0 ? "B의 배수 m이 양수" : "B의 배수 m이 음수",
        slots: [lhs, f, String(pp), g],
        answer: `$k=${k}$`,
        steps: [
          `첫째 식을 $${pp}$배 하여 둘째 식에서 빼면 $A$가 없어지고 $B$에 대한 식만 남는다.`,
          [
            `첫째 식의 양변에 $${pp}$를 곱하면 $${pp}A${sgn(k)}B=${pF.tex}$이고, 둘째 식에서 이를 빼면 $(k${sgn(-k)})B=${H.tex}$이다.`,
            `첫째 식에 $${pp}$를 곱한 식을 세웠으나 둘째 식에서 빼어 $B$에 대한 식을 만들지 않았다.`,
            `첫째 식에서 $A=${p(f).tex}${sgn(-m).replace(/1$/, "")}B$로 나타내 둘째 식에 넣어도 $(k${sgn(-k)})B=${H.tex}$를 얻는다.`,
            `첫째 식에 $${pp}$를 곱하지 않고 빼서 $B$의 계수를 $k${sgn(-m)}$로 보았다.`,
          ],
          [
            `$k\\ne ${k}$이면 $k${sgn(-k)}$가 $0$이 아니므로 $(k${sgn(-k)})B=${H.tex}$의 양변을 $k${sgn(-k)}$로 나누어 다항식 $B$가 정해지고, $A=${p(f).tex}${m > 0 ? "-" : "+"}${Math.abs(m) === 1 ? "" : Math.abs(m)}B$도 정해지므로 두 식을 만족하는 $A$, $B$가 있다.`,
            `$k\\ne ${k}$일 때 $B$를 나타냈으나 $A$도 정해짐을 밝히지 않았다.`,
            `$k\\ne ${k}$이면 $B$의 계수가 $0$이 아니므로 양변을 그 수로 나눌 수 있다는 것으로 설명해도 된다. 이때 $B$가 정해지면 첫째 식에서 $A$도 정해짐을 함께 밝힌다.`,
            `$k\\ne ${k}$일 때도 양변을 나눌 수 없다고 보아 어떤 $k$에서도 $A$, $B$가 없다고 하였다.`,
          ],
          [
            `$k=${k}$이면 좌변이 $0$이 되어 $0=${H.tex}$이어야 하는데, 우변은 $0$이 아닌 다항식이므로 두 식을 만족하는 $A$, $B$가 없다.`,
            `$k=${k}$일 때 좌변이 $0$이 됨을 썼으나 우변이 $0$이 아님을 밝히지 않았다.`,
            `$k=${k}$이면 둘째 식의 좌변이 첫째 식의 좌변의 $${pp}$배인데 $${p(g).tex}$는 $${pF.tex}$와 다르므로 모순이라고 설명해도 된다.`,
            `$k=${k}$이면 $A$, $B$가 무수히 많다고 보았다.`,
          ],
          `따라서 구하는 상수는 $k=${k}$이다.`,
        ],
      };
    },
    check([lhs, f, pp, g]) {
      const m = int(coef(E(lhs), "B", 1));
      const P0 = int(pp);
      const H = minus(E(g), scale(E(f), P0));
      need(!same(H, n(0)));
      // 채점 줄마다: B에 대한 식의 우변 · k≠pm에서 B를 나타낸 식 · k=pm에서 0과 같아야 하는 식
      return res(`$k=${P0 * m}$`, [H], [H], [H]);
    },
  }),
];

type Pattern = { name: string; value: number };
/** A±B±C±D 여덟 식 가운데 x²의 계수가 0인 것(flat)과 상수인 것(good), 상수의 가장 큰 값 */
function signsToConstant(slots: readonly string[]) {
  const F = slots.map(p);
  const flat: Pattern[] = [];
  const good: Pattern[] = [];
  for (const [e2, e3, e4] of grid([1, -1], [1, -1], [1, -1])) {
    const s = F[0].plus(F[1].times(e2)).plus(F[2].times(e3)).plus(F[3].times(e4));
    if (s.at("x", 2).n) continue;
    const t = { name: `A${e2 > 0 ? "+" : "-"}B${e3 > 0 ? "+" : "-"}C${e4 > 0 ? "+" : "-"}D`, value: s.at("x", 0).n };
    flat.push(t);
    if (!s.at("x", 1).n) good.push(t);
  }
  const best = good.length ? Math.max(...good.map((t) => t.value)) : NaN;
  return { flat, good, best };
}
/** «A+2B», «A-B» 꼴에서 B의 배수 */
function mOf(lhs: string): number {
  const m = /^A([+-])(\d*)B$/.exec(lhs);
  if (!m) throw new Error(`배수를 읽을 수 없음: ${lhs}`);
  return (m[1] === "+" ? 1 : -1) * (m[2] ? Number(m[2]) : 1);
}
