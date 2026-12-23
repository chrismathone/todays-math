"use client";

/**
 * 한 학생의 답과 판정 — 문항마다 학생 답과 정답(얼린 묶음)을 나란히 두고, 고른 판정을 한 번에 저장한다.
 *
 * 판정은 서버에서 **가장 최근에 제출한 차수**에 적히고, 보이는 답도 제출한 차수의 것이다(푸는 중인 차수의 답은 서버가 주지 않는다).
 * 학생이 그 문항을 다시 푸는 중이면 «n차 푸는 중»만 덧붙인다 — 그 차수를 제출하면 새 답으로 다시 채점된다.
 * 고르던 판정을 잃지 않게 창에 돌아와도 저절로 다시 읽지 않는다. 바뀌었으면 저장이 409 로 알려 준다.
 */
import { useState } from "react";

import { Icon, Seg, Stepper } from "../listening/practice-teacher/parts";
import s from "../listening/practice-teacher/practiceTeacher.module.css";
import {
  answerText,
  attemptText,
  JUDGE_TEXT,
  keyText,
  NO_NAME,
  openOrdinal,
  VERDICT_TEXT,
} from "./model";
import t from "./readingTask.module.css";
import {
  ReadingRequestError,
  readingErrorText,
  type ReadingRecordQuestion,
  type ReadingStudentRecord,
  type ReadingTarget,
  type ReadingTaskDetail,
  type ReadingTaskSource,
} from "./source";
import { useReading } from "./useReading";

type Picks = Record<string, "correct" | "wrong">;

const VERDICT_OPTIONS = [
  ["correct", "정답"],
  ["wrong", "오답"],
] as const;

/**
 * 다시 읽은 뒤에도 그대로인 문항에 고른 것만 남긴다. 판 번호는 학생이 해설을 열어 보기만 해도 오르므로 다 비우면 억울하고,
 * 답이나 판정이 바뀐 문항에 고른 것을 남기면 못 본 답을 판정하게 된다.
 */
function stillValid(
  picks: Picks,
  before: ReadingStudentRecord | null,
  after: ReadingStudentRecord,
): Picks {
  const seen = (record: ReadingStudentRecord | null, id: string) => {
    const row = record?.questions.find((question) => question.id === id);
    return row && [row.askedIn, row.answer, row.verdict, row.by].join("|");
  };
  return Object.fromEntries(
    Object.entries(picks).filter(
      ([id]) => seen(before, id) === seen(after, id),
    ),
  );
}

