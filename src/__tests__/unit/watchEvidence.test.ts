import { describe, expect, it } from "vitest";
import {
  classifyReport,
  summarizeWatch,
  resolveWatchDueDate,
  watchDeadlineStatus,
} from "@/lib/learn/watchEvidence";

const playing = {
  receivedAtMs: 1000,
  positionMs: 0,
  kind: "playing",
  playbackRate: 2,
} as const;
const report = {
  ...playing,
  receivedAtMs: 6000,
  positionMs: 10000,
  kind: "heartbeat",
} as const;
const revision = { id: "a", durationMs: 10000 };
const observe = (
  positionMs: number,
  previous: Parameters<typeof classifyReport>[1] = playing,
) => classifyReport(revision, previous, { ...report, positionMs });

describe("강의 시청 증빙", () => {
  it("2배속 경계와 여유를 포함해 인정한다", () => {
    expect(observe(10000)).toMatchObject({
      accepted: true,
      media: [0, 10000],
      time: [1000, 6000],
    });
    expect(
      classifyReport({ ...revision, durationMs: 20000 }, playing, {
        ...report,
        positionMs: 10500,
      }).accepted,
    ).toBe(true);
  });

  it("한계를 1ms 넘기면 건너뛴 구간을 따로 남긴다", () => {
    expect(
      classifyReport({ ...revision, durationMs: 20000 }, playing, {
        ...report,
        positionMs: 10501,
      }),
    ).toMatchObject({
      accepted: false,
      skip: [0, 10501],
      media: null,
      time: null,
    });
  });

  it.each([
    [500, null],
    [501, [0, 501]],
  ])("멈춤 뒤 %ims 전진의 건너뜀 여부를 가린다", (positionMs, skip) => {
    expect(
      classifyReport(
        revision,
        { ...playing, kind: "paused" },
        {
          ...report,
          kind: "playing",
          positionMs,
        },
      ),
    ).toMatchObject({ accepted: false, media: null, time: null, skip });
  });

  it("첫 보고에서 끝 위치를 보내도 진도를 얻지 않는다", () => {
    expect(classifyReport(revision, null, report)).toMatchObject({
      media: null,
      time: null,
      skip: null,
    });
  });

  const longRevision = { id: "a", durationMs: 300_000 };
  const segment = (
    from: number,
    to: number,
    at: number,
    kind: "heartbeat" | "seek" = "heartbeat",
  ) =>
    classifyReport(
      longRevision,
      { ...playing, positionMs: from, receivedAtMs: at },
      { ...report, positionMs: to, receivedAtMs: at + 15_000, kind },
    );
  const verified = Array.from({ length: 10 }, (_, index) =>
    segment(index * 30_000, (index + 1) * 30_000, index * 15_000),
  );

  it("새 세션에서 300초를 기준점으로 삼아도 미확인 구간이 없다", () => {
    const first = classifyReport(longRevision, null, {
      ...playing,
      positionMs: 300_000,
    });
    expect(first.skip).toBeNull();
    expect(summarizeWatch(longRevision, [first]).unverifiedMs).toBe(0);
  });

  it("다른 세션에서 이미 확인한 300초를 앞으로 탐색해도 경보가 남지 않는다", () => {
    const skipped = segment(0, 300_000, 200_000, "seek");
    expect(skipped.skip).toEqual([0, 300_000]);
    expect(summarizeWatch(longRevision, [...verified, skipped])).toMatchObject({
      coveredMs: 300_000,
      unverifiedMs: 0,
    });
  });

  it("확인하지 않은 120~180초를 두 번 넘겨도 한 번만 센다", () => {
    const skips = [
      segment(120_000, 180_000, 0, "seek"),
      segment(120_000, 180_000, 20_000, "seek"),
    ];
    expect(summarizeWatch(longRevision, skips).unverifiedMs).toBe(60_000);
  });

  it("돌아와 확인한 만큼 미확인 합집합에서 뺀다", () => {
    const skipped = segment(120_000, 180_000, 0, "seek");
    const rewind = segment(180_000, 120_000, 15_000, "seek");
    const firstHalf = verified[4]!;
    const secondHalf = verified[5]!;
    expect(
      summarizeWatch(longRevision, [skipped, rewind, firstHalf]).unverifiedMs,
    ).toBe(30_000);
    expect(
      summarizeWatch(longRevision, [skipped, rewind, firstHalf, secondHalf])
        .unverifiedMs,
    ).toBe(0);
  });

  it("되감기의 시간은 세고 영상 구간은 늘리지 않는다", () => {
    expect(observe(1000, { ...playing, positionMs: 7000 })).toMatchObject({
      media: null,
      time: [1000, 6000],
    });
  });

  it("정지 이후·긴 공백·길이 미상은 시간에서 뺀다", () => {
    expect(
      classifyReport(
        revision,
        { ...report, kind: "paused", receivedAtMs: 1000 },
        report,
      ).time,
    ).toBeNull();
    expect(
      classifyReport(revision, playing, { ...report, receivedAtMs: 22000 })
        .time,
    ).toBeNull();
    expect(
      classifyReport({ ...revision, durationMs: 0 }, playing, report).accepted,
    ).toBe(false);
  });

  it("두 탭의 겹친 시간과 영상 구간을 한 번만 센다", () => {
    expect(
      summarizeWatch(revision, [
        observe(10000),
        classifyReport(
          revision,
          { ...playing, receivedAtMs: 2000 },
          { ...report, receivedAtMs: 7000 },
        ),
      ]),
    ).toMatchObject({ playMs: 6000, coveredMs: 10000, completedAtMs: 6000 });
  });

  it("반올림 전 진도와 실제 시간 두 문턱 모두 확인한다", () => {
    expect(summarizeWatch(revision, [observe(9450)]).completedAtMs).toBeNull();
    expect(
      summarizeWatch(revision, [
        classifyReport(revision, playing, { ...report, receivedAtMs: 5999 }),
      ]).completedAtMs,
    ).toBeNull();
    expect(summarizeWatch(revision, [observe(9500)]).completedAtMs).toBe(6000);
  });

  it("같은 판본의 완료를 유지하고 새 판본에는 옮기지 않는다", () => {
    const previous = summarizeWatch(revision, [observe(10000)]);
    expect(
      summarizeWatch(revision, [observe(10000)], previous).completedAtMs,
    ).toBe(6000);
    expect(
      summarizeWatch({ ...revision, id: "b" }, [observe(10000)], previous)
        .completedAtMs,
    ).toBeNull();
  });

  it("수업 요일을 먼저 쓰고 다음 진도일 또는 미정으로 돌아간다", () => {
    const date = "2026-12-11";
    const plan = {
      active: true,
      weekdays: [1, 5],
      startDate: date,
      unitsPerLesson: 1,
      startUnitId: "unit",
    };
    expect(resolveWatchDueDate(date, plan, ["2026-12-12"])).toBe("2026-12-14");
    expect(
      resolveWatchDueDate(date, null, [date, "2026-12-15", "2026-12-12"]),
    ).toBe("2026-12-12");
    expect(resolveWatchDueDate(date, null, [date])).toBeNull();
    const due = "2026-12-14";
    expect(watchDeadlineStatus(null, 0)).toBe("undetermined");
    expect(watchDeadlineStatus(due, null)).toBe("incomplete");
    const cutoff = Date.parse(`${due}T00:00:00+09:00`);
    expect(watchDeadlineStatus(due, cutoff - 1)).toBe("on-time");
    expect(watchDeadlineStatus(due, cutoff)).toBe("late");
  });
});

