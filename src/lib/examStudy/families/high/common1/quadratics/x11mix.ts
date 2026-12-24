/**
 * HC10211 이차방정식과 이차함수의 관계 — 통합 유형 시범(2026-12-24).
 *
 * 앞 차시의 판단과 이 차시의 판단을 함께 써야 풀리는 유형만 둔다. 유형마다 머리 주석에 «앞 차시의 무엇이 이 차시의
 * 어느 판단과 맞물리는가»와 «어느 하나를 빼면 왜 답이 달라지거나 정해지지 않는가»를 적는다. 공개한 `q11.ts`와 늘린 판
 * (가지 bank-high-common1-expand-h-20261224 의 `x11.ts` · `x11extra.ts`)과 풀이의 판단이 겹치지 않게 골랐다 — 후보와
 * 기각 까닭은 보고서 `docs/planning/tracks/reports/high-common1-integration-hc10211-20261224.md`에 있다.
 *
 * 뒤 차시의 도구는 쓰지 않는다: 이차함수의 최대 · 최소(HC10212~), 고차방정식(HC10214~), 이차부등식(HC10226).
 * 부등식은 나오지 않는다. 좌표평면의 길이 · 넓이도 묻지 않는다(D-100 ⑶).
 *
 * 흠을 처음부터 막는다(HC10107~HC10109 검토에서 되풀이된 흠):
 * - 발문의 수 하나에 1을 더하거나 사이의 부호 하나를 바꾸면 답이 바뀌어야 한다(`firm`).
 * - 조건 하나를 빼면 답이 달라지거나 정해지지 않아야 한다(`audit`의 «뺀 조건»).
 * - 오답 설명대로 다시 계산하면 그 보기가 나오고, 흔한 오류대로 하면 정답이 나오지 않는다(`audit`).
 * - 서술형의 허용한 다른 풀이는 그 뒤의 모든 기준에서 같은 값에 이른다(`audit`).
 */
import {
  E,
  coef,
  eq,
  isNil,
  minus,
  n,
  need,
  plus,
  put,
  q,
  rat,
  res,
  root,
  scale,
  solve,
  times,
  val,
  type Sum,
} from "../../check";
import { seat } from "../../more";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighExpansion, type HighSpec, type Wrong } from "../../spec";
import { isReal, mul, quadRoots } from "../equations/check";
import { grid, span, spread } from "../grid";
import { L, cf } from "../linear";
import { discT, factorT, group, quadT } from "./kit";

const DISCRIMINANT = "h1-02-08-c1";
const VIETA = "h1-02-09-c1";
const IDENTITY = "h1-01-07-c1";
const REMAINDER = "h1-01-09-c1";
const SQUARE_DIVISOR = "h1-01-10-c2";
const QUADRATIC = "h1-02-06-c1";

/* ── 공용(x09extra.ts와 같은 규칙) ───────────────────────────────────────── */

/** 같은 문항으로 볼 열쇠 가운데 사전 순으로 앞의 것 */
const least = (...keys: string[]) => [...keys].sort()[0];
const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** k개를 고르는 모든 묶음 */
const choose = (vs: readonly number[], k: number): number[][] =>
  k === 0 ? [[]] : vs.flatMap((v, i) => choose(vs.slice(i + 1), k - 1).map((rest) => [v, ...rest]));
/** 수 보기 다섯이 서로 다른 정수이고, 저마다 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는가 */
function close(answer: number, wrongs: readonly number[]) {
  const values = [answer, ...wrongs];
  if (wrongs.length !== 4 || new Set(values).size !== 5) return false;
  if (!values.every(Number.isInteger)) return false;
  return values.every((x, i) => Math.min(...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <= 12);
}
/** 서로 가까운 넷 가운데 정답보다 작은 오답의 수가 `target`에 가장 가까운 넷(정답 번호를 고르게 둔다) */
function fourAt(answer: number, all: readonly Wrong[], target: number): Wrong[] {
  const seen = new Set([answer]);
  const list = all.filter(([v]) => {
    const x = Number(v);
    if (!Number.isInteger(x) || seen.has(x)) return false;
    seen.add(x);
    return true;
  });
  let best: Wrong[] | undefined;
  let gap = Infinity;
  for (const pick of choose(span(0, list.length - 1), 4)) {
    const four = pick.map((i) => list[i]);
    if (!close(answer, four.map(([v]) => Number(v)))) continue;
    const d = Math.abs(four.filter(([v]) => Number(v) < answer).length - target);
    if (d < gap) [best, gap] = [four, d];
  }
  return best ?? list.slice(0, 4);
}
const fine = (answer: number, wrong: readonly Wrong[]) => close(answer, wrong.map(([v]) => Number(v)));
/** 변조 시험과 같은 변조: 수 하나에 1을 더하거나, 사이의 부호 하나를 바꾼다. */
function changed(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) => slot.slice(0, m.index) + String(Number(m[0]) + 1) + slot.slice(m.index! + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) => slot.slice(0, m.index) + (m[0] === "+" ? "-" : "+") + slot.slice(m.index! + 1),
  );
  return [...numbers, ...signs];
}
/** 검산의 답을 견줄 글. 식(Sum)이면 항을 차례대로 적는다(x09extra 의 답은 수뿐이라 `String`으로 됐다). */
function showAnswer(v: string | number | Sum): string {
  if (typeof v !== "object") return String(v);
  return JSON.stringify([...v].map(([k, c]) => `${k}:${c.n}/${c.d}`).sort());
}
/** 발문의 수 하나나 부호 하나를 바꾸어도 검산의 답이 그대로이면 그 수가 답에 닿지 않는다. */
function firm<A extends readonly unknown[]>(s: HighSpec<A>, a: A): string | false {
  const item = s.make(...a);
  const form = item.form ?? 0;
  const text = item.slots.map(String);
  const answer = (slots: string[]) => showAnswer(s.check(slots, form, [], undefined as never).answer);
  let base: string;
  try {
    base = answer(text);
  } catch (e) {
    return `검산이 던짐: ${(e as Error).message}`;
  }
  for (const [i, slot] of text.entries())
    for (const t of changed(slot)) {
      let out: string;
      try {
        out = answer(text.map((x, j) => (j === i ? t : x)));
      } catch {
        continue;
      }
      if (out === base) return `변조(${slot} → ${t})에도 답이 같음`;
    }
  return false;
}
/** `spec`에 변조 가드를 더한다(유형의 `audit` 뒤에). */
function guarded<A extends readonly unknown[]>(s: HighSpec<A>): HighSpec {
  const m = s.more!;
  return spec<A>({ ...s, more: { ...m, audit: (...a: A) => m.audit?.(...a) || firm(s, a) } });
}
/** 수치로 견주기 */
const near = (x: number, y: number) => Math.abs(x - y) < 1e-6;
/** 문자 k의 일차식의 글: `2k-3`, `k`, `-k+1`, `5`(k의 계수가 0) */
const kLin = (c: number, d: number, letter = "k") =>
  c === 0 ? `${d}` : `${cf(c)}${letter}${d ? sgn(d) : ""}`;
/** 식 뒤에 이어 붙이는 «+식»(식이 음수로 시작하면 부호만) */
const join = (text: string) => (text.startsWith("-") ? text : `+${text}`);
/** 식 뒤에 이어 붙이는 문자의 항: `+x`, `-x`, `+2k`, 계수 0이면 빈 글 */
const termOf = (c: number, letter: string) =>
  c === 0 ? "" : c === 1 ? `+${letter}` : c === -1 ? `-${letter}` : `${sgn(c)}${letter}`;
/** 상수 c와 문자 k로 된 `c-k`를 a로 나눈 글(a=±1이면 나누지 않는다) */
function overA(c: number, a: number) {
  // a가 음수이면 분자와 분모에 -1을 곱해 분모를 양수로 쓴다.
  const top = a > 0 ? (c ? `${c}-k` : "-k") : `k${sgn(-c)}`;
  return Math.abs(a) === 1 ? top : `\\dfrac{${top}}{${Math.abs(a)}}`;
}

/* ═══ 1. 응용 · 단답형: 완전제곱식으로 나눈 나머지가 정하는 교점 ═══════════════
 * 앞 차시: HC10110 «이차식을 이차식 (x-p)²으로 나눈 몫은 상수» · HC10109 «일차식으로 나눈 나머지는 함숫값» ·
 * HC10209 «두 근의 곱». 이 차시: 직선 y=R(x)+k(R은 나머지)와의 교점은 f(x)=R(x)+k의 실근이고, 그 방정식은
 * a(x-p)²=k로 줄어든다 — 서로 다른 두 점에서 만나려면 k/a>0이다.
 * 뺀 조건: x-r로 나눈 나머지를 빼면 a가 정해지지 않아 k가 정해지지 않는다. (x-p)²의 나머지를 빼면 f를 모른다.
 * 두 x좌표의 곱을 빼면 k가 정해지지 않는다. «서로 다른 두 점에서 만난다»는 두 x좌표를 말하려고 둔 전제이고 답을
 * 고르지 않는다(보고서 §5 — 이 유형만 그렇다).
 * 처음에는 직선을 y=ux+k로 따로 주었으나 두 근의 곱이 상수항에만 닿아 기울기가 답에 닿지 않았다(변조 시험이 잡았다).
 * 공개 · 늘린 판과 다른 점: remainder-from-line-intersections는 교점에서 나머지를 구하는 거꾸로의 길이고, 이 유형은
 * 완전제곱식의 나머지를 뺀 차가 a(x-p)²이라는 판단으로 교점의 방정식을 세운다. */
