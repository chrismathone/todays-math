import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));

import { examAnalyzeCalibration } from "@/lib/exam-analysis/calibrationApply.server";

/** 분석 라우트가 엔진에 넘기는 보정 — 꺼져 있으면 DB 를 읽지도 않고 아무것도 안 넘긴다 */
describe("examAnalyzeCalibration", () => {
  it("꺼져 있으면(기본) undefined · 저장된 보정을 읽지 않는다", async () => {
    const findCalibrations = vi.fn(async () => []);
    expect(await examAnalyzeCalibration(undefined, { findCalibrations })).toBe(
      undefined,
    );
    expect(await examAnalyzeCalibration(false, { findCalibrations })).toBe(
      undefined,
    );
    expect(findCalibrations).not.toHaveBeenCalled();
  });

  it("켜면 수학 보정 줄을 읽어 보정 함수를 낸다", async () => {
    const findCalibrations = vi.fn(async () => [
      {
        field: "difficulty",
        kind: "numeric",
        globalBias: 0,
        bucketShifts: { "number:2": 1 },
        totalCorrections: 9,
        updatedAt: new Date("2026-12-01T00:00:00Z"),
      },
    ]);
    const calibrate = await examAnalyzeCalibration(true, { findCalibrations });
    expect(findCalibrations).toHaveBeenCalledWith("MATH");
    const [q] = calibrate!([
      { question_type: "number", difficulty: "2", points: 4 } as never,
    ]);
    expect(q).toMatchObject({ difficulty: "3", ai_difficulty: "2" });
  });

  it("🔴 과목을 받는다 — 영어 분석은 영어 보정 줄만 읽는다(수학 보정이 입혀지지 않는다)", async () => {
    const findCalibrations = vi.fn(async () => []);
    await examAnalyzeCalibration(true, { findCalibrations }, "ENGLISH");
    expect(findCalibrations).toHaveBeenCalledWith("ENGLISH");
    expect(findCalibrations).not.toHaveBeenCalledWith("MATH");
  });
});
