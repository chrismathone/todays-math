import { describe, expect, it, vi } from "vitest";

import {
  INSIGHT_MAX_AI_ATTEMPTS,
  INSIGHT_SETTLE_MS,
  dedupeExams,
  examIdentityKey,
  insightRowId,
  insightScopeForFilter,
  insightScopes,
  normalizeSchoolName,
  planInsightRefresh,
  readExamMeta,
  readFileHashes,
  runInsightBatch,
  withFileHashes,
  type InsightPaper,
  type StoredInsightRow,
} from "@/lib/exam-analysis/insightBatch";

/**
 * 학교 경향 AI 인사이트를 «시험지 분석이 끝날 때마다 저절로» 다시 만드는 배치의 속.
 * 원장님 2026-12-07 «인사이트 생성을 새 시험지가 업로드될때마다 알아서 배치 돌릴 수 있도록해.
 * 중복시험지로 하지 않도록 알아서».
 */

const T0 = new Date("2026-12-07T05:00:00.000Z");
const at = (min: number) => new Date(T0.getTime() + min * 60_000);
const LATER = at(60);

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
    examScope: {
      topics: [],
      examYear: 2026,
      examSemester: 1,
      examCategory: "MIDTERM",
    },
    fileHashes: null,
    status: "COMPLETED",
    // 올린 차례 = 만든 시각(초 단위로 벌린다 — 기다림 시험의 «지금»과 멀게)
    createdAt: new Date(T0.getTime() + seq * 1000),
    updatedAt: new Date(T0.getTime() + seq * 1000),
    latestAnalysisId: `a${seq}`,
    questionCount: 22,
    ...over,
  };
}

describe("readExamMeta — exam_scope JSON 의 연도 · 학기 · 시험 종류", () => {
  it("신형 객체에서 읽는다", () => {
    expect(
      readExamMeta({
        topics: ["일차방정식"],
        examYear: 2026,
        examSemester: 2,
        examCategory: "FINAL",
      }),
    ).toEqual({ year: 2026, semester: 2, examCategory: "FINAL" });
  });

  it("옛 배열 · 빈 값 · 이상한 값은 모름(null)이다", () => {
    const none = { year: null, semester: null, examCategory: null };
    expect(readExamMeta(["일차방정식"])).toEqual(none);
    expect(readExamMeta(null)).toEqual(none);
    expect(
      readExamMeta({ examYear: "2026", examSemester: 0, examCategory: 3 }),
    ).toEqual(none);
  });
});

describe("normalizeSchoolName", () => {
  it("띄어쓰기 · «고등학교/중학교» · «여자»를 줄여 같은 학교로 본다", () => {
    expect(normalizeSchoolName("가람 고등학교")).toBe("가람고");
    expect(normalizeSchoolName("가람고")).toBe("가람고");
    expect(normalizeSchoolName("경신여자고등학교")).toBe("경신여고");
    expect(normalizeSchoolName(" 한빛 중학교 ")).toBe("한빛중");
  });
});