type Sq = [p: number, u: number, v: number, r: number, a: number, m: number];
const sqW = ([p, u, v, r, a]: Sq) => a * (r - p) ** 2 + u * r + v;
const sqK = ([p, , , , a, m]: Sq) => a * (p * p - m);
const squareRemainder = guarded<Sq>({
  key: "line-meeting-from-a-square-remainder",
  format: "단답형",
  difficulty: "응용",
  title: "완전제곱식으로 나눈 나머지에 상수를 더한 직선이 만나는 두 점",
  ability: "reasoning",
  plan: "몫이 상수임을 써서 $f(x)=a(x-p)^2+R(x)$로 놓고 $a$를 함숫값으로 정한 뒤, 교점의 방정식 $a(x-p)^2-k=0$의 두 근의 곱으로 $k$를 구한다.",
  why: "이차식을 이차식으로 나눈 몫이 상수라는 것과 나머지의 함숫값을 이어 $f(x)$를 정하고, 교점의 $x$좌표를 두 식을 같게 놓은 방정식의 실근으로 읽어 서로 다른 두 점에서 만나는지까지 확인해야 한다.",
  concepts: [2, 3],
  pre: [SQUARE_DIVISOR, REMAINDER, VIETA],
  prompt:
    "이차식 $f(x)$를 $(x@)^2$으로 나누었을 때의 나머지를 $R(x)$라 하면 $R(x)=@$이고, $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이다. 직선 $y=R(x)+k$가 이차함수 $y=f(x)$의 그래프와 서로 다른 두 점에서 만나고, 두 점의 $x$좌표의 곱이 $@$일 때, 상수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain: "p는 -2 · 1 · 2, 나머지 R(x)=ux+v의 u는 -2 · 1 · 2 · 3, v는 -3 · -1 · 0 · 2, x-r의 r은 -1 · 0 · 3(p 아님), 몫 a는 ±1~3, 두 x좌표의 곱 m은 -3 · -2 · 1 · 2",
    when: "m<p²이어야 서로 다른 두 점에서 만난다. 몫 a를 정하는 x-r로 나눈 나머지는 a의 값까지 정해야 하므로 r≠p이다.",
    branch: "몫이 양수 / 음수 × 두 x좌표의 곱이 양수 / 음수(판단이 같은 한 묶음)",
    load: "나머지 f(r)의 절댓값 30 이하, 답의 절댓값 30 이하",
    each: () =>
      spread(
        grid([-2, 1, 2], [-2, 1, 2, 3], [-3, -1, 0, 2], [-1, 0, 3], [-3, -2, -1, 1, 2, 3], [-3, -2, 1, 2]).filter(
          // r의 값(-1 · 0 · 3)은 p의 값(-2 · 1 · 2)과 겹치지 않아 r≠p는 따로 거르지 않는다.
          ([p, , , , , m]) => m < p * p,
        ),
        "line-meeting-from-a-square-remainder",
      ) as Sq[],
    test(...g) {
      const [, u, v, r] = g;
      if (u * r + v === 0) return "R(r)이 0";
      if (Math.abs(sqW(g)) > 30) return "나머지가 큼";
      if (Math.abs(sqK(g)) > 30) return "답이 큼";
      return false;
    },
    audit(...g) {
      const [p, u, v, r, a, m] = g;
      const k = sqK(g);
      // 다른 길: f(x)=ax²+Bx+C로 놓고 나머지의 두 계수와 함숫값을 견주어 다시 정한다.
      const [B, C] = [u - 2 * a * p, a * p * p + v];
      if (a * r * r + B * r + C !== sqW(g)) return "f(r)가 나머지와 다름";
      // 교점의 방정식 ax²+(B-u)x+C-v-k=0의 두 근을 수치로 구해 곱과 서로 다름을 견준다.
      const D = (B - u) ** 2 - 4 * a * (C - v - k);
      if (D <= 0) return "서로 다른 두 점에서 만나지 않음";
      const z = (-(B - u) + Math.sqrt(D)) / (2 * a);
      const w = (-(B - u) - Math.sqrt(D)) / (2 * a);
      if (!near(z * w, m)) return "두 근의 곱이 다름";
      // 뺀 조건: 몫 a를 모르면(a를 바꾸면) k가 바뀐다.
      if ((a + 1) * (p * p - m) === k) return "몫을 몰라도 k가 같음";
      // 흔한 오류: 나머지를 f(r) 대신 f(-r)로 본 a, 두 근의 곱의 부호를 바꾼 k, 몫을 1로 본 k는 정답이 아니다.
      if (r + p !== 0) {
        const aWrong = (sqW(g) - u * -r - v) / (r + p) ** 2;
        if (near(aWrong * (p * p - m), k)) return "f(-r) 오류도 정답";
      }
      if (a * (p * p + m) === k) return "곱의 부호 오류도 정답";
      if (p * p - m === k) return "몫을 1로 본 오류도 정답";
      return false;
    },
    count: 5,
    // 교점의 방정식 a(x-p)²=k가 같으면(나머지 · 곱만 바꾼 것) 한 문항으로 센다. x를 -x로 바꾼 짝도 같다.
    twin: (p, _u, _v, _r, a) => least(`${p}|${a}`, `${-p}|${a}`),
  },
  make(...g) {
    const [p, u, v, r, a, m] = g;
    const w = sqW(g);
    const k = sqK(g);
    const R = P.coef([u, v]).tex;
    const sq = `(x${sgn(-p)})^2`;
    const C = a * p * p;
    const diff = `${P.coef([a, -2 * a * p, C]).tex}-k`;
    const prod = overA(C, a);
    return {
      branch: `${a > 0 ? "몫이 양수" : "몫이 음수"} · ${m > 0 ? "곱이 양수" : "곱이 음수"}`,
      slots: [sgn(-p), R, L(r), w, m],
      answer: `$${k}$`,
      steps: [
        `$f(x)$와 $${sq}$은 모두 이차식이므로 $f(x)$를 $${sq}$으로 나누었을 때의 몫은 상수이다. 그 몫을 $a$라 하면 $f(x)=a${sq}+R(x)=a${sq}${join(R)}$이다.`,
        `$f(x)$를 $${L(r)}$로 나누었을 때의 나머지는 $f(${r})$이므로 $f(${r})=${cf((r - p) ** 2)}a${sgn(u * r + v)}=${w}$에서 $a=${a}$이다.`,
        `직선 $y=R(x)+k$와 만나는 점의 $x$좌표는 방정식 $f(x)=R(x)+k$, 곧 $${cf(a)}${sq}=k$의 실근이다. 정리하면 $${diff}=0$이므로 두 근의 곱은 $${prod}$이다.`,
        `$${prod}=${m}$에서 $k=${k}$이다.`,
        `이때 방정식은 $${cf(a)}${sq}=${k}$, 곧 $${sq}=${p * p - m}$이고 $${p * p - m}>0$이므로 서로 다른 두 실근을 가진다. 따라서 직선과 그래프는 서로 다른 두 점에서 만나고, 구하는 값은 $${k}$이다.`,
      ],
    };
  },
  check([ps, R, D, W, M]) {
    const p = -Number(ps);
    const r = root(D);
    // 몫 a(상수)와 나머지로 f를 세우고, x=r의 함숫값으로 a를 정한다.
    const sq = times(minus(E("x"), n(p)), minus(E("x"), n(p)));
    const F = plus(times(E("a"), sq), E(R));
    const [a] = solve([minus(put(F, "x", r), n(Number(W)))], ["a"]);
    const f = put(F, "a", rat(a));
    need(!isNil(coef(f, "x", 2)), "이차식이 아님");
    // 교점의 방정식 f(x)-(R(x)+k)=0의 두 근의 곱이 M이 되는 k
    const d = minus(f, plus(E(R), E("k")));
    const lead = coef(d, "x", 2);
    const [k] = solve([minus(coef(d, "x", 0), times(lead, n(Number(M))))], ["k"]);
    const [z, w] = quadRoots(put(d, "k", rat(k)));
    need(isReal(z) && !isNil(minus(z, w)), "서로 다른 두 점에서 만나지 않음");
    return res(rat(k), eq("a", rat(a)));
  },
});

/* ═══ 2. 응용 · 객관식: 기울기와 y절편을 하나씩 잘못 본 두 풀이 ═══════════════════
 * 앞 차시: HC10206 · HC10209 «계수를 잘못 보고 푼 두 결과에서 바른 계수를 읽는다(근의 합 · 곱)». 이 차시: 교점의
 * x좌표는 x²+(b-m)x+(c-n)=0의 실근이므로, 기울기 m을 잘못 본 풀이는 상수항 c-n을, y절편 n을 잘못 본 풀이는 일차항의
 * 계수 b-m을 바르게 쓴다 — 무엇을 잘못 보면 교점의 방정식의 어느 계수가 바뀌는지가 이 차시의 판단이다.
 * 뺀 조건: 한 사람의 결과를 빼면 m이나 n이 정해지지 않는다. 이차함수의 식을 빼면 b, c를 몰라 m+n이 정해지지 않는다. */
