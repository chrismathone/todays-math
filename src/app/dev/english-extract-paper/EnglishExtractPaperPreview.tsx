"use client";

import { useState } from "react";

import EnglishExtractOutput from "@/components/english/EnglishExtractOutput";
import type { StudioProblem } from "@/components/unified/types";
import { ENGLISH_EXTRACT_PRINT_DEFAULT } from "@/components/unified/useEnglishExtractCart";

import {
  englishExtractDescriptiveSample,
  englishExtractFigureSample,
  englishExtractSample,
  withEnglishExtractSolutions,
} from "./sample";

/** 견본 문항을 담은 ④ — 차례 · 빼기 · 서식은 이 화면 안에서만 바뀐다(저장하지 않는다). */
export function EnglishExtractPaperPreview() {
  // 견본 넷 + 다시 그린 도표가 든 글 문항(print-check `english-extract-figures`) + 서술형 셋(〈보기〉·〈조건〉 상자 · 답 줄 —
  // print-check `english-extract-descriptive`). 해설이 붙어 있다 — «정답 · 해설지 포함»을 켜면 정답지가 선다
  // (print-check `english-extract-answer-20261208`)
  const [picked, setPicked] = useState<StudioProblem[]>(() =>
    withEnglishExtractSolutions([
      ...englishExtractSample(),
      ...englishExtractFigureSample(),
      ...englishExtractDescriptiveSample(),
    ]),
  );
  const [print, setPrint] = useState(ENGLISH_EXTRACT_PRINT_DEFAULT);
  return (
    <EnglishExtractOutput
      picked={picked}
      onReorder={setPicked}
      onRemove={(problem) =>
        setPicked((current) => current.filter((item) => item.id !== problem.id))
      }
      print={print}
      onTitleChange={(title) => setPrint((current) => ({ ...current, title }))}
      onOptionsChange={(patch) =>
        setPrint((current) => ({
          ...current,
          options: { ...current.options, ...patch },
        }))
      }
      onMetaChange={(patch) =>
        setPrint((current) => ({
          ...current,
          meta: { ...current.meta, ...patch },
        }))
      }
      onGoToStep={() => undefined}
    />
  );
}