describe("examIdentityKey — 같은 시험인지 가르는 열쇠", () => {
  it("빈 시험지와 학생 답안지, 학교 표기가 달라도 같은 시험이면 같은 열쇠다", () => {
    const a = paper({ schoolName: "한빛중", schoolId: "sch-1" });
    const b = paper({ schoolName: "한빛 중학교", schoolId: null });
    expect(examIdentityKey(a)).not.toBeNull();
    expect(examIdentityKey(a)).toBe(examIdentityKey(b));
  });

  it("학기 · 시험 종류 · 연도 · 학년 · 문항 수가 다르면 다른 시험이다", () => {
    const base = examIdentityKey(paper());
    expect(
      examIdentityKey(
        paper({
          examScope: {
            examYear: 2026,
            examSemester: 2,
            examCategory: "MIDTERM",
          },
        }),
      ),
    ).not.toBe(base);
    expect(
      examIdentityKey(
        paper({
          examScope: { examYear: 2026, examSemester: 1, examCategory: "FINAL" },
        }),
      ),
    ).not.toBe(base);
    expect(
      examIdentityKey(
        paper({
          examScope: {
            examYear: 2025,
            examSemester: 1,
            examCategory: "MIDTERM",
          },
        }),
      ),
    ).not.toBe(base);
    expect(examIdentityKey(paper({ grade: "중2" }))).not.toBe(base);
    expect(examIdentityKey(paper({ questionCount: 21 }))).not.toBe(base);
  });

  it("모의고사 · 기타 · 학교 · 연도 · 학기 · 문항 수를 모르면 열쇠가 없다(합치지 않는다)", () => {
    const meta = (
      examCategory: string | null,
      examYear: number | null = 2026,
    ) => ({
      examYear,
      examSemester: 1,
      examCategory,
    });
    expect(examIdentityKey(paper({ examScope: meta("MOCK") }))).toBeNull();
    expect(examIdentityKey(paper({ examScope: meta("OTHER") }))).toBeNull();
    expect(examIdentityKey(paper({ examScope: meta(null) }))).toBeNull();
    expect(
      examIdentityKey(paper({ examScope: meta("MIDTERM", null) })),
    ).toBeNull();
    expect(examIdentityKey(paper({ examScope: ["옛 배열"] }))).toBeNull();
    expect(examIdentityKey(paper({ schoolName: null }))).toBeNull();
    expect(examIdentityKey(paper({ questionCount: null }))).toBeNull();
  });

  it("고2 · 고3 은 한 학기에 과목이 여럿이라 과목이 없으면 열쇠가 없다", () => {
    expect(examIdentityKey(paper({ grade: "고2", category: null }))).toBeNull();
    const algebra = examIdentityKey(paper({ grade: "고2", category: "대수" }));
    const calculus = examIdentityKey(
      paper({ grade: "고2", category: "미적분Ⅰ" }),
    );
    expect(algebra).not.toBeNull();
    expect(algebra).not.toBe(calculus);
    expect(
      examIdentityKey(paper({ grade: "고1", category: null })),
    ).not.toBeNull();
  });
});

describe("dedupeExams — 같은 시험은 한 장만 센다", () => {
  it("빈 시험지 + 학생 답안 둘 → 가장 먼저 올린 한 장이 대표", () => {
    const blank = paper();
    const s1 = paper({ schoolName: "한빛 중학교" });
    const s2 = paper();
    const { representatives, duplicateOf } = dedupeExams([s2, blank, s1]);
    expect(representatives.map((p) => p.id)).toEqual([blank.id]);
    expect(duplicateOf).toEqual({ [s1.id]: blank.id, [s2.id]: blank.id });
  });

  it("분석이 안 끝난 시험지는 대표도 중복도 아니다", () => {
    const done = paper();
    const analyzing = paper({ status: "ANALYZING", latestAnalysisId: null });
    const noAnalysis = paper({ latestAnalysisId: null });
    const { representatives, duplicateOf } = dedupeExams([
      done,
      analyzing,
      noAnalysis,
    ]);
    expect(representatives.map((p) => p.id)).toEqual([done.id]);
    expect(duplicateOf).toEqual({});
  });

  it("정보가 없어도 같은 파일(sha256)을 올렸으면 합친다 — 열쇠와 파일이 이어지면 한 묶음", () => {
    const noMeta = { examScope: null };
    const a = paper({ ...noMeta, fileHashes: ["h1", "h2"] });
    const b = paper({ ...noMeta, fileHashes: ["h2", "h1"] });
    const c = paper({ fileHashes: ["h9"] });
    const d = paper({ fileHashes: ["h1", "h2"], examScope: c.examScope });
    const { representatives, duplicateOf } = dedupeExams([a, b, c, d]);
    expect(representatives.map((p) => p.id)).toEqual([a.id]);
    expect(duplicateOf).toEqual({ [b.id]: a.id, [c.id]: a.id, [d.id]: a.id });
  });

  it("같은 시험인지 모르는 시험지는 따로 센다", () => {
    const a = paper({ examScope: null });
    const b = paper({ examScope: null });
    expect(dedupeExams([a, b]).representatives).toHaveLength(2);
  });
});

