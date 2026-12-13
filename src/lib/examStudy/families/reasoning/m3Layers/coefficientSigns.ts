import type { ReasoningCase } from "../types";
import {
  graphs,
  layer,
  mark,
  operand,
  pairs,
  questions,
  signed,
} from "./shared";

const forms = questions(
  ["아래", "위"],
  ["positive", "zero", "negative"],
  ["coefficients"],
  (side, sign) =>
    `이차함수 $y=ax^2+bx+c$에서 세 계수의 절댓값은 순서 없이 $#$, $#$, $#$이다. 그래프는 ${side}로 볼록하고 축은 $y$축의 왼쪽에 있다. $x=-1$일 때의 함숫값은 $${sign === "zero" ? "0" : sign === "negative" ? "-#" : "#"}$이다. 가능한 $(a,b,c)$를 모두 구하고 그 이유를 설명하시오.`,
);
const inputs = [
  [2, 5, 7, 1],
  [3, 4, 7, -1],
  [4, 9, 13, 1],
  [5, 7, 12, -1],
  [3, 10, 13, -1],
  [6, 11, 17, 1],
  [3, 5, 6, 1],
  [4, 7, 9, -1],
  [5, 8, 10, 1],
  [2, 7, 12, 1],
  [4, 9, 15, -1],
  [5, 6, 14, -1],
] as const;
function order(rows: number[][]) {
  return pairs(rows.sort(([a, b], [c, d]) => a - c || b - d));
}
function make([r, s, t, e]: (typeof inputs)[number]): ReasoningCase {
  const sum = r + s + t,
    w = sum - 2 * t,
    value = w === 0 ? 0 : e * w,
    up = e > 0;
  const form = forms.at((up ? 0 : 3) + (value > 0 ? 0 : value === 0 ? 1 : 2));
  const rows = [
    [e * r, e * t, e * s],
    [e * s, e * t, e * r],
  ];
  if (!w) rows.push([e * t, e * r, -e * s], [e * t, e * s, -e * r]);
  const answer = order(rows),
    dir = up ? "양수" : "음수";
  const checks = rows.map(
    ([a, b, c]) => `$${a}-${operand(b)}${signed(c)}=${value}$`,
  );
  return {
    parameters: { magnitudes: [r, s, t], up, value },
    branch: !w
      ? "두 부호 모두 가능"
      : w > 0
        ? "남은 합이 가장 큰 수보다 큼"
        : "남은 합이 가장 큰 수보다 작음",
    content: form.print(r, s, t, ...(value ? [Math.abs(value)] : [])),
    answer,
    steps: [
      `그래프가 ${up ? "아래" : "위"}로 볼록하므로 $a$는 ${dir}이다. 축 $x=-\\frac{b}{2a}$가 $y$축 왼쪽에 있으므로 $-\\frac{b}{2a}<0$이다. 따라서 $a,b$는 부호가 같고 $b$도 ${dir}이다.`,
      `$x=-1$일 때 $(-1)^2=1$이므로 $a-b+c=${value}$이다. ${up ? "그대로 두면" : "양변에 $-1$을 곱하면"} $|a|-|b|${up ? "+" : "-"}c=${w}$이다. 마지막 항의 부호에 따라 세 절댓값의 합과 비교한다.`,
      `세 절댓값의 합은 $${r}+${s}+${t}=${sum}$이다. $c$가 $a$와 같은 부호이면 $|a|-|b|+|c|=${w}$이다. 합에서 $|b|$만 두 번 빼면 되므로 $${sum}-2|b|=${w}$이다.`,
      `따라서 $|b|=(${sum}-${operand(w)})\\div 2=${t}$이고 $b=${e * t}$이다. 남은 절댓값 $${r}$, $${s}$ 중 어느 쪽도 $|a|$가 될 수 있으므로 $(a,c)$는 ${pairs(
        [
          [e * r, e * s],
          [e * s, e * r],
        ],
      )}이다.`,
      `$c$가 $a$와 다른 부호이면 $|a|-|b|-|c|=${w}$이다. 전체 합의 부호를 바꾼 뒤 $|a|$를 두 번 더하면 되므로 $2|a|-${sum}=${w}$에서 $|a|=(${sum}+${operand(w)})\\div 2=${r + s}$이다.`,
      w === 0
        ? `이 값은 세 절댓값 중 가장 큰 수이므로 $a=${e * t}$이다. $b$의 부호는 $a$와 같고 $c$는 반대이므로 $(b,c)$는 ${pairs(
            [
              [e * r, -e * s],
              [e * s, -e * r],
            ],
          )}이다.`
        : `$${s}<${r + s}$이고 $${r + s}${w > 0 ? ">" : "<"}${t}$이므로 $${r + s}$은 세 절댓값 중 어느 것도 아니다. 이 부호에서는 불가능하다.`,
      `남은 후보는 모두 $a,b$가 ${dir}여서 볼록한 방향이 맞고 축도 $y$축의 왼쪽에 있다. 세 절댓값을 한 번씩 썼으며 $x=-1$에서 차례로 ${checks.join(", ")}이다.`,
      `$c=0$은 주어진 절댓값에 없으므로 두 부호를 모두 살폈다. 따라서 가능한 $(a,b,c)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `볼록한 방향과 축의 위치에서 $a,b$가 모두 ${dir}임을 보였다.`,
        `볼록한 방향에서 $a$의 부호를 정했다.`,
        "완전제곱식으로 고쳐 괄호 안의 일차식에서 축의 부호를 읽었다.",
        "축이 왼쪽이라는 이유만으로 일차항의 계수가 음수라고 했다.",
      ),
      mark(
        `$a-b+c=${value}$에서 $c$의 두 부호를 나누어 $|b|=${t}$ 또는 $|a|=${r + s}$를 얻었다.`,
        "주어진 함숫값을 세 계수로 나타냈다.",
        `세 절댓값을 놓는 여섯 가지 순서에서 $c$에 두 부호를 차례로 붙였다.`,
        "세 계수의 부호가 모두 같아야 한다고 보았다.",
      ),
      mark(
        `세 절댓값과 $x=-1$에서의 값으로 $${rows.length}$가지를 검산했다.`,
        `$b=${e * t}$인 한 가지 배치를 확인했다.`,
        "남은 두 크기의 순서만 바꾸어도 같은 값이 나오는 이유를 설명했다.",
        w
          ? "주어진 목록에 없는 절댓값을 허용했다."
          : "함숫값이 $0$이므로 절편이 $0$이라고 했다.",
      ),
    ],
  };
}
export const coefficientSigns = layer({
  id: "reasoning-m3-layers-coefficient-signs",
  section: graphs,
  difficulty: "심화중",
  title: "세 계수와 그래프 위의 한 점",
  insight:
    "축의 위치와 볼록한 방향으로 두 계수의 부호를 먼저 가리고, 남은 부호에 따라 크기의 배치가 달라지는지 따져야 한다.",
  cases: inputs.map(make),
  solve(text, figure) {
    const { a: side, b: sign, values } = forms.read(text, figure);
    const [r, s, t] = values.slice(0, 3).sort((a, b) => a - b);
    const magnitude = values[3],
      value =
        sign === "zero" ? 0 : sign === "positive" ? magnitude : -magnitude;
    if (!(r < s && s < t)) throw Error("절댓값의 중복을 확인해야 합니다.");
    const rows: number[][] = [];
    for (const a of [r, s, t].map((x) => (side === "아래" ? x : -x)))
      for (const b of [-t, -s, -r, r, s, t]) {
        if (-b / (2 * a) >= 0) continue;
        const c = value - a + b;
        if (
          [Math.abs(a), Math.abs(b), Math.abs(c)]
            .sort((x, y) => x - y)
            .join() === [r, s, t].join()
        )
          rows.push([a, b, c]);
      }
    if (!rows.length) throw Error("계수의 배치가 없습니다.");
    return order(rows);
  },
});
