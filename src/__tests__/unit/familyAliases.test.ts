import { describe, expect, it } from "vitest";
import {
  canonicalFamilyKey,
  familyKeyVariants,
} from "@/lib/generator/familyAliases";
import { countFamilies, familyIdOf } from "@/lib/generator/familyKey";

describe("source-proven family aliases", () => {
  const unitId = "b107b8ef-1798-4878-aaaf-7bdf4eac5489";
  const key = (n: number) => `mid:2-1|연립일차방정식|${n}A`;

  it("shares the reasoning parent across coefficient positions, preserving the two solution cases", () => {
    const rows = [19, 20, 21, 22, 23, 24, 25, 26].map((n) => ({
      id: String(n),
      unitId,
      familyKey: key(n),
    }));
    expect(countFamilies(rows)).toBe(2);
    expect(familyIdOf(rows[0])).not.toBe(familyIdOf(rows[1]));
    expect(familyKeyVariants(unitId, key(23))).toEqual(
      [19, 21, 23, 25].map(key),
    );
    expect(
      canonicalFamilyKey(unitId, canonicalFamilyKey(unitId, key(25))),
    ).toBe(key(19));
  });

  it("does not merge the same spelling outside the proved unit or unknown/null types", () => {
    expect(canonicalFamilyKey("other-unit", key(25))).toBe(key(25));
    expect(
      countFamilies([
        { id: "a", unitId, familyKey: null },
        { id: "b", unitId, familyKey: " " },
      ]),
    ).toBe(2);
    expect(familyKeyVariants(unitId, "other-type")).toEqual(["other-type"]);
  });

  it("uses the delegated base identity while preserving unrelated combo types", () => {
    const unit = "761fad1c-913a-45e4-9639-93b4291390fd";
    const base = "mid:2-1|연립일차방정식|19";
    expect(
      canonicalFamilyKey(
        unit,
        "mid:중2|여러 가지 연립방정식의 풀이::중2|순환소수의 분수 표현",
      ),
    ).toBe(base);
    expect(familyKeyVariants(unit, base)).toHaveLength(2);
    expect(canonicalFamilyKey(unit, "mid:중2|다른 조합")).toBe(
      "mid:중2|다른 조합",
    );
  });

  it("treats the first and revised editions of a 공통수학1 type as one family", () => {
    const first = "high:high-gap-20261222|경우의 수|H1-040";
    const revised = "high:high-gap-r2-20261223|경우의 수|H1-040";
    expect(canonicalFamilyKey("u", revised)).toBe(first);
    expect(canonicalFamilyKey("u", first)).toBe(first);
    const five = "high:high-gap-r2-20261224|경우의 수|H1-040";
    expect(canonicalFamilyKey("u", five)).toBe(first);
    for (const key of [first, revised, five])
      expect(familyKeyVariants("u", key)).toEqual([first, revised, five]);
    const at = (id: string, unitId: string, familyKey: string) => ({
      id,
      unitId,
      familyKey,
    });
    expect(countFamilies([at("a", "u", first), at("b", "u", revised)])).toBe(1);
    // 다른 유형 · 다른 단원은 따로 센다.
    expect(
      countFamilies([
        at("a", "u", first),
        at("b", "u", revised.replace("H1-040", "H1-041")),
        at("c", "v", revised),
      ]),
    ).toBe(3);
  });
});
