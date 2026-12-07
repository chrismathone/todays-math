import { describe, expect, it, vi } from "vitest";

import type { InsightPaper } from "@/lib/exam-analysis/examIdentity";
import {
  INSIGHT_MAX_AI_ATTEMPTS,
  INSIGHT_PERIOD,
  INSIGHT_SETTLE_MS,
  INSIGHT_VERSION,
  insightRowId,
} from "@/lib/exam-analysis/insightBatch";
import {
  INSIGHT_CRON_BUDGET_MS,
  INSIGHT_CRON_LEASE_MS,
  insightBranchDue,
  runInsightBranch,
  runInsightCron,
  type BranchPaperState,
  type InsightBranchStore,
  type InsightCronDeps,
  type InsightMark,
} from "@/lib/exam-analysis/insightCron";
import {
  insightMarkId,
  insightMarkRecord,
  insightRowRecord,
  insightRowPrefix,
  insightViewOf,
  readInsightMark,
  storedInsightRowOf,
} from "@/lib/exam-analysis/insightRecords";
import { schoolTrendRowId } from "@/lib/exam-analysis/schoolTrendAggregate";
import type {
  InsightTextModel,
  TrendInsight,
} from "@/lib/exam-analysis/trendInsight";

/**
 * 학교 경향 인사이트 배치를 운영에 잇는 속 — 5분 cron(검토서 §6 ①) · 학교별 집계(④) · 저장 꼴.
 * DB 는 가짜 저장소로 넣는다(운영 DB 금지). Claude 는 가짜 전송(유료 호출 금지).
 */

const T0 = new Date("2026-12-07T05:00:00.000Z");
const at = (min: number) => new Date(T0.getTime() + min * 60_000);
const BR = "11111111-1111-4111-8111-111111111111";

let seq = 0;
function paper(over: Partial<InsightPaper> = {}): InsightPaper {
  seq += 1;
  return {
    id: `p${seq}`,
    subject: "MATH",
    grade: "중1",
    category: null,
    schoolId: null,
    schoolName: "한빛중",
    examScope: { examYear: 2026, examSemester: 1, examCategory: "MIDTERM" },
    fileHashes: null,
    status: "COMPLETED",
    createdAt: new Date(T0.getTime() + seq * 1000),
    updatedAt: new Date(T0.getTime() + seq * 1000),
    latestAnalysisId: `a${seq}`,
    questionCount: 2,
    ...over,
  };
}
const QS = [
  {
    difficulty: "4",
    question_type: "algebra",
    question_format: "essay",
    points: 6,
    topic: "중1 수학 > 문자와 식 > 일차식",
    confidence: 0.9,
  },
  {
    difficulty: "2",
    question_type: "geometry",
    question_format: "objective",
    points: 4,
    topic: "중1 수학 > 기본 도형 > 각",
    confidence: 0.8,
  },
];
const GOOD: TrendInsight = {
  overallTrend: "요약",
  keyPatterns: ["패턴"],
  difficultyAnalysis: "난이도",
  topicFocus: "단원",
  preparationTips: ["팁"],
};