describe("insightScopes — 화면의 학년 · 학교 거르기마다 하나", () => {
  it("전체 · 학년 · 학교 · 학교×학년 칸을 만든다", () => {
    const reps = [
      paper({ schoolName: "한빛중", grade: "중1" }),
      paper({ schoolName: "한빛중", grade: "중2" }),
      paper({ schoolName: "가람고", grade: "고1" }),
      paper({ schoolName: null, grade: "중1" }),
    ];
    const keys = insightScopes(reps)
      .map((s) => `${s.grade || "*"}/${s.schoolKey ?? "*"}:${s.papers.length}`)
      .sort();
    expect(keys).toEqual(
      [
        "*/*:4",
        "중1/*:2",
        "중2/*:1",
        "고1/*:1",
        "*/한빛중:2",
        "*/가람고:1",
        "중1/한빛중:1",
        "중2/한빛중:1",
        "고1/가람고:1",
      ].sort(),
    );
  });

  it("지문은 시험지 차례와 상관없고, 다시 분석하면 바뀐다", () => {
    const a = paper();
    const b = paper({ schoolName: "다온중" });
    const all = (ps: InsightPaper[]) =>
      insightScopes(ps).find((s) => !s.grade && !s.schoolKey)!.fingerprint;
    expect(all([a, b])).toBe(all([b, a]));
    expect(all([a, { ...b, latestAnalysisId: "a-re" }])).not.toBe(all([a, b]));
  });
});

describe("planInsightRefresh — 무엇을 다시 만들지", () => {
  const BR = "br-1";

  /** 계획대로 다 만들었다고 치고 저장된 줄을 돌려준다 */
  function storedAfter(
    papers: InsightPaper[],
    now: Date,
    source: "ai" | "rule" = "ai",
  ): StoredInsightRow[] {
    const plan = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers,
      stored: [],
      now,
    });
    return plan.jobs.flatMap((j) =>
      j.scopes.map((s) => ({
        id: s.rowId,
        fingerprint: j.fingerprint,
        source,
        aiAttempts: source === "rule" ? 1 : 0,
      })),
    );
  }

  it("마지막 변경 뒤 잠시 기다린다 — 연달아 올리는 시험지를 한 번에 묶는다", () => {
    const ps = [paper({ updatedAt: T0 })];
    const plan = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: ps,
      stored: [],
      now: new Date(T0.getTime() + INSIGHT_SETTLE_MS - 1),
    });
    expect(plan.status).toBe("waiting");
    expect(plan.jobs).toEqual([]);
    expect(plan.remove).toEqual([]);
    expect(plan.waitUntil).toEqual(new Date(T0.getTime() + INSIGHT_SETTLE_MS));
  });

  it("분석 중인 시험지의 변경도 기다림에 든다", () => {
    const ps = [
      paper({ updatedAt: T0 }),
      paper({ status: "ANALYZING", latestAnalysisId: null, updatedAt: at(50) }),
    ];
    expect(
      planInsightRefresh({
        branchId: BR,
        subject: "MATH",
        papers: ps,
        stored: [],
        now: at(51),
      }).status,
    ).toBe("waiting");
  });

  it("처음에는 칸마다 만들되, 시험지 묶음이 같은 칸은 AI 를 한 번만 부른다", () => {
    const ps = [
      paper({ schoolName: "한빛중", grade: "중1" }),
      paper({ schoolName: "가람고", grade: "고1" }),
    ];
    const plan = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: ps,
      stored: [],
      now: LATER,
    });
    expect(plan.status).toBe("ready");
    const scopes = plan.jobs.flatMap((j) => j.scopes);
    expect(scopes).toHaveLength(7); // 전체 · 중1 · 고1 · 한빛중 · 가람고 · 중1/한빛중 · 고1/가람고
    // 전체(2장) 한 번 + 한빛중 묶음 한 번(중1 · 한빛중 · 중1/한빛중) + 가람고 묶음 한 번
    expect(plan.jobs).toHaveLength(3);
    expect(scopes.map((s) => s.rowId)).toContain(
      insightRowId(BR, "MATH", { grade: "중1", schoolKey: "한빛중" }),
    );
  });

  it("같은 시험을 또 올리면 아무것도 다시 만들지 않는다", () => {
    const first = paper();
    const stored = storedAfter([first], LATER);
    const copy = paper({ schoolName: "한빛 중학교" }); // 학생 답안지
    const plan = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: [first, copy],
      stored,
      now: at(120),
    });
    expect(plan.status).toBe("ready");
    expect(plan.jobs).toEqual([]);
    expect(plan.remove).toEqual([]);
    expect(plan.keep.sort()).toEqual(stored.map((r) => r.id).sort());
    expect(plan.duplicateOf).toEqual({ [copy.id]: first.id });
  });

  it("다른 시험이 오면 그 시험이 든 칸만 다시 만든다", () => {
    const a = paper({ schoolName: "한빛중", grade: "중1" });
    const b = paper({ schoolName: "가람고", grade: "고1" });
    const stored = storedAfter([a, b], LATER);
    const c = paper({
      schoolName: "가람고",
      grade: "고1",
      examScope: { examYear: 2026, examSemester: 2, examCategory: "MIDTERM" },
    });
    const plan = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: [a, b, c],
      stored,
      now: at(200),
    });
    const redo = plan.jobs
      .flatMap((j) =>
        j.scopes.map((s) => `${s.grade || "*"}/${s.schoolKey ?? "*"}`),
      )
      .sort();
    expect(redo).toEqual(["*/*", "*/가람고", "고1/*", "고1/가람고"].sort());
    expect(plan.keep).toHaveLength(3); // 중1 · 한빛중 · 중1/한빛중
  });

  it("AI 가 실패해 규칙 기반으로 둔 칸은 정해진 횟수까지 다시 해 본다", () => {
    const a = paper();
    const stored = storedAfter([a], LATER, "rule");
    const again = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: [a],
      stored,
      now: at(120),
    });
    expect(again.jobs.flatMap((j) => j.scopes)).toHaveLength(stored.length);
    expect(
      again.jobs.every((j) => j.scopes.every((s) => s.priorAiAttempts === 1)),
    ).toBe(true);

    const exhausted = stored.map((r) => ({
      ...r,
      aiAttempts: INSIGHT_MAX_AI_ATTEMPTS,
    }));
    const stop = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: [a],
      stored: exhausted,
      now: at(120),
    });
    expect(stop.jobs).toEqual([]);
  });

  it("지워진 시험지만 있던 칸은 지운다 · 시험지가 하나도 없으면 다 지운다", () => {
    const a = paper({ schoolName: "한빛중" });
    const b = paper({ schoolName: "가람고", grade: "고1" });
    const stored = storedAfter([a, b], LATER);
    const plan = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: [a],
      stored,
      now: at(120),
    });
    expect(plan.remove.sort()).toEqual(
      [
        insightRowId(BR, "MATH", { grade: "고1", schoolKey: null }),
        insightRowId(BR, "MATH", { grade: "", schoolKey: "가람고" }),
        insightRowId(BR, "MATH", { grade: "고1", schoolKey: "가람고" }),
      ].sort(),
    );

    const empty = planInsightRefresh({
      branchId: BR,
      subject: "MATH",
      papers: [],
      stored,
      now: at(120),
    });
    expect(empty.status).toBe("empty");
    expect(empty.remove.sort()).toEqual(stored.map((r) => r.id).sort());
  });
});

