import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  line,
  list,
  mark,
  pairs,
  point,
  questions,
  rangeFamily,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, O, T] = [..."ABCDOT"].map(point);
const [ab, bc, cd, ad, ac, bt, ct, ob, oc] = [
  "AB",
  "BC",
  "CD",
  "AD",
  "AC",
  "BT",
  "CT",
  "OB",
  "OC",
].map(segment);
const scales = {
  height: `$${ad}=#$`,
  diagonal: `$${ac}^2-${cd}^2=#$`,
  sides: `$${ab}+${cd}-${bc}=#$`,
};
const limits = {
  slant: `$${bc}\\le #$`,
  gap: `$${ab}-${cd}\\ge #$`,
  ratio: `$${ab}<#${cd}$`,
  perimeter: `둘레가 $#$ 이상`,
};
const prompt = questions(
  ["height", "diagonal", "sides"],
  ["slant", "gap", "ratio", "perimeter"],
  ["bases"],
  (scale, test) =>
    `네 변이 모두 한 원에 접하는 사다리꼴 $${roman("ABCD")}$에서 $${line("AB")}\\parallel ${line("CD")}$, $${angle("DAB")}=${deg(90)}$이다. $${ab}$와 $${cd}$의 길이는 자연수이고 $${ab}>${cd}$이다. ${scales[scale]}이고 ${limits[test]}일 때 가능한 순서쌍 $(${ab},${cd})$를 모두 구하고 그 이유를 설명하시오.`,
);
const bounds = [
  [12, 20],
  [15, 25],
  [16, 5],
  [21, 192],
  [27, 140],
  [20, 48],
  [15, 5],
  [30, 160],
  [28, 53],
  [33, 180],
  [35, 6],
  [18, 100],
] as const;

function factorization(n: number) {
  const parts: string[] = [];
  for (let k = 2; k <= n; k++) {
    let e = 0;
    while (n % k === 0) {
      n /= k;
      e++;
    }
    if (e) parts.push(e === 1 ? String(k) : `${k}^{${e}}`);
  }
  return parts.join("\\times ");
}

