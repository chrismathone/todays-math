/**
 * HC20204 A7 — A={x | x²+mx+n≤0}, B={x | |x−a| (<, ≤) k} 에서 A∩B=∅ 이 되는 실수 a 의 값의 범위 서술(심화하 서술형 · 묶음 I).
 *
 * 채점 줄 넷: A 를 풀기 → B 를 풀기 → B 가 A 의 왼쪽 · 오른쪽에 있는 두 경우의 경계 → 끝점이 같을 때 교집합이 비는지.
 * A 는 늘 끝점을 가진다. B 가 끝점을 가지면 끝점이 맞닿을 때 그 점이 두 집합에 함께 들어 등호를 빼고, B 가 끝점을
 * 가지지 않으면 등호를 넣는다 — 두 꼴이 갈래다.
 *
 * 줄마다 흔한 오류 하나와 그 오류대로 끝까지 푼 답을 적는다 — 모두 정답과 다르다(`audit`): A 를 «바깥»으로 읽음 ·
 * |x−a| 를 풀 때 a 의 부호를 틀림 · 한 경우만 세움 · 끝점의 등호를 거꾸로 함.
 *
 * 재검토 HC20204a(결정 6 · 9 · 붙임 1 의 10 ~ 12 · 18): 두 경우와 끝점의 판단이 있어 심화하로 옮겼다. 경계를 등식으로 구하지
 * 않고 부등식을 바로 세운 풀이도 기준 3 의 점수를 받고(등호의 까닭은 기준 4 에서 본다), 답 기준의 흔한 오류는 기준 4 와
 * 겹치지 않는 «하나만 · 그리고» 로 쓴다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, signed, span } from "./sets";

const KEY = "disjoint-interval";
/** [꼴, p, q, k] — A=[p, q], 꼴 0 은 B 가 끝점을 가짐(|x−a|≤k), 꼴 1 은 끝점을 가지지 않음(|x−a|<k) */
type Args = [form: number, p: number, q: number, k: number];
const closedB = (form: number) => form === 0;
/** 두 범위 «a < L 또는 a > R»(닫힌 B) · «a ≤ L 또는 a ≥ R»(열린 B) */
const range = (L: number, R: number, strict: boolean) =>
  strict ? `$a<${L}$ 또는 $a>${R}$` : `$a\\le ${L}$ 또는 $a\\ge ${R}$`;
const answerOf = (form: number, p: number, q: number, k: number) =>
  range(p - k, q + k, closedB(form));
/** 줄마다의 흔한 오류를 끝까지 이어 간 답 */
export function errorsA7(form: number, p: number, q: number, k: number) {
  const strict = closedB(form);
  return {
    // 기준 1: A 를 «x≤p 또는 x≥q»로 읽음 → B 가 (p, q) 안에 들어야 한다
    outside: strict ? `$${p + k}<a<${q - k}$` : `$${p + k}\\le a\\le ${q - k}$`,
    // 기준 2: −k≤x−a≤k 에서 a 를 옮길 때 부호를 틀려 B=[−a−k, −a+k]
    sign: range(-q - k, k - p, strict),
    // 기준 3: B 가 A 의 왼쪽에 있는 경우만
    one: strict ? `$a<${p - k}$` : `$a\\le ${p - k}$`,
    // 기준 4: 끝점의 등호를 거꾸로
    ends: range(p - k, q + k, !strict),
  };
}

function check(slots: readonly string[], form: number) {
  const [m, n, k] = slots.map(int) as [number, number, number];
  need(k > 0);
  // 다른 길: 근의 공식으로 A 의 끝점을 구하고, 경계에서 a 를 넣어 x=p(또는 q)가 두 집합에 함께 드는지 직접 본다.
  const disc = m * m - 4 * n;
  need(disc > 0);
  const s = Math.round(Math.sqrt(disc));
  need(s * s === disc, "근이 정수가 아닙니다.");
  const [p, q] = [(-m - s) / 2, (-m + s) / 2];
  const [L, R] = [p - k, q + k];
  const inB = (x: number, a: number) =>
    form === 0 ? Math.abs(x - a) <= k : Math.abs(x - a) < k;
  const inA = (x: number) => x * x + m * x + n <= 0;
  // a=L 에서 x=p 가 두 집합에 함께 들면 경계를 빼고, 아니면 넣는다.
  const touchL = inA(p) && inB(p, L);
  const touchR = inA(q) && inB(q, R);
  need(touchL === touchR);
  return res(range(L, R, touchL), [p, q], [k], [L, R], [L, R]);
}

