"use client";

import Image from "next/image";
import { Fragment, useRef, useState } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import ws from "@/components/unified/Workroom.module.css";
import {
  AS_OF,
  CLASS_NAME,
  LESSONS,
  YESTERDAY,
  duration,
  lessonCount,
  lessonEvidence,
  watchStatus,
  type Evidence,
  type Lesson,
  type Student,
} from "../lecture-watch-teacher-wire/fixture";
import { ReportActions } from "../lecture-watch-teacher-wire/EvidenceParts";
import shell from "../lecture-watch-teacher-wire/Wire.module.css";
import {
  RosterDetails,
  RowMeasure,
  RowStatus,
  SegmentLegend,
  toneOf,
} from "./RosterDetails";
import {
  HIFI_KEYS,
  HIFI_ROUTE,
  HIFI_VARIANTS,
  type HiFiVariant,
} from "./variants";
import s from "./HiFi.module.css";

const filters = [
  { key: "all", label: "전체", includes: () => true },
  {
    key: "missing",
    label: "현재 증빙 없음",
    includes: (row: Evidence) => row.current === null,
  },
  {
    key: "on-time",
    label: "기한 안 완료",
    includes: (row: Evidence) => watchStatus(row) === "기한 내 완료",
  },
  {
    key: "unverified",
    label: "미확인 2분 이상",
    includes: (row: Evidence) => (row.current?.unverified ?? 0) >= 120,
  },
] as const;
type Filter = (typeof filters)[number]["key"];
const recent = [...LESSONS].reverse();

