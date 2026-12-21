import { stableStringify } from "../../identity";
import { mark, only, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, deg, line, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningCase, ReasoningFamily } from "./types";

const tex = String.raw;
const section = "평행선";
const [ab, cd] = ["AB", "CD"].map(segment);
const [bap, abq, bax, xap, aby, ybq, bac, cdb, abd, acd] = [
  "BAP",
  "ABQ",
  "BAX",
  "XAP",
  "ABY",
  "YBQ",
  "BAC",
  "CDB",
  "ABD",
  "ACD",
].map(angle);

const style = { padding: 16, font_size: 19 };
type Position = [number, number];
function along([x, y]: Position, direction: number, length: number): Position {
  const radians = (direction * Math.PI) / 180;
  return [x + length * Math.cos(radians), y + length * Math.sin(radians)].map(
    (number) => Math.round(number * 1000) / 1000,
  ) as Position;
}

function divisionFigure(first: number, last: number, ratioLow: number) {
  // Change the full angle slightly for the schematic; retain the relative
  // ray order and both division ratios, without giving ruler values.
  const full = first + last + 4;
  const aboveFirst = (full * first) / (first + last);
  const belowFirst = (180 - full) / (1 + ratioLow);
  const B = along([0, 0], full, 170);
  return {
    version: 2,
    style,
    points: {
      A: [0, 0],
      B,
      P: [165, 0],
      Q: [B[0] + 165, B[1]],
      X: along([0, 0], full - aboveFirst, 65),
      Y: along(B, full - 180 + belowFirst, 65),
    },
    labels: {
      A: { text: "A", dx: -12, dy: -12 },
      B: { text: "B", dx: -10, dy: 14 },
      P: { text: "P", dx: 9, dy: -11 },
      Q: { text: "Q", dx: 9, dy: 13 },
      X: { text: "X", dx: 12, dy: -4 },
      Y: { text: "Y", dx: 13, dy: 2 },
    },
    segments: {
      AP: ["A", "P"],
      BQ: ["B", "Q"],
      AB: ["A", "B"],
      AX: ["A", "X"],
      BY: ["B", "Y"],
    },
  };
}

function crossingFigure(below: boolean) {
  // Only show the portions between the parallel lines. The relative
  // inclinations are correct; the unseen intersection is the unknown.
  return {
    version: 2,
    style,
    points: {
      A: [0, 0],
      B: [153, 0],
      C: [below ? 61 : 24, 108],
      D: [153 + (below ? 24 : 61), 108],
    },
    labels: {
      A: { text: "A", dx: -12, dy: -12 },
      B: { text: "B", dx: 12, dy: -12 },
      C: { text: "C", dx: -12, dy: 13 },
      D: { text: "D", dx: 12, dy: 13 },
    },
    segments: {
      AB: ["A", "B"],
      CD: ["C", "D"],
      AC: ["A", "C"],
      BD: ["B", "D"],
    },
  };
}

const divisionAnswer = (aboveLast: number, belowLast: number) =>
  `$${xap}=${deg(aboveLast)}$, $${ybq}=${deg(belowLast)}$`;
const crossingAnswer = (below: boolean, smaller: number) =>
  `두 평행선의 ${below ? "아래쪽" : "위쪽"}, $${deg(smaller)}$`;

const divisions = [
  [1, 2, 2],
  [1, 3, 2],
  [2, 3, 2],
  [1, 2, 3],
  [2, 3, 3],
  [1, 3, 3],
] as const;
const divisionCases = divisions.flatMap(([m, n, r]) =>
  range(10, 32).flatMap((t) => {
    const whole = (m + n) * t;
    const u = (180 - whole) / (1 + r);
    const gap = u - m * t;
    return Number.isInteger(u) &&
      whole >= 35 &&
      whole <= 145 &&
      Math.abs(gap) >= 6 &&
      Math.abs(gap) <= 28
      ? [{ m, n, r, t, u, gap }]
      : [];
  }),
);

