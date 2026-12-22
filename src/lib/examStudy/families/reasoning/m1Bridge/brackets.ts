import {
  expression,
  linearSection,
  readExpression,
  type Linear,
} from "../m1Depth/linear";
import { read } from "../m1Depth/shared";
import { mark, medium } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Coefficients and constants of the visible expressions only. Neither
// record has a label identifying which of the two errors produced it.
const givens = [
  [3, 4, 6, -7, 2, 5, "상수"],
  [4, -5, 12, 3, 8, 7, "일차식"],
  [2, 8, -6, -5, 4, 9, "상수"],
  [5, -3, 10, -4, -4, 8, "일차식"],
  [6, 7, 2, -9, 12, -3, "상수"],
  [7, 2, 14, -1, 8, -5, "일차식"],
  [3, -5, -2, 8, 6, -6, "일차식"],
  [5, 1, 10, -8, 6, -2, "상수"],
  [2, 3, 12, 6, 4, -4, "일차식"],
  [4, 6, 8, 5, -6, -1, "상수"],
  [6, -4, 12, 3, 4, -5, "일차식"],
  [7, -6, 4, 4, 14, -2, "상수"],
  [8, 3, 16, 2, 6, 8, "상수"],
  [5, 4, -8, 7, 10, -5, "일차식"],
] as const;

function signed([a, b]: Linear, sign = 1) {
  const term = expression([sign * a, sign * b]);
  return term.startsWith("-") ? term : `+${term}`;
}

function make([
  a,
  b,
  c,
  d,
  e,
  h,
  kind,
]: (typeof givens)[number]): ReasoningCase {
  const base = expression([a, b]);
  const first: Linear = [c, d],
    second: Linear = [e, h];
  const twice = expression([2 * a, 2 * b]);
  const compare = (record: Linear) => {
    const output = expression([2 * a - record[0], 2 * b - record[1]]);
    const label = 2 * a === record[0] ? "상수" : "일차식";
    return `순서를 바꾼 결과가 $${expression(record)}$이면 바른 결과는 $(${twice})-(${expression(record)})=${twice}${signed(record, -1)}=${output}$이다. $x$의 계수가 $${2 * a - record[0]}$이므로 ${label}이다.`;
  };
  const reversed = (2 * a === c) === (kind === "상수") ? first : second;
  const missing = reversed === first ? second : first;
  const r = expression(reversed),
    s = expression(missing);
  const p: Linear = [
    (reversed[0] - missing[0]) / 2,
    (reversed[1] - missing[1]) / 2,
  ];
  const q: Linear = [a - p[0] - missing[0], b - p[1] - missing[1]];
  const u = expression(p),
    v = expression(q);
  const doubleP = expression([2 * p[0], 2 * p[1]]);
  const original = expression([a - p[0] + q[0], b - p[1] + q[1]]);
  const answer = `$p=${u}$, $q=${v}$, 바른 결과 $${original}$`;
  return {
    parameters: { base: [a, b], records: [first, second], kind },
    branch:
      kind === "상수"
        ? "문자항이 없어지는 결과 선택"
        : "문자항이 없어지는 결과 제외",
    content: `$p$, $q$는 $x$에 대한 일차식이다. $(${base})-(p-q)$를 바르게 계산하여 정리한 결과는 ${kind}이다. 한 사람은 뒤의 괄호를 지워 $(${base})-p-q$로, 다른 사람은 괄호 안의 순서를 바꾸어 $(${base})-(q-p)$로 계산했다.\n\n두 사람이 얻은 식은 $${expression(first)}$, $${expression(second)}$인데 어느 쪽이 누구의 것인지 모른다. $p$, $q$와 바르게 계산한 결과를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `바른 식의 뒤쪽은 $-(p-q)=-p+q$이고, 순서를 바꾼 식의 뒤쪽은 $-(q-p)=-q+p$이다. 두 식을 더하면 $p$, $q$가 모두 없어지므로 합은 $2(${base})=${twice}$이다. 따라서 이 합에서 순서를 바꾼 결과를 빼면 바른 결과가 된다.`,
      compare(first),
      compare(second),
      `바른 결과가 ${kind}이므로 순서를 바꾼 결과는 $${r}$이고, 괄호를 지운 결과는 $${s}$이다. 두 식에서 $${base}$와 $-q$는 같고 $p$의 부호만 반대이므로 앞의 식에서 뒤의 식을 빼면 $p-(-p)=2p$가 남는다.`,
      `따라서 $2p=(${r})-(${s})=${r}${signed(missing, -1)}=${doubleP}$이다. 각 항을 $2$로 나누면 $p=(${doubleP})\\div 2=${u}$이다.`,
      `괄호를 지운 식에서 $(${base})-p-q=${s}$이므로 $q=(${base})-p-(${s})$이다. 여기에 $p$를 넣으면 $q=(${base})-(${u})-(${s})=${base}${signed(p, -1)}${signed(missing, -1)}=${v}$이다.`,
      `구한 두 식을 다시 넣으면 괄호를 지운 식은 $${base}${signed(p, -1)}${signed(q, -1)}=${s}$이고, 순서를 바꾼 식은 $${base}${signed(q, -1)}${signed(p)}=${r}$이다. 두 기록이 모두 맞고 $p$, $q$는 각각 일차식이다.`,
      `바른 계산은 $(${base})-(p-q)=${base}${signed(p, -1)}${signed(q)}=${original}$이다. 따라서 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `바른 식과 순서를 바꾼 식의 합이 $${twice}$임을 이용해 두 기록 중 $${r}$을 골랐다.`,
        `$-(p-q)$와 $-(q-p)$의 괄호를 각각 바르게 풀었다.`,
        `두 기록을 번갈아 순서를 바꾼 결과로 놓고 $p-q$를 각각 구한 뒤 처음 식에서 빼어 ${kind === "상수" ? "상수가" : "일차식이"} 되는 경우를 선택했다.`,
        `괄호를 지운 식을 바른 식과 더해도 $q$까지 없어져 $${twice}$이 된다고 보았다.`,
      ),
      mark(
        `두 기록에서 $-q$가 같다는 점을 이용해 $2p=${doubleP}$에서 $p=${u}$를 구했다.`,
        `순서를 바꾼 결과에서 괄호를 지운 결과를 빼면 $2p$가 남음을 보였다.`,
        `두 기록을 더한 식에서 $q$를 먼저 구한 뒤 $(${base})-p-q=${s}$에 대입해 $p$를 구했다.`,
        `두 기록을 반대 순서로 빼서 $p=${expression([-p[0], -p[1]])}$라고 했다.`,
      ),
      mark(
        `$q=${v}$를 구하고 두 기록과 바른 결과 $${original}$을 모두 확인했다.`,
        `괄호를 지운 식에서 $q=(${base})-p-(${s})$를 얻었다.`,
        `$q=(${base})+p-(${r})$를 이용해 구하고 바른 식과 괄호를 지운 식의 차가 $2q$인지 대조했다.`,
        `바른 식을 계산할 때 $q$를 더해야 하는데 빼서 $${s}$를 답으로 썼다.`,
      ),
    ],
  };
}