function LessonOptions({
  variant,
  lesson,
  onSelect,
}: {
  variant: HiFiVariant;
  lesson: Lesson;
  onSelect: (lesson: Lesson) => void;
}) {
  return (
    <ul className={s.lessonOptions}>
      {recent.map((item) => {
        const count = lessonCount(item);
        return (
          <li key={item.id}>
            <button
              type="button"
              className={s.lessonChoice}
              aria-pressed={item === lesson}
              onClick={() => onSelect(item)}
            >
              <span className={s.lessonDate}>
                {item.day} <small>{item.weekday}</small>
              </span>
              <span className={s.lessonText}>
                <strong>{item.title}</strong>
                {variant === "2" && (
                  <small>현재 증빙 없음 {count.missing}명</small>
                )}
                {variant === "3" && (
                  <small>현재 판본 완료 {count.complete}명</small>
                )}
                {variant === "4" && (
                  <small>
                    {duration(item.seconds)} · {item.revision}판
                  </small>
                )}
                {variant === "5" && (
                  <small>
                    {item.revision}판 ·{" "}
                    {item.deadline ? item.deadline + " 전" : "기한 미정"}
                  </small>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function MobileLessonPicker({
  variant,
  lesson,
  onSelect,
}: {
  variant: HiFiVariant;
  lesson: Lesson;
  onSelect: (lesson: Lesson) => void;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className={s.mobilePicker}>
      <button
        ref={opener}
        type="button"
        className={ws.outlineButton}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        차시 고르기 <Icon name="down" size={14} />
      </button>
      {open && (
        <PickerDialog
          title="최근 진도 차시 고르기"
          size="fit"
          phone="fit"
          doneTone="plain"
          returnFocus={opener}
          onClose={() => setOpen(false)}
        >
          <div className={s.pickerList} data-variant={variant}>
            <LessonOptions
              variant={variant}
              lesson={lesson}
              onSelect={(item) => {
                onSelect(item);
                setOpen(false);
              }}
            />
          </div>
        </PickerDialog>
      )}
    </div>
  );
}

function LessonRoster({
  variant,
  lesson,
  onSelect,
}: {
  variant: HiFiVariant;
  lesson: Lesson;
  onSelect: (lesson: Lesson) => void;
}) {
  return (
    <section className={s.roster} aria-label="강의별 시청 명단">
      <header className={s.lessonHeader}>
        <div>
          <p className={s.meta}>
            {lesson.day} ({lesson.weekday}) 진도 · 현재 {lesson.revision}판 ·{" "}
            {duration(lesson.seconds)}
          </p>
          <h2>{lesson.title}</h2>
          {lesson.deadline ? (
            <p className={s.deadline}>
              <b>기한 {lesson.deadline} 전</b>
              <span>{lesson.basis} · KST</span>
            </p>
          ) : (
            <p className={s.deadline}>
              <b>기한 미정</b>
              <span>다음 수업일 근거 없음</span>
            </p>
          )}
        </div>
        <MobileLessonPicker
          variant={variant}
          lesson={lesson}
          onSelect={onSelect}
        />
      </header>
      <RosterBody key={lesson.id} variant={variant} lesson={lesson} />
    </section>
  );
}

function RosterBody({
  variant,
  lesson,
}: {
  variant: HiFiVariant;
  lesson: Lesson;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<Student | null>(
    lesson === YESTERDAY ? HIFI_VARIANTS[variant].openStudent : null,
  );
  const rows = lessonEvidence(lesson);
  const filtered = rows.filter(
    filters.find(({ key }) => key === filter)!.includes,
  );
  const confirmationNeeded = (row: Evidence) =>
    !row.current?.completed || watchStatus(row) === "기한 밖 완료";
  const groups =
    variant === "2" && filter === "all"
      ? [
          { title: "후속 확인", rows: filtered.filter(confirmationNeeded) },
          {
            title: "완료",
            rows: filtered.filter((row) => !confirmationNeeded(row)),
          },
        ]
      : [{ title: "", rows: filtered }];
  return (
    <>
      <div className={s.report}>
        <ReportActions scope={lesson.title + " · 반 전체"} rows={rows} />
      </div>
      <div className={s.filters} role="group" aria-label="학생 증빙 상태">
        {filters.map(({ key, label, includes }) => (
          <button
            type="button"
            key={key}
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key);
              setExpanded(null);
            }}
          >
            <span>{label}</span>
            <b>{rows.filter(includes).length}</b>
          </button>
        ))}
      </div>
      <div className={s.resultLine}>
        <p aria-live="polite">
          학생 <b>{filtered.length}명</b>
          <span> / 반 {rows.length}명</span>
        </p>
        {(variant === "3" || variant === "4") && (
          <SegmentLegend timeline={variant === "4"} />
        )}
        {variant === "5" && <p>KST · 현재 판본 시각</p>}
      </div>
      <div className={s.columns} aria-hidden="true">
        <span>학생</span>
        <span>{variant === "5" ? "시작 · 마지막 시청" : "시청 상태"}</span>
        <span>
          {variant === "5"
            ? "시청 상태"
            : variant === "4"
              ? "영상 구간 · 처음부터 끝까지"
              : variant === "3"
                ? "영상 길이 대비 확인량"
                : "확인 진도 · 미확인량"}
        </span>
        <span />
      </div>
      {filtered.length === 0 && (
        <p className={s.empty}>이 조건에 맞는 학생이 없습니다.</p>
      )}
      <ul className={s.rosterList} aria-label="차시별 학생 증빙">
        {groups
          .filter((group) => group.rows.length)
          .map((group) => (
            <Fragment key={group.title}>
              {group.title && (
                <li className={s.groupHeading}>
                  <strong>{group.title}</strong>
                  <span>{group.rows.length}명</span>
                </li>
              )}
              {group.rows.map((row) => {
                const isOpen = expanded === row.student;
                const detailId = "watch-detail-" + rows.indexOf(row);
                return (
                  <li
                    key={row.student}
                    data-open={isOpen}
                    data-tone={toneOf(row)}
                  >
                    <div className={s.studentRow}>
                      <strong className={s.studentName}>{row.student}</strong>
                      <div className={s.statusCell}>
                        <RowStatus row={row} />
                      </div>
                      <div className={s.measureCell}>
                        <RowMeasure variant={variant} row={row} />
                      </div>
                      <button
                        type="button"
                        className={s.detailButton}
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? detailId : undefined}
                        aria-label={row.student + " 상세"}
                        onClick={() => setExpanded(isOpen ? null : row.student)}
                      >
                        <span>{isOpen ? "접기" : "상세"}</span>
                        <Icon name="down" size={14} />
                      </button>
                    </div>
                    {isOpen && (
                      <div id={detailId}>
                        <RosterDetails variant={variant} row={row} />
                      </div>
                    )}
                  </li>
                );
              })}
            </Fragment>
          ))}
      </ul>
    </>
  );
}

export function LectureWatchTeacherHiFi({ variant }: { variant: HiFiVariant }) {
  const [lesson, setLesson] = useState(YESTERDAY);
  return (
    <div className={shell.shell}>
      <aside className={shell.rail} aria-label="작업실 위치 예시">
        <Image
          className={shell.wordmark}
          alt="오늘 수학"
          src="/brand/today-math-wordmark-inverse.svg"
          width={237}
          height={64}
        />
        <ul>
          <li>
            <Icon name="home" size={19} />
            오늘의 작업
          </li>
          <li>
            <Icon name="class" size={19} />반 관리
          </li>
          <li data-current="true">
            <Icon name="play" size={19} />
            오늘 개념
          </li>
          <li>
            <Icon name="bank" size={19} />
            문제은행
          </li>
          <li>
            <Icon name="paper" size={19} />
            시험지 만들기
          </li>
        </ul>
      </aside>
      <div className={shell.workspace}>
        <div className={shell.topbar}>
          <span className={shell.mobileBrand}>오늘 수학</span>
          <span>오늘 개념 › 시청 증빙</span>
          <span className={shell.wireLabel}>교사 화면 Hi-fi · 예시 자료</span>
        </div>
        <main className={shell.content} data-variant={variant}>
          <nav aria-label="Hi-fi 시안 선택" className={shell.switcher}>
            {HIFI_KEYS.map((key) => (
              <a
                key={key}
                href={HIFI_ROUTE + "?hifi=" + key}
                aria-current={key === variant ? "page" : undefined}
              >
                <b>{key}</b> {HIFI_VARIANTS[key].name}
              </a>
            ))}
          </nav>
          <WorkspacePageHeader
            title="차시별 시청 명단"
            description={
              CLASS_NAME + " · 학생 12명 · 조회 기준 " + AS_OF + " KST"
            }
          />
          <div className={s.layout}>
            <aside aria-label="최근 진도 차시" className={s.lessonList}>
              <div className={s.lessonListHead}>
                <h2>최근 진도</h2>
                <span>{LESSONS.length}차시</span>
              </div>
              <LessonOptions
                variant={variant}
                lesson={lesson}
                onSelect={setLesson}
              />
            </aside>
            <LessonRoster
              variant={variant}
              lesson={lesson}
              onSelect={setLesson}
            />
          </div>
          <footer className={s.notes}>
            <p>
              시청 완료는 현재 판본의 확인 진도 95% 이상과 서버 재생 시간 영상
              길이의 절반 이상을 모두 충족한 경우입니다.
            </p>
            <p>
              미확인량은 건너뛴 뒤 확인되지 않은 구간입니다. 학생의 재생은
              계속됩니다.
            </p>
            {variant === "4" && (
              <p>영상 구간 위치는 시안을 위해 배치한 예시입니다.</p>
            )}
          </footer>
        </main>
      </div>
    </div>
  );
}
