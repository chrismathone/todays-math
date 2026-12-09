// @vitest-environment node
/**
 * 총평 만들기 차례 — mathlab `handleGenerateCommentary` · `prepareMetadataAndMaybeCommentary` 그대로.
 * 요청은 가짜(전송 없음). 진행 단계(메타 → 총평)와 알림 문구 · 보내는 칸만 본다.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  prepareCommentaryAfterAnalysis,
  readCommentaryNotice,
  readCommentaryRun,
  resetCommentaryRuns,
  runCommentary,
  type CommentaryClient,
} from "@/components/exam-analysis/commentary/commentaryRuns";
import { ExamRequestError } from "@/components/exam-analysis/examAnalysisClient";

afterEach(() => resetCommentaryRuns());

const done = {
  data: [
    {
      agentType: "commentary",
      status: "completed",
      result: { overall_comment: "총평" },
    },
  ],
};
const failed = {
  data: [
    {
      agentType: "commentary",
      status: "failed",
      result: null,
      error: "AI 응답을 받지 못했습니다",
    },
  ],
};

function client(over: Partial<CommentaryClient> = {}) {
  const phases: (string | null)[] = [];
  const generateCommentary = vi.fn(async () => {
    phases.push(readCommentaryRun("p1")?.phase ?? null);
    return done;
  });
  const generateCommentaryMetadata = vi.fn(async () => {
    phases.push(readCommentaryRun("p1")?.phase ?? null);
    return { data: { isReady: true } };
  });
  return {
    phases,
    generateCommentary,
    generateCommentaryMetadata,
    ...over,
  };
}

const ready = {
  hadCommentary: false,
  questions: [
    { question_number: 1, points: 50, topic: "수와 연산" },
    { question_number: 2, points: 50, topic: "문자와 식" },
  ] as never[],
  totalPoints: 100,
  summary: null,
};

describe("[총평지 생성]", () => {
  it("보내는 칸 그대로 · 끝나면 진행을 비우고 «총평이 생성되었습니다»", async () => {
    const c = client();
    const out = await runCommentary(
      "p1",
      {
        forceRegenerate: false,
        includeNearby: true,
        includeYearCompare: false,
      },
      c,
    );
    expect(c.generateCommentary).toHaveBeenCalledWith("p1", {
      forceRegenerate: false,
      includeNearby: true,
      includeYearCompare: false,
    });
    expect(c.phases).toEqual(["commentary"]);
    expect(out).toEqual({ tone: "done", message: "총평이 생성되었습니다" });
    expect(readCommentaryRun("p1")).toBeNull();
    expect(readCommentaryNotice("p1")).toEqual(out);
  });

  it("도는 동안 다시 누르면 두 번 보내지 않는다", async () => {
    let release!: () => void;
    const c = client({
      generateCommentary: vi.fn(
        () => new Promise((r) => (release = () => r(done))),
      ),
    });
    const first = runCommentary(
      "p1",
      { forceRegenerate: false, includeNearby: true, includeYearCompare: true },
      c,
    );
    expect(
      await runCommentary(
        "p1",
        {
          forceRegenerate: false,
          includeNearby: true,
          includeYearCompare: true,
        },
        c,
      ),
    ).toBeNull();
    release();
    await first;
    expect(c.generateCommentary).toHaveBeenCalledTimes(1);
  });

  it("HTTP 성공이어도 총평이 실패면 실패 — 서버가 고른 문구 · 요청 오류는 서버 문장", async () => {
    expect(
      await runCommentary(
        "p1",
        {
          forceRegenerate: true,
          includeNearby: true,
          includeYearCompare: true,
        },
        client({ generateCommentary: async () => failed }),
      ),
    ).toEqual({ tone: "error", message: "AI 응답을 받지 못했습니다" });
    expect(
      await runCommentary(
        "p1",
        {
          forceRegenerate: true,
          includeNearby: true,
          includeYearCompare: true,
        },
        client({
          generateCommentary: async () => {
            throw new ExamRequestError("기본 분석을 먼저 실행하세요", 400);
          },
        }),
      ),
    ).toEqual({ tone: "error", message: "기본 분석을 먼저 실행하세요" });
    expect(
      (
        await runCommentary(
          "p1",
          {
            forceRegenerate: true,
            includeNearby: true,
            includeYearCompare: true,
          },
          client({
            generateCommentary: async () => {
              throw new TypeError("Failed to fetch");
            },
          }),
        )
      )?.message,
    ).toBe("총평지 생성 중 오류가 발생했습니다");
  });
});

describe("분석이 끝난 뒤", () => {
  it("사전 게이트를 못 지나면 아무것도 부르지 않고 알린다", async () => {
    const c = client();
    const out = await prepareCommentaryAfterAnalysis(
      "p1",
      { ...ready, totalPoints: 90, questions: [ready.questions[0]!] },
      c,
    );
    expect(out).toEqual({
      tone: "warning",
      message: "분석 완료. 배점·단원 확인 후 총평을 생성하세요",
    });
    expect(c.generateCommentaryMetadata).not.toHaveBeenCalled();
  });

  it("총평이 없던 시험지 — 메타만 미리 만든다", async () => {
    const c = client();
    const out = await prepareCommentaryAfterAnalysis("p1", ready, c);
    expect(c.phases).toEqual(["metadata"]);
    expect(c.generateCommentary).not.toHaveBeenCalled();
    expect(out?.message).toBe(
      "V3 총평 준비 완료 — [총평지 생성]을 누르면 빠르게 생성됩니다",
    );
    expect(readCommentaryRun("p1")).toBeNull();
  });

  it("총평이 있던 시험지의 재분석 — 메타 → 총평(갈아 끼우기 · 비교 둘 다)", async () => {
    const c = client();
    const out = await prepareCommentaryAfterAnalysis(
      "p1",
      { ...ready, hadCommentary: true },
      c,
    );
    expect(c.phases).toEqual(["metadata", "commentary"]);
    expect(c.generateCommentary).toHaveBeenCalledWith("p1", {
      forceRegenerate: true,
      includeNearby: true,
      includeYearCompare: true,
    });
    expect(out).toEqual({
      tone: "done",
      message: "분석 + V3 총평 자동 생성 완료",
    });
  });

  it("메타가 실패하면 총평으로 넘어가지 않는다", async () => {
    const c = client({
      generateCommentaryMetadata: async () => {
        throw new ExamRequestError("x", 500);
      },
    });
    const out = await prepareCommentaryAfterAnalysis(
      "p1",
      { ...ready, hadCommentary: true },
      c,
    );
    expect(c.generateCommentary).not.toHaveBeenCalled();
    expect(out?.message).toBe(
      "총평 준비(메타데이터) 생성 실패 — 잠시 후 [총평지 생성]을 시도하세요",
    );
    expect(readCommentaryRun("p1")).toBeNull();
  });
});