describe("저장 꼴 — `mathlab_exam_school_trend` 한 줄 = 한 칸(마이그레이션 없음)", () => {
  const write = {
    id: insightRowId(BR, "MATH", { grade: "중1", schoolKey: "한빛중" }),
    branchId: BR,
    subject: "MATH",
    grade: "중1",
    schoolKey: "한빛중",
    schoolName: "한빛 중학교",
    fingerprint: "f1",
    source: "rule" as const,
    aiAttempts: 2,
    sampleSize: 3,
    paperIds: ["p1", "p2", "p3"],
    duplicatesSkipped: 1,
    insight: GOOD,
    generatedAt: T0,
  };

  it("period 는 «ai-insight» · 글은 ai_insight · 지문 · 출처 · 실패 횟수 · 시험지 · 사본 수는 trend_summary", () => {
    const rec = insightRowRecord(write);
    expect(rec).toMatchObject({
      id: write.id,
      branchId: BR,
      subject: "MATH",
      grade: "중1",
      period: INSIGHT_PERIOD,
      schoolName: "한빛 중학교",
      sampleSize: 3,
    });
    expect(JSON.parse(rec.aiInsight)).toEqual(GOOD);
    expect(rec.trendSummary).toEqual({
      version: INSIGHT_VERSION,
      fingerprint: "f1",
      source: "rule",
      aiAttempts: 2,
      paperIds: ["p1", "p2", "p3"],
      duplicatesSkipped: 1,
      schoolKey: "한빛중",
      generatedAt: T0.toISOString(),
    });
  });

  it("되읽기 — 배치가 보는 칸 · 화면이 보는 칸", () => {
    const rec = insightRowRecord(write);
    expect(storedInsightRowOf(rec)).toEqual({
      id: write.id,
      fingerprint: "f1",
      source: "rule",
      aiAttempts: 2,
    });
    expect(insightViewOf(rec)).toEqual({
      insight: GOOD,
      sampleSize: 3,
      duplicatesSkipped: 1,
      source: "rule",
      generatedAt: T0.toISOString(),
    });
  });

  it("모양이 깨진 줄은 «없음»으로 읽는다(배치는 다시 만들고, 화면은 빈 칸)", () => {
    expect(storedInsightRowOf({ id: "x", trendSummary: "깨짐" })).toEqual({
      id: "x",
      fingerprint: null,
      source: null,
      aiAttempts: 0,
    });
    expect(
      insightViewOf({
        aiInsight: "{ 깨짐",
        trendSummary: {},
        sampleSize: 1,
      }),
    ).toBeNull();
  });

  it("🔴 지점 표시 줄(mark)은 인사이트 칸의 id 머리에 안 걸린다 — 배치가 지우지 않게", () => {
    expect(
      insightMarkId(BR, "MATH").startsWith(insightRowPrefix(BR, "MATH")),
    ).toBe(false);
    expect(write.id.startsWith(insightRowPrefix(BR, "MATH"))).toBe(true);
  });

  it("지점 표시 줄 — 쓰고 읽는다 · 모양이 다르면 null", () => {
    const mark: InsightMark = {
      version: INSIGHT_VERSION,
      paperCount: 3,
      lastPaperUpdatedAt: T0.toISOString(),
      retry: false,
      checkedAt: T0.toISOString(),
      leaseUntil: null,
    };
    const rec = insightMarkRecord(BR, "MATH", mark);
    expect(rec).toMatchObject({
      id: insightMarkId(BR, "MATH"),
      period: INSIGHT_PERIOD,
      grade: "",
      schoolName: null,
      sampleSize: 0,
    });
    expect(readInsightMark(rec.trendData)).toEqual(mark);
    expect(readInsightMark({ kind: "다른 것" })).toBeNull();
    expect(readInsightMark(null)).toBeNull();
  });
});

describe("insightBranchDue — 시험지가 마지막 확인 뒤에 바뀐 지점만", () => {
  const state: BranchPaperState = {
    branchId: BR,
    paperCount: 3,
    lastPaperUpdatedAt: T0,
  };
  const mark: InsightMark = {
    version: INSIGHT_VERSION,
    paperCount: 3,
    lastPaperUpdatedAt: T0.toISOString(),
    retry: false,
    checkedAt: at(5).toISOString(),
    leaseUntil: null,
  };

  it("확인한 뒤로 바뀐 것이 없으면 돌지 않는다", () => {
    expect(insightBranchDue(state, mark)).toBe(false);
  });

  it("처음 · 시험지가 바뀜 · 늘거나 줆(지움) · 판이 바뀜 · 다시 해 볼 칸이 남음이면 돈다", () => {
    expect(insightBranchDue(state, null)).toBe(true);
    expect(
      insightBranchDue({ ...state, lastPaperUpdatedAt: at(1) }, mark),
    ).toBe(true);
    expect(insightBranchDue({ ...state, paperCount: 2 }, mark)).toBe(true);
    expect(insightBranchDue(state, { ...mark, version: "0" })).toBe(true);
    expect(insightBranchDue(state, { ...mark, retry: true })).toBe(true);
  });

  it("시험지가 다 지워진 지점은 한 번 돌아 칸을 지운다 · 처음부터 없던 지점은 안 돈다", () => {
    expect(insightBranchDue(undefined, mark)).toBe(true);
    expect(insightBranchDue(undefined, { ...mark, paperCount: 0 })).toBe(false);
    expect(insightBranchDue(undefined, null)).toBe(false);
  });
});

