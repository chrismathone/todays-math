// 수학 학습실 과제의 계약 — 만들기 입력의 거름 · 판 기록의 과제 칸.
import { describe, expect, it } from "vitest";
import { arcadeRoundInputSchema } from "@/contracts/mathArcade.contract";
import {
  MATH_STUDY_DEFAULT_GAMES,
  mathStudyHomeworkCreateSchema,
  mathStudyHomeworkSettingsSchema,
} from "@/contracts/mathStudyHomework.contract";
import { arcadeChapters } from "@/lib/math-arcade/pool";

const chapter = arcadeChapters().find((g) => g.grade === "중1")!.chapters[0]!
  .key;
const settings = {
  chapterKeys: [chapter],
  games: [...MATH_STUDY_DEFAULT_GAMES],
  roundsPerGame: 2,
  weekdays: [1, 3, 5],
};
const create = {
  requestId: "0b0e7d0c-5f3a-4c55-9c39-6f4f6a0f1a11",
  classIds: ["7e7c388b-c264-4d39-809b-527723b8b74b"],
  settings,
  startDate: "2026-12-21",
  endDate: "2027-01-31",
};

describe("mathStudyHomeworkSettingsSchema", () => {
  it("기본 게임은 개념 게임 셋", () => {
    expect(MATH_STUDY_DEFAULT_GAMES).toEqual(["truth", "chosung", "board"]);
    expect(mathStudyHomeworkSettingsSchema.parse(settings)).toEqual(settings);
  });
  it.each([
    ["학습실에 없는 단원", { ...settings, chapterKeys: ["중1::없는 단원"] }],
    ["빈 단원", { ...settings, chapterKeys: [] }],
    ["겹친 단원", { ...settings, chapterKeys: [chapter, chapter] }],
    ["모르는 게임", { ...settings, games: ["chess"] }],
    ["겹친 게임", { ...settings, games: ["truth", "truth"] }],
    ["판 수 0", { ...settings, roundsPerGame: 0 }],
    ["판 수 6", { ...settings, roundsPerGame: 6 }],
    ["요일 8", { ...settings, weekdays: [8] }],
    ["모르는 칸", { ...settings, extra: 1 }],
  ])("%s 은 거절한다", (_, value) => {
    expect(mathStudyHomeworkSettingsSchema.safeParse(value).success).toBe(
      false,
    );
  });
});

describe("mathStudyHomeworkCreateSchema", () => {
  it("반만 · 학생만 다 된다(빈 쪽은 [] 로 채운다)", () => {
    expect(mathStudyHomeworkCreateSchema.parse(create).studentIds).toEqual([]);
    expect(
      mathStudyHomeworkCreateSchema.parse({
        ...create,
        classIds: undefined,
        studentIds: ["017c1a9b-b28a-4a5b-80b6-f1a21ccfeee2"],
      }).classIds,
    ).toEqual([]);
  });
  it.each([
    ["대상이 없음", { ...create, classIds: [] }],
    ["끝이 시작보다 이름", { ...create, endDate: "2026-12-20" }],
    // 양 끝을 넣어 367일 — 상한(366일)을 넘는다
    ["1년 넘는 기간", { ...create, endDate: "2027-12-22" }],
    ["requestId 가 uuid 아님", { ...create, requestId: "x" }],
  ])("%s 은 거절한다", (_, value) => {
    expect(mathStudyHomeworkCreateSchema.safeParse(value).success).toBe(false);
  });
});

describe("arcadeRoundInputSchema 의 과제 칸", () => {
  const round = {
    roundId: "0b0e7d0c-5f3a-4c55-9c39-6f4f6a0f1a11",
    game: "truth",
    scope: chapter,
    level: null,
    score: 1,
    total: 2,
    elapsedMs: 5000,
    items: [],
  };
  it("없거나 null 이면 자유 연습 · 있으면 id 와 날짜", () => {
    expect(arcadeRoundInputSchema.safeParse(round).success).toBe(true);
    expect(
      arcadeRoundInputSchema.safeParse({ ...round, homework: null }).success,
    ).toBe(true);
    expect(
      arcadeRoundInputSchema.parse({
        ...round,
        homework: { id: create.requestId, date: "2026-12-23" },
      }).homework,
    ).toEqual({ id: create.requestId, date: "2026-12-23" });
  });
  it("과제 칸의 꼴이 틀리면 거절한다", () => {
    for (const homework of [
      { id: "x", date: "2026-12-23" },
      { id: create.requestId, date: "12-23" },
      { id: create.requestId, date: "2026-12-23", extra: 1 },
    ])
      expect(
        arcadeRoundInputSchema.safeParse({ ...round, homework }).success,
      ).toBe(false);
  });
});
