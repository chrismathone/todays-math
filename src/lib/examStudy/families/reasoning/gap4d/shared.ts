import { stableStringify } from "../../../identity";
import { mark, need } from "../gap4/shared";
export {
  ang,
  deg,
  frac,
  m,
  mark,
  need,
  r,
  seg,
  tri,
  type Case,
} from "../gap4/shared";
/** 앞의 오차를 그대로 쓴 풀이의 배점은 부분 점수와 따로 둔다. 결론 기준은 공용 어댑터가 만든다. */
export function secondMark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
) {
  return mark(
    `${full} 앞의 잘못된 값만 이어 썼다면 그 오류는 처음 한 곳에서만 감점한다. 이후 식과 계산이 그 값에 맞으면 이 단계의 점수를 모두 준다. 그 결과를 요구한 형태로 빠짐없이 썼으면 결론 $1$점을 준다. 새 오류는 그 단계에서 따로 본다.`,
    partial,
    alternative,
    error,
  );
}
export type { ReasoningFamily } from "../types";

/** 수치 칸(#)만 읽고 나머지는 물음과 학생이 쓴 식까지 대조한다. */
export function numbers(content: string, form: string) {
  const pattern = form
    .split("#")
    .map((s) => s.replace(/[.*+?^${}()|[\]\\$]/g, "\\$&"))
    .join("([1-9][0-9]*)");
  const match = new RegExp("^" + pattern + "$").exec(content);
  need(match !== null && match[0] === content);
  return match.slice(1).map(Number);
}
export function checkDrawing(actual: unknown, expected: unknown) {
  need(
    actual !== undefined &&
      stableStringify(actual) === stableStringify(expected),
  );
}
export const answer = (tex: string) => `$${tex}$`;
export const square = (n: number) => {
  const x = Math.sqrt(n);
  need(x > 0 && Number.isInteger(x));
  return x;
};
export const root = (n: number, k: number) => `${n}\\sqrt{${k}}`;