/** 메모리 저장소 — `mathlab_exam_school_trend` 와 시험지 두 표의 가짜 */
function memoryStore(papers: InsightPaper[]) {
  const rows = new Map<string, Record<string, unknown>>();
  const store: InsightBranchStore = {
    loadPapers: async () => papers,
    loadQuestions: async (ids) =>
      new Map(ids.map((id) => [id, QS] as [string, unknown])),
    loadInsightRows: async (branchId, subject) =>
      [...rows.values()]
        .filter((r) =>
          String(r.id).startsWith(insightRowPrefix(branchId, subject)),
        )
        .map((r) => ({ id: String(r.id), trendSummary: r.trendSummary })),
    saveInsightRow: async (rec) => {
      rows.set(rec.id, { ...rec });
    },
    loadSchoolRowIds: async (branchId, subject) =>
      [...rows.keys()].filter((id) =>
        id.startsWith(`school:${branchId}:${subject}:`),
      ),
    saveSchoolRow: async (row) => {
      rows.set(row.id, { ...row });
    },
    removeRows: async (_branchId, ids) => {
      for (const id of ids) rows.delete(id);
    },
  };
  return { store, rows };
}

describe("runInsightBranch — 인사이트 칸과 학교별 집계를 같은 차례에", () => {
  it("칸마다 AI 글을 저장하고 · 지시문에는 칸의 범위 · 학교별 줄도 만든다", async () => {
    const a = paper();
    const copy = paper({ schoolName: "한빛 중학교" });
    const { store, rows } = memoryStore([a, copy]);
    const callModel = vi.fn<InsightTextModel>(async () => JSON.stringify(GOOD));
    const result = await runInsightBranch({
      branchId: BR,
      subject: "MATH",
      store,
      callModel,
      now: () => at(60),
    });
    expect(result).toMatchObject({
      status: "ready",
      aiCalls: 1,
      saved: 4,
      schoolRows: 1,
      deferred: 0,
    });
    expect(callModel).toHaveBeenCalledTimes(1);
    const prompt = callModel.mock.calls[0]![0].prompt;
    expect(prompt).toContain("- 범위: 한빛중 중1 시험지 1장");
    expect(prompt).toContain("이 데이터는 시험지 한 장의 분석입니다.");
    const all = rows.get(
      insightRowId(BR, "MATH", { grade: "", schoolKey: null }),
    );
    expect(insightViewOf(all as never)).toMatchObject({
      insight: GOOD,
      sampleSize: 1,
      duplicatesSkipped: 1,
      source: "ai",
    });
    expect(rows.has(schoolTrendRowId(BR, "MATH", "중1", "한빛중"))).toBe(true);
  });

  it("AI 가 실패하면 규칙 기반 글(네 영역 라벨)을 둔다", async () => {
    const { store, rows } = memoryStore([paper()]);
    const result = await runInsightBranch({
      branchId: BR,
      subject: "MATH",
      store,
      callModel: async () => {
        throw new Error("down");
      },
      now: () => at(60),
    });
    expect(result).toMatchObject({ ruleFallbacks: 1, retryPending: true });
    const view = insightViewOf(
      rows.get(
        insightRowId(BR, "MATH", { grade: "", schoolKey: null }),
      ) as never,
    );
    expect(view?.source).toBe("rule");
    expect(view?.insight.keyPatterns[0]).toMatch(
      /^(변화와 관계|도형과 측정) 유형이/,
    );
  });

  it("기다리는 동안에는 학교별 집계도 건드리지 않는다", async () => {
    const { store, rows } = memoryStore([paper({ updatedAt: at(59) })]);
    const result = await runInsightBranch({
      branchId: BR,
      subject: "MATH",
      store,
      callModel: async () => JSON.stringify(GOOD),
      now: () => at(60),
    });
    expect(result.status).toBe("waiting");
    expect(rows.size).toBe(0);
  });

  it("시험지가 없어진 학교의 줄은 지운다", async () => {
    const a = paper({ schoolName: "한빛중" });
    const b = paper({ schoolName: "가람고", grade: "고1" });
    const papers = [a, b];
    const { store, rows } = memoryStore(papers);
    const run = () =>
      runInsightBranch({
        branchId: BR,
        subject: "MATH",
        store,
        callModel: async () => JSON.stringify(GOOD),
        now: () => at(60),
      });
    await run();
    expect(rows.has(schoolTrendRowId(BR, "MATH", "고1", "가람고"))).toBe(true);
    papers.pop();
    const second = await run();
    expect(rows.has(schoolTrendRowId(BR, "MATH", "고1", "가람고"))).toBe(false);
    expect(
      rows.has(insightRowId(BR, "MATH", { grade: "고1", schoolKey: "가람고" })),
    ).toBe(false);
    expect(second.removed).toBeGreaterThan(0);
  });

  it("🔴 지점 분리 — 그 지점의 시험지로만 세고, 그 지점의 줄만 쓰고 지운다", async () => {
    const OTHER = "22222222-2222-4222-8222-222222222222";
    const byBranch = new Map([
      [BR, [paper({ schoolName: "한빛중" })]],
      [OTHER, [paper({ schoolName: "가람고", grade: "고1" })]],
    ]);
    const { store, rows } = memoryStore([]);
    const asked: string[] = [];
    store.loadPapers = async (branchId) => {
      asked.push(branchId);
      return byBranch.get(branchId) ?? [];
    };
    const removedFrom: string[] = [];
    const remove = store.removeRows;
    store.removeRows = async (branchId, ids) => {
      removedFrom.push(branchId);
      return remove(branchId, ids);
    };
    const run = (branchId: string) =>
      runInsightBranch({
        branchId,
        subject: "MATH",
        store,
        callModel: async () => JSON.stringify(GOOD),
        now: () => at(60),
      });
    await run(BR);
    await run(OTHER);
    byBranch.set(OTHER, []);
    await run(OTHER);

    expect(asked).toEqual([BR, OTHER, OTHER]);
    expect(new Set(removedFrom)).toEqual(new Set([OTHER]));
    // 내 지점의 줄은 남고 내 시험지만 셌다
    const mine = [...rows.values()].filter((r) => r.branchId === BR);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((r) => String(r.id).includes(`:${BR}:`))).toBe(true);
    expect(mine.map((r) => r.schoolName)).not.toContain("가람고");
    expect([...rows.values()].some((r) => r.branchId === OTHER)).toBe(false);
  });
});

