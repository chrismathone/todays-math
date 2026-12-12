import { describe, it, expect } from "vitest";
import {
  conceptBoardResponseSchema,
  conceptUnitsResponseSchema,
  conceptUnitLecturesResponseSchema,
} from "@/contracts/conceptAdmin.contract";
import { productionResponseSchema } from "@/contracts/conceptProduction.contract";
import { assertSafeSvg } from "@/lib/textbook/assets";
import { unitStats } from "@/lib/concept/unitStatus";
import { h3Example } from "@/app/dev/concept-hifi/h3Example";

describe("개발용 H3 예시", () => {
  it("개발 서버의 예시는 같은 응답 계약과 판정을 지나며 숫자가 H3과 일치한다", () => {
    const { board, units, production, lectures } = h3Example();
    expect(
      conceptBoardResponseSchema.parse({ data: board }).data.summary,
    ).toMatchObject({ units: 10, published: 4, draftOnly: 2, none: 4 });
    expect(board.rows.filter((r) => !r.progress)).toHaveLength(2);
    expect(board.rows[0]?.watch[0]).toMatchObject({ watched: 7, total: 10 });
    expect(
      unitStats(conceptUnitsResponseSchema.parse({ data: units }).data.units),
    ).toEqual({
      total: 735,
      produced: 130,
      registered: 8,
      empty: 727,
      uploaded: 10,
      published: 5,
      mismatch: 1,
    });
    expect(
      productionResponseSchema
        .parse({ data: production })
        .data?.rows.filter((r) => r.ready),
    ).toHaveLength(3);
    const unit = units.units.find((u) => u.code === "J20602")!;
    const linked = conceptUnitLecturesResponseSchema.parse({
      data: { unit, lectures: lectures.filter((l) => l.unitId === unit.id) },
    });
    expect(linked.data.lectures[0]?.checks).toHaveLength(3);
    assertSafeSvg(linked.data.lectures[0]!.checks![2]!.figureSvg!, {
      inlineFigure: true,
    });
    expect(
      production.rows.filter((r) => r.ready).map((r) => r.checkCount),
    ).toEqual([3, 4, 4]);
  });
});
