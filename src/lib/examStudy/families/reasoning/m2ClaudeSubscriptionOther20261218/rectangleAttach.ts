import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  frac,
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
 * J20601 닮은 도형 · 심화상 (붙이기). A rectangle CEFG similar to ABCD is
 * attached on the right of ABCD. Two correspondences (CE↔BC or CE↔AB) and
 * two shapes of the union (CEFG lower or higher than ABCD) give four
 * linear equations; contradictions and non-natural lengths are removed.
 */
interface Attach {
  ab: number;
  bc: number;
  perimeter: number;
}

const [E, G] = [..."EG"].map(point);
const AB = seg("AB"),
  BC = seg("BC"),
  CE = seg("CE"),
  CG = seg("CG");
const ray = tex`\overrightarrow{${rm("CD")}}`;

function figure(t: Attach) {
  // ABCD is drawn in its true proportion; the extension lines show where E
  // and G may lie without fixing CEFG, whose shape is the unknown.
  const unit = 260 / (t.bc * 1.75);
  const w = t.bc * unit;
  const h = t.ab * unit;
  const extra = 0.75 * w;
  const top = 0;
  const bottom = 1.7 * h;
  return {
    version: 2,
    style: { padding: 22, font_size: 16 },
    points: {
      A: [0, bottom - h],
      B: [0, bottom],
      C: [w, bottom],
      D: [w, bottom - h],
      X: { x: w + extra, y: bottom, dot: false },
      Y: { x: w, y: top, dot: false },
    },
    labels: {
      A: { text: "A", dx: -12, dy: -8 },
      B: { text: "B", dx: -12, dy: 12 },
      C: { text: "C", dx: 8, dy: 15 },
      D: { text: "D", dx: -13, dy: -8 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      CX: { points: ["C", "X"], dash: "6 4" },
      DY: { points: ["D", "Y"], dash: "6 4" },
    },
    angles: {
      rightB: { vertex: "B", points: ["A", "C"], right: true, radius: 12 },
    },
  };
}

function prompt(t: Attach) {
  return tex`직사각형 $${rm("ABCD")}$에서 $${AB}=${t.ab}$, $${BC}=${t.bc}$이다. 변 $${BC}$의 연장선 위에 점 ${E}를 $${seg("BE")}>${BC}$가 되도록 잡고, 반직선 $${ray}$ 위에 점 ${G}를 잡아 직사각형 $${rm("CEFG")}$를 그렸더니 직사각형 $${rm("CEFG")}$가 직사각형 $${rm("ABCD")}$와 닮은 도형이 되었다. 두 직사각형을 붙여 만든 도형의 둘레의 길이는 $${t.perimeter}$이고, $${CE}$와 $${CG}$의 길이는 모두 자연수이다. 가능한 $(${CE},${CG})$를 모두 구하고, 대응하는 변과 두 직사각형의 높이를 비교한 경우를 나누어 조건에 맞지 않는 경우를 버린 이유를 쓰시오.`;
}

type Sub = {
  kind: "low" | "high";
  pN: number;
  pD: number;
  qN: number;
  qD: number;
};

/** Ratio p:q fixed by one correspondence; both shapes of the union. */
function orientation(t: Attach, r1: number, r2: number) {
  const half = t.perimeter / 2;
  const p0 = half - t.ab - t.bc;
  const low: Sub = { kind: "low", pN: p0, pD: 1, qN: p0 * r2, qD: r1 };
  const sum = half - t.bc;
  const high: Sub = {
    kind: "high",
    pN: sum * r1,
    pD: r1 + r2,
    qN: sum * r2,
    qD: r1 + r2,
  };
  const judge = (s: Sub) => {
    const q = s.qN / s.qD;
    const shapeOk = s.kind === "low" ? q <= t.ab : q > t.ab;
    const natural = s.pN % s.pD === 0 && s.qN % s.qD === 0 && s.pN > 0;
    return { ...s, shapeOk, natural, ok: shapeOk && natural };
  };
  return { r1, r2, p0, sum, low: judge(low), high: judge(high) };
}

function analyse(t: Attach) {
  const first = orientation(t, t.bc, t.ab);
  const second = orientation(t, t.ab, t.bc);
  const kept = [first.low, first.high, second.low, second.high]
    .filter((s) => s.ok)
    .map((s) => [s.pN / s.pD, s.qN / s.qD] as const)
    .sort((x, y) => x[0] - y[0]);
  return { first, second, kept };
}

const pairText = (t: Attach) =>
  analyse(t)
    .kept.map(([p, q]) => `(${p},${q})`)
    .join(",\\ ");
const lowEquation = (t: Attach) =>
  `2\\times(${t.bc}+p)+2\\times${t.ab}=${t.perimeter}`;
const highEquation = (t: Attach) => `2\\times(${t.bc}+p)+2q=${t.perimeter}`;

function answerOf(t: Attach) {
  const { kept } = analyse(t);
  return tex`가능한 $(${CE},${CG})$는 ${kept.map(([p, q]) => `$(${p},${q})$`).join(", ")}이다.`;
}

function subSentence(t: Attach, s: ReturnType<typeof orientation>["low"]) {
  const p = frac(s.pN, s.pD);
  const q = frac(s.qN, s.qD);
  const head =
    s.kind === "low"
      ? tex`$q\le ${t.ab}$이면 $p=${p}$이고 $q=${q}$이다.`
      : tex`$q>${t.ab}$이면 $p=${p}$이고 $q=${q}$이다.`;
  if (!s.shapeOk)
    return (
      head +
      (s.kind === "low"
        ? tex` 그런데 이 $q$의 값은 $${t.ab}$보다 커서 처음에 놓은 $q\le ${t.ab}$에 어긋나므로 이 경우는 일어나지 않는다.`
        : tex` 그런데 이 $q$의 값은 $${t.ab}$ 이하여서 처음에 놓은 $q>${t.ab}$에 어긋나므로 이 경우는 일어나지 않는다.`)
    );
  if (!s.natural)
    return (
      head +
      tex` 높이의 조건은 맞지만 길이가 자연수가 아니므로 이 경우는 버린다.`
    );
  return (
    head +
    tex` 높이의 조건과 자연수 조건을 모두 만족시키므로 $(${p},${q})$는 가능하다.`
  );
}

function attachCase(t: Attach): ReasoningCase {
  const { first, second, kept } = analyse(t);
  const answer = answerOf(t);
  const setup = tex`$${CE}=p$, $${CG}=q$로 놓는다. 직사각형의 닮음에서는 이웃한 두 변의 길이의 비가 같아야 하는데, 직사각형 $${rm("CEFG")}$의 이웃한 두 변 $${CE}$, $${CG}$를 직사각형 $${rm("ABCD")}$의 이웃한 두 변 $${BC}$, $${AB}$에 대응시키는 방법은 두 가지이다. $${CE}$가 $${BC}$에 대응하면 $p:q=${t.bc}:${t.ab}$이고, $${CE}$가 $${AB}$에 대응하면 $p:q=${t.ab}:${t.bc}$이다.`;
  const outline = tex`두 직사각형은 아랫변이 한 직선 위에 이어져 있으므로 붙여 만든 도형의 둘레에서 가로 방향 부분의 합은 $${t.bc}+p$의 $2$배이고, 세로 방향 부분의 합은 두 직사각형 가운데 높은 쪽 높이의 $2$배이다. 따라서 $q\le ${t.ab}$이면 $${lowEquation(t)}$에서 $p=${first.p0}$이고, $q>${t.ab}$이면 $${highEquation(t)}$에서 $p+q=${first.sum}$이다.`;
  const firstText = tex`$${CE}$가 $${BC}$에 대응하여 $p:q=${t.bc}:${t.ab}$인 경우를 따진다. ${subSentence(t, first.low)} ${subSentence(t, first.high)}`;
  const secondText = tex`$${CE}$가 $${AB}$에 대응하여 $p:q=${t.ab}:${t.bc}$인 경우를 따진다. ${subSentence(t, second.low)} ${subSentence(t, second.high)}`;
  const [p, q] = kept[0];
  const close = tex`예를 들어 $(${CE},${CG})=(${p},${q})$이면 두 직사각형의 이웃한 두 변의 비가 같고, 붙여 만든 도형의 둘레는 $2\times(${t.bc}+${p})+2\times${Math.max(t.ab, q)}=${t.perimeter}$이다. 네 경우를 모두 따져 남는 것은 $${pairText(t)}$뿐이므로 ${answer}`;
  return {
    parameters: { ...t },
    branch:
      kept.length > 1
        ? "낮게 붙는 경우와 높게 붙는 경우가 하나씩"
        : kept[0][1] <= t.ab
          ? "붙인 직사각형이 낮은 경우만"
          : "붙인 직사각형이 높은 경우만",
    content: prompt(t),
    figureSpec: figure(t),
    answer,
    steps: [setup, outline, firstText, secondText, close],
    methods: [
      mark(
        tex`대응하는 변을 두 가지로 나누어 $p:q=${t.bc}:${t.ab}$와 $p:q=${t.ab}:${t.bc}$를 모두 세운다.`,
        "닮음비의 식을 세웠으나 대응 가운데 하나만 따졌다.",
        "닮음비를 $k$로 놓고 $p$, $q$를 $k$로 나타내어 두 대응을 따져도 인정한다.",
        "직사각형의 가로끼리만 대응한다고 정하여 다른 대응을 빠뜨렸다.",
      ),
      mark(
        tex`붙여 만든 도형의 둘레를 높이의 비교로 나누어 $${lowEquation(t)}$와 $${highEquation(t)}$를 세운다.`,
        "둘레의 식을 하나만 세웠거나, 두 직사각형의 둘레를 그대로 더해 겹친 부분을 빼지 않았다.",
        "둘레를 이루는 선분을 하나하나 더하여 같은 식을 얻어도 인정한다.",
        "붙여 만든 도형의 둘레를 두 직사각형의 둘레의 합으로 보았다.",
      ),
      mark(
        tex`네 경우를 풀어 높이의 가정에 어긋나거나 자연수가 아닌 경우를 버리고 $${pairText(t)}$만 남긴다.`,
        "네 경우를 풀었으나 가정에 어긋나는 경우 또는 자연수가 아닌 경우 가운데 하나를 버리지 않았다.",
        "가능한 $q$의 범위를 먼저 나누고 정수 $p$, $q$를 찾아 확인하는 풀이도 인정한다.",
        "계산한 값이 처음에 놓은 높이의 가정을 만족시키는지 확인하지 않았다.",
      ),
    ],
  };
}

const editions: Attach[] = [
  { ab: 6, bc: 12, perimeter: 48 },
  { ab: 6, bc: 9, perimeter: 42 },
  { ab: 4, bc: 10, perimeter: 34 },
  { ab: 9, bc: 15, perimeter: 62 },
  { ab: 8, bc: 12, perimeter: 52 },
  { ab: 7, bc: 14, perimeter: 58 },
];

function read(content: string, figureSpec?: Record<string, unknown>): Attach {
  const g =
    /^직사각형 \$\\mathrm\{ABCD\}\$에서 \$\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+)\$이다\..*둘레의 길이는 \$(\d+)\$이고,/.exec(
      content,
    );
  need(g, "발문의 길이를 읽을 수 없습니다.");
  const t: Attach = {
    ab: Number(g[1]),
    bc: Number(g[2]),
    perimeter: Number(g[3]),
  };
  need(
    t.ab < t.bc && t.bc <= 40 && t.perimeter % 2 === 0 && t.perimeter <= 200,
    "조건의 수를 확인하세요.",
  );
  need(prompt(t) === content, "발문의 조건이 완전하지 않습니다.");
  sameFigure(figureSpec, figure(t));
  return t;
}

