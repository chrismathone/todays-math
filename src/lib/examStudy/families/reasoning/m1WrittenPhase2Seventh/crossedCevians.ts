import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const prompt =
  /그림과 같이 삼각형 \$\\mathrm\{ABC\}\$의 변 \$\\overline\{\\mathrm\{BC\}\}\$의 양 끝점 사이에 점 \$\\mathrm\{D\}\$, 변 \$\\overline\{\\mathrm\{CA\}\}\$의 양 끝점 사이에 점 \$\\mathrm\{E\}\$를 잡는다\. 선분 \$\\overline\{\\mathrm\{AD\}\}\$와 선분 \$\\overline\{\\mathrm\{BE\}\}\$의 교점을 \$\\mathrm\{P\}\$라 한다\. \$\\angle\\mathrm\{ACB\}=(\d+)\^\\circ\$, \$\\angle\\mathrm\{ADC\}=(\d+)\^\\circ\$, \$\\angle\\mathrm\{BEC\}=(\d+)\^\\circ\$일 때 \$\\angle\\mathrm\{DPE\}\$의 크기를 구하고, 그 이유를 설명하시오\./u;
const answer = (value: number) => tex`$\angle\mathrm{DPE}=${value}^\circ$`;

type Point = { x: number; y: number };

const direction = (degrees: number): Point => ({
  x: Math.cos((degrees * Math.PI) / 180),
  y: -Math.sin((degrees * Math.PI) / 180),
});
const cross = (left: Point, right: Point) =>
  left.x * right.y - left.y * right.x;

function intersection(
  a: Point,
  angleA: number,
  b: Point,
  angleB: number,
): Point {
  const left = direction(angleA);
  const right = direction(angleB);
  const t = cross({ x: b.x - a.x, y: b.y - a.y }, right) / cross(left, right);
  return { x: a.x + t * left.x, y: a.y + t * left.y };
}

function figure(a: number, b: number, alpha: number, beta: number) {
  const A = { x: 0, y: 0 };
  const B = { x: 220, y: 0 };
  return {
    version: 2,
    points: {
      A: { ...A, dot: true },
      B: { ...B, dot: true },
      C: { ...intersection(A, a, B, 180 - b), dot: true },
      D: { ...intersection(A, alpha, B, 180 - b), dot: true },
      E: { ...intersection(A, a, B, 180 - beta), dot: true },
      P: { ...intersection(A, alpha, B, 180 - beta), dot: true },
    },
    labels: {
      A: { text: "A", dx: -9, dy: 13 },
      B: { text: "B", dx: 9, dy: 13 },
      C: { text: "C", dy: -13 },
      D: { text: "D", dx: 12, dy: -4 },
      E: { text: "E", dx: -12, dy: -4 },
      P: { text: "P", dy: 17 },
    },
    segments: {
      AB: { points: ["A", "B"] },
      BC: { points: ["B", "C"] },
      CA: { points: ["C", "A"] },
      AD: { points: ["A", "D"] },
      BE: { points: ["B", "E"] },
    },
    style: { padding: 22, font_size: 14 },
  };
}