function divisionProof(content: string) {
  const [m, n, r, amount, direction] = read(
    content,
    /^서로 평행한 두 수평선 위에 각각 점 \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$가 있고, \$\\mathrm\{A\}\$가 위쪽이다\. 위 수평선의 \$\\mathrm\{A\}\$ 오른쪽에 점 \$\\mathrm\{P\}\$, 아래 수평선의 \$\\mathrm\{B\}\$ 오른쪽에 점 \$\\mathrm\{Q\}\$를 잡는다\. 반직선 \$\\overrightarrow\{\\mathrm\{AX\}\}\$는 \$\\angle\\mathrm\{BAP\}\$의 내부에, 반직선 \$\\overrightarrow\{\\mathrm\{BY\}\}\$는 \$\\angle\\mathrm\{ABQ\}\$의 내부에 있다\. \$\\angle\\mathrm\{BAX\}:\\angle\\mathrm\{XAP\}=(\d+):(\d+)\$이고 \$\\angle\\mathrm\{YBQ\}\$의 크기는 \$\\angle\\mathrm\{ABY\}\$의 크기의 \$(\d+)\$배이다\. \$\\angle\\mathrm\{ABY\}\$의 크기는 \$\\angle\\mathrm\{BAX\}\$의 크기보다 \$(\d+)\^\{\\circ\}\$만큼 (크다|작다)\. \$\\angle\\mathrm\{XAP\}\$와 \$\\angle\\mathrm\{YBQ\}\$의 크기를 각각 구하고 그 까닭을 설명하시오\. 그림은 반직선의 위치를 보여 주며 각의 실제 크기와 다를 수 있다\.$/,
  );
  const [left, right, lower, delta] = [m, n, r, amount].map(Number);
  const gap = direction === "크다" ? delta : -delta;
  // Recover the four angles by checking the printed ratios and the
  // supplementary total, without using the construction's equation.
  return only(
    range(1, 179).flatMap((s) => {
      const t = (s * right) / left;
      const u = s + gap;
      const v = lower * u;
      return u > 0 && s + t + u + v === 180 ? [{ s, t, u, v, lower }] : [];
    }),
  );
}

const interceptEnd = tex`두 평행선 사이의 네 각을 모두 구하고, 왜 한 가지 크기로 정해지는지 설명하시오. 그림은 반직선의 위치를 보여 주며 각의 실제 크기와 다를 수 있다.`;
function matchingPrompt(m: number, n: number, r: number) {
  return tex`서로 평행한 두 수평선 위에 각각 점 $${roman("A")}$, $${roman("B")}$가 있고, $${roman("A")}$가 위쪽이다. 위 수평선의 $${roman("A")}$ 오른쪽에 점 $${roman("P")}$, 아래 수평선의 $${roman("B")}$ 오른쪽에 점 $${roman("Q")}$를 잡는다. 반직선 $\overrightarrow{\mathrm{AX}}$는 $${bap}$의 내부에, 반직선 $\overrightarrow{\mathrm{BY}}$는 $${abq}$의 내부에 있다. $${bax}:${xap}=${m}:${n}$이고 $${ybq}$의 크기는 $${aby}$의 크기의 $${r}$배이다. 또 $${xap}$와 $${ybq}$의 크기는 같다. ${interceptEnd}`;
}
const matchingAnswer = (s: number, t: number, u: number) =>
  tex`$${bax}=${deg(s)}$, $${xap}=${deg(t)}$, $${aby}=${deg(u)}$, $${ybq}=${deg(t)}$이다.`;

