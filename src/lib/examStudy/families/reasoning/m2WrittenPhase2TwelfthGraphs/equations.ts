import { nameOf } from "../m1WrittenPhase2TenthGraphs/grid";
import { read } from "../m1Medium/shared";
import { coefficient, factor } from "../m2Depth/shared";
import { mark, ratio } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const section = "일차함수와 일차방정식";
const tex = String.raw;
const [A, B, C, D] = ["A", "B", "C", "D"].map(nameOf);
const named = (name: string, x: string, y: string) =>
  tex`$${name.slice(1, -1)}(${x},${y})$`;
const levelExpr = (a: number, b: number) =>
  tex`${coefficient(a)}x${b > 0 ? "+" : ""}${coefficient(b)}y`;
const levelPrompt = (a: number, b: number, f: number, g: number, h: number) =>
  tex`네 점 ${named(A, "p", "q")}, ${named(B, "r", "q")}, ${named(C, "p", "s")}, ${named(D, "r", "s")}에서 $p\ne r$, $q\ne s$이다. 식 $${levelExpr(a, b)}=k$의 그래프는 $k$의 값에 따라 달라진다. 점 ${A}, 점 ${B}, 점 ${C}가 놓이는 그래프의 $k$ 값은 각각 $${f}$, $${g}$, $${h}$이다. 점 ${D}가 놓이는 그래프의 방정식과 그 그래프의 $y$절편을 구하고 이유를 설명하시오.`;
const levelResult = (a: number, b: number, k: number) =>
  tex`점 ${D}가 놓이는 그래프는 $${levelExpr(a, b)}=${k}$이고, $y$절편은 $${ratio(k, b)}$이다.`;

function levelData(content: string, figure?: Record<string, unknown>) {
  if (figure) throw Error("발문의 조건을 확인해야 합니다.");
  const match =
    /식 \$(-?\d+)x([+-]\d+)y=k\$의 그래프는.*?각각 \$(-?\d+)\$, \$(-?\d+)\$, \$(-?\d+)\$이다\./u.exec(
      content,
    );
  if (!match) throw Error("세 점이 놓이는 그래프를 확인해야 합니다.");
  const [a, b, f, g, h] = match.slice(1).map(Number);
  if (!a || !b || f === g || f === h || levelPrompt(a, b, f, g, h) !== content)
    throw Error("발문의 조건을 확인해야 합니다.");
  // Adding the equations at B and C provides both terms at D and both
  // terms at A. Subtract A to retain just the terms at D.
  return { a, b, k: g + h - f, delta: h - f };
}

const difference = (n: number) => tex`$${n}$만큼 변한다.`;
const equationAtD = (a: number, b: number, k: number) =>
  tex`$${levelExpr(a, b)}=${k}$`;

function levelCase(
  a: number,
  b: number,
  f: number,
  g: number,
  h: number,
): ReasoningCase {
  const delta = h - f;
  const k = g + delta;
  const answer = levelResult(a, b, k);
  return {
    parameters: { a, b, f, g, h },
    branch:
      (delta > 0 ? "오른쪽 값 증가" : "오른쪽 값 감소") +
      (k === 0 ? " · 원점을 지남" : " · 원점을 지나지 않음"),
    content: levelPrompt(a, b, f, g, h),
    answer,
    steps: [
      tex`직선 위에 있는 점의 좌표를 식에 넣으면 그 직선의 $k$ 값이 나온다. 점 ${A}와 점 ${C}는 가로 좌표가 모두 $p$이므로 두 점의 $k$ 값을 비교할 때 가로 좌표가 들어간 항은 그대로이다.`,
      tex`두 점에서 세로 좌표가 $q$에서 $s$로 바뀔 때 $k$의 변화량은 $${h}-${factor(f)}=${delta}$이다.`,
      tex`점 ${B}에서 점 ${D}로 바꾸어도 가로 좌표는 그대로이고 세로 좌표는 똑같이 $q$에서 $s$로 바뀐다. 따라서 이때도 $k$는 ${difference(delta)}`,
      tex`점 ${B}에서 $k=${g}$이므로 점 ${D}에서 $k=${g}+${factor(delta)}=${k}$이다. 따라서 점 ${D}가 놓이는 그래프는 ${equationAtD(a, b, k)}이다.`,
      tex`$y$축에서는 $x=0$이다. 식에 넣으면 $${b}y=${k}$이므로 $y=${ratio(k, b)}$이다. ${answer}`,
    ],
    methods: [
      mark(
        tex`점 ${A}에서 점 ${C}로, 점 ${B}에서 점 ${D}로 바뀔 때 가로 항은 그대로이고 세로 항은 똑같이 바뀌므로 $k$는 ${difference(delta)}`,
        "점 두 개의 가로 좌표가 같아 두 식을 빼면 가로 항이 없어짐을 확인했다.",
        "점 B와 점 C에서의 식을 더하고 점 A의 식을 빼서 점 D 좌표가 들어간 항만 남겼다.",
        "두 세로 좌표를 직접 구해야만 변화량을 알 수 있다고 보았다.",
      ),
      mark(
        tex`점 ${D}가 놓이는 그래프는 ${equationAtD(a, b, k)}이다. $x=0$을 넣어 $y$절편을 구했다.`,
        "점 D에서의 방정식이나 구한 식의 세로 축 교점 중 하나를 바르게 구했다.",
        "방정식을 먼저 $y$에 대해 풀고 상수항을 절편으로 읽었다.",
        "오른쪽의 $k$ 값을 그대로 $y$절편으로 썼다.",
      ),
    ],
  };
}

