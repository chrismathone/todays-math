"use client";

/**
 * 오늘 영어 «문제 추출» ④ 양식 구성 · 출력(2026-12-08 원장님 «수학과 동일한 프로그래스» · «수학하고 같은 디자인하면되잖아»).
 *
 * 새 화면이 아니다 — 수학 ④ 의 `WorksheetEditor`(지면 · 인쇄 · PDF · HWPX · 단계 띠)를 영어 렌더러로 감싸 띄운다
 * (본보기 `EnglishExamOutput`). 영어에서 다른 것은 지면에 영어 문항을 그리는 부품 하나다(`EnglishExtractQuestion`).
 *  - 담은 목록은 셸(`UnifiedWorkspace`)이 수학 시험지와 **따로** 둔다 — 수학 초안 · 문제은행 · «시험지 구성» 배지와 섞이지 않는다.
 *    계정에는 영어 자료(`englishDraft`)로 자동 저장한다(2026-12-08 원장님 승인) — «… 에 저장» · 저장 상태 줄이 수학 ④ 와 같다.
 *    작업 파일 내보내기 · 불러오기는 영어에 없다(그 길은 수학 시험지 형식이다).
 *  - 같이 쓰는 머리는 지면 차례대로 정한다(`englishExtractSheetProblems` — 묶음마다 한 번 · 범위는 지면 번호).
 *  - 정답 · 해설(2026-12-08 «영어도 전체 해설 생성») — ③ 에서 해설을 만든 문항이 하나라도 있으면 수학과 같은 «정답 · 해설지
 *    포함» · «빠른 정답만» 칸을 세운다. 하나도 없으면 세우지 않는다(`noAnswerKey` — 해설 생성 전에는 정답이 없다).
 *    정답지의 글은 영어 렌더러(`ExtractAnswer`)가 그린다.
 *  - «원본 편집»(2026-12-08 원장님 «수학에서 쓸 수 있는 기능은 다 가져온다») — 수학 ④ 의 문제 순서 줄 단추 그대로. 누르면
 *    셸이 영어판 작업실 ③ 의 그 문항 카드로 돌아간다. 지금 열린 작업에 없는 문항(저장한 시험지만 열었다)은 단추를 끄고
 *    까닭을 `title` 로 — 영어 문항은 쪽 영역에서 묶여 나와 담은 크롭 한 장으로 되살리지 않는다.
 */
import { useMemo, type ComponentProps, type ReactNode } from "react";

import WorksheetEditor from "@/components/unified/WorksheetEditor";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import type { PrintMeta, PrintOptions } from "@/components/unified/print/types";
import {
  STUDIO_ENGLISH_NOT_IN_WORK_REASON,
  STUDIO_LOADING_REASON,
} from "@/components/unified/studioButtonReasons";
import type { StudioProblem } from "@/components/unified/types";
import { moveWorksheetItem } from "@/components/unified/worksheetOrder";
import type { EnglishExtractPrint } from "@/components/unified/useEnglishExtractCart";

import { englishExtractSheetProblems } from "./englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "./print/englishPrintRenderer";
import s from "./EnglishExamBuilder.module.css";

export { ENGLISH_EXTRACT_PRINT_DEFAULT } from "@/components/unified/useEnglishExtractCart";

const NOTHING = () => undefined;

