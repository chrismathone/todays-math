"use client";

/** 낸 과제 한 벌 — 기간 · 규칙 · 정답 열기 · 취소와, 받는 학생마다의 차수 점수. 창에 돌아오면 새로 읽는다. */
import { useState } from "react";

import { Icon } from "../listening/practice-teacher/parts";
import s from "../listening/practice-teacher/practiceTeacher.module.css";
import {
  attemptText,
  NO_NAME,
  periodText,
  rulesText,
  targetState,
} from "./model";
import t from "./readingTask.module.css";
import {
  readingErrorText,
  type ReadingTarget,
  type ReadingTaskDetail,
  type ReadingTaskSource,
} from "./source";
import { useReading } from "./useReading";

/** 반 이름 · 학생 이름 차례 — 뺀 학생은 맨 뒤 */
const inOrder = (targets: readonly ReadingTarget[]) =>
  [...targets].sort(
    (a, b) =>
      Number(!!a.revokedAt) - Number(!!b.revokedAt) ||
      (a.className ?? "힣").localeCompare(b.className ?? "힣", "ko") ||
      (a.name ?? "힣").localeCompare(b.name ?? "힣", "ko"),
  );

export function TaskDetail({
  source,
  taskId,
  active,
  onBack,
  onOpenStudent,
}: {
  source: ReadingTaskSource;
  taskId: string;
  active: boolean;
  onBack: () => void;
  onOpenStudent: (task: ReadingTaskDetail, target: ReadingTarget) => void;
}) {
  const reading = useReading(taskId, (signal) => source.task(taskId, signal), {
    active,
    live: true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const task = reading.value;

  async function change(
    run: () => Promise<ReadingTaskDetail>,
    done: string,
  ): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      reading.put(await run());
      setStatus(done);
    } catch (e) {
      setError(readingErrorText(e));
    } finally {
      setBusy(false);
    }
  }
  function cancel() {
    if (
      window.confirm(
        "이 과제를 취소할까요? 학생 화면에서 과제가 사라지고 이미 푼 기록은 보존됩니다.",
      )
    )
      void change(() => source.cancel(taskId), "과제를 취소했습니다.");
  }

  return (
    <>
      <div className={t.head}>
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          지문 과제
        </button>
        {task ? (
          <>
            <h2>{task.title}</h2>
            <span className={t.pills}>
              {task.cancelledAt ? <span className={s.pill}>취소됨</span> : null}
              {task.releasedAt ? (
                <span className={s.pill}>정답 열림</span>
              ) : null}
            </span>
            {task.cancelledAt ? null : (
              <div className={t.actions}>
                {task.rules.release === "manual" && !task.releasedAt ? (
                  <button
                    type="button"
                    className={`${s.btn} ${s.pri}`}
                    disabled={busy}
                    onClick={() =>
                      void change(
                        () => source.release(taskId),
                        "정답과 해설을 열었습니다.",
                      )
                    }
                  >
                    정답 · 해설 열기
                  </button>
                ) : null}
                <button
                  type="button"
                  className={s.btn}
                  disabled={busy}
                  onClick={cancel}
                >
                  과제 취소
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
      {error || reading.error ? (
        <p role="alert" className={s.error}>
          {error || reading.error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className={s.status}>
          {status}
        </p>
      ) : null}
      {task ? (
        <>
          <ul className={t.facts} aria-label="과제 규칙">
            {[periodText(task), ...rulesText(task.rules)].map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <div className={`${s.card} ${t.tableCard}`}>
            <table className={`${s.tb} ${s.listTable}`} aria-label="받는 학생">
              <thead>
                <tr>
                  <th>학생</th>
                  <th>반</th>
                  <th>상태</th>
                  <th>응시</th>
                  <th>
                    <span className="sr-only">답 보기</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {inOrder(task.targets).map((target) => (
                  <tr key={target.studentId}>
                    <td>
                      <b>{target.name ?? NO_NAME}</b>
                    </td>
                    <td>{target.className ?? "—"}</td>
                    <td>
                      <span className={t.pills}>
                        <span>{targetState(target)}</span>
                        {target.revokedAt ? (
                          <span className={s.pill}>뺌</span>
                        ) : null}
                      </span>
                    </td>
                    <td className={s.num}>
                      {target.attempts.length
                        ? target.attempts.map((attempt) => (
                            <div key={attempt.ordinal}>
                              {attemptText(attempt)}
                            </div>
                          ))
                        : "—"}
                    </td>
                    <td className={s.r}>
                      <button
                        type="button"
                        className={`${s.btn} ${s.sm}`}
                        aria-label={`${target.name ?? NO_NAME} 답 보기`}
                        onClick={() => onOpenStudent(task, target)}
                      >
                        답 보기
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : reading.error ? (
        <button type="button" className={s.btn} onClick={reading.reload}>
          다시 읽기
        </button>
      ) : (
        <p className={s.loading}>과제를 읽는 중입니다.</p>
      )}
    </>
  );
}