export const similarRectangleAttach: ReasoningFamily = {
  ...middleTwo,
  section: "닮은 도형",
  difficulty: "심화상",
  id: "reasoning-m2-claude-sub-other-20261218-similar-rectangle-attach",
  geometryPoints: "ABCDEFG",
  title:
    "닮은 직사각형을 붙인 도형의 둘레로 대응과 높이를 나누어 변의 길이 찾기",
  insight:
    "닮은 직사각형을 옆에 붙이면 어느 변끼리 대응하는지가 정해지지 않았고, 붙인 직사각형이 더 높은지 낮은지에 따라 둘레의 식도 달라진다. 두 갈래를 곱한 네 경우를 모두 풀고, 얻은 값이 처음의 높이 가정과 자연수 조건을 만족시키는지 되돌아보아야 가능한 길이만 남는다.",
  prerequisites: ["m1-03-06-c5"],
  cases: editions.map(attachCase),
  solve(content, figureSpec) {
    const t = read(content, figureSpec);
    // Independent route: test every pair of natural lengths directly.
    const found: string[] = [];
    for (let p = 1; p < t.perimeter; p++)
      for (let q = 1; q < t.perimeter; q++) {
        const similar = p * t.ab === q * t.bc || p * t.bc === q * t.ab;
        const outline = 2 * (t.bc + p) + 2 * Math.max(t.ab, q);
        if (similar && outline === t.perimeter) found.push(`$(${p},${q})$`);
      }
    return tex`가능한 $(${CE},${CG})$는 ${found.join(", ")}이다.`;
  },
  methodEvidence(content, figureSpec) {
    const t = read(content, figureSpec);
    return [
      [`p:q=${t.bc}:${t.ab}`, `p:q=${t.ab}:${t.bc}`],
      [lowEquation(t), highEquation(t)],
      [pairText(t)],
    ];
  },
};
