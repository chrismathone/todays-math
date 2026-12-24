/**
 * 🔴 RED → 🟢 — GET /api/tests/auto-draft/cron (아침 8시 자동 초안, D-129 ⑶⑷).
 *
 * 구현: src/app/api/tests/auto-draft/cron/route.ts · src/lib/tests/runAutoDraft.ts
 * 계약: src/contracts/dailyAutoTest.contract.ts
 * 브리프: docs/planning/tracks/briefs/daily-auto-test-backend.md §2 ③
 *
 * 여기서 보는 것은 **배선**이다(규칙은 progressPlan·planDailyReview 단위 시험이 잠근다):
 * 문지기 없는 호출을 거부하나 · 소유자를 못 찾으면 **조용히 0건이 아니라 오류**인가 ·
 * 계획이 있는 학생에게 초안이 서나 · 같은 날 두 번 돌려도 하나인가 · 문항이 모자라면
 * 만들지 않고 **기록만** 남기나 · 🔴 **확정·인쇄를 절대 안 부르나**.
 */
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET as autoDraftCron } from "@/app/api/tests/auto-draft/cron/route";
import { autoDraftRunResponseSchema } from "@/contracts/dailyAutoTest.contract";
import {
  CLASS_A_ID,
  CLASS_OTHER_ID,
  CLASS_STARVED_ID,
  MOCK_EMPTY_PROBLEM_UNIT,
  MOCK_TEACHER,
  MOCK_UNITS,
  STUDENT_IDS,
} from "@/mocks/data";
import {
  prismaTestDouble,
  resetPrismaTestDouble,
} from "@/mocks/prismaTestDouble";
import { seedFamilies } from "../helpers/seedFamilies";

interface MadeTest {
  classId: string;
  studentId: string | null;
  userId: string;
  testType: string;
  status: string;
  printedAt: Date | null;
}

/** 그날 만들어진 시험지 — 가짜 Prisma 는 `unknown[]` 을 준다(select 투영 때문에). */
async function madeOn(day: string): Promise<MadeTest[]> {
  return (await prismaTestDouble.test.findMany({
    where: { testDate: new Date(`${day}T00:00:00.000Z`) },
  })) as MadeTest[];
}

const SECRET = "cron-secret-for-test";
/** 2026-08-21 은 **금요일** — 아래 계획들의 수업 요일은 그 날을 겨눈다. */
const DAY = "2026-08-21";

function call({
  secret = SECRET,
  day = DAY,
  extra = "",
}: { secret?: string | null; day?: string; extra?: string } = {}) {
  return autoDraftCron(
    new NextRequest(
      `http://localhost/api/tests/auto-draft/cron?day=${day}${extra}`,
      {
        headers:
          secret === null ? undefined : { authorization: `Bearer ${secret}` },
      },
    ),
  );
}

/**
 * 반 A 에 **금요일 계획 한 줄**. 이 한 줄이 반 A 학생 셋을 서로 다른 자리로 보낸다 —
 * 한 회차 안에서 「만든다」와 「문항이 모자라 못 만든다」가 **둘 다** 일어나는 픽스처다.
 *
 *  · s1·s2 (개별 진도 아님) — 반 진도 416@2026-08-01 에서 금요일 셋(8/7·8/14·8/21)만큼
 *    나아가 **419**. 범위 413~419 → 풀 넉넉 → **초안 2장**.
 *  · s3 (개별 진도, 418@2026-07-20) — 금요일 다섯만큼 나아가 **423**(대단원이 바뀐다).
 *    D-63 으로 범위가 421~423 으로 좁혀지고 그 구간은 mock 문항이 얇다 → **lacking**.
 */
async function seedClassAPlan() {
  await prismaTestDouble.progressPlan.create({
    data: {
      classId: CLASS_A_ID,
      studentId: null,
      weekdays: [5],
      unitsPerLesson: 1,
      startUnitId: MOCK_UNITS[0]!.id,
      startDate: new Date("2026-08-14T00:00:00Z"),
      active: true,
    },
  });
}

