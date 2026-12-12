import { describe, expect, it } from "vitest";
import { packMeasured } from "@/components/unified/print/pack";
import { DEFAULT_PRINT_OPTIONS } from "@/components/unified/print/types";

const page = { first: 727, cont: 1006 };
const options = {
  ...DEFAULT_PRINT_OPTIONS,
  template: "jeongtong",
  columns: 2,
  layoutMode: "spacing",
  smartSpacing: true,
} as const;
const heights = [836, 831, 808, 788, 340, 511];
const wide = { height: 698.75, descriptive: heights.map(() => true) };

describe("첫 장의 제목 아래에 답란까지 온전히 싣는 스마트 여백", () => {
  it("첫 장만 실측한 한 단으로 펴고, 나머지 문항은 두 단에 순서대로 싣는다", () => {
    const [first, ...rest] = packMeasured(
      heights,
      page,
      options,
      [],
      true,
      wide,
    );
    expect(first).toMatchObject({
      fullWidthOpening: true,
      indices: [0],
      scales: [1],
      splitIndex: 1,
    });
    expect(first.whitespace![0]).toBeGreaterThanOrEqual(16);
    expect(rest[0]).toMatchObject({ indices: [1, 2], splitIndex: 1 });
    expect(rest.every((p) => !p.fullWidthOpening)).toBe(true);
    expect([first, ...rest].flatMap((p) => p.indices)).toEqual(
      heights.map((_, i) => i),
    );
    expect([first, ...rest].flatMap((p) => p.scales)).toEqual(
      heights.map(() => 1),
    );
    expect(rest).toEqual(
      packMeasured(
        heights.slice(1),
        { first: page.cont, cont: page.cont },
        options,
      ).map((p) => ({ ...p, indices: p.indices.map((i) => i + 1) })),
    );
  });
  it("첫 문항 하나일 때도 실측값이 있는 경우에만 전폭으로 싣는다", () => {
    expect(packMeasured([836], page, options, [], true, wide)).toHaveLength(1);
    for (const height of [
      0,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      699.5,
      811,
    ]) {
      const [first] = packMeasured([836], page, options, [], true, {
        ...wide,
        height,
      });
      expect(first.fullWidthOpening).toBeUndefined();
      expect(first.scales[0]).toBeLessThan(1);
    }
  });
  it("다음 쪽에도 들어가지 않는 문제를 숨기거나 축소 허용으로 바꾸지 않는다", () => {
    const result = packMeasured([836, 1300], page, options, [], true, wide);
    expect(result[1].indices).toEqual([1]);
    expect(result[1].scales[0]).toBeLessThan(1);
  });
  it("이미 들어가는 문제와 별도 답안지, 문항 수 지정, 저장된 고정 여백은 바꾸지 않는다", () => {
    expect(packMeasured([180, 220], page, options, [], true, wide)).toEqual(
      packMeasured([180, 220], page, options),
    );
    for (const config of [
      { ...options, smartSpacing: false },
      { ...options, template: "pyeongga" as const },
      { ...options, layoutMode: "count" as const },
      { ...options, columns: 1 as const },
    ]) {
      expect(packMeasured(heights, page, config, [], true, wide)).toEqual(
        packMeasured(heights, page, config),
      );
    }
    expect(packMeasured(heights, page, options, [], false, wide)).toEqual(
      packMeasured(heights, page, options, [], false),
    );
    expect(
      packMeasured(heights, page, options, [], true, {
        ...wide,
        descriptive: [false, true],
      }),
    ).toEqual(packMeasured(heights, page, options));
    expect(packMeasured(heights, page, options, [2], true, wide)).toEqual(
      packMeasured(heights, page, options, [2]),
    );
  });
});
