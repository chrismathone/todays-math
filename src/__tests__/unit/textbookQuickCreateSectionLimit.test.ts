import { describe, expect, it } from "vitest";
import { sectionLimitMessage } from "@/lib/textbook/server/quickCreate/sectionLimit";

const many = (templateKey: string, count: number) =>
  Array.from({ length: count }, () => ({ templateKey }));

describe("빠른 교재 만들기 — 구획 상한 안내 (2026-12-04)", () => {
  it("몇 개가 나왔는지, 어디서 늘었는지, 소단원을 몇 개로 줄이면 되는지 말한다", () => {
    // 소단원 60개 · 활동 구획 180(소단원마다 셋) · 단원 도입·쉬어가기 16 · 앞뒤 구성 6 = 202
    const sections = [
      ...many("auto-learning-guide", 1),
      ...many("auto-learning-plan", 1),
      ...many("auto-question-log", 1),
      ...many("auto-unit-intro", 8),
      ...many("auto-lesson", 60),
      ...many("auto-lesson-part", 120),
      ...many("rest", 8),
      ...many("auto-concept-index", 1),
      ...many("auto-type-index", 1),
      ...many("auto-table-of-contents", 1),
    ];
    const message = sectionLimitMessage(sections, 60, 150);
    expect(message).toBe(
      "교재 구획이 202개라 만들 수 없습니다. 한 권에 150개까지입니다. " +
        "고른 소단원 60개가 활동별로 나뉘어 소단원 구획 180개(소단원마다 약 3개), " +
        "단원 도입·쉬어가기 16개, 앞뒤 구성 6개가 되었습니다. " +
        "소단원을 약 44개 이하로 줄이거나, 문제 단계·대화·준비 활동 같은 구성요소를 덜어 주세요.",
    );
  });

  it("소단원 수를 줄여도 안 되는 경우에는 구성요소만 권한다", () => {
    const sections = [
      ...many("auto-lesson", 1),
      ...many("auto-lesson-part", 200),
    ];
    const message = sectionLimitMessage(sections, 1, 150);
    expect(message).toContain("구성요소를 덜어 주세요.");
    expect(message).not.toContain("이하로 줄이거나");
  });
});
