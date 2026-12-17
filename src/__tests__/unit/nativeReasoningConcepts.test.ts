/**
 * 본래 서술형 여섯 정의의 개념 연결(`nativeReasoningConceptIds`) — 2026-12-17.
 *
 * 갈래 키가 `reasoning:reasoning-<학년>-…` 로 옮겨 가면 교재의 «개념 근거»(`conceptsOfStrategy`)가 이 표를 읽는다.
 * 추론 갈래 대장(`reasoningConceptIds`)과 같은 규칙으로 본다 — 그 정의의 차시 핵심 개념에서만 고른다.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  nativeFamilyKey,
  parseNativeFamilyKey,
} from "@/contracts/nativeDescriptive.contract";
import { nativeDescriptiveDefinitions } from "@/lib/engine/nativeDescriptive20261018";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { REVIEWED_FORMULA_FAMILY_KEYS } from "@/lib/problem/engineProvenance";
import {
  conceptsOfStrategy,
  nativeReasoningConceptIds,
  reasoningConceptIds,
} from "@/lib/examStudy/families/reasoning/concepts";

const familyId = (definitionId: string) =>
  nativeFamilyKey(definitionId).slice("reasoning:".length);

describe("본래 서술형의 개념 연결", () => {
  it("여섯 정의마다 하나씩, 그 차시의 핵심 개념에서만 고른다", () => {
    const defs = nativeDescriptiveDefinitions();
    expect(Object.keys(nativeReasoningConceptIds).sort()).toEqual(
      defs.map((d) => familyId(d.definitionId)).sort(),
    );
    for (const d of defs) {
      const code = d.grade.replace("초", "e").replace("중", "m");
      const script = JSON.parse(
        readFileSync(`src/lib/textbook/scripts/${code}.json`, "utf8"),
      ) as { sectionKey: string; conceptIds: string[] }[];
      const lesson = script.find(
        (s) => s.sectionKey === [d.grade, d.chapter, d.unitSection].join("::"),
      );
      const ids = nativeReasoningConceptIds[familyId(d.definitionId)]!;
      expect(ids.length, d.definitionId).toBeGreaterThan(0);
      for (const id of ids)
        expect(lesson?.conceptIds, d.definitionId).toContain(id);
      expect(conceptsOfStrategy(familyId(d.definitionId))).toEqual(ids);
    }
  });

  it("시험 공부 갈래 대장과 겹치지 않는다 — 대장은 `reasoningAuthors` 와 짝이다", () => {
    for (const id of Object.keys(nativeReasoningConceptIds))
      expect(Object.hasOwn(reasoningConceptIds, id), id).toBe(false);
  });

  it("갈래 키는 엔진 추론 갈래의 꼴이고 정의 ID 로 되돌아간다 · 옛 키는 지금 꼴로 읽지 않는다", () => {
    expect(nativeFamilyKey("e4-equilateral-audit-r1")).toBe(
      "reasoning:reasoning-g4-equilateral-audit-r1",
    );
    expect(nativeFamilyKey("m3-factor-error-proof-r1")).toBe(
      "reasoning:reasoning-m3-factor-error-proof-r1",
    );
    for (const d of nativeDescriptiveDefinitions())
      expect(parseNativeFamilyKey(nativeFamilyKey(d.definitionId))).toBe(
        d.definitionId,
      );
    expect(
      parseNativeFamilyKey("native-desc:m3-factor-error-proof-r1"),
    ).toBeNull();
    // 추론 갈래의 다른 키(판 표지 `-rN` 이 없는 것)는 본래 서술형이 아니다
    expect(
      parseNativeFamilyKey(
        "reasoning:reasoning-m3-lower-factoring-cubic-constant",
      ),
    ).toBeNull();
    expect(() => nativeFamilyKey("fixture-linear-r2")).toThrow(/grade head/);
  });

  it("추론 갈래 키 전부(대장 · 검수된 공식 키)에서 parseNativeFamilyKey 는 null — 판 표지 `-rN` 으로 끝나는 추론 갈래가 없다", () => {
    const ids = reasoningAuthors.map((r) => r.id);
    expect(ids.length).toBeGreaterThanOrEqual(2835);
    expect([...ids].sort()).toEqual(Object.keys(reasoningConceptIds).sort());
    const keys = [
      ...ids.map((id) => `reasoning:${id}`),
      ...REVIEWED_FORMULA_FAMILY_KEYS,
    ];
    expect(keys.filter((key) => parseNativeFamilyKey(key) !== null)).toEqual(
      [],
    );
    expect(keys.filter((key) => /-r\d+$/.test(key))).toEqual([]);
  });
});
