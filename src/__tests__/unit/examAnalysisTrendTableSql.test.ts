// @vitest-environment node
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { insightRowId } from "@/lib/exam-analysis/insightBatch";
import {
  insightMarkId,
  insightMarkRecord,
  insightRowRecord,
  type InsightMark,
} from "@/lib/exam-analysis/insightRecords";
import {
  buildSchoolTrendRows,
  schoolTrendRowId,
} from "@/lib/exam-analysis/schoolTrendAggregate";
import {
  claimInsightBranch,
  listBranchPaperStates,
  listSchoolTrendRows,
  loadInsightMarks,
  loadInsightRow,
  listAnalyzedBranches,
  loadBranchName,
  loadInsightRows,
  loadSchoolRowIds,
  releaseInsightBranch,
  removeTrendRows,
  upsertTrendRow,
  type TrendDatabase,
} from "@/lib/exam-analysis/trendTableSql";

import { bindPrismaPglite } from "../helpers/prismaPglite";

/**
 * 학교 경향 배치가 쓰는 SQL — `mathlab_exam_school_trend` 를 마이그레이션 없이 쓴다(검토서 §6 «저장»).
 * PGlite 에 적용된 마이그레이션과 같은 표를 만들고, Prisma 6 가 보내는 파라미터 형(OID)으로 부른다
 * (20 번 문서 2026-11-25 «같은 SQL 을 시험했지만 드라이버가 보내는 형이 달랐다»).
 */

const pg = new PGlite();
const db: TrendDatabase = {
  ...bindPrismaPglite(pg),
  transaction: (run) => pg.transaction((tx) => run(bindPrismaPglite(tx))),
};
afterAll(() => pg.close());

const BR = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const T0 = new Date("2026-12-07T05:00:00.000Z");

beforeAll(async () => {
  const migration = readFileSync(
    "prisma/migrations/20261204120000_mathlab_exam_analysis/migration.sql",
    "utf8",
  );
  const pick = (re: RegExp) => {
    const m = migration.match(re);
    if (!m) throw new Error(`마이그레이션에서 못 찾음: ${re}`);
    return m[0];
  };
  await pg.exec(pick(/CREATE TYPE "mathlab_exam_subject"[^;]+;/));
  await pg.exec(pick(/CREATE TYPE "mathlab_exam_paper_status"[^;]+;/));
  await pg.exec(
    pick(/CREATE TABLE "mathlab_exam_school_trend" \([\s\S]+?\n\);/),
  );
  // «지점 없음»(원장님 2026-12-08) — 뒤 마이그레이션이 학교 경향 줄의 지점 칸을 비울 수 있게 했다
  const noBranch = readFileSync(
    "prisma/migrations/20261208170000_mathlab_exam_no_branch/migration.sql",
    "utf8",
  ).match(
    /ALTER TABLE "mathlab_exam_school_trend" ALTER COLUMN "branch_id" DROP NOT NULL;/,
  );
  if (!noBranch) throw new Error("지점 없음 마이그레이션에서 못 찾음");
  await pg.exec(noBranch[0]);
  // 시험지 표는 상태 읽기에 쓰는 칸만(외래 키 없이) — 지점 칸은 뒤 마이그레이션처럼 비울 수 있다
  await pg.exec(`CREATE TABLE "mathlab_exam_paper" (
    "id" TEXT PRIMARY KEY,
    "branch_id" UUID,
    "subject" "mathlab_exam_subject" NOT NULL DEFAULT 'MATH',
    "updated_at" TIMESTAMP(3) NOT NULL,
    "status" "mathlab_exam_paper_status" NOT NULL DEFAULT 'COMPLETED'
  );`);
  await pg.exec(`CREATE TABLE "branch" (
    "id" UUID PRIMARY KEY,
    "name" VARCHAR(100) NOT NULL
  );`);
});

const GOOD = {
  overallTrend: "요약",
  keyPatterns: ["패턴"],
  difficultyAnalysis: "난이도",
  topicFocus: "단원",
  preparationTips: ["팁"],
};
const insightRec = (grade: string, schoolKey: string | null) =>
  insightRowRecord({
    id: insightRowId(BR, "MATH", { grade, schoolKey }),
    branchId: BR,
    subject: "MATH",
    grade,
    schoolKey,
    schoolName: schoolKey,
    fingerprint: `f-${grade}-${schoolKey}`,
    source: "ai",
    aiAttempts: 0,
    sampleSize: 2,
    paperIds: ["p1", "p2"],
    duplicatesSkipped: 1,
    insight: GOOD,
    generatedAt: T0,
  });

