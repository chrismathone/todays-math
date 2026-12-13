import { fraction } from "../middle/shared";
import { read } from "../m1Depth/shared";
import { mark } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { advanced } from "./advanced";

// Measurements pair the sides in the order written, not necessarily
// in the order of correspondence. There is no integrality restriction.
const givens = [
  [8, 10, 12],
  [16, 12, 18],
  [22, 18, 16],
  [16, 24, 18],
  [20, 26, 30],
  [26, 30, 24],
  [22, 34, 26],
  [30, 20, 22],
  [8, 10, 14],
  [16, 10, 14],
  [14, 22, 20],
  [22, 26, 16],
  [6, 10, 14],
  [18, 8, 12],
  [14, 22, 30],
  [24, 16, 26],
] as const;

const side = (s: string) => `\\overline{\\mathrm{${s}}}`;
const congruent = (order: string) =>
  `$\\triangle \\mathrm{ABC}\\equiv\\triangle \\mathrm{${order}}$`;
const statement = (sides: string[], order: string) =>
  `$(${sides.join(",")})$, ${congruent(order)}`;

function make([p, q, r]: (typeof givens)[number]): ReasoningCase {
  const half = (p + q + r) / 2;
  const identical = [p / 2, q / 2, r / 2];
  const first = [half - q, half - r, half - p];
  const second = [half - r, half - p, half - q];
  const [i, j, k] = identical.slice().sort((x, y) => x - y);
  const [u, v, w] = first.slice().sort((x, y) => x - y);
  const pass = u + v > w;
  const options = [statement(identical.map(String), "DEF")];
  if (pass)
    options.push(
      statement(second.map(String), "EFD"),
      statement(first.map(String), "FDE"),
    );
  const answer = options.join(" / ");
  const verify = ([a, b, c]: number[], [d, e, f]: number[]) =>
    `$${a}+${d}=${p}$, $${b}+${e}=${q}$, $${c}+${f}=${r}$`;
  const check = pass
    ? `두 배치에서 나오는 세 길이는 순서만 다르다. $${u}+${v}=${u + v}>${w}$이므로 둘 다 삼각형을 이룬다. $${side("DE")}=y$일 때는 ${verify(first, [first[1], first[2], first[0]])}이고, $${side("DE")}=z$일 때는 ${verify(second, [second[2], second[0], second[1]])}이다.`
    : `두 배치에서 나오는 세 길이는 순서만 다르다. $${u}+${v}=${u + v}${u + v < w ? "<" + w : ""}$이다. ${u + v === w ? "짧은 두 변의 합이 가장 긴 변의 길이와 같아 세 점이 일직선에 놓이므로" : "짧은 두 변의 합이 가장 긴 변보다 작아"} 어느 배치도 삼각형을 만들 수 없다.`;
  return {
    parameters: { sums: [p, q, r] },
    branch: pass
      ? "세 가지 대응이 모두 가능"
      : u + v === w
        ? "두 짧은 변의 합이 긴 변과 같음"
        : "두 짧은 변의 합이 모자람",
    content: `길이의 단위는 $\\mathrm{cm}$이다. $\\triangle \\mathrm{ABC}$와 $\\triangle \\mathrm{DEF}$는 합동이지만 대응점은 알려지지 않았다. 두 삼각형의 변을 다음과 같이 짝지어 길이를 더했다.\n$${side("AB")}+${side("DE")}=${p}$, $${side("BC")}+${side("EF")}=${q}$, $${side("CA")}+${side("FD")}=${r}$이다.\n\n가능한 $(${side("AB")},${side("BC")},${side("CA")})$를 모두 구하고 각 경우의 합동식을 $\\triangle \\mathrm{ABC}$로 시작하여 쓰시오. 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `합동이면 두 삼각형의 변의 길이는 순서만 다를 수 있다. $${side("AB")}=x$, $${side("BC")}=y$, $${side("CA")}=z$라 하면 $${side("DE")}$, $${side("EF")}$, $${side("FD")}$의 길이도 $x,y,z$를 한 번씩 쓴 배열이다. 따라서 세 합을 더하면 둘레의 두 배가 되어 $x+y+z=(${p}+${q}+${r})\\div 2=${half}$이다.`,
      `세 변이 모두 더한 순서대로 대응하면 $2x=${p}$, $2y=${q}$, $2z=${r}$이다. 따라서 $x=${p}\\div 2=${p / 2}$, $y=${q}\\div 2=${q / 2}$, $z=${r}\\div 2=${r / 2}$이다. $${i}+${j}=${i + j}>${k}$이므로 삼각형을 만들 수 있고 세 합도 ${verify(identical, identical)}로 맞는다.`,
      `이때 $${side("AB")}$와 $${side("BC")}$의 공통 끝점 $\\mathrm{B}$에는 $${side("DE")}$와 $${side("EF")}$의 공통 끝점 $\\mathrm{E}$가 대응한다. 따라서 $\\mathrm{A}$에는 $\\mathrm{D}$, $\\mathrm{C}$에는 $\\mathrm{F}$가 대응하여 ${congruent("DEF")}이다.`,
      `한 쌍만 더한 순서대로 대응하면 나머지 두 변의 자리가 서로 바뀐다. 예를 들어 첫 쌍만 대응하면 뒤의 합은 $y+z$, $z+y$로 같아져 $${q}$와 $${r}$이 다르다는 조건에 어긋난다. 다른 한 쌍만 대응해도 두 합이 같아지지만 세 합 $${p}$, $${q}$, $${r}$은 모두 다르다. 두 쌍이 대응하면 마지막 쌍도 대응한다.`,
      `따라서 남은 경우에는 어느 쌍도 더한 순서대로 대응하지 않는다. $${side("DE")}$가 $y$이면 $${side("FD")}$가 $z$일 수 없어 순서는 $(y,z,x)$이다. $${side("DE")}$가 $z$이면 $${side("EF")}$가 $y$일 수 없어 $(z,x,y)$이다.`,
      `순서가 $(y,z,x)$이면 $x+y=${p}$, $y+z=${q}$, $z+x=${r}$이다. 둘레에서 두 변의 합을 빼면 $x=${half}-${q}=${first[0]}$, $y=${half}-${r}=${first[1]}$, $z=${half}-${p}=${first[2]}$이다.`,
      `순서가 $(z,x,y)$이면 $x+z=${p}$, $y+x=${q}$, $z+y=${r}$이다. 이때는 $x=${half}-${r}=${second[0]}$, $y=${half}-${p}=${second[1]}$, $z=${half}-${q}=${second[2]}$이다.`,
      check,
      ...(pass
        ? [
            `$${side("AB")}$와 $${side("BC")}$가 만나는 점은 $\\mathrm{B}$이다. $(y,z,x)$에서는 두 대응변 $${side("FD")}$와 $${side("DE")}$가 $\\mathrm{D}$에서 만나므로 $\\mathrm{B}$의 대응점은 $\\mathrm{D}$이다. $${side("FD")}$의 다른 끝점 $\\mathrm{F}$는 $\\mathrm{A}$에, $${side("DE")}$의 다른 끝점 $\\mathrm{E}$는 $\\mathrm{C}$에 대응하므로 ${congruent("FDE")}이다.`,
            `$(z,x,y)$에서는 두 대응변 $${side("EF")}$와 $${side("FD")}$가 $\\mathrm{F}$에서 만나므로 $\\mathrm{B}$의 대응점은 $\\mathrm{F}$이다. $${side("EF")}$의 다른 끝점 $\\mathrm{E}$는 $\\mathrm{A}$에, $${side("FD")}$의 다른 끝점 $\\mathrm{D}$는 $\\mathrm{C}$에 대응하므로 ${congruent("EFD")}이다.`,
          ]
        : []),
      `남긴 세 길이로 삼각형을 두 개씩 그리면 세 쌍의 대응변이 모두 같아 $\\mathrm{SSS}$ 합동이다. 각 경우의 세 길이는 서로 달라 대응점도 하나씩 정해진다. 따라서 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `두 둘레의 합에서 한 둘레 $${half}$를 얻고 한 쌍만 더한 순서대로 대응할 수 없는 까닭을 설명했다.`,
        `합동인 두 삼각형의 둘레가 같아 각각 $${half}$임을 구했다.`,
        `대응점의 여섯 순서를 나열해 더한 값 중 두 개가 같아지는 세 순서를 각각 제외했다.`,
        `$${side("AB")}+${side("DE")}=${p}$만 보고 두 변이 반드시 대응한다고 단정했다.`,
      ),
      mark(
        `세 합을 반으로 나눈 경우와 둘레 $${half}$에서 한 합씩 뺀 두 경우에 세 변의 길이를 순서대로 구했다.`,
        `세 쌍이 모두 대응할 때 길이가 $${identical.join(",")}$임을 구했다.`,
        `어느 쌍도 대응하지 않을 때 $x+y$, $y+z$, $z+x$ 중 두 식을 더하고 하나를 빼어 각 길이의 두 배를 구했다.`,
        `$${side("DE")}=y$인 경우만 확인하고 $${side("DE")}=z$인 경우를 빠뜨렸다.`,
      ),
      mark(
        `$${i}+${j}$와 $${k}$, $${u}+${v}$와 $${w}$를 각각 비교해 실제로 가능한 경우를 가렸다.`,
        `세 합을 반으로 나눈 길이가 삼각형을 이룬다는 점을 확인했다.`,
        `각 경우에 가장 긴 변의 두 배가 둘레 $${half}$보다 작은지 확인했다.`,
        pass
          ? `$${u},${v},${w}$의 순서가 달라지면 삼각형을 만들 수 없는 경우도 생긴다고 보았다.`
          : `둘레만 같으면 된다고 보고 $${u},${v},${w}$도 허용했다.`,
      ),
      mark(
        `각 대응변의 공통 끝점을 찾아 합동식 $${options.length}$개를 쓰고 세 쌍의 변을 확인했다.`,
        `$${side("AB")}=${p / 2}$일 때 점 $\\mathrm{B}$에 점 $\\mathrm{E}$가 대응함을 확인했다.`,
        `세 길이가 서로 다름을 이용해 같은 길이의 변과 마주 보는 꼭짓점끼리 대응시켰다.`,
        `$${side("AB")}=${p / 2}$일 때 대응하는 변의 순서를 바꾸어 ${congruent("DFE")}라고 썼다.`,
      ),
    ],
  };
}