describe("[매일 자동 출제 ③] GET /api/tests/auto-draft/cron — 아침 8시 초안", () => {
  beforeEach(() => {
    resetPrismaTestDouble();
    process.env.CRON_SECRET = SECRET;
    process.env.AUTO_DRAFT_OWNER_EMAIL = MOCK_TEACHER.email;
  });

  it("CRON_SECRET 이 없으면 503 — 잠긴 채로 배포된 것이다", async () => {
    delete process.env.CRON_SECRET;
    expect((await call()).status).toBe(503);
  });

  it("시크릿이 틀리면 401 — 세션이 아니라 시크릿이 문지기다", async () => {
    expect((await call({ secret: "wrong-secret" })).status).toBe(401);
    expect((await call({ secret: null })).status).toBe(401);
  });

  /** 🔴 조용히 0건으로 끝내면 「매일 도는데 아무것도 안 나오는」 상태를 아무도 못 본다. */
  it("소유자 계정이 정해져 있지 않으면 오류로 끝난다 — 0건 «성공»이 아니다", async () => {
    delete process.env.AUTO_DRAFT_OWNER_EMAIL;
    const res = await call();
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: { message?: string } };
    // 「설정 안 함」과 「계정 못 찾음」은 원장님이 할 일이 다르다 — 사유가 갈려야 한다
    expect(body.error?.message).toContain("설정되지 않았습니다");
  });

  it("소유자 이메일의 계정이 없으면 오류로 끝난다", async () => {
    process.env.AUTO_DRAFT_OWNER_EMAIL = "nobody@todaysmath.test";
    const res = await call();
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: { message?: string } };
    expect(body.error?.message).toContain("찾을 수 없습니다");
  });

  it("계획이 하나도 없으면 아무것도 안 만든다 — 회차는 남는다", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    const body = autoDraftRunResponseSchema.parse(await res.json());
    expect(body.data.day).toBe(DAY);
    expect(body.data.targets).toBe(0);
    expect(body.data.created).toBe(0);
    const runs = await prismaTestDouble.autoDraftRun.findMany();
    expect(runs).toHaveLength(1);
  });

  it("계획이 있는 학생에게 초안을 세운다 — 진도 기록을 기다리지 않는다", async () => {
    await seedClassAPlan();
    const res = await call();
    const body = autoDraftRunResponseSchema.parse(await res.json());
    expect(body.data.targets).toBe(3); // 반 A 학생 셋 — 아무도 오늘 진도를 안 적었다
    expect(body.data.created).toBe(2);
    expect(body.data.skips).toEqual([
      { studentId: STUDENT_IDS[2]!, testType: "review", reason: "lacking" },
    ]);

    const made = await madeOn(DAY);
    expect(made.map((t) => t.studentId).sort()).toEqual(
      [STUDENT_IDS[0]!, STUDENT_IDS[1]!].sort(),
    );
    // 반 A 학생이 대상이고, 시험지는 **학생별**이다(반 전체 한 장이 아니다)
    expect(made.every((t) => t.classId === CLASS_A_ID)).toBe(true);
    expect(made.every((t) => t.studentId !== null)).toBe(true);
    expect(made.every((t) => t.testType === "review")).toBe(true);
    // 시험지 소유자는 원장 계정 — cron 에는 세션이 없다
    expect(made.every((t) => t.userId === MOCK_TEACHER.id)).toBe(true);
  });

  /** 🔴 D-129 ⑶ — 자동은 **초안까지**. 잘못 나간 시험지가 그대로 학생에게 가지 않게. */
  it("초안까지만 — 확정·인쇄를 부르지 않는다", async () => {
    await seedClassAPlan();
    await call();
    const made = await madeOn(DAY);
    expect(made.length).toBeGreaterThan(0);
    expect(made.every((t) => t.status === "draft")).toBe(true);
    expect(made.every((t) => t.printedAt === null)).toBe(true);
  });

  it("같은 날 두 번 돌려도 하나다 — 이미 있으면 «already» 로 건너뛴다", async () => {
    await seedClassAPlan();
    const first = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(first.data.created).toBe(2);

    const second = autoDraftRunResponseSchema.parse(
      await (await call()).json(),
    );
    expect(second.data.created).toBe(0);
    // 어제 만든 둘은 «already», 문항이 모자란 하나는 여전히 «lacking» — 까닭이 갈린다
    expect(
      second.data.skips
        .filter((s) => s.reason === "already")
        .map((s) => s.studentId)
        .sort(),
    ).toEqual([STUDENT_IDS[0]!, STUDENT_IDS[1]!].sort());
    expect(second.data.skipped).toBe(3);

    const made = await madeOn(DAY);
    expect(made.length).toBe(first.data.created);
  });

  it("문항이 모자라면 만들지 않고 기록만 남긴다", async () => {
    // 등록 문제 0건인 단원(427)에 선 계획 — 반 「문제부족」에 학생 하나를 둔다.
    const student = await prismaTestDouble.student.create({
      data: {
        classId: CLASS_STARVED_ID,
        name: "굶은학생",
        schoolLevel: null,
        schoolGrade: null,
        eywaStudentId: null,
        eywaWithdrawnAt: null,
        eywaLastReportDate: null,
        eywaLastReportText: null,
      },
    });
    await prismaTestDouble.progressPlan.create({
      data: {
        classId: CLASS_STARVED_ID,
        studentId: null,
        weekdays: [5],
        unitsPerLesson: 1,
        startUnitId: MOCK_EMPTY_PROBLEM_UNIT.id,
        startDate: new Date("2026-08-14T00:00:00Z"),
        active: true,
      },
    });

    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(body.data.created).toBe(0);
    expect(body.data.skips).toEqual([
      { studentId: student.id, testType: "review", reason: "lacking" },
    ]);
    const made = await madeOn(DAY);
    expect(made).toEqual([]);
  });

  it("회차 기록에 만든 수·건너뛴 까닭이 남는다", async () => {
    await seedClassAPlan();
    await call();
    await call();
    const runs = (await prismaTestDouble.autoDraftRun.findMany({
      orderBy: { ranAt: "asc" },
    })) as Array<{
      day: Date;
      targets: number;
      created: number;
      skipped: number;
      skips: { studentId: string; reason: string }[];
    }>;
    expect(runs).toHaveLength(2);
    expect(runs[0]!.day).toEqual(new Date(`${DAY}T00:00:00.000Z`));
    expect(runs[0]!.created).toBe(2);
    expect(runs[0]!.skipped).toBe(1);
    expect(runs[1]!.created).toBe(0);
    expect(runs[1]!.skipped).toBe(3);
    expect(runs[1]!.skips.filter((s) => s.reason === "already")).toHaveLength(
      2,
    );
    // 건너뛴 수와 까닭 목록의 길이는 늘 같다 — 합계만 남으면 왜 빠졌는지 못 센다
    expect(runs[1]!.skips).toHaveLength(runs[1]!.skipped);
  });

  /**
   * 🔴 **남의 반에도 계획이 있을 때**라야 이 가드를 겨눈다. 예전 판은 소유자 반에만 계획을
   *    두고 「만들어진 시험이 우리 학생인가」만 봤는데, 그러면 소유 필터를 통째로 꺼도
   *    초록이었다(변이 ⑥c 가 살아남았다 — 2026-09-16).
   */
  it("남의 계정 반에 계획이 있어도 건드리지 않는다 — 소유자 계정의 반만 돈다", async () => {
    await seedClassAPlan();
    await prismaTestDouble.progressPlan.create({
      data: {
        classId: CLASS_OTHER_ID,
        studentId: null,
        weekdays: [5],
        unitsPerLesson: 1,
        startUnitId: MOCK_UNITS[0]!.id,
        startDate: new Date("2026-08-14T00:00:00Z"),
        active: true,
      },
    });
    const outsider = await prismaTestDouble.student.create({
      data: {
        classId: CLASS_OTHER_ID,
        name: "남의학생",
        schoolLevel: null,
        schoolGrade: null,
        eywaStudentId: null,
        eywaWithdrawnAt: null,
        eywaLastReportDate: null,
        eywaLastReportText: null,
      },
    });

    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    // 남의 학생은 **대상으로도 세지 않는다** — 읽지도 않는 쪽이 맞다
    expect(body.data.targets).toBe(3);
    expect(body.data.skips.map((s) => s.studentId)).not.toContain(outsider.id);

    const made = await madeOn(DAY);
    expect(made.map((t) => t.studentId)).not.toContain(outsider.id);
    expect(made.every((t) => STUDENT_IDS.includes(t.studentId ?? ""))).toBe(
      true,
    );
  });
});

