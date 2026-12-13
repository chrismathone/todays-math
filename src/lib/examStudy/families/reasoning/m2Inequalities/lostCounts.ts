import type { ReasoningCase } from "../types";
import {
  applications,
  coefficient,
  integers,
  less,
  list,
  mark,
  medium,
  read,
  signed,
} from "./common";

// Two counts were preserved, but not which inequality they belonged to.
const records = [
  [3, false, 1, 2, 4, false, 29, 1, 3, 4],
  [9, true, 1, -3, 4, false, 87, 1, 6, 7],
  [3, false, 1, 4, 4, true, 52, 1, 6, 10],
  [5, true, 1, -5, 6, true, 41, 1, 2, 3],
  [8, false, 2, 6, 3, false, 28, 1, 2, 6],
  [6, true, 2, -2, 5, false, 59, 1, 6, 8],
  [6, false, 2, 3, 4, true, 50, 1, 5, 9],
  [9, true, 2, -4, 7, true, 84, 1, 5, 8],
  [6, false, 1, 5, 7, false, 77, 2, 2, 5],
  [3, true, 1, -6, 9, false, 85, 2, 3, 6],
  [4, false, 1, 2, 5, true, 86, 2, 5, 9],
  [4, true, 1, -3, 6, true, 74, 2, 2, 6],
] as const;
const intro =
  "정수 $k$에 대하여 다음 두 일차부등식을 각각 만족하는 자연수 $x$의 개수를 적었다";
const ask =
  "각 개수가 어느 부등식에서 나온 것인지 모를 때 가능한 $k$를 모두 구하고 그 이유를 설명하시오";
const interval = (l: number, variable: string, h: number) =>
  `${l}\\le ${variable}\\le ${h}`;

