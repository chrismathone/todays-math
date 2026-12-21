import { describe, expect, it } from "vitest";
import { BINDING_SPEC } from "@/lib/textbook/binding/spec";
import {
  bodyPageCount,
  leafCount,
  spineCarriesText,
  spineNeedsBinderyCheck,
  spineWidthMm,
  spreadGeometry,
} from "@/lib/textbook/binding/geometry";

/** 원장님 결정(2026-12-21) — 책등(mm) ≈ ⌈본문 쪽수 ÷ 2⌉ × 한 장 두께 + 0.5mm · 재단 여백 3mm · 5mm 미만 글자 없음. */
describe("제본소 사양 — 값은 한 곳에", () => {
  it("한 장 두께 · 여유 · 재단 여백 · 글자 최소 두께가 원장님 기본값이다", () => {
    expect(BINDING_SPEC.sheetThicknessMm).toEqual({
      80: 0.1,
      90: 0.11,
      100: 0.12,
    });
    expect(BINDING_SPEC.defaultPaperGsm).toBe(80);
    expect(BINDING_SPEC.coverAllowanceMm).toBe(0.5);
    expect(BINDING_SPEC.bleedMm).toBe(3);
    expect(BINDING_SPEC.minSpineTextMm).toBe(5);
    expect(BINDING_SPEC.trimWidthMm).toBe(210);
    expect(BINDING_SPEC.trimHeightMm).toBe(297);
  });
});

describe("본문 쪽수 · 장수", () => {
  it("발행 PDF 의 첫 쪽이 표지면 한 쪽을 빼고 센다", () => {
    expect(bodyPageCount(213, true)).toBe(212);
    expect(bodyPageCount(212, false)).toBe(212);
    expect(bodyPageCount(1, true)).toBe(0);
  });
  it("한 장에 앞뒤 두 쪽 — 홀수 쪽은 올림", () => {
    expect(leafCount(212)).toBe(106);
    expect(leafCount(211)).toBe(106);
    expect(leafCount(48)).toBe(24);
    expect(leafCount(0)).toBe(0);
  });
  it("쪽수가 음수 · 소수면 거절한다", () => {
    expect(() => bodyPageCount(-1, false)).toThrow();
    expect(() => leafCount(1.5)).toThrow();
  });
});

describe("책등 두께 — 0.1mm 로 반올림", () => {
  it("212쪽: 80g 11.1 · 90g 12.2 · 100g 13.2mm", () => {
    expect(spineWidthMm(212, 80)).toBe(11.1);
    expect(spineWidthMm(212, 90)).toBe(12.2);
    expect(spineWidthMm(212, 100)).toBe(13.2);
  });
  it("48쪽(정답과 해설): 80g 2.9mm", () => {
    expect(spineWidthMm(48, 80)).toBe(2.9);
  });
  it("5mm 보다 얇으면 글자를 넣지 않는다 · 4mm 보다 얇으면 제본소에 확인", () => {
    expect(spineCarriesText(5)).toBe(true);
    expect(spineCarriesText(4.9)).toBe(false);
    expect(spineNeedsBinderyCheck(3.9)).toBe(true);
    expect(spineNeedsBinderyCheck(4)).toBe(false);
  });
});

describe("표지 펼침 치수 — 뒷표지 | 책등 | 앞표지 + 재단 여백", () => {
  it("폭 = 210 + 책등 + 210 + 6, 높이 = 297 + 6", () => {
    const g = spreadGeometry(11.1);
    expect(g.widthMm).toBe(437.1);
    expect(g.heightMm).toBe(303);
    expect(g.trimmedWidthMm).toBe(431.1);
    expect(g.trimmedHeightMm).toBe(297);
  });
  it("뒷표지는 재단 여백 안쪽에서 시작하고 책등 · 앞표지가 이어 선다", () => {
    const g = spreadGeometry(2.9);
    expect(g.backLeftMm).toBe(3);
    expect(g.spineLeftMm).toBe(213);
    expect(g.frontLeftMm).toBe(215.9);
    expect(g.panelTopMm).toBe(3);
    expect(g.widthMm).toBe(428.9);
  });
});