// Solve at two values of x. The two point values determine each linear
// expression uniquely, even if a new prompt produces half-integer terms.
function fromDoubles(atZero: number, atOne: number) {
  const show = (v: number) =>
    v % 2 === 0 ? String(Math.abs(v) / 2) : `\\frac{${Math.abs(v)}}{2}`;
  const m = atOne - atZero;
  if (!m) return (atZero < 0 ? "-" : "") + show(atZero);
  return (
    (m < 0 ? "-" : "") +
    (Math.abs(m) === 2 ? "" : show(m)) +
    "x" +
    (atZero ? (atZero < 0 ? "-" : "+") + show(atZero) : "")
  );
}

export const brackets = medium({
  id: "reasoning-m1-bridge-brackets",
  section: linearSection,
  title: "괄호를 지운 계산과 안쪽 순서를 바꾼 계산",
  insight:
    "두 잘못된 결과 중 어느 쪽을 바른 식과 더해야 $p$, $q$가 사라지는지 판단한다. 두 기록을 빼면 한 일차식만 두 배로 남는다는 점으로 원래 식들을 복원한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [base, kind, again, last, r, s] = read(
      content,
      figure,
      /^\$p\$, \$q\$는 \$x\$에 대한 일차식이다\. \$\(([^$()]+)\)-\(p-q\)\$를 바르게 계산하여 정리한 결과는 (일차식|상수)이다\. 한 사람은 뒤의 괄호를 지워 \$\(([^$()]+)\)-p-q\$로, 다른 사람은 괄호 안의 순서를 바꾸어 \$\(([^$()]+)\)-\(q-p\)\$로 계산했다\.\n\n두 사람이 얻은 식은 \$([^$]+)\$, \$([^$]+)\$인데 어느 쪽이 누구의 것인지 모른다\. \$p\$, \$q\$와 바르게 계산한 결과를 구하고 그 이유를 설명하시오\.$/,
    );
    if (base !== again || base !== last)
      throw Error("첫 일차식이 일치하지 않습니다.");
    const [A, B, C] = [base, r, s].map(readExpression);
    const evaluate = ([m, k]: Linear, x: number) => m * x + k;
    const answers: string[] = [];
    for (const dropped of [B, C]) {
      const rows = [0, 1].map((x) => {
        const start = evaluate(A, x);
        const twiceQ = 2 * start - evaluate(B, x) - evaluate(C, x);
        const twiceP = 2 * (start - evaluate(dropped, x)) - twiceQ;
        return [twiceP, twiceQ, 2 * start - twiceP + twiceQ];
      });
      const [p, q, result] = rows[0].map((_, i) =>
        fromDoubles(rows[0][i], rows[1][i]),
      );
      if (
        !p.includes("x") ||
        !q.includes("x") ||
        result.includes("x") !== (kind === "일차식")
      )
        continue;
      answers.push(`$p=${p}$, $q=${q}$, 바른 결과 $${result}$`);
    }
    if (answers.length !== 1)
      throw Error("기록이 두 일차식을 하나로 정하지 못합니다.");
    return answers[0];
  },
});
