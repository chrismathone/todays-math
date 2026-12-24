"use client";

/**
 * 한 학생의 답과 판정 — 문항마다 학생 답과 정답(얼린 묶음)을 나란히 두고, 고른 판정을 한 번에 저장한다.
 *
 * 판정은 서버에서 **가장 최근에 제출한 차수**에 적히고, 보이는 답도 제출한 차수의 것이다(푸는 중인 차수의 답은 서버가 주지 않는다).
 * 학생이 그 문항을 다시 푸는 중이면 «n차 푸는 중»만 덧붙인다 — 그 차수를 제출하면 새 답으로 다시 채점된다.
 * 보던 답이 말없이 바뀌지 않게 창에 돌아와도 저절로 다시 읽지 않는다. 바뀌었으면 저장이 409 로 알려 준다.
 * 고른 판정은 보고 고른 답에 묶여 있다(`keptPicks`) — 기록이 어느 길로 새로 들어오든(더 열기 · 빼기 · 다시 읽기 · 409 뒤)
 * 답이나 판정이 바뀐 문항에 고른 것은 버려지고, 한 줄로 알린다.
 */
import { useState } from "react";

import { ENGLISH_READING_GRANT_MAX } from "@/contracts/englishReading.contract";

import { Icon, Seg, Stepper } from "../listening/practice-teacher/parts";
import s from "@/components/check-sheet/checkSheet.module.css";
import {
  answerText,
  attemptText,
  grantLeft,
  JUDGE_TEXT,
  keptPicks,
  keyText,
  leaveSummary,
  NO_NAME,
  openOrdinal,
  pickOf,
  VERDICT_TEXT,
  wrongsLeftOut,
  type ReadingPick,
} from "./model";
import t from "./readingTask.module.css";
import {
  ReadingRequestError,
  readingErrorText,
  type ReadingRecordQuestion,
  type ReadingRecordSuggestion,
  type ReadingStudentRecord,
  type ReadingTarget,
  type ReadingTaskDetail,
  type ReadingTaskSource,
} from "./source";
import {
  roundText,
  seenSuggestions,
  suggestedPicks,
  suggestionReason,
  suggestionTitle,
  unsuggested,
} from "./suggestionModel";
import { useReading } from "./useReading";

const VERDICT_OPTIONS = [
  ["correct", "정답"],
  ["wrong", "오답"],
] as const;

