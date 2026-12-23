"use client";

/**
 * 낸 과제 한 벌 — 기간 · 규칙 · 정답 열기 · 취소와, 반별 결과(학생마다 1차 · 최고 · 최근 점수 · 응시 횟수 · 상태).
 * 차수마다의 맞은 수는 «답 보기»에 있다. 창에 돌아오면 새로 읽는다.
 */
import { useRef, useState } from "react";

import { Icon } from "../listening/practice-teacher/parts";
import s from "../listening/practice-teacher/practiceTeacher.module.css";
import {
  groupCountText,
  NO_NAME,
  periodText,
  resultGroups,
  resultSummaryText,
  rulesText,
  targetResult,
  type ReadingScore,
} from "./model";
import t from "./readingTask.module.css";
import { ResultSheetDialog } from "./ResultSheetDialog";
import {
  readingErrorText,
  ReadingRequestError,
  type ReadingTarget,
  type ReadingTaskDetail,
  type ReadingTaskSource,
} from "./source";
import { useReading } from "./useReading";

function ScoreCell({ value }: { value: ReadingScore | null }) {
  return (
    <td className={`${s.num} ${t.score}`}>
      {value ? (
        <>
          {value.score}점{value.provisional ? <small> 잠정</small> : null}
        </>
      ) : (
        "—"
      )}
    </td>
  );
}

function ResultRow({
  target,
  passMark,
  onOpen,
}: {
  target: ReadingTarget;
  passMark: number | null;
  onOpen: () => void;
}) {
  const result = targetResult(target, passMark);
  const name = target.name ?? NO_NAME;
  return (
    <tr>
      <td>
        <b>{name}</b>
      </td>
      <ScoreCell value={result.first} />
      <ScoreCell value={result.best} />
      <ScoreCell value={result.last} />
      <td className={s.num}>{result.tries}번</td>
      <td>
        <span className={t.pills}>
          {result.state ? (
            <span className={target.revokedAt ? s.pill : undefined}>
              {result.state}
            </span>
          ) : null}
          {result.pending ? (
            <span className={`${s.pill} ${s.pillAcc}`}>
              판정 대기 {result.pending}
            </span>
          ) : null}
        </span>
      </td>
      <td className={s.r}>
        <button
          type="button"
          className={`${s.btn} ${s.sm}`}
          aria-label={`${name} 답 보기`}
          onClick={onOpen}
        >
          답 보기
        </button>
      </td>
    </tr>
  );
}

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
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetButton = useRef<HTMLButtonElement>(null);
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
      // 거절(409)이면 보던 것이 낡은 것이다(그사이 취소됨 등) — 까닭은 남기고 지금 상태로 다시 읽는다
      if (e instanceof ReadingRequestError && e.status === 409)
        reading.reload();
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
            <div className={t.actions}>
              {task.rules.release === "manual" &&
              !task.releasedAt &&
              !task.cancelledAt ? (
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
                ref={sheetButton}
                type="button"
                className={s.btn}
                onClick={() => setSheetOpen(true)}
              >
                <Icon name="print" size={16} />
                반별 결과 A4
              </button>
              {task.cancelledAt ? null : (
                <button
                  type="button"
                  className={s.btn}
                  disabled={busy}
                  onClick={cancel}
                >
                  과제 취소
                </button>
              )}
            </div>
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
          <p className={`${s.summary} ${t.summary}`}>
            {resultSummaryText(task.targets)}
          </p>
          <div className={`${s.card} ${t.tableCard}`}>
            <table
              className={`${s.tb} ${s.listTable} ${t.results}`}
              aria-label="반별 결과"
            >
              <thead>
                <tr>
                  <th scope="col">학생</th>
                  <th scope="col">1차 점수</th>
                  <th scope="col">최고 점수</th>
                  <th scope="col">최근 점수</th>
                  <th scope="col">응시 횟수</th>
                  <th scope="col">상태</th>
                  <th scope="col">
                    <span className="sr-only">답 보기</span>
                  </th>
                </tr>
              </thead>
              {resultGroups(task.targets).map((group) => (
                <tbody key={group.key}>
                  <tr>
                    <th scope="rowgroup" colSpan={7} className={t.group}>
                      {group.title}{" "}
                      <small>{groupCountText(group.targets)}</small>
                    </th>
                  </tr>
                  {group.targets.map((target) => (
                    <ResultRow
                      key={target.studentId}
                      target={target}
                      passMark={task.rules.passMark}
                      onOpen={() => onOpenStudent(task, target)}
                    />
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          {sheetOpen ? (
            <ResultSheetDialog
              task={task}
              today={source.today()}
              returnFocus={sheetButton}
              onClose={() => setSheetOpen(false)}
            />
          ) : null}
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
