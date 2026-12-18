import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  mark,
  middleTwo,
  need,
  point,
  rm,
  sameFigure,
  seg,
  tex,
} from "./common";

/**
 * J20601 닮은 도형 · 심화상 (잘라 내기). Cutting the rectangle ABFE off
 * leaves EFCD similar to ABCD. Only the crossed correspondence EF↔AD is
 * possible, so ED×AD = AB×AB; natural lengths make AD a divisor of AB×AB
 * larger than AB, and the perimeter of the cut piece bounds AD.
 */
interface Cut {
  ab: number;
  limit: number;
}

const [A, B, C, D, E, F] = [..."ABCDEF"].map(point);
const AB = seg("AB"),
  AD = seg("AD"),
  ED = seg("ED"),
  EF = seg("EF"),
  AE = seg("AE"),
  BC = seg("BC");

function figure() {
  // Not to scale for any answer: AD is drawn as 1.6 × AB, and ED keeps the
  // similar proportion AB:AD, so the picture never reveals a printed value.
  const h = 150;
  const w = 1.6 * h;
  const ed = h / 1.6;
  const ex = w - ed;
  return {
    version: 2,
    style: { padding: 22, font_size: 16 },
    points: {
      A: [0, 0],
      B: [0, h],
      C: [w, h],
      D: [w, 0],
      E: [ex, 0],
      F: [ex, h],
    },
    labels: {
      A: { text: "A", dx: -12, dy: -10 },
      B: { text: "B", dx: -12, dy: 12 },
      C: { text: "C", dx: 12, dy: 12 },
      D: { text: "D", dx: 12, dy: -10 },
      E: { text: "E", dx: 0, dy: -14 },
      F: { text: "F", dx: 0, dy: 15 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      EF: { points: ["E", "F"], dash: "6 4" },
    },
    angles: {
      rightB: { vertex: "B", points: ["A", "C"], right: true, radius: 12 },
    },
  };
}

function prompt(c: Cut) {
  return tex`직사각형 $${rm("ABCD")}$에서 $${AB}=${c.ab}$이다. 변 $${AD}$ 위의 점 ${E}와 변 $${BC}$ 위의 점 ${F}를 $${EF}\parallel${AB}$가 되도록 잡아 직사각형 $${rm("ABFE")}$를 잘라 냈더니, 남은 직사각형 $${rm("EFCD")}$가 직사각형 $${rm("ABCD")}$와 닮은 도형이 되었다. 두 점 ${E}, ${F}는 각 변의 양 끝점이 아니다. $${AD}$와 $${ED}$의 길이는 모두 자연수이고, 잘라 낸 직사각형 $${rm("ABFE")}$의 둘레의 길이는 $${c.limit}$ 이하이다. $${AD}$의 길이로 가능한 값을 모두 구하고, 두 직사각형에서 대응하는 변을 정한 과정과 조건에 맞지 않는 값을 버린 이유를 쓰시오.`;
}

function analyse(c: Cut) {
  const square = c.ab * c.ab;
  const divisors: number[] = [];
  for (let x = 1; x <= square; x++) if (square % x === 0) divisors.push(x);
  const longer = divisors.filter((x) => x > c.ab);
  const rows = longer.map((x) => {
    const ed = square / x;
    const ae = x - ed;
    return { x, ed, ae, perimeter: 2 * (c.ab + ae) };
  });
  const kept = rows.filter((r) => r.perimeter <= c.limit);
  const dropped = rows.filter((r) => r.perimeter > c.limit);
  return { square, divisors, longer, rows, kept, dropped };
}

const relation = () => tex`${EF}:${AD}=${ED}:${AB}`;
const edOf = (c: Cut) => tex`${ED}=\frac{${c.ab * c.ab}}{x}`;
const longerList = (c: Cut) => analyse(c).longer.join(", ");
const perimeterLine = (c: Cut, r: { ae: number; perimeter: number }) =>
  `2\\times(${c.ab}+${r.ae})=${r.perimeter}`;

function answerOf(c: Cut) {
  const { kept } = analyse(c);
  return tex`$${AD}$의 길이로 가능한 값은 ${kept.map((r) => `$${r.x}$`).join(", ")}이다.`;
}

function cutCase(c: Cut): ReasoningCase {
  const { square, divisors, rows, kept, dropped } = analyse(c);
  const answer = answerOf(c);
  const setup = tex`$${AD}$의 길이를 $x$로 놓는다. $${EF}\parallel${AB}$이므로 $${rm("ABFE")}$와 $${rm("EFCD")}$는 모두 직사각형이고 $${EF}=${AB}=${c.ab}$, $${ED}=x-${AE}$이다. 점 ${E}가 변 $${AD}$의 양 끝점이 아니므로 $${ED}$는 $x$보다 짧다.`;
  const match = tex`직사각형 $${rm("EFCD")}$의 이웃한 두 변은 $${EF}$와 $${ED}$이고, 직사각형 $${rm("ABCD")}$의 이웃한 두 변은 $${AB}$와 $${AD}$이다. $${EF}$가 $${AB}$에 대응하면 닮음비가 $${c.ab}:${c.ab}$, 곧 $1:1$이므로 $${ED}=${AD}$가 되어야 하는데, $${ED}$는 $${AD}$보다 짧으므로 이 대응은 일어날 수 없다. 따라서 $${EF}$는 $${AD}$에, $${ED}$는 $${AB}$에 대응하고 $${relation()}$, 곧 $${c.ab}:x=${ED}:${c.ab}$이다. 비례식에서 $x\times${ED}=${c.ab}\times${c.ab}=${square}$이므로 $${edOf(c)}$이다.`;
  const smaller = divisors.filter((x) => x <= c.ab);
  const natural = tex`$${ED}$가 자연수이려면 $x$는 $${square}$의 약수여야 한다. 그 가운데 $x$가 $${c.ab}$ 이하이면 $${ED}$의 길이는 $${c.ab}$ 이상이 되어 $x$보다 짧을 수 없다. 그래서 버리는 약수는 $${smaller.join(", ")}$이다. 따라서 $x$의 후보는 $${longerList(c)}$이다.`;
  const perimeters = tex`잘라 낸 직사각형 $${rm("ABFE")}$의 가로는 $${AE}=x-${ED}$이고 세로는 $${c.ab}$이다. 후보마다 둘레를 구하면 ${rows
    .map(
      (r) =>
        tex`$x=${r.x}$일 때 $${AE}=${r.x}-${r.ed}=${r.ae}$이므로 $${perimeterLine(c, r)}$`,
    )
    .join(", ")}이다.`;
  const decide = tex`둘레가 $${c.limit}$ 이하인 것은 $x=${kept.map((r) => r.x).join(",\\ ")}$이고, $x=${dropped.map((r) => r.x).join(",\\ ")}$일 때는 둘레가 $${c.limit}$보다 길어 버린다. 예를 들어 $x=${kept[0].x}$이면 $${ED}=${kept[0].ed}$이고 $${c.ab}:${kept[0].x}=${kept[0].ed}:${c.ab}$이므로 두 직사각형은 실제로 닮은 도형이다. 따라서 ${answer}`;
  return {
    parameters: { ...c },
    branch: `가능한 값 ${kept.length}개`,
    content: prompt(c),
    figureSpec: figure(),
    answer,
    steps: [setup, match, natural, perimeters, decide],
    methods: [
      mark(
        tex`$${EF}$가 $${AB}$에 대응하면 $${ED}=${AD}$가 되어 모순임을 보이고, $${relation()}$로 대응시켜 정리하면 $${edOf(c)}$이다.`,
        "바른 대응으로 비례식을 세웠으나 다른 대응이 불가능한 이유를 쓰지 않았거나, 비례식은 옳지만 정리에서 계산이 틀렸다.",
        "닮음비를 $1:k$로 놓고 $\\overline{\\mathrm{AD}}\\times k=\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{AB}}\\times k=\\overline{\\mathrm{ED}}$에서 같은 관계를 얻어도 인정한다.",
        "남은 직사각형과 처음 직사각형의 가로끼리, 세로끼리 대응시켜 비례식을 세웠다.",
      ),
      mark(
        tex`$${ED}$가 자연수이고 $${AD}$보다 짧다는 조건으로 $x$의 후보 $${longerList(c)}$를 빠짐없이 찾는다.`,
        "약수 조건은 썼으나 $\\overline{\\mathrm{AB}}$ 이하의 약수를 버리는 까닭을 빠뜨렸거나 후보를 일부 빠뜨렸다.",
        "$\\overline{\\mathrm{ED}}$의 값을 먼저 정하고 $\\overline{\\mathrm{AD}}$를 구해 짝을 찾는 풀이도 인정한다.",
        "$\\overline{\\mathrm{AD}}$가 $\\overline{\\mathrm{AB}}$보다 짧은 경우까지 후보로 남겼다.",
      ),
      mark(
        tex`후보마다 잘라 낸 직사각형의 둘레를 구하여 $${perimeterLine(c, dropped[0])}$처럼 $${c.limit}$를 넘는 값을 버린다.`,
        "둘레의 식은 옳으나 후보 하나의 둘레를 잘못 계산했거나 버리는 값을 일부 빠뜨렸다.",
        "둘레가 $x$가 커질수록 길어지는 것을 밝히고 경계의 두 값만 계산해도 인정한다.",
        "잘라 낸 직사각형 대신 남은 직사각형의 둘레로 조건을 확인했다.",
      ),
    ],
  };
}

const editions: Cut[] = [
  { ab: 12, limit: 100 },
  { ab: 18, limit: 200 },
  { ab: 20, limit: 150 },
  { ab: 6, limit: 50 },
  { ab: 10, limit: 100 },
  { ab: 15, limit: 120 },
];

function read(content: string, figureSpec?: Record<string, unknown>): Cut {
  const g =
    /^직사각형 \$\\mathrm\{ABCD\}\$에서 \$\\overline\{\\mathrm\{AB\}\}=(\d+)\$이다\..*둘레의 길이는 \$(\d+)\$ 이하이다\./.exec(
      content,
    );
  need(g, "발문의 길이를 읽을 수 없습니다.");
  const c: Cut = { ab: Number(g[1]), limit: Number(g[2]) };
  need(c.ab >= 2 && c.ab <= 30 && c.limit <= 1000, "조건의 수를 확인하세요.");
  need(prompt(c) === content, "발문의 조건이 완전하지 않습니다.");
  sameFigure(figureSpec, figure());
  return c;
}

export const similarRectangleCut: ReasoningFamily = {
  ...middleTwo,
  section: "닮은 도형",
  difficulty: "심화상",
  id: "reasoning-m2-claude-sub-other-20261218-similar-rectangle-cut",
  geometryPoints: "ABCDEF",
  title: "잘라 내고 남은 직사각형이 처음과 닮을 때 가능한 변의 길이 찾기",
  insight:
    "잘라 낸 뒤 남은 직사각형은 한 변의 길이가 처음과 같으므로 그 변끼리 대응시키면 합동이 되어 모순이 생긴다. 대응을 엇갈려 정해야 비례식이 서고, 그 비례식을 자연수 조건과 남은 변이 더 짧다는 조건, 잘라 낸 조각의 둘레 조건으로 차례로 걸러야 가능한 길이가 모두 정해진다.",
  prerequisites: ["m1-01-02-c1"],
  cases: editions.map(cutCase),
  solve(content, figureSpec) {
    const c = read(content, figureSpec);
    // Independent search over both possible correspondences and every pair
    // of natural lengths, without using the divisor shortcut.
    const found: number[] = [];
    for (let x = c.ab + 1; x <= c.ab * c.ab; x++) {
      for (let ed = 1; ed < x; ed++) {
        const straight = c.ab * x === c.ab * ed;
        const crossed = c.ab * c.ab === x * ed;
        if (!straight && !crossed) continue;
        if (2 * (c.ab + x - ed) <= c.limit) found.push(x);
      }
    }
    for (let x = 1; x <= c.ab; x++)
      for (let ed = 1; ed < x; ed++) if (c.ab * c.ab === x * ed) found.push(x);
    const values = [...new Set(found)].sort((a, b) => a - b);
    return tex`$${AD}$의 길이로 가능한 값은 ${values.map((x) => `$${x}$`).join(", ")}이다.`;
  },
  methodEvidence(content, figureSpec) {
    const c = read(content, figureSpec);
    const { dropped } = analyse(c);
    return [
      [relation(), edOf(c)],
      [longerList(c)],
      [perimeterLine(c, dropped[0])],
    ];
  },
};

void [A, B, C, D, BC];
