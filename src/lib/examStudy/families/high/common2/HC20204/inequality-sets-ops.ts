/**
 * HC20204 A5 — 부등식의 해의 집합 셋으로 (A∪B)∩C 에 속하는 모든 정수의 합(응용 단답형 · 이차부등식 HC10226).
 *
 * A={x | x²−(p+q)x+pq (<, ≤) 0}, B={x | x²−(r+t)x+rt (<, ≤) 0}, C={x | kx ≥ kb} 또는 {x | kx ≤ kb}.
 * 판단 둘: ① 이차부등식을 풀어 등호가 없으면 끝점을 빼고, 있으면 넣는다. ② 괄호대로 A∪B 를 먼저 모으고 C 와 겹치는
 * 부분만 남긴다. A 는 C 의 끝점을 품어 C 밖으로 나간 부분이 있고, B 는 C 안에 있다 — 그래서 A∪(B∩C) 로 묶으면 답이
 * 바뀐다(A 가 C 안에 다 들면 두 식이 같아 괄호를 읽는 판단이 쓰이지 않는다).
 *
 * 흔한 잘못마다 답이 바뀐다(`test`): A∪(B∩C) 로 묶음 · A 의 등호를 거꾸로 읽음 · B 의 등호를 거꾸로 읽음 · C 의 등호를
 * 뺌 · C 를 보지 않음. 같은 문항: 평행이동이나 좌우를 뒤집어(x 를 −x 로) 같아지는 것은 같은 문항이다 — C 의 x 의
 * 계수 k 는 열쇠에 넣지 않는다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, signed, span, sum, sumTex } from "./sets";

const KEY = "inequality-sets-ops";
/** [꼴, p, q, r, t, b, k] — 꼴 = A 의 등호(1) + B 의 등호(2) + C 가 «≤»(4) */
type Args = [form: number, p: number, q: number, r: number, t: number, b: number, k: number];
const INTS = span(-15, 20);
const parts = (form: number) => ({ aEq: (form & 1) > 0, bEq: (form & 2) > 0, cLow: (form & 4) > 0 });
type Rule = { flipA?: boolean; flipB?: boolean; cStrict?: boolean; noC?: boolean; inner?: boolean };
const between = (x: number, lo: number, hi: number, eq: boolean) =>
  eq ? lo <= x && x <= hi : lo < x && x < hi;
const pick = (args: Args, rule: Rule = {}) => {
  const [form, p, q, r, t, b] = args;
  const { aEq, bEq, cLow } = parts(form);
  const inA = (x: number) => between(x, p, q, rule.flipA ? !aEq : aEq);
  const inB = (x: number) => between(x, r, t, rule.flipB ? !bEq : bEq);
  const inC = (x: number) =>
    rule.noC ? true : cLow ? (rule.cStrict ? x < b : x <= b) : rule.cStrict ? x > b : x >= b;
  return INTS.filter((x) =>
    rule.inner ? inA(x) || (inB(x) && inC(x)) : (inA(x) || inB(x)) && inC(x),
  );
};
const RULES: Rule[] = [{ inner: true }, { flipA: true }, { flipB: true }, { cStrict: true }, { noC: true }];

/** x²+mx+n 의 두 정수인 근(작은 것부터) */
function roots(m: number, n: number): [number, number] {
  const disc = m * m - 4 * n;
  need(disc > 0, "서로 다른 두 실근이 아닙니다.");
  const s = Math.round(Math.sqrt(disc));
  need(s * s === disc, "근이 정수가 아닙니다.");
  return [(-m - s) / 2, (-m + s) / 2];
}
function check(slots: readonly string[], form: number) {
  const [m1, n1, m2, n2, k, kb] = slots.map(int) as number[];
  const { aEq, bEq, cLow } = parts(form);
  // 다른 길: 근의 공식으로 끝점을 구해 해설에 있는지 보고, 정수를 하나씩 세 부등식에 그대로 넣어 본다.
  const [p, q] = roots(m1!, n1!);
  const [r, t] = roots(m2!, n2!);
  need(k! > 0 && kb! % k! === 0, "C 의 끝점이 정수가 아닙니다.");
  const fa = (x: number) => x * x + m1! * x + n1!;
  const fb = (x: number) => x * x + m2! * x + n2!;
  const xs = INTS.filter(
    (x) =>
      ((aEq ? fa(x) <= 0 : fa(x) < 0) || (bEq ? fb(x) <= 0 : fb(x) < 0)) &&
      (cLow ? k! * x <= kb! : k! * x >= kb!),
  );
  need(xs.length > 0);
  const total = xs.reduce((s, x) => s + x, 0);
  return res(total, [p, q, r, t, kb! / k!, total]);
}
const PROMPTS = span(0, 7).map((form) => {
  const { aEq, bEq, cLow } = parts(form);
  return `세 집합 $A=\\{x\\mid x^2+@x+@${aEq ? "\\le" : "<"} 0\\}$, $B=\\{x\\mid x^2+@x+@${bEq ? "\\le" : "<"} 0\\}$, $C=\\{x\\mid @x${cLow ? "\\le" : "\\ge"} @\\}$에 대하여 집합 $(A\\cup B)\\cap C$에 속하는 모든 정수의 합을 구하시오.`;
});

