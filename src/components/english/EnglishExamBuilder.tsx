"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
import EnglishBankExamBuilder from "./EnglishBankExamBuilder";
import { createEnglishExamSource } from "./englishExamSource";
import type {
  EnglishExamSheetContent,
  EnglishExamSheetSource,
} from "./englishExamSheetCloud";
import {
  useEnglishExamSheet,
  type EnglishExamSheetStart,
} from "./useEnglishExamSheet";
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

/** 영어 «내 시험지»의 세트 줄 [시험지 만들기] — `version` 이 바뀔 때마다 한 번 */
export type EnglishExamSetRequest = EnglishExamSheetStart & { version: number };
/** 빈 새 시험지 — 홈에서 학년을 골라 왔으면 그 학년의 범위가 열린다. `version` 이 바뀔 때마다 한 번 */
export type EnglishNewSheetRequest = { grade?: string; version: number };

/**
 * 오늘 영어 «시험지 만들기» — 지문 문항 은행에서 문항을 골라 시험지를 엮는다. 짜임은 수학과 같다(단계 띠 → 제목 줄 → 범위 | 구성
 * 조건). 저장된 문제 세트로 만드는 길은 영어 «내 시험지»의 세트 줄에서 온다(원장님 2026-12-26 — 화면 위의 탭 둘을 걷었다,
 * `setRequest`). 한 시험지는 한 출처에서만 담는다 — 두 출처는 지면이 다르다(은행은 «문제 추출» ④ 의 지면, 세트는 외부지문
 * 스튜디오의 지면).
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
  setRequest,
  onOpened,
  onOpenFailed,
  onNotice,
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
  /** 영어 «내 시험지»의 [새 시험지] · 홈의 학년 단추 */
  newRequest?: EnglishNewSheetRequest;
  setRequest?: EnglishExamSetRequest;
  onOpened?: (version: number) => void;
  onOpenFailed?: (message: string) => void;
  onNotice?: (message: string) => void;
  /** «저장한 작업 불러오기» — 영어 «내 시험지»로 */
  onOpenLibrary?: () => void;
}) {
  const sheet = useEnglishExamSheet(storageScope);
  const { content, open, forget, reset, persistent } = sheet;
  /** 빈 새 시험지로 — 담은 것이 있으면 그 시험지는 내 시험지에 저장해 둔다 */
  async function start(
    source: EnglishExamSheetSource,
    from?: EnglishExamSheetStart,
  ) {
    const had = content.questions.length > 0;
    if (
      had &&
      !persistent &&
      !window.confirm("담은 문항을 비우고 새 시험지를 시작합니다.")
    )
      return;
    if (had && !(await sheet.saveNow())) {
      onOpenFailed?.(
        "지금 시험지를 계정에 저장하지 못해 새 시험지를 시작하지 않았습니다. 다시 저장해 주세요.",
      );
      return;
    }
    await reset(source, from);
    if (had && persistent)
      onNotice?.(
        `담던 시험지는 ${libraryLabel}에 저장했습니다. 새 시험지를 시작합니다.`,
      );
  }
  // 셸의 «열기» 요청을 한 번만 받는다 — 콜백은 최신 것을 ref 로 본다
  const handled = useRef(0);
  const callbacks = useRef({ onOpened, onOpenFailed, start });
  useEffect(() => {
    callbacks.current = { onOpened, onOpenFailed, start };
  });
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
  const renewed = useRef(0);
  useEffect(() => {
    if (!newRequest || renewed.current === newRequest.version) return;
    renewed.current = newRequest.version;
    void reset(
      undefined,
      newRequest.grade ? { group: newRequest.grade } : undefined,
    );
  }, [newRequest, reset]);
  const started = useRef(0);
  useEffect(() => {
    if (!setRequest || started.current === setRequest.version) return;
    started.current = setRequest.version;
    void callbacks.current.start("sets", setRequest);
  }, [setRequest]);
  const forgotten = useRef(0);
  useEffect(() => {
    if (!forgottenId || forgotten.current === forgottenId.version) return;
    forgotten.current = forgottenId.version;
    forget(forgottenId.id);
  }, [forgottenId, forget]);
  /** 계정 저장소가 없을 때만 — 이 화면에 임시 보관한 작업(전과 같다) */
  const [snapshot, setSnapshot] = useState<SetContent | null>(null);
  const saveStatus = persistent
    ? sheet.saveStatus === "error" && sheet.saveError
      ? `${accountSaveStatusText("error", true)} · ${sheet.saveError}`
      : accountSaveStatusText(
          sheet.saveStatus === "idle" ? "saved" : sheet.saveStatus,
          sheet.saveStatus !== "idle",
        )
    : undefined;

  // 연 시험지마다 새로 세운다 — 저장한 단계 · 범위가 그 시험지의 것으로 선다
  const key = `${sheet.documentId}:${sheet.version}`;
  const shared = {
    sheet,
    initialGroup: sheet.start?.group ?? exams[0]?.grade,
    saveStatus,
    libraryLabel: persistent ? libraryLabel : undefined,
  };
  return content.source === "bank" ? (
    <EnglishBankExamBuilder
      key={key}
      {...shared}
      content={content}
      onSave={persistent ? () => void sheet.saveNow() : undefined}
      onRestore={persistent ? onOpenLibrary : undefined}
    />
  ) : (
    <EnglishSetExamBuilder
      key={key}
      {...shared}
      content={content}
      status={
        <div className={s.actions}>
          <span>난이도 미지정은 원본에 난이도가 없는 문항입니다.</span>
          {onMake && (
            <button type="button" onClick={onMake}>
              문제 제작
            </button>
          )}
          <button type="button" onClick={() => void start("bank")}>
            지문 문항 은행으로 새 시험지
          </button>
        </div>
      }
      refreshKey={refreshKey}
      onOpenSet={onOpenSet}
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
              sheet.setTag(snapshot.tag ?? null);
            }
      }
    />
  );
}

type SetContent = Extract<EnglishExamSheetContent, { source: "sets" }>;

/** 저장된 문제 세트에서 담는 시험지 */
function EnglishSetExamBuilder({
  sheet,
  content,
  status,
  refreshKey,
  initialGroup,
  onOpenSet,
  saveStatus,
  libraryLabel,
  saved,
  onSave,
  onRestore,
}: {
  sheet: ReturnType<typeof useEnglishExamSheet>;
  content: SetContent;
  status: ReactNode;
  refreshKey: number;
  initialGroup?: string;
  onOpenSet: (item: EnglishBankQuestion) => void;
  saveStatus?: string;
  libraryLabel?: string;
  saved: boolean;
  onSave: () => void;
  onRestore?: () => void;
}) {
  const source = useMemo(() => {
    void refreshKey;
    return createEnglishExamSource();
  }, [refreshKey]);
  return (
    <ExamBuilder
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
      initialScopeIds={sheet.start?.set && [sheet.start.set.scopeId]}
      initialScopeCount={sheet.start?.set?.count}
      initialGroup={initialGroup}
      status={status}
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
          tag={content.tag ?? null}
          setOptions={sheet.setOptions}
          setMeta={sheet.setMeta}
          setTag={sheet.setTag}
          libraryLabel={libraryLabel}
          saveStatus={saveStatus}
          saved={saved}
          onSave={onSave}
          onRestore={onRestore}
        />
      )}
    />
  );
}
