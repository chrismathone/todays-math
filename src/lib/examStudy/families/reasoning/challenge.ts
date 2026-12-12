import type { ReasoningFamily } from "./types";
import { beadCases } from "./challenge/beads";
import { cyclicCases } from "./challenge/cyclic";
import { towerCases } from "./challenge/tower";
import { solveBeads, solveCyclic, solveTower } from "./challenge/solve";

export const challengeFamilies: readonly ReasoningFamily[] = [
  {
    id: "reasoning-m3-cyclic-angle-gaps",
    grade: "중3",
    section: "원주각의 활용",
    title: "두 각의 차로 내접사각형 만들기",
    difficulty: "심화중",
    insight:
      "같은 호를 보는 각으로 두 차이를 연결하고 대각선 위 선분의 대소로 후보를 거른 뒤 네 호를 실제로 구성해야 한다.",
    cases: cyclicCases,
    solve: solveCyclic,
  },
  {
    id: "reasoning-m3-tower-sightlines",
    grade: "중3",
    section: "삼각비의 활용",
    title: "세 곳에서 올려다본 탑의 높이",
    difficulty: "심화중",
    insight:
      "두 관측값에 맞는 수선의 발이 두 곳에 생긴다. 세 번째 관측점의 위치에 따라 어느 쪽에서 더 크게 올려다보는지 달라진다.",
    cases: towerCases,
    solve: solveTower,
  },
  {
    id: "reasoning-m3-bead-pairs",
    grade: "중3",
    section: "이차방정식의 활용",
    title: "이웃하지 않는 구슬 쌍으로 색별 개수 찾기",
    difficulty: "심화상",
    insight:
      "구슬을 이은 모양에 따라 두 색의 무리 수가 달라진다. 이웃한 쌍을 세어 이차방정식을 세우고 후보마다 두 색을 실제로 나눌 수 있는지 확인해야 한다.",
    cases: beadCases,
    solve: solveBeads,
  },
];
