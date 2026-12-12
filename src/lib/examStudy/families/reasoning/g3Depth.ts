import type { ReasoningFamily } from "./types";
import { equalRowCases } from "./g3Depth/equalRows";
import { legendCases } from "./g3Depth/hiddenLegend";
import { solveEqualRows, solveLegend } from "./g3Depth/printedGraphs";
import { pourCases } from "./g3Depth/twoPours";
import { oneDrawCases } from "./g3Depth/oneDraw";
import { solvePours, solveOneDraw } from "./g3Depth/printedVolume";
import { signalCases } from "./g3Depth/signals";
import { tornCases } from "./g3Depth/tornLog";
import { albumCases } from "./g3Depth/album";
import { exchangeCases } from "./g3Depth/exchange";
import { ribbonCases } from "./g3Depth/ribbon";
import { unfinishedCases } from "./g3Depth/unfinished";
import {
  solveAlbum,
  solveExchange,
  solveRibbon,
  solveSignals,
  solveTorn,
  solveUnfinished,
} from "./g3Depth/printedDivision";
import { typeset } from "./g3Depth/shared";

const graph = "2-6-1 그림그래프 알아보기";
const volume = "2-5-3 들이의 합과 차";
const division = "2-2-3 나머지가 있는 (몇십몇)÷(몇)";

export const g3DepthFamilies: readonly ReasoningFamily[] = [
  {
    id: "reasoning-g3-ribbon-ends",
    grade: "초3",
    section: division,
    difficulty: "심화상",
    title: "잘라 낸 무늬 띠의 두 끝",
    insight:
      "어느 자리에서 시작해도 온전한 묶음의 별 수는 같다. 나머지만큼 이어 읽어 두 끝에 모두 맞는 시작 자리를 찾아야 한다.",
    cases: ribbonCases.map(typeset),
    solve: solveRibbon,
  },
  {
    id: "reasoning-g3-unfinished-division",
    grade: "초3",
    section: division,
    difficulty: "심화상",
    title: "곱하고 더해도 틀린 나눗셈 기록",
    insight:
      "곱이 같아도 나누는 수와 몫의 순서에 따라 나눗셈이 끝났는지가 달라진다. 처음 수가 맞는 기록에서 나머지가 너무 큰 경우만 빠짐없이 골라야 한다.",
    cases: unfinishedCases.map(typeset),
    solve: solveUnfinished,
  },
  {
    id: "reasoning-g3-album-layers",
    grade: "초3",
    section: division,
    difficulty: "심화상",
    title: "사진첩에 남은 줄과 낱장",
    insight:
      "줄을 만들 때와 쪽을 만들 때 남는 수의 범위가 다르다. 두 수의 관계를 만족하는 모든 짝에서 한 줄의 사진 수를 되살려야 한다.",
    cases: albumCases.map(typeset),
    solve: solveAlbum,
  },
  {
    id: "reasoning-g3-ticket-loans",
    grade: "초3",
    section: division,
    difficulty: "심화상",
    title: "돌려받는 교환권으로 가장 많이 놀기",
    insight:
      "갚아야 할 양을 제외하고 매번 줄어드는 장수로 나누면 가능한 횟수의 한계가 나온다. 그 횟수를 채울 수 있는지는 마지막에 먼저 내야 하는 장수에 달렸다.",
    cases: exchangeCases.map(typeset),
    solve: solveExchange,
  },
  {
    id: "reasoning-g3-hidden-legend",
    grade: "초3",
    section: graph,
    difficulty: "심화상",
    title: "그림 한 개가 나타내는 책의 수",
    insight:
      "합계로 작은 그림과 큰 그림의 값을 정할 수 있는 방법이 여럿이다. 각 방법으로 두 줄을 다시 읽어 실제로 더 많이 빌린 쪽과 맞는지 살펴야 한다.",
    cases: legendCases.map(typeset),
    solve: solveLegend,
  },
  {
    id: "reasoning-g3-equal-rows",
    grade: "초3",
    section: graph,
    difficulty: "심화상",
    title: "공책을 똑같이 나누는 그림 옮기기",
    insight:
      "옮겨도 그림의 종류별 개수가 같아 마지막 배치가 제한된다. 공책 수가 부족한 줄에서도 일부 그림을 내줘야 하므로 그림 크기마다 따로 비교해야 한다.",
    cases: equalRowCases.map(typeset),
    solve: solveEqualRows,
  },
  {
    id: "reasoning-g3-two-pours",
    grade: "초3",
    section: volume,
    difficulty: "심화상",
    title: "두 번 옮긴 물의 양 복원하기",
    insight:
      "물의 양과 빈자리 중 어느 쪽이 먼저 없어지는지 비교하고, 마지막에 비거나 가득 찬 통을 두 번째에 건드리지 않는 경우까지 구별해야 한다.",
    cases: pourCases.map(typeset),
    solve: solvePours,
  },
  {
    id: "reasoning-g3-one-draw",
    grade: "초3",
    section: volume,
    difficulty: "심화상",
    title: "한 번만 덜어 낼 때 가장 작은 물통",
    insight:
      "덜기 직전에 충분한 물이 있어야 하고, 다시 남은 물을 모두 부었을 때도 넘치지 않아야 한다. 두 때의 양을 비교하고 그 들이에 맞는 모든 모임을 찾아야 한다.",
    cases: oneDrawCases.map(typeset),
    solve: solveOneDraw,
  },
  {
    id: "reasoning-g3-division-signals",
    grade: "초3",
    section: division,
    difficulty: "심화상",
    title: "두 번의 표시로 나누는 수 알아내기",
    insight:
      "나누어떨어지는지 두 번만 확인하므로 첫 표시에서 네 수를 둘씩 나누어야 한다. 다음 수를 고르는 시점에 따라 두 갈래를 한 번에 구별할지 따로 구별할지가 달라진다.",
    cases: signalCases.map(typeset),
    solve: solveSignals,
  },
  {
    id: "reasoning-g3-torn-log",
    grade: "초3",
    section: division,
    difficulty: "심화상",
    title: "한 줄이 잘린 몫과 나머지 기록",
    insight:
      "잘린 줄의 위치에 따라 나머지가 처음으로 돌아오기까지의 간격이 달라진다. 나누는 수에 맞게 몫이 바뀌는 곳을 앞뒤로 복원해야 한다.",
    cases: tornCases.map(typeset),
    solve: solveTorn,
  },
];

export const g3DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g3-ribbon-ends": ["e3-2-2-3-c1"],
  "reasoning-g3-unfinished-division": ["e3-2-2-3-c3", "e3-2-2-3-c5"],
  "reasoning-g3-album-layers": ["e3-2-2-3-c1", "e3-2-2-3-c3"],
  "reasoning-g3-ticket-loans": ["e3-2-2-3-c1", "e3-2-2-3-c3"],
  "reasoning-g3-hidden-legend": ["e3-2-6-1-c3", "e3-2-6-1-c4"],
  "reasoning-g3-equal-rows": ["e3-2-6-1-c2", "e3-2-6-1-c4"],
  "reasoning-g3-two-pours": ["e3-2-5-3-c1", "e3-2-5-3-c3"],
  "reasoning-g3-one-draw": ["e3-2-5-3-c1", "e3-2-5-3-c2"],
  "reasoning-g3-division-signals": ["e3-2-2-3-c2"],
  "reasoning-g3-torn-log": ["e3-2-2-3-c3", "e3-2-2-3-c4"],
};
