"use client";

import { createContext, useContext, type ComponentType } from "react";
import type { PrintChoiceLayout } from "@/lib/math/choiceLayout";
import type { StudioEnglishExtractHead, StudioProblem } from "../types";

type EnglishContent = NonNullable<StudioProblem["english"]>;
type EnglishExtractContent = NonNullable<StudioProblem["englishExtract"]>;

/** English question/answer renderers, supplied by the English output screen.
 * The shared print shell must not import English modules (englishFence): math
 * grading, retry and QA fixtures reach this shell, and must not reach English.
 */
export type EnglishPrintRenderer = {
  Question: ComponentType<{ content: EnglishContent }>;
  Answer: ComponentType<{ content: EnglishContent; quick?: boolean }>;
  /**
   * 오늘 영어 «문제 추출» 문항(글 모드)의 본문 — 번호는 템플릿이 찍는다. 시험지 설정의 «보기 번호 배치» · «배점 숨기기»는
   * 수학 문항(`UnifiedProblem`)과 같은 값을 받는다(2026-12-08).
   */
  ExtractQuestion: ComponentType<{
    content: EnglishExtractContent;
    choiceLayout?: PrintChoiceLayout;
    hideScores?: boolean;
  }>;
  /** 지면에서 그 묶음의 첫 문항 앞(번호 위)에 한 번 그리는 같이 쓰는 머리. */
  ExtractHeads: ComponentType<{ heads: readonly StudioEnglishExtractHead[] }>;
  /**
   * 오늘 영어 «문제 추출» 문항의 정답지(2026-12-08 «영어도 전체 해설 생성») — 셸(`AnswerPage`)이 번호 줄 · 칸 · 쪽 나눔을
   * 맡고 글만 이것이 그린다(영어 글은 KaTeX 를 타지 않는다).
   *  - value: 정답 표기 한 토막(빠른 채점표 칸 · 해설의 번호 줄). 없으면 «정답 미입력».
   *  - heads: 묶음 첫 문항의 해설 앞에 한 번 — 같이 쓰는 머리의 해석 · 어휘.
   *  - body: [해석] → [해설] → [오답 풀이] → [어휘].
   */
  ExtractAnswer: ComponentType<{
    content: EnglishExtractContent;
    part: "value" | "heads" | "body";
  }>;
};

const EnglishPrintRendererContext = createContext<EnglishPrintRenderer | null>(
  null,
);

export const EnglishPrintRendererProvider =
  EnglishPrintRendererContext.Provider;

export function useEnglishPrintRenderer(): EnglishPrintRenderer {
  const renderer = useContext(EnglishPrintRendererContext);
  // An English problem can only come from the English output screen, which
  // always provides the renderer; failing loudly beats printing a blank item.
  if (!renderer) throw new Error("영어 문항 인쇄 렌더러가 연결되지 않았습니다");
  return renderer;
}

/** 템플릿의 문항 머리줄(`ProblemHeader`)이 번호 위에 꽂는 자리 — 그릴 머리가 있을 때만 렌더러를 찾는다. */
export function EnglishExtractHeadsSlot({
  problem,
}: {
  problem: Pick<StudioProblem, "englishExtract">;
}) {
  const heads = problem.englishExtract?.drawHeads;
  if (!heads?.length) return null;
  return <HeadsThroughRenderer heads={heads} />;
}

function HeadsThroughRenderer({
  heads,
}: {
  heads: readonly StudioEnglishExtractHead[];
}) {
  const { ExtractHeads } = useEnglishPrintRenderer();
  return <ExtractHeads heads={heads} />;
}

/** 정답지의 영어 «문제 추출» 문항 — 셸은 영어를 import 하지 않고 렌더러로만 그린다(영어 울타리). */
export function EnglishExtractAnswerSlot({
  content,
  part,
}: {
  content: EnglishExtractContent;
  part: "value" | "heads" | "body";
}) {
  const { ExtractAnswer } = useEnglishPrintRenderer();
  return <ExtractAnswer content={content} part={part} />;
}
