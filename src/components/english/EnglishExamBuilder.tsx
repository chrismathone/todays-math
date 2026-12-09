"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import ExamBuilder from "@/components/exam-builder/ExamBuilder";
import { accountSaveStatusText } from "@/components/unified/accountSaveStatus";
import {
  ENGLISH_DIFFICULTIES,
  type EnglishExam,
} from "@/contracts/english.contract";
import type { EnglishBankQuestion } from "@/contracts/englishQuestionBank.contract";
import type { WorkspaceWorkflowStep } from "@/contracts/workspaceWorkflow.contract";
import EnglishQuestionView from "./EnglishQuestionView";
import { createEnglishExamSource } from "./englishExamSource";
import type { EnglishExamSheetContent } from "./englishExamSheetCloud";
import { useEnglishExamSheet } from "./useEnglishExamSheet";
import s from "./EnglishExamBuilder.module.css";

const loadOutput = () => import("./EnglishExamOutput");
const EnglishExamOutput = dynamic(loadOutput);
const difficulties = [...ENGLISH_DIFFICULTIES, "미지정"];

/** 영어 «내 시험지»에서 고른 시험지 — 셸이 넘긴다(`version` 이 바뀔 때마다 한 번) */
export type EnglishExamSheetRequest = {
  id: string;
  version: number;
  /** «이어서 작업»이면 저장한 단계, 편집이면 «3 양식 구성·출력» */
  step?: WorkspaceWorkflowStep;
};

/**
 * 오늘 영어 «시험지 만들기» — 저장된 문제 세트에서 문항을 골라 시험지를 엮는다.
 * 계정 저장소가 있으면 수학 시험지처럼 고칠 때마다 계정에 저장하고(원장님 2026-12-09 «저장되게 만든다»),
 * 영어 «내 시험지»의 «시험지» 줄을 누르면 그 시험지를 그 단계로 다시 연다(`openRequest`).
 */
export default function EnglishExamBuilder({
  exams,
  refreshKey,
  onMake,
  onOpenSet,
  storageScope,
  libraryLabel = "내 시험지",
  openRequest,
  forgottenId,
  newRequest,
  onOpened,
  onOpenFailed,
  onOpenLibrary,
}: {
  exams: EnglishExam[];
  refreshKey: number;
  onMake?: () => void;
  onOpenSet: (item: EnglishBankQuestion) => void;
  /** 계정 저장소 — 없으면 이 화면에만 둔다(로그인 없는 미리보기 · 시험 틀) */
  storageScope?: string;
  libraryLabel?: string;
  openRequest?: EnglishExamSheetRequest;
  /** 내 시험지에서 지운 시험지 — 지금 연 것이면 빈 새 시험지로 돌아간다 */
  forgottenId?: { id: string; version: number };
  /** 영어 «내 시험지»의 [새 시험지] — 값이 바뀔 때마다 빈 새 시험지로 */
  newRequest?: number;
  onOpened?: (version: number) => void;
  onOpenFailed?: (message: string) => void;
  /** «저장한 작업 불러오기» — 영어 «내 시험지»로 */
  onOpenLibrary?: () => void;
}) {
  const sheet = useEnglishExamSheet(storageScope);
  const { content } = sheet;
  const source = useMemo(() => {
    void refreshKey;
    return createEnglishExamSource();
  }, [refreshKey]);
  // 셸의 «열기» 요청을 한 번만 받는다 — 콜백은 최신 것을 ref 로 본다
  const handled = useRef(0);
  const callbacks = useRef({ onOpened, onOpenFailed });
  useEffect(() => {
    callbacks.current = { onOpened, onOpenFailed };
  });
  const { open, forget } = sheet;
  useEffect(() => {
    if (!openRequest || handled.current === openRequest.version) return;
    handled.current = openRequest.version;
    open(openRequest.id, openRequest.step)
      .then(() => callbacks.current.onOpened?.(openRequest.version))
      .catch((cause: unknown) =>
        callbacks.current.onOpenFailed?.(
          cause instanceof Error && cause.message
            ? cause.message
            : "시험지를 열지 못했습니다.",
        ),
      );
  }, [openRequest, open]);
  const { reset } = sheet;
  const renewed = useRef(0);
  useEffect(() => {
    if (!newRequest || renewed.current === newRequest) return;
    renewed.current = newRequest;
    void reset();
  }, [newRequest, reset]);
  const forgotten = useRef(0);
  useEffect(() => {
    if (!forgottenId || forgotten.current === forgottenId.version) return;
    forgotten.current = forgottenId.version;
    forget(forgottenId.id);
  }, [forgottenId, forget]);
  const persistent = sheet.persistent;
  /** 계정 저장소가 없을 때만 — 이 화면에 임시 보관한 작업(전과 같다) */
  const [snapshot, setSnapshot] = useState<EnglishExamSheetContent | null>(
    null,
  );
  return (
    <ExamBuilder
      // 연 시험지마다 새로 세운다 — 저장한 단계 · 범위가 그 시험지의 것으로 선다
      key={`${sheet.documentId}:${sheet.version}`}
      source={source}
      questions={content.questions}
      onQuestionsChange={sheet.setQuestions}
      title={content.title}
      onTitleChange={sheet.setTitle}
      difficulties={difficulties}
      maxQuestions={80}
      initialStep={sheet.version ? content.step : undefined}
      onStepChange={sheet.setStep}
      onOutputIntent={() => {
        void loadOutput();
      }}
      initialGroup={exams[0]?.grade}
      status={
        <div className={s.actions}>
          <span>
            저장된 문제 세트를 범위로 사용합니다. 난이도 미지정은 원본에
            난이도가 없는 문항입니다.
          </span>
          {onMake && (
            <button type="button" onClick={onMake}>
              AI 문제 제작
            </button>
          )}
        </div>
      }
      renderQuestion={(item) => (
        <div className={s.question}>
          <p>
            {item.school} · {item.examTitle} · {item.title} · 원본{" "}
            {item.questionIndex + 1}번
          </p>
          <details>
            <summary>원문 보기</summary>
            <p className={s.passage} lang="en">
              {item.passage}
            </p>
          </details>
          <EnglishQuestionView
            question={item.question}
            number={item.questionIndex + 1}
          />
          <button type="button" onClick={() => onOpenSet(item)}>
            원본 세트 열기
          </button>
        </div>
      )}
      renderOutput={(props) => (
        <EnglishExamOutput
          {...props}
          options={content.options}
          meta={content.meta}
          setOptions={sheet.setOptions}
          setMeta={sheet.setMeta}
          libraryLabel={persistent ? libraryLabel : undefined}
          saveStatus={
            persistent
              ? sheet.saveStatus === "error" && sheet.saveError
                ? `${accountSaveStatusText("error", true)} · ${sheet.saveError}`
                : accountSaveStatusText(
                    sheet.saveStatus === "idle" ? "saved" : sheet.saveStatus,
                    sheet.saveStatus !== "idle",
                  )
              : undefined
          }
          saved={snapshot !== null}
          onSave={() => {
            if (persistent) void sheet.saveNow();
            else setSnapshot({ ...content });
          }}
          onRestore={
            persistent
              ? onOpenLibrary
              : () => {
                  if (!snapshot) return;
                  sheet.setQuestions(snapshot.questions);
                  sheet.setTitle(snapshot.title);
                  sheet.setOptions(snapshot.options);
                  sheet.setMeta(snapshot.meta);
                }
          }
        />
      )}
    />
  );
}