describe("runInsightBatch — 계획대로 부르고 저장한다", () => {
  const BR = "br-1";

  function fakeDeps(
    papers: InsightPaper[],
    stored: StoredInsightRow[],
    fail = false,
  ) {
    const saved: Array<{
      id: string;
      source: string;
      aiAttempts: number;
      sampleSize: number;
      duplicatesSkipped: number;
      insight: string;
    }> = [];
    const removed: string[] = [];
    const generate = vi.fn(async (ids: string[]) => {
      if (fail) throw new Error("AI down");
      return `ai:${ids.join(",")}`;
    });
    const fallback = vi.fn((ids: string[]) => `rule:${ids.join(",")}`);
    return {
      saved,
      removed,
      generate,
      fallback,
      deps: {
        branchId: BR,
        subject: "MATH",
        loadPapers: async () => papers,
        loadRows: async () => stored,
        generate,
        fallback,
        save: async (w: {
          id: string;
          source: string;
          aiAttempts: number;
          sampleSize: number;
          duplicatesSkipped: number;
          insight: string;
        }) => {
          saved.push(w);
        },
        remove: async (ids: string[]) => {
          removed.push(...ids);
        },
        now: () => LATER,
      },
    };
  }

  it("묶음마다 AI 를 한 번 부르고 칸마다 저장한다 — 대표 장 수와 걸러 낸 중복 수를 함께", async () => {
    const a = paper();
    const dup = paper();
    const f = fakeDeps([a, dup], []);
    const result = await runInsightBatch(f.deps);
    expect(f.generate).toHaveBeenCalledTimes(1);
    expect(f.generate).toHaveBeenCalledWith([a.id]);
    expect(f.saved).toHaveLength(4); // 전체 · 중1 · 한빛중 · 중1/한빛중
    expect(f.saved.every((s) => s.source === "ai" && s.aiAttempts === 0)).toBe(
      true,
    );
    expect(
      f.saved.every((s) => s.sampleSize === 1 && s.duplicatesSkipped === 1),
    ).toBe(true);
    expect(result).toMatchObject({
      status: "ready",
      aiCalls: 1,
      ruleFallbacks: 0,
      saved: 4,
      removed: 0,
    });
  });

  it("AI 가 실패하면 규칙 기반 글로 저장하고 실패 횟수를 센다", async () => {
    const a = paper();
    const f = fakeDeps([a], [], true);
    const result = await runInsightBatch(f.deps);
    expect(f.fallback).toHaveBeenCalledTimes(1);
    expect(
      f.saved.every(
        (s) =>
          s.source === "rule" &&
          s.aiAttempts === 1 &&
          s.insight === `rule:${a.id}`,
      ),
    ).toBe(true);
    expect(result).toMatchObject({ aiCalls: 1, ruleFallbacks: 1 });
  });

  it("다시 해 볼 칸이 남았는지 알린다 — 실패 횟수가 끝에 닿으면 남지 않는다", async () => {
    const a = paper();
    const failed = fakeDeps([a], [], true);
    expect((await runInsightBatch(failed.deps)).retryPending).toBe(true);
    expect((await runInsightBatch(fakeDeps([a], []).deps)).retryPending).toBe(
      false,
    );

    const stored = failed.saved.map((s) => ({
      id: s.id,
      fingerprint: (s as unknown as { fingerprint: string }).fingerprint,
      source: "rule" as const,
      aiAttempts: INSIGHT_MAX_AI_ATTEMPTS - 1,
    }));
    const last = fakeDeps([a], stored, true);
    const result = await runInsightBatch(last.deps);
    expect(result.ruleFallbacks).toBe(1);
    expect(
      last.saved.every((s) => s.aiAttempts === INSIGHT_MAX_AI_ATTEMPTS),
    ).toBe(true);
    expect(result.retryPending).toBe(false);
  });

  it("시간이 다 되면 새 묶음을 시작하지 않고 남긴 수를 알린다 — 지울 줄은 지운다", async () => {
    const a = paper({ schoolName: "한빛중", grade: "중1" });
    const b = paper({ schoolName: "가람고", grade: "고1" });
    const f = fakeDeps(
      [a, b],
      [{ id: "gone", fingerprint: "x", source: "ai", aiAttempts: 0 }],
    );
    let started = 0;
    const result = await runInsightBatch({
      ...f.deps,
      shouldStop: () => started >= 1,
      generate: async (ids: string[]) => {
        started += 1;
        return `ai:${ids.join(",")}`;
      },
    });
    expect(result.aiCalls).toBe(1);
    expect(result.deferred).toBe(2); // 묶음 셋(전체 · 한빛중 · 가람고) 중 둘
    expect(f.removed).toEqual(["gone"]);
    expect(result.status).toBe("ready");
  });

  it("기다리는 동안에는 아무것도 부르지도 지우지도 않는다", async () => {
    const a = paper({ updatedAt: LATER });
    const f = fakeDeps(
      [a],
      [{ id: "old", fingerprint: "x", source: "ai", aiAttempts: 0 }],
    );
    const result = await runInsightBatch(f.deps);
    expect(result.status).toBe("waiting");
    expect(f.generate).not.toHaveBeenCalled();
    expect(f.removed).toEqual([]);
  });
});

