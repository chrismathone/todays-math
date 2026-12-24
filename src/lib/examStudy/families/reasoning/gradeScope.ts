import type { ReasoningCase, ReasoningFamily, ReasoningGrade } from "./types";
import { HIGH_COURSE_TABLE } from "./high/courses";

/**
 * Guard observable curriculum violations at both exits. These are targeted
 * stop conditions, not a claim that keyword checks establish grade alignment.
 * Positive evidence is the strategy's matching textbook concept and proof.
 */
const order: ReasoningGrade[] = [
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
  "공통수학1",
  "공통수학2",
];
const requirements: readonly [ReasoningGrade, RegExp][] = [
  ["초5", /최대공약수|최소공배수|공약수|공배수|대칭축|산술평균|평균값/],
  ["초6", /비례식|백분율|원주율|원기둥의 겉넓이/],
  [
    "중1",
    /좌표평면|소인수분해|정비례|반비례|음수|양수|(?:일차|이차)?방정식|동류항|일차식/,
  ],
  ["중2", /일차함수|연립방정식|일차부등식|피타고라스|닮음비|확률/],
  [
    "중3",
    /제곱근|무리수|이차함수|이차방정식|(?<!소)인수분해|원주각|근의 공식|삼각비|\\(?:sqrt|sin|cos|tan)\b/,
  ],
];
const advanced =
  /판별식|필요충분조건|미분계수|도함수|부정적분|정적분|나머지정리|조립제법|코사인법칙|사인법칙|이차부등식|등차수열|등비수열|복소수|\\(?:pmod|bmod|mod|log|binom|sum|prod|int|lim)\b/;
/** 고등 과목은 그 과목에서 배우는 말은 열고, 뒤 과목과 공식 범위 밖의 말만 막는다(과목의 표 `high/courses.ts`). */
const highCourseOf = (grade: ReasoningGrade) =>
  HIGH_COURSE_TABLE.find((c) => c.course === grade);

export function checkReasoningScope(
  author: Pick<ReasoningFamily, "id" | "grade" | "title">,
  task: ReasoningCase,
  insight: string,
) {
  const text = [
    author.title,
    task.content,
    task.answer,
    ...task.steps,
    ...task.methods.flatMap((m) => Object.values(m)),
    ...(task.answerError !== undefined ? [task.answerError] : []),
    insight,
  ].join("\n");
  // D-100(3). Reading values on a function graph and distances on a
  // number line are valid. Constructing figures on the plane to find
  // their lengths/areas, even if only in the alternative solution, is not.
  const plane =
    task.figureSpec?.kind === "linearGraph" ||
    /좌표평면|[xy]\$?(?:축|좌표)|[xy]축|직교좌표/.test(text);
  const construction =
    /\\(?:triangle|overline|square)\b|삼각형|사각형|원주|반지름|도형의|넓이|둘레|빗변|대각선|피타고라스|두 점 사이의 거리|점과 직선 사이의 거리/.test(
      text,
    );
  const high = highCourseOf(author.grade);
  // 공통수학2 는 도형의 방정식(좌표평면의 거리 · 넓이)을 배운다 — 그 과목만 이 막음을 연다.
  if (plane && construction && !high?.coordinatePlane)
    throw Error(
      `${author.id} · 좌표평면에서 도형의 길이나 넓이를 구하는 문제는 출제하지 않습니다.`,
    );
  const level = order.indexOf(author.grade);
  const invalid =
    (high ? high.beyond : advanced).exec(text) ??
    requirements
      .find(([grade, re]) => level < order.indexOf(grade) && re.test(text))?.[1]
      .exec(text);
  if (invalid)
    throw Error(
      `${author.id} · ${author.grade} 학년 범위를 확인하세요. ${invalid[0]}`,
    );
}
