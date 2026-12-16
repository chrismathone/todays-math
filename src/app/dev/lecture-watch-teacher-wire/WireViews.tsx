"use client";

import { useRef, useState } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { Flag } from "@/components/unified/ConceptParts";
import Icon from "@/components/unified/WorkspaceIcon";
import ws from "@/components/unified/Workroom.module.css";
import {
  Coverage,
  Deadline,
  EvidenceDetail,
  ReportActions,
  Status,
} from "./EvidenceParts";
import {
  CLASS_NAME,
  LESSONS,
  STUDENTS,
  YESTERDAY,
  duration,
  evidenceFor,
  lessonCount,
  lessonEvidence,
  type Evidence,
  type Lesson,
  type Student,
} from "./fixture";
import s from "./Wire.module.css";

const allRows = LESSONS.flatMap(lessonEvidence);

function LessonPicker({
  lesson,
  onSelect,
}: {
  lesson: Lesson;
  onSelect: (lesson: Lesson) => void;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={s.lessonPicker}>
        <div>
          <strong>{lesson.title}</strong>
          <p className={s.meta}>
            {lesson.day} ({lesson.weekday}) · 현재 {lesson.revision}판
          </p>
        </div>
        <button
          ref={opener}
          type="button"
          aria-haspopup="dialog"
          className={ws.outlineButton}
          onClick={() => setOpen(true)}
        >
          차시 고르기
        </button>
      </div>
      {open && (
        <PickerDialog
          title="차시 고르기"
          size="fit"
          phone="fit"
          doneTone="plain"
          returnFocus={opener}
          onClose={() => setOpen(false)}
        >
          <ul className={s.dialogList}>
            {LESSONS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={lesson.id === item.id}
                  className={s.listControl}
                  onClick={() => {
                    onSelect(item);
                    setOpen(false);
                  }}
                >
                  <strong>{item.title}</strong>
                  <span className={s.meta}>
                    {item.day} ({item.weekday})
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </PickerDialog>
      )}
    </>
  );
}

export function MatrixView() {
  const [selection, setSelection] = useState(() =>
    evidenceFor(STUDENTS[2], YESTERDAY),
  );
  const { lesson } = selection;
  function cell(row: Evidence, showName: boolean) {
    return (
      <button
        type="button"
        className={s.matrixControl}
        aria-label={row.student + " · " + row.lesson.title + " · 상세"}
        aria-pressed={
          row.lesson === lesson && row.student === selection.student
        }
        onClick={() => setSelection(row)}
      >
        {showName && <strong>{row.student}</strong>}
        <Status row={row} />
      </button>
    );
  }
  return (
    <div className={s.stack}>
      <ReportActions scope="반 전체 · 6차시" rows={allRows} />
      <section className={s.panel} aria-label="반 시청 비교">
        <div className={s.sectionHead}>
          <div>
            <h2>6차시 시청 비교</h2>
            <p>학생마다 어느 차시가 남았는지 셀을 골라 확인합니다.</p>
          </div>
        </div>
        <div className={s.matrixDesktop}>
          <table className={s.matrix}>
            <thead>
              <tr>
                <th scope="col">학생</th>
                {LESSONS.map((item) => (
                  <th key={item.id} scope="col" data-selected={item === lesson}>
                    <span className={s.meta}>
                      {item.day} ({item.weekday})
                    </span>
                    <strong>{item.title}</strong>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STUDENTS.map((student) => (
                <tr key={student}>
                  <th scope="row">{student}</th>
                  {LESSONS.map((item) => (
                    <td key={item.id}>
                      {cell(evidenceFor(student, item), false)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={s.matrixMobile}>
          <LessonPicker
            lesson={lesson}
            onSelect={(item) =>
              setSelection(evidenceFor(selection.student, item))
            }
          />
          <ul aria-label="선택한 차시 학생" className={s.matrixList}>
            {lessonEvidence(lesson).map((row) => (
              <li key={row.student}>
                {cell(row, true)}
                {row.student === selection.student && (
                  <EvidenceDetail row={selection} />
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className={s.matrixDesktop}>
          <EvidenceDetail row={selection} />
        </div>
      </section>
    </div>
  );
}

export function StudentView() {
  const [selection, setSelection] = useState<Student | null>(STUDENTS[2]);
  return (
    <section className={s.panel} aria-label="학생별 시청 기록">
      <div className={s.sectionHead}>
        <div>
          <h2>학생 12명</h2>
          <p>학생을 펼치면 최근 차시부터 시청 이력을 확인할 수 있습니다.</p>
        </div>
      </div>
      <ul className={s.studentList}>
        {STUDENTS.map((student) => {
          const rows = LESSONS.map((lesson) =>
            evidenceFor(student, lesson),
          ).reverse();
          const selected = student === selection;
          const completed = rows.filter((row) => row.current?.completed).length;
          return (
            <li key={student}>
              <button
                type="button"
                className={s.studentToggle}
                aria-expanded={selected}
                onClick={() => setSelection(selected ? null : student)}
              >
                <strong>{student}</strong>
                <span>
                  완료 {completed} / {rows.length}차시
                </span>
                <Icon name={selected ? "down" : "chevron"} size={16} />
              </button>
              {selected && (
                <div className={s.studentBody}>
                  <ReportActions scope={student + " · 6차시"} rows={rows} />
                  <ol className={s.timeline}>
                    {rows.map((row) => (
                      <li key={row.lesson.id}>
                        <details
                          className={s.timelineDetail}
                          open={row.lesson === YESTERDAY ? true : undefined}
                        >
                          <summary>
                            <time>{row.lesson.day}</time>
                            <div>
                              <strong>{row.lesson.title}</strong>
                              <p className={s.meta}>
                                {row.current?.last
                                  ? "마지막 " + row.current.last
                                  : "현재 판본 시청 기록 —"}
                              </p>
                            </div>
                            <Status row={row} />
                            <Icon name="down" size={16} />
                          </summary>
                          <EvidenceDetail row={row} />
                        </details>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const rosterFilters = [
  "전체",
  "기한 내 완료",
  "현재 증빙 없음",
  "미확인 2분 이상",
] as const;
type RosterFilter = (typeof rosterFilters)[number];

function Roster({
  lesson,
  allowFilters = false,
}: {
  lesson: Lesson;
  allowFilters?: boolean;
}) {
  const [filter, setFilter] = useState<RosterFilter>("전체");
  const [student, setStudent] = useState<Student | null>(null);
  const rows = lessonEvidence(lesson);
  const visible = rows.filter((row) => {
    switch (filter) {
      case "기한 내 완료":
        return (
          !!row.current?.completed &&
          !!lesson.deadline &&
          row.current.completed < lesson.deadline
        );
      case "현재 증빙 없음":
        return !row.current;
      case "미확인 2분 이상":
        return (row.current?.unverified ?? 0) >= 120;
      default:
        return true;
    }
  });
  return (
    <>
      {allowFilters && (
        <div className={s.rosterTools}>
          <div className={s.filters} role="group" aria-label="학생 증빙 상태">
            {rosterFilters.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={item === filter}
                onClick={() => {
                  setFilter(item);
                  setStudent(null);
                }}
              >
                {item}
              </button>
            ))}
          </div>
          <p className={s.meta}>
            {visible.length}명 / 반 {rows.length}명
          </p>
        </div>
      )}
      {visible.length === 0 && (
        <p className={s.empty}>이 조건에 맞는 학생이 없습니다.</p>
      )}
      <ul className={s.roster} aria-label="차시별 학생 증빙">
        {visible.map((row) => (
          <li key={row.student}>
            <div className={s.rosterRow}>
              <strong>{row.student}</strong>
              <Status row={row} />
              <Coverage row={row} />
              <button
                type="button"
                className={s.textButton}
                aria-expanded={student === row.student}
                aria-label={row.student + " 상세"}
                onClick={() =>
                  setStudent(student === row.student ? null : row.student)
                }
              >
                {student === row.student ? "접기" : "상세"}
                <Icon name="down" size={14} />
              </button>
            </div>
            {student === row.student && <EvidenceDetail row={row} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function LessonHeader({ lesson }: { lesson: Lesson }) {
  const count = lessonCount(lesson);
  return (
    <div className={s.sectionHead}>
      <div>
        <p className={s.meta}>
          {lesson.day} ({lesson.weekday}) 진도 · {lesson.revision}판 ·{" "}
          {duration(lesson.seconds)}
        </p>
        <h2>{lesson.title}</h2>
        <p>
          <b>기한</b> <Deadline row={evidenceFor(STUDENTS[0], lesson)} />
        </p>
      </div>
      <div className={s.lessonCounts}>
        <span>
          현재 증빙 없음 <b>{count.missing}명</b>
        </span>
        <span>
          {lesson.deadline ? "기한 내 완료" : "완료 · 기한 미정"}{" "}
          <b>{lesson.deadline ? count.onTime : count.complete}명</b>
        </span>
        <span>
          미확인 2분 이상 <b>{count.unverified}명</b>
        </span>
      </div>
    </div>
  );
}

export function LessonView() {
  const [lesson, setLesson] = useState(YESTERDAY);
  return (
    <div className={s.lessonLayout}>
      <aside className={s.lessonList}>
        <div className={s.sectionHead}>
          <div>
            <h2>최근 진도 6차시</h2>
            <p>최근 기록일 순</p>
          </div>
        </div>
        <ul>
          {[...LESSONS].reverse().map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={s.listControl}
                aria-pressed={item === lesson}
                onClick={() => setLesson(item)}
              >
                <span className={s.meta}>
                  {item.day} ({item.weekday})
                </span>
                <strong>{item.title}</strong>
                <span className={s.meta}>
                  현재 증빙 없음 {lessonCount(item).missing}명
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <div className={s.lessonMobile}>
        <LessonPicker lesson={lesson} onSelect={setLesson} />
      </div>
      <section className={s.panel} aria-label="강의별 시청 명단">
        <LessonHeader lesson={lesson} />
        <ReportActions
          key={lesson.id}
          scope={lesson.title + " · 반 전체"}
          rows={lessonEvidence(lesson)}
        />
        <Roster key={"roster-" + lesson.id} lesson={lesson} allowFilters />
      </section>
    </div>
  );
}

const calendarWeeks = [
  [7, 8, 9, 10, 11],
  [14, 15, 16, 17, 18],
];

export function CalendarView() {
  const [lesson, setLesson] = useState(YESTERDAY);
  return (
    <div className={s.stack}>
      <section className={s.panel} aria-label="진도 계획 달력">
        <div className={s.sectionHead}>
          <div>
            <h2>2026년 12월</h2>
            <p>진도가 기록된 날에 차시와 다음 수업일 기한을 표시합니다.</p>
          </div>
        </div>
        <div className={s.calendar}>
          <div className={s.weekdays} aria-hidden="true">
            {["월", "화", "수", "목", "금"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          {calendarWeeks.map((week) => (
            <ul
              key={week[0]}
              className={s.week}
              aria-label={"12월 " + week[0] + "일 주간"}
            >
              {week.map((day) => {
                const item = LESSONS.find(
                  (candidate) => Number(candidate.day.slice(3)) === day,
                );
                return (
                  <li key={day} data-empty={!item}>
                    <span className={s.day}>
                      {day}
                      <small>{item?.weekday}</small>
                    </span>
                    {item && (
                      <button
                        type="button"
                        className={s.calendarControl}
                        aria-pressed={item === lesson}
                        onClick={() => setLesson(item)}
                      >
                        <strong>{item.title}</strong>
                        <span>
                          {item.deadline ? item.deadline + " 전" : "기한 미정"}
                        </span>
                        <small>
                          {item.basis} · 증빙 없음 {lessonCount(item).missing}명
                        </small>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </section>
      <section className={s.panel} aria-label="선택한 진도일 증빙">
        <LessonHeader lesson={lesson} />
        <ReportActions
          key={lesson.id}
          scope={lesson.day + " 진도 기록 · 반 전체"}
          rows={lessonEvidence(lesson)}
        />
        <Roster key={"roster-" + lesson.id} lesson={lesson} />
      </section>
    </div>
  );
}

export function ExistingView() {
  const [expanded, setExpanded] = useState(true);
  const [lesson, setLesson] = useState(YESTERDAY);
  const rows = lessonEvidence(lesson);
  const oldComplete = rows.filter(
    (row) =>
      row.current?.completed ||
      row.previous?.completed ||
      row.legacy?.displayedComplete,
  ).length;
  return (
    <div className={s.stack}>
      <div className={s.contextLine}>
        <strong>이번 주 진도</strong>
        <span>최근 진도 행에서 반의 시청 증빙 열기</span>
      </div>
      <div className={s.existingLayout}>
        <section className={s.panel} aria-label="오늘 개념 반별 진도 줄">
          <div className={s.existingLabels}>
            <span>반 · 인원</span>
            <span>고른 진도 차시</span>
            <span>시청</span>
          </div>
          <div className={s.existingRow}>
            <div>
              <strong>{CLASS_NAME}</strong>
              <p className={s.meta}>{STUDENTS.length}명</p>
            </div>
            <LessonPicker
              lesson={lesson}
              onSelect={(item) => {
                setLesson(item);
                setExpanded(true);
              }}
            />
            <div>
              <b>
                {oldComplete}/{STUDENTS.length}명
              </b>
              <p className={s.meta}>기존 완주 표시</p>
            </div>
            <button
              type="button"
              className={ws.outlineButton}
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "증빙 접기" : "시청 증빙 보기"}
              <Icon name="down" size={16} />
            </button>
          </div>
          {expanded && (
            <div className={s.existingExpansion}>
              <LessonHeader lesson={lesson} />
              <ReportActions
                key={lesson.id}
                scope={CLASS_NAME + " · 선택한 차시"}
                rows={rows}
              />
              <Roster key={"roster-" + lesson.id} lesson={lesson} />
            </div>
          )}
        </section>
        <aside className={s.panel} aria-label="기존 차시 상세 진입점">
          <div className={s.sectionHead}>
            <div>
              <p>차시 상세</p>
              <h2>{lesson.title}</h2>
            </div>
            <Flag tone="pub">게시</Flag>
          </div>
          <p className={s.asideText}>
            이 차시의 영상 미리보기와 강의 QR은 기존 차시 상세에서 엽니다.
          </p>
          <div className={s.asideText}>
            <b>현재 영상</b>
            <p className={s.meta}>
              {lesson.revision}판 · {duration(lesson.seconds)}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
