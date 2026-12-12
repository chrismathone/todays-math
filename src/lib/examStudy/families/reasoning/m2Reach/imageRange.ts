import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  inequalities,
  less,
  mark,
  medium,
  ratio,
  read,
  signed,
} from "./common";

// [ and ] are exactly the two weak inequalities on the printed line.
const ranges = [
  [-3, 4, "[)", -3, 11, "[)"],
  [2, 6, "[)", -6, 6, "[)"],
  [-4, 1, "(]", 2, 17, "(]"],
  [-7, -1, "(]", -10, 2, "(]"],
  [-6, 1, "(]", -20, -6, "[)"],
  [1, 5, "(]", 5, 13, "[)"],
  [-2, 3, "[)", -13, 2, "(]"],
  [-5, -2, "[)", 1, 7, "(]"],
  [-2, 4, "[]", -2, 10, "[]"],
  [1, 5, "[]", 1, 13, "[]"],
  [-5, 1, "()", -19, -1, "()"],
  [-7, -1, "()", -4, 8, "()"],
] as const;

const ask = "가능한 순서쌍 $(a,b)$를 모두 구하시오";
const fixed =
  "각 경우에 주어진 범위에서 $ax+b=x$가 되는 $x$를 모두 찾고 그 이유를 설명하시오";
const interval = (l: number, r: number, ends: string, variable: string) =>
  `${l}${less(ends[0] === "[")}${variable}${less(ends[1] === "]")}${r}`;

function make([l, r, from, m, n, to]: (typeof ranges)[number]): ReasoningCase {
  const domain = interval(l, r, from, "x"),
    target = interval(m, n, to, "y");
  const reverse = (from[1] === "]" ? "[" : "(") + (from[0] === "[" ? "]" : ")");
  const forward = from === to,
    backward = reverse === to;
  const options = [];
  const steps = [
    `$y$가 서로 다른 값을 가지므로 $a=0$일 수 없다. $a$의 부호에 따라 $x$가 커질 때 $y$가 커질 수도, 작아질 수도 있다. 끝의 수가 범위에 들지 않아도 그 수에 한없이 가까워질 수 있으므로 양 끝의 위치와 등호를 함께 비교한다.`,
    `$a>0$이면 양수 $a$를 곱하고 $b$를 더해도 부등호가 그대로이다. 따라서 $x$의 작은 끝 $${l}$에 $y$의 작은 끝 $${m}$이 대응하고 큰 끝 $${r}$에 $${n}$이 대응한다. 이때 $${interval(m, n, from, "y")}$${forward ? "가 되어 등호의 위치가 맞는다." : "가 되어 주어진 범위와 양 끝의 등호가 다르다. 이 경우는 제외한다."}`,
    `$a<0$이면 음수 $a$를 곱할 때 두 부등호가 모두 뒤집힌다. 따라서 $${l}$에 $${n}$이, $${r}$에 $${m}$이 대응하고 등호도 좌우가 바뀐다. 이때 $${interval(m, n, reverse, "y")}$${backward ? "가 되어 등호의 위치가 맞는다." : "가 되어 주어진 범위와 양 끝의 등호가 다르다. 이 경우는 제외한다."}`,
  ];
  for (const [u, v] of [
    [m, n],
    [n, m],
  ]) {
    if (u === m ? !forward : !backward) continue;
    const a = (v - u) / (r - l),
      b = u - a * l,
      x = -b / (a - 1);
    if (!Number.isInteger(a) || !Number.isInteger(x))
      throw Error("끝값과 등식의 해가 정수여야 합니다.");
    const atEnd = x === l || x === r;
    const inside =
      (l < x || (l === x && from[0] === "[")) &&
      (x < r || (x === r && from[1] === "]"));
    const test = atEnd
      ? `$${x}$은 ${x === l ? "작은" : "큰"} 끝이고 등호가 ${inside ? "있으므로 범위에 든다" : "없으므로 범위에서 빠진다"}.`
      : inside
        ? `$${l}<${x}<${r}$이므로 범위에 든다.`
        : `$${x < l ? `${x}<${l}` : `${x}>${r}`}$이므로 범위를 벗어난다.`;
    const expr = `${a}x${signed(b)}`;
    steps.push(
      `$a${a > 0 ? ">" : "<"}0$인 경우 두 끝에서 $${coefficient(l)}a+b=${u}$, $${coefficient(r)}a+b=${v}$이다. 뒤 식에서 앞 식을 빼면 $(${r}-${factor(l)})a=${v}-${factor(u)}$이므로 $${r - l}a=${v - u}$, $a=${v - u}\\div${r - l}=${a}$이다. 앞 식에 대입하면 $b=${u}-${factor(a)}\\times${factor(l)}=${b}$이다.`,
      `실제로 $${a}\\times${factor(l)}${signed(b)}=${u}$, $${a}\\times${factor(r)}${signed(b)}=${v}$이다. $${domain}$의 각 변에 $${a}$를 곱하고 $${b}$를 더하면 $${target}$이다. 거꾸로 $b$를 빼고 $a$로 나누면 처음 범위가 되므로 그 사이에 빠지는 값도 없다.`,
      `$${expr}=x$의 양변에서 $x$를 빼고 상수항을 옮기면 $${coefficient(a - 1)}x=${-b}$이다. 따라서 $x=${-b}\\div${factor(a - 1)}=${x}$뿐이다. 실제로 $${a}\\times${factor(x)}${signed(b)}=${x}$이다. ${test}`,
    );
    options.push({ a, b, x, inside });
  }
  const answer = options
    .map(
      ({ a, b, x, inside }) =>
        `$(a,b)=(${a},${b})$일 때 ${inside ? `$x=${x}$` : "해당하는 $x$ 없음"}`,
    )
    .join(", ");
  const first = options[0];
  const example = first.a > 0 ? m : n;
  return {
    parameters: { l, r, from, m, n, to },
    branch:
      forward && backward
        ? "두 부호 모두 가능"
        : forward
          ? "양수만 가능"
          : "음수만 가능",
    content: `수 $x$의 범위는 $${domain}$이다. 두 상수 $a$, $b$에 대하여 $y=ax+b$가 가질 수 있는 값의 범위는 정확히 $${target}$이다. ${ask}. ${fixed}.`,
    answer,
    steps: [
      ...steps,
      `부호에 따라 가능한 경우를 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 끝의 등호가 옮겨 가는 방향을 따져 $${target}$이 되는 경우를 $${options.length}$가지로 좁혔다.`,
        `$a>0$이면 $${l}$에 $${m}$이 대응함을 설명했다.`,
        `$${target}$에서 $b$를 빼고 $a$가 양수일 때와 음수일 때로 나누어 $x$의 범위를 거꾸로 비교했다.`,
        forward && backward
          ? `양 끝의 등호가 같은데도 $${l}$과 $${n}$이 대응하는 경우를 빠뜨렸다.`
          : `$${l}$과 $${forward ? n : m}$이 대응해도 등호가 맞는다고 보았다.`,
      ),
      mark(
        `끝값의 차로 $a$를 정하고 $${coefficient(l)}a+b=${example}$ 등으로 $b$를 구하여 범위의 일치를 확인했다.`,
        `두 끝의 차가 $${r - l}$에서 $${n - m}$이 됨을 이용하여 $a$의 절댓값을 구했다.`,
        `양 끝의 합에서 $(${l}+${factor(r)})a+2b=${m}+${factor(n)}$를 얻고 한 끝의 식과 연립했다.`,
        `양 끝의 차를 거꾸로 나누어 $a$의 절댓값을 $${ratio(r - l, n - m)}$로 두었다.`,
      ),
      mark(
        `각 경우의 등식을 풀고 $x=${first.x}$ 등 모든 후보가 $${domain}$에 드는지 판정했다.`,
        `$a=${first.a}$일 때 등식의 해 $x=${first.x}$를 구했다.`,
        `$x=y$일 때 $y=${first.a}y${signed(first.b)}$가 됨을 이용하여 각 해를 구하고 $${target}$에서 가능한지 확인했다.`,
        `$${first.a}x${signed(first.b)}=x$에서 상수항을 옮길 때 부호를 바꾸지 않아 $${coefficient(first.a - 1)}x=${first.b}$로 잘못 정리했다.`,
      ),
    ],
  };
}