describe("trendTableSql — 같은 줄을 덮고 · 머리로 고르고 · 지점 것만 지운다", () => {
  it("인사이트 칸 · 학교별 줄 · 표시 줄을 쓰고 다시 쓰면 덮는다", async () => {
    await upsertTrendRow(db, insightRec("", null), T0);
    await upsertTrendRow(db, insightRec("중1", "한빛중"), T0);
    const school = buildSchoolTrendRows({
      branchId: BR,
      subject: "MATH",
      period: "2026-12",
      papers: [
        {
          paper: {
            id: "p1",
            subject: "MATH",
            grade: "중1",
            category: null,
            schoolId: null,
            schoolName: "한빛중",
            examScope: null,
            status: "COMPLETED",
            createdAt: T0,
            updatedAt: T0,
            latestAnalysisId: "a1",
            questionCount: 1,
          },
          questions: [{ difficulty: "3", topic: "중1 수학 > 문자와 식" }],
        },
      ],
    })[0]!;
    await upsertTrendRow(db, school, T0);
    await upsertTrendRow(db, { ...school, sampleSize: 5 }, T0);

    const rows = await loadInsightRows(db, BR, "MATH");
    expect(rows.map((r) => r.id).sort()).toEqual(
      [
        insightRowId(BR, "MATH", { grade: "", schoolKey: null }),
        insightRowId(BR, "MATH", { grade: "중1", schoolKey: "한빛중" }),
      ].sort(),
    );
    expect(rows[0]!.trendSummary).toMatchObject({ source: "ai" });
    expect(await loadSchoolRowIds(db, BR, "MATH")).toEqual([school.id]);

    const listed = await listSchoolTrendRows(db, {
      branchId: BR,
      subject: "MATH",
      excludePeriod: "ai-insight",
    });
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({
      id: schoolTrendRowId(BR, "MATH", "중1", "한빛중"),
      schoolName: "한빛중",
      grade: "중1",
      period: "2026-12",
      sampleSize: 5,
    });

    const stored = await loadInsightRow(
      db,
      insightRowId(BR, "MATH", { grade: "", schoolKey: null }),
    );
    expect(stored?.sampleSize).toBe(2);
    expect(JSON.parse(stored!.aiInsight!)).toEqual(GOOD);
    expect(await loadInsightRow(db, "없음")).toBeNull();
  });

  it("학교명 검색은 «포함» — %, _ 는 글자 그대로", async () => {
    const base = buildSchoolTrendRows({
      branchId: BR,
      subject: "MATH",
      period: "2026-12",
      papers: [
        {
          paper: {
            id: "q1",
            subject: "MATH",
            grade: "고1",
            category: null,
            schoolId: null,
            schoolName: "가_람%고",
            examScope: null,
            status: "COMPLETED",
            createdAt: T0,
            updatedAt: T0,
            latestAnalysisId: "a",
            questionCount: 1,
          },
          questions: [{ difficulty: "2", topic: "공통수학1 > 다항식" }],
        },
      ],
    })[0]!;
    await upsertTrendRow(db, base, T0);
    const find = (schoolName: string) =>
      listSchoolTrendRows(db, {
        branchId: BR,
        subject: "MATH",
        schoolName,
        excludePeriod: "ai-insight",
      }).then((rows) => rows.map((r) => r.schoolName));
    expect(await find("한빛")).toEqual(["한빛중"]);
    expect(await find("_람%")).toEqual(["가_람%고"]);
    expect(await find("%")).toEqual(["가_람%고"]);
    expect(await find("가람")).toEqual([]);
  });

  it("지우기는 그 지점의 줄만", async () => {
    const id = insightRowId(BR, "MATH", { grade: "", schoolKey: null });
    await removeTrendRows(db, OTHER, [id]);
    expect(await loadInsightRow(db, id)).not.toBeNull();
    await removeTrendRows(db, BR, [id]);
    expect(await loadInsightRow(db, id)).toBeNull();
    await removeTrendRows(db, BR, []);
  });
});

