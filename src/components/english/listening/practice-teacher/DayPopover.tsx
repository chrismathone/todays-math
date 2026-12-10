"use client";

/**
 * 검사표 칸을 누르면 뜨는 그날 기록 작은 창(final-3 · 470px). 그날 문항 다섯의 처음 고른 답 · 맞음 · 다시 들은 횟수 ·
 * 받아쓰기 점수. 첫 답이 숙제보다 앞선 판(혼자 연습 · 실전 · 다른 숙제 날)에서 났으면 작은 글씨로 그 판을 적는다.
 * 🔴 운영에는 «처음 고른 답 · 다시 들음 · 낸 날» 길이 아직 없다 — 그 칸은 «—»로 보인다(teacher-ui.md §5).
 */
import { useEffect, useRef } from "react";
import { addDays } from "@/lib/english/listening/practice/homework";
import { KIND_REPORT, mdw, roundLabel, typeLabel } from "./model";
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
  homework: "다른 숙제 날",
} as const;

export function DayPopover({
  name,
  date,
  record,
  loading,
  error,
  sets,
  cellGlyph,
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
  /** 검사표 칸의 기호 — 날 기록이 그날을 싣지 않을 때 */
  cellGlyph: GlyphMark | null;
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
      : null;
  };
  const multi = groups.length > 1;
  const where = !record?.items.length
    ? null
    : multi
      ? `회차 ${groups.length}개 · ${record.items.length}문항`
      : roundOf(groups[0]!.setId)
        ? `${roundOf(groups[0]!.setId)} ${span(groups[0]!.items)}`
        : null;
  // 기호는 날 기록의 것 — 날 기록이 그날을 아직 싣지 않으면(운영의 오늘 · 검토 B2) 검사표 칸의 기호를 그대로
  const mark = record?.mark ?? null;
  const glyph = mark
    ? glyphOf(mark, !!record?.late || !!record?.lateOn)
    : cellGlyph;
  const doneCount = record?.items.filter((i) => i.done).length ?? 0;
  const lead = (() => {
    if (!record || !glyph) return null;
    if (glyph === "late")
      return `늦게 함 — ${record.lateOn ? `${mdw(record.lateOn)}에 냄` : "기한 뒤에 냄"}`;
    if (glyph === "partial")
      return `일부 — ${record.items.length}문항 중 ${doneCount}문항`;
    if (glyph === "missed")
      return addDays(date, 7) >= today
        ? `안 함 — ${mdw(addDays(date, 7))} 까지 늦게 낼 수 있음`
        : `안 함 — 늦게 낼 기한(${mdw(addDays(date, 7))})이 지났습니다`;
    if (glyph === "open") return "오늘 아직";
    return "다 함";
  })();
  const dict = record?.dictation ?? null;
  const dictText = (() => {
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
    const head = `받아쓰기 틀린 ${dict.wrong}문항${form ? ` · ${form}` : ""}`;
    if (dict.firstScore === null) return head;
    // 합격 · 미달은 서버의 그날 판정 그대로(검토 F2) — 화면이 점수와 합격선으로 다시 가르지 않는다
    if (dict.pass === "first")
      return `${head} — 첫 번 ${dict.firstScore}점 합격`;
    const retry =
      dict.lastScore !== null && dict.lastScore !== dict.firstScore
        ? ` → 다시 해서 ${dict.lastScore}점 ${dict.pass === "retry" ? "합격" : "미달"}`
        : dict.pass === "retry"
          ? " → 다시 해서 합격"
          : "";
    return `${head} — 첫 번 ${dict.firstScore}점 미달${retry}`;
  })();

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
                            {item.replays === null ? "—" : `${item.replays}회`}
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
