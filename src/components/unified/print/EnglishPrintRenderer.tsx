"use client";

import { createContext, useContext, type ComponentType } from "react";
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
  /** 오늘 영어 «문제 추출» 문항(글 모드)의 본문 — 번호는 템플릿이 찍는다. */
  ExtractQuestion: ComponentType<{ content: EnglishExtractContent }>;
  /** 지면에서 그 묶음의 첫 문항 앞(번호 위)에 한 번 그리는 같이 쓰는 머리. */
  ExtractHeads: ComponentType<{ heads: readonly StudioEnglishExtractHead[] }>;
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