type Mis = [b: number, c: number, p1: number, p2: number, q1: number, q2: number];
const misMN = ([b, c, p1, p2, q1, q2]: Mis) => [b + q1 + q2, c - p1 * p2] as const;
/** 잘못마다 [설명, m, n] — 설명은 발문의 수로 쓴다(이차함수의 계수를 문자 b, c로 부르지 않는다). */
function misWays([b, c, p1, p2, q1, q2]: Mis): [string, number, number][] {
  const [S, T, A, B] = [q1 + q2, p1 * p2, p1 + p2, q1 * q2];
  const [lin, con] = [`$${b}-m$`, `$${c}-n$`];
  return [
    ["갑의 결과에서 일차항의 계수를, 을의 결과에서 상수항을 읽어 $m$, $n$을 구하였다.", b + A, c - B],
    [`을이 얻은 두 근의 합을 일차항의 계수 ${lin}와 같다고 보아 $m$을 구하였다.`, b - S, c - T],
    ["이차함수의 일차항과 상수항을 빠뜨리고 $x^2-mx-n=0$의 두 근으로 보아 $m$, $n$을 구하였다.", S, -T],
    [`갑이 얻은 두 근의 곱을 상수항 ${con}의 부호를 바꾼 값으로 보아 $n$을 구하였다.`, b + S, c + T],
    ["갑의 결과에서 두 근의 합과 곱을 모두 읽어 $m$, $n$을 구하였다.", b + A, c - T],
    ["을의 결과에서 두 근의 합과 곱을 모두 읽어 $m$, $n$을 구하였다.", b + S, c - B],
  ];
}
function misWrong(g: Mis): Wrong[] {
  const [m, n0] = misMN(g);
  const all = misWays(g).map(
    ([why, mm, nn]): Wrong => [mm + nn, `${why} 이때 $m=${mm}$, $n=${nn}$이므로 $m+n=${mm + nn}$이다.`],
  );
  return fourAt(m + n0, all, seat(g));
}
const misread = guarded<Mis>({
  key: "misread-slope-and-intercept-of-a-line",
  format: "객관식",
  difficulty: "응용",
  title: "기울기와 y절편을 하나씩 잘못 보고 구한 교점에서 되찾는 직선",
  ability: "reasoning",
  plan: "교점의 $x$좌표가 $x^2+(b-m)x+c-n=0$의 실근임을 쓰고, 기울기를 잘못 본 풀이에서는 상수항을, $y$절편을 잘못 본 풀이에서는 일차항의 계수를 읽는다.",
  why: "직선의 기울기와 $y$절편이 교점의 방정식의 어느 계수에 들어가는지를 가려야 두 풀이에서 바른 계수를 하나씩 읽을 수 있다.",
  concepts: [2, 3],
  pre: [VIETA, QUADRATIC],
  prompt:
    "이차함수 $y=@$의 그래프와 직선 $y=mx+n$이 만나는 점의 $x$좌표를 구하려고 한다. 갑은 $m$만 잘못 보고 풀어 $x$좌표를 $@$, $@$로 얻었고, 을은 $n$만 잘못 보고 풀어 $x$좌표를 $@$, $@$로 얻었다. $m+n$의 값은? (단, $m$, $n$은 상수이다.)",
  args: [],
  more: {
    domain: "이차함수 x²+bx+c(b는 ±1~3, c는 ±1~4), 갑의 두 근 p1<p2와 을의 두 근 q1<q2는 -4~5의 정수",
    when: "잘못 본 값이 바른 값과 달라야 하므로 p1+p2≠q1+q2, p1p2≠q1q2이다. 바른 직선과 그래프는 서로 다른 두 점에서 만난다(판별식이 양수). n은 0이 아니다.",
    branch: "바른 교점의 x좌표가 정수 / 무리수 × 바른 두 근의 곱이 양수 / 음수(판단이 같은 한 묶음)",
    load: "보기의 절댓값 40 이하, 보기 사이의 간격 12 이하",
    each: () =>
      spread(
        grid([-3, -1, 2], [-4, -2, 1, 3], span(-3, 4), span(-3, 4), span(-3, 4), span(-3, 4)).filter(
          ([, , p1, p2, q1, q2]) => p1 < p2 && q1 < q2 && p1 + p2 !== q1 + q2 && p1 * p2 !== q1 * q2,
        ),
        "misread-slope-and-intercept-of-a-line",
      ) as Mis[],
    test(...g) {
      const [, , p1, p2, q1, q2] = g;
      const [m, n0] = misMN(g);
      const [S, T] = [q1 + q2, p1 * p2];
      if (S * S - 4 * T <= 0) return "바른 직선과 두 점에서 만나지 않음";
      if (n0 === 0 || m === 0) return "기울기나 y절편이 0";
      if (Math.abs(m + n0) > 40) return "답이 큼";
      const wrong = misWrong(g);
      if (wrong.length !== 4 || !fine(m + n0, wrong)) return "보기가 넷이 아니거나 동떨어짐";
      return false;
    },
    audit(...g) {
      const [b, c, p1, p2, q1, q2] = g;
      const [m, n0] = misMN(g);
      // 다른 길: 갑의 방정식 x²+(b-m')x+(c-n)=0과 을의 방정식 x²+(b-m)x+(c-n')=0을 두 근으로 다시 세워 견준다.
      const gap = (x: number) => (x - p1) * (x - p2);
      const eul = (x: number) => (x - q1) * (x - q2);
      // 갑의 상수항 c-n = (0에서의 값), 을의 일차항의 계수 b-m = eul(1) - eul(0) - 1
      if (c - n0 !== gap(0) || b - m !== eul(1) - eul(0) - 1) return "바른 계수를 다시 읽은 값이 다름";
      // 오답 설명대로 계산한 값이 그 보기인가
      for (const [v, why] of misWrong(g)) {
        const way = misWays(g).find(([w]) => why.startsWith(w));
        if (!way || way[1] + way[2] !== Number(v)) return `오답 설명과 값이 다름: ${why}`;
      }
      // 뺀 조건: 갑의 결과가 없으면 n을, 을의 결과가 없으면 m을 모른다 — 다른 근으로 바꾸면 답이 바뀐다.
      if (b + q1 + q2 + c - (p1 + 1) * p2 === m + n0) return "갑의 결과를 바꾸어도 답이 같음";
      return false;
    },
    count: 5,
    // 바른 직선이 같으면 같은 문항이다(두 사람의 근만 바꾼 것).
    twin: (b, c, p1, p2, q1, q2) => `${b}|${c}|${q1 + q2}|${p1 * p2}`,
  },
  make(...g) {
    const [b, c, p1, p2, q1, q2] = g;
    const [m, n0] = misMN(g);
    const [S, T] = [q1 + q2, p1 * p2];
    const D = S * S - 4 * T;
    const cn = `${c}-n`;
    return {
      branch: `${isSquare(D) ? "바른 x좌표가 정수" : "바른 x좌표가 무리수"} · ${T > 0 ? "곱이 양수" : "곱이 음수"}`,
      slots: [quadT([1, b, c]), p1, p2, q1, q2],
      answer: `$${m + n0}$`,
      steps: [
        `교점의 $x$좌표는 방정식 $${quadT([1, b, c])}=mx+n$, 곧 $x^2+(${b}-m)x${c > 0 ? "+" : ""}${cn}=0$의 실근이다. 직선의 기울기 $m$은 일차항의 계수에만, $y$절편 $n$은 상수항에만 들어 있다.`,
        `갑은 $m$만 잘못 보았으므로 상수항은 바르다. 갑이 얻은 두 근 $${p1}$, $${p2}$의 곱은 $${T}$이므로 $${cn}=${T}$에서 $n=${n0}$이다.`,
        `을은 $n$만 잘못 보았으므로 일차항의 계수는 바르다. 을이 얻은 두 근 $${q1}$, $${q2}$의 합은 $${S}$이므로 $-(${b}-m)=${S}$에서 $m=${m}$이다.`,
        `이때 교점의 방정식은 $${quadT([1, -S, T])}=0$이고 판별식은 $${discT([1, -S, T])}>0$이므로 직선은 그래프와 서로 다른 두 점에서 만난다.`,
        `따라서 $m+n=${m}${sgn(n0)}=${m + n0}$이다.`,
      ],
      wrong: misWrong(g),
    };
  },
  check([f, a1, a2, b1, b2]) {
    const F = E(f);
    const [b, c] = [coef(F, "x", 1), coef(F, "x", 0)];
    const [P1, P2, Q1, Q2] = [a1, a2, b1, b2].map(Number);
    // 교점의 방정식 x²+(b-m)x+(c-n)=0 — 갑(기울기를 잘못 봄)은 상수항 c-n을, 을(y절편을 잘못 봄)은 일차항 b-m을 바르게 썼다.
    const [m] = solve([plus(minus(b, E("m")), n(Q1 + Q2))], ["m"]);
    const [k] = solve([minus(minus(c, E("n")), n(P1 * P2))], ["n"]);
    // 바른 직선과 두 점에서 만나는가
    const [z, w] = quadRoots(minus(F, plus(times(rat(m), E("x")), rat(k))));
    need(isReal(z) && !isNil(minus(z, w)), "두 점에서 만나지 않음");
    return res(plus(rat(m), rat(k)), [eq("n", rat(k)), eq("m", rat(m))]);
  },
});

/* ═══ 3. 심화하 · 단답형: x²의 계수에 문자가 있는 함수의 그래프와 x축 ═══════════════
 * 앞 차시: HC10206 «x²의 계수가 0이 되는 값에서는 이차방정식이 아니다» · HC10208 «중근 ⇔ 판별식 0».
 * 이 차시: «그래프가 x축과 오직 한 점에서 만난다»는 이차함수이면 중근, 일차함수이면 기울기가 0이 아닌 직선이다.
 * «x축에 접한다»이면 일차함수의 그래프(x축과 비스듬히 만나는 직선)는 빠진다. 일차식의 계수까지 0이면 상수함수가 되어
 * 그 값(판별식의 근이기도 하다)을 빼야 한다.
 * 뺀 조건: «함수»를 «이차함수»로 바꾸면(일차함수인 경우를 빼면) 오직 한 점의 답이 바뀐다. 판별식의 조건을 빼면 답이
 * 정해지지 않는다.
 * 공개 · 늘린 판과 다른 점: constant-touching-x-axis · judge-position-with-x-axis · integer-k-when-square-cancels는 이차함수로
 * 주어져 판별식만 쓴다. 이 유형은 x²의 계수가 0인 경우를 그래프의 뜻으로 가르는 판단이 중심이다. */
type Fn = [s: number, al: number, be: number, ga: number, de: number, form: number];
/** 판별식 D(k)=A k² + B k + C (함수 y=(k-s)x²+(αk+β)x+(γk+δ)의 x에 대한 판별식을 k로 정리한 것) */
const fnD = ([s, al, be, ga, de]: Fn) =>
  [al * al - 4 * ga, 2 * al * be - 4 * de + 4 * s * ga, be * be + 4 * s * de] as const;
type FnKind = "line" | "touch" | "const";
/** 답과 갈래. D(k)=0의 두 근의 합 Σ는 근과 계수의 관계로 구한다(두 근이 무리수여도 된다). */
function fnAnswer(g: Fn): { value: number; kind: FnKind; sum: number } {
  const [s, al, be, , , form] = g;
  const [A, B] = fnD(g);
  const sum = -B / A;
  if (al * s + be === 0) return { value: sum - s, kind: "const", sum };
  return form === 0 ? { value: s + sum, kind: "line", sum } : { value: sum, kind: "touch", sum };
}
/**
 * 발문의 세 자리 `(k@)x^2@x@`: x²의 계수의 상수, 일차항의 계수(부호를 붙여), 상수항(부호를 붙여).
 * 일차항 전체의 부호는 x를 -x로 바꾼 짝이어서 답이 같다(같은 문항) — 자리 앞에 두어 «사이의 부호»로 읽히지 않게 한다.
 */