export const disjointInterval = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "교집합이 공집합이 되는 범위 서술하기",
  ability: "reasoning",
  plan: "A 와 B 를 구간으로 나타내고, B 가 A 의 왼쪽 · 오른쪽에 있는 두 경우의 경계를 구한 뒤 끝점이 같을 때 교집합이 비는지 따진다.",
  why: "두 부등식의 해를 구간으로 나타내고, 서로소가 되는 두 경우를 나누어 끝점이 맞닿을 때의 등호를 따져야 한다.",
  concepts: [3, 7],
  pre: ["h1-02-26-c1", "h1-02-25-c2"],
  bundle: "I",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid |x-a|\\le @\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 실수 $a$의 값의 범위를 구하는 과정을 서술하시오.",
    "두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid |x-a|<@\\}$에 대하여 두 집합 $A$, $B$가 서로소가 되도록 하는 실수 $a$의 값의 범위를 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "A 의 끝점 p < q 는 −6 ~ 9 의 정수, k 는 1 ~ 3, q−p 는 2k 보다 크다(기준 1 의 오류를 끝까지 풀 수 있다), p+q ≠ 0",
    when: "x 의 계수와 상수항이 0 · ±1 이 아니다. 줄마다의 흔한 오류를 끝까지 이어 간 답이 모두 정답과 다르다.",
    branch: "B 가 끝점을 가짐 / 가지지 않음",
    load: "부등식 둘, 경우 둘",
    each: () => {
      const out: Args[] = [];
      for (const form of [0, 1])
        for (const p of span(-6, 9))
          for (const q of span(p + 1, 9))
            for (const k of [1, 2, 3]) out.push([form, p, q, k]);
      return spread(out, KEY);
    },
    test: (form, p, q, k) => {
      if (q - p <= 2 * k) return "q−p 가 2k 이하이다";
      if (p + q === 0) return "A 가 원점에 대칭이다";
      if (
        [p + q, p * q].some((c) => c === 0 || Math.abs(c) === 1) ||
        Math.abs(p * q) > 50
      )
        return "계수가 0 · ±1 이거나 크다";
      return loose(build(form, p, q, k), (s, f) => check(s, f));
    },
    count: 10,
    twin: (form, p, q, k) => `${form}|${p}|${q}|${k}`,
    // 평행이동(a 와 x 를 함께 옮김)과 좌우 뒤집기로 같아지는 것은 같은 문항이다.
    same: (form, p, q, k) => [`Idisj:${form}|${q - p}|${k}`],
    // 묶음 I 에 더하는 판단 «끝점이 같을 때 교집합이 비는지» — 빼면 등호를 거꾸로 한 답
    drop: (form, p, q, k) => errorsA7(form, p, q, k).ends,
    audit: (form, p, q, k) => {
      const right = answerOf(form, p, q, k);
      for (const [name, v] of Object.entries(errorsA7(form, p, q, k)))
        if (v === right) return `오류 «${name}»의 답이 정답과 같다`;
      // 대안(기준 4): a=L 에서 x=p 가 두 집합에 함께 드는지 직접 넣어 보아도 같은 등호가 나온다.
      const L = p - k;
      const touches = closedB(form)
        ? Math.abs(p - L) <= k
        : Math.abs(p - L) < k;
      if (touches !== closedB(form)) return "대안의 끝점 판정이 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

const fac = (e: number) => `(x${signed(-e)})`;
function build(form: number, p: number, q: number, k: number): HighCase {
  const closed = closedB(form);
  const [L, R] = [p - k, q + k];
  const e = errorsA7(form, p, q, k);
  const rel = closed ? "\\le" : "<";
  const quad = `x^2${signed(-(p + q))}x${signed(p * q)}`;
  return {
    branch: closed ? "B 가 끝점을 가짐" : "B 가 끝점을 가지지 않음",
    form,
    slots: [-(p + q), p * q, k],
    answer: answerOf(form, p, q, k),
    steps: [
      [
        `$${quad}\\le 0$에서 $${fac(p)}${fac(q)}\\le 0$이므로 $${p}\\le x\\le ${q}$이다. 곧 $A=\\{x\\mid ${p}\\le x\\le ${q}\\}$이다.`,
        `$${fac(p)}${fac(q)}\\le 0$으로 인수분해했으나 해의 범위를 쓰지 않았다.`,
        "근의 공식으로 두 근을 구해 해의 범위를 나타내어도 이 기준의 점수를 준다.",
        `해를 두 근의 바깥 $x\\le ${p}$ 또는 $x\\ge ${q}$로 읽었다(이어 풀면 ${e.outside}).`,
        undefined,
        {
          evidence: `인수분해 $${fac(p)}${fac(q)}\\le 0$과 해 $${p}\\le x\\le ${q}$`,
        },
      ],
      [
        `$|x-a|${rel} ${k}$에서 $-${k}${rel} x-a${rel} ${k}$이므로 $B=\\{x\\mid a-${k}${rel} x${rel} a+${k}\\}$이다.`,
        `$-${k}${rel} x-a${rel} ${k}$로 바꾸었으나 $x$의 범위로 나타내지 않았다.`,
        `수직선에서 $a$로부터의 거리가 $${k}$${closed ? " 이하인" : "보다 작은"} 수로 읽어 $B$를 나타내어도 된다.`,
        `$a$를 옮길 때 부호를 틀려 $-a-${k}${rel} x${rel} -a+${k}$로 구했다(이어 풀면 ${e.sign}).`,
        undefined,
        { evidence: `$B$의 범위 $a-${k}${rel} x${rel} a+${k}$` },
      ],
      [
        `$A\\cap B=\\varnothing$이려면 $B$ 전체가 수직선에서 $A$의 왼쪽에 있거나 오른쪽에 있어야 한다. 그 경계는 $B$의 오른쪽 끝이 $A$의 왼쪽 끝과 만나는 $a+${k}=${p}$, 곧 $a=${L}$과 $B$의 왼쪽 끝이 $A$의 오른쪽 끝과 만나는 $a-${k}=${q}$, 곧 $a=${R}$이다.`,
        "두 경우 가운데 한 경우의 경계만 구했다.",
        `수직선 위에 $A$를 그리고 $B$를 옮겨 가며 겹치지 않는 자리를 찾아도 된다. $a+${k}${closed ? "<" : "\\le "}${p}$ 또는 $a-${k}${closed ? ">" : "\\ge "}${q}$를 바로 세워도 이 기준의 점수를 준다.`,
        `$B$가 $A$의 왼쪽에 있는 경우만 세웠다(이어 풀면 ${e.one}).`,
        undefined,
        { evidence: `두 경계 $a=${L}$, $a=${R}$` },
      ],
      [
        closed
          ? `$a=${L}$이면 $B$의 오른쪽 끝 $${p}$가 $B$에 속하고 $A$에도 속하므로 $A\\cap B=\\{${p}\\}$이다. $a=${R}$일 때도 $${q}$가 두 집합에 함께 속한다. 따라서 경계의 값은 뺀다.`
          : `$a=${L}$이면 $B$의 오른쪽 끝 $${p}$는 $B$에 속하지 않으므로 $A\\cap B=\\varnothing$이다. $a=${R}$일 때도 $${q}$는 $B$에 속하지 않는다. 따라서 경계의 값도 넣는다.`,
        "경계에서 두 집합이 만나는지 따졌으나 결론의 등호에 반영하지 않았다.",
        `$a=${L}$, $a=${R}$를 넣어 두 집합의 끝점을 직접 견주어도 된다.`,
        `끝점이 같을 때를 따지지 않고 등호를 거꾸로 했다(이어 풀면 ${e.ends}).`,
        undefined,
        {
          points: 1,
          evidence: `$a=${L}$일 때 $x=${p}$가 두 집합에 함께 속하는지 따진 문장`,
        },
      ],
      `따라서 구하는 범위는 ${answerOf(form, p, q, k)}이다.`,
    ],
    answerError: "두 범위 가운데 하나만 쓰거나 ‘또는’을 ‘그리고’로 썼다.",
  };
}
