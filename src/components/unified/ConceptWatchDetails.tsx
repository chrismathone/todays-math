import type { ReactNode } from "react";
import type {
  TeacherWatchLecture,
  TeacherWatchStudent,
} from "@/contracts/teacherWatchEvidence.contract";
import {
  deadlineLabels,
  shortWatchTime,
  watchDuration,
  watchPosition,
} from "./conceptWatchFormat";
import s from "./ConceptWatchEvidence.module.css";

function Fields({
  items,
}: {
  items: ReadonlyArray<readonly [string, ReactNode]>;
}) {
  return (
    <dl className={s.detailFields}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

const at = (timestamp: string | null | undefined) =>
  timestamp ? (
    <time dateTime={timestamp}>{shortWatchTime(timestamp)}</time>
  ) : null;

function Timeline({
  current,
  durationMs,
}: {
  current: TeacherWatchStudent["current"];
  durationMs: number | undefined;
}) {
  if (!current?.timeline || !durationMs)
    return <p className={s.timeline}>구간 자료 없음</p>;
  const gaps = current.timeline.filter((part) => part.kind === "unverified");
  return (
    <div className={s.timeline}>
      <ul className={s.legend} aria-label="영상 구간 범례">
        <li data-kind="confirmed">확인 구간</li>
        <li data-kind="unverified">미확인 구간</li>
        <li data-kind="other">그 외</li>
      </ul>
      <div className={s.strip} aria-hidden="true">
        {current.timeline.map(({ kind, startMs, endMs }) => (
          <span
            key={startMs}
            data-kind={kind}
            style={{ width: `${((endMs - startMs) * 100) / durationMs}%` }}
          />
        ))}
      </div>
      <div className={s.axis} aria-hidden="true">
        <span>0:00</span>
        <span>{watchPosition(durationMs / 2)}</span>
        <span>{watchPosition(durationMs)}</span>
      </div>
      {gaps.length ? (
        <p className={s.gaps}>
          <strong>미확인 구간</strong>
          {gaps.map(({ startMs, endMs }, i) => (
            <span key={startMs}>
              {watchPosition(startMs, true)}–{watchPosition(endMs, true)}
              {i < gaps.length - 1 && ","}
            </span>
          ))}
        </p>
      ) : (
        <p className={s.gaps}>미확인 구간 없음</p>
      )}
    </div>
  );
}

export function ConceptWatchDetails({
  id,
  student,
  revision,
}: {
  id: string;
  student: TeacherWatchStudent;
  revision: TeacherWatchLecture["revision"];
}) {
  const { current, previous, legacy, deadlineStatus, name } = student;
  const label = name + " 시청 상세";
  return (
    <section id={id} className={s.detail} aria-label={label}>
      <div className={s.detailHeading}>
        <h4>{label}</h4>
        {revision && <span>현재 {revision.number}판</span>}
      </div>
      <div className={s.detailLayout}>
        <div className={s.review}>
          <h5>교사 확인</h5>
          <Fields
            items={[
              ["미확인량", current && watchDuration(current.unverifiedMs)],
              ["기한 판정", deadlineLabels[deadlineStatus]],
            ]}
          />
          <Timeline current={current} durationMs={revision?.durationMs} />
        </div>
        <div className={s.current}>
          <h5>현재 판본의 증빙</h5>
          {current ? (
            <Fields
              items={[
                ["시작", at(current.startedAt)],
                ["마지막 시청", at(current.lastWatchedAt)],
                ["완료 시각", at(current.completedAt)],
                ["확인량", watchDuration(current.coveredMs)],
                ["서버 재생", watchDuration(current.playMs)],
              ]}
            />
          ) : (
            <p>현재 증빙 없음</p>
          )}
        </div>
      </div>
      {previous.map((record) => (
        <div className={s.prior} key={record.revision.id}>
          <h5>이전 판본 {record.revision.number}판</h5>
          <Fields
            items={[
              ["시작", at(record.startedAt)],
              ["마지막 시청", at(record.lastWatchedAt)],
              ["완료 시각", at(record.completedAt)],
              ["확인량", watchDuration(record.coveredMs)],
              ["미확인량", watchDuration(record.unverifiedMs)],
              ["서버 재생", watchDuration(record.playMs)],
            ]}
          />
        </div>
      ))}
      {legacy && (
        <div className={s.prior}>
          <h5>옛 방식 시청 기록</h5>
          <Fields
            items={[
              ["최대 위치", watchDuration(legacy.maxSeconds * 1000)],
              ["표시 진도율", legacy.percent + "%"],
              ["당시 완료 표시", legacy.displayedComplete ? "있음" : "없음"],
              ["저장", at(legacy.savedAt)],
            ]}
          />
        </div>
      )}
    </section>
  );
}
