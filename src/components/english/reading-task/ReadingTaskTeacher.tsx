"use client";

/**
 * 지문 과제 — 교사 화면. 낸 과제 목록 → 과제 내기 · 과제 한 벌 → 한 학생의 답과 판정.
 * 모양은 듣기평가 연습의 교사 화면(`listening/practice-teacher/`)과 같다(기존 화면의 과목판 — 부품과 클래스를 같이 쓴다).
 * 원천(`ReadingTaskSource`)만 안다. 화면을 옮길 때마다 그 화면이 스스로 새로 읽는다.
 */
import { useState } from "react";

import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";

import s from "@/components/check-sheet/checkSheet.module.css";
import type { TaskOpen, TaskOpenRequest } from "../views";
import { periodText } from "./model";
import t from "./readingTask.module.css";
import type {
  ReadingSetOption,
  ReadingTarget,
  ReadingTaskDetail,
  ReadingTaskSource,
} from "./source";
import { StudentRecord } from "./StudentRecord";
import { SuggestionSwitch } from "./SuggestionSwitch";
import { TaskDetail } from "./TaskDetail";
import { TaskForm } from "./TaskForm";
import { useReading } from "./useReading";
import { WeeklyWrong } from "./WeeklyWrong";

type View =
  | { at: "list" }
  | { at: "form"; set?: ReadingSetOption }
  | { at: "task"; taskId: string }
  | {
      at: "student";
      task: ReadingTaskDetail;
      target: ReadingTarget;
      /** 그 학생의 주간 오답을 보는 중 — 뒤의 기록은 가려 둔다 */
      weekly?: boolean;
    };

const viewOf = (open: TaskOpen | undefined): View =>
  !open
    ? { at: "list" }
    : "form" in open
      ? { at: "form" }
      : { at: "task", taskId: open.taskId };

