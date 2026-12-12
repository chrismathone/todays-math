import { describe, expect, it } from "vitest";
import {
  conceptUnitSchema,
  type ConceptUnit,
} from "@/contracts/conceptAdmin.contract";
import { unitStats, unitLevel, withProduction } from "@/lib/concept/unitStatus";

const unit: ConceptUnit = {
  id: "10000000-0000-4000-8000-000000000000",
  grade: "중2",
  chapter: "6. 도형의 닮음",
  section: "삼각형의 닮음 조건",
  code: "J20602",
  orderIndex: 1,
  lectures: { published: 1, draft: 2, archived: 1 },
};
describe("학년별 강의 현황", () => {
  it("제작본이 여러 편인 차시를 한 번만 세고 불일치는 업로드에만 포함한다", () => {
    const units = withProduction(
      [
        unit,
        {
          ...unit,
          code: "J20601",
          lectures: { published: 0, draft: 0, archived: 0 },
        },
        {
          ...unit,
          code: "J20603",
          lectures: { published: 0, draft: 0, archived: 1 },
        },
      ],
      [
        { unitCode: "J20602", videoSha256: "a", upload: null },
        { unitCode: "J20602", videoSha256: "a", upload: { sha256: "a" } },
        { unitCode: "J20601", videoSha256: "a", upload: { sha256: "b" } },
      ],
    );
    expect(unitStats(units)).toEqual({
      total: 3,
      produced: 2,
      registered: 2,
      empty: 1,
      uploaded: 2,
      published: 1,
      mismatch: 1,
    });
    expect(units[1]?.production).toEqual({
      produced: true,
      uploaded: true,
      mismatch: true,
    });
    expect(conceptUnitSchema.parse(units[0]).production).toEqual({
      produced: true,
      uploaded: true,
      mismatch: false,
    });
    expect(JSON.stringify(units)).not.toContain("sha256");
  });
  it("목록 미수신과 업로드 전을 구분하고 기존 응답도 읽는다", () => {
    expect(withProduction([unit], null)[0]?.production).toBeUndefined();
    expect(conceptUnitSchema.parse(unit)).toEqual(unit);
    expect(withProduction([unit], [])[0]?.production).toEqual({
      produced: false,
      uploaded: false,
      mismatch: false,
    });
    expect(["초5", "중2", "공통수학1"].map(unitLevel)).toEqual([
      "초등",
      "중등",
      "고등",
    ]);
  });
});