/**
 * 🔴 D-133 ⑴ — 시험지가 **어느 아침 회차로 섰는지** 안다(`test.auto_draft_run_id`).
 *
 * 회차 행을 **먼저** 만들고(합계 0) 그 id 로 초안을 세운 뒤, 끝에서 합계를 고쳐 쓴다.
 * 메인 «자동 출제» 표지(daily-review `todayTests[].autoDraft`)가 이 칸 하나만 본다.
 */
describe("[D-133] 아침 회차 — 만든 초안마다 회차 id · 합계는 끝에서", () => {
  interface RunRow {
    id: string;
    day: Date;
    targets: number;
    created: number;
    skipped: number;
    skips: { studentId: string; reason: string }[];
  }
  const runs = async () =>
    (await prismaTestDouble.autoDraftRun.findMany({
      orderBy: { ranAt: "asc" },
    })) as RunRow[];
  const linked = async (runId: string) =>
    (await prismaTestDouble.test.findMany({
      where: { autoDraftRunId: runId },
    })) as Array<MadeTest & { id: string }>;

  beforeEach(() => {
    resetPrismaTestDouble();
    process.env.CRON_SECRET = SECRET;
    process.env.AUTO_DRAFT_OWNER_EMAIL = MOCK_TEACHER.email;
  });

  it("🔴 만든 초안마다 autoDraftRunId 가 그 회차 id — 회차는 한 줄", async () => {
    await seedClassAPlan();
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    const [run, ...rest] = await runs();
    expect(rest).toEqual([]);
    const made = (await madeOn(DAY)) as Array<
      MadeTest & { autoDraftRunId: string | null }
    >;
    expect(made).toHaveLength(body.data.created);
    expect(made.map((t) => t.autoDraftRunId)).toEqual(made.map(() => run!.id));
  });

  it("🔴 합계는 끝에서 고쳐 쓴다 — 회차 행이 응답과 같다(합계 0 으로 남지 않는다)", async () => {
    await seedClassAPlan();
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    const [run] = await runs();
    expect(run!.day).toEqual(new Date(`${DAY}T00:00:00.000Z`));
    expect({
      targets: run!.targets,
      created: run!.created,
      skipped: run!.skipped,
      skips: run!.skips,
    }).toEqual({
      targets: body.data.targets,
      created: body.data.created,
      skipped: body.data.skipped,
      skips: body.data.skips,
    });
    expect(run!.targets).toBe(3);
    expect(run!.created).toBe(2);
    // 끝난 회차는 셈이 맞는다 — 대상 = 만든 수 + 건너뛴 수
    expect(run!.created + run!.skipped).toBe(run!.targets);
  });

  it("대상이 0 인 날도 회차 한 줄 — 합계 0 · 이어진 시험지 없음", async () => {
    await call();
    const all = await runs();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({
      targets: 0,
      created: 0,
      skipped: 0,
      skips: [],
    });
    expect(await linked(all[0]!.id)).toEqual([]);
  });

  it("🔴 건너뛴 학생엔 이 회차의 시험지가 없다 — 문항 부족 학생 · 이미 있던 시험지는 그대로", async () => {
    await seedClassAPlan();
    // s1 은 아침 전에 **손으로** 낸 시험지가 있다 — 회차가 그 칸을 덮으면 손 시험지에 표지가 붙는다
    const manual = await prismaTestDouble.test.create({
      data: {
        userId: MOCK_TEACHER.id,
        classId: CLASS_A_ID,
        studentId: STUDENT_IDS[0]!,
        testType: "review",
        rangeStartUnitId: MOCK_UNITS[0]!.id,
        rangeEndUnitId: MOCK_UNITS[3]!.id,
        status: "draft",
        testDate: new Date(`${DAY}T00:00:00.000Z`),
      },
    });
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(body.data.created).toBe(1);
    const [run] = await runs();
    const mine = await linked(run!.id);
    expect(mine.map((t) => t.studentId)).toEqual([STUDENT_IDS[1]!]);
    // 건너뛴 두 학생(already · lacking)에게는 이 회차의 시험지가 없다
    for (const skip of body.data.skips)
      expect(mine.map((t) => t.studentId)).not.toContain(skip.studentId);
    const kept = (await prismaTestDouble.test.findUnique({
      where: { id: manual.id },
    })) as { autoDraftRunId: string | null };
    expect(kept.autoDraftRunId).toBeNull();
  });

  it("같은 날 두 번 돌면 두 번째 회차엔 이어진 시험지가 없다 — 첫 회차 id 는 그대로", async () => {
    await seedClassAPlan();
    await call();
    await call();
    const [first, second] = await runs();
    expect((await linked(first!.id)).length).toBe(2);
    expect(await linked(second!.id)).toEqual([]);
  });

  /**
   * 🔴 중간에 던지면 — 보고서 ⑤-B. 규칙 둘:
   *   · 시험지를 **하나도** 못 이었으면 회차 행을 지운다 — 합계 0 인 줄이 남으면 «그날 대상이 없었다»로 읽힌다.
   *   · 하나라도 이었으면 행을 남기고 **거기까지의 합계**를 적는다 — 지우면 SET NULL 로 표지가 사라진다.
   *     끊긴 회차는 `created + skipped < targets` 로 가른다(끝난 회차는 같다).
   * 어느 쪽이든 cron 은 지금처럼 500 이다.
   */
  it("🔴 초안을 세우기 전에 던지면 회차 행이 남지 않는다 — 500", async () => {
    await seedClassAPlan();
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const spy = vi
      .spyOn(prismaTestDouble.progress, "findMany")
      .mockRejectedValueOnce(new Error("db down"));
    try {
      expect((await call()).status).toBe(500);
    } finally {
      spy.mockRestore();
      log.mockRestore();
    }
    expect(await runs()).toEqual([]);
    expect(await madeOn(DAY)).toEqual([]);
  });

  it("🔴 초안을 세운 뒤 던지면 회차 행을 남기고 거기까지의 합계를 적는다 — 끊긴 회차는 created + skipped < targets", async () => {
    await seedClassAPlan();
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const findMany = prismaTestDouble.problem.findMany.bind(
      prismaTestDouble.problem,
    );
    let capacityReads = 0;
    // 묶음은 학생 수가 많은 쪽부터 돈다 — 첫 묶음(s1·s2)은 세우고, 둘째 묶음(s3)의 **상한 읽기**에서 던진다.
    // 상한 읽기(`loadCapacityRows`)는 갈래 판정의 세 열만 고른다 — 출제 풀 조회(본문까지)·경계 탐침(id 만)과 갈린다.
    const spy = vi
      .spyOn(prismaTestDouble.problem, "findMany")
      .mockImplementation(async (args) => {
        const select = (args?.select ?? {}) as Record<string, unknown>;
        if (select.familyKey && select.unitId && !select.content) {
          capacityReads += 1;
          if (capacityReads === 2) throw new Error("db down");
        }
        return findMany(args);
      });
    try {
      expect((await call()).status).toBe(500);
    } finally {
      spy.mockRestore();
      log.mockRestore();
    }
    const all = await runs();
    expect(all).toHaveLength(1);
    const run = all[0]!;
    expect((await linked(run.id)).length).toBe(2);
    expect(run.targets).toBe(3);
    expect(run.created).toBe(2);
    expect(run.skips).toHaveLength(run.skipped);
    expect(run.created + run.skipped).toBeLessThan(run.targets);
  });
});