function matchingCase(m: number, n: number, r: number): ReasoningCase {
  const units = r * (m + n) + (1 + r) * n;
  const scale = 180 / units;
  const [s, t, u] = [r * m, r * n, n].map((units) => units * scale);
  const same = tex`윗부분의 마지막 각과 아랫부분의 마지막 각은 같으므로 둘을 비의 $${r * n}$몫으로 놓을 수 있다. 그러면 윗부분의 첫 각은 비의 $${r * m}$몫이고, 아랫부분의 첫 각은 그곳의 마지막 각을 $${r}$로 나눈 $${n}$몫이다.`;
  const total = tex`같은 쪽 안쪽 각은 합이 평각이므로 네 각의 합은 $${deg(180)}$이다. 네 몫의 합이 $${r * m}+${r * n}+${n}+${r * n}=${units}$이므로 비의 한 몫은 오직 $180\div${units}$도이다.`;
  const answer = matchingAnswer(Math.round(s), Math.round(t), Math.round(u));
  return {
    parameters: { m, n, r, matchingEnds: true },
    branch: "크기가 같은 두 끝 각에 몫을 맞추어 네 각의 통합 비",
    content: matchingPrompt(m, n, r),
    figureSpec: divisionFigure(Math.round(s), Math.round(t), r),
    ...response(
      answer,
      "윗부분의 두 각과 아랫부분의 두 각은 각각 전체 안쪽 각을 나눈 것이다.",
      mark(
        same,
        "크기가 같은 두 각에 같은 몫을 배정하고 적어도 한 각의 몫을 연결했다.",
        "두 비를 분수로 놓고 각각 끝 각을 같은 문자로 표시한 뒤 모든 각을 그 문자로 나타냈다.",
        "위아래 각에서 서로 다른 하나의 몫을 크기가 같은 몫으로 바로 놓았다.",
      ),
      mark(
        total,
        "네 부분의 합이 평각이라는 것을 설명하거나 한 몫의 크기를 바르게 나타냈다.",
        "엇각과 이웃한 평각을 그림에 표시한 뒤 네 각의 크기 합을 구했다.",
        "평행선에서 같은 쪽 안쪽 각이 크기까지 같다고 판단했다.",
      ),
      "각의 몫은 정해졌고 그 합이 평각으로 고정되므로 다른 크기의 배치는 생기지 않는다.",
      answer,
    ),
  };
}

function checkMatching(content: string) {
  const [, left, right] = /=(\d+):(\d+)\$/.exec(content) ?? [];
  const [, lower] = /\$(\d+)\$배/.exec(content) ?? [];
  const [m, n, r] = [left, right, lower].map(Number);
  requireCondition(
    m > 0 && n > 0 && r >= 2 && content === matchingPrompt(m, n, r),
  );
  const t = only(
    range(1, 179).filter(
      (value) =>
        value % r === 0 &&
        (value * m) % n === 0 &&
        (value * m) / n + value + value / r + value === 180,
    ),
  );
  return { s: (t * m) / n, t, u: t / r, r };
}