export default function EnglishExtractOutput({
  picked,
  onReorder,
  onRemove,
  print,
  onTitleChange,
  onOptionsChange,
  onMetaChange,
  cropCount,
  onGoToStep,
  saveStatus,
  libraryLabel,
  onSave,
  onRestore,
  onEditSource,
  sourceInWork,
  builder,
}: {
  /** 영어 담은 목록(지면 차례). */
  picked: StudioProblem[];
  /** 차례를 바꾼 담은 목록 — 담은 목록의 문항 그대로. */
  onReorder: (next: StudioProblem[]) => void;
  onRemove: (problem: StudioProblem) => void;
  print: EnglishExtractPrint;
  onTitleChange: (title: string) => void;
  onOptionsChange: (patch: Partial<PrintOptions>) => void;
  onMetaChange: (patch: Partial<PrintMeta>) => void;
  /** 영어판 작업실의 문항 수 — «2 문항 검토» 배지(모르면 없다). */
  cropCount?: number;
  /** 단계 띠 «1 범위 설정» · «2 문항 검토» — 영어판 작업실의 그 단계로. */
  onGoToStep: (step: "upload" | "crop" | "review") => void;
  /** 저장 상태 줄 — 수학 ④ 와 같은 글자(`accountSaveStatusText`). 없으면 로그인 없는 미리보기의 안내. */
  saveStatus?: string;
  /** «… 에 저장»의 이름 — 수학과 같은 `workspaceLibraryLabel`(지점 계정은 «우리학원 시험지»). */
  libraryLabel?: string;
  /** «… 에 저장» — 있으면 수학 ④ 와 같은 저장 단추를 세운다(계정 저장). */
  onSave?: () => void;
  /** 빈 ④ 의 «저장한 작업 불러오기» — 영어 «내 시험지»로. */
  onRestore?: () => void;
  /** «원본 편집» — 있으면 문제 순서 줄마다 수학 ④ 와 같은 단추를 세운다. 담은 목록의 그 문항을 넘긴다. */
  onEditSource?: (problem: StudioProblem) => void;
  /**
   * 이 문항이 지금 열린 영어 작업에 있나 — `null` 이면 작업을 불러오는 중이다. 안 넘기면 다 있다고 본다.
   */
  sourceInWork?: (problem: StudioProblem) => boolean | null;
  /** «시험지 만들기»의 셋째 단계로 쓸 때 — 그 화면의 이름 · 단계 띠 · 시험 종류 · 알림. 작업실로 가는 길은 세우지 않는다. */
  builder?: Pick<
    ComponentProps<typeof WorksheetEditor>,
    "headerTitle" | "stepNavigation" | "sheetTag" | "settingsSlots"
  > & { notice?: ReactNode };
}) {
  const selected = useMemo(() => englishExtractSheetProblems(picked), [picked]);
  const original = (problem: StudioProblem) =>
    picked.find((item) => item.id === problem.id) ?? problem;
  const reorder = (next: StudioProblem[]) => onReorder(next.map(original));
  /** ↑ ↓ 는 ±1, 끌어 놓기는 놓은 자리까지 — 사이 문항은 한 칸씩 밀린다(수학 ④ 와 같은 `moveWorksheetItem`). */
  function move(index: number, direction: number) {
    const next = moveWorksheetItem(picked, index, direction);
    if (next !== picked) onReorder(next);
  }
  // 해설을 만든 문항이 있어야 정답지가 선다
  const hasAnswerKey = picked.some((problem) =>
    Boolean(problem.englishExtract?.solution),
  );
  // 도표 · 그림이 있는 문항을 글로 내면 도표가 빠진다 — 도표를 «내부 도형»으로 잘라 둔 문항은 지면에 도형이 실린다
  // (2026-12-08 수학 도형 경로 · `englishExtract.figures`)
  const figureAsText = picked.flatMap((problem, index) =>
    problem.englishExtract?.mode === "text" &&
    problem.englishExtract.question?.figure &&
    !problem.englishExtract.figures?.length
      ? [index + 1]
      : [],
  );
  return (
    <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
      <WorksheetEditor
        builderScrollFrame
        headerTitle={builder?.headerTitle}
        stepNavigation={builder?.stepNavigation}
        sheetTag={builder?.sheetTag}
        settingsSlots={builder?.settingsSlots}
        noAnswerKey={!hasAnswerKey}
        draftActions={Boolean(onSave)}
        libraryLabel={libraryLabel}
        selected={selected}
        title={print.title}
        setTitle={onTitleChange}
        columns={print.options.columns}
        answers={print.options.showAnswers}
        savedAt=""
        printOptions={print.options}
        printMeta={print.meta}
        setPrintOptions={onOptionsChange}
        setPrintMeta={onMetaChange}
        setColumns={(columns) =>
          onOptionsChange({ columns: columns === 1 ? 1 : 2 })
        }
        setAnswers={NOTHING}
        save={onSave ?? NOTHING}
        restore={onRestore}
        toggle={(problem) => onRemove(original(problem))}
        move={move}
        reorder={reorder}
        onEditSource={
          onEditSource
            ? (problem) => onEditSource(original(problem))
            : undefined
        }
        editSourceReason={(problem) => {
          const inWork = sourceInWork ? sourceInWork(problem) : true;
          if (inWork === null) return STUDIO_LOADING_REASON;
          return inWork ? null : STUDIO_ENGLISH_NOT_IN_WORK_REASON;
        }}
        // 문제은행 · 수학 초안 길은 없다 — 작업실(영어판)만
        allowedMenus={builder ? [] : ["studio"]}
        navigate={() => onGoToStep("upload")}
        cropCount={cropCount}
        onGoToStep={onGoToStep}
        cloudSaveStatus={
          saveStatus ??
          "담은 문항은 이 화면에만 둡니다. 새로 고침하면 지워집니다."
        }
        outputNotice={
          figureAsText.length ? (
            <section className={s.notice} aria-label="영어 출력 확인">
              <p>
                {figureAsText.map((number) => `${number}번`).join(" · ")}은 도표
                · 그림이 있는 문항입니다. 글로 출력하면 도표가 지면에 나오지
                않습니다.
              </p>
            </section>
          ) : (
            builder?.notice
          )
        }
      />
    </EnglishPrintRendererProvider>
  );
}