function make(
  a: number,
  b: number,
  alpha: number,
  beta: number,
): ReasoningCase {
  const c = 180 - a - b;
  const u = alpha + b;
  const v = beta + a;
  const smallSum = alpha + beta;
  const value = 180 - smallSum;
  const first = tex`$\mathrm{B,D,C}$가 이 순서로 한 직선 위에 있으므로 $\angle\mathrm{ADC}$는 삼각형 $\mathrm{ABD}$의 외각이다. 따라서 $\angle\mathrm{BAD}+\angle\mathrm{ABC}=${u}^\circ$이다.`;
  const second = tex`$\mathrm{A,E,C}$가 이 순서로 한 직선 위에 있으므로 $\angle\mathrm{BEC}$는 삼각형 $\mathrm{ABE}$의 외각이다. 따라서 $\angle\mathrm{ABE}+\angle\mathrm{BAC}=${v}^\circ$이다.`;
  const cancel = tex`삼각형 $\mathrm{ABC}$의 내각의 합에서 $\angle\mathrm{BAC}+\angle\mathrm{ABC}=180^\circ-${c}^\circ=${a + b}^\circ$이다. 두 외각의 식을 더한 뒤 이 두 내각의 합을 빼면 $\angle\mathrm{BAD}+\angle\mathrm{ABE}=(${u}+${v}-${a + b})^\circ=${smallSum}^\circ$이다.`;
  const finish = tex`점 $\mathrm{P}$는 선분 $\overline{\mathrm{AD}}$와 선분 $\overline{\mathrm{BE}}$의 내부에 있으므로 $\angle\mathrm{PAB}$와 $\angle\mathrm{ABP}$의 크기의 합도 $${smallSum}^\circ$이다. 삼각형 $\mathrm{ABP}$에서 $\angle\mathrm{APB}=(180-${smallSum})^\circ=${value}^\circ$이다.`;
  const vertical = tex`$\angle\mathrm{DPE}$와 $\angle\mathrm{APB}$는 맞꼭지각이므로 크기가 같다. 따라서 ${answer(value)}이다.`;
  return {
    parameters: { c, u, v },
    branch: "두 외각에 들어 있는 큰 삼각형의 밑각 합 소거",
    content: tex`그림과 같이 삼각형 $\mathrm{ABC}$의 변 $\overline{\mathrm{BC}}$의 양 끝점 사이에 점 $\mathrm{D}$, 변 $\overline{\mathrm{CA}}$의 양 끝점 사이에 점 $\mathrm{E}$를 잡는다. 선분 $\overline{\mathrm{AD}}$와 선분 $\overline{\mathrm{BE}}$의 교점을 $\mathrm{P}$라 한다. $\angle\mathrm{ACB}=${c}^\circ$, $\angle\mathrm{ADC}=${u}^\circ$, $\angle\mathrm{BEC}=${v}^\circ$일 때 $\angle\mathrm{DPE}$의 크기를 구하고, 그 이유를 설명하시오.`,
    figureSpec: figure(a, b, alpha, beta),
    answer: answer(value),
    steps: [first, second, cancel, finish, vertical],
    methods: [
      mark(
        first + " " + second,
        "두 외각 중 하나를 알맞은 삼각형의 나머지 두 내각의 합으로 나타냈다.",
        "작은 두 삼각형에서 각각 내각의 합과 평각을 이용해 같은 두 식을 얻었다.",
        tex`두 외각을 삼각형 $\mathrm{ABC}$의 외각으로 보았다.`,
      ),
      mark(
        cancel,
        "큰 삼각형에서 두 밑각의 합을 바르게 구했다.",
        "두 외각의 합에 들어 있는 네 각을 큰 삼각형의 밑각 두 개와 작은 삼각형의 밑각 두 개로 묶어 계산했다.",
        tex`두 외각의 합에서 큰 삼각형의 꼭짓점 $\mathrm{C}$의 각을 바로 뺐다.`,
      ),
      mark(
        finish + " " + vertical,
        "교점에서 맞꼭지각인 두 각을 올바르게 찾았다.",
        tex`교점 $\mathrm{P}$의 이웃 각이 작은 삼각형의 한 외각임을 이용해 먼저 구한 뒤 평각에서 그 값을 뺐다.`,
        "두 직선의 이웃한 각을 맞꼭지각으로 보았다.",
      ),
    ],
  };
}

function solvePrinted(content: string) {
  const [c, u, v] = read(content, undefined, prompt).map(Number);
  const base = 180 - c;
  if (c <= 0 || u <= 0 || v <= 0 || u >= base || v >= base || u + v <= base)
    throw Error("각의 크기로 삼각형의 점 순서를 만들 수 없습니다.");
  // C-D-P-E is a simple quadrilateral. Its angles at D and E are
  // the printed givens, so the fourth angle follows from the other three.
  return { base, u, v, value: 360 - c - u - v };
}

const innerEnd = tex`교점에서 $\angle\mathrm{DPE}$와 이웃한 각 $\angle\mathrm{EPA}$의 크기를 각각 구하고, 큰 삼각형의 어느 부분을 빼야 하는지 설명하시오.`;
function innerPrompt(c: number, ca: number, cb: number) {
  return tex`그림의 삼각형 $\mathrm{ABC}$에서 점 $\mathrm{D}$는 변 $\overline{\mathrm{BC}}$의 내부에, 점 $\mathrm{E}$는 변 $\overline{\mathrm{CA}}$의 내부에 있다. 두 선분 $\overline{\mathrm{AD}}$와 $\overline{\mathrm{BE}}$의 교점은 $\mathrm{P}$이다. $\angle\mathrm{ACB}=${c}^\circ$, $\angle\mathrm{CAD}=${ca}^\circ$, $\angle\mathrm{CBE}=${cb}^\circ$이다. ${innerEnd}`;
}
const innerAnswer = (value: number) =>
  tex`$\angle\mathrm{DPE}=${value}^\circ$이고 $\angle\mathrm{EPA}=${180 - value}^\circ$이다.`;

