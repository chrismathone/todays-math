/**
 * 심화상 · 서술형 — 설계 29 «함수방정식에서 f(x) 의 꼴을 정함»: 모든 실수 x, y 에 대한 등식과 함숫값 하나에서 음수의
 * 함숫값을 구한다. 대입으로 f(0) · f(−x) 를 정하고, 그 꼴로 묻는 값까지 간다.
 * 결정적인 판단(둘 이상):
 * - x=y=0 에서 f(0) 이 0 또는 1 — f(0)=0 이면 y=0 을 넣어 f 가 늘 0 이 되어 주어진 함숫값과 어긋나므로 버린다(경우 나누기).
 * - 곱의 꼴 f(x+y)=f(x)f(y): f(x)=f(x/2)² ≥ 0 이고 f(x)f(−x)=f(0)=1 이라 f(x)>0 — 그래서 f(1)²(또는 f(2)²)에서 음의 값을
 *   버린다(둘째 경우 나누기). f(−x)=1/f(x).
 * - 합과 차의 꼴 f(x+y)+f(x−y)=2f(x)f(y): x=0 에서 f(−y)=f(y)(짝 함수) — 묻는 음수를 양수로 옮기고 x=y=1 · x=2, y=1 로 올라간다.
 * 흔한 오해(끝까지 풀어 다른 답 — test 가 문항마다 본다): 곱의 꼴은 «음의 f(1) 을 버리지 않음 · f(−x)=−f(x) · f(−x)=f(x)»,
 * 합과 차의 꼴은 «f(0) 을 구하지 않고 f(2)=2f(1)² · f(−x)=−f(x)».
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec, type Marked } from "../../spec";
import { fracText, steady, wrap } from "./kit";

const VALUE = "m2-04-01-c3";

/** 꼴(0 곱 · 1 합과 차), 주어진 수 p, 밑 b(곱의 꼴은 f(1)=b, 합과 차의 꼴은 f(1)=b), 묻는 수 q(음수) */
type A = [form: number, p: number, b: number, q: number];
const EQS = ["f(x+y)=f(x)f(y)", "f(x+y)+f(x-y)=2f(x)f(y)"] as const;
const FORMS = [
  "곱의 꼴 f(x+y)=f(x)f(y)",
  "합과 차의 꼴 f(x+y)+f(x−y)=2f(x)f(y)",
];
/** 합과 차의 꼴에서 f(1)=v 일 때 f(n)(n ≥ 0) — f(n+1)=2f(n)v−f(n−1) */
function cosAt(v: number, n: number) {
  let [a, b] = [1, v];
  for (let i = 0; i < n; i++) [a, b] = [b, 2 * b * v - a];
  return a;
}
/** 곱의 꼴의 답(분자 1, 분모 b^|q|)과 합과 차의 꼴의 답 */
const answerOf = (form: number, b: number, q: number): [number, number] =>
  form ? [cosAt(b, -q), 1] : [1, b ** -q];
const ansText = ([u, d]: readonly [number, number]) => fracText(u, d);
/** 주어진 값: 곱의 꼴은 f(p)=b^p, 합과 차의 꼴은 f(1)=b */
const givenOf = (form: number, p: number, b: number) => (form ? b : b ** p);
const slotsOf = (form: number, p: number, b: number, q: number) => [
  EQS[form]!,
  String(p),
  String(givenOf(form, p, b)),
  String(q),
];
/** 인쇄된 칸에서 꼴 · 밑 · 묻는 수를 다시 읽는다. 곱의 꼴은 주어진 값이 양의 정수의 p제곱이어야 한다. */
function readSlots([e, pt, vt, qt]: readonly string[]) {
  const form = EQS.indexOf(String(e).trim() as (typeof EQS)[number]);
  need(form >= 0, `등식을 읽지 못했다: ${e}`);
  const [p, v, q] = [pt, vt, qt].map(Number) as [number, number, number];
  need([p, v, q].every(Number.isInteger) && q < 0 && p > 0, "정수가 아니다");
  if (form) {
    need(p === 1 && v !== 0, "합과 차의 꼴은 f(1)");
    return { form, p, b: v, q };
  }
  const b = Math.round(v ** (1 / p));
  need(b > 1 && b ** p === v, "f(1) 이 정수가 아니다");
  return { form, p, b, q };
}
const solveSlots = (slots: readonly string[]) => {
  const { form, b, q } = readSlots(slots);
  return ansText(answerOf(form, b, q));
};
/** 흔한 오해의 답(끝까지 푼 값의 글) */
function wrongsOf(form: number, p: number, b: number, q: number): string[] {
  const k = -q;
  if (form) {
    // f(0) 을 구하지 않고 x=y=1 에서 f(2)=2f(1)² 로 보고 짝 함수로 내려감
    const f2 = 2 * b * b;
    const f3 = 2 * f2 * b - b;
    // 셋째: f(2)+f(0) 의 f(0) 을 옮길 때 부호를 바꿈(k=2) · f(3)+f(1) 의 f(1) 을 옮기지 않음(k=3)
    const slip = k === 2 ? 2 * b * b + 1 : 2 * cosAt(b, 2) * b;
    return [`${k === 2 ? f2 : f3}`, `${-cosAt(b, k)}`, `${slip}`];
  }
  const ans = ansText([1, b ** k]);
  return [
    // 음의 f(1)(p=4 이면 음의 f(2))을 버리지 않음 — 두 값
    `\\pm ${ans}`,
    `${-(b ** k)}`,
    `${b ** k}`,
    // f(0)=f(0)+f(0) 으로 넣어 f(0)=0, f(k)f(q)=0 에서 f(q)=0
    "0",
  ];
}