describe("runInsightCron — 5분마다 · 바뀐 지점만 · 지점마다 잠금", () => {
  function cronDeps(over: Partial<InsightCronDeps> = {}) {
    const marks = new Map<string, InsightMark>();
    const released: Array<[string, InsightMark | null]> = [];
    const ran: string[] = [];
    const deps: InsightCronDeps = {
      listBranchStates: async () => [
        { branchId: "b1", paperCount: 2, lastPaperUpdatedAt: T0 },
        { branchId: "b2", paperCount: 1, lastPaperUpdatedAt: T0 },
      ],
      loadMarks: async () => marks,
      claim: async () => true,
      runBranch: async (branchId) => {
        ran.push(branchId);
        return {
          status: "ready",
          aiCalls: 1,
          ruleFallbacks: 0,
          saved: 4,
          removed: 0,
          kept: 0,
          deferred: 0,
          retryPending: false,
          schoolRows: 1,
        };
      },
      release: async (branchId, mark) => {
        released.push([branchId, mark]);
        if (mark) marks.set(branchId, mark);
      },
      now: () => at(60),
      ...over,
    };
    return { deps, marks, released, ran };
  }

  it("AI 사용량(토큰 · 비용)을 지점 표시 줄에 넘긴다 — 끝까지 돈 지점도 · 남긴 지점도 · 던진 지점은 null", async () => {
    const usage = {
      model: "claude-sonnet-5-5",
      calls: 2,
      inputTokens: 2100,
      outputTokens: 1600,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
      costNanoUsd: 20_200_000,
      costUsd: 0.0202,
    };
    const got: Array<[string, unknown]> = [];
    const f = cronDeps({
      listBranchStates: async () => [
        { branchId: "b1", paperCount: 2, lastPaperUpdatedAt: T0 },
        { branchId: "b2", paperCount: 1, lastPaperUpdatedAt: T0 },
        { branchId: "b3", paperCount: 1, lastPaperUpdatedAt: T0 },
      ],
      runBranch: async (branchId) => {
        if (branchId === "b3") throw new Error("db");
        return {
          status: "ready",
          aiCalls: 2,
          ruleFallbacks: 0,
          saved: 4,
          removed: 0,
          kept: 0,
          deferred: branchId === "b2" ? 1 : 0,
          retryPending: false,
          schoolRows: 1,
          usage,
        };
      },
      release: async (branchId, _mark, u) => {
        got.push([branchId, u]);
      },
    });
    const result = await runInsightCron(f.deps);
    expect(got).toEqual([
      ["b1", usage],
      ["b2", usage],
      ["b3", null],
    ]);
    expect(result.branches.map((b) => b.outcome)).toEqual([
      "done",
      "deferred",
      "error",
    ]);
  });

  it("바뀐 지점을 돌고 마지막 확인을 «그때의 시험지 수 · 마지막 변경»으로 남긴다", async () => {
    const f = cronDeps();
    f.marks.set("b2", {
      version: INSIGHT_VERSION,
      paperCount: 1,
      lastPaperUpdatedAt: T0.toISOString(),
      retry: false,
      checkedAt: at(10).toISOString(),
      leaseUntil: null,
    });
    const result = await runInsightCron(f.deps);
    expect(f.ran).toEqual(["b1"]);
    expect(result.branches).toEqual([
      expect.objectContaining({ branchId: "b1", outcome: "done" }),
    ]);
    expect(f.released).toEqual([
      [
        "b1",
        {
          version: INSIGHT_VERSION,
          paperCount: 2,
          lastPaperUpdatedAt: T0.toISOString(),
          retry: false,
          checkedAt: at(60).toISOString(),
          leaseUntil: null,
        },
      ],
    ]);
  });

  it("다른 실행이 잡고 있는 지점은 건너뛴다(잠금 · 임대)", async () => {
    const f = cronDeps({ claim: async (branchId) => branchId !== "b1" });
    const result = await runInsightCron(f.deps);
    expect(f.ran).toEqual(["b2"]);
    expect(result.branches.map((b) => [b.branchId, b.outcome])).toEqual([
      ["b1", "busy"],
      ["b2", "done"],
    ]);
  });

  it("임대 기한은 함수 실행 상한보다 길다", async () => {
    const claim = vi.fn(async () => true);
    await runInsightCron(cronDeps({ claim }).deps);
    expect(claim).toHaveBeenCalledWith(
      "b1",
      at(60),
      new Date(at(60).getTime() + INSIGHT_CRON_LEASE_MS),
    );
    expect(INSIGHT_CRON_LEASE_MS).toBeGreaterThan(300_000);
    expect(INSIGHT_CRON_BUDGET_MS).toBeLessThan(300_000 - 60_000);
  });

  it("기다림 · 남긴 묶음이면 마지막 확인을 옮기지 않는다(임대만 푼다) — 다음 cron 이 이어서", async () => {
    for (const partial of [
      { status: "waiting" as const, deferred: 0 },
      { status: "ready" as const, deferred: 2 },
    ]) {
      const f = cronDeps({
        listBranchStates: async () => [
          { branchId: "b1", paperCount: 2, lastPaperUpdatedAt: T0 },
        ],
        runBranch: async () => ({
          aiCalls: 0,
          ruleFallbacks: 0,
          saved: 0,
          removed: 0,
          kept: 0,
          retryPending: false,
          schoolRows: 0,
          ...partial,
        }),
      });
      await runInsightCron(f.deps);
      expect(f.released).toEqual([["b1", null]]);
    }
  });

  it("다시 해 볼 칸이 남으면 표시해 다음 cron 에서 다시 돈다", async () => {
    const f = cronDeps({
      listBranchStates: async () => [
        { branchId: "b1", paperCount: 2, lastPaperUpdatedAt: T0 },
      ],
      runBranch: async () => ({
        status: "ready",
        aiCalls: 1,
        ruleFallbacks: 1,
        saved: 4,
        removed: 0,
        kept: 0,
        deferred: 0,
        retryPending: true,
        schoolRows: 1,
      }),
    });
    await runInsightCron(f.deps);
    expect(f.released[0]![1]?.retry).toBe(true);
  });

  it("한 지점이 던져도 다음 지점은 돈다 · 임대는 풀고 마지막 확인은 그대로", async () => {
    const f = cronDeps({
      runBranch: async (branchId) => {
        if (branchId === "b1") throw new Error("DB 끊김");
        return {
          status: "ready",
          aiCalls: 0,
          ruleFallbacks: 0,
          saved: 0,
          removed: 0,
          kept: 4,
          deferred: 0,
          retryPending: false,
          schoolRows: 1,
        };
      },
    });
    const result = await runInsightCron(f.deps);
    expect(result.branches.map((b) => [b.branchId, b.outcome])).toEqual([
      ["b1", "error"],
      ["b2", "done"],
    ]);
    expect(result.errors).toHaveLength(1);
    expect(f.released[0]).toEqual(["b1", null]);
  });

  it("시간 예산이 다 되면 남은 지점을 다음 cron 으로 넘기고, 돌던 지점에는 멈추라고 알린다", async () => {
    let clock = at(60).getTime();
    let stopSeen = false;
    const ran: string[] = [];
    const f = cronDeps({
      now: () => new Date(clock),
      runBranch: async (branchId, shouldStop) => {
        ran.push(branchId);
        clock += INSIGHT_CRON_BUDGET_MS + 1;
        stopSeen = shouldStop();
        return {
          status: "ready",
          aiCalls: 1,
          ruleFallbacks: 0,
          saved: 1,
          removed: 0,
          kept: 0,
          deferred: 1,
          retryPending: false,
          schoolRows: 0,
        };
      },
    });
    const result = await runInsightCron(f.deps);
    expect(stopSeen).toBe(true);
    expect(ran).toEqual(["b1"]);
    expect(result.branches.map((b) => [b.branchId, b.outcome])).toEqual([
      ["b1", "deferred"],
      ["b2", "later"],
    ]);
  });

  it("상수 — 지점이 조용해지는 기다림(3분)이 cron 간격(5분) 안이다", () => {
    expect(INSIGHT_SETTLE_MS).toBeLessThanOrEqual(5 * 60_000);
    expect(INSIGHT_MAX_AI_ATTEMPTS).toBe(3);
  });
});
