import type { Marked } from "../../spec";

export const askBounds =
  "최댓값과 최솟값을 각각 구하고, 각 값을 이루는 배치와 그보다 크거나 작을 수 없는 까닭을 쓰시오. 배치는 집합 사이의 관계나 각 부분의 원소 수로 보이면 된다.";
export const extremes = (high: number, low: number) =>
  `최댓값 $${high}$, 최솟값 $${low}$`;
export function limit(
  end: "최댓값" | "최솟값",
  full: string,
  error: string,
): Marked {
  return [
    full,
    "한계를 근거와 함께 밝혔으나 값이나 배치가 빠졌거나, 배치와 값은 옳으나 한계의 근거가 빠졌다.",
    "포함관계, 벤다이어그램, 직접 고른 원소, 등호가 가능한 근거 중 어느 것으로든 값과 한계가 드러나면 인정한다.",
    error,
    [0],
    {
      points: 2,
      evidence: end + "의 근거와 실현. 수만 쓴 답은 이 과정의 점수가 없다.",
    },
  ];
}
