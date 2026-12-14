import {
  BOUNDED_SOLUTIONS_FAMILY,
  EVEN_LAST_SOLUTION,
  MULTIPLE_OF_THREE_REQUEST,
  NEGATIVE_ROOT_FAMILY,
} from "./legacyChoices";

export function reviewedOverlapReason(familyKey: string) {
  if (familyKey === "mcq:중3:stock-variance-of-two-merged-groups")
    return "두 묶음의 평균·분산에서 전체 분산을 구하는 기존 merged-groups-variance 문항과 같은 요구";
}

export function hasReviewedDemands(family: string) {
  return (
    family === NEGATIVE_ROOT_FAMILY ||
    family === BOUNDED_SOLUTIONS_FAMILY ||
    family === "mcq:중1:stock-two-recorded-positions"
  );
}

/** A generator branch earns a second review seat when its printed demand
 * was checked individually. Numeric fractions and shuffled options never
 * confer this status. The ordinary condition and stem locks still apply. */
export function reviewedDemand(family: string, question: string) {
  if (
    family === NEGATIVE_ROOT_FAMILY &&
    question.endsWith(MULTIPLE_OF_THREE_REQUEST)
  )
    return {
      key: "sum-after-divisibility-filter",
      basis: "음의 정수 해 조건으로 얻은 매개변수 중 3의 배수만 골라 합친다.",
    };
  if (
    family === BOUNDED_SOLUTIONS_FAMILY &&
    question.includes(EVEN_LAST_SOLUTION)
  )
    return {
      key: "even-last-natural-solution",
      basis: "홀수 해 개수에 마지막 해의 짝수 조건을 결합하여 경계를 정한다.",
    };
  if (family !== "mcq:중1:stock-two-recorded-positions") return;
  if (question.includes("처음 위치"))
    return {
      key: "recover-start",
      basis: "두 기록의 공통 이동을 소거해 처음 위치를 되찾는다.",
    };
  if (question.includes("두 번째 이동량"))
    return {
      key: "recover-omitted-move",
      basis:
        "공통 시작점을 없애고 두 도착점의 차에서 알려지지 않은 이동량을 되찾는다.",
    };
}