describe("🔴 지점 분리 — 다른 지점의 줄은 읽지도 덮지도 않는다", () => {
  it("목록 · 인사이트 칸 · 학교별 id 는 그 지점 것만 · 같은 id 로 다른 지점이 쓰면 덮지 않는다", async () => {
    const mine = insightRowId(BR, "MATH", { grade: "", schoolKey: null });
    await upsertTrendRow(db, insightRec("", null), T0);
    const before = await loadInsightRow(db, mine);

    const theirSchool = {
      id: schoolTrendRowId(OTHER, "MATH", "중1", "한빛중"),
      branchId: OTHER,
      subject: "MATH",
      grade: "중1",
      period: "2026-12",
      schoolName: "한빛중",
      trendData: {},
      trendSummary: { focusAreas: [] },
      sampleSize: 9,
    };
    await upsertTrendRow(db, theirSchool, T0);
    await upsertTrendRow(
      db,
      {
        ...insightRec("", null),
        id: insightRowId(OTHER, "MATH", { grade: "", schoolKey: null }),
        branchId: OTHER,
      },
      T0,
    );
    // 다른 지점이 내 줄의 id 로 써도 덮이지 않는다
    await upsertTrendRow(
      db,
      { ...insightRec("", null), branchId: OTHER, sampleSize: 99 },
      T0,
    );
    expect(await loadInsightRow(db, mine)).toEqual(before);

    const list = await listSchoolTrendRows(db, {
      branchId: BR,
      subject: "MATH",
      excludePeriod: "ai-insight",
    });
    expect(list.map((r) => r.id)).not.toContain(theirSchool.id);
    expect(list.every((r) => r.id.startsWith(`school:${BR}:`))).toBe(true);
    expect(
      (await loadInsightRows(db, BR, "MATH")).every((r) =>
        r.id.startsWith(`insight:${BR}:`),
      ),
    ).toBe(true);
    expect(await loadSchoolRowIds(db, BR, "MATH")).not.toContain(
      theirSchool.id,
    );
    expect(await loadSchoolRowIds(db, OTHER, "MATH")).toEqual([theirSchool.id]);
  });

  it("학년을 주면 그 학년 줄만(원본 API 와 같다 — 화면은 학교명만 보낸다)", async () => {
    const grades = (grade?: string) =>
      listSchoolTrendRows(db, {
        branchId: BR,
        subject: "MATH",
        excludePeriod: "ai-insight",
        ...(grade ? { grade } : {}),
      }).then((rows) => rows.map((r) => r.grade).sort());
    expect(await grades()).toEqual(["고1", "중1"]);
    expect(await grades("중1")).toEqual(["중1"]);
    expect(await grades("중3")).toEqual([]);
  });
});

