// @vitest-environment node
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as listProblems } from "@/app/api/problems/route";
import { PATCH as edit, DELETE as remove } from "@/app/api/problems/[id]/route";
import { PATCH as moderate } from "@/app/api/problems/[id]/review-status/route";
import { POST as review } from "@/app/api/problems/[id]/review/route";
import {
  withQuestionMetadata,
  validateQuestionSelections,
} from "@/lib/problem/questionQueries";
import {
  questionSelectionOf,
  QuestionSelectionConflict,
} from "@/lib/problem/questionSelection";
import { scopeProblemWhere } from "@/lib/problemVisibility";
import { checkBankProblems } from "@/lib/bankReadiness";
import { loadUnifiedBank, loadUnifiedBankProblem } from "@/lib/unifiedPreview";
import { POST as add } from "@/app/api/basket/route";
import { POST as issue } from "@/app/api/basket/test/route";
import { POST as preview } from "@/app/api/problems/transform/route";
import { POST as adopt } from "@/app/api/problems/transform/adopt/route";
import { POST as publish } from "@/app/api/exam-publications/route";
import { POST as generate } from "@/app/api/tests/generate/route";
import { POST as retry } from "@/app/api/tests/[id]/retry/route";
import { db } from "@/lib/db";
import {
  countEligibleProblems,
  findEligibleProblems,
} from "@/lib/findEligibleProblems";
import { findRetryCandidates } from "@/lib/tests/retryCandidates";
import {
  CLASS_A_ID,
  MOCK_STUDENT_1,
  MOCK_UNITS,
  TEST_RESULT_FIXTURE_TEST_ID,
  USER_TEACHER_ID,
} from "@/mocks/data";

const { transform, readDraft } = vi.hoisted(() => ({
  transform: vi.fn(),
  readDraft: vi.fn(),
}));
vi.mock("@/lib/db", async () => {
  const { prismaTestDouble } = await import("@/mocks/prismaTestDouble");
  return {
    db: {
      ...prismaTestDouble,
      examPublication: { findUnique: async () => null },
      workspaceDocument: { findUnique: readDraft },
    },
  };
});
vi.mock("@/lib/ai/transformer", () => ({ transformProblem: transform }));
vi.mock("@/lib/session", () => ({
  getSessionUser: async () => ({
    id: USER_TEACHER_ID,
    name: "강사",
    isAdmin: false,
  }),
}));