export const correspondence = advanced({
  id: "reasoning-m1-bridge-correspondence",
  section: "합동",
  geometryPoints: "ABCDEF",
  title: "더한 변이 서로 대응하는지 모르는 두 삼각형",
  insight:
    "합동인 두 삼각형의 둘레를 이용해 가능한 길이를 복원한다. 같은 합이 생기는 대응과 삼각형 자체가 만들어지지 않는 경우를 따로 제외한 뒤 변에서 꼭짓점의 대응을 찾아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const sums = read(
      content,
      figure,
      /^길이의 단위는 \$\\mathrm\{cm\}\$이다\. \$\\triangle \\mathrm\{ABC\}\$와 \$\\triangle \\mathrm\{DEF\}\$는 합동이지만 대응점은 알려지지 않았다\. 두 삼각형의 변을 다음과 같이 짝지어 길이를 더했다\.\n\$\\overline\{\\mathrm\{AB\}\}\+\\overline\{\\mathrm\{DE\}\}=([1-9]\d*)\$, \$\\overline\{\\mathrm\{BC\}\}\+\\overline\{\\mathrm\{EF\}\}=([1-9]\d*)\$, \$\\overline\{\\mathrm\{CA\}\}\+\\overline\{\\mathrm\{FD\}\}=([1-9]\d*)\$이다\.\n\n가능한 \$\(\\overline\{\\mathrm\{AB\}\},\\overline\{\\mathrm\{BC\}\},\\overline\{\\mathrm\{CA\}\}\)\$를 모두 구하고 각 경우의 합동식을 \$\\triangle \\mathrm\{ABC\}\$로 시작하여 쓰시오\. 다른 경우가 없는 이유를 설명하시오\.$/,
    ).map(Number);
    if (new Set(sums).size !== 3) throw Error("서로 다른 세 합이 필요합니다.");
    // With distinct sums no two side pairings can swap. Each remaining
    // cycle is odd, so alternating its integer sums gives twice a side.
    // Enumerate in half units, then match edge lengths by vertex names.
    const [p, q, r] = sums;
    const perimeter = p + q + r;
    const results = new Map<string, string>();
    for (let x = 1; x < 2 * p; x++)
      for (let y = 1; y < 2 * q; y++) {
        const z = perimeter - x - y;
        if (z < 1 || z >= 2 * r || 2 * Math.max(x, y, z) >= perimeter) continue;
        const left = [x, y, z],
          right = [2 * p - x, 2 * q - y, 2 * r - z];
        if (!left.every((v) => right.includes(v))) continue;
        for (const order of ["DEF", "DFE", "EDF", "EFD", "FDE", "FED"]) {
          const fits = left.every((length, i) => {
            const a = order[i],
              b = order[(i + 1) % 3];
            const edge = ["DE", "EF", "FD"].findIndex(
              (e) => e.includes(a) && e.includes(b),
            );
            return length === right[edge];
          });
          if (fits)
            results.set(
              order,
              statement(
                left.map((t) => fraction(t, 2)),
                order,
              ),
            );
        }
      }
    if (!results.size) throw Error("조건에 맞는 합동인 삼각형이 없습니다.");
    return [...results.keys()]
      .sort()
      .map((key) => results.get(key))
      .join(" / ");
  },
});