function make([h, bound]: (typeof bounds)[number], i: number): ReasoningCase {
  const { a: scale, b: test, print } = prompt.at(i);
  const odd = h % 2 === 1,
    unit = odd ? 2 : 1,
    r = (h * unit) / 2;
  const given = scale === "diagonal" ? h * h : h;
  const restore = {
    height: `$${ad}=${h}$이다.`,
    diagonal: `$${angle("ADC")}=${deg(90)}$이므로 $${ad}^2=${ac}^2-${cd}^2=${given}$이다. 따라서 $${ad}=\\sqrt{${given}}=${h}$이다.`,
    sides: `각 꼭짓점에서 그은 두 접선의 길이가 같아 대변의 합은 $${ab}+${cd}=${ad}+${bc}$이다. 따라서 $${ad}=${ab}+${cd}-${bc}=${h}$이다.`,
  }[scale];
  const rows = [];
  for (let y = 1; y < r; y++) {
    if ((r * r) % y) continue;
    const x = (r * r) / y;
    const a = (r + x) / unit,
      b = (r + y) / unit;
    const sum = x + y,
      diff = x - y;
    const [ok, condition] = {
      slant: [
        sum <= unit * bound,
        `${x}+${y}=${sum}${sum <= unit * bound ? "\\le " : ">"}${unit * bound}`,
      ],
      gap: [
        diff >= unit * bound,
        `${x}-${y}=${diff}${diff >= unit * bound ? "\\ge " : "<"}${unit * bound}`,
      ],
      ratio: [
        r < bound * y,
        `${bound}\\times ${y}=${bound * y}${r < bound * y ? ">" : "\\le "}${r}`,
      ],
      perimeter: [
        2 * (a + b) >= bound,
        `${x}+${y}=${sum}${2 * (a + b) >= bound ? "\\ge " : "<"}${(unit * bound) / 2 - 2 * r}`,
      ],
    }[test];
    const work = `$y=${y}$이면 $x=${r * r}\\div ${y}=${x}$이고 $${condition}$이므로 ${ok ? "가능하다" : "제외한다"}.`;
    rows.push({ x, y, a, b, ok, work });
  }
  const valid = rows.filter((t) => t.ok);
  if (
    !valid.length ||
    valid.length === rows.length ||
    !rows.every((t) => Number.isInteger(t.a) && Number.isInteger(t.b))
  )
    throw Error("두 밑변의 정수 조건과 범위를 확인해야 합니다.");
  const answer = pairs(valid.map((t) => [t.a, t.b]));

  const check = {
    slant: `$${bc}=x+y$이므로 $x+y\\le ${unit}\\times ${bound}=${unit * bound}$이다.`,
    gap: `두 밑변의 차에서 $x-y\\ge ${unit}\\times ${bound}=${unit * bound}$이다.`,
    ratio: `$${r}+x<${bound}(${r}+y)$의 양변에 $y$를 곱한다. $xy=${r}^2$이므로 왼쪽은 $${r}y+${r}^2=${r}(y+${r})$이다. 양변을 $y+${r}$로 나누면 $${r}<${bound}y$이다.`,
    perimeter: `마주 보는 변의 합이 같아 둘레는 $2(${ab}+${cd})$이다. 따라서 $2(${2 * r}+x+y)\\ge ${unit}\\times ${bound}=${unit * bound}$에서 $x+y\\ge ${(unit * bound) / 2}-${2 * r}=${(unit * bound) / 2 - 2 * r}$이다.`,
  }[test];
  const add = (x: number, a: number) =>
    odd ? `(${r}+${x})\\div 2=${r + x}\\div 2=${a}` : `${r}+${x}=${a}`;
  return {
    parameters: { [scale]: given, [test]: bound },
    content: print(given, bound),
    answer,
    branch: odd
      ? "길이를 두 배로 하여 홀수 약수로 구성"
      : "자연수 반지름으로 바로 구성",
    steps: [
      `반지름은 접선에 수직이므로 평행한 두 변의 접점을 이으면 지름이다. ${restore}`,
      odd
        ? `높이가 홀수라서 도형을 $2$배로 늘려 계산한다. 지름은 $2\\times ${h}=${2 * h}$, 반지름은 $${r}$이다.`
        : `반지름은 $${h}\\div 2=${r}$이다.`,
      `중심을 ${O}, 변 $${bc}$의 접점을 ${T}라 한다. 직각의 꼭짓점, 양쪽 접점, 중심은 정사각형을 이루므로 접선의 길이는 $${r}$이다.`,
      `$${bt}=x$, $${ct}=y$로 놓는다. ${B}, ${C}에서 그은 두 접선의 길이는 각각 같으므로 $${ab}=${r}+x$, $${cd}=${r}+y$, $${bc}=x+y$이고 $x>y>0$이다.`,
      `${C}에서 밑변에 내린 수선으로 두 직각변이 $x-y$, $${2 * r}$인 삼각형이 생긴다. $(x+y)^2=(x-y)^2+${2 * r}^2$에서 제곱항을 지우면 $2xy-(-2xy)=4xy=${4 * r * r}$이므로 $xy=${4 * r * r}\\div 4=${r * r}$이다.`,
      `$x,y$는 밑변에서 $${r}$을 뺀 자연수이다. $y^2<xy=${r}^2$에서 $y<${r}$이다. $${r * r}=${factorization(r * r)}$에서 가능한 약수 $y$는 ${list(rows.map((t) => t.y))}이다. ${odd ? `홀수의 약수 $x,y$는 홀수이므로 늘린 두 밑변은 짝수이다.` : ""}`.trim(),
      check,
      ...rows.map((t) => t.work),
      `높이 $${2 * r}$, 밑변 $${r}+x$, $${r}+y$로 사다리꼴을 그려 ${A}, ${D} 쪽 세 변에 원을 접하게 놓는다. $${bc}^2=(x-y)^2+4xy=(x+y)^2$이므로 $${bc}=x+y$이다.`,
      `$${ob}^2=x^2+${r}^2$, $${oc}^2=y^2+${r}^2$이다. $${bc}$를 $x$, $y$로 나눈 점에 높이 $${r}$인 수선을 세우면 삼각형 $${roman("OBC")}$와 세 변이 각각 같아 합동이다. 따라서 ${O}에서 $${bc}$까지의 거리도 $${r}$이라 이 변도 접한다.`,
      `${odd ? "길이를 다시 반으로 줄이면" : "두 밑변을 구하면"} ${valid.map(({ x, y, a, b }) => `$${ab}=${add(x, a)}$, $${cd}=${add(y, b)}$`).join(" 또는 ")}이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `높이 $${h}$를 구하고 ${odd ? "두 배로 늘린" : "원래"} 도형에서 접선 길이로 세 변을 나타냈다.`,
        `평행한 두 변 사이 거리가 지름과 같음을 보였다.`,
        `직각에 놓인 두 접점과 중심이 만드는 정사각형부터 이용했다.`,
        `높이 $${h}$를 원래 반지름으로 보았다.`,
      ),
      mark(
        `피타고라스 정리로 $xy=${r * r}$을 얻고 $0<y<${r}$로 좁혔다.`,
        `직각삼각형의 두 직각변을 $x-y$, $${2 * r}$로 나타냈다.`,
        `빗변과 한 직각변의 제곱의 차를 합과 차의 곱으로 인수분해했다.`,
        `$y=${r}$이면 두 밑변이 같아지는데도 포함했다.`,
      ),
      mark(
        `약수 ${list(rows.map((t) => t.y))}를 빠짐없이 조사하고 주어진 부등식으로 걸러 냈다.`,
        `$y=${valid[0].y}$에 맞는 $x=${valid[0].x}$를 구했다.`,
        `긴 밑변부터 가능한 약수로 정하고 짧은 밑변의 조건을 대입했다.`,
        odd
          ? `두 배로 늘린 밑변을 그대로 답에 썼다.`
          : `부등식에 맞지 않는 $y=${rows.find((row) => !row.ok)!.y}$도 포함했다.`,
      ),
      mark(
        `네 번째 변과 중심의 거리도 $${r}$임을 증명하고 원래 두 변의 길이를 밝혔다.`,
        `반지름 $${r}$인 원을 세 변에 접하게 놓았다.`,
        `중심에서 기울어진 변에 수선을 내려 두 직각삼각형에서 수선의 길이를 구했다.`,
        `마주 보는 두 변의 합만 확인하고 실제 원의 위치를 보이지 않았다.`,
      ),
    ],
  };
}
export const integerBases = rangeFamily({
  id: "reasoning-m3-range-integer-bases",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABCDOT",
  title: "한 원에 접하는 사다리꼴의 두 밑변",
  insight:
    "접선과 직각삼각형으로 길이의 곱을 구하고 정수 조건을 만족하는 쌍마다 마지막 변이 원에 접하는지 다시 증명해야 한다.",
  cases: bounds.map(make),
  solve(content, figure) {
    const {
      a: scale,
      b: test,
      values: [measure, bound],
    } = prompt.read(content, figure);
    const h = scale === "diagonal" ? Math.sqrt(measure) : measure;
    // For integral bases a,b, the slant equality forces h=2ab/(a+b).
    // A rational square root of an integral measurement is integral.
    if (!Number.isInteger(h)) throw Error("정수 밑변에 맞는 높이가 아닙니다.");
    // Search Pythagorean triples in the original units. The oblique
    // length c is integral by the equal sums of opposite sides. Hence
    // c - gap >= 1 and c + gap <= height². No tangent factor pairs.
    const result: number[][] = [];
    for (let gap = 1; 2 * gap < h * h; gap++) {
      const side = Math.sqrt(h * h + gap * gap);
      if (!Number.isInteger(side)) continue;
      const a = (h + side + gap) / 2,
        b = a - gap;
      if (!Number.isInteger(a) || 2 * b <= h) continue;
      if (
        {
          slant: side <= bound,
          gap: gap >= bound,
          ratio: a < bound * b,
          perimeter: a + b + h + side >= bound,
        }[test]
      )
        result.push([a, b]);
    }
    if (!result.length) throw Error("밑변의 조건과 맞지 않습니다.");
    return pairs(result.reverse());
  },
});
