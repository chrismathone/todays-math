// @vitest-environment node
/**
 * 가지별 늘린 판 대조(`scripts/qa/high-items/rebuild-dump.ts`)의 견줌과 까닭 가르기.
 * 틀 탓일 수 있는 것은 «x1 이 다른데 같은 이름의 v1 은 같은» 유형뿐이다 — 바탕의 공개 문항 고침은 거기에 들지 않는다.
 */
import { describe, expect, it } from "vitest";
import {
  classifyDumps,
  compareDumps,
} from "../../../scripts/qa/high-items/rebuild-dump";

type Row = Parameters<typeof compareDumps>[0][number];
const row = (
  edition: "v1" | "x1",
  id: string,
  lesson: string,
  items: string[],
): Row => ({
  edition,
  id,
  lesson,
  version: "1",
  items,
});

describe("가지별 늘린 판 대조", () => {
  const a = [
    row("v1", "fixed", "HC10105", ["옛 글"]),
    row("x1", "fixed~2", "HC10105", ["옛 글 2"]),
    row("v1", "kept", "HC10106", ["같은 글"]),
    row("x1", "kept~2", "HC10106", ["틀이 바꾼 글"]),
    row("x1", "lonely", "HC10106", ["짝 없는 글"]),
    row("x1", "same~2", "HC10104", ["그대로"]),
  ];
  const b = [
    row("v1", "fixed", "HC10105", ["고친 글"]),
    row("x1", "fixed~2", "HC10105", ["고친 글 2"]),
    row("v1", "kept", "HC10106", ["같은 글"]),
    row("x1", "kept~2", "HC10106", ["바탕 틀의 글"]),
    row("x1", "lonely", "HC10106", ["다른 글"]),
    row("x1", "same~2", "HC10104", ["그대로"]),
    row("v1", "later", "HC10214", ["뒤에 더한 공개 차시"]),
  ];
  it("다른 유형을 까닭별로 가르고, 틀 탓일 수 있는 것만 따로 둔다", () => {
    const r = classifyDumps(a, b);
    expect(r.compared).toBe(6);
    expect(r.differ).toBe(4);
    expect(r.bins["v1 공개 문항이 다름"]).toEqual(["HC10105 v1|fixed"]);
    expect(r.bins["x1 · 같은 이름의 v1 도 다름"]).toEqual([
      "HC10105 x1|fixed~2",
    ]);
    expect(r.bins["x1 · v1 은 같음"]).toEqual(["HC10106 x1|kept~2"]);
    expect(r.bins["x1 · v1 짝 없음"]).toEqual(["HC10106 x1|lonely"]);
    expect(r.absent).toEqual(["HC10214"]);
  });
  it("차시마다 같음 · 다름과 더한 유형을 적는다", () => {
    const r = compareDumps(a, b);
    expect(r.find((x) => x.lesson === "HC10104")?.same).toBe(true);
    expect(r.find((x) => x.lesson === "HC10214")?.reasons).toEqual([
      "더한 유형 v1|later",
    ]);
  });
});
