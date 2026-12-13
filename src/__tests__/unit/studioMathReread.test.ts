/**
 * 수학 문제 추출 — 크롭을 고치면 그 문제를 새 크롭으로 다시 읽는가(원장님 2026-12-13 «크롭을 조정하기도 전에 인식돼
 * 버려 크롭 조정이 의미가 없다»). 쪽 인식이 크롭을 넣자마자 문자 인식을 걸어, 꼬리말까지 내려온 크롭의 저작권 안내가
 * 본문에 섞였고 크롭을 고쳐도 글은 그대로였다.
 */
import { describe, expect, it } from "vitest";
import { studioRereadAfterCrop } from "@/components/unified/studioHelpers";

const rect = { x: 0.1, y: 0.2, width: 0.4, height: 0.3 };
const moved = { ...rect, height: 0.2 };
const base = { rect, content: "그림과 같이 …", ocr: undefined };

describe("studioRereadAfterCrop", () => {
  it("이미 읽은 문제의 크롭을 고치면 다시 읽는다", () => {
    expect(studioRereadAfterCrop(base, moved, { ocrBusy: false })).toBe(true);
  });
  it("읽는 중(옛 크롭)이면 다시 읽을 표지를 단다 — 옛 읽기는 판이 달라 버려진다", () => {
    expect(
      studioRereadAfterCrop({ ...base, content: "" }, moved, { ocrBusy: true }),
    ).toBe(true);
  });
  it("손으로 고친 글은 덮지 않는다", () => {
    expect(
      studioRereadAfterCrop({ ...base, ocr: { contentEdited: true } }, moved, {
        ocrBusy: false,
      }),
    ).toBe(false);
  });
  it("크롭이 그대로면(도형만 옮김) 다시 읽지 않는다", () => {
    expect(studioRereadAfterCrop(base, { ...rect }, { ocrBusy: false })).toBe(
      false,
    );
  });
  it("아직 읽지도 · 읽는 중도 아니면 다시 읽을 것이 없다", () => {
    expect(
      studioRereadAfterCrop({ ...base, content: "" }, moved, {
        ocrBusy: false,
      }),
    ).toBe(false);
  });
});