export const coordinateLevels: ReasoningFamily = {
  id: "reasoning-m2-phase2-coordinate-levels",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  prerequisites: ["m2-04-02-c3", "m2-01-07-c3"],
  title: "점 세 개가 놓인 직선에서 나머지 점의 방정식 찾기",
  insight:
    "가로와 세로 좌표가 식의 값에 따로 기여한다. 한 좌표만 똑같이 바꿀 때 방정식 오른쪽 값의 변화도 같다는 점으로 아직 모르는 직선을 정한다.",
  cases: (
    [
      [2, -3],
      [-3, 2],
      [4, 3],
    ] as const
  ).flatMap(([a, b]) =>
    (
      [
        [5, 8, -3],
        [-2, 3, 5],
        [3, -7, 2],
        [-7, -1, 4],
      ] as const
    ).map(([f, g, h]) => levelCase(a, b, f, g, h)),
  ),
  solve(content, figure) {
    const { a, b, k } = levelData(content, figure);
    return levelResult(a, b, k);
  },
  methodEvidence(content, figure) {
    const { a, b, k, delta } = levelData(content, figure);
    return [[difference(delta)], [equationAtD(a, b, k)]];
  },
};

const mappingPrompt = (a: number, b: number, c: number) =>
  tex`일차방정식 $${levelExpr(a, b)}=${c}$의 그래프 위의 각 점 $(x,y)$를 점 $(s,t)$로 바꾸되 $s=x+ky$, $t=y$로 정한다. 이렇게 얻은 점 전체가 세로 직선을 이루는 $k$의 값과 그 세로 직선의 방정식을 구하시오. 그 밖의 $k$에서 $t$가 $s$의 함수인지 이유를 설명하시오.`;
const mappingPattern =
  /^일차방정식 \$(-?\d+)x([+-]\d+)y=(-?\d+)\$의 그래프 위의 각 점/u;
const vertical = (a: number, c: number) => tex`$s=${ratio(c, a)}$`;
const kValue = (a: number, b: number) => tex`$k=${ratio(b, a)}$`;
const mappedAnswer = (a: number, b: number, c: number) =>
  tex`${kValue(a, b)}일 때 세로 직선 ${vertical(a, c)}를 이룬다. 그 밖의 $k$에서는 $t$가 $s$의 함수이다.`;
const tTerm = (a: number, b: number) =>
  tex`${b}${a > 0 ? "-" : "+"}${coefficient(Math.abs(a))}k`;

function mappingData(content: string, figure?: Record<string, unknown>) {
  const match = mappingPattern.exec(content);
  if (figure || !match) throw Error("좌표를 바꾸는 조건을 확인해야 합니다.");
  const [a, b, c] = match.slice(1).map(Number);
  if (!a || !b || mappingPrompt(a, b, c) !== content)
    throw Error("직선의 방정식을 확인해야 합니다.");
  return { a, b, c };
}

