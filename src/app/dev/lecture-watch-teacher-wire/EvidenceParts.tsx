"use client";

import { useRef, useState } from "react";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import ws from "@/components/unified/Workroom.module.css";
import {
  AS_OF,
  CLASS_NAME,
  deadlineStatus,
  duration,
  percent,
  watchStatus,
  type Evidence,
} from "./fixture";
import s from "./Wire.module.css";

export function Status({ row }: { row: Evidence }) {
  const status = watchStatus(row);
  const tone = {
    "기한 내 완료": "done",
    "완료 · 기한 미정": "done",
    "기한 밖 완료": "warning",
    "미확인 많음": "warning",
    "교체 후 다시 보기": "warning",
    "일부 시청": "active",
    "옛 기록만": "neutral",
    "시청 기록 없음": "empty",
  }[status];
  return (
    <span className={s.status} data-tone={tone}>
      {status}
    </span>
  );
}

export function Deadline({ row }: { row: Evidence }) {
  const { lesson } = row;
  return (
    <span className={s.meta}>
      {lesson.deadline
        ? lesson.deadline + " 전 · " + lesson.basis
        : "기한 미정 · 다음 수업일 근거 없음"}
    </span>
  );
}

export function Coverage({ row }: { row: Evidence }) {
  const { current, lesson } = row;
  if (!current) return <span className={s.meta}>확인량 —</span>;
  return (
    <div className={s.coverage}>
      <span>
        <b>확인 {percent(current.covered, lesson.seconds)}</b>
        {current.unverified > 0 && (
          <small>미확인 {duration(current.unverified)}</small>
        )}
      </span>
      <div className={s.track} aria-hidden="true">
        <i style={{ width: percent(current.covered, lesson.seconds) }} />
      </div>
    </div>
  );
}

export function EvidenceDetail({
  row,
  onClose,
}: {
  row: Evidence;
  onClose?: () => void;
}) {
  const { current, previous, legacy, lesson } = row;
  const fields = [
    ["시작", current?.start],
    ["마지막 시청", current?.last],
    [
      "확인량",
      current &&
        duration(current.covered) +
          " / " +
          duration(lesson.seconds) +
          " (" +
          percent(current.covered, lesson.seconds) +
          ")",
    ],
    ["미확인량", current && duration(current.unverified)],
    ["서버 재생 시간", current && duration(current.played)],
    ["완료 시각", current?.completed],
    ["기한 판정", deadlineStatus(row)],
  ];
  return (
    <section className={s.detail} aria-label="선택한 시청 기록">
      <div className={s.detailHead}>
        <div>
          <h3>
            {row.student} · {lesson.title}
          </h3>
          <p className={s.meta}>
            현재 판본 {lesson.revision} · {duration(lesson.seconds)} ·{" "}
            <Deadline row={row} />
          </p>
        </div>
        {onClose && (
          <button type="button" className={ws.outlineButton} onClick={onClose}>
            상세 접기
          </button>
        )}
      </div>
      <Status row={row} />
      <dl className={s.fields}>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      {legacy && (
        <p className={s.history}>
          <b>옛 방식 시청 기록</b> · 최대 위치 {duration(legacy.position)} ·
          표시 진도율 {legacy.percent}% · 당시 완료 표시{" "}
          {legacy.displayedComplete ? "있음" : "없음"} · 저장 {legacy.saved}.
          증빙 완료·기한 판정에 합산하지 않습니다.
        </p>
      )}
      {previous && (
        <p className={s.history}>
          <b>이전 판본 {lesson.revision - 1}</b> · 시작 {previous.start} ·
          마지막 {previous.last} · 확인 {duration(previous.covered)} · 미확인{" "}
          {duration(previous.unverified)} · 완료 {previous.completed}. 현재
          판본은 독립적으로 집계합니다.
        </p>
      )}
    </section>
  );
}

type Frozen = { at: string; scope: string; rows: readonly Evidence[] };

