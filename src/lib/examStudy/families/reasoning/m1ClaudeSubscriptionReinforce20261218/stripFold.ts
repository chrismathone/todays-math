import type { ReasoningCase } from "../types";
import {
  ang,
  deg,
  figured,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  roman,
  sameFigure,
  seg,
  tex,
} from "./shared";

// 중1 평행선 · 심화중. A folded strip gives one pair of equal angles by
// folding and one by alternate angles, so the triangle is isosceles. The
// given difference does not say which angle is larger: both cases are tried
// and one of them can break the triangle.
const [P, Q, R, D] = Array.from("PQRD", roman);
const question = prompt(
  tex`그림과 같이 폭이 일정한 종이 띠를 $${seg("PQ")}$를 접는 선으로 하여 접었다. 점 $${P}$와 점 $${R}$는 띠의 위쪽 가장자리 위에, 점 $${Q}$와 점 $${D}$는 아래쪽 가장자리 위에 있고, 점선은 접기 전 띠의 가장자리이다. 접힌 부분의 아래쪽 가장자리였던 선이 위쪽 가장자리와 만나는 점이 $${R}$이다. $${ang("PRQ")}$와 $${ang("QPR")}$의 크기의 차가 $@^{\circ}$일 때, $${ang("QPR")}$의 크기로 가능한 값을 모두 구하시오. 단, 두 각 중 어느 것이 더 큰지에 따라 경우를 나누고 제외되는 경우의 이유를 포함하여 답의 근거를 쓰시오. 그림은 위치 관계만 나타내며 각의 실제 크기와 다를 수 있다.`,
);

function figure() {
  // One schematic for every case: the fold line is drawn at about 55°.
  return {
    version: 2,
    style: { padding: 18, font_size: 17 },
    points: {
      A: [-150, 0],
      C: [-150, 100],
      P: [70, 0],
      Q: [0, 100],
      R: [-36, 0],
      D: [130, 100],
      E: [130, 0],
      S: [-48, -32],
      T: [46, -66],
    },
    segments: {
      AP: ["A", "P"],
      CQ: ["C", "Q"],
      PQ: ["P", "Q"],
      QS: ["Q", "S"],
      PT: ["P", "T"],
      ST: ["S", "T"],
      QD: { points: ["Q", "D"], dash: "5 4" },
      PE: { points: ["P", "E"], dash: "5 4" },
    },
    labels: {
      P: { text: "P", dx: 4, dy: 15 },
      Q: { text: "Q", dx: -2, dy: 16 },
      R: { text: "R", dx: -14, dy: 14 },
      D: { text: "D", dx: 0, dy: 16 },
    },
  };
}