export function StudentRecord({
  source,
  task,
  target,
  onBack,
}: {
  source: ReadingTaskSource;
  task: ReadingTaskDetail;
  target: ReadingTarget;
  onBack: () => void;
}) {
  const { studentId } = target;
  const reading = useReading(`${task.id}|${studentId}`, (signal) =>
    source.record(task.id, studentId, signal),
  );
  const [picks, setPicks] = useState<Picks>({});
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const record = reading.value;
  const picked = Object.keys(picks).length;

  /** 바꾸고 돌려받은 기록을 그 자리에 놓는다 */
  async function change(
    run: () => Promise<ReadingStudentRecord>,
    done: string,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      reading.put(await run());
      setStatus(done);
      return true;
    } catch (e) {
      if (e instanceof ReadingRequestError && e.status === 409) {
        await source.record(task.id, studentId).then(
          (value) => {
            setPicks((now) => stillValid(now, record, value));
            reading.put(value);
            setError(
              "그사이 기록이 바뀌어 다시 읽었습니다. 고른 판정을 확인하고 다시 저장해 주세요.",
            );
          },
          (failed: unknown) => setError(readingErrorText(failed)),
        );
      } else setError(readingErrorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function judge(revision: number) {
    if (
      await change(
        () =>
          source.judge(task.id, studentId, {
            attempt: record!.attempt!,
            revision,
            verdicts: picks,
          }),
        `판정 ${picked}개를 저장했습니다.`,
      )
    )
      setPicks({});
  }
  function revoke() {
    if (
      window.confirm(
        "이 학생을 과제에서 뺄까요? 학생 화면에서 과제가 사라지고 이미 푼 기록은 보존됩니다.",
      )
    )
      void change(
        () => source.revoke(task.id, studentId),
        "과제 대상에서 뺐습니다.",
      );
  }
  const toggle = (id: string, verdict: "correct" | "wrong") =>
    setPicks(({ [id]: now, ...rest }) =>
      now === verdict ? rest : { ...rest, [id]: verdict },
    );

  return (
    <>
      <div className={t.head}>
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          {task.title}
        </button>
        <h2>{target.name ?? NO_NAME}</h2>
        <span className={t.pills}>
          {target.className ? (
            <span className={s.pill}>{target.className}</span>
          ) : null}
          {record?.revokedAt ? <span className={s.pill}>뺌</span> : null}
        </span>
        {record && !record.revokedAt && !task.cancelledAt ? (
          <div className={t.actions}>
            <Stepper
              label="더 열 횟수"
              value={count}
              unit="번"
              min={1}
              max={5}
              onChange={setCount}
            />
            <button
              type="button"
              className={s.btn}
              disabled={busy}
              onClick={() =>
                void change(
                  () =>
                    source.grant(task.id, studentId, {
                      from: record.extraAttempts,
                      count,
                    }),
                  `응시 횟수를 ${count}번 더 열었습니다.`,
                )
              }
            >
              응시 횟수 더 열기
            </button>
            <button
              type="button"
              className={s.btn}
              disabled={busy}
              onClick={revoke}
            >
              대상에서 빼기
            </button>
          </div>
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
      {record ? (
        <>
          <ul className={t.facts} aria-label="응시">
            {record.attempts.map((attempt) => (
              <li key={attempt.ordinal}>{attemptText(attempt)}</li>
            ))}
            <li>
              응시 {record.attempts.length}번 · 모두{" "}
              {task.rules.maxAttempts + record.extraAttempts}번까지
            </li>
          </ul>
          {record.revision === null ? (
            <p className={s.note} style={{ marginBottom: 16 }}>
              아직 제출한 답이 없습니다. 제출한 뒤에 판정할 수 있습니다.
            </p>
          ) : null}
          {task.snapshot.sets.map((set) => (
            <section
              key={set.id}
              className={`${s.card} ${t.setCard} ${t.tableCard}`}
            >
              <h3>{set.title}</h3>
              <table className={s.tb} aria-label={set.title}>
                <colgroup>
                  <col style={{ width: 56 }} />
                  <col style={{ width: 96 }} />
                  <col />
                  <col />
                  <col style={{ width: 128 }} />
                  {record.revision === null ? null : (
                    <col style={{ width: 156 }} />
                  )}
                </colgroup>
                <thead>
                  <tr>
                    <th>번호</th>
                    <th>유형</th>
                    <th>학생 답</th>
                    <th>정답</th>
                    <th>판정</th>
                    {record.revision === null ? null : <th>판정 고르기</th>}
                  </tr>
                </thead>
                <tbody>
                  {set.questions.map((question) => {
                    const row = record.questions.find(
                      (entry) => entry.id === question.id,
                    );
                    if (!row) return null;
                    const solving = openOrdinal(record, row);
                    return (
                      <tr key={question.id}>
                        <td className={s.num}>{question.number}</td>
                        <td>{question.type}</td>
                        <td className={t.answer}>
                          {/* 앱 글꼴의 원문자는 글자보다 작다 — 편집 화면과 같은 값으로 키운다 */}
                          {/^[①-⑳]$/.test(answerText(row)) ? (
                            <span className={t.circled}>{answerText(row)}</span>
                          ) : (
                            answerText(row)
                          )}
                          {solving === null ? null : (
                            <small>{solving}차 푸는 중</small>
                          )}
                        </td>
                        <td className={t.answer}>
                          {question.key.kind === "choice" ? (
                            <span className={t.circled}>
                              {keyText(question.key)}
                            </span>
                          ) : (
                            keyText(question.key)
                          )}
                        </td>
                        <VerdictCell row={row} />
                        {record.revision === null ? null : (
                          <td className={t.judge}>
                            {row.askedIn !== null ? (
                              <Seg
                                label={`${set.title} ${question.number}번 판정`}
                                value={picks[question.id] ?? null}
                                options={VERDICT_OPTIONS}
                                disabled={busy}
                                onChange={(verdict) =>
                                  toggle(question.id, verdict)
                                }
                              />
                            ) : (
                              <span className={s.mut}>제출한 뒤에 판정</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          ))}
          {record.revision === null ? null : (
            <div className={t.saveBar}>
              <span className={s.mut}>
                {picked
                  ? `고른 판정 ${picked}개`
                  : "고칠 문항에 정답이나 오답을 고르세요."}
              </span>
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                disabled={!picked || busy}
                onClick={() => void judge(record.revision!)}
              >
                판정 저장
              </button>
            </div>
          )}
        </>
      ) : reading.error ? (
        <button type="button" className={s.btn} onClick={reading.reload}>
          다시 읽기
        </button>
      ) : (
        <p className={s.loading}>답을 읽는 중입니다.</p>
      )}
    </>
  );
}

function VerdictCell({ row }: { row: ReadingRecordQuestion }) {
  if (!row.verdict) return <td>—</td>;
  return (
    <td className={t.verdict} data-verdict={row.verdict}>
      <b>{VERDICT_TEXT[row.verdict]}</b>
      {row.verdict !== "pending" && row.by ? (
        <small>{JUDGE_TEXT[row.by]}</small>
      ) : null}
    </td>
  );
}