function downloadCsv(scope: string, rows: readonly Evidence[]) {
  const lines = [
    [
      "반",
      "학생",
      "차시",
      "진도일(KST)",
      "현재 판본",
      "영상 길이(초)",
      "시작(KST)",
      "마지막 시청(KST)",
      "확인량(초)",
      "미확인량(초)",
      "서버 재생 시간(초)",
      "증빙 완료(KST)",
      "기한(KST)",
      "기한 근거",
      "기한 판정",
      "시청 상태",
      "옛 최대 위치(초)",
      "옛 표시 진도율",
      "옛 완료 표시",
      "옛 저장(KST)",
      "이전 판본",
      "이전 판본 완료(KST)",
    ],
    ...rows.map(({ lesson, student, current, legacy, previous }) => [
      CLASS_NAME,
      student,
      lesson.title,
      lesson.day,
      lesson.revision,
      lesson.seconds,
      current?.start,
      current?.last,
      current?.covered,
      current?.unverified,
      current?.played,
      current?.completed,
      lesson.deadline,
      lesson.basis,
      deadlineStatus({ lesson, current, student, legacy, previous }),
      watchStatus({ lesson, current, student, legacy, previous }),
      legacy?.position,
      legacy?.percent,
      legacy?.displayedComplete,
      legacy?.saved,
      previous ? lesson.revision - 1 : null,
      previous?.completed,
    ]),
  ];
  const csv = lines
    .map((line) =>
      line
        .map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"')
        .join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = scope.replace(/[\s·/]+/g, "-") + "-시청증빙-예시.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReportPaper({ rows }: { rows: readonly Evidence[] }) {
  return (
    <article className={s.paper}>
      <h3>강의 시청 리포트</h3>
      <p>
        {CLASS_NAME} · {rows[0]?.student} · {AS_OF} KST
      </p>
      <table>
        <thead>
          <tr>
            <th>차시 · 판본</th>
            <th>확인량</th>
            <th>미확인량</th>
            <th>기한 판정</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.lesson.id}>
              <td>
                {row.lesson.title} · {row.lesson.revision}판
              </td>
              <td>
                {row.current
                  ? percent(row.current.covered, row.lesson.seconds)
                  : "—"}
              </td>
              <td>{row.current ? duration(row.current.unverified) : "—"}</td>
              <td>
                {deadlineStatus(row)}
                <br />
                {watchStatus(row)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        완료는 현재 영상의 확인 진도 95% 이상과 서버 재생 시간 영상 길이의 절반
        이상을 뜻합니다.
      </p>
    </article>
  );
}

export function ReportActions({
  scope,
  rows,
}: {
  scope: string;
  rows: readonly Evidence[];
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [frozen, setFrozen] = useState<Frozen | null>(null);
  const [student, setStudent] = useState<Evidence["student"]>(rows[0]!.student);
  const students = Array.from(new Set(rows.map((row) => row.student)));
  const preview = rows.filter((row) => row.student === student);
  const reportRows = frozen?.rows ?? preview;
  return (
    <div className={s.reportActions}>
      <div>
        <b>
          {scope} · {rows.length}건
        </b>
        <p className={s.meta}>
          CSV는 현재 값 · 학부모 리포트는 발행 시점 값 고정
        </p>
      </div>
      <div className={s.actions}>
        <button
          type="button"
          className={ws.outlineButton}
          onClick={() => downloadCsv(scope, rows)}
        >
          <Icon name="save" size={16} />
          CSV 내보내기
        </button>
        <button
          ref={opener}
          type="button"
          aria-haspopup="dialog"
          className={ws.primaryButton}
          onClick={() => setOpen(true)}
        >
          {frozen ? "고정 예시 다시 보기" : "발행 값 미리보기"}
        </button>
      </div>
      {open && (
        <PickerDialog
          title="학부모 리포트 발행 값"
          size="fit"
          width="wide"
          doneTone="plain"
          returnFocus={opener}
          onClose={() => setOpen(false)}
        >
          <div className={s.reportDialog}>
            {!frozen && students.length > 1 && (
              <label className={s.studentField}>
                리포트 학생
                <select
                  value={student}
                  onChange={(event) =>
                    setStudent(
                      students.find((name) => name === event.target.value) ??
                        students[0]!,
                    )
                  }
                >
                  {students.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
            )}
            <p>
              <b>{frozen ? "발행 값 고정 예시" : "발행 전 검토"}</b> ·{" "}
              {frozen?.scope ?? scope} · {reportRows[0]?.student} · 기준{" "}
              {frozen?.at ?? AS_OF} KST
            </p>
            <p className={s.meta}>
              반·학생, 진도 기록일, 강의와 판본, 기한·근거, 시청량·완료와 판정을
              함께 고정합니다. 예시 발행은 이 화면에서만 확인할 수 있습니다.
            </p>
            <PaperStrip
              maxScale={0.52}
              hint="학부모에게 보이는 표본 · 지면을 누르면 확대"
              pages={[
                {
                  key: "parent",
                  node: <ReportPaper rows={reportRows} />,
                  caption: "학부모 시청 리포트",
                  enlargeLabel: "학부모 리포트 확대",
                },
              ]}
            />
            <div className={s.actions}>
              {frozen ? (
                <button
                  type="button"
                  className={ws.outlineButton}
                  onClick={() =>
                    downloadCsv(frozen.scope + " 고정 예시", frozen.rows)
                  }
                >
                  고정 값 CSV 내보내기
                </button>
              ) : (
                <button
                  type="button"
                  className={ws.primaryButton}
                  onClick={() =>
                    setFrozen({
                      at: AS_OF,
                      scope,
                      rows: structuredClone(preview),
                    })
                  }
                >
                  예시 발행 · 값 고정
                </button>
              )}
            </div>
          </div>
        </PickerDialog>
      )}
    </div>
  );
}
