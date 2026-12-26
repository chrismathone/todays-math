"use client";

/**
 * 영어 홈 «오늘 수업» — 화면의 짜임은 두 과목 공용 `TodayScreen` 이 정하고, 여기는 영어의 자료와 행동만 넘긴다.
 * 본문은 그날 과제를 받은 반과 학생, 아래는 지문 문항 은행의 학년 · 자료 끌어 놓기 · 이어하기.
 *
 * 켜진 것만 묻는다: 과제는 메뉴와 서버 스위치가 둘 다 켜졌을 때, 자료는 계정 저장소가 있을 때.
 */
import {
  HomeError,
  HomeResume,
  useRecentDocuments,
  type HomeCheck,
  type HomeDocument,
} from "@/components/home/HomeParts";
import {
  BoardButton,
  useTodayPick,
  type TodaySubject,
} from "@/components/home/TodayBoard";
import TodayScreen, {
  GradeStart,
  SourceDrop,
} from "@/components/home/TodayScreen";
import { useHomeRead, useKstNow } from "@/components/home/useHomeRead";
import { englishExamListResponseSchema } from "@/contracts/english.contract";
import { ENGLISH_BANK_SHEET_GRADES } from "@/contracts/englishBankSheet.contract";
import { homeEnglishResponseSchema } from "@/contracts/home.contract";
import { dayTitle, daysBetween } from "@/lib/home/day";

import { examLabel } from "./englishClient";
import type { TaskOpen } from "./views";

/** 이 안에 치르는 시험을 «확인할 것»에 올린다 */
const EXAM_SOON_DAYS = 14;
const KIND_TEXT = { reading: "지문 과제", listening: "듣기 과제" } as const;
const SUBJECT: TodaySubject = {
  unit: "과제",
  flag: "마감",
  offTime: "–",
  loading: "과제를 불러오는 중입니다…",
  failed: "과제를 불러오지 못했습니다.",
  empty: "이날 할 과제가 없습니다.",
};
const parseHome = (body: unknown) => homeEnglishResponseSchema.parse(body).data;
const parseExams = (body: unknown) =>
  englishExamListResponseSchema.parse(body).data;

export default function EnglishToday({
  ready = true,
  libraryLabel,
  onNew,
  onGrade,
  onOpenReading,
  onOpenListening,
  onOpenExam,
  onOpenLibrary,
  onImport,
  onFiles,
  documents: hasDocuments,
  canOpenDocument,
  onOpenDocument,
}: {
  /** 주소와 권한을 다 읽었는가 — 그 전에는 묻지 않는다 */
  ready?: boolean;
  libraryLabel: string;
  onNew?: () => void;
  onGrade?: (grade: string) => void;
  /** 지문 과제 — 꺼진 메뉴 · 스위치면 없다 */
  onOpenReading?: (open?: TaskOpen) => void;
  onOpenListening?: (open?: TaskOpen) => void;
  onOpenExam: (examId: string) => void;
  onOpenLibrary?: () => void;
  onImport?: () => void;
  onFiles?: (files: File[]) => void;
  documents: boolean;
  canOpenDocument: (item: HomeDocument) => boolean;
  onOpenDocument: (item: HomeDocument) => void;
}) {
  const now = useKstNow();
  const pick = useTodayPick(now);
  const hasTasks = !!(onOpenReading || onOpenListening);
  const home = useHomeRead(
    hasTasks && ready && pick.day ? `/api/english/home?day=${pick.day}` : null,
    parseHome,
  );
  const exams = useHomeRead(ready ? "/api/english/exams" : null, parseExams);
  const documents = useRecentDocuments(ready && hasDocuments, "english");

  const checks: HomeCheck[] = [];
  const pending = home.data?.pending ?? [];
  if (pending.length && onOpenReading)
    checks.push({
      id: "pending",
      label: "지문 과제 판정 대기",
      detail:
        pending.length === 1
          ? pending[0]!.title
          : `과제 ${pending.length}개에 학생이 쓴 답이 있습니다`,
      amount: `${pending.reduce((sum, task) => sum + task.count, 0)}개`,
      onOpen: () =>
        onOpenReading(
          pending.length === 1 ? { taskId: pending[0]!.taskId } : undefined,
        ),
    });
  const unreviewed = (exams.data ?? []).reduce(
    (sum, exam) => sum + Math.max(0, exam.setCount - exam.reviewedCount),
    0,
  );
  if (unreviewed && onOpenLibrary)
    checks.push({
      id: "sets",
      label: "검토 전 문제 세트",
      detail: "검토한 뒤 학생에게 냅니다",
      amount: `${unreviewed}개`,
      onOpen: onOpenLibrary,
    });
  if (now)
    for (const exam of exams.data ?? []) {
      const left = exam.examDate ? daysBetween(now.day, exam.examDate) : -1;
      if (left < 0 || left > EXAM_SOON_DAYS) continue;
      checks.push({
        id: exam.id,
        label: `${exam.school} ${examLabel(exam)}`,
        detail: `${dayTitle(exam.examDate!)} 시험`,
        amount: left ? `${left}일 전` : "오늘",
        onOpen: () => onOpenExam(exam.id),
      });
    }

  const failed = home.fresh ? (home.data?.failed ?? []) : [];
  return (
    <TodayScreen
      description="반마다 그날의 과제와 제출을 확인합니다."
      onNew={onNew}
      checks={checks}
      checksError={
        exams.failed && (
          <HomeError onRetry={exams.retry}>
            학교별 시험 준비를 불러오지 못했습니다.
          </HomeError>
        )
      }
      board={
        hasTasks
          ? {
              read: home,
              now,
              pick,
              subject: SUBJECT,
              alert: failed.length > 0 && (
                <HomeError onRetry={home.retry}>
                  {failed.map((kind) => KIND_TEXT[kind]).join(" · ")}를 불러오지
                  못했습니다.
                </HomeError>
              ),
              onOpenTask: ({ kind, taskId }) => {
                const open = taskId ? { taskId } : undefined;
                if (kind === "reading") onOpenReading?.(open);
                else onOpenListening?.(open);
              },
              actions: () => (
                <>
                  {onOpenListening && (
                    <BoardButton
                      strong={!onOpenReading}
                      onClick={() => onOpenListening({ form: true })}
                    >
                      듣기 과제 내기
                    </BoardButton>
                  )}
                  {onOpenReading && (
                    <BoardButton
                      strong
                      onClick={() => onOpenReading({ form: true })}
                    >
                      지문 과제 내기
                    </BoardButton>
                  )}
                </>
              ),
            }
          : undefined
      }
      make={
        onGrade && (
          <GradeStart grades={ENGLISH_BANK_SHEET_GRADES} onPick={onGrade} />
        )
      }
      source={
        onImport &&
        onFiles && <SourceDrop onImport={onImport} onFiles={onFiles} />
      }
      resume={
        hasDocuments && (
          <HomeResume
            documents={documents}
            canOpen={canOpenDocument}
            onOpen={onOpenDocument}
            today={now?.day}
            empty="아직 만든 자료가 없습니다."
            onAll={onOpenLibrary}
            allLabel={libraryLabel}
          />
        )
      }
    />
  );
}
