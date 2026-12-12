import type { ReasoningFamily } from "./types";
import { albumCases } from "./g3Depth/album";
import { exchangeCases } from "./g3Depth/exchange";
import { ribbonCases } from "./g3Depth/ribbon";
import { unfinishedCases } from "./g3Depth/unfinished";
import {
  solveAlbum,
  solveExchange,
  solveRibbon,
  solveUnfinished,
} from "./g3Depth/printedDivision";
import { typeset } from "./g3Depth/shared";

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
];

export const g3DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g3-ribbon-ends": ["e3-2-2-3-c1"],
  "reasoning-g3-unfinished-division": ["e3-2-2-3-c3", "e3-2-2-3-c5"],
  "reasoning-g3-album-layers": ["e3-2-2-3-c1", "e3-2-2-3-c3"],
  "reasoning-g3-ticket-loans": ["e3-2-2-3-c1", "e3-2-2-3-c3"],
};
