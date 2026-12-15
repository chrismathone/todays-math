import { intBetween } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "작도";
const cm = "\\,\\mathrm{cm}";

function startingCircle(windowDegrees: number) {
  const radius = 85;
  const window = (windowDegrees * Math.PI) / 180;
  return {
    version: 2,
    points: {
      O: [0, 0],
      A: [radius, 0],
      B: [radius * Math.cos(window), radius * Math.sin(window)],
    },
    segments: { OA: ["O", "A"], OB: ["O", "B"] },
    circles: { start: { center: "O", radius } },
    angles: { window: { vertex: "O", points: ["A", "B"] } },
    labels: { O: "O", A: "A", B: "B" },
  };
}

export const M1_CONSTRUCTION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "construction-two-contacts-recover-openings",
    title: "두 접점의 위치로 컴퍼스 벌림을 복원하고 새 작도에 쓰기",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: cm,
    basis:
      "접점이 중심 사이에 있는지 바깥에 있는지에 따라 두 반지름의 합과 차를 복원하고, 옮겨 이은 길이가 삼각형을 이루는 범위를 구한다.",
    make(rng) {
      const short = intBetween(rng, 3, 9);
      const long = short + intBetween(rng, 2, 10);
      const offset = intBetween(rng, 5, 11);
      const outerBase = long + short;
      const innerBase = long - short;
      const base = long + 2 * short + offset;
      const maxExclusive = base + long - 2 * short;
      const first = offset + 1;
      const last = maxExclusive - 1;
      const count = last - first + 1;
      const answer = ((first + last) * count) / 2;
      return {
        parameters: { outerBase, innerBase, base },
        stem: `정해진 두 가지 컴퍼스 벌림을 그대로 써서 원 두 개를 그린다. 길이가 $${outerBase}${cm}$인 선분 $\\overline{\\mathrm{AB}}$의 양 끝을 중심으로 큰 원과 작은 원을 각각 그리면, 두 원은 $\\mathrm{A}$와 $\\mathrm{B}$ 사이의 한 점에서만 만난다. 길이가 $${innerBase}${cm}$인 선분 $\\overline{\\mathrm{CD}}$의 양 끝을 중심으로 큰 원과 작은 원을 각각 그리면, 두 원은 반직선 $\\overrightarrow{\\mathrm{CD}}$ 위의 한 점에서만 만나며, 이 점은 $\\mathrm{D}$보다 $\\mathrm{C}$에서 더 멀리 있다.\n\n길이가 $${base}${cm}$인 선분 $\\overline{\\mathrm{EF}}$를 밑변으로 삼는다. 반직선 $\\overrightarrow{\\mathrm{EF}}$ 위에서 $\\mathrm{E}$부터 원래의 작은 벌림을 연달아 두 번 옮긴 뒤, 길이가 $x${cm}$인 선분을 같은 방향으로 이어 새 벌림을 만든다. 새 벌림은 이어 붙인 길이 전체이며, 이어 붙인 끝점이 $\\mathrm{F}$를 넘어도 된다. 점 $\\mathrm{E}$를 중심으로 원래 큰 벌림으로, 점 $\\mathrm{F}$를 중심으로 새 벌림으로 원을 그린다. $x$가 자연수일 때, 두 원의 교점이 정확히 두 개가 되도록 이어 붙일 수 있는 길이 $x${cm}$를 모두 더한 값은?`,
        answer,
        distractors: [
          answer + offset,
          answer + maxExclusive,
          answer - first,
          count,
        ],
        solution: `큰 벌림을 $R${cm}$, 작은 벌림을 $r${cm}$라 하자. 첫 작도에서는 만나는 점이 두 중심 사이에 있으므로 두 중심에서 그 점까지의 길이를 더하면 $\\overline{\\mathrm{AB}}$의 길이가 된다. 따라서 $R+r=${outerBase}$이다. 다른 작도에서는 $\\mathrm{C}$에서 만나는 점까지의 길이 $R$에서 $\\mathrm{D}$에서 만나는 점까지의 길이 $r$을 빼면 $\\overline{\\mathrm{CD}}$의 길이가 된다. 따라서 $R-r=${innerBase}$이다. 두 식을 더하면 $2R=${outerBase}+${innerBase}=${2 * long}$이므로 $R=${long}$이고, $r=${outerBase}-${long}=${short}$이다.\n\n작은 벌림을 두 번 옮긴 길이는 $2\\times${short}=${2 * short}$이므로 새 벌림은 $(${2 * short}+x)${cm}$이다. 두 원의 교점이 두 개 있으려면 각 교점이 밑변을 포함하는 직선 위에 있지 않아 세 길이 $${base},${long},${2 * short}+x$가 삼각형의 세 변이 되어야 한다. $${base}>${long}$이므로 길이 $${long}$인 변은 다른 두 변의 합보다 항상 짧다. 나머지 두 조건은 $${base}<${long}+(${2 * short}+x)$와 $${2 * short}+x<${base}+${long}$이다. 두 조건을 만족하면 밑변을 포함하는 직선의 양쪽에 교점이 하나씩 생긴다. 부등식을 정리하면 $${offset}<x<${maxExclusive}$이다. 양 끝에서는 세 점이 한 직선에 놓여 두 원이 한 점에서만 만난다.\n\n따라서 가능한 자연수는 $${first}$부터 $${last}$까지 $${last}-${first}+1=${count}$개이다. 이 수들을 작은 수부터 한 번, 큰 수부터 한 번 써서 같은 자리에 있는 수를 더하면 매번 $${first}+${last}=${first + last}$이다. 구하는 합은 그 전체의 절반인 $\\dfrac{${count}\\times${first + last}}{2}=${answer}$이므로 $${answer}${cm}$이다.`,
      };
    },
    solve(stem) {
      const [outerBase, innerBase, base] = readNumbers(
        stem,
        /길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 선분[^\n]*길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 선분[^\n]*\n\n길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 선분/,
      );
      for (let short = 1; short * 2 < outerBase; short++) {
        const long = outerBase - short;
        if (long - short !== innerBase) continue;
        let sum = 0;
        for (let x = 1; x < base + long; x++) {
          const sides = [long, base, 2 * short + x];
          const perimeter = sides.reduce((total, side) => total + side, 0);
          if (2 * Math.max(...sides) < perimeter) sum += x;
        }
        return sum;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "construction-copied-length-on-circle-arc",
    title: "같은 벌림을 되풀이해 옮긴 뒤 원 위의 도착점 세기",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "두 교점이 주는 양쪽 각에 각 옮기기 작도를 적용하고, 두 방향으로 옮긴 횟수의 차가 만드는 서로 다른 도착점만 센다.",
    make(rng) {
      const step = intBetween(rng, 6, 11);
      const moves = intBetween(rng, 10, 14);
      const boundary = moves - 2 * intBetween(rng, 1, 2);
      const window = boundary * step;
      const minForward = Math.floor(moves / 2) + 1;
      const maxForward = (moves + boundary) / 2 - 1;
      const answer = maxForward - minForward + 1;
      return {
        parameters: { step, moves, window },
        figureSpec: startingCircle(window),
        stem: `그림에서 원의 중심은 $\\mathrm{O}$이고, 원 위의 두 점 $\\mathrm{A},\\mathrm{B}$에 대하여 $\\angle\\mathrm{AOB}=${window}^\\circ$이다. 그림과 별도로 크기가 $${step}^\\circ$인 각을 하나 준비한다. 그 각의 꼭짓점을 중심으로 그림의 원과 같은 반지름의 원을 그려 각의 두 변을 만나는 점을 각각 $\\mathrm{U},\\mathrm{V}$라 하고, 컴퍼스 벌림을 $\\overline{\\mathrm{UV}}$의 길이로 정한다.\n\n그림의 $\\mathrm{A}$에서 출발하여, 현재 점을 중심으로 이 벌림의 원을 그린 뒤 그림의 원과 만나는 두 점 중 하나를 골라 그 점으로 옮겨 간다. 바로 앞에 있던 점으로 돌아오는 선택도 할 수 있다. 이 이동을 정확히 $${moves}$번 했을 때, $\\mathrm{O}$에서 마지막 점을 지나는 반직선이 $\\angle\\mathrm{AOB}$의 내부에 있도록 하는 서로 다른 마지막 점은 몇 개인가? 각의 두 변 위에 있는 점은 세지 않는다.`,
        answer,
        distractors: [answer - 1, answer + 1, boundary - 1, boundary],
        solution: `각을 옮기는 작도에서는 먼저 같은 반지름으로 원을 그리고, 그 원과 각의 두 변이 만나는 점 사이의 길이 $\\overline{\\mathrm{UV}}$를 컴퍼스로 옮긴다. 이 문제에서 현재 점은 그림의 원 위에 있으므로, 그 점을 중심으로 옮긴 벌림의 원을 그리면 현재 반직선의 양쪽에 각각 새 교점이 하나씩 생긴다. 어느 쪽으로 옮겨도 중심 $\\mathrm{O}$에서 보는 각의 변화량은 원래 각과 같은 $${step}^\\circ$이다.\n\n$\\overrightarrow{\\mathrm{OA}}$에서 각의 내부를 지나 $\\overrightarrow{\\mathrm{OB}}$로 향하는 회전 방향으로 옮긴 횟수를 $p$라 하면, 반대 방향으로 옮긴 횟수는 $${moves}-p$이다. 같은 방향을 양으로 세어 모두 합하면 각의 변화량은 $[p-(${moves}-p)]\\times${step}$도, 즉 $(2p-${moves})\\times${step}$도이다. 두 방향을 고르는 순서에는 제한이 없으므로 $p$는 $0$부터 $${moves}$까지의 모든 정수가 될 수 있다. 각 변화량의 크기는 최대 $${moves}\\times${step}=${moves * step}$도로 평각보다 작다. 따라서 반대 방향으로 돌아간 점은 각의 내부에 들어오지 않는다.\n\n내부에 있으려면 $0<(2p-${moves})\\times${step}<${window}$여야 한다. $${window}=${boundary}\\times${step}$이므로 $0<2p-${moves}<${boundary}$이고, $${moves}<2p<${moves + boundary}$이다. 이 조건을 만족하는 $p$는 $${minForward}$부터 $${maxForward}$까지이다. 순서가 달라도 같은 $p$라면 같은 각만큼 돌아 같은 점에 도착하고, 서로 다른 $p$라면 각이 달라 도착점도 다르다. 따라서 마지막 점은 $${maxForward}-${minForward}+1=${answer}$개이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [window, step, moves] = readNumbers(
        stem,
        /\\mathrm\{AOB\}=(\d+)\^\\circ\$[^\n]*크기가 \$(\d+)\^\\circ\$[\s\S]*정확히 \$(\d+)\$번/,
      );
      if (stableStringify(figure) !== stableStringify(startingCircle(window)))
        return NaN;
      let directions = new Set([0]);
      for (let i = 0; i < moves; i++) {
        directions = new Set(
          [...directions].flatMap((degrees) => [
            (degrees + step) % 360,
            (degrees + 360 - step) % 360,
          ]),
        );
      }
      return [...directions].filter(
        (degrees) => degrees > 0 && degrees < window,
      ).length;
    },
  }),
];
