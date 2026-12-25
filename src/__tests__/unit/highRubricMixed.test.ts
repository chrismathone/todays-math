// @vitest-environment node
/**
 * 서술형 채점 기준의 부분 점수 칸 하나에 «점수를 주지 않는다»가 함께 들지 않는다(첫 검토 HC20111 fix-111a 2).
 * 부분 점수 칸은 점수를 일부 주는 조건이라, 0점인 경우는 실수 칸에 따로 적는다.
 *
 * 한 차시만 돌리기: npx vitest run src/__tests__/unit/highRubricMixed.test.ts -t HC20111 --maxWorkers=2
 *
 * KNOWN 은 이 시험을 세운 날(2026-12-26) 이미 닫힌 차시에서 걸린 수다 — 고치지 않고 총괄에 알렸다. 늘면 운다.
 */
import { describe, expect, it, vi } from "vitest";
import { authoredLessons } from "../../../scripts/qa/high-items/courseChecks";
import { mixedPartials } from "../../../scripts/qa/high-items/rubricMixed";

vi.mock("server-only", () => ({}));

const KNOWN: Record<string, number> = { HC20109: 13 };

describe("공통수학2 채점 기준의 부분 점수 칸", () => {
  for (const lesson of authoredLessons("공통수학2"))
    it(`${lesson} 부분 점수 칸에 «점수를 주지 않는다»가 없다`, () => {
      const hits = mixedPartials("공통수학2", lesson);
      expect(hits.length, hits.join("\n")).toBeLessThanOrEqual(
        KNOWN[lesson] ?? 0,
      );
    }, 300_000);
});