function mappingCase(a: number, b: number, c: number): ReasoningCase {
  const transformed = tex`$${coefficient(a)}s+(${tTerm(a, b)})t=${c}$`;
  const answer = mappedAnswer(a, b, c);
  return {
    parameters: { a, b, c },
    branch:
      (a * b > 0 ? "양의 상수" : "음의 상수") +
      (c % a ? " · 분수 좌표" : " · 정수 좌표"),
    content: mappingPrompt(a, b, c),
    answer,
    steps: [
      tex`새 좌표에서 옛 좌표를 나타내면 $x=s-kt$, $y=t$이다. 이 두 식으로 새 좌표에서 옛 좌표를 되찾을 수 있으므로 바꾼 점 전체는 옛 방정식에 이 두 식을 대입해서 얻는 방정식의 그래프이다.`,
      tex`대입한 뒤 같은 문자가 들어간 항끼리 모으면 ${transformed}이다.`,
      tex`$t$의 계수가 $0$이면 $s$가 하나의 값으로 고정되고 $t$는 모든 수가 될 수 있다. 따라서 세로 직선이 되려면 $${tTerm(a, b)}=0$이어야 하므로 ${kValue(a, b)}이다. 이때 $${coefficient(a)}s=${c}$이므로 ${vertical(a, c)}이다.`,
      tex`다른 $k$에서는 $t$의 계수가 $0$이 아니므로 정리하면 $t=\frac{${c}${a > 0 ? "-" : "+"}${coefficient(Math.abs(a))}s}{${tTerm(a, b)}}$이다. 따라서 모든 $s$에서 $t$가 하나씩 정해진다.`,
      tex`세로 직선일 때는 고정된 하나의 $s$에 여러 $t$가 대응하므로 함수가 될 수 없다. ${answer}`,
    ],
    methods: [
      mark(
        tex`좌표를 역으로 나타내면 $x=s-kt$, $y=t$이다. 대입하면 ${transformed}이다.`,
        "옛 좌표 하나 이상을 새 좌표로 바르게 나타냈다.",
        "원래 직선에서 두 점을 골라 새 점의 방정식을 정하고 모든 점에 적용됨을 확인했다.",
        "새 좌표를 나타내는 식을 옛 좌표로 되돌리지 않은 채 원래 식에 넣었다.",
      ),
      mark(
        tex`세로 직선에서 $t$의 계수가 사라져 ${kValue(a, b)}이고 방정식은 ${vertical(a, c)}이다. 다른 경우에는 각 $s$에 $t$가 하나씩 대응한다고 설명했다.`,
        "세로 직선이 되려면 $t$의 계수가 영이어야 함을 설명했거나 그때의 직선 식을 구했다.",
        "원래 식을 $x$에 대해 풀고 $x+ky$가 언제 $y$와 무관해지는지 조사했다.",
        "세로 직선에서도 $s$ 하나마다 $t$가 하나씩 정해진다고 보았다.",
      ),
    ],
  };
}

export const coordinateMap: ReasoningFamily = {
  id: "reasoning-m2-phase2-coordinate-map",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-01-c7", "m2-03-01-c2"],
  title: "좌표를 바꾼 점들이 세로 직선을 이루는 조건",
  insight:
    "새 좌표가 만드는 직선의 방정식을 구하려면 옛 좌표를 새 좌표로 되돌려 대입한다. 어느 계수가 사라지는지로 세로 직선과 함수 그래프를 구별한다.",
  cases: (
    [
      [2, 4],
      [-3, 2],
      [4, -6],
      [-2, -5],
    ] as const
  ).flatMap(([a, b]) => [-5, 0, 6].map((c) => mappingCase(a, b, c))),
  solve(content, figure) {
    const { a, b, c } = mappingData(content, figure);
    // At y=0 the new abscissa is c/a. At y=1 it is (c-b)/a+k.
    // Equating these abscissas gives b/a, and then every height has
    // the first abscissa because the transformed abscissa is linear.
    return mappedAnswer(a, c - (c - b), c);
  },
  methodEvidence(content, figure) {
    const { a, b, c } = mappingData(content, figure);
    return [
      [tex`$${coefficient(a)}s+(${tTerm(a, b)})t=${c}$`],
      [kValue(a, b), vertical(a, c)],
    ];
  },
};