async function starvedStudent(name: string) {
  return prismaTestDouble.student.create({
    data: {
      classId: CLASS_STARVED_ID,
      name,
      schoolLevel: null,
      schoolGrade: null,
      eywaStudentId: null,
      eywaWithdrawnAt: null,
      eywaLastReportDate: null,
      eywaLastReportText: null,
    },
  });
}

async function starvedPlan(startUnitId: string) {
  await prismaTestDouble.progressPlan.create({
    data: {
      classId: CLASS_STARVED_ID,
      studentId: null,
      weekdays: [5],
      unitsPerLesson: 1,
      startUnitId,
      startDate: new Date("2026-08-14T00:00:00Z"),
      active: true,
    },
  });
}

/**
 * 🔴 RED → 🟢 — **부족 판정은 행이 아니라 갈래** (2026-09-18 시뮬레이션 결함 ⑴).
 *
 * 예전 문지기는 `countEligibleProblems >= neededCount`(행)였다. 행 12 · 갈래 2 인 범위는 「부족 아님」으로
 * 통과해 `generateDraftTest` 가 422 를 냈고, 그 학생은 `failed` 로만 남았다 — 화면이 읽지 않는 까닭이다.
 * 실측 882 시나리오에서 실패 17,100 학생-일 중 99.8% 가 이것이었다.
 */
