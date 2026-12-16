import type { ReactNode } from "react";
import {
  deadlineStatus,
  duration,
  percent,
  watchStatus,
  type Evidence,
} from "../lecture-watch-teacher-wire/fixture";
import { lectureSegments, type HiFiVariant } from "./variants";
import s from "./HiFi.module.css";

const statusTones = {
  "기한 내 완료": "done",
  "완료 · 기한 미정": "done",
  "기한 밖 완료": "warning",
  "미확인 많음": "warning",
  "교체 후 다시 보기": "revision",
  "일부 시청": "active",
  "옛 기록만": "legacy",
  "시청 기록 없음": "empty",
} as const;

export function toneOf(row: Evidence) {
  return statusTones[watchStatus(row)];
}

export function RowStatus({ row }: { row: Evidence }) {
  return (
    <span className={s.status} data-tone={toneOf(row)}>
      {watchStatus(row)}
    </span>
  );
}

function timestamp(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function SegmentLegend({ timeline }: { timeline: boolean }) {
  return (
    <ul
      className={s.legend}
      aria-label={timeline ? "영상 구간 범례" : "확인량 막대 범례"}
    >
      <li data-kind="confirmed">{timeline ? "확인 구간" : "확인량"}</li>
      <li data-kind="unverified">{timeline ? "미확인 구간" : "미확인량"}</li>
      <li data-kind="unseen">그 외</li>
    </ul>
  );
}

function CoverageBar({ row }: { row: Evidence }) {
  const { current, lesson } = row;
  if (!current) return <span className={s.missing}>확인량 —</span>;
  const verified = (current.covered / lesson.seconds) * 100;
  const unverified = (current.unverified / lesson.seconds) * 100;
  return (
    <div className={s.measurement}>
      <div className={s.measureLabels}>
        <strong>확인 {percent(current.covered, lesson.seconds)}</strong>
        <span data-warning={current.unverified >= 120}>
          미확인 {timestamp(current.unverified)}
        </span>
      </div>
      <div className={s.bar} aria-hidden="true">
        <span data-kind="confirmed" style={{ inlineSize: verified + "%" }} />
        <span data-kind="unverified" style={{ inlineSize: unverified + "%" }} />
      </div>
    </div>
  );
}

function SegmentStrip({
  row,
  showAxis = false,
}: {
  row: Evidence;
  showAxis?: boolean;
}) {
  const segments = lectureSegments(row);
  return (
    <div>
      <div className={s.segmentStrip} aria-hidden="true">
        {segments.map(({ kind, start, end }) => (
          <span
            key={start}
            data-kind={kind}
            style={{
              flexBasis: ((end - start) / row.lesson.seconds) * 100 + "%",
            }}
          />
        ))}
      </div>
      {showAxis && (
        <div className={s.axis} aria-hidden="true">
          <span>0:00</span>
          <span>{timestamp(Math.floor(row.lesson.seconds / 2))}</span>
          <span>{timestamp(row.lesson.seconds)}</span>
        </div>
      )}
    </div>
  );
}

export function RowMeasure({
  row,
  variant,
}: {
  row: Evidence;
  variant: HiFiVariant;
}) {
  const { current } = row;
  if (variant === "3") return <CoverageBar row={row} />;
  if (variant === "4")
    return current ? (
      <div className={s.measurement}>
        <SegmentStrip row={row} />
        <div className={s.measureLabels}>
          <b>확인 {percent(current.covered, row.lesson.seconds)}</b>
          <span data-warning={current.unverified >= 120}>
            미확인 {timestamp(current.unverified)}
          </span>
        </div>
      </div>
    ) : (
      <span className={s.missing}>현재 판본 구간 —</span>
    );
  if (variant === "5")
    return (
      <div className={s.rowDates}>
        <span>
          <small>시작</small> {current?.start ?? "—"}
        </span>
        <span>
          <small>마지막</small> {current?.last ?? "—"}
        </span>
      </div>
    );
  if (!current) return <span className={s.missing}>확인량 —</span>;
  return (
    <div className={s.compactMeasure}>
      <b>{percent(current.covered, row.lesson.seconds)}</b>
      {current.unverified > 0 && (
        <span data-warning={current.unverified >= 120}>
          미확인 {duration(current.unverified)}
        </span>
      )}
    </div>
  );
}

function DetailsFields({
  items,
}: {
  items: readonly (readonly [string, ReactNode])[];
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

function PriorRecords({ row }: { row: Evidence }) {
  const { legacy, previous, lesson } = row;
  if (previous)
    return (
      <div className={s.prior}>
        <h4>
          이전 판본 {lesson.revision - 1}판 <span>완료 이력</span>
        </h4>
        <p>
          시작 {previous.start} · 마지막 {previous.last} · 완료{" "}
          {previous.completed}
        </p>
        <p>
          확인 {duration(previous.covered)} · 미확인{" "}
          {duration(previous.unverified)} · 서버 재생{" "}
          {duration(previous.played)}
        </p>
        <p>이전 판본의 완료는 현재 판본에 합산하지 않습니다.</p>
      </div>
    );
  return legacy ? (
    <div className={s.prior}>
      <h4>옛 방식 시청 기록</h4>
      <p>
        최대 위치 {duration(legacy.position)} · 표시 진도율 {legacy.percent}% ·
        당시 완료 표시 {legacy.displayedComplete ? "있음" : "없음"} · 저장{" "}
        {legacy.saved}
      </p>
      <p>당시 영상 판본과 증빙 구간은 확인할 수 없습니다.</p>
    </div>
  ) : null;
}

export function RosterDetails({
  row,
  variant,
}: {
  row: Evidence;
  variant: HiFiVariant;
}) {
  const { current, lesson } = row;
  const timeFields = [
    ["시작", current?.start],
    ["마지막 시청", current?.last],
    ["완료 시각", current?.completed],
  ] as const;
  const measures = [
    ["확인량", current && duration(current.covered)],
    ["미확인량", current && duration(current.unverified)],
    ["서버 재생", current && duration(current.played)],
  ] as const;
  const deadline = ["기한 판정", deadlineStatus(row)] as const;
  const gaps =
    variant === "4"
      ? lectureSegments(row).filter((segment) => segment.kind === "unverified")
      : [];
  const currentLabel =
    "현재 " + lesson.revision + "판" + (current ? "" : " · 시청 증빙 없음");
  return (
    <section className={s.detail} aria-label={row.student + " 시청 상세"}>
      <div className={s.detailHeading}>
        <h3>
          {variant === "5" ? "판본별 시청 기록" : row.student + " 시청 상세"}
        </h3>
        <span>{currentLabel}</span>
      </div>
      {variant === "4" && current && (
        <div className={s.timelineDetail}>
          <SegmentStrip row={row} showAxis />
          {gaps.length > 0 ? (
            <p>
              <b>미확인 구간</b>{" "}
              {gaps
                .map(
                  ({ start, end }) => timestamp(start) + "–" + timestamp(end),
                )
                .join(", ")}
            </p>
          ) : (
            <p>미확인 구간 없음</p>
          )}
        </div>
      )}
      {variant === "2" ? (
        <div className={s.reviewDetail}>
          <div>
            <h4>교사 확인</h4>
            <DetailsFields items={[measures[1], deadline]} />
          </div>
          <div>
            <h4>현재 판본의 증빙</h4>
            <DetailsFields items={[...timeFields, measures[0], measures[2]]} />
          </div>
        </div>
      ) : variant === "5" ? (
        <div className={s.revisions}>
          <div className={s.current}>
            <h4>{currentLabel}</h4>
            <DetailsFields items={[...timeFields, ...measures, deadline]} />
          </div>
          <PriorRecords row={row} />
        </div>
      ) : (
        <DetailsFields items={[...timeFields, ...measures, deadline]} />
      )}
      {variant !== "5" && <PriorRecords row={row} />}
    </section>
  );
}