describe("cron 의 SQL — 지점 상태 · 표시 줄 · 잠금과 임대", () => {
  it("지점마다 시험지 수와 가장 늦은 변경 시각(ISO)", async () => {
    await pg.exec(`INSERT INTO mathlab_exam_paper VALUES
      ('x1', '${BR}', 'MATH', '2026-12-07 05:00:00.000'),
      ('x2', '${BR}', 'MATH', '2026-12-07 05:03:00.250'),
      ('x3', '${OTHER}', 'MATH', '2026-12-06 01:00:00.000'),
      ('x4', '${OTHER}', 'ENGLISH', '2026-12-08 01:00:00.000');`);
    const states = await listBranchPaperStates(db, "MATH");
    expect(
      states
        .map((s) => ({
          ...s,
          lastPaperUpdatedAt: s.lastPaperUpdatedAt?.toISOString(),
        }))
        .sort((a, b) => a.branchId.localeCompare(b.branchId)),
    ).toEqual([
      {
        branchId: BR,
        paperCount: 2,
        lastPaperUpdatedAt: "2026-12-07T05:03:00.250Z",
      },
      {
        branchId: OTHER,
        paperCount: 1,
        lastPaperUpdatedAt: "2026-12-06T01:00:00.000Z",
      },
    ]);
  });

  it("처음 잡으면 자리 표시를 두고 임대를 적는다 · 임대 중에는 못 잡는다 · 풀면 다시 잡힌다", async () => {
    const lease = new Date(T0.getTime() + 6 * 60_000);
    expect(
      await claimInsightBranch(db, {
        branchId: OTHER,
        subject: "MATH",
        now: T0,
        leaseUntil: lease,
      }),
    ).toBe(true);
    const marks = await loadInsightMarks(db, "MATH");
    const first = marks.get(OTHER)!;
    expect(first.leaseUntil).toBe(lease.toISOString());
    expect(first.version).toBe(""); // 아직 확인 전 — 다음에도 돈다
    expect(
      await claimInsightBranch(db, {
        branchId: OTHER,
        subject: "MATH",
        now: new Date(T0.getTime() + 60_000),
        leaseUntil: lease,
      }),
    ).toBe(false);

    // 실패로 풀면 앞의 확인(자리 표시)을 그대로 두고 임대만 푼다
    await releaseInsightBranch(db, {
      branchId: OTHER,
      subject: "MATH",
      mark: null,
      now: T0,
    });
    const released = (await loadInsightMarks(db, "MATH")).get(OTHER)!;
    expect(released.leaseUntil).toBeNull();
    expect(released.version).toBe("");

    // 기한이 지난 임대는 다시 잡힌다
    await claimInsightBranch(db, {
      branchId: OTHER,
      subject: "MATH",
      now: T0,
      leaseUntil: lease,
    });
    expect(
      await claimInsightBranch(db, {
        branchId: OTHER,
        subject: "MATH",
        now: new Date(lease.getTime() + 1),
        leaseUntil: new Date(lease.getTime() + 60_000),
      }),
    ).toBe(true);

    const done: InsightMark = {
      version: "1",
      paperCount: 1,
      lastPaperUpdatedAt: "2026-12-06T01:00:00.000Z",
      retry: false,
      checkedAt: T0.toISOString(),
      leaseUntil: null,
    };
    await releaseInsightBranch(db, {
      branchId: OTHER,
      subject: "MATH",
      mark: done,
      now: T0,
    });
    expect((await loadInsightMarks(db, "MATH")).get(OTHER)).toEqual(done);
  });

  it("풀 때 AI 사용량을 표시 줄에 더한다 — 확인을 바꿀 때도 · 임대만 풀 때도", async () => {
    const B5 = "55555555-5555-4555-8555-555555555555";
    const use = (calls: number, cost: number | null) => ({
      model: "claude-sonnet-5-5",
      calls,
      inputTokens: 1000 * calls,
      outputTokens: 800 * calls,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
      costNanoUsd: cost,
      costUsd: cost === null ? null : cost / 1e9,
    });
    const claim = () =>
      claimInsightBranch(db, {
        branchId: B5,
        subject: "MATH",
        now: T0,
        leaseUntil: new Date(T0.getTime() + 60_000),
      });
    expect(await claim()).toBe(true);
    await releaseInsightBranch(db, {
      branchId: B5,
      subject: "MATH",
      mark: null,
      usage: use(1, 10_000_000),
      now: T0,
    });
    expect(await claim()).toBe(true);
    const done: InsightMark = {
      version: "1",
      paperCount: 3,
      lastPaperUpdatedAt: null,
      retry: false,
      checkedAt: T0.toISOString(),
      leaseUntil: null,
    };
    await releaseInsightBranch(db, {
      branchId: B5,
      subject: "MATH",
      mark: done,
      usage: use(2, 20_000_000),
      now: T0,
    });
    const mark = (await loadInsightMarks(db, "MATH")).get(B5)!;
    expect(mark).toMatchObject({
      version: "1",
      paperCount: 3,
      leaseUntil: null,
    });
    expect(mark.usage).toEqual({ ...use(3, 30_000_000), costUsd: 0.03 });

    // 값을 모르는 호출이 섞이면 비용은 null(지어내지 않는다) · 토큰은 더한다
    expect(await claim()).toBe(true);
    await releaseInsightBranch(db, {
      branchId: B5,
      subject: "MATH",
      mark: null,
      usage: use(1, null),
      now: T0,
    });
    const after = (await loadInsightMarks(db, "MATH")).get(B5)!;
    expect(after.usage).toMatchObject({
      calls: 4,
      inputTokens: 4000,
      costNanoUsd: null,
      costUsd: null,
    });
    expect(after.version).toBe("1");

    // 사용량이 없으면 그대로
    expect(await claim()).toBe(true);
    await releaseInsightBranch(db, {
      branchId: B5,
      subject: "MATH",
      mark: null,
      usage: null,
      now: T0,
    });
    expect((await loadInsightMarks(db, "MATH")).get(B5)!.usage).toMatchObject({
      calls: 4,
    });
  });

  it("표시 줄은 학교별 목록 · 인사이트 칸 고르기에 안 걸린다", async () => {
    await upsertTrendRow(
      db,
      insightMarkRecord(BR, "MATH", {
        version: "1",
        paperCount: 2,
        lastPaperUpdatedAt: null,
        retry: false,
        checkedAt: T0.toISOString(),
        leaseUntil: null,
      }),
      T0,
    );
    expect(
      (await loadInsightRows(db, BR, "MATH")).map((r) => r.id),
    ).not.toContain(insightMarkId(BR, "MATH"));
    expect(
      (
        await listSchoolTrendRows(db, {
          branchId: BR,
          subject: "MATH",
          excludePeriod: "ai-insight",
        })
      ).map((r) => r.id),
    ).not.toContain(insightMarkId(BR, "MATH"));
    expect((await loadInsightMarks(db, "MATH")).get(BR)).toMatchObject({
      version: "1",
      paperCount: 2,
    });
  });
});