export function StudentRecord({
  source,
  task,
  target,
  onBack,
  onWeekly,
}: {
  source: ReadingTaskSource;
  task: ReadingTaskDetail;
  target: ReadingTarget;
  onBack: () => void;
  /** 이 학생의 주간 오답으로 */
  onWeekly: () => void;
}) {
  const { studentId } = target;
  const reading = useReading(`${task.id}|${studentId}`, (signal) =>
    source.record(task.id, studentId, signal),
  );
  const [picks, setPicks] = useState<Record<string, ReadingPick>>({});
  const [chosen, setChosen] = useState(1);
  const [busy, setBusy] = useState(false);
  /** AI 제안을 받는 중 — 몇 분이 걸릴 수 있어 `busy` 와 따로 둔다. 그동안에도 판정을 저장할 수 있다 */
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  /** 이 화면을 연 뒤에 취소된 과제 — `task` 는 화면을 열 때의 것이다 */
  const [cancelled, setCancelled] = useState(Boolean(task.cancelledAt));
  const record = reading.value;
  const { verdicts, dropped } = keptPicks(picks, record);
  const picked = Object.keys(verdicts).length;
  const leftOut =
    record && !cancelled ? wrongsLeftOut(task, record, source.today()) : 0;
  /** 한 번에 더 열 수 있는 횟수 — 남은 것이 적으면 그만큼까지만 고른다 */
  const most = record
    ? Math.min(ENGLISH_READING_GRANT_MAX, grantLeft(record))
    : 0;
  const count = Math.min(chosen, most);
  // 취소한 과제 · 뺀 학생의 점수는 아무 데도 안 쓰인다 — 서버도 거절한다
  const askable =
    record && !record.revokedAt && !cancelled ? unsuggested(record).length : 0;
  const suggested = record ? suggestedPicks(record, verdicts) : [];
  const leaves = record ? leaveSummary(record.attempts) : null;
  /** 제안이 보이는 표는 판정 칸을 넓힌다 */
  const wide = Object.keys(record?.suggestions ?? {}).length > 0;

  /** 바꾸고 돌려받은 기록을 그 자리에 놓는다. 거절(409)이면 보던 것이 낡은 것이다 — 다시 읽어 지금 것을 보이고 까닭을 적는다 */
  async function change(
    run: () => Promise<ReadingStudentRecord>,
    done: string,
    {
      conflict,
      onDone,
    }: {
      /** 다시 읽은 뒤의 말(`CONFLICT`) — 다른 까닭의 거절은 서버의 말을 그대로 쓴다 */
      conflict?: (now: ReadingStudentRecord) => string;
      onDone?: () => void;
    } = {},
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      reading.put(await run());
      onDone?.();
      setStatus(done);
    } catch (e) {
      const refused =
        e instanceof ReadingRequestError && e.status === 409 ? e.code : null;
      const now = refused
        ? await source.record(task.id, studentId).catch(() => null)
        : null;
      if (now) reading.put(now);
      if (refused === "CANCELLED") setCancelled(true);
      setError(
        refused === "CONFLICT" && now && conflict
          ? conflict(now)
          : readingErrorText(e),
      );
    } finally {
      setBusy(false);
    }
  }
  const judge = (now: ReadingStudentRecord) =>
    change(
      () =>
        source.judge(task.id, studentId, {
          attempt: now.attempt!,
          revision: now.revision!,
          verdicts,
          ...seenSuggestions(now, verdicts),
        }),
      `판정 ${picked}개를 저장했습니다.`,
      {
        conflict: () =>
          "그사이 기록이 바뀌어 다시 읽었습니다. 고른 판정을 확인하고 다시 저장해 주세요.",
        onDone: () => setPicks({}),
      },
    );
  /** AI 제안을 받는다 — 끝나든 끊기든 기록을 다시 읽는다. 응답을 잃어도 그사이 적힌 제안은 남아 있다 */
  async function suggest() {
    setAsking(true);
    setError("");
    setStatus("");
    try {
      setStatus(roundText(await source.suggest(task.id, studentId)));
    } catch (e) {
      if (e instanceof ReadingRequestError && e.code === "CANCELLED")
        setCancelled(true);
      setError(readingErrorText(e));
    } finally {
      setAsking(false);
      reading.reload();
    }
  }
  /** 정답 · 오답 제안대로 고른다 — 고르기만 하고 저장은 «판정 저장»이다. 이미 고른 문항은 그대로 둔다 */
  const takeSuggested = () =>
    setPicks((before) => ({
      ...before,
      ...Object.fromEntries(
        suggested.map(([row, verdict]) => [row.id, pickOf(row, verdict)]),
      ),
    }));
  const limitOf = (now: ReadingStudentRecord) =>
    task.rules.maxAttempts + now.extraAttempts;
  const grant = (now: ReadingStudentRecord) =>
    change(
      () =>
        source.grant(task.id, studentId, { from: now.extraAttempts, count }),
      `응시 횟수를 ${count}번 더 열었습니다.`,
      {
        conflict: (fresh) =>
          `그사이 응시 횟수가 바뀌었습니다. 지금은 모두 ${limitOf(fresh)}번까지입니다. 더 열려면 다시 눌러 주세요.`,
      },
    );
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
  /** 고르거나, 같은 것을 한 번 더 누르면 물린다 — 답이 바뀐 뒤의 누름은 새로 고르는 것이다 */
  const toggle = (row: ReadingRecordQuestion, verdict: "correct" | "wrong") =>
    setPicks(({ [row.id]: before, ...rest }) => {
      const pick = pickOf(row, verdict);
      return before?.verdict === verdict && before.seen === pick.seen
        ? rest
        : { ...rest, [row.id]: pick };
    });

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
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onWeekly}>
          주간 오답
        </button>
        {record && !record.revokedAt && !cancelled ? (
          <div className={t.actions}>
            {most ? (
              <>
                <Stepper
                  label="더 열 횟수"
                  value={count}
                  unit="번"
                  min={1}
                  max={most}
                  onChange={setChosen}
                />
                <button
                  type="button"
                  className={s.btn}
                  disabled={busy}
                  onClick={() => void grant(record)}
                >
                  응시 횟수 더 열기
                </button>
              </>
            ) : (
              <span className={s.note}>
                응시 횟수를 더 열 수 있는 만큼 모두 열었습니다.
              </span>
            )}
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
      {dropped ? (
        <p role="status" className={s.note} style={{ marginBottom: 14 }}>
          답이나 판정이 바뀐 문항 {dropped}개는 고른 판정을 비웠습니다. 확인하고
          다시 골라 주세요.
        </p>
      ) : null}
      {record ? (
        <>
          <ul className={t.facts} aria-label="응시">
            {record.attempts.map((attempt) => (
              <li key={attempt.ordinal}>{attemptText(attempt)}</li>
            ))}
            <li>
              응시 {record.attempts.length}번 · 모두 {limitOf(record)}번까지
            </li>
          </ul>
          {leaves ? (
            <details className={t.leaves}>
              <summary>{leaves.title}</summary>
              <ul>
                {leaves.lines.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
              <p>
                «화면을 벗어남»은 창을 닫거나 다른 탭 · 앱으로 옮기거나 화면이
                꺼진 것입니다. 5초 안에 돌아온 것은 세지 않습니다.
              </p>
            </details>
          ) : null}
          {leftOut ? (
            <p className={s.note} style={{ marginBottom: 16 }}>
              마지막 응시에 나오지 않은 오답이 {leftOut}개 있습니다. 응시 횟수를
              더 열면 다시 풀 수 있습니다.
            </p>
          ) : null}
          {record.revision === null ? (
            <p className={s.note} style={{ marginBottom: 16 }}>
              아직 제출한 답이 없습니다. 제출한 뒤에 판정할 수 있습니다.
            </p>
          ) : null}
          {askable || suggested.length ? (
            <div className={t.suggestBar}>
              {askable ? (
                <button
                  type="button"
                  className={s.btn}
                  disabled={asking}
                  onClick={() => void suggest()}
                >
                  {asking ? "AI 제안 받는 중" : "AI 제안 받기"}
                </button>
              ) : null}
              {suggested.length ? (
                <button
                  type="button"
                  className={s.btn}
                  disabled={busy}
                  onClick={takeSuggested}
                >
                  제안대로 고르기
                </button>
              ) : null}
              <span className={s.mut}>
                AI 제안은 점수에 들어가지 않습니다. 판정을 골라 저장해야
                반영됩니다.
              </span>
            </div>
          ) : null}
          {task.snapshot.sets.map((set) => (
            <section
              key={set.id}
              className={`${s.card} ${t.setCard} ${t.tableCard}`}
            >
              <h3>{set.title}</h3>
              <table
                className={wide ? `${s.tb} ${t.suggested}` : s.tb}
                aria-label={set.title}
              >
                <colgroup>
                  <col style={{ width: 56 }} />
                  <col style={{ width: 116 }} />
                  <col />
                  <col />
                  <col style={{ width: wide ? 240 : 128 }} />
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
                        <td>
                          {question.type}
                          {/* 학생 화면은 푸는 차례로 번호를 매긴다 — 학생이 말하는 번호를 여기서 찾는다 */}
                          {row.shownAs !== null &&
                          row.shownAs !== question.number ? (
                            <small className={t.shownAs}>
                              학생 화면 {row.shownAs}번
                            </small>
                          ) : null}
                        </td>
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
                        <VerdictCell
                          row={row}
                          suggestion={record.suggestions?.[row.id]}
                        />
                        {record.revision === null ? null : (
                          <td className={t.judge}>
                            {row.askedIn !== null ? (
                              <Seg
                                label={`${set.title} ${question.number}번 판정`}
                                value={verdicts[question.id] ?? null}
                                options={VERDICT_OPTIONS}
                                disabled={busy}
                                onChange={(verdict) => toggle(row, verdict)}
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
                onClick={() => void judge(record)}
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

function VerdictCell({
  row,
  suggestion,
}: {
  row: ReadingRecordQuestion;
  suggestion?: ReadingRecordSuggestion;
}) {
  if (!row.verdict) return <td>—</td>;
  return (
    <td className={t.verdict} data-verdict={row.verdict}>
      <b>{VERDICT_TEXT[row.verdict]}</b>
      {row.verdict !== "pending" && row.by ? (
        <small>{JUDGE_TEXT[row.by]}</small>
      ) : null}
      {suggestion ? (
        <span className={t.suggestion}>
          {suggestionTitle(suggestion)}
          <small>{suggestionReason(suggestion)}</small>
        </span>
      ) : null}
    </td>
  );
}
