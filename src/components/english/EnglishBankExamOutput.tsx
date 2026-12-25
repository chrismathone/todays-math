"use client";

/** 은행 시험지의 양식 구성 · 출력 — «문제 추출» ④ 의 화면을 그대로 쓴다. 다른 것은 단계 띠와 담은 문항의 출처뿐이다. */
import type { ReactNode } from "react";

import type { ExamBuilderOutputProps } from "@/components/exam-builder/types";
import type { PrintMeta, PrintOptions } from "@/components/unified/print/types";
import type { StudioProblem } from "@/components/unified/types";
import { bankSheetKey } from "@/contracts/englishBankSheet.contract";

import {
  bankSheetProblems,
  type EnglishBankSheetQuestion,
} from "./englishBankSheet";
import EnglishExtractOutput from "./EnglishExtractOutput";

export default function EnglishBankExamOutput({
  questions,
  title,
  onTitleChange,
  onQuestionsChange,
  onStep,
  options,
  meta,
  setOptions,
  setMeta,
  notice,
  saveStatus,
  libraryLabel,
  onSave,
  onRestore,
}: ExamBuilderOutputProps<EnglishBankSheetQuestion> & {
  options: PrintOptions;
  meta: PrintMeta;
  setOptions: (patch: Partial<PrintOptions>) => void;
  setMeta: (patch: Partial<PrintMeta>) => void;
  notice?: ReactNode;
  saveStatus?: string;
  libraryLabel?: string;
  onSave?: () => void;
  onRestore?: () => void;
}) {
  const byKey = new Map(questions.map((one) => [bankSheetKey(one), one]));
  const itemsOf = (problems: readonly StudioProblem[]) =>
    problems.map(({ id }) => byKey.get(id)!);
  return (
    <EnglishExtractOutput
      picked={bankSheetProblems(questions)}
      onReorder={(next) => onQuestionsChange(itemsOf(next))}
      onRemove={({ id }) =>
        onQuestionsChange(questions.filter((one) => bankSheetKey(one) !== id))
      }
      print={{ title, options, meta }}
      onTitleChange={onTitleChange}
      onOptionsChange={setOptions}
      onMetaChange={setMeta}
      onGoToStep={(step) => onStep(step === "upload" ? "scope" : "review")}
      builder={{
        headerTitle: "시험지 만들기",
        stepNavigation: {
          label: "시험지 만들기 단계 이동",
          items: [
            {
              id: "scope",
              label: "1 범위 설정",
              current: false,
              onSelect: () => onStep("scope"),
            },
            {
              id: "review",
              label: "2 문항 검토",
              current: false,
              onSelect: () => onStep("review"),
            },
            {
              id: "output",
              label: "3 양식 구성·출력",
              current: true,
              onSelect: () => undefined,
            },
          ],
        },
        notice,
      }}
      saveStatus={saveStatus}
      libraryLabel={libraryLabel}
      onSave={onSave}
      onRestore={onRestore}
    />
  );
}