describe("시험지가 다 지워진 지점", () => {
  it("표시 줄이 있으면 0장으로 나온다 — 남은 칸을 걷으러 한 번 더 돈다", async () => {
    await pg.exec(`DELETE FROM mathlab_exam_paper WHERE branch_id = '${BR}';`);
    const states = await listBranchPaperStates(db, "MATH");
    expect(states.find((s) => s.branchId === BR)).toEqual({
      branchId: BR,
      paperCount: 0,
      lastPaperUpdatedAt: null,
    });
  });
});

describe("최고관리자의 지점 고르기 — 분석이 끝난 시험지가 있는 지점", () => {
  const B3 = "33333333-3333-4333-8333-333333333333";
  const B4 = "44444444-4444-4444-8444-444444444444";

  it("가장 최근에 분석이 끝난 지점부터 · 분석 중인 시험지는 세지도 차례에 넣지도 않는다 · 과목이 다르면 뺀다", async () => {
    await pg.exec(`INSERT INTO branch VALUES
      ('${BR}', '라지점'), ('${OTHER}', '가지점'), ('${B3}', '다지점'), ('${B4}', '나지점');`);
    await pg.exec(`INSERT INTO mathlab_exam_paper VALUES
      ('y1', '${B3}', 'MATH', '2026-12-07 06:00:00.000', 'COMPLETED'),
      ('y2', '${B3}', 'MATH', '2026-12-07 09:00:00.000', 'ANALYZING'),
      ('y3', '${B4}', 'MATH', '2026-12-07 07:00:00.000', 'COMPLETED'),
      ('y4', '${B4}', 'MATH', '2026-12-07 06:30:00.000', 'COMPLETED'),
      ('y5', '${BR}', 'ENGLISH', '2026-12-09 00:00:00.000', 'COMPLETED');`);
    expect(await listAnalyzedBranches(db, "MATH")).toEqual([
      { id: B4, name: "나지점", paperCount: 2 },
      { id: B3, name: "다지점", paperCount: 1 },
      { id: OTHER, name: "가지점", paperCount: 1 },
    ]);
  });

  it("지점 이름 — 없으면 null", async () => {
    expect(await loadBranchName(db, B3)).toBe("다지점");
    expect(
      await loadBranchName(db, "55555555-5555-4555-8555-555555555555"),
    ).toBeNull();
  });
});