describe("[매일 자동 출제 ③] 아침 회차 — 부족은 갈래로 가른다", () => {
  beforeEach(() => {
    resetPrismaTestDouble();
    process.env.CRON_SECRET = SECRET;
    process.env.AUTO_DRAFT_OWNER_EMAIL = MOCK_TEACHER.email;
  });

  it("행은 넉넉한데 갈래가 모자라면 «lacking» 으로 적는다 — 조용한 «failed» 가 아니다", async () => {
    const student = await starvedStudent("갈래둘");
    await seedFamilies(
      MOCK_EMPTY_PROBLEM_UNIT.id,
      Array.from({ length: 12 }, (_, i) => (i % 2 === 0 ? "A" : "B")),
    );
    await starvedPlan(MOCK_EMPTY_PROBLEM_UNIT.id);

    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(body.data.created).toBe(0);
    expect(body.data.skips).toEqual([
      { studentId: student.id, testType: "review", reason: "lacking" },
    ]);
    expect(await madeOn(DAY)).toEqual([]);
  });

  it("같은 회차에서 앞 학생이 쓴 문항은 뒤 학생의 상한에서 빠진다(D-20)", async () => {
    const first = await starvedStudent("가");
    const second = await starvedStudent("나");
    // 갈래 10 — 한 장(8문항)을 내면 남는 갈래가 둘이다
    await seedFamilies(
      MOCK_EMPTY_PROBLEM_UNIT.id,
      Array.from({ length: 10 }, (_, i) => `K${i}`),
    );
    await starvedPlan(MOCK_EMPTY_PROBLEM_UNIT.id);

    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(body.data.created).toBe(1);
    expect(body.data.skips).toHaveLength(1);
    expect(body.data.skips[0]!.reason).toBe("lacking");
    expect([first.id, second.id]).toContain(body.data.skips[0]!.studentId);
    expect(body.data.skips.some((s) => s.reason === "failed")).toBe(false);
  });
});