export const imageRange = medium({
  id: "reasoning-m2-reach-image-range",
  section: inequalities,
  title: "두 식의 값이 같아지는 수",
  insight:
    "두 범위의 끝값이 대응하는 순서에 따라 등호의 위치가 달라진다. 가능한 순서를 모두 가려내고 등식의 해가 처음 범위에도 들어가는지 확인해야 한다.",
  cases: ranges.map(make),
  solve(content, figure) {
    const [[lo, left, right, hi], [min, start, end, max]] = read(
      content,
      figure,
      /수 \$x\$의 범위는 \$(-?[1-9]\d?)(<|\\le )x(<|\\le )(-?[1-9]\d?)\$이다/,
      /두 상수 \$a\$, \$b\$에 대하여 \$y=ax\+b\$가 가질 수 있는 값의 범위는 정확히 \$(-?[1-9]\d?)(<|\\le )y(<|\\le )(-?[1-9]\d?)\$이다/,
      ask,
      fixed,
    );
    // Solve backwards from y. The midpoint maps to the midpoint for
    // either sign. Keep a common denominator until range membership.
    const [l, r, m, n] = [lo, hi, min, max].map(Number);
    if (l >= r || m >= n || r - l === n - m)
      throw Error("두 범위의 너비를 확인하세요.");
    const d = 2 * (r - l);
    const results: string[] = [];
    for (const scale of [2 * (n - m), 2 * (m - n)]) {
      if (
        start !== (scale > 0 ? left : right) ||
        end !== (scale > 0 ? right : left)
      )
        continue;
      const shift = (r - l) * (n + m) - (scale * (l + r)) / 2;
      const divisor = d - scale;
      const delta = (v: number) => (shift - v * divisor) * Math.sign(divisor);
      const valid =
        delta(l) >= Number(left === "<") && delta(r) <= -Number(right === "<");
      results.push(
        `$(a,b)=(${ratio(scale, d)},${ratio(shift, d)})$일 때 ${valid ? `$x=${ratio(shift, divisor)}$` : "해당하는 $x$ 없음"}`,
      );
    }
    if (!results.length) throw Error("두 범위의 등호가 맞지 않습니다.");
    return results.join(", ");
  },
});
