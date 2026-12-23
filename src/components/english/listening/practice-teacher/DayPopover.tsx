"use client";

/**
 * 검사표 칸을 누르면 뜨는 그날 기록 작은 창(final-3 · 470px). 그날 문항 다섯의 처음 고른 답 · 맞음 · 다시 들은 횟수 ·
 * 받아쓰기 점수. 첫 답이 숙제보다 앞선 판(혼자 연습 · 실전 · 다른 숙제 날)에서 났으면 작은 글씨로 그 판을 적는다.
 * 🔴 운영에는 «처음 고른 답 · 다시 들음 · 낸 날» 길이 아직 없다 — 그 칸은 «—»로 보인다(teacher-ui.md §5).
 */
import { useEffect, useRef } from "react";
import { practiceExamPassLine } from "@/contracts/listeningPracticeSteps.contract";
import { KIND_REPORT, lateWindow, mdw, roundLabel, typeLabel } from "./model";
import {
  GLYPH,
  Icon,
  MARK_TEXT,
  circled,
  glyphOf,
  type GlyphMark,
} from "./parts";
import type { DayRecord, PreviewSetSummary } from "./source";
import s from "./practiceTeacher.module.css";

const FIRST_KIND = {
  self: "혼자 연습",
  exam: "실전",
  homework: "다른 과제 날",
} as const;