export function ReadingTaskTeacher({
  source,
  active = true,
  set,
  openRequest,
  onBack,
  backLabel = "내 시험지",
}: {
  source: ReadingTaskSource;
  /** 보이는 동안만 읽는다 — 다시 보이면 새로 읽는다 */
  active?: boolean;
  /** 세트 화면에서 왔다 — 목록이 아니라 그 세트가 담긴 «과제 내기»로 열고, 그 «취소»는 부른 화면으로 돌아간다 */
  set?: ReadingSetOption;
  /** 홈 «오늘 수업»에서 왔다 — 그 과제 · «과제 내기» · 목록으로 연다 */
  openRequest?: TaskOpenRequest;
  /** 부른 화면으로 — 없으면 단추가 없다 */
  onBack?: () => void;
  backLabel?: string;
}) {
  const [view, setView] = useState<View>(
    set ? { at: "form", set } : viewOf(openRequest?.open),
  );
  const [status, setStatus] = useState("");
  /** 과제를 내는 중 — 응답이 올 때까지 «과제 내기»를 나가지 못한다 */
  const [creating, setCreating] = useState(false);
  const [seenRequest, setSeenRequest] = useState(openRequest?.version);
  if (openRequest && openRequest.version !== seenRequest && !creating) {
    setSeenRequest(openRequest.version);
    // 쓰던 «과제 내기»를 다시 부르면 쓰던 그대로 둔다
    if (!(view.at === "form" && viewOf(openRequest.open).at === "form"))
      setView(viewOf(openRequest.open));
    setStatus("");
  }
  const go = (next: View, message = "") => {
    setView(next);
    setStatus(message);
  };

  return (
    <div className={`${s.root} ${t.frame}`}>
      <WorkspacePageHeader
        title="지문 과제"
        description="문제 세트를 반에 과제로 내고, 학생의 답을 보고 판정합니다."
      >
        {onBack ? (
          <button
            type="button"
            className={s.btn}
            disabled={creating}
            onClick={onBack}
          >
            {backLabel}
          </button>
        ) : null}
      </WorkspacePageHeader>
      {status ? (
        <p role="status" className={s.status}>
          {status}
        </p>
      ) : null}
      {view.at === "list" ? (
        <TaskList
          source={source}
          active={active}
          onNew={() => go({ at: "form" })}
          onOpen={(taskId) => go({ at: "task", taskId })}
        />
      ) : view.at === "form" ? (
        <TaskForm
          source={source}
          set={view.set}
          busy={creating}
          onBusy={setCreating}
          onBack={() => go({ at: "list" })}
          onCancel={view.set && onBack}
          onCreated={(task, created) =>
            go(
              { at: "list" },
              `${created ? "과제를 냈습니다." : "이미 낸 과제입니다."} 학생 ${
                task.targets.length
              }명 · ${task.snapshot.sets.reduce(
                (sum, set) => sum + set.questions.length,
                0,
              )}문항.`,
            )
          }
        />
      ) : view.at === "task" ? (
        <TaskDetail
          source={source}
          taskId={view.taskId}
          active={active}
          onBack={() => go({ at: "list" })}
          onOpenStudent={(task, target) => go({ at: "student", task, target })}
        />
      ) : (
        <>
          {/* 주간 오답을 보고 와도 고르던 판정이 남게 기록은 걷지 않고 가리기만 한다 */}
          <div hidden={view.weekly}>
            <StudentRecord
              source={source}
              task={view.task}
              target={view.target}
              onBack={() => go({ at: "task", taskId: view.task.id })}
              onWeekly={() => go({ ...view, weekly: true })}
            />
          </div>
          {view.weekly ? (
            <WeeklyWrong
              source={source}
              target={view.target}
              active={active}
              onBack={() => go({ ...view, weekly: false })}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

function TaskList({
  source,
  active,
  onNew,
  onOpen,
}: {
  source: ReadingTaskSource;
  active: boolean;
  onNew: () => void;
  onOpen: (taskId: string) => void;
}) {
  const tasks = useReading("tasks", (signal) => source.tasks(signal), {
    active,
    live: true,
  });
  return (
    <>
      <div className={s.listHead}>
        <h2>낸 과제{tasks.value ? ` ${tasks.value.length}개` : ""}</h2>
        <button type="button" className={`${s.btn} ${s.pri}`} onClick={onNew}>
          과제 내기
        </button>
      </div>
      {tasks.error ? (
        <p role="alert" className={s.error}>
          {tasks.error}
        </p>
      ) : null}
      {tasks.value?.length ? (
        <div className={`${s.card} ${t.tableCard}`}>
          <table className={`${s.tb} ${s.listTable}`} aria-label="낸 과제">
            <thead>
              <tr>
                <th>과제</th>
                <th>기간</th>
                <th>문항</th>
                <th>제출</th>
                <th>상태</th>
                <th>
                  <span className="sr-only">열기</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {tasks.value.map((task) => (
                <tr key={task.id}>
                  <td>
                    <b>{task.title}</b>
                  </td>
                  <td className={s.num}>{periodText(task)}</td>
                  <td className={s.num}>{task.total}문항</td>
                  <td className={s.num}>
                    {task.submitted} / {task.targets}명
                  </td>
                  <td>
                    <span className={t.pills}>
                      {task.pending ? (
                        <span className={`${s.pill} ${s.pillAcc}`}>
                          판정 대기 {task.pending}
                        </span>
                      ) : null}
                      {task.cancelledAt ? (
                        <span className={s.pill}>취소됨</span>
                      ) : null}
                      {task.releasedAt ? (
                        <span className={s.pill}>정답 열림</span>
                      ) : null}
                    </span>
                  </td>
                  <td className={s.r}>
                    <button
                      type="button"
                      className={`${s.btn} ${s.sm}`}
                      aria-label={`${task.title} 열기`}
                      onClick={() => onOpen(task.id)}
                    >
                      열기
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tasks.value ? (
        <p className={s.note}>낸 과제가 없습니다. «과제 내기»를 누르세요.</p>
      ) : tasks.error ? (
        <button type="button" className={s.btn} onClick={tasks.reload}>
          다시 읽기
        </button>
      ) : (
        <p className={s.loading}>과제를 읽는 중입니다.</p>
      )}
      <SuggestionSwitch source={source} active={active} />
    </>
  );
}