export const inequalitySetsOps = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "부등식의 해의 집합의 합집합과 교집합",
  ability: "calculation",
  plan: "세 부등식을 풀어 A, B, C 를 구간으로 나타내고, A∪B 를 먼저 모은 뒤 C 와 겹치는 부분의 정수를 더한다.",
  why: "이차부등식을 풀 때 등호에 따라 끝점을 넣거나 빼고, 괄호대로 A∪B 를 먼저 모은 뒤 C 와의 교집합을 구해야 한다.",
  concepts: [7],
  pre: ["h1-02-26-c1"],
  signed: true,
  prompt: PROMPTS,
  args: [],
  more: {
    domain: "끝점 p < q, r < t 는 −6 ~ 12 의 0 이 아닌 정수, b 는 −6 ~ 12, C 의 x 의 계수 k 는 2 또는 3, 등호 꼴 여덟",
    when: "A, B 는 서로 만나지 않는다. C 의 끝점 b 는 A 안에 있고 B 는 C 안에 있다. 흔한 잘못 다섯의 합이 모두 정답과 다르다. 답이 되는 정수가 둘 이상이고 0 이 아닌 것이 둘 이상이다.",
    branch: "C 가 «≥» / «≤»",
    load: "정수 열 개 이하",
    each: () => {
      const out: Args[] = [];
      const ends = span(-6, 12).filter((x) => x !== 0);
      // `test`의 앞 세 거름(A, B 가 떨어짐 · b 가 A 안 · B 가 C 안)을 여기서 먼저 한다.
      for (const form of span(0, 7)) {
        const low = parts(form).cLow;
        for (const p of ends)
          for (const q of ends.filter((x) => x > p + 1 && x <= p + 7))
            for (const r of ends.filter((x) => (low ? x < p : x > q)))
              for (const t of ends.filter((x) => x > r && x <= r + 6 && (low ? x < p : true)))
                for (const b of span(p + 1, q - 1))
                  for (const k of [2, 3]) out.push([form, p, q, r, t, b, k]);
      }
      // 통과하는 조건이 많다 — 차시를 만드는 시간을 줄이려 앞의 6천 개만 본다.
      return spread(out, KEY).slice(0, 6000);
    },
    test: (...args) => {
      const [form, p, q, r, t, b] = args;
      const { cLow } = parts(form);
      if (!(q < r || t < p)) return "A 와 B 가 만난다";
      if (!(p < b && b < q)) return "C 의 끝점이 A 안이 아니다";
      if (cLow ? !(t < p) : !(q < r)) return "B 가 C 밖이다";
      const coef = [-(p + q), p * q, -(r + t), r * t];
      if (coef.some((c) => c === 0 || Math.abs(c) === 1) || Math.abs(p * q) > 60 || Math.abs(r * t) > 60)
        return "계수가 0 · ±1 이거나 크다";
      const right = pick(args);
      if (right.length < 2 || right.length > 10) return "답이 되는 정수가 알맞지 않다";
      if (right.filter((x) => x !== 0).length < 2) return "0 이 아닌 정수가 둘보다 적다";
      // B 에도 답이 되는 정수가 있다(B 가 비어 쓰이지 않는 조건이 되지 않게).
      if (!right.some((x) => between(x, r, t, parts(form).bEq))) return "B 에 정수가 없다";
      const total = sum(right);
      if (RULES.some((rule) => sum(pick(args, rule)) === total)) return "잘못해도 같은 답";
      return loose(build(...args), (sl, f) => check(sl, f));
    },
    count: 10,
    twin: (...args) => `${args.slice(0, 6).join(",")}`,
    same: (...args) => {
      const [form, p, q, r, t, b] = args;
      const { aEq, bEq, cLow } = parts(form);
      // 좌우를 뒤집으면 «≤» 의 C 가 «≥» 의 C 가 된다.
      const [P, Q, R, T, Bb] = cLow ? [-q, -p, -t, -r, -b] : [p, q, r, t, b];
      return [`Iops:${+aEq}${+bEq}|${Q - P},${R - P},${T - P},${Bb - P}`];
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

const fac = (e: number) => `(x${signed(-e)})`;
function build(...args: Args): HighCase {
  const [form, p, q, r, t, b, k] = args;
  const { aEq, bEq, cLow } = parts(form);
  const xs = pick(args);
  const total = sum(xs);
  const quad = (m: number, n: number) => `x^2${signed(m)}x${signed(n)}`;
  const rel = (eq: boolean) => (eq ? "\\le" : "<");
  const solve = (name: string, lo: number, hi: number, eq: boolean) =>
    `$${quad(-(lo + hi), lo * hi)}${rel(eq)} 0$에서 $${fac(lo)}${fac(hi)}${rel(eq)} 0$이므로 $${lo}${rel(eq)} x${rel(eq)} ${hi}$이다. 곧 $${name}=\\{x\\mid ${lo}${rel(eq)} x${rel(eq)} ${hi}\\}$이다.`;
  const cRel = cLow ? "\\le" : "\\ge";
  return {
    branch: cLow ? "C 가 «≤»" : "C 가 «≥»",
    form,
    slots: [-(p + q), p * q, -(r + t), r * t, k, k * b],
    answer: `$${total}$`,
    steps: [
      solve("A", p, q, aEq),
      solve("B", r, t, bEq),
      `$${k}x${cRel} ${k * b}$에서 $x${cRel} ${b}$이므로 $C=\\{x\\mid x${cRel} ${b}\\}$이다.`,
      `$(A\\cup B)\\cap C$의 원소는 $A$, $B$ 가운데 적어도 한 집합에 속하면서 $C$에도 속하는 수이다. 이런 정수는 ${xs
        .map((x) => `$${x}$`)
        .join(", ")}이다.`,
      `따라서 구하는 합은 $${sumTex(xs)}=${total}$이다.`,
    ],
  };
}