export const funcEquation = spec<A>({
  key: "functional-equation-value-by-substitution",
  format: "서술형",
  difficulty: "심화상",
  title: "함수방정식에서 대입으로 정하는 음수의 함숫값",
  ability: "reasoning",
  plan: "x=y=0 을 넣어 f(0) 의 두 후보를 얻고 하나를 버린 뒤, x 와 −x(또는 x=0)를 넣어 f(−x) 를 f(x) 로 나타내고, 주어진 함숫값에서 차례로 올라가 묻는 값을 구한다.",
  why: "모든 실수 x, y 에서 성립하는 등식은 어떤 수를 넣어도 참이므로, 0 · −x 같은 수를 넣어 f(0) 과 f(−x) 의 꼴을 정할 수 있다. 이때 나온 후보가 주어진 함숫값과 어긋나면 버려야 한다.",
  concepts: [3],
  pre: [VALUE],
  prompt:
    "실수 전체의 집합에서 정의된 함수 $f$가 모든 실수 $x$, $y$에 대하여 $@$를 만족시키고 $f(@)=@$일 때, $f(@)$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "곱의 꼴: 주어진 수 2 · 4, 밑 2 ~ 5, 묻는 수 −1 ~ −3 / 합과 차의 꼴: f(1)=2 · 3 · 4, 묻는 수 −2 · −3",
    when: "곱의 꼴은 주어진 수가 짝수라 음의 후보가 생기고, 그 음의 후보를 버리지 않으면 답이 둘이 된다(묻는 수가 −2 이고 주어진 수가 2 이면 후보가 같아져 뺀다). 합과 차의 꼴은 f(0) 을 빼고 풀거나 f(−x)=−f(x) 로 보면 다른 답이다. 답이 발문에 보이지 않고, 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: FORMS.join(" / "),
    load: "답의 분모는 125 이하, 정수 답은 250 이하",
    each: () => {
      const out: A[] = [];
      for (const p of [2, 4])
        for (const b of [2, 3, 4, 5])
          for (const q of [-1, -2, -3]) out.push([0, p, b, q]);
      for (const b of [2, 3, 4])
        for (const q of [-2, -3]) out.push([1, 1, b, q]);
      return out;
    },
    test: (form, p, b, q) => {
      const ans = ansText(answerOf(form, b, q));
      const slots = slotsOf(form, p, b, q);
      const [u, d] = answerOf(form, b, q);
      return (
        (d > 125 && "분모가 큼") ||
        (Math.abs(u) > 250 && "답이 큼") ||
        (!form && p === 2 && q === -2 && "음의 후보를 버리지 않아도 같은 답") ||
        (!form && p === 4 && b > 3 && "주어진 값이 큼") ||
        (wrongsOf(form, p, b, q).includes(ans) && "틀리게 풀어도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 그 실수를 따라 다시 푼다(wrongsOf 의 식을 쓰지 않고).
    // 합과 차의 꼴: f(n+1)=2f(n)f(1)−f(n−1) 을 f(0) 의 잘못 둔 값으로 돌린다 — f(0) 을 안 씀은 f(0)=0, 부호를 바꿈은 f(0)=−1,
    // f(1) 을 안 옮김은 f(3)=2f(2)f(1). 곱의 꼴: 제곱근의 두 부호를 모두 남긴 값의 모음이 둘인지, 홀함수로 본 값.
    audit: (form, p, b, q) => {
      const k = -q;
      const w = wrongsOf(form, p, b, q);
      const ans = ansText(answerOf(form, b, q));
      const rec = (f0: number, n: number) => {
        let [u, v] = [f0, b];
        for (let i = 1; i < n; i++) [u, v] = [v, 2 * v * b - u];
        return n ? v : f0;
      };
      if (form) {
        const right = rec(1, k);
        const want = [
          `${rec(0, k)}`,
          `${-right}`,
          `${k === 2 ? rec(-1, 2) : 2 * rec(1, 2) * b}`,
        ];
        if (`${right}` !== ans) return `다시 푼 답이 다름 ${right} ${ans}`;
        if (want.some((v, i) => v !== w[i]))
          return `오답을 다시 푼 값이 다름 ${want} ${w}`;
        return want.includes(ans) && "오답이 정답과 같음";
      }
      // 주어진 f(p) 에서 제곱근을 거슬러 f(1)(묻는 수가 −2 이고 p=4 이면 f(2))의 두 부호를 모두 남긴다.
      const roots = p === 2 || k !== 2 ? [b, -b] : [b * b, -b * b];
      const step = p === 2 || k !== 2 ? k : 1;
      const values = new Set(roots.map((r) => 1 / r ** step));
      if (values.size !== 2) return "음의 후보를 남겨도 값이 하나";
      if (w[0] !== `\\pm ${ans}`) return "두 값의 글이 다름";
      if (w[1] !== `${-(b ** k)}` || w[2] !== `${b ** k}`)
        return "홀 · 짝으로 본 값이 다름";
      return w.slice(1).includes(ans) && "오답이 정답과 같음";
    },
    twin: (...a) => a.join("|"),
    // 곱의 꼴은 (주어진 수, 묻는 수, 밑), 합과 차의 꼴은 (묻는 수, f(1)) — f(1) 의 부호만 바꾼 것은 짝 · 홀이 같아 같은 문항이다.
    same: (form, p, b, q) => [`h2f1:funceq:${form}|${p}|${q}|${Math.abs(b)}`],
    count: 8,
  },
  make(form, p, b, q) {
    const k = -q;
    const ans = ansText(answerOf(form, b, q));
    const wrongs = wrongsOf(form, p, b, q);
    const given = givenOf(form, p, b);
    const zero: Marked = form
      ? [
          `$x=y=0$을 넣으면 $2f(0)=2\\{f(0)\\}^2$이므로 $f(0)=0$ 또는 $f(0)=1$이다. $f(0)=0$이면 $y=0$을 넣어 $2f(x)=2f(x)f(0)=0$, 곧 모든 실수 $x$에 대하여 $f(x)=0$이 되어 $f(1)=${b}$에 어긋난다. 따라서 $f(0)=1$이다.`,
          `$f(0)=0$ 또는 $f(0)=1$을 얻었으나 $f(0)=0$을 버리는 까닭을 밝히지 않았다.`,
          `$y=0$을 넣어 $2f(x)=2f(x)f(0)$에서 $f(1)=${b}\\ne 0$이므로 $f(0)=1$이라고 바로 써도 된다.`,
          `$f(0)$을 구하지 않고 $x=y=1$에서 $f(2)=2\\{f(1)\\}^2=${2 * b * b}$로 보았다. 끝까지 풀어 $f(${q})=${wrongs[0]}$로 답했다.`,
          undefined,
          { evidence: "$f(0)$의 두 후보와 $f(0)=0$을 버리는 까닭" },
        ]
      : [
          `$x=y=0$을 넣으면 $f(0)=\\{f(0)\\}^2$이므로 $f(0)=0$ 또는 $f(0)=1$이다. $f(0)=0$이면 $y=0$을 넣어 $f(x)=f(x)f(0)=0$, 곧 모든 실수 $x$에 대하여 $f(x)=0$이 되어 $f(${p})=${given}$에 어긋난다. 따라서 $f(0)=1$이다.`,
          `$f(0)=0$ 또는 $f(0)=1$을 얻었으나 $f(0)=0$을 버리는 까닭을 밝히지 않았다.`,
          `$y=0$을 넣어 $f(${p})=f(${p})f(0)$에서 $f(${p})=${given}\\ne 0$이므로 $f(0)=1$이라고 바로 써도 된다.`,
          `$x=y=0$을 넣을 때 $f(0)=f(0)+f(0)$으로 보아 $f(0)=0$을 얻고, $x=${k}$, $y=${q}$에서 $f(${k})f(${q})=0$이므로 $f(${q})=0$으로 답했다.`,
          undefined,
          { evidence: "$f(0)$의 두 후보와 $f(0)=0$을 버리는 까닭" },
        ];
    const open = `주어진 등식은 모든 실수 $x$, $y$에 대하여 성립하므로 $x$, $y$에 어떤 실수를 넣어도 성립한다. 먼저 $f(0)$을 정하고, 이어서 $f(-x)$를 $f(x)$로 나타낸 뒤 주어진 함숫값에서 $f(${-q})$까지 구한다.`;
    if (form) {
      const f2 = cosAt(b, 2);
      const f3 = cosAt(b, 3);
      return {
        branch: FORMS[1]!,
        slots: slotsOf(form, p, b, q),
        answer: `$${ans}$`,
        steps: [
          open,
          zero,
          [
            `$x=0$을 넣으면 $f(y)+f(-y)=2f(0)f(y)$이고 $f(0)=1$이므로 $f(y)+f(-y)=2f(y)$, 곧 모든 실수 $y$에 대하여 $f(-y)=f(y)$이다.`,
            `$x=0$을 넣은 식을 썼으나 $f(-y)=f(y)$로 정리하지 않았다.`,
            `$x=0$ 대신 $x$와 $y$의 자리를 바꾸어 $f(x+y)+f(y-x)=2f(y)f(x)$와 처음 식을 견주어 $f(y-x)=f(x-y)$를 얻어도 되고, 모든 실수 $y$ 대신 묻는 값에 필요한 수만 넣어 $x=0$, $y=${k}$에서 $f(${q})=f(${k})$를 보여도 된다.`,
            `$f(-x)=-f(x)$로 보았다. 끝까지 풀어 $f(${q})=${wrongs[1]}$로 답했다.`,
            undefined,
            { evidence: "$x=0$을 넣어 얻은 $f(-y)=f(y)$" },
          ],
          [
            k === 2
              ? `$x=y=1$을 넣으면 $f(2)+f(0)=2\\{f(1)\\}^2$이므로 $f(2)=2\\times ${wrap(b)}^2-1=${f2}$이다.`
              : `$x=y=1$을 넣으면 $f(2)+f(0)=2\\{f(1)\\}^2$이므로 $f(2)=2\\times ${wrap(b)}^2-1=${f2}$이다. $x=2$, $y=1$을 넣으면 $f(3)+f(1)=2f(2)f(1)$이므로 $f(3)=2\\times ${f2}\\times ${wrap(b)}-${wrap(b)}=${f3}$이다.`,
            `$f(${k})$를 구하는 식을 세웠으나 값을 끝까지 구하지 않았다.`,
            `$f(-y)=f(y)$이므로 $f(${q})$를 구하는 대신 $x=${q + 1}$, $y=-1$ 따위의 음수를 넣어 같은 차례로 내려가도 된다.`,
            k === 2
              ? `$f(2)+f(0)=2\\{f(1)\\}^2$에서 $f(0)$을 옮길 때 부호를 바꾸어 $f(2)=${2 * b * b}+1=${wrongs[2]}$로 보았다. 끝까지 풀어 $f(${q})=${wrongs[2]}$로 답했다.`
              : `$f(3)+f(1)=2f(2)f(1)$에서 $f(1)$을 옮기지 않아 $f(3)=2\\times ${f2}\\times ${wrap(b)}=${wrongs[2]}$로 보았다. 끝까지 풀어 $f(${q})=${wrongs[2]}$로 답했다.`,
            undefined,
            { evidence: `$f(${k})$의 값` },
          ],
          `따라서 $f(${q})=f(${k})=${ans}$이다.`,
        ],
      };
    }
    const half = p === 4;
    return {
      branch: FORMS[0]!,
      slots: slotsOf(form, p, b, q),
      answer: `$${ans}$`,
      answerError: `음의 값의 후보를 버리지 않아 $f(${q})=${wrongs[0]}$로 두 값을 답했다.`,
      steps: [
        open,
        zero,
        // 재검토 msg_66e1fd822b45 8 · 9: 기준 2 는 f(−t)=1/f(t) 까지만 보고, 함숫값이 양수인 까닭과 음의 값을 버리는 것은
        // 기준 3 에서만 본다(한 실수를 두 번 깎지 않는다). 묻는 값에 필요한 수만 넣어 보인 풀이도 받는다.
        [
          `$x=t$, $y=-t$를 넣으면 $f(t)f(-t)=f(0)=1$이므로 $f(t)\\ne 0$이고 $f(-t)=\\dfrac{1}{f(t)}$이다.`,
          `$x=t$, $y=-t$를 넣은 식을 썼으나 $f(-t)=\\dfrac{1}{f(t)}$로 정리하지 않았다.`,
          `모든 실수 $t$ 대신 묻는 값에 필요한 수만 넣어 $f(${k})f(${q})=f(0)=1$에서 $f(${q})=\\dfrac{1}{f(${k})}$를 보여도 된다.`,
          `$f(-x)=-f(x)$로 보았다. 끝까지 풀어 $f(${q})=${wrongs[1]}$로 답했다.`,
          undefined,
          { evidence: "$f(-t)=\\dfrac{1}{f(t)}$" },
        ],
        [
          `$x=y=\\dfrac{t}{2}$를 넣으면 $f(t)=\\left\\{f\\left(\\dfrac{t}{2}\\right)\\right\\}^2\\ge 0$이고 $f(t)\\ne 0$이므로 모든 실수 $t$에 대하여 $f(t)>0$이다. ${
            half
              ? `$x=y=2$를 넣으면 $f(4)=\\{f(2)\\}^2=${given}$이고 $f(2)>0$이므로 $f(2)=${b * b}$이다.${k === 2 ? "" : ` $x=y=1$을 넣으면 $f(2)=\\{f(1)\\}^2$이고 $f(1)>0$이므로 $f(1)=${b}$이다.`}`
              : `$x=y=1$을 넣으면 $f(2)=\\{f(1)\\}^2=${given}$이고 $f(1)>0$이므로 $f(1)=${b}$이다.`
          }`,
          `제곱하여 주어진 값이 되는 수를 구했으나 함숫값이 양수임을 밝혀 음의 값을 버리지 않았다.`,
          `모든 실수 $t$ 대신 묻는 값에 필요한 수만 ${half ? "$f(2)=\\{f(1)\\}^2$" : "$f(1)=\\left\\{f\\left(\\dfrac{1}{2}\\right)\\right\\}^2$"}과 $f(${half ? 2 : 1})\\ne 0$으로 $f(${half ? 2 : 1})>0$을 보여도 되고, 그 뒤 $f(${half ? 2 : 1})=\\sqrt{${half ? given : b * b}}$로 바로 써도 된다.`,
          half && k === 2
            ? `$f(2)=-${b * b}$를 버리지 않아 $f(2)=\\pm ${b * b}$로 두 값을 남겼다. 끝까지 풀어 $f(${q})=${wrongs[0]}$로 답했다.`
            : `$f(1)=-${b}$를 버리지 않아 $f(1)=\\pm ${b}$로 두 값을 남겼다. 끝까지 풀어 $f(${q})=${wrongs[0]}$로 답했다.`,
          undefined,
          { evidence: "함숫값이 양수인 까닭과 음의 값을 버리고 얻은 함숫값" },
        ],
        // 재검토 10: f(2) 는 위 줄에서 구했으므로 되풀이하지 않는다.
        `${k === 3 ? `$x=2$, $y=1$을 넣으면 $f(3)=f(2)f(1)=${b * b}\\times ${b}=${b ** 3}$이다. ` : ""}따라서 $f(${q})=\\dfrac{1}{f(${k})}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 등식 · 주어진 값 · 묻는 수를 읽어 f(0)=1, 꼴에 따라 f(−x) 를 정해 묻는 값을 다시 구한다.
    const { form, p, b, q } = readSlots(slots.map(String));
    const [u, d] = answerOf(form, b, q);
    return form
      ? res(
          num(u),
          [eq("f(0)", num(1))],
          [eq("f(0)", num(1))],
          [eq(`f(${-q})`, num(u))],
        )
      : res(
          num(u, d),
          [eq("f(0)", num(1))],
          [eq("f(0)", num(1))],
          [q === -2 && p === 4 ? eq("f(2)", num(b * b)) : eq("f(1)", num(b))],
        );
  },
});