function explain(d: number) {
  const low = (180 - d) / 3;
  const high = (180 + d) / 3;
  requireCondition(
    d > 0 && d < 180 && Number.isInteger(low) && Number.isInteger(high),
  );
  const answers = [low, high].filter((t) => t < 90);
  const answer = answers.map((t) => `$${deg(t)}$`).join(", ");
  const highText =
    high < 90
      ? tex`$${deg(high)}<${deg(90)}$이므로 $${ang("PRQ")}=180^{\circ}-2\times${deg(high)}=${deg(180 - 2 * high)}$가 되어 삼각형이 만들어진다.`
      : tex`$${ang("PRQ")}=180^{\circ}-2\times${deg(high)}$는 $${deg(0)}$보다 크지 않으므로 삼각형 $${roman("PQR")}$가 만들어지지 않아 제외된다.`;
  return {
    branch: high < 90 ? "두 경우가 모두 남음" : "한 경우가 삼각형을 깨뜨림",
    ...response(
      answer,
      tex`$${ang("QPR")}=x^{\circ}$라 한다. 접는 선 $${seg("PQ")}$의 한쪽 부분을 그대로 넘겨 접었으므로 접힌 뒤의 각은 접기 전의 각과 크기가 같다.`,
      mark(
        tex`접기 전 아래쪽 가장자리의 일부였던 $${seg("QD")}$가 접혀서 직선 $\overleftrightarrow{${roman("QR")}}$ 위로 옮겨졌으므로 $${ang("RQP")}=${ang("PQD")}$이다.`,
        tex`접힌 각이 같다는 것은 썼으나 어느 두 각이 같은지 바르게 짝짓지 못했다.`,
        tex`접는 선을 대칭축으로 보아 $${seg("QD")}$와 $${seg("QR")}$가 대칭임을 이용해도 된다.`,
        tex`$${ang("RQP")}$를 $${ang("PQD")}$의 두 배로 보아 접힌 각을 겹쳐 센다.`,
      ),
      mark(
        tex`띠의 두 가장자리는 평행하므로 엇각의 크기가 같아 $${ang("QPR")}=${ang("PQD")}$이다. 따라서 $${ang("RQP")}=${ang("QPR")}=x^{\circ}$이고 삼각형 $${roman("PQR")}$는 $${seg("RP")}=${seg("RQ")}$인 이등변삼각형이다. 삼각형의 세 각의 크기의 합이 $${deg(180)}$이므로 $${ang("PRQ")}=180^{\circ}-2x^{\circ}$이고, 이 값이 $${deg(0)}$보다 커야 하므로 $x<90$이다.`,
        tex`엇각으로 같은 각은 찾았으나 $${ang("PRQ")}$를 $x$로 나타내지 못했다.`,
        tex`$${ang("PRQ")}$의 엇각인 $${ang("RQD")}$가 $2x^{\circ}$임을 이용해 $${ang("PRQ")}=180^{\circ}-2x^{\circ}$를 얻어도 된다.`,
        tex`접는 선과 가장자리가 이루는 각을 모두 $${deg(90)}$로 본다.`,
      ),
      mark(
        tex`$${ang("PRQ")}$가 더 크면 $(180-2x)-x=${d}$이므로 $3x=${180 - d}$, $x=${low}$이다. $${deg(low)}<${deg(90)}$이므로 $${ang("PRQ")}=${deg(180 - 2 * low)}$가 되어 조건에 맞는다. $${ang("QPR")}$가 더 크면 $x-(180-2x)=${d}$이므로 $3x=${180 + d}$, $x=${high}$이다. ${highText}`,
        tex`두 경우 중 한 경우만 계산했거나 삼각형이 될 수 있는지 확인하지 않았다.`,
        tex`$x$에 따라 두 각의 크기를 표로 정리하여 차가 $${deg(d)}$인 경우를 찾아도 된다.`,
        tex`$${ang("PRQ")}$가 항상 더 크다고 보아 한 경우만 답한다.`,
      ),
      tex`따라서 $${ang("QPR")}$의 크기로 가능한 값은 ${answer}이다.`,
    ),
  };
}

const editions = [30, 96, 60, 105] as const;

const cases: ReasoningCase[] = editions.map((d) => ({
  parameters: { d },
  content: question.print([d]),
  figureSpec: figure(),
  ...explain(d),
}));

export const stripFold = figured({
  id: "reasoning-m1-csr1218-strip-fold-angle-difference",
  grade: "중1",
  section: "평행선",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["e4-1-2-5-c1", "e4-2-2-2-c2"],
  geometryPoints: "PQRD",
  title: "접은 종이 띠의 엇각으로 두 각의 차에서 각 크기 모두 찾기",
  insight:
    "접어서 같은 각과 평행선의 엇각을 이어 이등변삼각형을 얻고, 두 각의 차가 주어졌을 뿐 어느 각이 큰지 모르므로 두 경우를 모두 세운 뒤 삼각형이 만들어지는지로 한 경우를 걸러야 한다.",
  cases,
  inspect(content, printed) {
    const [d] = question.parse(content);
    sameFigure(printed, figure());
    // Independent check: try every whole-degree fold angle directly.
    const found: number[] = [];
    for (let x = 1; x < 180; x++) {
      const apex = 180 - 2 * x;
      if (apex > 0 && Math.abs(apex - x) === d) found.push(x);
    }
    requireCondition(found.length > 0);
    return proof(
      found.map((x) => `$${deg(x)}$`).join(", "),
      [tex`$${ang("RQP")}=${ang("PQD")}$`],
      [tex`$${ang("PRQ")}=180^{\circ}-2x^{\circ}$`],
      found.map((x) => tex`$x=${x}$`),
    );
  },
});
