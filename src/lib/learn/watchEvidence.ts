import {
  addDays,
  weekdayOf,
  type ProgressPlanRule,
} from "@/lib/daily/progressPlan";

const MAX_GAP_MS = 20_000;
export const POSITION_TOLERANCE_MS = 500;
const MAX_RATE = 2;

export type Interval = readonly [number, number];
type Revision = { id: string; durationMs: number };
export type WatchReport = {
  receivedAtMs: number;
  positionMs: number;
  playbackRate: number;
  kind:
    | "playing"
    | "heartbeat"
    | "paused"
    | "ended"
    | "hidden"
    | "buffering"
    | "error"
    | "rate"
    | "seek";
};
type WatchPoint = Pick<WatchReport, "positionMs" | "receivedAtMs">;

export function isContinuousWatchKind(kind: string): boolean {
  return kind === "playing" || kind === "heartbeat" || kind === "rate";
}

type Observation = {
  revisionId: string;
  receivedAtMs: number;
  accepted: boolean;
  media: Interval | null;
  time: Interval | null;
  skip: Interval | null;
};

/** 수신 순서가 확정된 한 세션에서 서버 수신 시각으로 판단한다. */
export function classifyReport(
  revision: Revision,
  previous: WatchReport | null,
  current: WatchReport,
  runStart?: WatchPoint,
): Observation {
  const result: Observation = {
    revisionId: revision.id,
    receivedAtMs: current.receivedAtMs,
    accepted: false,
    media: null,
    time: null,
    skip: null,
  };
  if (
    !previous ||
    !Number.isSafeInteger(revision.durationMs) ||
    revision.durationMs <= 0
  )
    return result;

  const clamp = (position: number) =>
    Math.min(revision.durationMs, Math.max(0, position));
  const start = clamp(previous.positionMs);
  const end = clamp(current.positionMs);
  const distance = end - start;
  const elapsed = current.receivedAtMs - previous.receivedAtMs;
  const continuous = isContinuousWatchKind(previous.kind);
  const skipTolerance = continuous ? 0 : POSITION_TOLERANCE_MS;
  if (distance > skipTolerance && (elapsed > 0 || current.kind === "seek"))
    result.skip = [start, end];
  if (
    !continuous ||
    elapsed <= 0 ||
    elapsed > MAX_GAP_MS ||
    current.kind === "playing"
  )
    return result;
  if (
    !(previous.playbackRate > 0 && previous.playbackRate <= MAX_RATE) ||
    !(current.playbackRate > 0 && current.playbackRate <= MAX_RATE)
  )
    return result;
  if (current.kind === "seek" && distance > 0) return result;

  // 직전 수신이 늦어도 묶음 전체의 경과 시간으로 판단하고, 여유는 한 번만 적용한다.
  const baseline = runStart ?? previous;
  const runElapsed = current.receivedAtMs - baseline.receivedAtMs;
  const runDistance = end - clamp(baseline.positionMs);
  if (runDistance > runElapsed * MAX_RATE + POSITION_TOLERANCE_MS)
    return result;

  result.accepted = true;
  result.skip = null;
  if (distance !== 0)
    result.time = [previous.receivedAtMs, current.receivedAtMs];
  if (distance > 0) result.media = [start, end];
  return result;
}

/** 정렬된 합집합에 구간 하나를 합치고 새로 늘어난 길이를 돌려준다. */
function addInterval(intervals: Interval[], interval: Interval | null): number {
  if (!interval) return 0;
  let [start, end] = interval;
  let first = 0;
  while (first < intervals.length && intervals[first]![1] < start) first++;
  let next = first;
  let removed = 0;
  while (next < intervals.length && intervals[next]![0] <= end) {
    const [left, right] = intervals[next++]!;
    removed += right - left;
    start = Math.min(start, left);
    end = Math.max(end, right);
  }
  intervals.splice(first, next - first, [start, end]);
  return end - start - removed;
}