const splitSectors: ReasoningFamily = {
  id: "reasoning-m1-lower-parallel-interior-sector-ratios",
  grade: "중1",
  section,
  geometryPoints: "ABPQXY",
  directSelectionOnly: true,
  title: "평행선 안쪽의 두 각을 각기 다른 비로 나누기",
  difficulty: "심화하",
  insight:
    "한쪽 안쪽 각의 두 부분을 비로 나타내고, 다른 쪽 각까지 주어진 차와 배수로 같은 문자에 연결하여 평각의 합에서 복원한다.",
  cases: [
    ...divisionCases.map(({ m, n, r, t, u, gap }) => {
      const first = m * t,
        last = n * t;
      const belowLast = r * u;
      const absGap = Math.abs(gap);
      const sign = gap < 0 ? "-" : "+";
      const base = `${m === 1 ? "x" : `${m}x`}${sign}${absGap}`;
      return {
        parameters: { m, n, r, gap },
        branch: gap < 0 ? "아래쪽 첫 각이 작음" : "아래쪽 첫 각이 큼",
        figureSpec: divisionFigure(first, last, r),
        content: tex`서로 평행한 두 수평선 위에 각각 점 $${roman("A")}$, $${roman("B")}$가 있고, $${roman("A")}$가 위쪽이다. 위 수평선의 $${roman("A")}$ 오른쪽에 점 $${roman("P")}$, 아래 수평선의 $${roman("B")}$ 오른쪽에 점 $${roman("Q")}$를 잡는다. 반직선 $\overrightarrow{\mathrm{AX}}$는 $${bap}$의 내부에, 반직선 $\overrightarrow{\mathrm{BY}}$는 $${abq}$의 내부에 있다. $${bax}:${xap}=${m}:${n}$이고 $${ybq}$의 크기는 $${aby}$의 크기의 $${r}$배이다. $${aby}$의 크기는 $${bax}$의 크기보다 $${deg(absGap)}$만큼 ${gap > 0 ? "크다" : "작다"}. $${xap}$와 $${ybq}$의 크기를 각각 구하고 그 까닭을 설명하시오. 그림은 반직선의 위치를 보여 주며 각의 실제 크기와 다를 수 있다.`,
        ...response(
          divisionAnswer(last, belowLast),
          tex`$${bap}$와 $${abq}$는 평행한 두 수평선 사이에서 직선 $${line("AB")}$의 같은 쪽에 있다. $${bap}$의 엇각은 $${abq}$와 이웃하여 평각을 이루므로 두 각의 크기의 합은 $${deg(180)}$이다.`,
          mark(
            tex`윗각의 비 한 몫을 $x^{\circ}$라 두면 위쪽 두 부분의 크기는 $${deg(`${m === 1 ? "" : m}x`)}$와 $${deg(`${n}x`)}$이다. 아래쪽 첫 부분은 $${deg(`(${base})`)}$이고 나머지는 그 $${r}$배이다. 따라서 네 부분의 합에서 $${m + n}x+${1 + r}(${base})=180$이다.`,
            "윗각과 아랫각의 합이 평각임을 설명했거나, 위쪽 두 부분을 한 몫으로 바르게 표현했다.",
            "평각에서 먼저 위쪽 전체를 빼고, 남은 크기가 아래쪽 첫 부분의 몇 배인지 적용해도 된다.",
            "평행하므로 같은 쪽의 두 안쪽 각도 크기가 같다고 보았다.",
          ),
          tex`왼쪽을 전개하여 $x$가 있는 항만 남기면 $${m + n + (1 + r) * m}x=180${gap > 0 ? "-" : "+"}${(1 + r) * absGap}=${(m + n + (1 + r) * m) * t}$이다. 따라서 $x=${t}$이다.`,
          mark(
            tex`이에 따라 $${xap}=(${n}\times${t})^{\circ}=${deg(last)}$이다. $${aby}=(${m}\times${t}${sign}${absGap})^{\circ}=${deg(u)}$이므로 $${ybq}=(${r}\times${u})^{\circ}=${deg(belowLast)}$이다.`,
            "한 몫을 구해 두 요구 각 중 하나만 정확히 구했다.",
            "아랫각 전체를 먼저 구한 뒤 그 크기를 아래쪽 두 부분의 비로 나누어도 된다.",
            "위쪽 크기 차를 아래쪽의 두 번째 부분에 바로 더하거나 뺐다.",
          ),
          `따라서 답은 ${divisionAnswer(last, belowLast)}이다.`,
        ),
      };
    }),
    ...[
      [1, 1, 3],
      [1, 2, 2],
      [2, 1, 2],
      [5, 1, 2],
      [1, 4, 4],
      [3, 2, 4],
      [5, 2, 2],
      [1, 5, 5],
      [3, 1, 7],
      [5, 3, 3],
      [7, 2, 2],
      [5, 7, 2],
      [1, 8, 8],
      [3, 7, 7],
      [7, 2, 8],
      [7, 5, 5],
    ].map(([m, n, r]) => matchingCase(m, n, r)),
  ],
  solve(content, figure) {
    if (content.endsWith(interceptEnd)) {
      const { s, t, u, r } = checkMatching(content);
      requireCondition(
        stableStringify(figure) === stableStringify(divisionFigure(s, t, r)),
      );
      return matchingAnswer(s, t, u);
    }
    const { s, t, v, lower } = divisionProof(content);
    requireCondition(
      stableStringify(figure) === stableStringify(divisionFigure(s, t, lower)),
    );
    return divisionAnswer(t, v);
  },
  methodEvidence(content) {
    if (content.endsWith(interceptEnd)) {
      const { r } = checkMatching(content);
      return [
        [`$${r}$`, "같으므로"],
        ["합이 평각", `$${deg(180)}$`],
      ];
    }
    const data = divisionProof(content);
    return [[`=${180}$`], [`=${deg(data.t)}$`, `=${deg(data.v)}$`]];
  },
};