describe("insightScopeForFilter — 화면의 거르기가 어느 칸을 보이나", () => {
  const reps = [
    paper({ schoolName: "한빛중", grade: "중1" }),
    paper({ schoolName: "한빛중", grade: "중2" }),
    paper({ schoolName: "한별중", grade: "중1" }),
  ];

  it("학교 검색이 없으면 학년 칸", () => {
    expect(
      insightScopeForFilter({
        representatives: reps,
        grade: "중1",
        schoolSearch: "",
      }),
    ).toEqual({
      kind: "scope",
      grade: "중1",
      schoolKey: null,
    });
  });

  it("검색이 한 학교로 좁혀지면 그 학교 칸", () => {
    expect(
      insightScopeForFilter({
        representatives: reps,
        grade: "",
        schoolSearch: "한빛",
      }),
    ).toEqual({
      kind: "scope",
      grade: "",
      schoolKey: "한빛중",
    });
    // 학년까지 걸면 한 학교만 남는다
    expect(
      insightScopeForFilter({
        representatives: reps,
        grade: "중2",
        schoolSearch: "한",
      }),
    ).toEqual({
      kind: "scope",
      grade: "중2",
      schoolKey: "한빛중",
    });
  });

  it("검색에 학교가 여럿 걸리면 칸이 없다고 알린다 · 아무것도 안 걸리면 none", () => {
    expect(
      insightScopeForFilter({
        representatives: reps,
        grade: "중1",
        schoolSearch: "한",
      }),
    ).toEqual({
      kind: "manySchools",
      count: 2,
    });
    expect(
      insightScopeForFilter({
        representatives: reps,
        grade: "",
        schoolSearch: "가람",
      }),
    ).toEqual({
      kind: "none",
    });
  });
});

