import type { ReasoningCase } from "../types";
import { graphs, layer, mark, operand, prompt } from "./shared";

const question = prompt(
  "실수 $c$에 대하여 두 이차함수 $y=x^2-#x+c$, $y=x^2-#x+c+#$의 그래프가 있다. 두 그래프가 각각 $x$축과 만나는 점을 모두 모으면 서로 다른 점이 꼭 세 개이다. 가능한 $c$의 값을 모두 구하고 각 경우 세 점의 $x$좌표를 작은 것부터 차례로 써서 그 이유를 설명하시오.",
);

// Axis positions and the abscissa of the meeting of the two graphs.
const shapes = [
  [3, 11, 6],
  [1, 10, 5],
  [5, 7, 2],
  [7, 11, 1],
  [2, 6, 12],
  [3, 5, 8],
  [1, 9, 6],
  [4, 6, 9],
  [2, 8, 5],
  [1, 5, 3],
  [4, 10, 7],
  [5, 9, 7],
] as const;

function record(c: number, xs: number[]) {
  return `$c=${c}$일 때 $(${xs.sort((i, j) => i - j).join(",")})$`;
}

function make([a, b, t]: (typeof shapes)[number]): ReasoningCase {
  const p = 2 * a,
    q = 2 * b,
    d = (q - p) * t;
  const f = a * a,
    g = b * b - d,
    low = Math.min(f, g),
    high = Math.max(f, g);
  const offset = Math.sqrt(high - low);
  const c = p * t - t * t,
    u = p - t,
    v = q - t;
  const one = f < g ? a : b,
    two = f < g ? b : a;
  const triple = [two - offset, one, two + offset];
  if (
    !Number.isInteger(offset) ||
    low <= c ||
    (new Set(triple).size < 3 && low < high)
  )
    throw Error("세 교점의 배치를 확인해야 합니다.");
  const different = low !== high;
  const bound = g < 0 ? `-${-g}-c` : `${g}-c`;
  const answer = [
    record(c, [u, t, v]),
    ...(different ? [record(low, triple)] : []),
  ].join(", ");
  const single = different
    ? [
        `$c=${low}$이면 ${f < g ? "첫째" : "둘째"} 식의 오른쪽은 $0$이므로 $x=${one}$만 나온다. 다른 식은 $(x-${two})^2=${high}-${operand(low)}=${high - low}$이므로 $x=${two}\\pm ${offset}$이다.`,
        `$${two}-${offset}=${two - offset}$, $${two}+${offset}=${two + offset}$는 모두 $${one}$과 다르다. 축 위의 점과 다른 축 양쪽에서 같은 거리 $${offset}$만큼 떨어진 두 점이 실제로 세 교점이 된다.`,
      ]
    : [
        `$c=${low}$이면 두 제곱이 모두 $0$이다. 축 위에서 $x=${a}$와 $x=${b}$만 나오므로 서로 다른 점은 두 개뿐이다.`,
      ];
  return {
    parameters: { p, q, d },
    branch:
      f === g
        ? "두 꼭짓점의 높이가 같음"
        : f < g
          ? "첫째 그래프만 한 점에서 만남"
          : "둘째 그래프만 한 점에서 만남",
    content: question.print(p, q, d),
    answer,
    steps: [
      "교점의 $y$좌표는 $0$이다. 한 그래프의 교점은 많아야 두 개이므로 한쪽이 한 점, 다른 쪽이 두 점을 주거나 양쪽이 두 점씩 주고 그중 한 점만 겹쳐야 한다.",
      `첫째 식에 $y=0$을 넣으면 $x^2-${p}x=-c$이다. $${p}\\div 2=${a}$이므로 양변에 $${a}^2$을 더하면 $(x-${a})^2=${f}-c$이다.`,
      `둘째 식에서는 $x^2-${q}x=-c-${d}$이다. $${q}\\div 2=${b}$이고 $${b}^2-${d}=${g}$이므로 $(x-${b})^2=${bound}$이다.`,
      `제곱이 음수일 수 없으므로 두 그래프가 모두 $x$축을 만나려면 $c\\le ${f}$이고 $c\\le ${g}$이다. 곧 $c\\le ${low}$이다. 한 점에서만 만나려면 해당 제곱이 $0$이어야 하므로 이 범위에서는 $c=${low}$만 조사하면 된다.`,
      ...single,
      `$c<${low}$이면 각 제곱이 양수이므로 각 축의 양쪽에 교점이 하나씩 있다. 공통인 교점에서는 두 함수의 값이 같으므로 둘째 식에서 첫째 식을 빼면 $-${q}x+${p}x+${d}=0$이다. 따라서 $${q - p}x=${d}$에서 $x=${d}\\div ${q - p}=${t}$뿐이다.`,
      `첫째 식에서 $0=${t}^2-${p}\\times ${t}+c$이므로 $c=${p * t}-${t * t}=${c}<${low}$이다. 이때 첫째 제곱은 $${f}-${operand(c)}=${(a - t) ** 2}$이고 둘째 제곱은 $${g}-${operand(c)}=${(b - t) ** 2}$이다.`,
      `따라서 $x=${t}$에서는 각각 $(${t}-${a})^2=${(a - t) ** 2}$, $(${t}-${b})^2=${(b - t) ** 2}$이므로 두 함숫값이 모두 $0$이다. 나머지 교점은 축에 대하여 이 점과 대칭이므로 $x=2\\times ${a}-${t}=${u}$와 $x=2\\times ${b}-${t}=${v}$이다. 이 두 값과 $${t}$는 모두 다르다.`,
      `두 경우를 모두 조사했으므로 구하는 결과는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 제곱식에서 $c\\le ${low}$를 얻고 교점이 세 개일 두 경우를 나누었다.`,
        `첫째 그래프의 축 $x=${a}$를 구했다.`,
        `꼭짓점의 높이가 각각 $c-${f}$, $c-${operand(g)}$임을 이용해 부호를 비교했다.`,
        "두 그래프가 반드시 한 교점을 공유한다고 보았다.",
      ),
      mark(
        `$c=${low}$에서 두 그래프가 주는 서로 다른 점이 ${different ? "세" : "두"} 개임을 보였다.`,
        `$c=${low}$일 때 $x=${one}$을 얻었다.`,
        `원래 두 식에 $c=${low}$를 대입해 인수분해한 뒤 서로 다른 근을 세었다.`,
        different
          ? `$c=${high}$일 때 한 그래프가 $x$축을 만나지 않음을 놓쳤다.`
          : "꼭짓점이 둘 다 축 위에 있을 때 같은 근을 두 번 세었다.",
      ),
      mark(
        `공통점의 $x$좌표를 $${t}$로 좁히고 $c=${c}$와 남은 두 좌표를 검산했다.`,
        `두 식의 차에서 $${q - p}x=${d}$를 얻었다.`,
        `공통인 인수 $x-${t}$를 각각 꺼내어 나머지 일차식에서 다른 근을 구했다.`,
        `두 함숫값이 같다는 것만으로 높이가 $0$이라고 단정했다.`,
      ),
    ],
  };
}