const fnSlots = ([s, al, be, ga, de]: Fn) => [sgn(-s), `+(${kLin(al, be)})`, ga ? join(kLin(ga, de)) : sgn(de)];
/** y=(k-s)x²+(αk+β)x+(γk+δ)의 글 */
const fnText = (g: Fn) => {
  const [h, m, t] = fnSlots(g);
  return `(k${h})x^2${m}x${t}`;
};
/** k에 대한 x의 판별식의 수치 근 */
function fnRoots(g: Fn): number[] {
  const [A, B, C] = fnD(g);
  const d = B * B - 4 * A * C;
  return d > 0 ? [(-B - Math.sqrt(d)) / (2 * A), (-B + Math.sqrt(d)) / (2 * A)] : [];
}
const fnShape = guarded<Fn>({
  key: "graph-meeting-x-axis-when-the-leading-term-can-vanish",
  format: "단답형",
  difficulty: "심화하",
  title: "x²의 계수에 문자가 있는 함수의 그래프가 x축과 한 점에서 만날 조건",
  ability: "reasoning",
  plan: "$x^2$의 계수가 $0$인 경우의 그래프(직선 또는 상수함수)를 먼저 가르고, 이차함수인 경우에는 판별식이 $0$인 $k$의 값의 합을 근과 계수의 관계로 구한다.",
  why: "«오직 한 점에서 만난다»와 «접한다»를 그래프의 뜻으로 읽어 일차함수 · 상수함수인 경우를 넣거나 빼야 하고, 판별식이 $0$인 $k$ 가운데 이차함수가 아닌 값을 걸러야 한다.",
  concepts: [1],
  pre: [QUADRATIC, DISCRIMINANT, VIETA],
  prompt: [
    "함수 $y=(k@)x^2@x@$의 그래프가 $x$축과 오직 한 점에서 만나도록 하는 모든 실수 $k$의 값의 합을 구하시오.",
    "함수 $y=(k@)x^2@x@$의 그래프가 $x$축에 접하도록 하는 모든 실수 $k$의 값의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "y=(k-s)x²+(αk+β)x+(γk+δ): s는 -2 · -1 · 1 · 2 · 3, α는 -1 · 1 · 2, β와 δ는 ±1~3, γ는 -1 · 0 · 1 · 2, 발문은 «오직 한 점» · «접한다»",
    when: "판별식 D(k)가 k의 이차식이고 D(k)=0이 서로 다른 두 실근을 가지며 두 근의 합이 정수이다. k=s에서 일차식의 계수까지 0이면 상수함수이고 그 값은 0이 아니다(그때 D(s)=0이어서 그 근을 뺀다). s는 0이 아니다(일차함수인 경우를 빠뜨린 답과 갈리도록).",
    branch: "오직 한 점 · 일차함수도 답 / 접한다 · 일차함수는 빠짐 / 일차식의 계수도 0이 되어 상수함수",
    load: "답의 절댓값 20 이하, 판별식의 계수의 절댓값 60 이하",
    each: () =>
      spread(
        grid([-2, -1, 1, 2, 3], [-1, 1, 2], [-3, -2, -1, 1, 2, 3], [-1, 0, 1, 2], [-3, -2, -1, 1, 2, 3], [0, 1]),
        "graph-meeting-x-axis-when-the-leading-term-can-vanish",
      ) as Fn[],
    test(...g) {
      const [s, al, be, ga, de, form] = g;
      const [A, B, C] = fnD(g);
      if (A === 0) return "판별식이 k의 이차식이 아님";
      if (B * B - 4 * A * C <= 0) return "판별식이 0인 k가 서로 다른 둘이 아님";
      if ([A, B, C].some((x) => Math.abs(x) > 60)) return "판별식의 계수가 큼";
      const { value, kind } = fnAnswer(g);
      if (!Number.isInteger(value)) return "답이 정수가 아님";
      if (kind === "const" && ga * s + de === 0) return "상수함수가 0";
      if (kind === "const" && form === 1) return "상수함수 갈래는 «오직 한 점»으로만";
      if (Math.abs(value) > 20) return "답이 큼";
      if (al * s + be !== 0 && Math.abs(al * s + be) > 9) return "일차함수의 기울기가 큼";
      return false;
    },
    audit(...g) {
      const [s, al, be, ga, de, form] = g;
      const { value, kind, sum } = fnAnswer(g);
      // 다른 길: 판별식이 0인 k를 수치로 구하고, 그 k와 k=s마다 함수를 직접 만들어 x축과 만나는 모양을 본다.
      const shape = (k: number) => {
        const [a, b, c] = [k - s, al * k + be, ga * k + de];
        if (Math.abs(a) < 1e-9) return Math.abs(b) > 1e-9 ? "cross" : Math.abs(c) > 1e-9 ? "none" : "all";
        const d = b * b - 4 * a * c;
        return Math.abs(d) < 1e-6 ? "touch" : d > 0 ? "two" : "none";
      };
      const good = [...fnRoots(g), s].filter((k, i, all) => {
        if (all.findIndex((x) => near(x, k)) !== i) return false;
        const m = shape(k);
        return form === 0 ? m === "touch" || m === "cross" : m === "touch";
      });
      if (!near(good.reduce((x, y) => x + y, 0), value)) return "직접 고른 k의 합이 다름";
      // 뺀 조건과 흔한 오류: 일차함수인 경우를 빠뜨리거나(«오직 한 점») 넣거나(«접한다»), 상수함수인 k를 빼지 않으면 답이 바뀐다.
      if (kind === "line" && near(sum, value)) return "일차함수를 빼도 답이 같음";
      if (kind === "touch" && near(sum + s, value)) return "일차함수를 넣어도 답이 같음";
      if (kind === "const" && near(sum, value)) return "상수함수를 빼지 않아도 답이 같음";
      return false;
    },
    count: 5,
    // x를 -x로 바꾸면 일차식의 계수만 부호가 바뀌고 답은 같다.
    twin: (s, al, be, ga, de, form) =>
      least(`${s}|${al}|${be}|${ga}|${de}|${form}`, `${s}|${-al}|${-be}|${ga}|${de}|${form}`),
  },
  make(...g) {
    const [s, al, be, ga, de, form] = g;
    const [A, B, C] = fnD(g);
    const { value, kind, sum } = fnAnswer(g);
    const lineB = al * s + be;
    const lineC = ga * s + de;
    const meet = form === 0 ? "$x$축과 오직 한 점에서 만나" : "$x$축에 접하";
    const first =
      kind === "const"
        ? `$k=${s}$이면 주어진 함수는 $y=${lineC}$인 상수함수이고, 그 그래프는 $x$축과 만나지 않는다.`
        : form === 0
          ? `$k=${s}$이면 주어진 함수는 $y=${P.coef([lineB, lineC]).tex}$인 일차함수이다. 그 그래프는 기울기가 $0$이 아닌 직선이므로 $x$축과 오직 한 점에서 만난다. 따라서 $k=${s}$는 조건을 만족시킨다.`
          : `$k=${s}$이면 주어진 함수는 $y=${P.coef([lineB, lineC]).tex}$인 일차함수이다. 그 그래프는 기울기가 $0$이 아닌 직선이어서 $x$축과 한 점에서 만나지만 접하지는 않는다. 따라서 $k=${s}$는 조건을 만족시키지 않는다.`;
    const Dk = P.coef([A, B, C], "k").tex;
    const sumT = Math.abs(A) === 1 ? `${sum}` : `${sum < 0 ? "-" : ""}\\dfrac{${Math.abs(B)}}{${Math.abs(A)}}=${sum}`;
    const fourth =
      kind === "const"
        ? `$k=${s}$를 넣으면 $D=0$이므로 $k=${s}$는 이 방정식의 한 근이다. 그런데 $k=${s}$이면 $x^2$의 계수가 $0$이어서 이차함수가 아니므로 뺀다(그때의 함수는 앞에서 본 상수함수이다). 따라서 남는 값은 다른 한 근 $${sum}${sgn(-s)}=${value}$이다.`
        : `$k=${s}$를 넣으면 $D=${lineB * lineB}$이므로 두 근 모두 $${s}$가 아니고, 두 값에서 주어진 함수는 이차함수이다.`;
    const last =
      kind === "line"
        ? `따라서 조건을 만족시키는 $k$의 값은 $${s}$와 $D=0$의 두 근이고, 그 합은 $${s}${sgn(sum)}=${value}$이다.`
        : kind === "touch"
          ? `따라서 조건을 만족시키는 $k$의 값은 $D=0$의 두 근이고, 그 합은 $${value}$이다.`
          : `따라서 조건을 만족시키는 $k$의 값은 $${value}$ 하나이고, 구하는 합은 $${value}$이다.`;
    return {
      branch:
        kind === "const" ? "일차식의 계수도 0이 되어 상수함수" : kind === "line" ? "오직 한 점 · 일차함수도 답" : "접한다 · 일차함수는 빠짐",
      form,
      slots: fnSlots(g),
      answer: `$${value}$`,
      steps: [
        first,
        `$k\\neq ${s}$이면 주어진 함수는 이차함수이고, 그래프가 ${meet}려면 이차방정식 $${fnText(g)}=0$이 중근을 가져야 한다.`,
        `판별식을 $D$라 하면 $D=(${kLin(al, be)})^2-4\\times ${group(kLin(1, -s))}\\times ${group(kLin(ga, de))}=${Dk}$이다. $k$에 대한 이차방정식 $${Dk}=0$의 판별식은 $${discT([A, B, C])}>0$이므로 서로 다른 두 실근을 가지고, 근과 계수의 관계에서 두 근의 합은 $${sumT}$이다.`,
        fourth,
        last,
      ],
    };
  },
  check([h, m, t], form) {
    const F = E(`(k${h})x^2${m}x${t}`);
    const [A2, B1, C0] = [coef(F, "x", 2), coef(F, "x", 1), coef(F, "x", 0)];
    const [s] = solve([A2], ["k"]);
    const S = rat(s);
    // 이차함수인 경우: x에 대한 판별식 = 0인 k(근호가 남아도 된다)
    const D = minus(times(B1, B1), scale(times(A2, C0), 4));
    const roots = quadRoots(D, "k");
    need(roots.every(isReal) && !isNil(minus(roots[0], roots[1])), "판별식이 0인 k가 서로 다른 두 실수가 아님");
    const keep = roots.filter((r) => !isNil(minus(r, S)));
    // 일차함수 · 상수함수인 경우: «오직 한 점»이면 기울기가 0이 아닌 직선만 든다.
    if (form === 0 && !isNil(put(B1, "k", S))) keep.push(S);
    need(keep.length > 0, "조건을 만족시키는 k가 없음");
    return res(keep.reduce((x, y) => plus(x, y)));
  },
});

