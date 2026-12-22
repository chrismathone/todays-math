"use client";

/**
 * 학생 리포트 옆 창(final-4 · 620px). 기본 기간은 지난달(원장님 2026-12-11) — 기간 칸을 바꾸면 A4 도 그 기간.
 * 숫자 넷(첫 칸 «한 번에 맞힘»이 대표) · 회차별 · 유형별(낮음 = 전체보다 10 이상 낮음, 적힌 숫자끼리) · 받아쓰기 점수 ·
 * 실전 모드 · 가장 많이 다시 들은 문장(그 문장만 재생) · A4 에 넣을 한마디(학생 · 기간마다 서버에 한 글 — 칸을 떠나면 저장).
 * 창은 모달이다 — 초점은 창 안에서만 돌고, Esc 는 어디서든 닫고, 닫으면 연 단추(이름 · 띠의 이름)로 초점이 돌아간다(검토 F6).
 */
import { kstDateOf } from "@/lib/kstDate";
import { useEffect, useId, useRef, useState } from "react";
import { PracticeRequestError } from "./source";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  KIND_LONG,
  defaultPeriod,
  kindsFlow,
  shortTitle,
  md,
  periodOptions,
  typeLabel,
  typeLines,
} from "./model";
import { Icon, useLoaded } from "./parts";
import {
  ReportPaper,
  NO_DICTATION,
  NO_RELISTEN,
  passMarks,
  reportMissing,
  reportNumbers,
  reportRounds,
} from "./ReportPaper";
import {
  practiceErrorText,
  type SetBody,
  type StudentReport,
  type TeacherPracticeSource,
} from "./source";
import s from "./practiceTeacher.module.css";
import {
  PRACTICE_NOTE_LINES,
  acceptNoteInput,
  practiceNoteLines,
} from "./noteFit";
import { PRACTICE_REPORT_NOTE_MAX } from "@/contracts/listeningPracticeHttp.contract";

