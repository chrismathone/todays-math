"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  teacherWatchEvidenceResponseSchema,
  type TeacherWatchEvidence,
  type TeacherWatchLecture,
  type TeacherWatchLesson,
  type TeacherWatchStudent,
} from "@/contracts/teacherWatchEvidence.contract";
import type { ConceptBoardRow } from "@/contracts/conceptAdmin.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { OwnerTag } from "@/components/ui/OwnerTag";
import { downloadExport } from "@/lib/export/hwpxClient";
import { kstDateTimeLabel } from "@/lib/kstDate";
import { ConceptWatchDetails } from "./ConceptWatchDetails";
import { formatDayWithWeekday } from "./conceptFormat";
import { messageOf, requestJson, type Load } from "./conceptRequest";
import {
  deadlineBasis,
  LARGE_UNVERIFIED_MS,
  shortDate,
  shortWatchTime,
  watchDuration,
  watchEvidenceCsv,
  watchStatusLabel,
} from "./conceptWatchFormat";
import Icon from "./WorkspaceIcon";
import WorkProgress from "./WorkProgress";
import ws from "./Workroom.module.css";
import s from "./ConceptWatchEvidence.module.css";

type ClassChoice = Pick<ConceptBoardRow, "classId" | "className" | "owner">;

function WatchPicker({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  return (
    <>
      <button
        ref={opener}
        type="button"
        className={ws.outlineButton}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {label} <Icon name="down" size={14} />
      </button>
      {open && (
        <PickerDialog
          title={title}
          size="fit"
          phone="fit"
          doneTone="plain"
          returnFocus={opener}
          onClose={close}
        >
          {children(close)}
        </PickerDialog>
      )}
    </>
  );
}

export function ConceptWatchEvidencePanel({
  classes,
  initialClassId,
  active = true,
}: {
  classes: readonly ClassChoice[];
  initialClassId: string | null;
  active?: boolean;
}) {
  const [classId, setClassId] = useState(initialClassId);
  const selected =
    classes.find((entry) => entry.classId === classId) ?? classes[0];
  if (!selected) return <p className={s.empty}>운영 중인 반이 없습니다.</p>;

  return (
    <section className={s.screen} aria-label="시청 증빙">
      <div className={s.toolbar}>
        <div>
          <h2>차시별 시청 명단</h2>
          <div className={s.className}>
            <strong>{selected.className}</strong>
            {selected.owner && (
              <OwnerTag owner={selected.owner} tone="workroom" />
            )}
          </div>
        </div>
        {classes.length > 1 && (
          <WatchPicker label="반 고르기" title="시청 증빙 반 고르기">
            {(close) => (
              <ul className={s.classOptions}>
                {classes.map((entry) => (
                  <li key={entry.classId}>
                    <button
                      type="button"
                      aria-current={entry.classId === selected.classId}
                      onClick={() => {
                        setClassId(entry.classId);
                        close();
                      }}
                    >
                      <strong>{entry.className}</strong>
                      {entry.owner && (
                        <OwnerTag owner={entry.owner} tone="workroom" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </WatchPicker>
        )}
      </div>
      {active && (
        <ClassEvidence key={selected.classId} classId={selected.classId} />
      )}
    </section>
  );
}

function ClassEvidence({ classId }: { classId: string }) {
  const [state, setState] = useState<Load<TeacherWatchEvidence>>({
    status: "loading",
  });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    void requestJson(
      `/api/concept/watch-evidence?classId=${encodeURIComponent(classId)}`,
    )
      .then((body) => {
        const { data } = teacherWatchEvidenceResponseSchema.parse(body);
        if (data.classId !== classId)
          throw new Error("선택한 반의 시청 증빙을 다시 조회해 주세요.");
        if (current) setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (current) setState({ status: "error", message: messageOf(error) });
      });
    return () => {
      current = false;
    };
  }, [classId, retry]);
  if (state.status === "loading")
    return <WorkProgress label="시청 증빙을 불러오는 중입니다…" />;
  if (state.status === "error")
    return (
      <div className={s.empty}>
        <p role="alert">{state.message}</p>
        <button
          type="button"
          className={ws.outlineButton}
          onClick={() => {
            setState({ status: "loading" });
            setRetry(retry + 1);
          }}
        >
          다시 불러오기
        </button>
      </div>
    );
  return <ClassRoster data={state.data} />;
}

function LessonChoices({
  lessons,
  selected,
  onSelect,
}: {
  lessons: TeacherWatchLesson[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ul className={s.lessonOptions}>
      {lessons.map((lesson) => (
        <li key={lesson.progressId}>
          <button
            type="button"
            aria-current={lesson.progressId === selected}
            onClick={() => onSelect(lesson.progressId)}
          >
            <time dateTime={lesson.recordedDate}>
              {shortDate(lesson.recordedDate)}
            </time>
            <span>
              <strong>{lesson.title}</strong>
              <small>
                {lesson.withoutCurrent === null
                  ? "게시 강의 없음"
                  : `현재 증빙 없음 ${lesson.withoutCurrent}명`}
              </small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ClassRoster({ data }: { data: TeacherWatchEvidence }) {
  const [selection, setSelection] = useState<{
    progressId: string | undefined;
    lectureId?: string;
  }>({ progressId: data.lessons[0]?.progressId });
  const lesson =
    data.lessons.find((entry) => entry.progressId === selection.progressId) ??
    data.lessons[0];
  if (!lesson) return <p className={s.empty}>반 공통 진도 기록이 없습니다.</p>;
  const selectProgress = (progressId: string) => setSelection({ progressId });

  return (
    <>
      <p className={s.asOf}>
        학생 {data.studentCount}명 · 조회 기준 {kstDateTimeLabel(data.asOf)}
      </p>
      <div className={s.layout}>
        <aside className={s.lessonList} aria-label="최근 진도 차시">
          <div className={s.listHead}>
            <h3>최근 진도</h3>
            <span>{data.lessons.length}차시</span>
          </div>
          <LessonChoices
            lessons={data.lessons}
            selected={lesson.progressId}
            onSelect={selectProgress}
          />
          {data.lessons.some(
            (entry) =>
              entry.lectures.filter((lecture) => lecture.published).length > 1,
          ) && (
            <p className={s.listNote}>
              현재 증빙 없음 수는 첫 게시 강의 기준입니다.
            </p>
          )}
        </aside>
        <LessonRoster
          lesson={lesson}
          data={data}
          lectureId={selection.lectureId}
          onSelectLecture={(lectureId) =>
            setSelection({ progressId: lesson.progressId, lectureId })
          }
          mobilePicker={
            <WatchPicker label="차시 고르기" title="최근 진도 차시 고르기">
              {(close) => (
                <LessonChoices
                  lessons={data.lessons}
                  selected={lesson.progressId}
                  onSelect={(id) => {
                    selectProgress(id);
                    close();
                  }}
                />
              )}
            </WatchPicker>
          }
        />
      </div>
      <footer className={s.notes}>
        <p>
          시청 완료는 현재 판본의 확인 진도 95% 이상과 서버 재생 시간 영상
          길이의 절반 이상을 모두 충족한 경우입니다.
        </p>
        <p>미확인량은 건너뛴 뒤 아직 확인되지 않은 구간의 길이입니다.</p>
      </footer>
    </>
  );
}

function LessonRoster({
  lesson,
  data,
  lectureId,
  onSelectLecture,
  mobilePicker,
}: {
  lesson: TeacherWatchLesson;
  data: TeacherWatchEvidence;
  lectureId?: string;
  onSelectLecture: (id: string) => void;
  mobilePicker: ReactNode;
}) {
  const lecture =
    lesson.lectures.find((entry) => entry.id === lectureId) ??
    lesson.lectures.find((entry) => entry.published) ??
    lesson.lectures[0];
  const deadline = lesson.deadline;
  return (
    <section className={s.roster} aria-label="강의별 시청 명단">
      <header className={s.lessonHeader}>
        <div>
          <p className={s.meta}>
            {formatDayWithWeekday(lesson.recordedDate)} 진도
            {lecture?.revision &&
              ` · 현재 ${lecture.revision.number}판 · ${watchDuration(lecture.revision.durationMs)}`}
            {lecture && !lecture.published && " · 게시 내림"}
          </p>
          <h3>{lesson.title}</h3>
          {lecture && lecture.title !== lesson.title && (
            <p className={s.lectureTitle}>{lecture.title}</p>
          )}
          <p className={s.deadline}>
            <strong>
              {deadline
                ? `기한 ${shortDate(deadline.date)} 00:00 전`
                : "기한 미정"}
            </strong>
            <small>
              {deadline
                ? deadlineBasis[deadline.source] + " · KST"
                : "다음 수업일 근거 없음"}
            </small>
          </p>
        </div>
        <div className={s.mobilePicker}>{mobilePicker}</div>
      </header>
      {lesson.lectures.length > 1 && (
        <div className={s.lecturePicker}>
          <WatchPicker label="강의 고르기" title="차시 강의 고르기">
            {(close) => (
              <ul className={s.classOptions}>
                {lesson.lectures.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      aria-current={lecture?.id === entry.id}
                      onClick={() => {
                        onSelectLecture(entry.id);
                        close();
                      }}
                    >
                      {entry.title}
                      {entry.published ? "" : " · 게시 내림"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </WatchPicker>
        </div>
      )}
      {lecture ? (
        <EvidenceRoster
          key={lesson.progressId + ":" + lecture.id}
          data={data}
          lesson={lesson}
          lecture={lecture}
        />
      ) : (
        <p className={s.empty}>이 차시에 게시된 강의가 없습니다.</p>
      )}
    </section>
  );
}

const filters = [
  { id: "all", label: "전체", includes: () => true },
  {
    id: "missing",
    label: "현재 증빙 없음",
    includes: (student: TeacherWatchStudent) => !student.current,
  },
  {
    id: "on-time",
    label: "기한 내 완료",
    includes: (student: TeacherWatchStudent) => student.status === "on-time",
  },
  {
    id: "unverified",
    label: "미확인 2분 이상",
    includes: (student: TeacherWatchStudent) =>
      (student.current?.unverifiedMs ?? 0) >= LARGE_UNVERIFIED_MS,
  },
] as const;

const complete = (student: TeacherWatchStudent) =>
  student.status === "on-time" || student.status === "complete-undetermined";
const followOrder = [
  ["no-record"],
  ["legacy-only", "previous-complete", "previous-only"],
  ["partial"],
];

function EvidenceRoster({
  data,
  lesson,
  lecture,
}: {
  data: TeacherWatchEvidence;
  lesson: TeacherWatchLesson;
  lecture: TeacherWatchLecture;
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  );
  const students = lecture.students;
  const visible = students.filter(
    filters.find((entry) => entry.id === filter)!.includes,
  );
  const completed = visible.filter(complete);
  const follow = followOrder.flatMap((states) =>
    visible.filter((row) => states.includes(row.status)),
  );
  const late = visible.filter((row) => row.status === "late");
  const headingCount = (subset: number, total: number) =>
    subset === total ? `${total}명` : `${subset}명 / ${total}명`;
  const renderRows = (rows: TeacherWatchStudent[]) => (
    <ul className={s.students}>
      {rows.map((student) => (
        <StudentRow
          key={student.studentId}
          student={student}
          revision={lecture.revision}
          open={selectedStudentId === student.studentId}
          onToggle={() =>
            setSelectedStudentId(
              selectedStudentId === student.studentId
                ? null
                : student.studentId,
            )
          }
        />
      ))}
    </ul>
  );
  return (
    <>
      <div className={s.report}>
        <div>
          <strong>
            {data.className} · {lecture.title} · {students.length}명
          </strong>
          <small>선택한 차시 · 반 전체 현재 값</small>
        </div>
        <button
          type="button"
          className={ws.outlineButton}
          disabled={!students.length}
          onClick={() =>
            downloadExport(
              new Blob([watchEvidenceCsv(data, lesson, lecture)], {
                type: "text/csv;charset=utf-8",
              }),
              `시청 증빙 ${data.className} ${lesson.recordedDate} ${lecture.title}.csv`,
            )
          }
        >
          <Icon name="save" size={16} /> CSV 내보내기
        </button>
      </div>
      <div className={s.filters} role="group" aria-label="학생 증빙 상태">
        {filters.map(({ id, label, includes }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => {
              setFilter(id);
              setSelectedStudentId(null);
            }}
          >
            {label}{" "}
            <strong>
              {id === "missing"
                ? lecture.counts.withoutCurrent
                : students.filter(includes).length}
            </strong>
          </button>
        ))}
      </div>
      <p className={s.resultLine} aria-live="polite">
        학생 <strong>{visible.length}명</strong> / 반 {data.studentCount}명
      </p>
      {visible.length > 0 && (
        <div className={s.columns} aria-hidden="true">
          <span>학생</span>
          <span>시청 상태</span>
          <span>확인 진도 · 미확인량</span>
        </div>
      )}
      {follow.length + late.length > 0 && (
        <section aria-label="후속 확인">
          <h4 className={s.groupHead}>
            후속 확인{" "}
            <span>
              {headingCount(
                follow.length + late.length,
                lecture.counts.followUp,
              )}
            </span>
          </h4>
          {renderRows(follow)}
          {late.length > 0 && (
            <details
              className={s.lateGroup}
              open={lesson.deadline?.date === data.today}
            >
              <summary>
                기한 뒤 완료 {late.length}명 <Icon name="down" size={14} />
              </summary>
              {renderRows(late)}
            </details>
          )}
        </section>
      )}
      {completed.length > 0 && (
        <section aria-label="완료">
          <h4 className={s.groupHead}>
            완료{" "}
            <span>
              {headingCount(
                completed.length,
                students.length - lecture.counts.followUp,
              )}
            </span>
          </h4>
          {renderRows(completed)}
        </section>
      )}
      {visible.length === 0 && (
        <p className={s.empty}>
          {students.length
            ? "이 조건에 맞는 학생이 없습니다."
            : "이 반의 학생이 없습니다."}
        </p>
      )}
    </>
  );
}

const statusTone: Record<TeacherWatchStudent["status"], string> = {
  "no-record": "muted",
  "legacy-only": "muted",
  "previous-only": "muted",
  "previous-complete": "active",
  partial: "active",
  late: "warning",
  "on-time": "done",
  "complete-undetermined": "done",
};

function StudentRow({
  student,
  revision,
  open,
  onToggle,
}: {
  student: TeacherWatchStudent;
  revision: TeacherWatchLecture["revision"];
  open: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const { name, current, deadlineStatus, status } = student;
  const warning = (current?.unverifiedMs ?? 0) >= LARGE_UNVERIFIED_MS;
  const tone = status === "partial" && warning ? "warning" : statusTone[status];
  const label =
    status === "partial" && warning
      ? "일부 시청 · 미확인 많음"
      : watchStatusLabel[status];
  return (
    <li data-open={open}>
      <div className={s.studentRow}>
        <strong className={s.studentName}>{name}</strong>
        <div className={s.rowStatus}>
          <span data-tone={tone}>
            {status === "late" && current?.completedAt ? (
              <>
                {label} ·{" "}
                <time dateTime={current.completedAt}>
                  {shortWatchTime(current.completedAt)}
                </time>
              </>
            ) : (
              label
            )}
          </span>
          {deadlineStatus === "before" && <small>기한 전</small>}
        </div>
        <div className={s.measures}>
          {current ? (
            <>
              <strong>{current.percent}%</strong>
              {current.unverifiedMs > 0 && (
                <small data-tone={warning ? "warning" : undefined}>
                  미확인 {watchDuration(current.unverifiedMs)}
                </small>
              )}
            </>
          ) : (
            <small>확인량 —</small>
          )}
        </div>
        <button
          type="button"
          className={s.detailButton}
          aria-label={name + " 상세"}
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={onToggle}
        >
          {open ? "접기" : "상세"} <Icon name="down" size={14} />
        </button>
      </div>
      {open && (
        <ConceptWatchDetails id={id} student={student} revision={revision} />
      )}
    </li>
  );
}