/* ═══ 4. 심화하 · 객관식: 접점의 x좌표가 다른 방정식의 두 근인 두 접선 ═══════════════
 * 앞 차시: HC10209 «두 근을 구하지 않고 합 · 곱으로 대칭식을 구한다». 이 차시: 직선이 x=t에서 접하면 교점의 방정식이
 * 중근 t를 가져 a(x-t)²과 같아지므로 기울기 m=2at+b, y절편 n=c-at²이다(접점이 기울기와 y절편을 정한다).
 * 뺀 조건: 접점의 조건(다른 방정식)을 빼면 접선이 하나로 정해지지 않는다. 접한다는 조건을 빼면 m, n이 t로 정해지지
 * 않는다. 접점의 x좌표가 무리수여서 두 근의 합 · 곱 없이 계산하면 근호가 남는 계산을 해야 한다.
 * 공개 · 늘린 판과 다른 점: tangent-with-given-slope는 기울기에서 접점을 구하는 거꾸로의 길, larger-slope-of-two-tangents는
 * 한 점을 지나는 접선의 기울기, 늘린 판의 touch-points-of-parametric-family는 판별식에서 얻은 k의 방정식에 근과 계수의
 * 관계를 쓴다. 이 유형은 접점 → 접선의 계수를 이어 다른 방정식의 두 근의 대칭식으로 바꾼다. */
type Tan = [a: number, b: number, c: number, S: number, T: number, form: number];
/** 두 근의 거듭제곱의 합 α+β, α²+β², α³+β³ */
const powers = (S: number, T: number) => [S, S * S - 2 * T, S ** 3 - 3 * S * T] as const;
const tanValue = ([a, b, c, S, T, form]: Tan) => {
  const [p1, p2, p3] = powers(S, T);
  return form === 0
    ? 4 * a * a * T + 2 * a * b * p1 + b * b
    : form === 1
      ? 4 * a * a * p2 + 4 * a * b * p1 + 2 * b * b
      : -2 * a * a * p3 - a * b * p2 + 2 * a * c * p1 + 2 * b * c;
};
type Way = [why: string, value: number];
/** 접점 t의 y절편의 글 `c-at^2` */
const cutT = (a: number, c: number, t = "t") =>
  c ? `${c}${a > 0 ? "-" : "+"}${cf(Math.abs(a))}${t}^2` : `${cf(-a)}${t}^2`;
/** `c-n`, c가 0이면 `-n` */
const cMinusN = (c: number) => (c ? `${c}-n` : "-n");
/** 잘못마다 [설명, 그 설명대로 두 근의 합 · 곱에서 다시 계산한 값] */
function tanWays([a, b, c, S, T, form]: Tan): Way[] {
  const [p1, p2, p3] = powers(S, T);
  const half = `접선의 기울기를 $${cf(a)}t${sgn(b)}$로 보았다(전개할 때 $2$를 빠뜨림).`;
  const noB = `접선의 기울기를 $${cf(2 * a)}t$로 보아 일차항의 계수 $${b}$를 빠뜨렸다.`;
  const sumSign = `두 근의 합을 $${-S}$로 읽었다(일차항의 계수의 부호를 바꾸지 않음).`;
  if (form === 0)
    return [
      [half, a * a * T + a * b * p1 + b * b],
      [noB, 4 * a * a * T],
      [sumSign, 4 * a * a * T - 2 * a * b * p1 + b * b],
      [`두 근의 곱을 $${-T}$로 읽었다(상수항의 부호를 바꿈).`, -4 * a * a * T + 2 * a * b * p1 + b * b],
      [`곱을 전개할 때 $\\alpha+\\beta$가 든 항을 빠뜨렸다.`, 4 * a * a * T + b * b],
    ];
  if (form === 1)
    return [
      [half, a * a * p2 + 2 * a * b * p1 + 2 * b * b],
      [noB, 4 * a * a * p2],
      [sumSign, 4 * a * a * p2 - 4 * a * b * p1 + 2 * b * b],
      [`$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2=${S * S}$으로 보아 $-2\\alpha\\beta$를 빠뜨렸다.`, 4 * a * a * S * S + 4 * a * b * p1 + 2 * b * b],
      [`$m_1^2+m_2^2$을 $(m_1+m_2)^2$으로 계산하였다.`, (2 * a * p1 + 2 * b) ** 2],
      [`$m_1^2+m_2^2$을 전개할 때 상수항 $${b * b}$를 한 번만 더하였다.`, 4 * a * a * p2 + 4 * a * b * p1 + b * b],
    ];
  return [
    [`$y$절편을 $${cutT(-a, c)}$로 보아 부호를 반대로 썼다.`, 2 * a * a * p3 + a * b * p2 + 2 * a * c * p1 + 2 * b * c],
    [`$\\alpha^3+\\beta^3$을 $(\\alpha+\\beta)^3=${S ** 3}$으로 보아 $-3\\alpha\\beta(\\alpha+\\beta)$를 빠뜨렸다.`, -2 * a * a * S ** 3 - a * b * p2 + 2 * a * c * p1 + 2 * b * c],
    [`$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2=${S * S}$으로 보아 $-2\\alpha\\beta$를 빠뜨렸다.`, -2 * a * a * p3 - a * b * S * S + 2 * a * c * p1 + 2 * b * c],
    [half, -a * a * p3 - a * b * p2 + a * c * p1 + 2 * b * c],
    [`두 직선의 값을 더할 때 상수 $${b * c}$를 한 번만 더하였다.`, -2 * a * a * p3 - a * b * p2 + 2 * a * c * p1 + b * c],
  ];
}
function tanWrong(g: Tan): Wrong[] {
  const all = tanWays(g).map(([why, v]): Wrong => [v, `${why} 이렇게 하면 $${v}$이다.`]);
  return fourAt(tanValue(g), all, seat(g));
}
/** 접점 두 개(수치) */
const tanPoints = ([, , , S, T]: Tan) => {
  const d = Math.sqrt(S * S - 4 * T);
  return [(S - d) / 2, (S + d) / 2] as const;
};
const TAN_HEAD =
  "이차함수 $y=@$의 그래프에 접하는 직선 가운데, 접점의 $x$좌표가 이차방정식 $@=0$의 근인 직선은 두 개이다.";