describe("exam_scope.fileSha256 — 올린 파일의 sha256 을 칸 추가 없이 둔다(검토서 §6 ③)", () => {
  const H1 = "a".repeat(64);
  const H2 = "B".repeat(64);

  it("올릴 때 — 신형 객체에는 칸을 더하고, 옛 배열은 topics 로 감싸고, 빈 값이면 새로", () => {
    expect(
      withFileHashes({ topics: ["일차식"], examYear: 2026, examSemester: 1 }, [
        H2,
        H1,
        H1,
      ]),
    ).toEqual({
      topics: ["일차식"],
      examYear: 2026,
      examSemester: 1,
      fileSha256: [H1, "b".repeat(64)],
    });
    expect(withFileHashes(["일차식"], [H1])).toEqual({
      topics: ["일차식"],
      fileSha256: [H1],
    });
    expect(withFileHashes(null, [H1])).toEqual({ fileSha256: [H1] });
  });

  it("sha256 이 아닌 값은 버린다 · 남는 것이 없으면 칸을 두지 않는다", () => {
    expect(withFileHashes({ examYear: 2026 }, ["xyz", ""])).toEqual({
      examYear: 2026,
    });
  });

  it("해시가 없는 시험지(복사해 온 장)는 메타 열쇠(학교 · 학년 · 과목 · 연도 · 학기 · 중간/기말 · 문항 수)로만 가른다", () => {
    const meta = {
      topics: [],
      examYear: 2026,
      examSemester: 1,
      examCategory: "MIDTERM",
    };
    const copied = (over: Partial<InsightPaper> = {}) => {
      const examScope = over.examScope ?? meta;
      return paper({
        ...over,
        examScope,
        fileHashes: readFileHashes(examScope),
      });
    };
    const a = copied();
    const b = copied({ schoolName: "한빛 중학교" });
    const uploaded = copied({ examScope: withFileHashes(meta, [H1]) });
    const final = copied({ examScope: { ...meta, examCategory: "FINAL" } });
    const otherCount = copied({ questionCount: 23 });
    const otherGrade = copied({ grade: "중2" });
    expect([a, b].map((p) => p.fileHashes)).toEqual([null, null]);
    const { representatives, duplicateOf } = dedupeExams([
      a,
      b,
      uploaded,
      final,
      otherCount,
      otherGrade,
    ]);
    expect(representatives.map((p) => p.id)).toEqual([
      a.id,
      final.id,
      otherCount.id,
      otherGrade.id,
    ]);
    expect(duplicateOf).toEqual({ [b.id]: a.id, [uploaded.id]: a.id });
  });

  it("읽기 — 없거나 모양이 다르면 null(파일로는 합치지 않는다)", () => {
    expect(readFileHashes({ fileSha256: [H1, "xyz"] })).toEqual([H1]);
    expect(readFileHashes({ fileSha256: "a" })).toBeNull();
    expect(readFileHashes(["일차식"])).toBeNull();
    expect(readFileHashes(null)).toBeNull();
    expect(readFileHashes({ fileSha256: [] })).toBeNull();
  });
});