export function DayPopover({
  name,
  date,
  record,
  loading,
  error,
  sets,
  cellGlyph,
  passMark,
  dictationScope,
  relisten = true,
  today,
  position,
  onClose,
}: {
  name: string;
  date: string;
  record: DayRecord | null;
  loading: boolean;
  error: string;
  sets: readonly PreviewSetSummary[];
  /** 검사표 칸의 기호 — 누른 칸 그대로(늦게 한 날의 «늦»은 검사표의 `late` 가 가른다) */
  cellGlyph: GlyphMark | null;
  passMark: number;
  dictationScope: "none" | "wrongOnly" | "all";
  /** 이 과제에 다시 듣기 칸이 있나(모르면 있다고 본다) — 없으면 «다시 들음»은 0 이 아니라 — */
  relisten?: boolean;
  today: string;
  position: { left: number; top: number };
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);
  const title = `${name} · ${mdw(date)}`;
  // 문항을 회차(세트)마다 묶는다 — «유형만» 숙제의 하루는 회차 여럿에 걸친다(리드 2026-12-11 · 고1 토요반 12-05)
  type DayItem = DayRecord["items"][number];
  const groups: { setId: string | null; items: DayItem[] }[] = [];
  for (const item of record?.items ?? []) {
    const key = item.setId ?? record?.setId ?? null;
    const found = groups.find((g) => g.setId === key);
    if (found) found.items.push(item);
    else groups.push({ setId: key, items: [item] });
  }
  const span = (items: readonly DayItem[]) => {
    const numbers = items
      .map((i) => i.number)
      .filter((n): n is number => n !== null);
    return numbers.length > 1
      ? `${Math.min(...numbers)} ~ ${Math.max(...numbers)}번`
      : `${numbers[0] ?? ""}번`;
  };
  const roundOf = (setId: string | null) => {
    const set = sets.find((x) => x.setId === setId);
    return set
      ? `${roundLabel(set.year, set.round)} ${KIND_REPORT[set.kind]}`
      : ((setId ? record?.titles?.[setId] : null) ?? null);
  };
  const multi = groups.length > 1;
  const where = !record?.items.length
    ? null
    : multi
      ? `${record.titles ? "묶음" : "회차"} ${groups.length}개 · ${record.items.length}문항`
      : roundOf(groups[0]!.setId)
        ? `${roundOf(groups[0]!.setId)} ${span(groups[0]!.items)}`
        : null;
  // 기호는 누른 칸의 것(검사표와 같은 셈) — 칸이 없으면 그날 기록의 표지와 낸 날로
  const mark = record?.mark ?? null;
  const glyph =
    cellGlyph ??
    (mark ? glyphOf(mark, record?.lateOn != null, record?.exam) : null);
  const doneCount = record?.items.filter((i) => i.done).length ?? 0;
  const lead = (() => {
    if (!record || !glyph) return null;
    if (glyph === "late")
      return `늦게 함 — ${record.lateOn ? `${mdw(record.lateOn)}에 냄` : "기한 뒤에 냄"}`;
    if (glyph === "partial")
      return `일부 — ${record.items.length}문항 중 ${doneCount}문항`;
    if (glyph === "missed") {
      const late = lateWindow(date, today);
      return late.open
        ? `안 함 — ${mdw(late.until)} 까지 늦게 낼 수 있음`
        : `안 함 — 늦게 낼 기한(${mdw(late.until)})이 지났습니다`;
    }
    if (glyph === "open") return "오늘 아직";
    if (glyph === "doing") return "푸는 중 — 끝나면 점수가 나옵니다";
    return "다 함";
  })();
  const dict = record?.dictation ?? null;
  const dictText = (() => {
    // 받아쓰기가 없는 과제 — «처음에 다 맞혀 받아쓰기가 없다»고 읽히지 않게 줄을 두지 않는다
    if (dictationScope === "none") return null;
    if (!record || !record.items.some((i) => i.done)) return null;
    if (!dict) {
      const allRight = record.items.every((i) => !i.done || i.correct);
      return allRight ? "받아쓰기 없음 — 처음에 다 맞힘" : null;
    }
    const form =
      dict.form === "advanced"
        ? "심화형"
        : dict.form === "basic"
          ? "기본형"
          : "";
    // 대상 — «틀린 문항만»은 이 숙제에서 처음 고른 답이 틀린 문항(서버 `wrong`) · «전부»는 끝낸 문항 전부(§10.8 2)
    const target =
      dictationScope === "all"
        ? `받아쓰기 ${doneCount}문항`
        : `받아쓰기 대상 ${dict.wrong}문항`;
    const head = `${target}${form ? ` · ${form}` : ""}`;
    if (dict.firstScore === null) return head;
    // 날 합격은 서버 판정(`firstPassed` = 날 점수 ≥ 합격선 — 검사표 · A4 와 같은 값 · 검토 F2)
    if (dict.firstPassed)
      return `${head} — 첫 점수 평균 ${dict.firstScore}점 합격`;
    // 다시 해서 합격 = 서버 규칙 그대로(마지막 점수 평균 ≥ 합격선 · feature.md §0 50) — 그날 기록에는 이 판정 칸이 없다
    const retry =
      dict.lastScore !== null && dict.lastScore !== dict.firstScore
        ? ` → 다시 해서 평균 ${dict.lastScore}점 ${dict.lastScore >= passMark ? "합격" : "미달"}`
        : "";
    return `${head} — 첫 점수 평균 ${dict.firstScore}점 미달${retry}`;
  })();

  /** «실전처럼» 낸 과제의 그날 점수 — 합격선은 표시만 한다 */
  const exam = record?.exam?.finished ? record.exam : null;

  return (
    <section
      role="dialog"
      aria-label={title}
      className={s.pop}
      style={{ left: position.left, top: position.top }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <header>
        <h3>{title}</h3>
        <button
          ref={closeRef}
          type="button"
          className={`${s.btn} ${s.xs}`}
          aria-label="닫기"
          onClick={onClose}
        >
          <Icon name="close" size={14} />
        </button>
      </header>
      <div className={s.popBody}>
        {loading ? (
          <p className={s.popLine}>그날 기록을 읽는 중입니다.</p>
        ) : error ? (
          <p className={s.popLine} role="alert">
            {error}
          </p>
        ) : record ? (
          <>
            <p className={s.popLine}>
              {glyph ? (
                <span className={s.s} data-mark={glyph} aria-hidden="true">
                  {GLYPH[glyph]}
                </span>
              ) : null}
              <span>
                {lead}
                {where ? ` · ${where}` : ""}
              </span>
            </p>
            <table className={`${s.tb} ${s.dayt}`}>
              <colgroup>
                <col style={{ width: 58 }} />
                <col />
                <col style={{ width: 62 }} />
                <col style={{ width: 96 }} />
                <col style={{ width: 58 }} />
              </colgroup>
              <thead>
                <tr>
                  <th>문항</th>
                  <th>유형</th>
                  <th className={s.c}>처음 답</th>
                  <th className={s.c}>맞음</th>
                  <th className={s.r}>다시 들음</th>
                </tr>
              </thead>
              {groups.map((g) => (
                <tbody key={g.setId ?? "none"}>
                  {multi ? (
                    <tr>
                      <th scope="rowgroup" colSpan={5} className={s.dayGrp}>
                        {roundOf(g.setId) ?? "회차 모름"} · {span(g.items)}
                      </th>
                    </tr>
                  ) : null}
                  {g.items.map((item) => (
                    <tr key={item.itemId} className={item.done ? "" : s.un}>
                      <td className={s.num}>{item.number ?? "—"}번</td>
                      <td>{typeLabel(item.type)}</td>
                      {item.done ? (
                        <>
                          <td className={s.c}>
                            <span className={s.cn}>
                              {circled(item.firstChoice)}
                            </span>
                            {item.earlier ? (
                              <small>
                                먼저 {FIRST_KIND[item.earlier.kind]} ·{" "}
                                {mdw(item.earlier.date)}
                              </small>
                            ) : null}
                          </td>
                          <td className={s.c}>
                            {item.correct === null ? (
                              "—"
                            ) : item.correct ? (
                              "○"
                            ) : (
                              <>
                                <span className={s.no}>X</span>
                                {item.answer ? (
                                  <small>정답 {circled(item.answer)}</small>
                                ) : null}
                              </>
                            )}
                          </td>
                          <td className={`${s.r} ${s.num}`}>
                            {item.replays === null || !relisten
                              ? "—"
                              : `${item.replays}회`}
                          </td>
                        </>
                      ) : (
                        <td colSpan={3}>
                          {MARK_TEXT[mark === "open" ? "open" : "missed"]}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
            {exam ? (
              <p className={s.popFoot}>
                <b>실전처럼</b> {exam.total}문항 중 {exam.correct}문항 ·{" "}
                <b>{exam.score}점</b> ·{" "}
                {practiceExamPassLine(exam.passed === true, passMark)}
              </p>
            ) : null}
            {dictText ? (
              <p className={s.popFoot}>
                <b>받아쓰기</b>
                {dictText
                  .replace(/^받아쓰기 ?/, "")
                  .split(/(\d+점)/)
                  .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
