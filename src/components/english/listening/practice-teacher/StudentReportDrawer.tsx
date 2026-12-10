"use client";

/**
 * 학생 리포트 옆 창(final-4 · 620px). 기본 기간은 지난달(원장님 2026-12-11) — 기간 칸을 바꾸면 A4 도 그 기간.
 * 숫자 넷(첫 칸 «한 번에 맞힘»이 대표) · 회차별 · 유형별(낮음 = 전체보다 10 이상 낮음, 적힌 숫자끼리) · 받아쓰기 점수 ·
 * 실전 모드 · 가장 많이 다시 들은 문장(그 문장만 재생) · A4 에 넣을 한마디(저장하지 않는다 — 이 화면을 닫으면 사라진다).
 */
import { useEffect, useRef, useState } from "react";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  KIND_LONG,
  defaultPeriod,
  kindsFlow,
  md,
  periodOptions,
  typeLabel,
  typeLines,
} from "./model";
import { Icon, useLoaded } from "./parts";
import { ReportPaper, reportNumbers, reportRounds } from "./ReportPaper";
import {
  type HomeworkSummary,
  type PreviewSet,
  type StudentReport,
  type TeacherPracticeSource,
} from "./source";
import s from "./practiceTeacher.module.css";

export function StudentReportDrawer({
  source,
  student,
  className,
  homeworks,
  sets,
  today,
  earliest,
  note,
  onNote,
  onPrint,
  onClose,
}: {
  source: TeacherPracticeSource;
  student: { id: string; name: string };
  className: string;
  homeworks: readonly HomeworkSummary[];
  sets: readonly CatalogSetSummary[];
  today: string;
  /** 가장 이른 숙제 시작일 — 기간 고르기의 끝 */
  earliest: string | null;
  note: string;
  onNote: (note: string) => void;
  onPrint: (paper: React.ReactNode) => void;
  onClose: () => void;
}) {
  const options = periodOptions(today, earliest);
  const [month, setMonth] = useState(defaultPeriod(options).month);
  const period = options.find((o) => o.month === month)!;
  const reportQ = useLoaded(
    `${student.id}|${period.from}|${period.to}`,
    (signal) =>
      source.report(student.id, { from: period.from, to: period.to }, signal),
  );
  const report = reportQ.value;
  const [playError, setPlayError] = useState("");
  const error = reportQ.error || playError;
  const closeRef = useRef<HTMLButtonElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const full = useRef(new Map<string, Promise<PreviewSet>>());
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);
  async function play(r: StudentReport["replayed"][number]) {
    const el = audio.current;
    const key = `${r.itemId}:${r.sentence}`;
    if (!el || !r.setId) return;
    if (playing === key) {
      el.pause();
      setPlaying(null);
      return;
    }
    if (!full.current.has(r.setId))
      full.current.set(r.setId, source.previewSet(r.setId));
    try {
      const set = await full.current.get(r.setId)!;
      const item = set.set.items.find((i) => i.itemId === r.itemId);
      const sentence = item?.sentences.find((x) => x.index === r.sentence);
      const url = item ? source.audioUrl(r.setId, item.audio.assetId) : "";
      if (!item || !sentence || !url) {
        setPlayError("이 문장의 음원이 없습니다.");
        return;
      }
      if (el.getAttribute("src") !== url) el.src = url;
      el.currentTime = sentence.startMs / 1000;
      el.dataset.end = String(sentence.endMs / 1000);
      setPlaying(key);
      await el.play();
    } catch {
      setPlaying(null);
      setPlayError("음원을 재생하지 못했습니다.");
    }
  }

  const nums = report ? reportNumbers(report) : [];
  const rounds = report ? reportRounds(report, sets) : [];
  const types = report ? typeLines(report) : null;
  const passMark =
    report?.homeworks.find((h) => h.dictationScope !== "none")?.passMark ?? 70;
  const exams = report
    ? [...report.exams].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    : [];
  const kstDay = (iso: string) =>
    new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10);

  return (
    <>
      <div className={s.veil} aria-hidden="true" />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`${student.name} 리포트`}
        className={s.drawer}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <header>
          <h2>
            {student.name}
            <span>{className}</span>
          </h2>
          <div className={s.drawerTools}>
            <select
              aria-label="기간"
              className={`${s.select} ${s.selSm} ${s.periodSel}`}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {options.map((o) => (
                <option key={o.month} value={o.month}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`${s.btn} ${s.sm}`}
              disabled={!report}
              onClick={() =>
                report &&
                onPrint(
                  <ReportPaper
                    report={report}
                    sets={sets}
                    homeworks={homeworks}
                    className={className}
                    academy={source.academy}
                    note={note}
                    printedOn={today}
                  />,
                )
              }
            >
              <Icon name="print" size={15} />
              A4 인쇄
            </button>
            <button
              ref={closeRef}
              type="button"
              className={`${s.btn} ${s.sm}`}
              aria-label="닫기"
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          </div>
        </header>
        <div className={s.drawerBody}>
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          {!report && !error ? (
            <p className={s.loading}>리포트를 읽는 중입니다.</p>
          ) : null}
          {report ? (
            <>
              <div className={s.tiles}>
                {nums.map((n, i) => (
                  <div
                    key={n.label}
                    role="group"
                    aria-label={n.label}
                    className={`${s.tile} ${i === 0 ? s.tilePri : ""}`}
                  >
                    <span>{n.label}</span>
                    <b>{n.value}</b>
                    <span>{n.sub}</span>
                  </div>
                ))}
              </div>

              <div>
                <p className={s.secH}>
                  회차별{" "}
                  <small>
                    {rounds.length
                      ? kindsFlow(
                          rounds.flatMap((r) => (r.kind ? [r.kind] : [])),
                        ).replace(
                          // 실제 기출을 네 회차 다 풀었으면 그렇게 적는다(final-4)
                          /^실제 기출(?= →|$)/,
                          rounds.filter((r) => r.kind === "original").length ===
                            4
                            ? "실제 기출 네 회차"
                            : "실제 기출",
                        )
                      : "이 기간에 푼 회차가 없습니다"}
                  </small>
                </p>
                {rounds.length ? (
                  <table className={s.tb}>
                    <colgroup>
                      <col style={{ width: "36%" }} />
                      <col />
                      <col />
                      <col />
                      <col />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>회차</th>
                        <th className={s.r}>푼 문항</th>
                        <th className={s.r}>한 번에</th>
                        <th className={s.r}>다시 들음</th>
                        <th className={s.r}>받아쓰기 평균</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rounds.map((r) => (
                        <tr key={r.setId}>
                          <td>
                            <b>{r.title}</b>{" "}
                            <span className={s.mut}>{r.kindLabel}</span>
                            {r.open ? (
                              <>
                                {" "}
                                <span className={`${s.pill} ${s.pillAcc}`}>
                                  진행 중
                                </span>
                              </>
                            ) : null}
                          </td>
                          <td className={`${s.r} ${s.num}`}>{r.done}</td>
                          <td className={`${s.r} ${s.num}`}>
                            <b>{r.firstTryCorrect}</b>
                          </td>
                          <td className={`${s.r} ${s.num}`}>
                            {r.sentencePlays}
                          </td>
                          <td className={`${s.r} ${s.num}`}>
                            {r.averageScore === null
                              ? "—"
                              : `${r.averageScore}점`}
                          </td>
                        </tr>
                      ))}
                      <tr className={s.tot}>
                        <td>합계</td>
                        <td className={`${s.r} ${s.num}`}>
                          {report.homework.itemsDone}
                        </td>
                        <td className={`${s.r} ${s.num}`}>
                          <b>{report.homework.firstTryCorrect}</b>
                        </td>
                        <td className={`${s.r} ${s.num}`}>
                          {rounds.reduce((n, r) => n + r.sentencePlays, 0)}
                        </td>
                        <td className={`${s.r} ${s.num}`}>
                          {report.homework.averageScore === null
                            ? "—"
                            : `${report.homework.averageScore}점`}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                ) : null}
              </div>

              {types && types.lines.length ? (
                <div>
                  <p className={s.secH}>
                    유형별 한 번에 맞힘{" "}
                    <small>
                      붉은 것 = 낮음 · 전체 {report.homework.firstTryRate}%보다
                      10 이상 낮은 유형(
                      {types.cut}% 이하)
                    </small>
                  </p>
                  <ul
                    className={s.types}
                    aria-label={`유형별 — 낮음은 ${types.cut}% 이하`}
                  >
                    {types.lines.map((l) => (
                      <li
                        key={l.type}
                        className={s.ty}
                        data-weak={l.weak ? "" : undefined}
                      >
                        <span>{l.label}</span>
                        <span className={s.bar}>
                          <i style={{ width: `${l.rate}%` }} />
                        </span>
                        <b>
                          {l.correct}/{l.done}
                        </b>
                        <em>
                          {l.rate}%
                          {l.weak ? (
                            <span className="sr-only"> 낮음</span>
                          ) : null}
                        </em>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className={s.two}>
                <div>
                  <p className={s.secH}>
                    받아쓰기 점수{" "}
                    <small>숙제 날마다 · 점선 = 합격선 {passMark}</small>
                  </p>
                  <div className={s.dict} aria-label="받아쓰기 점수 막대">
                    <span
                      className={s.cut}
                      style={{ bottom: (passMark * 64) / 100 }}
                    />
                    {report.days.map((d) =>
                      d.dictationScore === null ? (
                        <i
                          key={`${d.homeworkId}-${d.date}`}
                          data-dict-day={d.date}
                        />
                      ) : (
                        // 합격 색은 서버의 그날 판정(first)만 — 점수로 다시 판정하지 않는다(검토 F2)
                        <i
                          key={`${d.homeworkId}-${d.date}`}
                          data-dict-day={d.date}
                          data-ok={d.pass === "first" ? "" : undefined}
                          data-no={d.pass === "first" ? undefined : ""}
                          style={{ height: (d.dictationScore * 64) / 100 }}
                          title={`${md(d.date)} ${d.dictationScore}점`}
                        />
                      ),
                    )}
                  </div>
                  <div className={s.dx}>
                    <span>{report.days[0] ? md(report.days[0].date) : ""}</span>
                    <span>빈 자리 = 받아쓰기 없음</span>
                    <span>
                      {report.days.at(-1) ? md(report.days.at(-1)!.date) : ""}
                    </span>
                  </div>
                </div>
                <div>
                  <p className={s.secH}>
                    실전 모드 <small>20문항 한 번에 · 100점</small>
                  </p>
                  {exams.length ? (
                    <>
                      <div className={s.band}>
                        {exams.map((e, i) => (
                          <span
                            key={e.examId}
                            data-last={i === exams.length - 1 ? "" : undefined}
                            style={{ left: `${e.score}%` }}
                          />
                        ))}
                      </div>
                      <div className={s.bandax}>
                        <span>0</span>
                        <span>50</span>
                        <span>100</span>
                      </div>
                      <div className={s.bandl}>
                        {exams.map((e, i) => (
                          <span key={e.examId}>
                            {i === exams.length - 1 ? "●" : "○"}{" "}
                            {md(kstDay(e.finishedAt))} <b>{e.score}점</b> ·{" "}
                            {e.year} {e.round}회{" "}
                            {e.kind ? KIND_LONG[e.kind] : ""}
                            {e.timeUp ? " · 시간 끝" : ""}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className={s.mut} style={{ fontSize: 13 }}>
                      이 기간에 실전 모드 기록이 없습니다.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className={s.secH}>가장 많이 다시 들은 문장</p>
                {report.replayed.length ? (
                  <ul className={s.sent}>
                    {report.replayed.slice(0, 3).map((r) => {
                      const key = `${r.itemId}:${r.sentence}`;
                      const set = sets.find((x) => x.setId === r.setId);
                      return (
                        <li key={`${key}-${r.date}`}>
                          <button
                            type="button"
                            className={`${s.btn} ${s.sm}`}
                            disabled={!r.setId}
                            onClick={() => void play(r)}
                          >
                            {playing === key ? "멈춤" : "재생"}
                          </button>
                          <p>
                            {r.en ?? "—"}
                            <small>
                              {typeLabel(r.type)}
                              {set
                                ? ` · ${set.year} ${set.round}회 ${
                                    set.kind === "original"
                                      ? "실제"
                                      : KIND_LONG[set.kind]
                                  } ${r.number ?? ""}번`
                                : ""}
                            </small>
                          </p>
                          <em>{r.plays}회 다시</em>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={s.mut} style={{ fontSize: 13 }}>
                    이 기간에 다시 들은 문장이 없습니다.
                  </p>
                )}
              </div>
            </>
          ) : null}
          <div>
            <span className={s.noteLabel} aria-hidden="true">
              A4 에 넣을 한마디
              <span>비우면 A4 에 줄 친 빈 칸으로 나갑니다</span>
            </span>
            <textarea
              aria-label="A4 에 넣을 한마디"
              className={s.textarea}
              value={note}
              maxLength={400}
              onChange={(e) => onNote(e.target.value)}
            />
          </div>
        </div>
        <audio
          ref={audio}
          preload="none"
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            const end = Number(el.dataset.end);
            if (end && el.currentTime >= end) {
              el.pause();
              setPlaying(null);
            }
          }}
          onEnded={() => setPlaying(null)}
        />
      </section>
    </>
  );
}
