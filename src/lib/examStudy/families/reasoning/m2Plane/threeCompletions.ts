import type { ReasoningCase } from "../types";
import {
  criteria,
  gcd,
  line,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  recover,
  segment,
  triangle,
  tuples,
  type Balance,
} from "./common";

const [C, P] = [..."CP"].map(point);
const [ab, ac, bc] = ["AB", "AC", "BC"].map(segment);
const abc = triangle("ABC");
const frequency = {
  미정: "",
  작은쪽: "작은 둘레를 얻는 점이 두 개이다. ",
  큰쪽: "큰 둘레를 얻는 점이 두 개이다. ",
};
const measured = {
  길이: "두 값은 작은 것부터 $#$, $#$이다",
  합차: "두 값의 합은 $#$이고 큰 값과 작은 값의 차는 $#$이다",
  비차: "작은 값과 큰 값의 비는 $#:#$이고 두 값의 차는 $#$이다",
  비합: "작은 값과 큰 값의 비는 $#:#$이고 두 값의 합은 $#$이다",
};
const prompt = questions(
  ["미정", "작은쪽", "큰쪽"],
  ["길이", "합차", "비차", "비합"],
  ["길이"],
  (count, kind) =>
    `$${abc}$의 세 꼭짓점에 점 ${P}를 하나 더하여 네 점이 꼭짓점인 평행사변형을 만든다. 가능한 모든 ${P}를 조사하니 평행사변형의 둘레는 서로 다른 두 값뿐이다. ${measured[kind]}. ${frequency[count]}가능한 $${abc}$의 세 변의 길이를 작은 것부터 나열하여 모두 구하고 그 이유를 설명하시오.`,
);
const records = [
  [28, 36],
  [24, 36],
  [32, 52],
  [36, 44],
  [44, 52],
  [32, 40],
  [48, 68],
  [52, 64],
  [40, 52],
  [56, 68],
  [36, 48],
  [60, 76],
] as const;
function make(
  [small, large]: (typeof records)[number],
  i: number,
): ReasoningCase {
  const { a: count, b: kind, print } = prompt.at(i);
  const sum = small + large,
    gap = large - small,
    g = gcd(small, large),
    p = small / g,
    q = large / g;
  const values =
    kind === "길이"
      ? [small, large]
      : kind === "합차"
        ? [sum, gap]
        : [p, q, kind === "비차" ? gap : sum];
  const decoded =
    kind === "길이"
      ? `두 둘레는 $${small}$, $${large}$이다.`
      : kind === "합차"
        ? `합에서 차를 빼면 작은 값의 두 배이므로 작은 값은 $(${sum}-${gap})\\div 2=${2 * small}\\div 2=${small}$이다. 따라서 큰 값은 $${sum}-${small}=${large}$이다.`
        : `주어진 비에서 두 값의 ${kind === "비차" ? `차는 $${q}-${p}=${q - p}$몫` : `합은 $${p}+${q}=${p + q}$몫`}이다. 한 몫은 $${kind === "비차" ? `${gap}\\div ${q - p}` : `${sum}\\div ${p + q}`}=${g}$이므로 두 값은 $${p}\\times ${g}=${small}$, $${q}\\times ${g}=${large}$이다.`;
  const steps: string[] = [],
    hits: number[][] = [];
  for (const twice of [small, large]) {
    const once = sum - twice;
    if (
      (count === "작은쪽" && twice === large) ||
      (count === "큰쪽" && twice === small)
    ) {
      steps.push(
        `$${twice}$인 점이 두 개라면 $${once}$인 점은 한 개뿐이므로 주어진 개수와 맞지 않는다.`,
      );
      continue;
    }
    const x = once / 4,
      y = twice / 2 - x;
    steps.push(
      `$${twice}$인 점이 두 개라면 한 번 나오는 둘레는 $4x=${once}$이므로 $x=${once}\\div 4=${x}$이다. $2(x+y)=${twice}$에서 $x+y=${twice}\\div 2=${twice / 2}$이므로 $y=${twice / 2}-${x}=${y}$이다.`,
    );
    if (y >= 2 * x) {
      steps.push(
        `$${x}+${x}=${2 * x}${y === 2 * x ? "=" : "<"}${y}$이므로 두 변의 합이 나머지 변보다 크지 않아 삼각형이 만들어지지 않는다.`,
      );
    } else {
      const short = Math.min(x, y),
        long = Math.max(x, y);
      steps.push(
        `$${short}>0$이고 가장 긴 변에 대하여 $${short}+${x}=${short + x}>${long}$이므로 삼각형을 만들 수 있다. 실제 둘레는 $4\\times ${x}=${once}$가 한 번, $2(${x}+${y})=2\\times ${x + y}=${twice}$가 두 번이다.`,
      );
      hits.push([short, x, long]);
    }
  }
  const answer = tuples(hits.sort(([a], [b]) => a - b));
  const check =
    kind === "길이"
      ? `$${small}<${large}$`
      : kind === "합차"
        ? `$${small}+${large}=${sum}$, $${large}-${small}=${gap}$`
        : `$${small}:${large}=${p}:${q}$, $${kind === "비차" ? `${large}-${small}=${gap}` : `${small}+${large}=${sum}`}$`;
  return {
    parameters: { frequency: count, perimeters: [kind, ...values] },
    branch:
      count === "미정"
        ? "두 가지 횟수를 모두 검토"
        : count === "작은쪽"
          ? "작은 둘레가 두 번"
          : "큰 둘레가 두 번",
    content: print(...values),
    answer,
    steps: [
      `네 꼭짓점 중 ${P}를 빼면 나머지 세 꼭짓점 사이에는 대각선이 정확히 하나 남는다. 따라서 $${ab}$, $${ac}$, $${bc}$ 중 어느 것이 대각선인지에 따라 경우를 나눌 수 있다.`,
      `예를 들어 $${ab}$가 대각선이면 그 중점이 다른 대각선의 중점이어야 한다. 이 중점에 대하여 ${C}와 점대칭인 점으로 ${P}가 하나 정해진다. 거꾸로 이 점을 잡으면 두 대각선이 서로를 이등분하므로 평행사변형이 된다.`,
      `이때 ${P}는 직선 $${line("AB")}$에 대하여 ${C}의 반대쪽이다. 다른 두 대각선을 택하면 ${P}는 ${C}를 지나고 $${ab}$에 평행한 직선 위에 있으므로 ${C}와 같은 쪽이다. 다른 변에 대해서도 같으므로 세 선택은 서로 다른 세 점을 만든다.`,
      `삼각형에서 대각선으로 쓰이지 않은 두 변이 평행사변형의 이웃한 두 변이다. 따라서 둘레는 삼각형의 둘레에서 대각선 길이를 빼고 두 배 한 값이다. 둘레가 정확히 두 가지이므로 세 변 중 두 변만 길이가 같다.`,
      `같은 두 길이를 $x$, 나머지를 $y$로 놓는다. 길이 $y$인 변이 대각선이면 둘레는 $2(x+x)=4x$로 한 번 나온다. 길이 $x$인 변은 두 개이므로 둘레 $2(x+y)$는 두 번 나온다. ${decoded}`,
      ...steps,
      `두 값은 ${check}이므로 처음 기록과도 일치한다. 남은 각 삼각형에서 앞의 점대칭으로 세 점을 모두 구성할 수 있으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `대각선의 중점을 이용해 세 점을 빠짐없이 구성하고 각각 두 대각선이 서로를 이등분함을 보였다.`,
        `$${ab}$를 대각선으로 택했을 때 ${P} 한 점을 찾았다.`,
        `평행선을 그어 세 교점을 찾고 둘레 $${small}$과 $${large}$가 되는 대각선을 조사했다.`,
        `꼭짓점 이름의 순서를 고정하여 둘레 $${small}$인 점이 최대 한 개라고 가정했다.`,
      ),
      mark(
        `두 둘레가 $${small}$과 $${large}$임을 구하고 $4x$와 $2(x+y)$가 서로 다른 횟수로 생기는 이유를 밝혔다.`,
        `세 변 중 같은 길이가 두 개임을 보이고 작은 둘레 $${small}$을 확인했다.`,
        `각 변은 두 번씩 이웃한 변으로 쓰이므로 세 둘레의 합이 삼각형 둘레의 네 배임을 이용해 ${tuples([hits[0]])}를 복원했다.`,
        `$${large}$를 한 번 더하거나 $${small}$을 한 번 더하는 두 경우에서 점의 개수가 같은 것으로 보았다.`,
      ),
      mark(
        `두 변의 합 조건과 둘레가 나오는 횟수를 검산해 ${answer}을 얻었다.`,
        `${tuples([hits[0]])}의 두 짧은 변의 합을 가장 긴 변과 비교했다.`,
        `둘레의 절반 $${small / 2}$, $${large / 2}$를 이용해 세 쌍의 변의 합을 각각 정하고 세 길이를 구한 뒤 ${answer}을 검산했다.`,
        `세 길이가 양수라는 이유만으로 두 짧은 변의 합을 확인하지 않고 ${tuples([hits[0]])}를 채택했다.`,
      ),
    ],
  };
}

export const threeCompletions = plane({
  id: "reasoning-m2-plane-three-completions",
  section: criteria,
  difficulty: "심화중",
  geometryPoints: "ABCP",
  title: "세 꼭짓점에 한 점을 더해 얻는 둘레",
  insight:
    "주어진 세 점 중 어느 두 점이 대각선의 끝인지 먼저 정해야 한다. 각 대각선에서 꼭짓점이 하나씩 생긴다는 사실로 같은 둘레가 나타나는 횟수와 같은 변을 연결한다.",
  cases: records.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [m, n, r],
    } = prompt.read(content, figure);
    const rules: Record<typeof b, [Balance, Balance]> = {
      길이: [
        [1, 0, m],
        [0, 1, n],
      ],
      합차: [
        [1, 1, m],
        [-1, 1, n],
      ],
      비차: [
        [n, -m, 0],
        [-1, 1, r],
      ],
      비합: [
        [n, -m, 0],
        [1, 1, r],
      ],
    };
    const hit = recover(...rules[b]);
    possible(!!hit && hit.u < hit.v);
    const { u, v, unit } = hit;
    const rows: number[][] = [];
    for (const third of [u, v]) {
      if ((a === "작은쪽" && third !== u) || (a === "큰쪽" && third !== v))
        continue;
      // Four times the original triangle perimeter equals the sum
      // of all three perimeters. Remove twice each observed perimeter
      // to recover the three omitted sides (in quarter units).
      const total = u + v + third;
      const sides = [u, v, third]
        .map((w) => total - 2 * w)
        .sort((a, b) => a - b);
      if (sides[0] > 0 && sides[0] + sides[1] > sides[2]) rows.push(sides);
    }
    possible(rows.length > 0);
    return rows
      .sort(([a], [b]) => a - b)
      .map((r) => `$(${r.map((n) => ratio(n, 4 * unit)).join(",")})$`)
      .join(", ");
  },
});