/**
 * 🔴 RED → 🟢 — **계획이 문항 있는 마지막 차시를 넘지 않는다** (2026-09-18 시뮬레이션 결함 ⑵).
 *
 * 대역의 마지막 차시 427 은 문항이 0건이다(중3 → 공통수학1 의 축소판). 직전 확인테스트가 426 에서
 * 끝났는데 계획이 427 로 걸어 들어가면 범위가 «427 하나»가 되어 **영구히 「문항 부족」** 이었다.
 * 경계가 서면 계획은 426 에 멈추고 범위는 `current-only`(426)로 서서 초안이 선다.
 */
describe("[매일 자동 출제 ③] 아침 회차 — 경계", () => {
  beforeEach(() => {
    resetPrismaTestDouble();
    process.env.CRON_SECRET = SECRET;
    process.env.AUTO_DRAFT_OWNER_EMAIL = MOCK_TEACHER.email;
  });

  it("문항 0건 차시로 걸어 들어가지 않고 마지막 차시로 초안을 세운다", async () => {
    const last = MOCK_UNITS.find((u) => u.orderIndex === 426)!;
    const student = await starvedStudent("끝반");
    await seedFamilies(
      last.id,
      Array.from({ length: 10 }, (_, i) => `E${i}`),
    );
    // 금요일 계획 426 시작 — 8/14 에 426, 8/21 이면 427 로 나가려 한다
    await starvedPlan(last.id);
    // 대역의 이 반은 8/1 에 427(문항 0건)을 진도로 적어 두었다 — 그 기록이 최신이면 «실제가 이긴다»로
    // 뒤로 끌지 않는 것이 맞다. 여기서 재는 장면은 «8/14 에 426 까지 나갔다»이므로 그 기록을 더한다.
    await prismaTestDouble.progress.create({
      data: {
        classId: CLASS_STARVED_ID,
        studentId: null,
        unitId: last.id,
        recordedAt: new Date("2026-08-14T00:00:00Z"),
      },
    });
    // 8/14 확인테스트가 426 에서 끝났다(확정)
    await prismaTestDouble.test.create({
      data: {
        userId: MOCK_TEACHER.id,
        classId: CLASS_STARVED_ID,
        studentId: student.id,
        testType: "review",
        rangeStartUnitId: last.id,
        rangeEndUnitId: last.id,
        status: "confirmed",
        modified: false,
        testDate: new Date("2026-08-14T00:00:00.000Z"),
      },
    });

    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(body.data.skips).toEqual([]);
    expect(body.data.created).toBe(1);
    const made = (await madeOn(DAY)) as Array<
      MadeTest & { rangeEndUnitId: string }
    >;
    expect(made).toHaveLength(1);
    expect(made[0]!.rangeEndUnitId).toBe(last.id);
  });
});

/**
 * 2026-12-24 — 수업보고서 진도로 자동 출제(원장님 «수업보고서로 발송한 진도에 맞춰서 일일테스트나 확인테스트»).
 * 계획이 **없는** 반이라도 그날 보고서가 온 학생은 대상이고, 그날 진도 행이 서 있으면 일일테스트도 선다.
 */