const tangentAtRoots = guarded<Tan>({
  key: "tangents-touching-at-roots-of-another-equation",
  format: "객관식",
  difficulty: "심화하",
  title: "접점의 x좌표가 다른 이차방정식의 두 근인 두 접선",
  ability: "reasoning",
  plan: "접점의 $x$좌표 $t$에서 교점의 방정식이 중근을 가지므로 기울기와 $y$절편을 $t$의 식으로 나타내고, 두 접점이 다른 방정식의 두 근임을 써서 두 근의 합과 곱으로 계산한다.",
  why: "접한다는 조건을 «교점의 방정식이 접점의 $x$좌표를 중근으로 갖는다»로 읽어 접선의 계수를 접점으로 나타내야 하고, 접점이 무리수여서 두 근의 합과 곱으로 바꾸어야 한다.",
  concepts: [2],
  pre: [VIETA, DISCRIMINANT],
  prompt: [
    `${TAN_HEAD} 두 직선의 기울기를 각각 $m_1$, $m_2$라 할 때, $m_1m_2$의 값은?`,
    `${TAN_HEAD} 두 직선의 기울기를 각각 $m_1$, $m_2$라 할 때, $m_1^2+m_2^2$의 값은?`,
    `${TAN_HEAD} 두 직선을 $y=m_1x+n_1$, $y=m_2x+n_2$라 할 때, $m_1n_1+m_2n_2$의 값은?`,
  ],
  args: [],
  more: {
    domain: "이차함수 ax²+bx+c(a는 1 · -1 · 2, b는 ±1~3, c는 -3 · -1 · 1 · 2 · 4), 접점의 방정식 x²-Sx+T=0(S는 ±1~3, T는 -3~2, 0 아님), 묻는 것은 m₁m₂ · m₁²+m₂² · m₁n₁+m₂n₂",
    when: "S²-4T>0이고 제곱수가 아니다(접점이 서로 다른 두 무리수 — 두 근을 구해 대입하면 근호가 남는다).",
    branch: "기울기의 곱 / 기울기의 제곱의 합 / 기울기와 y절편의 곱의 합",
    load: "답의 절댓값 60 이하, 보기 사이의 간격 12 이하",
    // 기울기만 묻는 둘(m₁m₂ · m₁²+m₂²)에서는 상수항이 답에 닿지 않으므로 상수항이 없는 이차함수로 낸다.
    each: () =>
      spread(
        [
          ...grid([1, -1, 2], [-3, -2, -1, 1, 2, 3], [0], [-3, -2, -1, 1, 2, 3], [-3, -2, -1, 1, 2], [0, 1]),
          ...grid([1, -1, 2], [-3, -2, -1, 1, 2, 3], [-3, -1, 1, 2, 4], [-3, -2, -1, 1, 2, 3], [-3, -2, -1, 1, 2], [2]),
        ].filter(([, , , S, T]) => S * S - 4 * T > 0 && !isSquare(S * S - 4 * T)),
        "tangents-touching-at-roots-of-another-equation",
      ) as Tan[],
    test(...g) {
      const v = tanValue(g);
      if (Math.abs(v) > 60) return "답이 큼";
      const wrong = tanWrong(g);
      if (wrong.length !== 4 || !fine(v, wrong)) return "보기가 넷이 아니거나 동떨어짐";
      return false;
    },
    audit(...g) {
      const [a, b, c, , , form] = g;
      const [t1, t2] = tanPoints(g);
      // 다른 길: 접점마다 접선을 수치로 만들고 교점의 방정식의 판별식이 0인지 본 뒤 묻는 값을 근으로 직접 계산한다.
      const line = (t: number) => [2 * a * t + b, c - a * t * t] as const;
      for (const t of [t1, t2]) {
        const [m, k] = line(t);
        if (!near((b - m) ** 2 - 4 * a * (c - k), 0)) return "접하지 않음";
      }
      const [[m1, n1], [m2, n2]] = [line(t1), line(t2)];
      const direct = [m1 * m2, m1 * m1 + m2 * m2, m1 * n1 + m2 * n2][form];
      if (!near(direct, tanValue(g))) return "직접 계산한 값이 다름";
      // 오답 설명이 가리키는 잘못을 근으로 직접 따라 한 값(기울기 · y절편의 식을 잘못 쓴 셋)이 그 보기인가
      const follow = new Map<string, number>([
        [`접선의 기울기를 $${cf(a)}t${sgn(b)}$로`, [(a * t1 + b) * (a * t2 + b), (a * t1 + b) ** 2 + (a * t2 + b) ** 2, (a * t1 + b) * n1 + (a * t2 + b) * n2][form]],
        [`접선의 기울기를 $${cf(2 * a)}t$로`, [4 * a * a * t1 * t2, 4 * a * a * (t1 * t1 + t2 * t2), NaN][form]],
        [`$y$절편을 $${cutT(-a, c)}$로`, [NaN, NaN, m1 * (c + a * t1 * t1) + m2 * (c + a * t2 * t2)][form]],
      ]);
      for (const [v, why] of tanWrong(g)) {
        for (const [head, value] of follow)
          if (why.startsWith(head) && !near(value, Number(v))) return `오답 설명과 값이 다름: ${why}`;
        if (Number(v) === tanValue(g)) return "오답이 정답과 같음";
      }
      // 뺀 조건: 접점의 방정식을 바꾸면(상수항 +1) 답이 바뀐다.
      if (tanValue([g[0], g[1], g[2], g[3], g[4] + 1, g[5]] as Tan) === tanValue(g)) return "접점의 조건을 바꾸어도 답이 같음";
      return false;
    },
    count: 5,
    // x를 -x로 바꾸면 b, S의 부호가 함께 바뀌고 m₁m₂ · m₁²+m₂²는 그대로, m₁n₁+m₂n₂는 부호만 바뀐다.
    twin: (a, b, c, S, T, form) => least(`${a}|${b}|${c}|${S}|${T}|${form}`, `${a}|${-b}|${c}|${-S}|${T}|${form}`),
  },
  make(...g) {
    const [a, b, c, S, T, form] = g;
    const [p1, p2, p3] = powers(S, T);
    const v = tanValue(g);
    const f = quadT([a, b, c]);
    const mT = `${cf(2 * a)}t${sgn(b)}`;
    const nT = cutT(a, c);
    /** 괄호 앞의 계수: 1은 부호만 */
    const co = (x: number) => (x === 1 ? "+" : x === -1 ? "-" : sgn(x));
    const times2 = (x: number, y: number) =>
      x === 1 ? `+${wrap(y)}` : x === -1 ? `-${wrap(y)}` : `${sgn(x)}\\times ${wrap(y)}`;
    const p2Line = `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${p2}$`;
    const last =
      form === 0
        ? `$m_1m_2=(${cf(2 * a)}\\alpha${sgn(b)})(${cf(2 * a)}\\beta${sgn(b)})=${4 * a * a}\\alpha\\beta${co(2 * a * b)}(\\alpha+\\beta)+${b * b}=${4 * a * a}\\times ${wrap(T)}${times2(2 * a * b, S)}+${b * b}=${v}$이다.`
        : form === 1
          ? `${p2Line}이므로 $m_1^2+m_2^2=(${cf(2 * a)}\\alpha${sgn(b)})^2+(${cf(2 * a)}\\beta${sgn(b)})^2=${4 * a * a}(\\alpha^2+\\beta^2)${co(4 * a * b)}(\\alpha+\\beta)+${2 * b * b}=${4 * a * a}\\times ${wrap(p2)}${times2(4 * a * b, S)}+${2 * b * b}=${v}$이다.`
          : `접점이 $t$인 직선에서 $mn=(${mT})(${nT})=${P.coef([-2 * a * a, -a * b, 2 * a * c, b * c], "t").tex}$이다. ${p2Line}, $\\alpha^3+\\beta^3=(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)=${p3}$이므로 $m_1n_1+m_2n_2=${-2 * a * a}(\\alpha^3+\\beta^3)${co(-a * b)}(\\alpha^2+\\beta^2)${co(2 * a * c)}(\\alpha+\\beta)${sgn(2 * b * c)}=${-2 * a * a}\\times ${wrap(p3)}${times2(-a * b, p2)}${times2(2 * a * c, p1)}${sgn(2 * b * c)}=${v}$이다.`;
    return {
      branch: ["기울기의 곱", "기울기의 제곱의 합", "기울기와 y절편의 곱의 합"][form],
      form,
      slots: [f, quadT([1, -S, T])],
      answer: `$${v}$`,
      steps: [
        `접점의 $x$좌표를 $t$라 하고 접선을 $y=mx+n$이라 하면 방정식 $${f}=mx+n$, 곧 $${cf(a)}x^2+(${b}-m)x${c > 0 ? "+" : ""}${cMinusN(c)}=0$이 중근 $x=t$를 가지므로 이 식은 $${cf(a)}(x-t)^2=${cf(a)}x^2${a > 0 ? "-" : "+"}${cf(Math.abs(2 * a))}tx${a > 0 ? "+" : "-"}${cf(Math.abs(a))}t^2$과 같다.`,
        `계수를 견주면 $${b}-m=${cf(-2 * a)}t$, $${cMinusN(c)}=${cf(a)}t^2$이므로 $m=${mT}$, $n=${nT}$이다.`,
        `접점의 $x$좌표는 방정식 $${quadT([1, -S, T])}=0$의 두 근이고, 판별식이 $${S * S - 4 * T}>0$이므로 서로 다른 두 실근이다. 두 근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=${S}$, $\\alpha\\beta=${T}$이다.`,
        last,
      ],
      wrong: tanWrong(g),
    };
  },
  check([f, g0], form) {
    const F = E(f);
    const a = coef(F, "x", 2);
    const b = coef(F, "x", 1);
    const c = coef(F, "x", 0);
    const roots = quadRoots(E(g0));
    need(roots.every(isReal) && !isNil(minus(roots[0], roots[1])), "접점이 서로 다른 두 실수가 아님");
    // 접점 t에서 접하는 직선: 교점의 방정식 F-(mx+n)이 a(x-t)²이 되도록 m, n을 정하고, 그런지 다시 본다.
    const lines = roots.map((t) => {
      const m = plus(times(scale(a, 2), t), b);
      const k = minus(c, mul(a, mul(t, t)));
      const d = minus(F, plus(times(m, E("x")), k));
      const gap = minus(E("x"), t);
      need(isNil(minus(d, mul(a, mul(gap, gap)))), "접하지 않음");
      return [m, k] as const;
    });
    const [[m1, n1], [m2, n2]] = lines;
    const value = [mul(m1, m2), plus(mul(m1, m1), mul(m2, m2)), plus(mul(m1, n1), mul(m2, n2))][form];
    return res(value, [eq("\\alpha+\\beta", plus(roots[0], roots[1])), eq("\\alpha\\beta", mul(roots[0], roots[1]))]);
  },
});

/* ═══ 5. 심화중 · 단답형: x축 위의 한 점에서 만나는 두 그래프의 다른 교점 ═══════════════
 * 앞 차시: HC10206 «공통인 근: 이차항을 없애도록 두 식을 결합하여 (k-k₀)(x-α)=0으로 만들고, k=k₀(두 식이 같은 꼴)을
 * 따로 본다». 이 차시: 두 그래프가 x축 위에서 만난다 ⇔ f(x)=0, g(x)=0의 공통인 실근, 두 그래프의 교점 ⇔ f(x)-g(x)=0의
 * 실근. k=k₀이면 g=2f여서 그래프가 만나는 점은 f의 x절편뿐인데 f(x)=0이 실근을 갖지 않으므로 뺀다.
 * 뺀 조건: «x축 위에서 만난다»를 빼면 k가 정해지지 않는다. k=k₀를 빼는 근거(실근이 없음)를 빼면 답이 둘이 될 수 있다
 * — 이 유형은 k₀에서 f(x)=0이 허근을 갖게 골랐으므로 판별식으로 빼야 한다.
 * 공개 · 늘린 판과 다른 점: sum-of-two-functions-from-graph는 그래프에 표시된 교점을 읽고, common-tangent-of-two-parabolas는
 * 공통인 접선이다. 공통인 근의 판단을 «x축 위에서 만나는 두 그래프»로 읽는 유형은 없다. */
