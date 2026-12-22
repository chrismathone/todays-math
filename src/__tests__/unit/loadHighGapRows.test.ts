import { describe, expect, it } from "vitest";
import { registeredHighGapTypes } from "@/lib/high/gap";
import { parseHighExternalId } from "@/lib/high/loadKey";
import { buildTargetRows } from "../../../scripts/import/load-engine-problems";

const keys = registeredHighGapTypes().map((e) => e.key);

describe("고등 보강 유형을 행으로", () => {
  it("모든 유형이 행을 내고 열쇠가 겹치지 않으며 되읽힌다", () => {
    const rows = buildTargetRows(
      { engine: "high-gap", typeKeys: keys, variants: 2 },
      20261222,
    );
    expect(new Set(rows.map((r) => r.familyKey)).size).toBe(keys.length);
    expect(new Set(rows.map((r) => r.externalId)).size).toBe(rows.length);
    for (const r of rows) {
      const back = parseHighExternalId(r.externalId);
      expect(back, r.externalId).not.toBeNull();
      expect(`high:${back!.typeKey}`).toBe(r.familyKey);
    }
  });

  it("모르는 키와 겹친 키는 멈춘다", () => {
    for (const typeKeys of [[], ["없는 키"], [keys[0]!, keys[0]!]])
      expect(() =>
        buildTargetRows({ engine: "high-gap", typeKeys }, 1),
      ).toThrow();
  });
});
