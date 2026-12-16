import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { angle, roman, segment } from "../m3Cyclic/shared";
import { diagram, illustrated } from "./geometry";

const tex = String.raw;
const [A, B, C, D, H] = Array.from("ABCDH", roman);
const [ab, bc, ac, ah, bh, bd, cd] = [
  "AB",
  "BC",
  "AC",
  "AH",
  "BH",
  "BD",
  "CD",
].map(segment);
const [bah, cbd] = ["BAH", "CBD"].map(angle);

function prompt(up: number, down: number) {
  return tex`그림과 같은 수직 단면에서 등산로는 점 $${A}$에서 오른쪽 위의 점 $${B}$까지, 이어서 $${B}$에서 오른쪽 아래의 점 $${C}$까지 곧게 이어진다. 점 $${H}$는 $${B}$의 수직 아래에 있는 $${A}$와 같은 높이의 점이고, 점 $${D}$는 $${C}$의 수직 위에 있는 $${B}$와 같은 높이의 점이다. $${ab}=${up}\,\mathrm{m}$, $${bc}=${down}\,\mathrm{m}$이고 $\sin${bah}=\frac{3}{5}$, $\cos${cbd}=\frac{12}{13}$이다. 점 $${C}$가 점 $${A}$보다 높은지 낮은지 판단하고, 곧은 지름길 $${ac}$의 길이가 몇 $\mathrm{m}$인지 구하시오.`;
}

function figure(run: number, rise: number, across: number, fall: number) {
  return diagram(
    {
      A: [0, 0],
      B: [run, -rise],
      C: [run + across, fall - rise],
      D: [run + across, -rise],
      H: [run, 0],
    },
    {
      AB: ["A", "B"],
      BC: ["B", "C"],
      AC: ["A", "C"],
      AH: { points: ["A", "H"], dash: "5 4" },
      BH: { points: ["B", "H"], dash: "5 4" },
      BD: { points: ["B", "D"], dash: "5 4" },
      CD: { points: ["C", "D"], dash: "5 4" },
    },
    { A: "SW", B: "NW", C: "SE", D: "NE", H: "auto" },
    {
      rightH: { vertex: "H", points: ["A", "B"], right: true, radius: 10 },
      rightD: { vertex: "D", points: ["B", "C"], right: true, radius: 10 },
    },
  );
}

function answerFor(vertical: number, radicand: number) {
  return tex`점 $${C}$가 점 $${A}$보다 ${vertical > 0 ? "높고" : "낮고"}, 지름길의 길이는 $\sqrt{${radicand}}\,\mathrm{m}$이다.`;
}