type Two = [al: number, k0: number, la: number, b1: number, c1: number, d1: number];
function twoParts([al, k0, la, b1, c1, d1]: Two) {
  const [b2, e2, c2, d2] = [2 - la, 2 * b1 + la * k0, 2 * c1 + la * al, 2 * d1 - la * al * k0];
  const k1 = -(al * al + b1 * al + d1) / (al + c1);
  const B = -b1 - la * k0 + (la - 1) * k1;
  const Q = B - al;
  // k=k₀에서 f(x)=x²+(k₀+b₁)x+c₁k₀+d₁의 판별식
  const D0 = (k0 + b1) ** 2 - 4 * (c1 * k0 + d1);
  return { b2, e2, c2, d2, k1, Q, D0 };
}
/** f(x)=x²+(k+b₁)x+c₁k+d₁, g(x)=2x²+(b₂k+e₂)x+c₂k+d₂의 글 */
function twoText(g: Two): [string, string] {
  const [, , , b1, c1, d1] = g;
  const { b2, e2, c2, d2 } = twoParts(g);
  const xTerm = (c: number, d: number) =>
    d ? `+(${kLin(c, d)})x` : c ? `${c > 0 ? "+" : "-"}${cf(Math.abs(c))}kx` : "";
  const tail = (c: number, d: number) => (c ? join(kLin(c, d)) : sgn(d));
  return [`x^2${xTerm(1, b1)}${tail(c1, d1)}`, `2x^2${xTerm(b2, e2)}${tail(c2, d2)}`];
}
const twoGraphs = guarded<Two>({
  key: "two-graphs-meeting-on-the-x-axis",
  format: "단답형",
  difficulty: "심화중",
  title: "x축 위의 한 점에서 만나는 두 이차함수의 그래프의 다른 교점",
  ability: "reasoning",
  plan: "$x$축 위에서 만나는 점의 $x$좌표가 두 방정식의 공통인 실근임을 쓰고, 이차항을 없앤 결합 $2f(x)-g(x)$를 인수분해하여 $k$의 경우를 나눈 뒤, $f(x)-g(x)=0$의 다른 근을 구한다.",
  why: "«$x$축 위에서 만난다»를 공통인 실근으로, 두 그래프의 교점을 $f(x)-g(x)=0$의 실근으로 읽어야 하고, 두 식이 같은 꼴이 되는 $k$를 판별식으로 빼는 경우 나누기가 있다.",
  concepts: [4, 3],
  pre: [QUADRATIC, DISCRIMINANT],
  prompt:
    "두 이차함수 $f(x)=@$, $g(x)=@$에 대하여 두 함수 $y=f(x)$, $y=g(x)$의 그래프가 $x$축 위의 점 $\\mathrm{P}$에서 만나고, $\\mathrm{P}$가 아닌 점 $\\mathrm{Q}$에서도 만난다. 점 $\\mathrm{Q}$의 $x$좌표를 구하시오. (단, $k$는 상수이다.)",
  args: [],
  more: {
    domain: "공통인 근 α는 ±1~3, 두 식이 같은 꼴이 되는 k₀는 -2 · 0 · 1 · 3, 결합의 계수 λ는 1 · 3 · -1, f의 b₁은 -1~2, c₁은 -1 · 1 · 2, d₁은 -3 · -1 · 1 · 2 · 4",
    when: "k₀에서 f(x)=0은 허근을 가진다(그래서 k=k₀를 뺀다). α에서 정한 k₁은 정수이고 k₀가 아니다. 다른 교점 Q는 α와 다르다.",
    branch: "P가 원점의 오른쪽 / 왼쪽 × Q가 P의 오른쪽 / 왼쪽(판단이 같은 한 묶음)",
    load: "두 식의 계수의 절댓값 12 이하, 답의 절댓값 12 이하",
    each: () =>
      spread(
        grid([-3, -2, -1, 1, 2, 3], [-2, 0, 1, 3], [1, 3, -1], [-1, 0, 1, 2], [-1, 1, 2], [-3, -1, 1, 2, 4]),
        "two-graphs-meeting-on-the-x-axis",
      ) as Two[],
    test(...g) {
      const [al, k0, , , c1] = g;
      if (al + c1 === 0) return "α에서 k가 정해지지 않음";
      const { b2, e2, c2, d2, k1, Q, D0 } = twoParts(g);
      if (!Number.isInteger(k1)) return "k₁이 정수가 아님";
      if (k1 === k0) return "k₁이 k₀";
      if (D0 >= 0) return "k₀에서 f(x)=0이 실근을 가짐(뺄 까닭이 판별식이 아님)";
      if (Q === al) return "두 그래프가 P에서 접함";
      if ([b2, e2, c2, d2].some((x) => Math.abs(x) > 12) || Math.abs(Q) > 12) return "계수나 답이 큼";
      if (b2 === 0) return "g의 일차항에 k가 없음";
      return false;
    },
    audit(...g) {
      const [al, k0] = g;
      const { k1, Q } = twoParts(g);
      const [ft, gt] = twoText(g);
      // 다른 길: k=k₁의 두 식을 직접 만들어 x축 위의 공통인 근과 다른 교점을 수치로 구한다.
      const F = (k: number) => put(E(ft), "k", k);
      const G = (k: number) => put(E(gt), "k", k);
      const at = (s: Sum, x: number) => Number(val(put(s, "x", x)).n) / Number(val(put(s, "x", x)).d);
      if (!near(at(F(k1), al), 0) || !near(at(G(k1), al), 0)) return "α가 공통인 근이 아님";
      if (!near(at(minus(F(k1), G(k1)), Q), 0)) return "Q가 교점이 아님";
      // 뺀 조건: k=k₀이면 g=2f이고 f(x)=0의 실근이 없어 x축 위에서 만나지 않는다.
      const [z] = quadRoots(F(k0));
      if (isReal(z)) return "k₀에서 x축 위의 교점이 있음";
      if (!isNil(minus(G(k0), scale(F(k0), 2)))) return "k₀에서 g=2f가 아님";
      // 흔한 오류: f(x)-g(x)=0의 이차항의 계수가 -1임을 놓쳐 두 근의 합의 부호를 바꾼 값은 정답이 아니다.
      if (-(Q + al) - al === Q) return "합의 부호 오류도 정답";
      return false;
    },
    count: 5,
    twin: (al, k0, la, b1, c1, d1) => `${al}|${k0}|${la}|${b1}|${c1}|${d1}`,
  },
  make(...g) {
    const [al, k0, la, b1, c1, d1] = g;
    const { k1, Q, D0 } = twoParts(g);
    const [ft, gt] = twoText(g);
    const f0 = quadT([1, k0 + b1, c1 * k0 + d1]);
    const diff = P.coef([-1, al + Q, -al * Q]).tex;
    const comb = `${la === 1 ? "" : la === -1 ? "-" : la}${group(kLin(1, -k0))}${group(L(al))}`;
    const fa = kLin(al + c1, al * al + b1 * al + d1);
    return {
      branch: `${al > 0 ? "P가 원점의 오른쪽" : "P가 원점의 왼쪽"} · ${Q > al ? "Q가 P의 오른쪽" : "Q가 P의 왼쪽"}`,
      slots: [ft, gt],
      answer: `$${Q}$`,
      steps: [
        `점 $\\mathrm{P}$의 $x$좌표를 $\\alpha$라 하면 $\\mathrm{P}$는 $x$축 위에 있으므로 $f(\\alpha)=0$, $g(\\alpha)=0$이다. 곧 $\\alpha$는 두 방정식 $f(x)=0$, $g(x)=0$의 공통인 실근이다.`,
        `이차항을 없애도록 $2f(x)-g(x)$를 정리하면 $2f(x)-g(x)=${comb}$이고, $2f(\\alpha)-g(\\alpha)=0$이므로 $k=${k0}$ 또는 $\\alpha=${al}$이다.`,
        `$k=${k0}$이면 $g(x)=2f(x)$이므로 두 그래프가 만나는 점은 $f(x)=0$인 점, 곧 $y=f(x)$의 그래프가 $x$축과 만나는 점뿐이다. 그런데 $f(x)=${f0}$에서 판별식이 $${D0}<0$이므로 그래프는 $x$축과 만나지 않는다. 따라서 $k\\neq ${k0}$이고 $\\alpha=${al}$이다.`,
        `$f(${al})=0$에서 $${fa}=0$이므로 $k=${k1}$이다.`,
        `이때 두 그래프의 교점의 $x$좌표는 $f(x)-g(x)=${diff}=0$의 실근이고, $${diff}=${factorT(-1, al, Q)}$이므로 $x=${al}$ 또는 $x=${Q}$이다. 따라서 점 $\\mathrm{Q}$의 $x$좌표는 $${Q}$이다.`,
      ],
    };
  },
  check([ft, gt]) {
    const F = E(ft);
    const G = E(gt);
    // 2f-g의 이차항이 없어지고 (k-k₀)(x-α)의 상수배가 되는지 읽는다.
    const h = minus(scale(F, 2), G);
    need(isNil(coef(h, "x", 2)), "이차항이 남음");
    const xk = val(coef(coef(h, "x", 1), "k", 1));
    need(!xk.eq(q(0)), "xk의 계수가 0");
    const k0 = rat(val(coef(coef(h, "x", 1), "k", 0)).neg().div(xk));
    const al = rat(val(coef(coef(h, "x", 0), "k", 1)).neg().div(xk));
    need(isNil(minus(h, times(times(minus(E("k"), k0), minus(E("x"), al)), rat(xk)))), "(k-k₀)(x-α)로 묶이지 않음");
    // k=k₀이면 g=2f이고, f(x)=0이 실근을 가지면 답이 하나로 정해지지 않는다.
    const [z] = quadRoots(put(F, "k", k0));
    need(!isReal(z), "k₀에서도 x축 위에서 만남");
    const [k1] = solve([put(F, "x", al)], ["k"]);
    const d = put(minus(F, G), "k", rat(k1));
    const roots = quadRoots(d);
    const other = roots.filter((r) => !isNil(minus(r, al)));
    need(other.length === 1 || (other.length === 2 && isNil(minus(other[0], other[1]))), "다른 교점이 하나가 아님");
    return res(other[0], eq("k", rat(k1)));
  },
});

/* ═══ 6. 심화중 · 서술형: k의 값에 관계없이 지나는 점과 접하는 직선 ═══════════════════
 * 앞 차시: HC10107 «k의 값에 관계없이 성립 ⇔ k에 대한 항등식»(직선이 늘 지나는 점) · HC10209 «두 근의 합».
 * 이 차시: 직선이 늘 지나는 점이 그래프 위에 있으면 교점의 방정식은 k에 관계없이 x=p를 근으로 갖고, 직선이 그래프에
 * 접한다 ⇔ 다른 근도 p(중근)이다.
 * 뺀 조건: 지나는 점이 그래프 위에 있다는 조건을 빼면 b를 모르고 x=p가 근이 아니어서 답이 바뀐다. k=k₁일 때의
 * 두 근의 합을 빼면 a를 몰라 답이 정해지지 않는다.
 * 공개 · 늘린 판과 다른 점: every-line-through-inner-point는 그래프 안쪽의 점을 지나는 직선이 늘 두 점에서 만나는 까닭을,
 * touching-x-axis-through-point는 x축에 접하는 이차함수를 다룬다. 이 유형은 지나는 점이 그래프 «위»에 있어 교점의 한 근이
 * 고정된다는 판단으로 접하는 조건을 중근의 «다른 근»으로 바꾼다. */