function make([
  p,
  left,
  a,
  s,
  q,
  right,
  c,
  b,
  m,
  n,
]: (typeof records)[number]): ReasoningCase {
  const f = `${coefficient(a)}k${signed(s)}`,
    g = `${c}-${coefficient(b)}k`;
  const order = (u: number, v: number) => {
    const minF = p * u + Number(!left),
      maxF = p * (u + 1) - Number(left);
    const minG = q * v + Number(!right),
      maxG = q * (v + 1) - Number(right);
    const low = Math.ceil((minF - s) / a),
      high = Math.floor((maxF - s) / a);
    const lower = Math.ceil((c - maxG) / b),
      upper = Math.floor((c - minG) / b);
    const start = Math.max(low, lower),
      end = Math.min(high, upper);
    const values = integers(start, end);
    const steps = [
      `(가)의 해가 $${u}$개라면 $${p}\\times ${u}=${p * u}$, $${p}\\times ${u + 1}=${p * (u + 1)}$에서 $${interval(minF, f, maxF)}$이다. 각 변에서 $${s}$을 빼고 ${a === 1 ? "정리하면" : `$${a}$로 나누어 정수만 남기면`} $${interval(low, "k", high)}$이다.`,
      `(나)의 해가 $${v}$개라면 $${q}\\times ${v}=${q * v}$, $${q}\\times ${v + 1}=${q * (v + 1)}$에서 $${interval(minG, g, maxG)}$이다. 각 변에서 $${c}$를 빼고 $-${b}$로 나누어 방향을 바꾸면 정수 범위는 $${interval(lower, "k", upper)}$이다.`,
      values.length
        ? `두 범위에 모두 드는 정수는 ${list(values)}이다. 이때 두 식에서 마지막으로 가능한 자연수는 차례로 $${u}$, $${v}$이고 그다음 자연수부터는 모두 제외된다.`
        : `두 조건을 모두 만족하려면 $k\\ge ${start}$이면서 $k\\le ${end}$이어야 한다. $${start}>${end}$이므로 이 순서는 불가능하다.`,
    ];
    return { steps, values, low, high, lower, upper };
  };
  const one = order(m, n),
    two = order(n, m);
  const possible = [...one.values, ...two.values].sort((x, y) => x - y);
  const answer = list(possible);
  const example = possible[0];
  return {
    parameters: { p, left, a, s, q, right, c, b, m, n },
    branch: one.values.length
      ? two.values.length
        ? "두 순서 가능"
        : "작은 개수가 먼저"
      : "큰 개수가 먼저",
    content: `${intro}. (가) $${p}x${less(left)}${f}$. (나) $${q}x${less(right)}${g}$. 남은 기록은 작은 것부터 $${m}$개, $${n}$개이다. ${ask}.`,
    answer,
    steps: [
      `두 식의 좌변은 $x$가 $1$씩 커질 때마다 각각 $${p}$, $${q}$씩 커진다. 자연수인 해가 $t$개라면 $x=t$는 해이고 $x=t+1$은 해가 아니어야 한다. 반대로 이 두 조건이 맞으면 $1$부터 $t$까지만 해가 된다.`,
      `우변은 정수이다. $<$이면 우변은 마지막 해에서의 좌변보다 적어도 $1$ 크고 다음 좌변과는 같아도 된다. $\\le$이면 마지막 좌변과 같아도 되지만 다음 좌변보다 적어도 $1$ 작아야 한다.`,
      ...one.steps,
      ...two.steps,
      `개수를 짝지을 수 있는 두 순서를 모두 확인했으므로 가능한 정수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `자연수 해가 $t$개일 조건을 $t$와 $t+1$에서 비교하고 두 식에 맞게 정수 경계의 등호를 처리했다.`,
        `(가)의 해가 $${m}$개이면 $x=${m}$은 해이고 $x=${m + 1}$은 해가 아님을 밝혔다.`,
        `각 부등식을 $x$에 대하여 푼 뒤 $${m}$과 $${m + 1}$ 사이에서 해의 개수가 바뀌는 쪽을 구별했다.`,
        `(가)에서 $${f}=${p * m}$일 때 $x=${m}$을 ${left ? "제외했다" : "포함했다"}.`,
      ),
      mark(
        `(가)의 해가 $${m}$개, (나)의 해가 $${n}$개일 때 $${interval(one.low, "k", one.high)}$와 $${interval(one.lower, "k", one.upper)}$를 비교했다.`,
        `(가)의 해가 $${m}$개일 조건 $${interval(one.low, "k", one.high)}$를 얻었다.`,
        `(가)의 해가 $${m}$개인 정수 $k$를 나열하고 각각 $${g}$와 $${q * n}$, $${q * (n + 1)}$을 비교했다.`,
        `$${g}$의 범위를 바꿀 때 $-${b}$로 나누고도 방향을 그대로 두었다.`,
      ),
      mark(
        `순서를 바꾸어 $${interval(two.low, "k", two.high)}$와 $${interval(two.lower, "k", two.upper)}$의 공통 부분을 확인하고 두 순서의 결과를 합쳤다.`,
        `순서를 바꾸어 (나)의 해가 $${m}$개일 조건 $${interval(two.lower, "k", two.upper)}$를 얻었다.`,
        `두 개수 중 어느 것이 (가)에 해당하는지 나누고 $k=${example}$ 등 후보마다 두 개수를 직접 세어 확인했다.`,
        `작은 수부터 적은 것을 식의 순서로 오해해 (가)의 해가 $${n}$개일 가능성을 검토하지 않았다.`,
      ),
    ],
  };
}

export const lostCounts = medium({
  id: "reasoning-m2-inequalities-lost-counts",
  section: applications,
  title: "두 부등식의 자연수 해 개수와 지워진 순서",
  insight:
    "마지막 해와 처음으로 빠지는 자연수를 이용해 두 개수에서 거꾸로 정수 범위를 찾아야 한다. 한쪽의 개수가 늘면 다른 쪽은 줄 수 있어 두 배치를 따로 확인해야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [, [P, op, A, S], [Q, rel, C, B], [M, N]] = read(
      content,
      figure,
      intro,
      /\(가\) \$([2-9])x(<|\\le )([2-9]?)k([+-][1-9]\d?)\$/,
      /\(나\) \$([2-9])x(<|\\le )([1-9]\d{0,2})-([2-9]?)k\$/,
      /남은 기록은 작은 것부터 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개이다/,
      ask,
    );
    const [p, a, s, q, c, b, m, n] = [P, A || 1, S, Q, C, B || 1, M, N].map(
      Number,
    );
    if (m >= n) throw Error("기록한 두 개수의 순서를 확인하세요.");
    // Both counts are positive. Testing x=1 gives finite outer bounds
    // independent of the two recorded counts. Count directly up to n+1.
    const count = (multiple: number, comparison: string, rhs: number) => {
      let x = 1;
      while (
        x <= n + 1 &&
        (comparison === "<" ? multiple * x < rhs : multiple * x <= rhs)
      )
        x++;
      return x - 1;
    };
    const valid: number[] = [];
    for (let k = Math.ceil((p - s) / a); k <= Math.floor((c - q) / b); k++) {
      const first = count(p, op, a * k + s),
        second = count(q, rel, c - b * k);
      if (Math.min(first, second) === m && Math.max(first, second) === n)
        valid.push(k);
    }
    if (!valid.length) throw Error("두 기록에 맞는 정수가 없습니다.");
    return list(valid);
  },
});