describe("[보고서 진도] 계획 없이 그날 보고서로 — 일일테스트 + 확인테스트", () => {
  beforeEach(() => {
    resetPrismaTestDouble();
    process.env.CRON_SECRET = SECRET;
    process.env.AUTO_DRAFT_OWNER_EMAIL = MOCK_TEACHER.email;
  });

  async function seedReportToday() {
    // 반 A 의 그날 진도(보고서가 남긴 것과 같은 꼴 — 반 진도) + s1·s2 의 그날 보고서 날짜
    await prismaTestDouble.progress.create({
      data: {
        classId: CLASS_A_ID,
        studentId: null,
        unitId: MOCK_UNITS[3]!.id,
        recordedAt: new Date(`${DAY}T00:00:00.000Z`),
      },
    });
    for (const id of [STUDENT_IDS[0]!, STUDENT_IDS[1]!])
      await prismaTestDouble.student.update({
        where: { id },
        data: {
          eywaLastReportDate: new Date(`${DAY}T00:00:00.000Z`),
          eywaLastReportText: "수학 순환소수를 포함한 식의 계산",
        },
      });
  }

  it("그날 보고서가 온 학생에게 일일 · 확인 초안이 하나씩 선다 — 보고서 없는 학생은 대상이 아니다", async () => {
    await seedReportToday();
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    const made = await madeOn(DAY);
    // 가짜 풀은 얇아 앞 학생이 쓴 문항(D-20)이 뒤 학생의 상한에서 빠진다 — 한 학생은 둘 다 서고,
    // 다른 학생은 둘 다 «lacking» 으로 **종류마다** 적힌다. 보고서 없는 s3 는 아예 대상이 아니다.
    const byStudent = new Map<string, string[]>();
    for (const t of made)
      byStudent.set(t.studentId!, [
        ...(byStudent.get(t.studentId!) ?? []),
        t.testType,
      ]);
    expect([...byStudent.values()].map((k) => k.sort())).toEqual([
      ["daily", "review"],
    ]);
    expect(
      body.data.skips.map((s) => `${s.testType}/${s.reason}`).sort(),
    ).toEqual(["daily/lacking", "review/lacking"]);
    const touched = [
      ...byStudent.keys(),
      ...body.data.skips.map((s) => s.studentId),
    ];
    expect(touched).not.toContain(STUDENT_IDS[2]!);
    expect(made.every((t) => t.status === "draft")).toBe(true);
    // 대상은 «학생 × 종류» — 끝난 회차는 created + skipped = targets
    expect(body.data.targets).toBe(4);
    expect(body.data.created + body.data.skipped).toBe(body.data.targets);
  });

  it("두 번 돌려도 종류마다 하나 — 둘째는 일일 · 확인 모두 «already»", async () => {
    await seedReportToday();
    await call();
    const second = autoDraftRunResponseSchema.parse(
      await (await call()).json(),
    );
    expect(second.data.created).toBe(0);
    const made = await madeOn(DAY);
    expect(made.length).toBe(2);
    // 이미 선 두 장은 종류마다 «already» — 다시 만들지 않는다
    expect(
      second.data.skips
        .filter((s) => s.reason === "already")
        .map((s) => s.testType)
        .sort(),
    ).toEqual(["daily", "review"]);
  });

  it("첫 수업이라 확인테스트 범위가 일일테스트와 같은 한 차시면 일일테스트 한 장만 선다", async () => {
    const fresh = await prismaTestDouble.student.create({
      data: {
        classId: CLASS_A_ID,
        name: "첫수업",
        schoolLevel: null,
        schoolGrade: null,
        eywaStudentId: null,
        eywaWithdrawnAt: null,
        eywaLastReportDate: new Date(`${DAY}T00:00:00.000Z`),
        eywaLastReportText: "수학 순환소수를 포함한 식의 계산",
      },
    });
    // 보고서로 들어온 학생은 개별 진도다(eywa 동기화가 켜는 칸 — 가짜 DB 의 create 는 늘 false 로 만든다)
    await prismaTestDouble.student.update({
      where: { id: fresh.id },
      data: { useIndividualProgress: true },
    });
    await prismaTestDouble.progress.create({
      data: {
        classId: CLASS_A_ID,
        studentId: fresh.id,
        unitId: MOCK_UNITS[3]!.id,
        recordedAt: new Date(`${DAY}T00:00:00.000Z`),
      },
    });
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    const made = (await madeOn(DAY)).filter((t) => t.studentId === fresh.id);
    expect(made.map((t) => t.testType)).toEqual(["daily"]);
    expect(body.data.targets).toBe(1);
    expect(body.data.created).toBe(1);
  });

  it("계획만으로 수업일이 된 학생에게는 일일테스트를 내지 않는다 — 그날 실측 진도가 없다", async () => {
    await seedClassAPlan();
    await call();
    expect((await madeOn(DAY)).some((t) => t.testType === "daily")).toBe(false);
  });

  it("?classId= 면 그 반만 돈다 — 다른 반을 주면 대상 0", async () => {
    await seedReportToday();
    const other = autoDraftRunResponseSchema.parse(
      await (await call({ extra: `&classId=${CLASS_STARVED_ID}` })).json(),
    );
    expect(other.data.targets).toBe(0);
    expect(await madeOn(DAY)).toHaveLength(0);
    const mine = autoDraftRunResponseSchema.parse(
      await (await call({ extra: `&classId=${CLASS_A_ID}` })).json(),
    );
    expect(mine.data.targets).toBe(4);
    expect((await madeOn(DAY)).length).toBeGreaterThan(0);
  });

  it("?classId= 가 uuid 가 아니면 400", async () => {
    expect((await call({ extra: "&classId=abc" })).status).toBe(400);
  });

  it("?dry=1 이면 세울 수만 돌려준다 — 시험지도 회차 행도 만들지 않는다", async () => {
    await seedReportToday();
    const runsBefore = (await prismaTestDouble.autoDraftRun.findMany({}))
      .length;
    const body = autoDraftRunResponseSchema.parse(
      await (await call({ extra: "&dry=1" })).json(),
    );
    expect(body.data.targets).toBe(4);
    expect(await madeOn(DAY)).toHaveLength(0);
    expect((await prismaTestDouble.autoDraftRun.findMany({})).length).toBe(
      runsBefore,
    );
  });
});

