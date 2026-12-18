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
  tri,
} from "./common";

/**
 * J20705 삼각형의 무게중심 · 심화상. In parallelogram ABCD the segment from
 * A to the midpoint M of BC meets BD at the centroid P of △ABC, so
 * BP = BD/3. A point R of BD makes △ARM whose area compares with △ABM by
 * RP:BP; R may lie on either side of P, and points off the open segment BD
 * (including the endpoint B) are removed.
 */
interface Gram {
  area: number;
  bd: number;
  target: number;
}

const [M, P, R] = [..."MPR"].map(point);
const BD = seg("BD"),
  BC = seg("BC"),
  AM = seg("AM"),
  BP = seg("BP"),
  RP = seg("RP"),
  BR = seg("BR"),
  BO = seg("BO");

function figure() {
  // Generic parallelogram; P is the true centroid of △ABC in the picture.
  return {
    version: 2,
    style: { padding: 22, font_size: 16 },
    points: {
      A: [60, 0],
      B: [0, 150],
      C: [240, 150],
      D: [300, 0],
      M: [120, 150],
      O: [150, 75],
      P: [100, 100],
    },
    labels: {
      A: { text: "A", dx: -10, dy: -10 },
      B: { text: "B", dx: -12, dy: 12 },
      C: { text: "C", dx: 12, dy: 12 },
      D: { text: "D", dx: 12, dy: -10 },
      M: { text: "M", dx: 0, dy: 17 },
      O: { text: "O", dx: 4, dy: -14 },
      P: { text: "P", dx: -16, dy: -4 },
    },
    segments: {
      AB: ["A", "B"],
      BM: ["B", "M"],
      MC: ["M", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      BD: ["B", "D"],
      AC: { points: ["A", "C"], dash: "6 4" },
      AM: ["A", "M"],
    },
  };
}

function prompt(g: Gram) {
  return tex`넓이가 $${g.area}$인 평행사변형 $${rm("ABCD")}$에서 대각선의 길이는 $${BD}=${g.bd}$이고, 두 대각선의 교점은 ${point("O")}이다. 변 $${BC}$의 중점 ${M}과 꼭짓점 ${point("A")}를 이은 선분 $${AM}$이 대각선 $${BD}$와 만나는 점을 ${P}라 한다. 대각선 $${BD}$ 위의 점 ${R}이 두 점 ${point("B")}, ${point("D")}가 아니고 $${tri("ARM")}$의 넓이가 $${g.target}$일 때, $${BR}$의 길이로 가능한 값을 모두 구하시오. 점 ${P}가 어떤 점인지 밝히고, 조건에 맞지 않는 위치를 버린 이유를 함께 쓰시오.`;
}

function analyse(g: Gram) {
  const bp = g.bd / 3;
  const half = g.area / 2;
  const quarter = g.area / 4;
  const rp = (bp * g.target) / quarter;
  const near = bp - rp;
  const far = bp + rp;
  const nearOk = near > 0 && near < g.bd;
  const farOk = far > 0 && far < g.bd;
  const values = [nearOk ? near : null, farOk ? far : null].filter(
    (v): v is number => v !== null,
  );
  return { bp, half, quarter, rp, near, far, nearOk, farOk, values };
}

const bpLine = (g: Gram) => {
  const a = analyse(g);
  return tex`${BP}=\frac{1}{3}\times${g.bd}=${a.bp}`;
};
const ratioLine = (g: Gram) => {
  const a = analyse(g);
  return tex`${g.target}:${a.quarter}=${RP}:${a.bp}`;
};
const nearLine = (g: Gram) => {
  const a = analyse(g);
  return `${a.bp}-${a.rp}=${a.near}`;
};
const farLine = (g: Gram) => {
  const a = analyse(g);
  return `${a.bp}+${a.rp}=${a.far}`;
};

function answerOf(g: Gram) {
  return tex`$${BR}$의 길이로 가능한 값은 ${analyse(g)
    .values.map((v) => `$${v}$`)
    .join(", ")}이다.`;
}

function centroidCase(g: Gram): ReasoningCase {
  const a = analyse(g);
  const answer = answerOf(g);
  const bisect = tex`평행사변형의 두 대각선은 서로 다른 것을 이등분하므로 점 ${point("O")}는 $${seg("AC")}$와 $${BD}$의 중점이고, $${BO}$의 길이는 $${BD}$의 절반이다.`;
  const centroid = tex`$${tri("ABC")}$에서 $${BO}$는 꼭짓점 ${point("B")}와 대변 $${seg("AC")}$의 중점을 이은 중선이고, $${AM}$은 꼭짓점 ${point("A")}와 대변 $${BC}$의 중점을 이은 중선이다. 두 중선의 교점 ${P}는 $${tri("ABC")}$의 무게중심이고, 무게중심은 중선을 꼭짓점으로부터 $2:1$로 나누므로 $${BP}$의 길이는 $${BO}$의 $\frac{2}{3}$, 곧 $${BD}$의 $\frac{1}{3}$이다. 따라서 $${bpLine(g)}$이다.`;
  const areas = tex`대각선은 평행사변형의 넓이를 이등분하므로 $${tri("ABC")}$의 넓이는 $${a.half}$이다. 중선 $${AM}$은 $${tri("ABC")}$의 넓이를 이등분하므로 $${tri("ABM")}$의 넓이는 $${a.quarter}$이다.`;
  const compare = tex`$${tri("ARM")}$와 $${tri("ABM")}$는 밑변 $${AM}$을 함께 가진다. 두 점 ${R}, ${point("B")}에서 직선 $${rm("AM")}$에 내린 수선은 점 ${P}를 지나는 직선 $${rm("BD")}$와 함께 닮은 두 직각삼각형을 만들므로, 두 수선의 길이의 비는 $${RP}:${BP}$와 같다. 따라서 두 삼각형의 넓이의 비도 $${RP}:${BP}$이고 $${ratioLine(g)}$에서 $${RP}=${a.rp}$이다.`;
  const nearText = a.nearOk
    ? tex`점 ${R}이 ${P}보다 ${point("B")}에 가까우면 $${BR}=${nearLine(g)}$이고, 이 점은 대각선 $${BD}$ 위에 있으므로 가능하다.`
    : a.near === 0
      ? tex`점 ${R}이 ${P}보다 ${point("B")}에 가까우면 $${BR}=${nearLine(g)}$이 되어 ${R}이 꼭짓점 ${point("B")}와 겹친다. 점 ${R}은 ${point("B")}가 아니어야 하므로 이 위치는 버린다.`
      : tex`점 ${R}이 ${P}보다 ${point("B")}에 가까우면 $${BR}$의 길이는 $${BP}-${RP}$이어야 하는데, 그 값이 $${nearLine(g)}$로 $0$보다 작아 ${R}이 대각선 $${BD}$를 벗어난다. 따라서 이 위치는 버린다.`;
  const farText = a.farOk
    ? tex`점 ${R}이 ${P}보다 ${point("D")}에 가까우면 $${BR}=${farLine(g)}$이고, 이 값은 $${g.bd}$보다 작아 점 ${R}이 대각선 $${BD}$ 위에 있으므로 가능하다.`
    : tex`점 ${R}이 ${P}보다 ${point("D")}에 가까우면 $${BR}=${farLine(g)}$인데 이 값은 $${g.bd}$보다 작지 않아 ${R}이 대각선 $${BD}$ 위에 있지 않으므로 버린다.`;
  const close = tex`${nearText} ${farText} 따라서 ${answer}`;
  return {
    parameters: { ...g },
    branch:
      a.values.length === 2
        ? "양쪽 위치 모두 가능"
        : a.near === 0
          ? "한쪽이 꼭짓점과 겹침"
          : "한쪽이 대각선 밖",
    content: prompt(g),
    figureSpec: figure(),
    answer,
    steps: [bisect, centroid, areas, compare, close],
    methods: [
      mark(
        tex`점 ${P}가 $${tri("ABC")}$의 두 중선의 교점, 곧 무게중심임을 밝히고 $${bpLine(g)}$를 얻는다.`,
        "무게중심임은 밝혔으나 $2:1$의 비를 잘못 적용했거나 점 $\\mathrm{O}$가 중점인 근거를 빠뜨렸다.",
        "닮은 두 삼각형 $\\triangle\\mathrm{PBM}$과 $\\triangle\\mathrm{PDA}$의 닮음비 $1:2$에서 같은 길이를 얻어도 인정한다.",
        "점 $\\mathrm{P}$를 대각선의 중점으로 보아 $\\overline{\\mathrm{BP}}$를 대각선의 절반으로 잡았다.",
      ),
      mark(
        tex`$${tri("ABM")}$의 넓이 $${a.quarter}$를 구하고, 밑변이 같은 두 삼각형의 넓이의 비가 높이의 비 $${RP}:${BP}$와 같음을 써서 $${ratioLine(g)}$를 세운다.`,
        "넓이의 비를 세웠으나 $\\triangle\\mathrm{ABM}$의 넓이를 잘못 구했거나 높이의 비가 선분의 비와 같은 근거를 빠뜨렸다.",
        "$\\triangle\\mathrm{ABP}$와 $\\triangle\\mathrm{ARP}$로 나누어 넓이를 비교해도 인정한다.",
        "넓이의 비를 $\\overline{\\mathrm{BR}}:\\overline{\\mathrm{BP}}$로 잡았다.",
      ),
      mark(
        tex`점 ${R}이 ${P}의 양쪽에 있을 수 있음을 따져 $${nearLine(g)}$와 $${farLine(g)}$를 구하고, 대각선 밖이거나 끝점과 겹치는 위치를 버린다.`,
        "한쪽 위치만 구했거나, 두 위치를 구했으나 버릴 위치를 판단하지 않았다.",
        "점 $\\mathrm{R}$의 위치를 $\\overline{\\mathrm{BR}}$로 놓고 넓이의 식을 두 경우로 세워도 인정한다.",
        "대각선 밖이나 꼭짓점과 겹치는 위치를 그대로 답에 넣었다.",
      ),
    ],
  };
}

const editions: Gram[] = [
  { area: 48, bd: 18, target: 4 },
  { area: 48, bd: 18, target: 16 },
  { area: 60, bd: 15, target: 9 },
  { area: 80, bd: 24, target: 25 },
  { area: 72, bd: 21, target: 18 },
  { area: 56, bd: 12, target: 7 },
];

function read(content: string, figureSpec?: Record<string, unknown>): Gram {
  const m =
    /^넓이가 \$(\d+)\$인 평행사변형 \$\\mathrm\{ABCD\}\$에서 대각선의 길이는 \$\\overline\{\\mathrm\{BD\}\}=(\d+)\$이고, .*\$\\triangle \\mathrm\{ARM\}\$의 넓이가 \$(\d+)\$일 때,/.exec(
      content,
    );
  need(m, "발문의 조건을 읽을 수 없습니다.");
  const g: Gram = {
    area: Number(m[1]),
    bd: Number(m[2]),
    target: Number(m[3]),
  };
  need(
    g.area % 4 === 0 && g.bd % 3 === 0 && g.bd <= 60,
    "조건의 수를 확인하세요.",
  );
  need(prompt(g) === content, "발문의 조건이 완전하지 않습니다.");
  sameFigure(figureSpec, figure());
  return g;
}

export const parallelogramCentroidArea: ReasoningFamily = {
  ...middleTwo,
  section: "삼각형의 무게중심",
  difficulty: "심화상",
  id: "reasoning-m2-claude-sub-other-20261218-parallelogram-centroid-area",
  geometryPoints: "ABCDMOPR",
  title:
    "평행사변형 속 무게중심을 찾아 넓이가 정해진 대각선 위의 점 위치 정하기",
  insight:
    "평행사변형의 대각선과 한 변의 중점을 이은 선분이 만나는 점은 대각선이 만드는 삼각형의 무게중심이라는 사실을 알아차려야 대각선을 나누는 비가 생긴다. 그 비와 중선이 넓이를 이등분하는 성질로 기준 삼각형의 넓이를 구하고, 밑변을 함께 가지는 삼각형의 넓이가 높이의 비로 바뀐다는 점을 써서 점의 양쪽 위치를 모두 따진 뒤 대각선 밖이나 끝점이 되는 경우를 버려야 한다.",
  prerequisites: ["m2-05-05-c7", "m2-06-02-c6"],
  cases: editions.map(centroidCase),
  solve(content, figureSpec) {
    const g = read(content, figureSpec);
    // Independent route: place R at BR = r and use the area of △ARM as a
    // function of r, |r - BP| / BP × △ABM, then scan r on the open segment
    // in small rational steps of one sixth.
    const found: number[] = [];
    for (let six = 1; six < 6 * g.bd; six++) {
      const r = six / 6;
      const areaTimes = Math.abs(3 * r - g.bd) * g.area; // = 4·BD·area(ARM)
      if (areaTimes === 4 * g.bd * g.target) found.push(r);
    }
    need(found.every(Number.isInteger), "길이가 자연수가 아닙니다.");
    return tex`$${BR}$의 길이로 가능한 값은 ${found.map((v) => `$${v}$`).join(", ")}이다.`;
  },
  methodEvidence(content, figureSpec) {
    const g = read(content, figureSpec);
    return [[bpLine(g)], [ratioLine(g)], [nearLine(g), farLine(g)]];
  },
};