function makeInner(
  a: number,
  b: number,
  alpha: number,
  beta: number,
): ReasoningCase {
  const c = 180 - a - b,
    ca = a - alpha,
    cb = b - beta;
  const base = a + b;
  const sum = alpha + beta;
  const value = 180 - sum;
  const split = tex`삼각형 $\mathrm{ABC}$의 두 밑각의 합은 $(180-${c})^\circ=${base}^\circ$이다. 점 $\mathrm{A}$에서는 큰 밑각에서 $\angle\mathrm{CAD}$를 빼야 $\angle\mathrm{PAB}$가 남고, 점 $\mathrm{B}$에서는 큰 밑각에서 $\angle\mathrm{CBE}$를 빼야 $\angle\mathrm{ABP}$가 남는다.`;
  const sumProof = tex`따라서 삼각형 $\mathrm{ABP}$의 두 밑각의 합은 $(${base}-${ca}-${cb})^\circ=${sum}^\circ$이고 $\angle\mathrm{APB}$의 크기는 $(180-${sum})^\circ=${value}^\circ$이다.`;
  const adjacent = tex`교점에서 $\angle\mathrm{DPE}$는 $\angle\mathrm{APB}$와 맞꼭지각이다. $\angle\mathrm{EPA}$는 $\angle\mathrm{DPE}$와 이웃해 평각을 이루므로 두 각의 크기는 각각 $${value}^\circ$, $${180 - value}^\circ$이다.`;
  return {
    parameters: { c, ca, cb, innerAngles: true },
    branch: "큰 밑각의 합에서 바깥에 남긴 두 안쪽 조각을 제외",
    content: innerPrompt(c, ca, cb),
    figureSpec: figure(a, b, alpha, beta),
    answer: innerAnswer(value),
    steps: [
      "큰 삼각형과 교점으로 생긴 삼각형에서 같은 쪽 밑변을 기준으로 본다.",
      split,
      sumProof,
      adjacent,
      innerAnswer(value),
    ],
    methods: [
      mark(
        split,
        "큰 삼각형 밑각의 합을 구하거나 큰 밑각에서 빼야 할 각 하나를 정확히 찾았다.",
        "큰 밑각을 각각 문자로 놓고 교점 삼각형의 밑각을 그 차로 나타냈다.",
        "교점 삼각형의 밑각에 인쇄된 두 각을 그대로 사용했다.",
      ),
      mark(
        sumProof,
        "작은 삼각형의 밑각의 합을 정확히 구했다.",
        "두 밑각의 차를 먼저 더한 식을 큰 삼각형의 내각 합에 넣었다.",
        "큰 밑각의 합에 빼야 할 두 각을 더했다.",
      ),
      mark(
        adjacent,
        "교점에서 맞꼭지각과 이웃한 두 각 중 하나의 관계를 옳게 밝혔다.",
        "각의 두 변을 계속 연장해 맞꼭지각과 평각에 해당하는 각을 각각 표시했다.",
        "평각을 이루는 두 이웃 각의 크기를 같다고 보았다.",
      ),
    ],
  };
}

function checkInner(content: string) {
  const [c, ca, cb] = [...content.matchAll(/=(\d+)\^\\circ/g)].map(([, n]) =>
    Number(n),
  );
  if (
    ![c, ca, cb].every((n) => n > 0) ||
    c + ca + cb >= 180 ||
    content !== innerPrompt(c, ca, cb)
  )
    throw Error("삼각형의 안쪽에 놓인 각을 확인해야 합니다.");
  // In C-D-P-E, sum the other three interior angles, deriving D and E
  // from triangles C-D-A and C-E-B.
  return { c, ca, cb, value: 360 - c - (180 - c - ca) - (180 - c - cb) };
}

export const crossedCevians: ReasoningFamily = {
  id: "reasoning-m1-phase2-crossed-cevians",
  grade: "중1",
  section: "삼각형의 내각과 외각",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-05-01-c5", "m1-05-02-c8"],
  geometryPoints: "ABCDEP",
  title: "두 외각의 합으로 교점에서 마주 보는 각 구하기",
  insight:
    "서로 다른 두 삼각형의 외각을 내각으로 풀면 큰 삼각형의 밑각 합이 한 번 들어간다. 그 합을 빼면 교점의 각을 만드는 작은 삼각형의 밑각 합이 남는다.",
  cases: [
    ...[56, 60, 64].flatMap((a) =>
      [49, 54].flatMap((b) =>
        [23, 27].flatMap((alpha) =>
          [22, 26].map((beta) => make(a, b, alpha, beta)),
        ),
      ),
    ),
    ...[54, 59, 66].flatMap((a) =>
      [48, 51].flatMap((b) =>
        [23, 28].flatMap((alpha) =>
          [21, 25].map((beta) => makeInner(a, b, alpha, beta)),
        ),
      ),
    ),
  ],
  solve(content) {
    if (content.endsWith(innerEnd))
      return innerAnswer(checkInner(content).value);
    return answer(solvePrinted(content).value);
  },
  methodEvidence(content) {
    if (content.endsWith(innerEnd)) {
      const { c, ca, cb, value } = checkInner(content);
      return [
        [tex`=${180 - c}^\circ$`, "큰 밑각에서"],
        [`${180 - c}-${ca}-${cb}`],
        [tex`$${value}^\circ$`, tex`$${180 - value}^\circ$`],
      ];
    }
    const { base, u, v, value } = solvePrinted(content);
    return [
      [
        tex`\angle\mathrm{BAD}+\angle\mathrm{ABC}=${u}`,
        tex`\angle\mathrm{ABE}+\angle\mathrm{BAC}=${v}`,
      ],
      [tex`${u}+${v}-${base}`, tex`${180 - value}^\circ`],
      [tex`\angle\mathrm{APB}=(180-${180 - value})^\circ=${value}`, "맞꼭지각"],
    ];
  },
};