type Fix = [p: number, q: number, a: number, k1: number];
function fixParts([p, q, a, k1]: Fix) {
  const b = q - p * p - a * p;
  const s = k1 - a;
  const kt = a + 2 * p;
  const nt = q - p * kt;
  return { b, s, kt, nt };
}
/** 직선 y=kx-pk+q의 kx 뒤의 글 */
const fixTail = (p: number, q: number) => `${p === 1 ? "-" : p === -1 ? "+" : sgn(-p)}k${sgn(q)}`;
const fixedPoint = guarded<Fix>({
  key: "tangent-line-through-a-fixed-point-on-the-graph",
  format: "서술형",
  difficulty: "심화중",
  title: "k의 값에 관계없이 그래프 위의 한 점을 지나는 직선이 접할 때",
  ability: "reasoning",
  plan: "직선을 $k$에 대하여 정리해 늘 지나는 점을 구하고, 그 점이 그래프 위에 있으므로 교점의 방정식이 그 $x$좌표를 늘 근으로 가짐을 써서 접하는 조건을 다른 근이 같아지는 조건으로 바꾼다.",
  why: "$k$에 대한 항등식으로 지나는 점을 찾고, 두 근의 합으로 계수를 정한 뒤, 접한다는 조건을 «고정된 근이 중근이 된다»로 읽어야 한다 — 세 판단이 이어지고 판별식의 길과 견주어 확인한다.",
  concepts: [2, 3],
  pre: [IDENTITY, VIETA, DISCRIMINANT],
  prompt:
    "직선 $y=kx@$는 실수 $k$의 값에 관계없이 이차함수 $y=x^2+ax+b$의 그래프 위의 같은 한 점을 지난다. $k=@$일 때 이 직선과 그래프가 만나는 두 점의 $x$좌표의 합이 $@$이다. 이 직선이 그래프에 접할 때, 직선의 $y$절편을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)",
  args: [],
  more: {
    domain: "지나는 점 (p, q): p는 ±1~3, q는 -3~4, a는 -3~3, k₁은 -3~4",
    when: "k=k₁에서 두 교점이 서로 달라야 한다(k₁≠a+2p). 접할 때의 y절편이 0이 아니다.",
    branch: "지나는 점이 y축의 오른쪽 / 왼쪽 × 접선의 y절편이 양수 / 음수(판단이 같은 한 묶음)",
    load: "b의 절댓값 12 이하, 두 근의 합의 절댓값 9 이하, 답의 절댓값 30 이하",
    each: () =>
      spread(grid([-3, -2, -1, 1, 2, 3], span(-3, 4), span(-3, 3), span(-3, 4)), "tangent-line-through-a-fixed-point-on-the-graph") as Fix[],
    test(...g) {
      const [p, , a, k1] = g;
      const { b, s, kt, nt } = fixParts(g);
      if (k1 === kt) return "k₁에서 접함";
      if (a === 0 || b === 0) return "a나 b가 0";
      if (k1 === 0) return "k₁이 0";
      if (Math.abs(b) > 12 || Math.abs(s) > 9 || Math.abs(nt) > 30) return "수가 큼";
      if (nt === 0) return "y절편이 0";
      if (s === p) return "다른 근이 0";
      if (g[1] === 0) return "지나는 점이 x축 위";
      if (kt === 0) return "접선이 x축에 평행";
      return false;
    },
    audit(...g) {
      const [p, q, a, k1] = g;
      const { b, s, kt, nt } = fixParts(g);
      // 다른 길(허용 풀이): 판별식 (a-k)²-4(b+pk-q)=0을 풀어도 같은 k이다 — 중근인 k가 하나뿐인지도 본다.
      const D = (k: number) => (a - k) ** 2 - 4 * (b + p * k - q);
      if (D(kt) !== 0) return "판별식의 길로 다른 k";
      if (span(-60, 60).filter((k) => D(k) === 0).length !== 1) return "접하는 k가 하나가 아님";
      // 허용 풀이: k=0, k=1의 두 직선 y=q, y=x-p+q의 교점으로 지나는 점을 구해도 (p, q)이다.
      if (p - p + q !== q) return "두 직선의 교점이 다름";
      // 허용 풀이: x=p가 한 근이므로 다른 근이 s-p — 그 근에서 직선과 그래프가 만난다.
      const r = s - p;
      if (r * r + a * r + b !== k1 * r - p * k1 + q) return "다른 근이 교점이 아님";
      // 흔한 오류: 두 근의 합을 a-k₁로 보면 a가 달라 답이 바뀐다 · 다른 근을 -p로 보면(k=a) 답이 바뀐다.
      const aBad = k1 + s;
      if (q - p * (aBad + 2 * p) === nt) return "합의 부호 오류도 정답";
      if (q - p * a === nt) return "다른 근을 -p로 본 오류도 정답";
      // 뺀 조건: k₁일 때의 합을 바꾸면(+1) 답이 바뀐다.
      if (q - p * (k1 - (s + 1) + 2 * p) === nt) return "합을 바꾸어도 답이 같음";
      return false;
    },
    count: 5,
    // x를 -x로 바꾼 짝: (p, q, a, k₁) ↔ (-p, q, -a, -k₁)이고 y절편은 같다.
    twin: (p, q, a, k1) => least(`${p}|${q}|${a}|${k1}`, `${-p}|${q}|${-a}|${-k1}`),
  },
  make(...g) {
    const [p, q, a, k1] = g;
    const { b, s, kt, nt } = fixParts(g);
    const tail = fixTail(p, q);
    const fixedForm = `(x${sgn(-p)})k-(y${sgn(-q)})=0`;
    const parab = quadT([1, a, b]);
    const other = s - p;
    const Dk = P.coef([1, -2 * a - 4 * p, a * a - 4 * b + 4 * q], "k").tex;
    return {
      branch: `${p > 0 ? "점이 y축의 오른쪽" : "점이 y축의 왼쪽"} · ${nt > 0 ? "y절편이 양수" : "y절편이 음수"}`,
      slots: [tail, k1, s],
      answer: `$${nt}$`,
      steps: [
        `직선과 그래프가 만나는 점의 $x$좌표는 두 식을 같게 놓은 이차방정식의 실근이다.`,
        [
          `직선의 식을 $k$에 대하여 정리하면 $${fixedForm}$이다. 이 등식이 모든 실수 $k$에 대하여 성립하려면 $x${sgn(-p)}=0$, $y${sgn(-q)}=0$이어야 하므로 직선은 $k$의 값에 관계없이 점 $(${p}, ${q})$, 곧 $x=${p}$, $y=${q}$인 점을 지난다. 이 점이 그래프 위에 있으므로 $${wrap(p)}^2${p > 0 ? "+" : "-"}${cf(Math.abs(p))}a+b=${q}$이다.`,
          `직선이 늘 지나는 점을 구하였으나 그 점이 그래프 위에 있다는 식을 세우지 않았다.`,
          `$k=0$, $k=1$일 때의 두 직선 $y=${q}$, $y=x${sgn(q - p)}$의 교점을 구하면 $x=${p}$, $y=${q}$이므로 직선은 늘 점 $(${p}, ${q})$를 지난다. 이 점이 그래프 위에 있으므로 $${wrap(p)}^2${p > 0 ? "+" : "-"}${cf(Math.abs(p))}a+b=${q}$이다.`,
          `$k$에 대하여 정리할 때 $x${sgn(-p)}=0$만 쓰고 $y$좌표를 $0$으로 보았다.`,
        ],
        [
          `$k=${k1}$일 때 교점의 $x$좌표는 $x^2+ax+b=${cf(k1)}x${sgn(q - p * k1)}$, 곧 $x^2+(a${sgn(-k1)})x+b${sgn(p * k1 - q)}=0$의 두 근이므로 두 근의 합은 $${k1}-a$이다. $${k1}-a=${s}$에서 $a=${a}$이고, 앞의 식에서 $b=${b}$이다.`,
          `$a$만 구하고 $b$를 구하지 않았다.`,
          `$x=${p}$가 한 근이므로 다른 근은 $${s}${sgn(-p)}=${other}$이고, 두 근 $${p}$, $${other}$의 곱 $${p * other}$가 상수항 $b${sgn(p * k1 - q)}$와 같다는 식과 앞의 식을 함께 풀어도 $a=${a}$, $b=${b}$이다.`,
          `두 근의 합을 $a-${wrap(k1)}$로 보아 $a=${k1 + s}$로 구하였다.`,
        ],
        [
          `직선과 그래프가 만나는 점의 $x$좌표는 $${parab}=kx${tail}$, 곧 $x^2+(${a}-k)x${join(kLin(p, b - q))}=0$의 실근이고, 직선이 늘 지나는 점이 그래프 위에 있으므로 이 방정식은 $k$에 관계없이 $x=${p}$를 근으로 가진다. 두 근의 합은 $k${sgn(-a)}$이므로 다른 근은 $k${sgn(-a)}${sgn(-p)}=k${sgn(-a - p)}$이다. 접하려면 중근을 가져야 하므로 다른 근도 $${p}$이고, $k${sgn(-a - p)}=${p}$에서 $k=${kt}$이다.`,
          `$x=${p}$가 늘 근임을 썼으나 접하는 조건을 다른 근이 같아지는 조건으로 세우지 못하였다.`,
          `판별식 $D=(${a}-k)^2-4${group(kLin(p, b - q))}=${Dk}=(k${sgn(-kt)})^2$이 $0$이 되는 $k=${kt}$로 구해도 된다.`,
          `다른 근이 $${-p}$이어야 한다고 보아 $k=${a}$로 구하였다.`,
        ],
        `따라서 $k=${kt}$일 때 직선은 $y=${P.coef([kt, nt]).tex}$이고, 그 $y$절편은 $${nt}$이다.`,
      ],
    };
  },
  check([tail, K1, S]) {
    const line = E(`kx${tail}`);
    // 직선이 늘 지나는 점: k의 계수가 0인 x, 그때의 y
    const kPart = coef(line, "k", 1);
    const [p] = solve([kPart], ["x"]);
    const q = coef(line, "k", 0);
    const F = E("x^2+ax+b");
    const k1 = Number(K1);
    const d1 = minus(F, put(line, "k", k1));
    // 두 근의 합 = -(x의 계수)
    const sum = scale(coef(d1, "x", 1), -1);
    const onGraph = minus(put(F, "x", rat(p)), put(q, "x", rat(p)));
    const [a, b] = solve([minus(sum, n(Number(S))), onGraph], ["a", "b"]);
    const f = put(put(F, "a", rat(a)), "b", rat(b));
    // 접하는 k: 교점의 방정식의 판별식이 0
    const d = minus(f, line);
    const [A, B, C] = [coef(d, "x", 2), coef(d, "x", 1), coef(d, "x", 0)];
    const disc = minus(times(B, B), scale(times(A, C), 4));
    const [z, w] = quadRoots(disc, "k");
    need(isNil(minus(z, w)), "접하는 k가 하나가 아님");
    const yCut = put(put(line, "k", z), "x", 0);
    return res(yCut, [eq("x", rat(p)), eq("y", put(q, "x", rat(p)))], [eq("a", rat(a)), eq("b", rat(b))], [eq("k", z)]);
  },
});

/** 시험이 조건을 하나씩 빼 보며 답을 다시 셈하는 데 쓰는 값들(저작의 계산 그대로). */
export const x11mixMath = { sqK, sqW, misMN, fnAnswer, fnD, tanValue, powers, twoParts, fixParts };

/** 확장 판의 통합 유형 시범. 늘린 판(`x11.ts`)과 따로 둔다 — 같은 차시의 두 번째 목록이다. */
export const x11mix: HighExpansion = {
  lesson: "HC10211",
  more: {},
  extra: [squareRemainder, misread, fnShape, tangentAtRoots, twoGraphs, fixedPoint],
};