describe("[에이와 수업일] 교시로 본 수업일 아침 — 직전 수업 보고서의 진도로", () => {
  beforeEach(() => {
    resetPrismaTestDouble();
    process.env.CRON_SECRET = SECRET;
    process.env.AUTO_DRAFT_OWNER_EMAIL = MOCK_TEACHER.email;
  });

  /** 반 A 교시 — DAY(2026-08-21)는 금요일. */
  async function seedLessonClass(days: string[], progressDay = "2026-08-19") {
    await prismaTestDouble.class.update({
      where: { id: CLASS_A_ID },
      data: {
        eywaSchedules: days.map((dayOfWeek, i) => ({
          id: `51000000-0000-4000-8000-00000000000${i + 1}`,
          dayOfWeek,
          startTime: "17:00",
          endTime: "18:30",
          validFrom: "2026-08-01",
          validTo: null,
          teacherId: null,
        })),
      },
    });
    // 직전 수업(수요일) 보고서가 남긴 반 진도 — 그날(금) 보고서는 아직 없다.
    await prismaTestDouble.progress.create({
      data: {
        classId: CLASS_A_ID,
        studentId: null,
        unitId: MOCK_UNITS[3]!.id,
        recordedAt: new Date(`${progressDay}T00:00:00.000Z`),
      },
    });
  }

  it("수업 요일 아침이면 그날 보고서 없이도 직전 진도로 일일 · 확인 초안을 세운다", async () => {
    await seedLessonClass(["wed", "fri"]);
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    const made = await madeOn(DAY);
    expect(made.length).toBeGreaterThan(0);
    expect(made.every((t) => t.classId === CLASS_A_ID)).toBe(true);
    expect(new Set(made.map((t) => t.testType))).toEqual(
      new Set(["daily", "review"]),
    );
    expect(body.data.created + body.data.skipped).toBe(body.data.targets);
  });

  it("수업 요일이 아니면 세우지 않는다", async () => {
    await seedLessonClass(["mon", "wed"]);
    const body = autoDraftRunResponseSchema.parse(await (await call()).json());
    expect(body.data.targets).toBe(0);
    expect(await madeOn(DAY)).toHaveLength(0);
  });

  it("직전 진도 뒤로 같은 종류 시험지가 이미 있으면 «already» — 같은 보고서로 두 장이 서지 않는다", async () => {
    await seedLessonClass(["wed", "fri"]);
    await call(); // 금요일 — 수요일 보고서로 세운다
    const first = await madeOn(DAY);
    expect(first.length).toBeGreaterThan(0);
    // 다음 수요일 — 새 보고서(진도)가 아직 없다. 금요일에 세운 종류는 «already».
    const next = autoDraftRunResponseSchema.parse(
      await (await call({ day: "2026-08-26" })).json(),
    );
    expect(next.data.created).toBe(0);
    expect(await madeOn("2026-08-26")).toHaveLength(0);
    const already = next.data.skips.filter((s) => s.reason === "already");
    expect(already.length).toBe(first.length);
  });

  it("직전 진도가 기한(21일)보다 오래면 대상이 아니다", async () => {
    await seedLessonClass(["fri"], "2026-08-19");
    // 5주 뒤 금요일 — 마지막 진도(08-19)가 21일 기한 밖.
    const body = autoDraftRunResponseSchema.parse(
      await (await call({ day: "2026-09-25" })).json(),
    );
    expect(body.data.targets).toBe(0);
  });
});
