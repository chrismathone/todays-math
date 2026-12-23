"use client";

/**
 * 학생 «내 학습»(원장님 2026-12-23 «학생이 내 학습 란을 만들어서 내가 어떤 학습을 진행하고 있는지 확인»).
 * 왼쪽 회차별 기록(문항마다 칸 — 한 번에 맞힘 · 다시 해서 끝냄 · 아직) · 오른쪽 모아 보기(숫자 넷 · 이번 달 과제 · 유형별).
 * 좁은 화면은 모아 보기가 먼저. 숫자는 서버 회차 기록(`GET records`)과 달력(`GET calendar`) 그대로다.
 */
import { useCallback, useEffect, useState } from "react";
import type {
  PracticeStudentCalendar,
  PracticeStudentRecords,
} from "@/contracts/listeningPracticeHttp.contract";
import { monthTally } from "./calendarView";
import {
  meCell,
  meGrade,
  meRoundLine,
  meRoundTitle,
  meSummary,
  studyTime,
} from "./meView";
import m from "./ListeningMe.module.css";

export interface ListeningMeLoaders {
  records: () => Promise<PracticeStudentRecords>;
  /** 이번 달(YYYY-MM) — 과제가 없는 학생이면 null */
  calendar: (month: string) => Promise<PracticeStudentCalendar | null>;
}

type Loaded = {
  records: PracticeStudentRecords;
  calendar: PracticeStudentCalendar | null;
};

export function ListeningMe({
  loaders,
  month,
}: {
  loaders: ListeningMeLoaders;
  /** 이번 달 — 시험은 고정 값을 넣는다 */
  month: string;
}) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const [records, calendar] = await Promise.all([
        loaders.records(),
        loaders.calendar(month).catch(() => null),
      ]);
      setData({ records, calendar });
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "기록을 불러오지 못했습니다.",
      );
    }
  }, [loaders, month]);
  useEffect(() => {
    void Promise.resolve().then(load);
    const again = () => void load();
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, [load]);

  if (error && !data)
    return (
      <main className={m.page} data-product="english">
        <div className={m.notice} role="alert">
          <p>{error}</p>
          <button
            type="button"
            className={m.button}
            onClick={() => void load()}
          >
            다시 불러오기
          </button>
        </div>
      </main>
    );
  if (!data)
    return (
      <main className={m.page} data-product="english">
        <p role="status" className={m.notice}>
          기록을 불러오는 중입니다…
        </p>
      </main>
    );

  const sum = meSummary(data.records);
  const rounds = data.records.rounds.filter(
    (r) => r.done > 0 || r.resumeNumber !== null || r.items.length > 0,
  );
  const tally = data.calendar
    ? monthTally(data.calendar.days, data.calendar.today)
    : null;
  return (
    <main className={m.page} data-product="english">
      <h1 className={m.srOnly}>내 학습</h1>
      <div className={m.columns}>
        <section className={m.section} aria-labelledby="me-sum">
          <h2 id="me-sum">모아 보기</h2>
          <div className={m.card}>
            <dl className={m.tiles}>
              <div>
                <dt>끝낸 문항</dt>
                <dd>
                  <strong>{sum.done}</strong>문항
                </dd>
              </div>
              <div>
                <dt>한 번에 맞힘</dt>
                <dd>
                  {sum.firstTryRate === null ? (
                    "—"
                  ) : (
                    <>
                      <strong>{sum.firstTryRate}</strong>%
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>받아쓰기 평균</dt>
                <dd>
                  {sum.dictation === null ? (
                    "—"
                  ) : (
                    <>
                      <strong>{sum.dictation}</strong>점
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>공부한 시간</dt>
                <dd>
                  <strong>{studyTime(sum.studyMs)}</strong>
                </dd>
              </div>
            </dl>
            {tally && tally.due + tally.ahead > 0 ? (
              <p className={m.month}>
                이번 달 과제 날 {tally.due}일 중 <strong>{tally.done}일</strong>{" "}
                다 함{tally.ahead ? ` · 남은 과제 날 ${tally.ahead}일` : ""}
              </p>
            ) : null}
            {sum.types.length ? (
              <div className={m.types}>
                <h3>유형별 · 한 번에 맞힘</h3>
                <ul>
                  {sum.types.map((t) => (
                    <li key={t.type}>
                      <span className={m.typeName}>{t.label}</span>
                      <span className={m.bar} aria-hidden="true">
                        <span
                          style={{
                            width: `${Math.round((t.firstTry / t.done) * 100)}%`,
                          }}
                        />
                      </span>
                      <span className={m.typeNum}>
                        {t.firstTry} / {t.done}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>

        <section className={m.section} aria-labelledby="me-rounds">
          <div className={m.sectionHead}>
            <h2 id="me-rounds">회차별 기록</h2>
            <p className={m.legend} aria-hidden="true">
              <span className={`${m.key} ${m.cell_first}`} /> 한 번에 맞힘
              <span className={`${m.key} ${m.cell_retry}`} /> 다시 해서 끝냄
              <span className={`${m.key} ${m.cell_todo}`} /> 아직
            </p>
          </div>
          {rounds.length ? (
            <ul className={m.rounds}>
              {rounds.map((round) => (
                <li key={round.setId} className={m.round}>
                  <div className={m.roundHead}>
                    <p className={m.roundTitle}>
                      {meRoundTitle(round)}
                      <span className={m.meta}> · {meGrade(round.grade)}</span>
                    </p>
                    <p className={m.roundCount}>
                      <strong>{round.done}</strong> / {round.total}문항
                    </p>
                  </div>
                  <ol
                    className={m.cells}
                    aria-label={`${round.total}문항 중 ${round.done}문항 끝냄 · 한 번에 맞힘 ${round.firstTryCorrect}`}
                  >
                    {round.items.map((item) => (
                      <li
                        key={item.itemId}
                        className={m[`cell_${meCell(item)}`]}
                        title={`${item.number}번`}
                      >
                        {item.number}
                      </li>
                    ))}
                  </ol>
                  <p className={m.meta}>{meRoundLine(round)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className={m.notice}>
              아직 푼 듣기가 없습니다. 오늘 과제를 시작하면 여기에 기록이
              쌓입니다.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