function make(m: number, n: number) {
  const rise = 3 * m;
  const run = 4 * m;
  const across = 12 * n;
  const fall = 5 * n;
  const horizontal = run + across;
  const vertical = rise - fall;
  const radicand = horizontal ** 2 + vertical ** 2;
  const answer = answerFor(vertical, radicand);
  return {
    parameters: { up: 5 * m, down: 13 * n },
    branch:
      vertical > 0
        ? "내려간 뒤에도 출발점보다 높음"
        : "내려간 뒤에 출발점보다 낮음",
    content: prompt(5 * m, 13 * n),
    figureSpec: figure(run, rise, across, fall),
    ...response(
      answer,
      tex`두 비탈의 길이는 각 직각삼각형의 빗변이다. 수평으로 이동한 거리와 높이가 변한 양을 각각 구해 두 이동을 합친다.`,
      mark(
        tex`직각삼각형 $${roman("AHB")}$에서 사인을 쓰면 $${bh}=${5 * m}\times\frac{3}{5}=${rise}$이다. 피타고라스 정리로 $${ah}=\sqrt{${(5 * m) ** 2}-${rise ** 2}}=${run}$이다.`,
        tex`사인으로 시작 구간의 높이 $${bh}=${rise}$를 구했다.`,
        "주어진 사인에서 세 변의 비가 삼 대 사 대 오임을 알아내도 된다.",
        "사인에 빗변을 곱한 값을 수평 거리로 보았다.",
      ),
      mark(
        tex`직각삼각형 $${roman("BDC")}$에서 코사인을 쓰면 $${bd}=${13 * n}\times\frac{12}{13}=${across}$이다. 피타고라스 정리로 $${cd}=\sqrt{${(13 * n) ** 2}-${across ** 2}}=${fall}$이다.`,
        tex`코사인으로 나중 구간의 수평 거리 $${bd}=${across}$를 구했다.`,
        "주어진 코사인과 피타고라스 정리로 세 변의 비를 먼저 구해도 된다.",
        "나중 구간에서도 코사인에 빗변을 곱한 값을 수직 거리로 보았다.",
      ),
      mark(
        tex`두 구간 모두 오른쪽으로 가므로 전체 수평 거리는 $${run}+${across}=${horizontal}$이다. 첫 구간은 오르고 둘째 구간은 내려오므로 출발점에서 본 높이 변화는 $${rise}-${fall}=${vertical}$이다. 따라서 점 $${C}$는 점 $${A}$보다 ${vertical > 0 ? "높다" : "낮다"}. 수평 거리와 두 점의 높이 차의 절댓값을 직각변으로 쓰면 $${ac}^2=${horizontal}^2+${Math.abs(vertical)}^2=${radicand}$이다.`,
        "수평 거리는 더하고 높이 변화는 올라간 양에서 내려간 양을 빼야 함을 설명했다.",
        "두 끝점의 수평선과 수직선으로 직각삼각형을 만들어 두 직각변을 비교해도 된다.",
        "올라간 높이와 내려간 높이를 더해 두 끝점의 높이 차를 구했다.",
      ),
      answer,
    ),
  };
}

export const ridgeShortcut = illustrated({
  id: "reasoning-m3-lower-trig-ridge-shortcut",
  grade: "중3",
  section: "삼각비의 활용",
  difficulty: "심화하",
  geometryPoints: "ABCDH",
  directSelectionOnly: true,
  prerequisites: ["m3-05-01-c1", "m3-05-01-c2", "m2-08-01-c1"],
  title: "오르내리는 등산로의 양 끝을 잇는 지름길",
  insight:
    "두 빗변을 직각 방향의 길이로 바꾸면 두 수평 거리는 합쳐지고 오르내린 높이는 일부 상쇄된다. 이 차의 부호로 양 끝의 높이 순서를 판단한다.",
  cases: [
    [3, 1],
    [4, 2],
    [6, 2],
    [8, 3],
    [2, 2],
    [3, 2],
    [4, 3],
    [6, 4],
  ].map(([m, n]) => make(m, n)),
  inspect(content) {
    const [up, down] = [...content.matchAll(/=(\d+)\\,\\mathrm\{m\}\$/g)].map(
      (hit) => Number(hit[1]),
    );
    requireCondition(
      up > 0 &&
        down > 0 &&
        up % 5 === 0 &&
        down % 13 === 0 &&
        content === prompt(up, down),
    );
    // From the printed ratios use the unique integer triangle legs satisfying
    // the respective Pythagorean equations, independent of the case scales.
    const rise = (up * 3) / 5;
    const across = (down * 12) / 13;
    const run = Math.sqrt(up ** 2 - rise ** 2);
    const fall = Math.sqrt(down ** 2 - across ** 2);
    const horizontal = run + across;
    const vertical = rise - fall;
    const radicand = horizontal * horizontal + vertical * vertical;
    requireCondition(vertical !== 0 && !Number.isInteger(Math.sqrt(radicand)));
    return {
      figure: figure(run, rise, across, fall),
      ...proof(
        answerFor(vertical, radicand),
        [tex`=${rise}$`, tex`=${run}$`],
        [tex`=${across}$`, tex`=${fall}$`],
        [tex`=${vertical}$`, tex`=${radicand}$`],
      ),
    };
  },
});