export const threeZeros = layer({
  id: "reasoning-m3-layers-three-zeros",
  section: graphs,
  difficulty: "심화상",
  title: "두 이차함수의 그래프에 표시한 세 점",
  insight:
    "한 그래프에서 두 해가 겹칠 때와 서로 다른 그래프에서 한 해를 공유할 때를 가르고 각 축의 대칭으로 실제 교점 수를 다시 세어야 한다.",
  cases: shapes.map(make),
  solve(text, figure) {
    const [p, q, d] = question.read(text, figure);
    if (p === q) throw Error("두 축이 같을 수 없습니다.");
    // Recover exceptional levels of the unshifted graphs. A symmetric pair
    // about x, or a tie at x, is detected by a linear difference in x.
    const f = (x: number) => x * x - p * x,
      g = (x: number) => x * x - q * x + d;
    const zero = (line: (x: number) => number) =>
      -line(0) / (line(1) - line(0));
    const levels = new Set([
      f(zero((x) => f(x + 1) - f(x - 1))),
      g(zero((x) => g(x + 1) - g(x - 1))),
      f(zero((x) => f(x) - g(x))),
    ]);
    const answers: string[] = [];
    for (const level of [...levels].sort((a, b) => b - a)) {
      const roots = new Set<number>();
      for (const [linear, constant] of [
        [p, -level],
        [q, d - level],
      ]) {
        const r = Math.sqrt(linear * linear - 4 * constant);
        if (!Number.isNaN(r))
          for (const x of [(linear + r) / 2, (linear - r) / 2]) roots.add(x);
      }
      if (roots.size === 3) {
        if (
          ![...roots].every(
            (x) => Number.isInteger(x) && (f(x) === level || g(x) === level),
          )
        )
          throw Error("교점의 정확한 좌표를 확인해야 합니다.");
        answers.push(record(-level, [...roots]));
      }
    }
    if (!answers.length) throw Error("세 점을 만들 수 없습니다.");
    return answers.join(", ");
  },
});
