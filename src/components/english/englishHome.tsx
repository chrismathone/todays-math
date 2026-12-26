"use client";

/**
 * 영어 홈 «오늘 작업»의 새 구역 — 진행 중인 과제(본문 맨 위) · 확인할 것 · 이어하기(오른쪽 맨 위).
 * 시험 준비 구역(자료 · 세트 · 설정)은 `EnglishPrepView` 가 그대로 맡고, 시험이 하나도 없어도 이 구역들은 선다.
 *
 * 켜진 것만 묻는다: 과제는 메뉴와 서버 스위치가 둘 다 켜졌을 때, 자료는 계정 저장소가 있을 때.
 */
import type { ReactNode } from "react";

import {
  HomeError,
  HomePanel,
  HomeResume,
  HomeTodo,
  useRecentDocuments,
  type HomeDocument,
  type HomeTodoItem,
} from "@/components/home/HomeParts";
import {
  useHomeRead,
  useKstNow,
  type HomeLoader,
  type HomeRead,
} from "@/components/home/useHomeRead";
import h from "@/components/home/Home.module.css";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import type { EnglishExam } from "@/contracts/english.contract";
import {
  homeEnglishResponseSchema,
  type HomeEnglish,
  type HomeEnglishTask,
} from "@/contracts/home.contract";
import { dayTitle, daysBetween, dueLabel, monthDay } from "@/lib/home/day";

import { examLabel } from "./englishClient";

/** 이 안에 치르는 시험을 «확인할 것»에 올린다 */
const EXAM_SOON_DAYS = 14;
const parseHome = (body: unknown) => homeEnglishResponseSchema.parse(body).data;

export type EnglishHomeProps = {
  /** 지금 이 화면이 보이는가 — 다른 메뉴에 있을 때는 묻지 않는다 */
  active: boolean;
  /** 영어 작업실의 읽기 — 로그인이 풀리면 화면을 가리고 기다린다 */
  read: HomeLoader;
  exams: EnglishExam[];
  onSelectExam: (id: string) => void;
  onOpenReading?: () => void;
  onOpenListening?: () => void;
  onOpenLibrary?: () => void;
  libraryLabel: string;
  documents: boolean;
  canOpenDocument?: (item: HomeDocument) => boolean;
  onOpenDocument?: (item: HomeDocument) => void;
};

/** 머리의 날짜와 두 열에 꽂을 구역 — 시험이 있는 화면과 없는 화면이 같은 것을 쓴다. */
export function useEnglishHome(props: EnglishHomeProps): {
  description: string;
  lead: ReactNode;
  side: ReactNode;
} {
  const now = useKstNow();
  const hasTasks = !!(props.onOpenReading || props.onOpenListening);
  const home = useHomeRead(
    props.active && hasTasks ? "/api/english/home" : null,
    parseHome,
    props.read,
  );
  const documents = useRecentDocuments(
    props.active && props.documents,
    "english",
    props.read,
  );
  const today = now?.day;

  const todo: HomeTodoItem[] = [];
  const pending = (home.data?.reading ?? []).reduce(
    (sum, task) => sum + task.pending,
    0,
  );
  if (pending && props.onOpenReading)
    todo.push({
      id: "pending",
      label: "지문 과제 판정 대기",
      detail: "학생이 쓴 답을 확인합니다",
      amount: `${pending}개`,
      onOpen: props.onOpenReading,
    });
  const unreviewed = props.exams.reduce(
    (sum, exam) => sum + Math.max(0, exam.setCount - exam.reviewedCount),
    0,
  );
  if (unreviewed && props.onOpenLibrary)
    todo.push({
      id: "sets",
      label: "검토 전 문제 세트",
      detail: "검토한 뒤 학생에게 냅니다",
      amount: `${unreviewed}개`,
      onOpen: props.onOpenLibrary,
    });
  if (today)
    for (const exam of props.exams) {
      const left = exam.examDate ? daysBetween(today, exam.examDate) : -1;
      if (left < 0 || left > EXAM_SOON_DAYS) continue;
      todo.push({
        id: exam.id,
        label: `${exam.school} ${examLabel(exam)}`,
        detail: `${dayTitle(exam.examDate!)} 시험`,
        amount: left ? `${left}일 전` : "오늘",
        onOpen: () => props.onSelectExam(exam.id),
      });
    }

  return {
    description: today ? dayTitle(today) : "\u00a0",
    lead: hasTasks && (
      <TasksPanel
        read={home}
        onOpenReading={props.onOpenReading}
        onOpenListening={props.onOpenListening}
      />
    ),
    side: (
      <>
        <HomeTodo
          items={todo}
          loading={hasTasks && !home.data && !home.failed}
          failed={hasTasks && !home.data && home.failed}
        />
        {props.documents && (
          <HomeResume
            documents={documents}
            canOpen={props.canOpenDocument ?? (() => false)}
            onOpen={(item) => props.onOpenDocument?.(item)}
            today={today}
            empty="아직 만든 자료가 없습니다."
            onAll={props.onOpenLibrary}
            allLabel={props.libraryLabel}
          />
        )}
      </>
    ),
  };
}