function crossingProof(content: string) {
  const [alpha, beta] = read(
    content,
    /^서로 평행한 두 수평선이 있다\. 위 수평선에는 점 \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$가, 아래 수평선에는 점 \$\\mathrm\{C\}\$, \$\\mathrm\{D\}\$가 각각 왼쪽부터 차례로 놓여 있다\. 두 직선 \$\\overleftrightarrow\{\\mathrm\{AC\}\}\$와 \$\\overleftrightarrow\{\\mathrm\{BD\}\}\$를 연장하면 두 수평선 사이가 아닌 곳에서 만난다\. \$\\angle\\mathrm\{BAC\}=(\d+)\^\{\\circ\}\$, \$\\angle\\mathrm\{CDB\}=(\d+)\^\{\\circ\}\$이다\. 교점이 두 수평선의 위쪽과 아래쪽 중 어느 쪽에 있는지 밝히고, 교점에서 두 직선이 이루는 작은 각의 크기를 구하시오\. 그림은 선분의 위치 관계만 보여 주며 교점과 각의 크기는 나타내지 않는다\.$/,
  ).map(Number);
  requireCondition(
    alpha > 0 && beta > 0 && alpha < 90 && beta < 90 && alpha !== beta,
  );
  const top = alpha + (180 - beta),
    low = beta + (180 - alpha);
  const side = only(
    [
      { below: true, sum: top },
      { below: false, sum: low },
    ].filter(({ sum }) => sum < 180),
  );
  return { alpha, beta, top, low, below: side.below, angle: 180 - side.sum };
}

