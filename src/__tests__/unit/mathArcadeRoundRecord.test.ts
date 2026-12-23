// 학습실 한 판 → 학생 계정의 한 줄 — 필요한 것만 남는가 · 다시 볼 유형의 셈 · 다시 보내기.
import { afterEach, describe, expect, it, vi } from "vitest";
import { arcadeRoundInputSchema } from "@/contracts/mathArcade.contract";
import {
  CRUSH_DIFFICULTY_IDS,
  type CrushSummary,
} from "@/lib/math-arcade/crush";
import {
  arcadeRoundRecord,
  arcadeWeakOf,
  crushRoundRecord,
  sendArcadeRound,
} from "@/lib/math-arcade/roundRecord";
import type { ArcadeSummary } from "@/lib/math-arcade/types";

const ID = "0b0e7d0c-5f3a-4c55-9c39-6f4f6a0f1a11";
const SCOPE = "중1::2. 정수와 유리수";
const wrong = {
  id: "w1",
  prompt: "$0$은 자연수이다.",
  mine: "학생이 쓴 글",
  correct: "틀리다",
  why: "풀이",
};
const summary = (over: Partial<ArcadeSummary> = {}): ArcadeSummary => ({
  game: "truth",
  score: 9,
  total: 10,
  bestStreak: 5,
  elapsedMs: 1234.6,
  marks: [],
  wrong: [wrong],
  extras: [],
  retryOnly: false,
  ...over,
});
const crush = { score: 120, maxChain: 2 } as CrushSummary;

describe("한 판의 기록", () => {
  it("틀린 개념만 이름과 함께 남기고, 학생이 쓴 답 · 풀이는 싣지 않는다", () => {
    const record = arcadeRoundRecord(ID, SCOPE, null, summary())!;
    expect(arcadeRoundInputSchema.parse(record)).toEqual(record);
    expect(record.items).toEqual([
      { kind: "w1", label: wrong.prompt, right: false },
    ]);
    expect(JSON.stringify(record)).not.toContain(wrong.mine);
    expect(record.elapsedMs).toBe(1235);
  });

  it("유형을 세는 게임은 맞힌 유형도 남긴다", () => {
    const results = [
      { kind: "a", label: "덧셈", right: true },
      { kind: "b", label: "뺄셈", right: false },
    ];
    expect(
      arcadeRoundRecord(ID, SCOPE, null, summary({ game: "drill", results }))!
        .items,
    ).toEqual(results);
  });

  it("틀린 것만 다시 한 판은 남기지 않고, 산성비의 식은 하나하나 남기지 않는다", () => {
    expect(
      arcadeRoundRecord(ID, SCOPE, null, summary({ retryOnly: true })),
    ).toBeNull();
    expect(
      arcadeRoundRecord(ID, "중1", "hard", summary({ game: "rain" }))!.items,
    ).toEqual([]);
  });

  it("긴 이름 · 많은 문항도 계약 안에 든다", () => {
    const results = Array.from({ length: 60 }, (_, i) => ({
      kind: "k".repeat(200) + i,
      label: "가".repeat(400),
      right: false,
    }));
    const record = arcadeRoundRecord(
      ID,
      SCOPE,
      null,
      summary({ game: "drill", results }),
    );
    expect(arcadeRoundInputSchema.safeParse(record).success).toBe(true);
  });

  it("블록 깨기의 난이도 다섯이 전부 계약을 지난다", () => {
    for (const level of CRUSH_DIFFICULTY_IDS)
      expect(
        arcadeRoundInputSchema.safeParse(
          crushRoundRecord(ID, "중2", level, crush),
        ).success,
        level,
      ).toBe(true);
  });
});

describe("다시 볼 유형", () => {
  const round = (right: boolean, game = "drill") => ({
    game,
    scope: SCOPE,
    items: [{ kind: "b", label: "뺄셈", right }],
  });
  it("틀리면 오르고 두 번 이어 맞히면 풀린다", () => {
    expect(arcadeWeakOf([round(false)])).toEqual([
      { scope: SCOPE, kind: "b", label: "뺄셈", level: 2 },
    ]);
    expect(arcadeWeakOf([round(false), round(true), round(true)])).toEqual([]);
  });
  it("틀린 것만 적는 게임은 세지 않는다 — 풀릴 길이 없다", () => {
    expect(arcadeWeakOf([round(false, "truth")])).toEqual([]);
  });
});

describe("보내기", () => {
  afterEach(() => vi.unstubAllGlobals());
  const record = crushRoundRecord(ID, "중2", "normal", crush);
  const wait = async () => {};
  it("끊기거나 서버가 못 받으면 같은 번호로 다시 보낸다", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    expect(await sendArcadeRound("s1", record, wait)).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(3);
    for (const [, init] of fetch.mock.calls)
      expect(JSON.parse(init.body).roundId).toBe(ID);
  });
  it("거절된 것은 되풀이하지 않는다", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 409 }));
    vi.stubGlobal("fetch", fetch);
    expect(await sendArcadeRound("s1", record, wait)).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("과제 몫이면 과제 칸을 실어 보내고 · 아니면 과제 칸이 없다", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    const homework = { id: ID, date: "2026-12-23" };
    expect(await sendArcadeRound("s1", record, wait, homework)).toBe(true);
    expect(await sendArcadeRound("s1", record, wait)).toBe(true);
    const [withHomework, free] = fetch.mock.calls.map(([, init]) =>
      JSON.parse(init.body),
    );
    expect(withHomework.homework).toEqual(homework);
    expect(arcadeRoundInputSchema.safeParse(withHomework).success).toBe(true);
    expect(free).not.toHaveProperty("homework");
  });
});
