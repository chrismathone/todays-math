import { lastSound } from "../../spec";
import type { Marked } from "../../spec";

export const askBounds =
  "최댓값과 최솟값을 각각 구하고, 각 값을 이루는 배치와 그보다 크거나 작을 수 없는 까닭을 쓰시오. 배치는 집합 사이의 관계나 각 부분의 원소 수로 보이면 된다.";
export const extremes = (high: number, low: number) =>
  `최댓값 $${high}$, 최솟값 $${low}$`;
export const quote = (n: number) => (lastSound(String(n)) ? "이라고" : "라고");
export function limit(
  end: "최댓값" | "최솟값",
  full: string,
  error: string,
  split = false,
): Marked {
  return [
    full,
    split
      ? "끝값과 배치 중 한 가지만 옳게 제시했다."
      : "한계를 근거와 함께 밝혔으나 값이나 배치가 빠졌거나, 배치와 값은 옳으나 한계의 근거가 빠졌다.",
    split
      ? "한 그림이나 식도 인정한다. 첫 기준에 반영한 한계 근거의 누락이나 오류는 다시 감점하지 않는다."
      : "포함관계, 벤 다이어그램, 직접 고른 원소, 등호가 가능한 근거 중 어느 것으로든 값과 한계가 드러나면 인정한다.",
    error,
    [0],
    {
      points: 2,
      evidence: split
        ? end + "과 조건을 만족하는 배치. 값과 배치를 따로 본다."
        : end + "의 근거와 실현. 수만 쓴 답은 이 과정의 점수가 없다.",
    },
  ];
}
