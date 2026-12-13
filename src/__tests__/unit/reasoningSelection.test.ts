import { describe, it, expect } from "vitest";
import { chooseReasoningSet } from "@/components/exam-practice/reasoningSelection";
import { studyCatalog } from "./examStudyFixtures";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import type { ExamStudyFamilySummary as Row } from "@/contracts/examStudy.contract";

describe("한 유형에서 한 문제씩 골고루", () => {
  const rows: Row[] = reasoningAuthors.map((f) => ({
    ...studyCatalog.families[0],
    id: f.id,
    course: f.grade,
    difficulties: [f.difficulty],
    unitSections: [f.section],
  }));
  const forGrade = (c: string) => rows.filter((r) => r.course === c);
  it("중3 실수 세 차시를 한 요청에 30개씩 겹침 없이 끝까지 훑는다", () => {
    const lessons = [
      "제곱근의 뜻과 성질",
      "무리수와 실수",
      "근호를 포함한 식의 계산",
    ];
    const rows = forGrade("중3").filter((f) =>
      lessons.includes(f.unitSections[0]),
    );
    expect(rows.length).toBeGreaterThanOrEqual(51);
    const used = new Set<string>();
    for (let round = 0; used.size < rows.length; round++) {
      const wanted = Math.min(30, rows.length - used.size);
      const next = chooseReasoningSet(rows, wanted, [], round, used);
      expect(next.size).toBe(wanted);
      for (const id of next) {
        expect(used.has(id)).toBe(false);
        used.add(id);
      }
    }
    expect(used).toEqual(new Set(rows.map((r) => r.id)));
  });
  it("남은 유형이 한 차시에 몰려도 다른 차시에서 이미 만든 유형을 재사용하지 않는다", () => {
    const pool = Array.from({ length: 30 }, (_, i) => ({
      ...rows[0],
      id: String(i),
      unitSections: [i < 10 ? "남은 차시" : `사용한 차시${i}`],
    }));
    const seen = new Set(pool.slice(10).map((r) => r.id));
    expect(chooseReasoningSet(pool, 10, [], 17, seen)).toEqual(
      new Set(pool.slice(0, 10).map((r) => r.id)),
    );
  });
  it("초5 심화상 10문항은 서로 다른 10유형에서 가져온다", () => {
    const high = forGrade("초5").filter((f) =>
      f.difficulties.includes("심화상"),
    );
    const selected = chooseReasoningSet(high, 10);
    expect(selected.size).toBe(10);
    expect(high.filter((r) => selected.has(r.id))).toHaveLength(10);
  });
  it.each([...new Set(rows.map((r) => r.course))])(
    "%s에 있는 서로 다른 모든 차시를 먼저 사용한다",
    (course) => {
      const pool = forGrade(course);
      const sections = new Set(pool.flatMap((r) => r.unitSections));
      const previous = chooseReasoningSet(pool, 5);
      for (const count of [1, 5, 10, pool.length]) {
        const chosen = chooseReasoningSet(pool, count, [...previous], 3);
        expect(chosen.size).toBe(Math.min(count, pool.length));
        expect(
          new Set(
            pool.filter((r) => chosen.has(r.id)).flatMap((r) => r.unitSections),
          ).size,
        ).toBe(Math.min(count, sections.size));
      }
    },
  );
  it("한 개념만 골랐을 때는 난도를 섞고 다시 누르면 앞에 없던 유형을 먼저 쓴다", () => {
    const pool: Row[] = Array.from({ length: 12 }, (_, i) => ({
      ...rows[0],
      id: String(i),
      difficulties: [i % 2 ? "심화상" : "심화중"],
    }));
    const first = chooseReasoningSet(pool, 5);
    const next = chooseReasoningSet(pool, 5, [...first], 1);
    expect([...next].some((x) => first.has(x))).toBe(false);
    for (const chosen of [first, next]) {
      const high = pool.filter(
        (f) => chosen.has(f.id) && f.difficulties[0] === "심화상",
      );
      expect([2, 3]).toContain(high.length);
    }
    expect(chooseReasoningSet([pool[0], pool[0]], 10).size).toBe(1);
    expect(chooseReasoningSet([], 10).size).toBe(0);
  });
});
