"use client";

/**
 * 학생 «내 학습»(원장님 2026-12-23 «내 영역별로 어떻게 되어 있고 · 와 이건 잘했네 이건 못했네 · 메타데이터별로 모아 보기»).
 *
 * 위: 숫자 넷 한 줄 → 잘하는 영역 · 더 연습할 영역 → 영역별 카드(듣기 능력 · 문제 유형 · 말의 형식 · 빠르기 · 답을 찾는 길 ·
 * 까다로운 점 · 난이도 · 소재 · 말의 쓰임). 오른쪽: 이번 달 과제 · 최근 회차(다섯 줄 — 회차가 쌓여도 길어지지 않게
 * «모두 보기»로 펼친다). 숫자는 서버 분석(`GET analysis`)과 달력(`GET calendar`) 그대로다.
 */
import { useCallback, useEffect, useState } from "react";
import type {
  PracticeAnalysisPick,
  PracticeAnalysisRound,
  PracticeStudentAnalysis,
  PracticeStudentCalendar,
} from "@/contracts/listeningPracticeHttp.contract";
import { monthTally } from "./calendarView";
import { meGrade, meRoundTitle, studyTime } from "./meView";
import m from "./ListeningMe.module.css";

export interface ListeningMeLoaders {
  analysis: () => Promise<PracticeStudentAnalysis>;
  /** 이번 달(YYYY-MM) — 과제가 없는 학생이면 null */
  calendar: (month: string) => Promise<PracticeStudentCalendar | null>;
}

type Loaded = {
  analysis: PracticeStudentAnalysis;
  calendar: PracticeStudentCalendar | null;
};

/** 처음에 펼치는 회차 줄 수 */
const ROUNDS_SHOWN = 5;