describe("🔴 «지점 없음» 묶음 — 지점 칸이 빈 시험지 · 줄(원장님 2026-12-08)", () => {
  const NONE = "none";
  const noneInsight = () =>
    insightRowRecord({
      id: insightRowId(NONE, "MATH", { grade: "", schoolKey: null }),
      branchId: NONE,
      subject: "MATH",
      grade: "",
      schoolKey: null,
      schoolName: null,
      fingerprint: "f-none",
      source: "ai",
      aiAttempts: 0,
      sampleSize: 1,
      paperIds: ["n1"],
      duplicatesSkipped: 0,
      insight: GOOD,
      generatedAt: T0,
    });
  const noneSchool = () =>
    buildSchoolTrendRows({
      branchId: NONE,
      subject: "MATH",
      period: "2026-12",
      papers: [
        {
          paper: {
            id: "n1",
            subject: "MATH",
            grade: "중2",
            category: null,
            schoolId: null,
            schoolName: "누리중",
            examScope: null,
            status: "COMPLETED",
            createdAt: T0,
            updatedAt: T0,
            latestAnalysisId: "an1",
            questionCount: 1,
          },
          questions: [{ difficulty: "3", topic: "중2 수학 > 연립방정식" }],
        },
      ],
    })[0]!;

  it("줄의 지점 칸은 NULL — 고르기 · 목록 · 지우기가 지점 줄과 섞이지 않는다", async () => {
    const insight = noneInsight();
    const school = noneSchool();
    await upsertTrendRow(db, insight, T0);
    await upsertTrendRow(db, school, T0);
    await upsertTrendRow(db, { ...school, sampleSize: 4 }, T0);
    const raw = await pg.query<{ id: string; branch_id: string | null }>(
      `SELECT id, branch_id FROM mathlab_exam_school_trend WHERE starts_with(id, 'insight:none:') OR starts_with(id, 'school:none:') ORDER BY id`,
    );
    expect(raw.rows).toEqual([
      { id: insight.id, branch_id: null },
      { id: school.id, branch_id: null },
    ]);

    expect((await loadInsightRows(db, NONE, "MATH")).map((r) => r.id)).toEqual([
      insight.id,
    ]);
    expect(await loadSchoolRowIds(db, NONE, "MATH")).toEqual([school.id]);
    const listed = await listSchoolTrendRows(db, {
      branchId: NONE,
      subject: "MATH",
      excludePeriod: "ai-insight",
    });
    expect(listed.map((r) => [r.id, r.sampleSize])).toEqual([[school.id, 4]]);
    // 지점 줄 쪽에서는 안 보인다
    for (const branch of [BR, OTHER]) {
      expect(
        (await loadInsightRows(db, branch, "MATH")).map((r) => r.id),
      ).not.toContain(insight.id);
      expect(
        (
          await listSchoolTrendRows(db, {
            branchId: branch,
            subject: "MATH",
            excludePeriod: "ai-insight",
          })
        ).map((r) => r.id),
      ).not.toContain(school.id);
    }
    // 지점이 «지점 없음» 줄을 지우지 못하고, «지점 없음»은 제 줄만 지운다
    await removeTrendRows(db, OTHER, [school.id]);
    expect(await loadSchoolRowIds(db, NONE, "MATH")).toEqual([school.id]);
    await removeTrendRows(db, NONE, [
      school.id,
      insightRowId(OTHER, "MATH", { grade: "", schoolKey: null }),
    ]);
    expect(await loadSchoolRowIds(db, NONE, "MATH")).toEqual([]);
    expect(
      await loadInsightRow(
        db,
        insightRowId(OTHER, "MATH", { grade: "", schoolKey: null }),
      ),
    ).not.toBeNull();
  });

  it("같은 id 로 지점이 써도 «지점 없음» 줄을 덮지 않는다 · 그 거꾸로도", async () => {
    const insight = noneInsight();
    const before = await loadInsightRow(db, insight.id);
    await upsertTrendRow(db, { ...insight, branchId: BR, sampleSize: 99 }, T0);
    expect(await loadInsightRow(db, insight.id)).toEqual(before);
    const mine = insightRowId(BR, "MATH", { grade: "", schoolKey: null });
    const mineBefore = await loadInsightRow(db, mine);
    await upsertTrendRow(
      db,
      { ...insightRec("", null), branchId: NONE, sampleSize: 77 },
      T0,
    );
    expect(await loadInsightRow(db, mine)).toEqual(mineBefore);
  });

  it("cron — «지점 없음» 시험지를 한 갈래로 센다 · 잡고 풀고 표시 줄을 읽는다", async () => {
    await pg.exec(`INSERT INTO mathlab_exam_paper VALUES
      ('n1', NULL, 'MATH', '2026-12-08 01:00:00.000', 'COMPLETED'),
      ('n2', NULL, 'MATH', '2026-12-08 02:30:00.500', 'ANALYZING'),
      ('n3', NULL, 'ENGLISH', '2026-12-09 01:00:00.000', 'COMPLETED');`);
    const states = await listBranchPaperStates(db, "MATH");
    expect(states.find((s) => s.branchId === NONE)).toEqual({
      branchId: NONE,
      paperCount: 2,
      lastPaperUpdatedAt: new Date("2026-12-08T02:30:00.500Z"),
    });
    expect(states.filter((s) => s.branchId === NONE)).toHaveLength(1);

    const lease = new Date(T0.getTime() + 6 * 60_000);
    const claim = (now: Date) =>
      claimInsightBranch(db, {
        branchId: NONE,
        subject: "MATH",
        now,
        leaseUntil: lease,
      });
    expect(await claim(T0)).toBe(true);
    expect(await claim(new Date(T0.getTime() + 1000))).toBe(false);
    const [markRow] = (
      await pg.query<{ branch_id: string | null }>(
        `SELECT branch_id FROM mathlab_exam_school_trend WHERE id = $1`,
        [insightMarkId(NONE, "MATH")],
      )
    ).rows;
    expect(markRow).toEqual({ branch_id: null });
    expect((await loadInsightMarks(db, "MATH")).get(NONE)?.leaseUntil).toBe(
      lease.toISOString(),
    );
    const done: InsightMark = {
      version: "1",
      paperCount: 2,
      lastPaperUpdatedAt: "2026-12-08T02:30:00.500Z",
      retry: false,
      checkedAt: T0.toISOString(),
      leaseUntil: null,
    };
    await releaseInsightBranch(db, {
      branchId: NONE,
      subject: "MATH",
      mark: done,
      now: T0,
    });
    expect((await loadInsightMarks(db, "MATH")).get(NONE)).toEqual(done);

    // 시험지가 다 지워져도 표시 줄이 있으면 0장으로 — 남은 줄을 걷으러 한 번 더 돈다
    await pg.exec(`DELETE FROM mathlab_exam_paper WHERE branch_id IS NULL;`);
    expect(
      (await listBranchPaperStates(db, "MATH")).find(
        (s) => s.branchId === NONE,
      ),
    ).toEqual({ branchId: NONE, paperCount: 0, lastPaperUpdatedAt: null });
  });

  it("최고관리자의 지점 고르기 — 분석이 끝난 «지점 없음» 시험지가 있으면 «지점 없음» 한 줄", async () => {
    await pg.exec(`INSERT INTO mathlab_exam_paper VALUES
      ('n4', NULL, 'MATH', '2026-12-10 00:00:00.000', 'COMPLETED'),
      ('n5', NULL, 'MATH', '2026-12-10 01:00:00.000', 'ANALYZING');`);
    const options = await listAnalyzedBranches(db, "MATH");
    expect(options[0]).toEqual({ id: NONE, name: "지점 없음", paperCount: 1 });
    expect(options.filter((o) => o.id === NONE)).toHaveLength(1);
    expect(await loadBranchName(db, NONE)).toBe("지점 없음");
  });
});

it("SQL 의 모든 파라미터에 형을 붙였다(Prisma 는 문맥으로 형을 추론하게 두지 않는다)", () => {
  const path = "src/lib/exam-analysis/trendTableSql.ts";
  const tree = ts.createSourceFile(
    path,
    readFileSync(path, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const missing: string[] = [];
  let statements = 0;
  function visit(node: ts.Node) {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateExpression(node)
    ) {
      const sql = node.getText(tree);
      if (/\b(SELECT|INSERT|UPDATE|DELETE)\b/.test(sql)) {
        statements += 1;
        for (const m of sql.matchAll(/\$\d+(?!\d|::)/g))
          missing.push(`${m[0]} in ${sql.slice(0, 80)}`);
      }
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  expect(statements).toBeGreaterThan(5);
  expect(missing).toEqual([]);
});