const post = (path: string, body: unknown) =>
  new NextRequest("http://localhost/api/" + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

afterEach(() => vi.restoreAllMocks());

beforeEach(() => {
  transform.mockReset().mockResolvedValue([
    {
      content: "변형 문항",
      answer: "2",
      solution: null,
      verified: true,
      originalAnswerRecomputed: "2",
      figureSpec: null,
      figureSvg: null,
      figureError: null,
    },
  ]);
});

const familyKey = "lecture:m1-1-1-prime-power:1:" + "a".repeat(64);
const externalId = familyKey.slice(0, -40);
async function setup(unit = MOCK_UNITS[0]!) {
  const create = (overrides: Partial<Prisma.ProblemUncheckedCreateInput>) =>
    // exam-wiring: 테스트 — 강의 확인 문항과 같은 단원의 일반 자작 문항
    db.problem.create({
      data: {
        unitId: unit.id,
        source: "manual",
        difficulty: "기본",
        problemType: "계산",
        content: "출제제외검사 1 + 1은?",
        answer: "2",
        reviewStatus: "approved",
        solution: null,
        userId: null,
        figureSvg: null,
        figureUrls: [],
        figureDims: [],
        figureSourceMm: [],
        pool: "shared",
        directUseAllowed: true,
        familyKey: "일반",
        ...overrides,
      },
    });
  const ordinary = await create({});
  const original = await create({
    pool: "private",
    directUseAllowed: false,
    familyKey,
    externalId,
  });
  // 재분류나 손상으로 공용이 된 경우에도 출처를 확인한다. 정상적인 변형은 문항류를 상속한다.
  const lifted = await create({
    externalId: externalId + "1",
    familyKey: null,
  });
  const inherited = await create({ source: "transformed", familyKey });
  const child = await create({
    source: "transformed",
    familyKey,
    originProblemId: original.id,
  });
  return { ordinary, original, lifted, inherited, child, create };
}

describe("강의 확인 문항과 변형은 교재 고정 전용이다", () => {
  it("일일·확인 공통 후보와 개수, 같은 갈래 복습 후보에서 뺀다", async () => {
    const id = MOCK_UNITS[0]!.id;
    const before = await countEligibleProblems({ unitIds: [id] });
    const { ordinary, original, lifted, inherited, child } = await setup();
    const picked = await findEligibleProblems({ unitIds: [id] });
    expect(picked.map((p) => p.id)).toContain(ordinary.id);
    for (const row of [original, lifted, inherited, child])
      expect(picked.map((p) => p.id)).not.toContain(row.id);
    expect(await countEligibleProblems({ unitIds: [id] })).toBe(before + 1);
    const retryPool = await findRetryCandidates([ordinary]);
    expect(retryPool.map((p) => p.id)).toEqual([ordinary.id]);
  });

  it.each(["daily", "review"] as const)(
    "%s 출제 요청에서는 전용 행을 빼고 1개만 가용한 것으로 계산한다",
    async (testType) => {
      const unit = MOCK_UNITS[14]!;
      const { ordinary } = await setup(unit);
      const testDate = "2026-12-13";
      await db.progress.create({
        data: {
          classId: CLASS_A_ID,
          studentId: null,
          unitId: unit.id,
          recordedAt: new Date(testDate),
        },
      });
      const request = (problemCount: number) =>
        generate(
          post("tests/generate", {
            classId: CLASS_A_ID,
            testType,
            testDate,
            problemCount,
            ...(testType === "review"
              ? { rangeStartUnitId: unit.id, rangeEndUnitId: unit.id }
              : {}),
          }),
        );
      const insufficient = await request(2);
      expect(insufficient.status).toBe(422);
      expect((await insufficient.json()).error.details).toMatchObject({
        available: 1,
        required: 2,
      });
      const result = await request(1);
      expect(result.status).toBe(201);
      const saved = await db.testProblem.findMany({
        where: { testId: (await result.json()).data.test.id },
      });
      expect(saved.map((p) => p.problemId)).toEqual([ordinary.id]);
    },
  );

  it("인쇄 전 재검증에서 예전에 골라 둔 강의 전용 문항과 변형을 제외한다", async () => {
    const { ordinary, original, lifted, inherited, child } = await setup();
    const ids = [ordinary, original, lifted, inherited, child].map((p) => p.id);
    const result = await checkBankProblems({ ids });
    expect(
      result.items
        .filter((item) => item.state === "eligible")
        .map((item) => item.id),
    ).toEqual([ordinary.id]);
  });

  it("일반 문제은행과 검수 상태를 고른 목록에도 전용 문항과 변형이 나오지 않는다", async () => {
    const { ordinary, original, lifted, inherited, child } = await setup();
    const params = new URLSearchParams({
      q: "출제제외검사",
      reviewStatus: "approved",
    });
    const response = await listProblems(
      new NextRequest("http://localhost/api/problems?" + params),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.map((row: { id: string }) => row.id)).toEqual([
      ordinary.id,
    ]);
    // 기존 통합 목록의 검수 상태 분기. 대역이 지원하지 않는 단원별 _count만 비운다.
    vi.spyOn(db.unit, "findMany").mockResolvedValueOnce([]);
    const inspected = await loadUnifiedBank(params);
    expect(inspected.total).toBe(1);
    expect(inspected.problems.map((row) => row.id)).toEqual([ordinary.id]);
    params.set("identity", "question");
    params.set("view", "page");
    const listed = await loadUnifiedBank(params);
    expect(listed.total).toBe(1);
    for (const row of [original, lifted, inherited, child]) {
      expect(await loadUnifiedBankProblem(row.id)).toBeNull();
    }
  });

  it.each([true, false])(
    "같은 문항의 풀린 강의 형식을 메타에서 제외한다 (묶음 사전 전달 %s)",
    async (known) => {
      const { create } = await setup();
      const questionGroupKey = "group:one";
      const ordinary = await create({ questionGroupKey });
      await create({ questionGroupKey, externalId: externalId + "2" });
      await create({ questionGroupKey, familyKey });
      const [meta] = await withQuestionMetadata([
        { id: ordinary.id, ...(known ? { questionGroupKey } : {}) },
      ]);
      expect(meta.questionFormats.map((f) => f.problemId)).toEqual([
        ordinary.id,
      ]);
    },
  );

  it.each(["lifted", "inherited"] as const)(
    "변형이 부모의 강의 표지 하나만 가리켜도 담기·인쇄·변형·형식 선택에서 막는다 (%s)",
    async (kind) => {
      const { lifted, inherited, create } = await setup();
      const parent = { lifted, inherited }[kind];
      const child = await create({
        source: "transformed",
        originProblemId: parent.id,
        familyKey: null,
        questionType: "단답형",
      });
      const response = await add(post("basket", { problemId: child.id }));
      expect([404, 422]).toContain(response.status);
      expect(
        (await checkBankProblems({ ids: [child.id] })).counts.eligible,
      ).toBe(0);
      expect(
        (
          await preview(
            post("problems/transform", { originProblemId: child.id, count: 1 }),
          )
        ).status,
      ).toBe(403);
      expect(transform).not.toHaveBeenCalled();
      const selection = questionSelectionOf(child);
      expect(selection).not.toBeNull();
      await expect(validateQuestionSelections([selection!])).rejects.toThrow(
        QuestionSelectionConflict,
      );
    },
  );

  it("공용으로 풀린 강의 형식을 선택하면 검증 질의부터 행을 돌려주지 않는다", async () => {
    const { lifted } = await setup();
    const selection = questionSelectionOf({
      ...lifted,
      externalId: null,
      questionType: "단답형",
    });
    expect(selection).not.toBeNull();
    const read = vi.spyOn(db.problem, "findMany");
    await expect(validateQuestionSelections([selection!])).rejects.toThrow(
      QuestionSelectionConflict,
    );
    expect(await read.mock.results[0].value).toEqual([]);
  });

  it("앞 검사와 발행 잠금 사이 강의 표지가 생기면 트랜잭션 안에서 409로 멈춘다", async () => {
    const { ordinary } = await setup();
    readDraft.mockResolvedValueOnce({
      id: "draft-lecture",
      kind: "draft",
      revision: 1,
      payload: { problems: [ordinary] },
    });
    const find = db.problem.findMany.bind(db.problem);
    const read = vi
      .spyOn(db.problem, "findMany")
      .mockImplementationOnce((async (args) => {
        const rows = await find(args);
        await db.problem.update({
          where: { id: ordinary.id },
          data: { externalId: externalId + "2" },
        });
        return rows;
      }) as typeof db.problem.findMany)
      .mockImplementationOnce((async (args) => {
        // 검사를 없앤 변이는 실제로 읽힌 행에서 잡는다. 뒤의 발행 쓰기 대역에 기대지 않는다.
        const current = await find(args);
        expect(current).toHaveLength(0);
        return current;
      }) as typeof db.problem.findMany);
    const response = await publish(
      post("exam-publications", {
        documentId: "draft-lecture",
        expectedRevision: 1,
        classIds: [CLASS_A_ID],
        testDate: "2026-12-13",
        examType: "monthly",
        requestId: TEST_RESULT_FIXTURE_TEST_ID,
      }),
    );
    expect(response.status).toBe(409);
    expect(await response.text()).toContain("낼 수 없는 문항");
    expect(read).toHaveBeenCalledTimes(2);
  });

  it.each(["original", "lifted", "inherited"] as const)(
    "강의 확인 문제의 수정·풀 변경·삭제·승인·반려·검수를 모두 거절한다 (%s)",
    async (kind) => {
      const row = (await setup())[kind];
      const before = structuredClone(row);
      const ctx = { params: Promise.resolve({ id: row.id }) };
      const url = "problems/" + row.id;
      const write = vi.spyOn(db.problem, "update");
      const drop = vi.spyOn(db.problem, "delete");
      const log = vi.spyOn(db.problemReviewLog, "create");
      const patch = (suffix: string, data: unknown) =>
        new NextRequest("http://localhost/api/" + url + suffix, {
          method: "PATCH",
          body: JSON.stringify(data),
        });
      for (const response of [
        await edit(patch("", { answer: "4" }), ctx),
        await edit(patch("", { pool: "shared" }), ctx),
        await moderate(
          patch("/review-status", { reviewStatus: "approved" }),
          ctx,
        ),
        await moderate(
          patch("/review-status?identity=question", {
            reviewStatus: "rejected",
          }),
          ctx,
        ),
        await review(post(url + "/review", { verdict: "pass" }), ctx),
        await review(post(url + "/review", { verdict: "unsure" }), ctx),
        await review(
          post(url + "/review", { verdict: "defect", reason: "typo" }),
          ctx,
        ),
        await remove(
          new NextRequest("http://localhost/api/" + url, { method: "DELETE" }),
          ctx,
        ),
      ]) {
        expect(response.status).toBe(403);
        expect((await response.json()).error.message).toBe(
          "강의 확인 문제는 여기서 고칠 수 없습니다.",
        );
      }
      expect(write).not.toHaveBeenCalled();
      expect(drop).not.toHaveBeenCalled();
      expect(log).not.toHaveBeenCalled();
      expect(await db.problem.findUnique({ where: { id: row.id } })).toEqual(
        before,
      );
    },
  );

  for (const kind of ["original", "lifted", "inherited", "child"] as const) {
    // 손으로 문항류가 바뀐 자식도 개별 관문에서는 부모로 막아야 한다.
    const target = async () => {
      const rows = await setup();
      return kind === "child"
        ? rows.create({
            source: "transformed",
            familyKey: null,
            originProblemId: rows.original.id,
          })
        : rows[kind];
    };
    it(kind + " · 직접 담기와 남아 있는 바구니로 출제를 거절한다", async () => {
      const row = await target();
      const response = await add(post("basket", { problemId: row.id }));
      expect([404, 422]).toContain(response.status);
      await db.basketItem.upsert({
        where: {
          userId_problemId: { userId: USER_TEACHER_ID, problemId: row.id },
        },
        create: { userId: USER_TEACHER_ID, problemId: row.id, orderIndex: 0 },
        update: {},
      });
      const result = await issue(
        post("basket/test", {
          classId: CLASS_A_ID,
          testDate: "2026-12-13",
        }),
      );
      expect(result.status).toBe(422);
    });

    it(
      kind + " · 기존 시험지 초안을 반에 발행할 때 다시 거절한다",
      async () => {
        const row = await target();
        readDraft.mockResolvedValueOnce({
          id: "draft-lecture",
          kind: "draft",
          revision: 1,
          payload: { problems: [row] },
        });
        const response = await publish(
          post("exam-publications", {
            documentId: "draft-lecture",
            expectedRevision: 1,
            classIds: [CLASS_A_ID],
            testDate: "2026-12-13",
            examType: "monthly",
            requestId: TEST_RESULT_FIXTURE_TEST_ID,
          }),
        );
        expect(response.status).toBe(422);
        expect(await response.text()).toContain("찾지 못한 문항(1번)");
      },
    );

    it(
      kind + " · 변형 미리보기·채택 모두 호출과 쓰기 전에 막는다",
      async () => {
        const row = await target();
        const before = await db.problem.count({});
        const [response, saved] = await previewAndAdopt(row.id);
        expect(transform).not.toHaveBeenCalled();
        expect(response.status).toBe(403);
        expect(saved.status).toBe(403);
        expect(await db.problem.count({})).toBe(before);
      },
    );

    it(
      kind + " · 예전 오답 기록이 있어도 재시도 원문으로 쓰지 않는다",
      async () => {
        const row = await target();
        const testId = TEST_RESULT_FIXTURE_TEST_ID;
        const studentId = MOCK_STUDENT_1.id;
        await db.testProblem.create({
          data: { testId, problemId: row.id, orderIndex: 51 },
        });
        const result = await db.testResult.create({
          data: {
            testId,
            studentId,
            gradingMode: "marks",
            absent: false,
            score: 0,
            predictedScore: 0,
          },
        });
        await db.problemAnswer.createMany({
          data: [
            {
              testResultId: result.id,
              problemId: row.id,
              sequence: 1,
              isCorrect: false,
              selectedChoice: null,
              essayScore: null,
            },
          ],
        });
        const response = await retry(
          post("tests/" + testId + "/retry", {
            studentId,
            testResultId: result.id,
          }),
          { params: Promise.resolve({ id: testId }) },
        );
        expect(response.status).toBe(422);
        expect(await response.text()).toContain("접근할 수 없는 오답 원문");
      },
    );
  }

  it.each(["private", "shared"] as const)(
    "공용 002에서 강의 대표로 옮길 때 미리보기와 채택을 멈춘다 (대표 %s)",
    async (pool) => {
      const { create } = await setup();
      const main = await create({
        externalId: externalId + "2",
        familyKey: "교체된 대표",
        pool,
      });
      main.createdAt = new Date(0);
      const sibling = await create({ familyKey: "교체된 대표" });
      const [response, saved] = await previewAndAdopt(sibling.id);
      expect(transform).not.toHaveBeenCalled();
      expect(response.status).toBe(403);
      expect(saved.status).toBe(403);
    },
  );
});

async function previewAndAdopt(originProblemId: string) {
  const response = await preview(
    post("problems/transform", { originProblemId, count: 1 }),
  );
  const saved = await adopt(
    post("problems/transform/adopt", {
      originProblemId,
      items: [
        {
          content: "변형한 문항",
          answer: "2",
          solution: null,
          originalAnswerRecomputed: "2",
        },
      ],
    }),
  );
  return [response, saved] as const;
}

describe("일반 문항류의 변형은 001에서만 한다", () => {
  beforeEach(() => {
    // 앱의 Prisma 확장은 목록과 단건 읽기에서 모두 비공개 대표를 숨긴다.
    const find = db.problem.findMany.bind(db.problem);
    vi.spyOn(db.problem, "findMany").mockImplementation((async (
      args: Prisma.ProblemFindManyArgs = {},
    ) =>
      find({
        ...args,
        where: scopeProblemWhere("findMany", args.where),
      })) as typeof db.problem.findMany);
    vi.spyOn(db.problem, "findUnique").mockImplementation(({ where }) =>
      db.problem.findFirst({
        where: scopeProblemWhere("findUnique", where),
      }),
    );
  });

  async function family(pool: "private" | "shared") {
    const { create } = await setup();
    const familyKey = "일반 대표 변형";
    const main = await create({
      familyKey,
      pool,
      problemCode: "J10101-A07-001",
    });
    // 원본 참조가 있는 변형과 문항류로만 묶인 일반 문항을 모두 확인한다.
    const second = await create({
      familyKey,
      problemCode: "J10101-A07-002",
      source: "transformed",
      originProblemId: main.id,
    });
    const third = await create({ familyKey, problemCode: "J10101-A07-003" });
    const standalone = await create({
      directUseAllowed: false,
      familyKey: null,
    });
    main.createdAt = new Date(0);
    second.createdAt = new Date(1000);
    third.createdAt = new Date(2000);
    return {
      "001": main,
      "002": second,
      "003": third,
      "키 없는 일반 잠금": standalone,
    };
  }

  it.each(["002", "003"] as const)(
    "비공개 일반 001 아래 공용 %s의 미리보기·채택은 본문 조회와 생성·저장 전에 403과 사유를 돌려준다",
    async (code) => {
      const rows = await family("private");
      const write = vi.spyOn(db.problem, "createManyAndReturn");
      const responses = await previewAndAdopt(rows[code].id);
      for (const response of responses) {
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({
          error: {
            code: "FORBIDDEN",
            message: "이 문항류의 대표 문항이 비공개라 변형할 수 없습니다.",
          },
        });
      }
      expect(db.problem.findUnique).not.toHaveBeenCalledWith({
        where: { id: rows["001"].id },
      });
      expect(transform).not.toHaveBeenCalled();
      expect(write).not.toHaveBeenCalled();
    },
  );

  it("비공개 일반 001을 직접 요청하면 미리보기·채택 모두 404를 유지한다", async () => {
    const rows = await family("private");
    const responses = await previewAndAdopt(rows["001"].id);
    expect(responses.map((response) => response.status)).toEqual([404, 404]);
    expect(transform).not.toHaveBeenCalled();
  });

  it.each([
    ["001", "001"],
    ["002", "001"],
    ["003", "001"],
    ["키 없는 일반 잠금", "키 없는 일반 잠금"],
  ] as const)(
    "공용 %s의 미리보기·채택은 %s 문항을 원본으로 사용한다",
    async (code, origin) => {
      const rows = await family("shared");
      const expected = rows[origin];
      const [response, saved] = await previewAndAdopt(rows[code].id);
      expect(response.status).toBe(200);
      expect((await response.json()).meta.originProblemCode).toBe(
        expected.problemCode,
      );
      expect(transform).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          origin: expect.objectContaining({ id: expected.id }),
        }),
      );
      expect(saved.status).toBe(201);
      expect((await saved.json()).data[0].originProblemId).toBe(expected.id);
    },
  );
});