/** 정렬된 두 합집합의 교집합 길이. */
function overlapLength(
  left: readonly Interval[],
  right: readonly Interval[],
): number {
  let total = 0;
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const [aStart, aEnd] = left[i]!;
    const [bStart, bEnd] = right[j]!;
    total += Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
    if (aEnd <= bEnd) i++;
    else j++;
  }
  return total;
}

type StoredSummary = {
  revisionId: string;
  completedAtMs: number | null;
  coveredIntervals: readonly Interval[];
  skipIntervals: readonly Interval[];
  playMs: number;
  firstWatchedAtMs: number | null;
  lastWatchedAtMs: number | null;
};

/** 최근 시간 구간은 이미 요약에 반영된 값이며 새 보고와의 겹침만 제거한다. */
export function summarizeWatch(
  revision: Revision,
  observations: readonly Observation[],
  previous?: StoredSummary,
  recentTimes: readonly Interval[] = [],
) {
  const prior = previous?.revisionId === revision.id ? previous : undefined;
  const media: Interval[] = [...(prior?.coveredIntervals ?? [])];
  const time: Interval[] = [];
  for (const interval of prior ? recentTimes : []) addInterval(time, interval);
  const skipped: Interval[] = [...(prior?.skipIntervals ?? [])];
  const length = (ranges: readonly Interval[]) =>
    ranges.reduce((total, [start, end]) => total + end - start, 0);
  let coveredMs = length(media);
  let playMs = prior?.playMs ?? 0;
  let skippedMs = length(skipped);
  let completedAtMs = prior?.completedAtMs ?? null;
  let firstWatchedAtMs = prior?.firstWatchedAtMs ?? null;
  let lastWatchedAtMs = prior?.lastWatchedAtMs ?? null;

  const ordered = observations
    .filter((event) => event.revisionId === revision.id)
    .sort((a, b) => a.receivedAtMs - b.receivedAtMs);
  for (const event of ordered) {
    coveredMs += addInterval(media, event.media);
    playMs += addInterval(time, event.time);
    skippedMs += addInterval(skipped, event.skip);
    if (event.time) {
      firstWatchedAtMs = Math.min(
        firstWatchedAtMs ?? event.time[0],
        event.time[0],
      );
      lastWatchedAtMs = Math.max(
        lastWatchedAtMs ?? event.time[1],
        event.time[1],
      );
    }
    if (
      completedAtMs === null &&
      revision.durationMs > 0 &&
      coveredMs * 100 >= revision.durationMs * 95 &&
      playMs * 2 >= revision.durationMs
    ) {
      completedAtMs = event.receivedAtMs;
    }
  }
  const unverifiedMs = skippedMs - overlapLength(skipped, media);
  return {
    revisionId: revision.id,
    coveredMs,
    coveredIntervals: media,
    skipIntervals: skipped,
    playMs,
    unverifiedMs,
    completedAtMs,
    firstWatchedAtMs,
    lastWatchedAtMs,
  };
}

/** 입력과 반환은 한국 수업 달력의 날짜다. */
export function resolveWatchDueDate(
  recordedDate: string,
  plan: ProgressPlanRule | null,
  progressDates: readonly string[],
): string | null {
  if (
    plan?.active &&
    plan.weekdays.some((day) => Number.isInteger(day) && day >= 0 && day <= 6)
  ) {
    const tomorrow = addDays(recordedDate, 1);
    const start = tomorrow > plan.startDate ? tomorrow : plan.startDate;
    for (let offset = 0; offset < 7; offset++) {
      const day = addDays(start, offset);
      if (plan.weekdays.includes(weekdayOf(day))) return day;
    }
  }
  return progressDates.reduce<string | null>(
    (next, day) =>
      day > recordedDate && (next === null || day < next) ? day : next,
    null,
  );
}

export function watchDeadlineStatus(
  dueDate: string | null,
  completedAtMs: number | null,
) {
  if (dueDate === null) return "undetermined";
  if (completedAtMs === null) return "incomplete";
  return completedAtMs < Date.parse(`${dueDate}T00:00:00+09:00`)
    ? "on-time"
    : "late";
}