const unseenIntersection: ReasoningFamily = {
  id: "reasoning-m1-lower-parallel-strip-unseen-intersection",
  grade: "중1",
  section,
  geometryPoints: "ABCD",
  directSelectionOnly: true,
  title: "평행선 양쪽의 밑각을 비교해 보이지 않는 교점 찾기",
  difficulty: "심화하",
  insight:
    "평행선의 같은 쪽 안쪽 각에서 보각을 얻고, 만날 때 만들어질 두 후보의 밑각 합을 평각과 비교하여 교점이 놓일 반평면을 결정한다.",
  cases: [32, 36, 39, 44, 48, 51, 55, 60].flatMap((alpha) =>
    [8, 14].flatMap((delta) =>
      [true, false].map((below) => {
        const beta = alpha + (below ? delta : -delta);
        const sumTop = alpha + (180 - beta);
        const sumLow = beta + (180 - alpha);
        const answer = crossingAnswer(below, delta);
        const sideName = below ? "아래쪽" : "위쪽";
        return {
          parameters: { alpha, beta },
          branch: below ? "아래쪽에서 만남" : "위쪽에서 만남",
          figureSpec: crossingFigure(below),
          content: tex`서로 평행한 두 수평선이 있다. 위 수평선에는 점 $${roman("A")}$, $${roman("B")}$가, 아래 수평선에는 점 $${roman("C")}$, $${roman("D")}$가 각각 왼쪽부터 차례로 놓여 있다. 두 직선 $${line("AC")}$와 $${line("BD")}$를 연장하면 두 수평선 사이가 아닌 곳에서 만난다. $${bac}=${deg(alpha)}$, $${cdb}=${deg(beta)}$이다. 교점이 두 수평선의 위쪽과 아래쪽 중 어느 쪽에 있는지 밝히고, 교점에서 두 직선이 이루는 작은 각의 크기를 구하시오. 그림은 선분의 위치 관계만 보여 주며 교점과 각의 크기는 나타내지 않는다.`,
          ...response(
            answer,
            tex`직선 $${line("AC")}$가 평행한 두 수평선을 가로지르므로 $${bac}$의 엇각은 $${acd}$와 붙어서 평각을 이룬다. 직선 $${line("BD")}$가 가로지르는 두 수평선에서도 $${cdb}$와 $${abd}$의 합은 $${deg(180)}$이다.`,
            mark(
              tex`따라서 아래 수평선에서 $${acd}=(180-${alpha})^{\circ}=${deg(180 - alpha)}$이고, 위 수평선에서 $${abd}=(180-${beta})^{\circ}=${deg(180 - beta)}$이다. 아래쪽에서 만난다면 $${ab}$를 밑변으로 하는 삼각형의 밑각 합은 $(${alpha}+${180 - beta})^{\circ}=${deg(sumTop)}$이다. 위쪽에서 만난다면 $${cd}$를 밑변으로 하는 삼각형의 밑각 합은 $(${180 - alpha}+${beta})^{\circ}=${deg(sumLow)}$이다.`,
              "한 직선이 가로지르는 두 평행선의 안쪽 각에서 보각을 찾아 한쪽 밑각 합을 계산했다.",
              "엇각으로 각을 읽고 그 각에 붙은 이웃각을 구하는 과정을 따로 적어도 된다.",
              "같은 쪽에 놓인 안쪽 각이 둘 다 엇각이라고 보고 같게 두었다.",
            ),
            tex`만나는 점에서 밑변과 평행한 선을 그으면 밑각과 크기가 같은 엇각이 꼭짓점의 안쪽 각 양옆에 놓여 다 함께 평각을 이룬다. 꼭짓점의 안쪽 각이 남으려면 두 밑각의 합은 $${deg(180)}$보다 작아야 한다.`,
            mark(
              tex`$${deg(180)}$보다 작은 밑각의 합은 $${deg(below ? sumTop : sumLow)}$뿐이므로 두 직선은 ${sideName}에서 만난다. 만나는 점에서 삼각형의 안쪽 각은 $(180-${below ? sumTop : sumLow})^{\circ}=${deg(delta)}$이다.`,
              "어느 쪽의 밑각 합이 평각보다 작은지 바르게 판정했으나 교점의 각을 구하지 못했다.",
              "불가능한 쪽을 먼저 제외하고, 평각에서 가능한 삼각형의 두 밑각을 차례로 빼도 된다.",
              "밑각의 합이 평각을 넘는 쪽에서도 만날 수 있다고 보았다.",
            ),
            tex`이 각은 $${deg(90)}$보다 작으므로 두 직선이 이루는 작은 각이다. 답은 ${answer}이다.`,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const proof = crossingProof(content);
    requireCondition(
      stableStringify(figure) === stableStringify(crossingFigure(proof.below)),
    );
    return crossingAnswer(proof.below, proof.angle);
  },
  methodEvidence(content) {
    const { top, low, angle: value, below } = crossingProof(content);
    return [
      [`=${deg(top)}$`, `=${deg(low)}$`],
      [`${below ? "아래쪽" : "위쪽"}에서 만난다`, `=${deg(value)}$`],
    ];
  },
};

export const m1LowerParallelLines = [splitSectors, unseenIntersection];