it("원시 사건 파기 후에도 확인 구간과 미확인 해소를 이어서 계산한다", () => {
  const revision = { id: "보존", durationMs: 120_000 };
  const newEvent = {
    revisionId: revision.id,
    receivedAtMs: 200_000,
    accepted: true,
    media: [0, 60_000] as const,
    time: [170_000, 200_000] as const,
    skip: null,
  };
  const old = {
    revisionId: revision.id,
    playMs: 30_000,
    completedAtMs: null,
    firstWatchedAtMs: 1,
    lastWatchedAtMs: 30_001,
    skipIntervals: [[0, 60_000]] as const,
  };
  expect(
    summarizeWatch(revision, [newEvent], {
      ...old,
      coveredIntervals: [[0, 60_000]],
    }),
  ).toMatchObject({ coveredMs: 60_000, unverifiedMs: 0 });
  expect(
    summarizeWatch(revision, [newEvent], {
      ...old,
      coveredIntervals: [[60_000, 120_000]],
    }),
  ).toMatchObject({
    coveredMs: 120_000,
    unverifiedMs: 0,
    playMs: 60_000,
    completedAtMs: 200_000,
  });
  expect(
    summarizeWatch(
      revision,
      [newEvent],
      {
        ...old,
        coveredIntervals: [[60_000, 120_000]],
        completedAtMs: 100_000,
      },
      [[175_000, 195_000]],
    ),
  ).toMatchObject({ playMs: 40_000, completedAtMs: 100_000 });
});

it("감기 직전 실제 재생 구간을 확인하고 목표까지 뛴 구간만 남긴다", () => {
  const revision = { id: "감기", durationMs: 20_000 };
  const initial = {
    receivedAtMs: 1000,
    positionMs: 0,
    playbackRate: 1,
    kind: "playing",
  } as const;
  const heartbeat = {
    ...initial,
    receivedAtMs: 6000,
    positionMs: 5000,
    kind: "heartbeat",
  } as const;
  const seek = { ...heartbeat, positionMs: 10_000, kind: "seek" } as const;
  expect(
    summarizeWatch(revision, [
      classifyReport(revision, initial, heartbeat),
      classifyReport(revision, heartbeat, seek),
    ]),
  ).toMatchObject({
    coveredMs: 5000,
    playMs: 5000,
    unverifiedMs: 5000,
    skipIntervals: [[5000, 10_000]],
  });
});
