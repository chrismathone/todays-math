"use client";

/**
 * 반 전체 A4(final-8) — 검사표 «인쇄하기» 옆. 한 학생에 한 장, 한마디를 쓰지 않은 학생은 줄 친 빈 칸.
 * 공용 고르기 창(PickerDialog · 1080px) 안에 공용 지면 띠(PaperStrip — 규칙 11)로 보이고, [N장 인쇄하기]로 한 번에 찍는다.
 */
import { useState, type RefObject } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import { defaultPeriod, periodLong, periodOptions } from "./model";
import { Icon, useLoaded } from "./parts";
import { ReportPaper } from "./ReportPaper";
import { noteKey } from "./StudentReportDrawer";
import { type StudentReport, type TeacherPracticeSource } from "./source";
import s from "./practiceTeacher.module.css";

export function ClassA4Dialog({
  source,
  className,
  students,
  notes,
  sets,
  today,
  earliest,
  returnFocus,
  onPrint,
  onClose,
}: {
  source: TeacherPracticeSource;
  className: string;
  students: readonly { id: string; name: string }[];
  /** 이 화면에서 쓴 한마디(학생 · 기간 열쇠) — 없으면 A4 응답의 서버 글 */
  notes: Readonly<Record<string, string>>;
  sets: readonly CatalogSetSummary[];
  today: string;
  earliest: string | null;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onPrint: (papers: React.ReactNode[]) => void;
  onClose: () => void;
}) {
  const options = periodOptions(today, earliest);
  const [month, setMonth] = useState(defaultPeriod(options).month);
  const period = options.find((o) => o.month === month)!;
  const reportsQ = useLoaded(
    `${students.map((x) => x.id).join(",")}|${period.from}|${period.to}`,
    (signal) =>
      Promise.all(
        students.map((st) =>
          source.report(st.id, { from: period.from, to: period.to }, signal),
        ),
      ),
  );
  const reports: StudentReport[] | null = reportsQ.value;
  const error = reportsQ.error;

  const noteOf = (r: StudentReport) =>
    notes[noteKey(r.student.id, r.period)] ?? r.note?.text ?? "";
  // 한마디 있음 = 공백만이 아닌 글(공백뿐이면 A4 는 줄 친 빈 칸으로 나간다)
  const blank = reports
    ? reports.filter((r) => !noteOf(r).trim()).length
    : null;
  const papers = (reports ?? []).map((r) => (
    <ReportPaper
      key={r.student.id}
      report={r}
      sets={sets}
      className={className}
      academy={source.academy}
      note={noteOf(r)}
      printedOn={today}
    />
  ));

  return (
    <div className={s.classA4}>
      <PickerDialog
        title="반 전체 A4"
        titleAside={
          <>
            <span className={s.mut} style={{ fontSize: 13 }}>
              {className} {students.length}명 · 한 학생에 한 장
            </span>
            <select
              aria-label="기간"
              className={`${s.select} ${s.classA4Period}`}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {options.map((o) => (
                <option key={o.month} value={o.month}>
                  {o.label}
                </option>
              ))}
            </select>
          </>
        }
        cancelLabel="취소"
        doneLabel={
          <>
            <Icon name="print" size={16} />
            {students.length}장 인쇄하기
          </>
        }
        size="fit"
        doneDisabled={!reports}
        onClose={() => onPrint(papers)}
        onCancel={onClose}
        returnFocus={returnFocus}
        footer={
          <span className={s.pickerFoot}>
            {students.length}장 · A4 세로 · 기간 {periodLong(period)}
            {blank === null
              ? ""
              : ` · 한마디 있음 ${students.length - blank}명 · 빈 칸 ${blank}명`}
          </span>
        }
      >
        <div
          className={s.root}
          style={{ padding: "4px 20px 12px", height: "100%" }}
        >
          {error ? (
            <p role="alert" className={s.error}>
              {error}
            </p>
          ) : null}
          <PaperStrip
            label="반 전체 A4 지면"
            maxScale={0.26}
            busy={!reports}
            hint={`${
              blank
                ? `한마디를 쓰지 않은 ${blank}명은 줄 친 빈 칸으로 나갑니다. `
                : ""
            }쪽을 누르면 크게 봅니다.`}
            pages={(reports ?? []).map((r, i) => ({
              key: r.student.id,
              node: <div className={s.thumb}>{papers[i]}</div>,
              caption: (
                <span className={s.thumbCap}>
                  <b>{i + 1}</b>
                  {r.student.name}{" "}
                  <span>
                    {noteOf(r).trim() ? "한마디 있음" : "한마디 빈 칸"}
                  </span>
                </span>
              ),
              enlargeLabel: `${r.student.name} 크게 보기`,
            }))}
          />
        </div>
      </PickerDialog>
    </div>
  );
}