type Task = HomeEnglishTask & { kind: "reading" | "listening" };
const KIND_TEXT = { reading: "지문 과제", listening: "듣기 과제" } as const;

function TasksPanel({
  read,
  onOpenReading,
  onOpenListening,
}: {
  read: HomeRead<HomeEnglish>;
  onOpenReading?: () => void;
  onOpenListening?: () => void;
}) {
  const data = read.data;
  const tasks: Task[] = data
    ? [
        ...(data.reading ?? []).map((task) => ({
          ...task,
          kind: "reading" as const,
        })),
        ...(data.listening ?? []).map((task) => ({
          ...task,
          kind: "listening" as const,
        })),
      ].sort((a, b) => (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999"))
    : [];
  const open = { reading: onOpenReading, listening: onOpenListening };
  return (
    <HomePanel
      title="진행 중인 과제"
      count={data && !data.failed.length ? tasks.length : undefined}
      action={
        <>
          {onOpenReading && (
            <button type="button" className={h.quiet} onClick={onOpenReading}>
              지문 과제
            </button>
          )}
          {onOpenListening && (
            <button type="button" className={h.quiet} onClick={onOpenListening}>
              듣기 과제
            </button>
          )}
        </>
      }
    >
      {read.failed ? (
        <HomeError onRetry={read.retry}>과제를 불러오지 못했습니다.</HomeError>
      ) : !data ? (
        <WorkProgress label="과제를 불러오는 중입니다…" showElapsed={false} />
      ) : (
        <>
          {tasks.length > 0 && (
            <ul className={h.tasks}>
              {tasks.map((task) => (
                <li key={`${task.kind}:${task.id}`}>
                  <button type="button" onClick={() => open[task.kind]?.()}>
                    <span className={h.rowText}>
                      <strong>{task.title}</strong>
                      <small>
                        {KIND_TEXT[task.kind]} · {monthDay(task.startDate)}부터
                        {task.endDate ? ` ${monthDay(task.endDate)}까지` : ""}
                        {task.pending > 0 && ` · 판정 대기 ${task.pending}개`}
                      </small>
                    </span>
                    <TaskMeter task={task} today={data.today} />
                    <Icon name="chevron" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {data.failed.length > 0 ? (
            <HomeError onRetry={read.retry}>
              {data.failed.map((kind) => KIND_TEXT[kind]).join(" · ")}를
              불러오지 못했습니다.
            </HomeError>
          ) : (
            !tasks.length && (
              <p className={h.none}>진행 중인 과제가 없습니다.</p>
            )
          )}
        </>
      )}
    </HomePanel>
  );
}

/** 몇 명이 했는가 — 아직 시작하지 않았거나 오늘 풀 몫이 없으면 막대 대신 그 말을 한다. */
function TaskMeter({ task, today }: { task: Task; today: string }) {
  const due = task.endDate ? dueLabel(today, task.endDate) : "마감 없음";
  if (task.startDate > today)
    return (
      <span className={h.meter}>
        <span>{monthDay(task.startDate)}에 시작합니다</span>
      </span>
    );
  if (!task.dueToday)
    return (
      <span className={h.meter}>
        <span>
          <span>오늘은 쉬는 날</span>
          <span>{due}</span>
        </span>
      </span>
    );
  return (
    <span className={h.meter}>
      <span>
        <span>
          {task.kind === "reading" ? "제출" : "오늘 푼 학생"} {task.done}/
          {task.targets}명
        </span>
        <span>{due}</span>
      </span>
      <span className={h.bar} aria-hidden="true">
        <span
          style={{
            width: `${task.targets ? Math.min(100, (task.done / task.targets) * 100) : 0}%`,
          }}
        />
      </span>
    </span>
  );
}
