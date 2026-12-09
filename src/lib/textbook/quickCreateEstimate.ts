import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";

type Component = keyof QuickCreateComponents;

/**
 * 구성 확인의 «대략 N쪽» — 구성마다 잰 평균 쪽수로 어림한다(원장님 확정 2026-12-08 E안). 조판이 아니다.
 *
 * 값은 `textbookQuickCreatePageEstimate.test.ts` 의 측정(`TEXTBOOK_ESTIMATE_MEASURE=1`, 2026-12-08)이다: 구성 확인의 마른 실행으로
 * 초4 · 중1 · 중2 의 첫 소단원을 조립해 제품 조판기(Chromium)로 쪽을 나누고, 쪽마다 블록 높이의 몫으로 구성에 나눠 셌다.
 * 활동마다 새 쪽에서 시작해서 값이 거의 온 쪽이다. 문제 단계는 시험용 문항(짧은 발문 · 보기 다섯 · 서술형 한 줄)을
 * 여덟 문항씩 실어 잰 «문항당 쪽» — 그림이 많은 실제 문항은 더 길다. 색인은 소단원 하나로 잰 값이라 범위가 넓으면 는다.
 */
export const QUICK_CREATE_PAGE_RATES = {
  /** 책 한 권에 한 번. */
  perBook: {
    cover: 1,
    tableOfContents: 1,
    learningGuide: 1,
    learningPlan: 1,
    questionLog: 1,
    conceptIndex: 1,
    typeIndex: 1,
  },
  /** 단원(대단원)마다 한 번. */
  perUnit: { unitIntro: 2, rest: 1 },
  /** 소단원마다. */
  perLesson: {
    dialogue: 4.67,
    preparation: 2.67,
    errorCheck: 1,
    concepts: 1.67,
    termRecall: 2.67,
    conceptStudy: 1,
    clozeRecall: 1,
    sentenceRecall: 2.67,
    dialogueCheck: 1,
    conceptBlankTest: 1.67,
    explainActivity: 2.67,
    conceptMap: 2.67,
  },
  /** 문제 단계: 문항 하나가 차지하는 쪽. 단계마다 새 쪽에서 시작해서 문항이 있으면 한 쪽은 든다. */
  perProblem: {
    basicCheck: 0.13,
    workedExamples: 0.25,
    practice: 0.13,
    reasoning: 0.25,
    review: 0.13,
    assessment: 0.13,
    written: 0.25,
  },
} as const satisfies {
  perBook: Partial<Record<Component, number>>;
  perUnit: Partial<Record<Component, number>>;
  perLesson: Partial<Record<Component, number>>;
  perProblem: Partial<Record<Component, number>>;
};

/** The server's problem stages, in its order (`enabledProblemStages`). */
export const QUICK_CREATE_PROBLEM_STAGES = [
  "basicCheck",
  "workedExamples",
  "practice",
  "reasoning",
  "review",
  "assessment",
  "written",
] as const satisfies readonly Component[];

/**
 * How one lesson's problem count splits across the enabled stages — the server's own rule
 * (`appendProblemStages`): an even split, the remainder to the first stages, and a worked example
 * that would get one problem borrows one from the first stage with more (it prints in pairs).
 */
export function quickCreateStageQuota(
  components: QuickCreateComponents,
  problemCount: number,
): Map<Component, number> {
  const stages = QUICK_CREATE_PROBLEM_STAGES.filter((key) => components[key]);
  const quota = stages.map(
    (_, index) =>
      Math.floor(problemCount / stages.length) +
      Number(index < problemCount % stages.length),
  );
  const worked = stages.indexOf("workedExamples");
  if (worked >= 0 && quota[worked] === 1) {
    const donor = quota.findIndex(
      (count, index) => index !== worked && count > 1,
    );
    if (donor >= 0) {
      quota[donor]--;
      quota[worked]++;
    }
  }
  return new Map(stages.map((key, index) => [key, quota[index]!]));
}

export interface QuickCreateEstimate {
  /** Pages one card stands for: per book (front, back), per unit (unit head and end) or per lesson. */
  pagesOf: Partial<Record<Component, number>>;
  /** Pages of the whole book, from the rates. */
  total: number;
}

export function estimateQuickCreatePages(input: {
  components: QuickCreateComponents;
  lessons: number;
  units: number;
  problemCount: number;
}): QuickCreateEstimate {
  const { components, lessons, units } = input;
  const pagesOf: Partial<Record<Component, number>> = {};
  let total = 0;
  const rates = QUICK_CREATE_PAGE_RATES;
  const count = (table: Partial<Record<Component, number>>, times: number) => {
    for (const [key, pages] of Object.entries(table) as [Component, number][])
      if (components[key]) {
        pagesOf[key] = pages;
        total += pages * times;
      }
  };
  count(rates.perBook, 1);
  count(rates.perUnit, units);
  count(rates.perLesson, lessons);
  for (const [key, problems] of quickCreateStageQuota(
    components,
    input.problemCount,
  )) {
    if (problems <= 0) continue;
    const pages = Math.max(
      1,
      problems * rates.perProblem[key as keyof typeof rates.perProblem],
    );
    pagesOf[key] = pages;
    total += pages * lessons;
  }
  return { pagesOf, total: Math.max(1, Math.round(total)) };
}

/** The caption's «×N»: at least one page, rounded. */
export const pageCountLabel = (pages: number | undefined): string =>
  pages === undefined ? "" : `×${Math.max(1, Math.round(pages))}`;
