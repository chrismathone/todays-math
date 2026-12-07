/**
 * 빠른 교재 만들기가 구획 상한을 넘었을 때의 안내(원장님 2026-12-04 «뭘 줄이라는 건지 더 자세하게»).
 * 몇 개가 나왔는지 · 어디서 늘었는지 · 소단원을 몇 개로 줄이면 들어가는지를 한 번에 말한다.
 * 소단원 하나는 고른 활동(대화 · 준비 · 개념 · 문제 단계 …)이 많으면 여러 구획으로 나뉜다(`lessonSections.ts`).
 */
const LESSON_KEYS = new Set(["auto-lesson", "auto-lesson-part"]);
const CHAPTER_KEYS = new Set(["auto-unit-intro", "rest"]);

export function sectionLimitMessage(
  sections: ReadonlyArray<{ templateKey: string }>,
  unitCount: number,
  max: number,
): string {
  const total = sections.length;
  const lesson = sections.filter((s) => LESSON_KEYS.has(s.templateKey)).length;
  const chapter = sections.filter((s) =>
    CHAPTER_KEYS.has(s.templateKey),
  ).length;
  const other = total - lesson - chapter;
  const perUnit = unitCount > 0 ? lesson / unitCount : 0;
  // 소단원 수에 비례해 줄어든다고 보고 어림한다(단원 도입 · 쉬어가기도 대개 함께 준다).
  const fit = Math.floor((unitCount * max) / total);
  const breakdown =
    `고른 소단원 ${unitCount}개가 활동별로 나뉘어 소단원 구획 ${lesson}개` +
    `(소단원마다 약 ${Math.round(perUnit)}개), 단원 도입·쉬어가기 ${chapter}개, 앞뒤 구성 ${other}개가 되었습니다.`;
  const advice =
    fit >= 1 && fit < unitCount
      ? `소단원을 약 ${fit}개 이하로 줄이거나, 문제 단계·대화·준비 활동 같은 구성요소를 덜어 주세요.`
      : "문제 단계·대화·준비 활동 같은 구성요소를 덜어 주세요.";
  return `교재 구획이 ${total}개라 만들 수 없습니다. 한 권에 ${max}개까지입니다. ${breakdown} ${advice}`;
}