export function StudentReportDrawer({
  source,
  student,
  className,
  sets,
  today,
  earliest,
  notes,
  onNote,
  onPrint,
  onClose,
}: {
  source: TeacherPracticeSource;
  student: { id: string; name: string };
  className: string;
  sets: readonly CatalogSetSummary[];
  today: string;
  /** 가장 이른 숙제 시작일 — 기간 고르기의 끝 */
  earliest: string | null;
  /** 이 화면에서 쓴 한마디(학생 · 기간 열쇠 `noteKey`) — 서버 글보다 앞선다(저장이 안 됐어도 A4 에는 나간다) */
  notes: Readonly<Record<string, string>>;
  onNote: (key: string, note: string) => void;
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
  const dialogRef = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const full = useRef(new Map<string, Promise<SetBody>>());
  const [playing, setPlaying] = useState<string | null>(null);

  // 한마디 — 서버 글(판 번호와 함께)을 받아 두고, 이 화면에서 고친 글은 `notes` 에 둔다
  const key = noteKey(student.id, period);
  const [saved, setSaved] = useState<{
    key: string;
    text: string;
    revision: number;
  } | null>(null);
  const server =
    saved?.key === key
      ? saved
      : report
        ? {
            key,
            text: report.note?.text ?? "",
            revision: report.note?.revision ?? 0,
          }
        : null;
  const note = notes[key] ?? server?.text ?? "";
  const noteLines = practiceNoteLines(note);
  const overLines = noteLines > PRACTICE_NOTE_LINES;
  /** 붙여 넣기 — 네 줄을 넘어도 칸에는 넣는다(글을 잃지 않는다 · 자르지 않는다 — 3S2). 손으로 치는 다섯째 줄은 막는다 */
  const pasting = useRef(false);
  // 이 창에서 처음 읽은 열쇠는 칸을 서버의 지금 글로 싣는다 — 저장 없이 닫힌 옛 내 글을 들고 오면, 칸을 떠나거나 닫기만 해도
  // 그 글이 새 판 번호로 남의 글을 덮는다(3차 검토 3F1). 판 번호도 그 판(`server`)이다.
  const freshKeys = useRef(new Set<string>());
  useEffect(() => {
    if (!report || freshKeys.current.has(key)) return;
    if (noteKey(report.student.id, report.period) !== key) return;
    freshKeys.current.add(key);
    const text = report.note?.text ?? "";
    if (notes[key] !== undefined && notes[key] !== text) onNote(key, text);
  }, [report, key, notes, onNote]);
  const [noteState, setNoteState] = useState<{
    key: string;
    status: "saving" | "saved" | "failed";
    message: string;
  } | null>(null);
  const noteStatus = noteState?.key === key ? noteState : null;

  // 남이 먼저 고친 글(409) — 칸에는 내 글을 그대로 두고 그 글을 옆에 보인다. 고를 때까지 저절로 덮지 않는다(검토 2S3)
  /** 네 줄을 넘는 입력을 막은 칸(그 열쇠) — 칸 아래 줄이 «들어가지 않습니다»로 바뀐다 */
  const [refusedKey, setRefusedKey] = useState<string | null>(null);
  const linesId = useId();
  const [conflict, setConflict] = useState<{
    key: string;
    theirs: string;
  } | null>(null);
  const conflictNow = conflict?.key === key ? conflict : null;
  // 같은 글의 저장이 가는 중이면 그 요청을 같이 기다린다(칸을 떠남 + 닫기가 겹쳐도 한 번)
  const inflight = useRef<{
    key: string;
    text: string;
    run: Promise<boolean>;
  } | null>(null);
  // 닫기를 한 번 거절한 글 — 같은 글로 다시 닫으면 저장하지 않고 닫는다(503 처럼 계속 실패해도 창에 갇히지 않게)
  const refused = useRef<string | null>(null);
  // 칸의 지금 글 · 칸 — 저장이 끝났을 때 칸이 보낸 글 그대로인지 보고, 응답의 글(서버가 앞뒤를 걷은 것)로 맞춘다(9차 F17)
  const noteNow = useRef(note);
  useEffect(() => {
    noteNow.current = note;
  });
  const noteBox = useRef<HTMLTextAreaElement>(null);
  const caretToEnd = useRef(false);
  useEffect(() => {
    const box = noteBox.current;
    if (!caretToEnd.current || !box) return;
    caretToEnd.current = false;
    box.setSelectionRange(box.value.length, box.value.length);
  }, [note]);

  /** 저장하지 않은 글이 있으면 보낸다 — 끝나면 true(저장했거나 보낼 것이 없음) · 실패면 false(실패 줄을 띄운다) */
  function saveNote(mine = false): Promise<boolean> {
    if (!server || note === server.text) return Promise.resolve(true);
    if (conflictNow && !mine) return Promise.resolve(false);
    // 네 줄을 넘는 글(붙여 넣은 글 · 옛 글)은 보내지 않는다 — 칸에 두고 줄이게 한다(3차 검토 3S2 · 리드 결정)
    if (overLines) {
      setNoteState({
        key,
        status: "failed",
        message: `저장 안 됨 — A4 에는 ${PRACTICE_NOTE_LINES}줄까지입니다. 줄여 주세요`,
      });
      return Promise.resolve(false);
    }
    const now = inflight.current;
    if (now && now.key === key && now.text === note) return now.run;
    const body = {
      from: period.from,
      to: period.to,
      note,
      revision: server.revision,
    };
    const run = (async () => {
      setNoteState({ key, status: "saving", message: "저장하는 중" });
      try {
        const done = await source.saveNote(student.id, body);
        setSaved({ key, text: done.note, revision: done.revision });
        // 서버는 앞뒤 공백 · 줄바꿈을 걷은 글을 저장한다 — 칸이 보낸 글 그대로면 그 글로 맞춘다(그사이 더 쓴 글은 건드리지 않는다)
        if (done.note !== body.note && noteNow.current === body.note) {
          caretToEnd.current = true;
          onNote(key, done.note);
        }
        setConflict(null);
        setNoteState({ key, status: "saved", message: "저장함" });
        return true;
      } catch (e) {
        if (e instanceof PracticeRequestError && e.status === 409) {
          // 남이 먼저 고쳤다 — 그 글(새 판 번호)을 다시 읽어 옆에 보인다. 칸의 내 글은 지우지 않는다
          try {
            const fresh = await source.report(student.id, {
              from: period.from,
              to: period.to,
            });
            const theirs = fresh.note?.text ?? "";
            setSaved({
              key,
              text: theirs,
              revision: fresh.note?.revision ?? 0,
            });
            setConflict({ key, theirs });
            setNoteState({
              key,
              status: "failed",
              message:
                "저장 안 됨 — 다른 사람이 먼저 고쳤습니다. 칸에는 내 글이 그대로 있습니다",
            });
          } catch {
            setNoteState({
              key,
              status: "failed",
              message:
                "저장 안 됨 — 다른 사람이 먼저 고쳤는데 그 글을 읽지 못했습니다",
            });
          }
          return false;
        }
        setNoteState({
          key,
          status: "failed",
          message:
            e instanceof PracticeRequestError && e.status === 503
              ? "저장 안 됨 — 아직 저장할 수 없습니다. 인쇄에는 나갑니다"
              : `저장 안 됨 — ${practiceErrorText(e)}`,
        });
        return false;
      }
    })();
    inflight.current = { key, text: note, run };
    void run.finally(() => {
      if (inflight.current?.run === run) inflight.current = null;
    });
    return run;
  }

  /**
   * 닫는 길은 모두 여기로(Esc · 닫기 — 검토 2B1). 저장하지 않은 글이 있으면 먼저 보내고, 실패하면 닫지 않고 실패 줄을 둔다.
   * 같은 글로 한 번 더 닫으면 저장하지 않고 닫는다(글은 이 화면에 남아 인쇄에는 나간다).
   */
  async function requestClose() {
    if (!server || note === server.text) return onClose();
    const mark = `${key}\n${note}`;
    if (refused.current === mark) return onClose();
    if (await saveNote()) return onClose();
    refused.current = mark;
    setNoteState((st) =>
      st && st.key === key && st.status === "failed"
        ? {
            ...st,
            // 넘는 글은 다시 열면 서버 글이 실려 없어진다 — 그것을 분명히(4차 검토 4S1 · 리드 문구)
            message: overLines
              ? `A4 에는 ${PRACTICE_NOTE_LINES}줄까지만 저장됩니다. 한 번 더 닫으면 이 글은 저장되지 않습니다.`
              : `${st.message} — 한 번 더 닫으면 저장하지 않고 닫습니다`,
          }
        : st,
    );
  }

  // 연 단추를 기억해 닫을 때 돌려준다 · 처음 초점은 닫기
  const [opener] = useState(() =>
    typeof document === "undefined"
      ? null
      : (document.activeElement as HTMLElement | null),
  );
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener && opener !== document.body && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, [opener]);
  // Esc 는 창 밖(초점이 바탕으로 빠졌을 때)에서도 닫는다
  const closeRefFn = useRef(requestClose);
  useEffect(() => {
    closeRefFn.current = requestClose;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        void closeRefFn.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  /** 초점 가두기 — 창의 처음 · 끝에서 Tab 을 넘기면 반대쪽 끝으로 */
  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = [
      ...dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), select:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ];
    if (!items.length) return;
    const first = items[0]!;
    const last = items.at(-1)!;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !dialogRef.current.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (
      !e.shiftKey &&
      (at === last || !dialogRef.current.contains(at))
    ) {
      e.preventDefault();
      first.focus();
    }
  }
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
      full.current.set(
        r.setId,
        source.body(r.title ? "own" : "practice", r.setId),
      );
    try {
      const set = await full.current.get(r.setId)!;
      const item = set.items.find((i) => i.itemId === r.itemId);
      const sentence = item?.sentences.find((x) => x.index === r.sentence);
      const url = item?.audio ? set.audioUrl(item.audio.assetId) : "";
      if (!item || !sentence || !url) {
        setPlayError("이 문장의 음원이 없습니다.");
        return;
      }
      // 학생이 들은 글(그 판)과 지금 판의 글이 다르면 지금 판의 시각으로 다른 문장이 나온다 — 틀지 않는다(검토 S2)
      if (r.en !== null && sentence.en !== r.en) {
        setPlayError(
          "이 문장은 학생이 들은 뒤 고쳐져 지금 음원과 맞지 않습니다.",
        );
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
  const marks = report ? passMarks(report) : [];
  const missing = report
    ? reportMissing(report)
    : { relisten: false, dictation: false };
  // 막대는 셈에 든 날만(오늘은 내일부터 — feature.md §0 51)
  const barDays = report ? report.days.filter((d) => d.counted) : [];
  const exams = report
    ? [...report.exams].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    : [];
  const kstDay = (iso: string) => kstDateOf(new Date(iso));

  return (
    <>
      <div className={s.veil} aria-hidden="true" />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`${student.name} 리포트`}
        ref={dialogRef}
        className={s.drawer}
        onKeyDown={trap}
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
                    className={className}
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
              onClick={() => void requestClose()}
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
                            {missing.relisten ? "—" : r.sentencePlays}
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
                          {missing.relisten
                            ? "—"
                            : rounds.reduce((n, r) => n + r.sentencePlays, 0)}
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
                    {missing.dictation ? null : (
                      <small>
                        과제 날마다 · 점선 = 합격선{" "}
                        {(marks.length ? marks : [70]).join(" · ")}
                      </small>
                    )}
                  </p>
                  {missing.dictation ? (
                    <p className={s.mut} style={{ fontSize: 13 }}>
                      {NO_DICTATION}
                    </p>
                  ) : (
                    <>
                      <div className={s.dict} aria-label="받아쓰기 점수 막대">
                        {(marks.length ? marks : [70]).map((m) => (
                          <span
                            key={m}
                            className={s.cut}
                            style={{ bottom: (m * 64) / 100 }}
                          />
                        ))}
                        {barDays.map((d) =>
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
                        <span>{barDays[0] ? md(barDays[0].date) : ""}</span>
                        <span>빈 자리 = 받아쓰기 없음</span>
                        <span>
                          {barDays.at(-1) ? md(barDays.at(-1)!.date) : ""}
                        </span>
                      </div>
                    </>
                  )}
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
                                : r.title
                                  ? ` · ${shortTitle(r.title)} ${r.number ?? ""}번`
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
                    {missing.relisten
                      ? NO_RELISTEN
                      : "이 기간에 다시 들은 문장이 없습니다."}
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
              ref={noteBox}
              aria-label="A4 에 넣을 한마디"
              className={s.textarea}
              value={note}
              maxLength={PRACTICE_REPORT_NOTE_MAX}
              aria-describedby={linesId}
              disabled={!server}
              onPaste={() => {
                // 붙여 넣기에 change 가 안 오면(빈 클립보드 · 상한 · 같은 글) 표지가 남아 손으로 치는 줄을 받던 구멍 —
                // 다음 틀에 걷는다(4차 검토 4S3). 붙여 넣기의 change 는 같은 틀 안에 온다
                pasting.current = true;
                setTimeout(() => {
                  pasting.current = false;
                }, 0);
              }}
              onChange={(e) => {
                // A4 한마디 칸은 네 줄까지 — 손으로 치는 넘는 입력은 받지 않는다(원장님 2026-12-11 · noteFit.ts).
                // 붙여 넣은 글은 넘어도 칸에 넣고, 칸 아래 줄이 «줄여 주세요»가 되고 저장은 막힌다(3S2)
                const pasted =
                  pasting.current ||
                  (e.nativeEvent as InputEvent).inputType === "insertFromPaste";
                pasting.current = false;
                const next = pasted
                  ? { value: e.target.value, refused: false }
                  : acceptNoteInput(note, e.target.value);
                setRefusedKey(next.refused ? key : null);
                if (!next.refused) onNote(key, next.value);
              }}
              onBlur={() => void saveNote()}
            />
            <p
              id={linesId}
              className={s.noteLines}
              data-refused={refusedKey === key || overLines ? "" : undefined}
            >
              {refusedKey === key
                ? `A4 에는 ${PRACTICE_NOTE_LINES}줄까지 — 더 들어가지 않습니다`
                : overLines
                  ? `지금 ${Math.min(noteLines, 99)}줄 — ${PRACTICE_NOTE_LINES}줄까지 줄여 주세요`
                  : `A4 에는 ${PRACTICE_NOTE_LINES}줄까지 · 지금 ${noteLines}줄`}
            </p>
            {noteStatus ? (
              <p
                className={s.noteStatus}
                role={noteStatus.status === "failed" ? "alert" : "status"}
                data-failed={noteStatus.status === "failed" ? "" : undefined}
              >
                {noteStatus.message}
              </p>
            ) : null}
            {conflictNow ? (
              <div
                className={s.noteConflict}
                role="group"
                aria-label="먼저 저장된 한마디"
              >
                <p>
                  <b>먼저 저장된 글</b>
                  {conflictNow.theirs || "(빈 칸)"}
                </p>
                <div>
                  <button
                    type="button"
                    className={`${s.btn} ${s.xs}`}
                    onClick={() => void saveNote(true)}
                  >
                    내 글로 저장
                  </button>
                  <button
                    type="button"
                    className={`${s.btn} ${s.xs}`}
                    onClick={() => {
                      onNote(key, conflictNow.theirs);
                      setConflict(null);
                      setNoteState(null);
                    }}
                  >
                    먼저 저장된 글로 바꾸기
                  </button>
                </div>
              </div>
            ) : null}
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

/** 한마디의 열쇠 — 학생 · 기간(서버도 학생 · 기간마다 한 글) */
export const noteKey = (
  studentId: string,
  period: { from: string; to: string },
) => `${studentId}|${period.from}|${period.to}`;