export function ListeningMe({
  loaders,
  month,
}: {
  loaders: ListeningMeLoaders;
  month: string;
}) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [allRounds, setAllRounds] = useState(false);
  const load = useCallback(async () => {
    try {
      const [analysis, calendar] = await Promise.all([
        loaders.analysis(),
        loaders.calendar(month).catch(() => null),
      ]);
      setData({ analysis, calendar });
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

  const a = data.analysis;
  const avg = a.rate ?? 0;
  const tally = data.calendar
    ? monthTally(data.calendar.days, data.calendar.today)
    : null;
  const rounds = allRounds ? a.rounds : a.rounds.slice(0, ROUNDS_SHOWN);
  return (
    <main className={m.page} data-product="english">
      <h1 className={m.srOnly}>내 학습</h1>
      <div className={m.columns}>
        <div className={m.main}>
          <dl className={m.stats} aria-label="모아 보기">
            <div>
              <dt>끝낸 문항</dt>
              <dd>
                <strong>{a.done}</strong>문항
              </dd>
            </div>
            <div>
              <dt>한 번에 맞힘</dt>
              <dd>
                {a.rate === null ? (
                  "—"
                ) : (
                  <>
                    <strong>{a.rate}</strong>%
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt>받아쓰기 평균</dt>
              <dd>
                {a.dictation === null ? (
                  "—"
                ) : (
                  <>
                    <strong>{a.dictation}</strong>점
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt>공부한 시간</dt>
              <dd>
                <strong>{studyTime(a.studyMs)}</strong>
              </dd>
            </div>
          </dl>

          {a.done === 0 ? (
            <p className={m.notice}>
              아직 끝낸 문항이 없습니다. 과제를 풀면 듣기 능력 · 문제 유형 ·
              말의 빠르기처럼 영역마다 잘하는 것과 더 연습할 것이 여기에
              모입니다.
            </p>
          ) : (
            <>
              <div className={m.picks}>
                <PickCard
                  tone="good"
                  title="잘하는 영역"
                  picks={a.strengths}
                  empty={`영역마다 ${a.minCount}문항 이상 풀면 여기에 보입니다.`}
                />
                <PickCard
                  tone="work"
                  title="더 연습할 영역"
                  picks={a.weaknesses}
                  empty={
                    a.strengths.length
                      ? "고르게 잘하고 있습니다."
                      : `영역마다 ${a.minCount}문항 이상 풀면 여기에 보입니다.`
                  }
                />
              </div>
              <section className={m.section} aria-labelledby="me-axes">
                <div className={m.sectionHead}>
                  <h2 id="me-axes">영역별</h2>
                  <p className={m.legend}>
                    막대 = 한 번에 맞힌 비율 ·{" "}
                    <span className={m.avgKey} aria-hidden="true" /> 내 평균{" "}
                    {avg}% · 흐린 줄은 {a.minCount}문항 아래
                  </p>
                </div>
                <div className={m.axes}>
                  {a.groups.map((g) => (
                    <section
                      key={g.axis}
                      className={m.axis}
                      aria-label={g.title}
                    >
                      <h3>{g.title}</h3>
                      <ul>
                        {g.rows.map((r) => {
                          const tone =
                            r.done < a.minCount
                              ? m.few
                              : (r.rate ?? 0) >= avg
                                ? m.good
                                : m.work;
                          return (
                            <li key={r.key} className={tone}>
                              <span className={m.rowLabel} title={r.label}>
                                {r.label}
                              </span>
                              <span className={m.bar} aria-hidden="true">
                                <span style={{ width: `${r.rate ?? 0}%` }} />
                                <i style={{ left: `${avg}%` }} />
                              </span>
                              <span className={m.rowRate}>
                                {r.rate === null ? "—" : `${r.rate}%`}
                              </span>
                              <span className={m.rowCount}>
                                {r.firstTry}/{r.done}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
                {a.unknown ? (
                  <p className={m.meta}>
                    분류가 아직 없는 문항 {a.unknown}개는 영역별에서 빠졌습니다.
                  </p>
                ) : null}
              </section>
            </>
          )}
        </div>

        <aside className={m.side}>
          {tally && tally.due + tally.ahead > 0 ? (
            <section className={m.section} aria-labelledby="me-month">
              <h2 id="me-month">이번 달 과제</h2>
              <div className={m.card}>
                <p className={m.monthBig}>
                  <strong>{tally.done}</strong>
                  <span> / {tally.due}일 다 함</span>
                </p>
                {tally.ahead ? (
                  <p className={m.meta}>남은 과제 날 {tally.ahead}일</p>
                ) : null}
              </div>
            </section>
          ) : null}
          <section className={m.section} aria-labelledby="me-rounds">
            <h2 id="me-rounds">최근 회차</h2>
            {a.rounds.length ? (
              <div className={m.card}>
                <ul className={m.rounds}>
                  {rounds.map((r) => (
                    <RoundRow key={r.setId} round={r} />
                  ))}
                </ul>
                {a.rounds.length > ROUNDS_SHOWN ? (
                  <button
                    type="button"
                    className={m.more}
                    aria-expanded={allRounds}
                    onClick={() => setAllRounds((v) => !v)}
                  >
                    {allRounds ? "접기" : `모두 보기 (${a.rounds.length}회차)`}
                  </button>
                ) : null}
              </div>
            ) : (
              <p className={m.notice}>아직 푼 회차가 없습니다.</p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}

function PickCard({
  tone,
  title,
  picks,
  empty,
}: {
  tone: "good" | "work";
  title: string;
  picks: PracticeAnalysisPick[];
  empty: string;
}) {
  return (
    <section
      className={`${m.pick} ${tone === "good" ? m.pickGood : m.pickWork}`}
      aria-label={title}
    >
      <h2>{title}</h2>
      {picks.length ? (
        <ol>
          {picks.map((p) => (
            <li key={`${p.axis}-${p.key}`}>
              <span className={m.pickText}>
                <b>{p.label}</b>
                <span className={m.meta}>{p.axisTitle}</span>
              </span>
              <span className={m.pickRate}>
                <strong>{p.rate}%</strong>
                <span className={m.meta}>
                  {p.done}문항 중 {p.firstTry}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={m.meta}>{empty}</p>
      )}
    </section>
  );
}

function RoundRow({ round }: { round: PracticeAnalysisRound }) {
  const pct = round.total ? Math.round((round.done / round.total) * 100) : 0;
  const rate = round.done
    ? Math.round((round.firstTry / round.done) * 100)
    : null;
  return (
    <li className={m.round}>
      <div className={m.roundHead}>
        <span className={m.roundTitle}>
          {meRoundTitle(round)}
          <span className={m.meta}> · {meGrade(round.grade)}</span>
        </span>
        <span className={m.roundCount}>
          {round.done}/{round.total}
        </span>
      </div>
      <span
        className={m.progress}
        role="img"
        aria-label={`${round.total}문항 중 ${round.done}문항 끝냄`}
      >
        <span style={{ width: `${pct}%` }} />
      </span>
      <p className={m.meta}>
        {rate === null
          ? "시작함"
          : [
              `한 번에 ${rate}%`,
              round.dictation === null ? null : `받아쓰기 ${round.dictation}점`,
            ]
              .filter(Boolean)
              .join(" · ")}
      </p>
    </li>
  );
}
