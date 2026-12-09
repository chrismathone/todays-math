/**
 * 영어 «문제 추출» ④ 지면이 HWPX 로 갈 때 남는 것(2026-12-08) — HWPX 는 미리보기 DOM 을 읽는다(`collectHwpxLayout`).
 *  - 밑줄: `<u>` 안의 글은 밑줄 글(`closest("u")` → writer 의 `hh:underline`).
 *  - 주어진 문장 상자: 계산된 테두리 네 변이 선(rect)으로.
 *  - 문단: 빈 줄로 가른 문단은 문단(`p`)마다 다른 덩어리, 대화 줄바꿈은 줄마다 다른 글 줄(writer 는 미리보기 한 줄 = 한 문단).
 * jsdom 은 글자 자리를 재지 않는다 — 글자 자리를 «글 속 몇째 줄 · 몇째 글자»로 대신 준다.
 */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  EnglishExtractHeads,
  EnglishExtractQuestion,
} from "@/components/english/print/EnglishExtractQuestion";
import { collectHwpxLayout } from "@/lib/export/hwpxLayout";
import { englishExtractSample } from "../fixtures/englishExtractSheet";

let original: PropertyDescriptor | undefined;
beforeEach(() => {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve() },
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      return this.matches("[data-unified-paper]")
        ? new DOMRect(0, 0, 794, 1123)
        : new DOMRect(0, 0, 700, 20);
    },
  );
  original = Object.getOwnPropertyDescriptor(
    Range.prototype,
    "getBoundingClientRect",
  );
  // 글자 자리 — 글 속 줄바꿈 수가 줄(y), 줄 안의 글자 차례가 x
  Object.defineProperty(Range.prototype, "getBoundingClientRect", {
    configurable: true,
    value: function (this: Range) {
      const text = this.startContainer.textContent ?? "";
      const before = text.slice(0, this.startOffset);
      const line = before.split("\n").length - 1;
      const column = before.length - before.lastIndexOf("\n") - 1;
      const piece = text.slice(this.startOffset, this.endOffset);
      return new DOMRect(
        column * 8,
        line * 20,
        piece === "\n" ? 0 : piece.length * 8,
        16,
      );
    },
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  if (original)
    Object.defineProperty(Range.prototype, "getBoundingClientRect", original);
  else Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  document.body.replaceChildren();
});

async function collect(
  index: number,
  props: Omit<Parameters<typeof EnglishExtractQuestion>[0], "content"> = {},
) {
  const problem = englishExtractSample()[index]!;
  const content = problem.englishExtract!;
  const { container } = render(
    <section data-unified-paper>
      <EnglishExtractHeads heads={content.heads} />
      <EnglishExtractQuestion content={content} {...props} />
    </section>,
  );
  return (await collectHwpxLayout(container)).pages[0]!.objects;
}

describe("영어 추출 문항의 HWPX", () => {
  it("밑줄 글은 밑줄로 — 머리 지문 · 발문 · 보기 어디서나, 다른 글은 밑줄 없이", async () => {
    const texts = (await collect(0)).filter((object) => object.type === "text");
    const underlined = texts
      .filter((object) => object.underline)
      .map((object) => object.text);
    expect(underlined).toEqual(["would", "NOT", "moving"]);
    expect(
      texts.find((object) => object.text?.startsWith("Lions kept away"))
        ?.underline,
    ).toBe(false);
    // 다른 꺾쇠는 글자 그대로 HWPX 로 간다
    expect(texts.map((object) => object.text).join(" ")).toContain(
      "<script>alert(1)</script> is printed as text.",
    );
  });

  it("주어진 문장 상자는 네 변이 선으로 · 문단은 문단마다 다른 덩어리 · 대화는 줄마다", async () => {
    const objects = await collect(2);
    const lines = objects.filter(
      (object) => object.type === "rect" && object.color === "#444444",
    );
    expect(lines).toHaveLength(4);
    const texts = objects.filter((object) => object.type === "text");
    const at = (start: string) =>
      texts.find((object) => object.text?.startsWith(start))!;
    expect(at("(A) The first paragraph").blockId).not.toBe(
      at("(B) W: Hi.").blockId,
    );
    expect(at("M: Hello.").y).toBeGreaterThan(at("(B) W: Hi.").y);
    expect(at("M: Hello.").blockId).toBe(at("(B) W: Hi.").blockId);
    expect(at("W: Did you bring the ( ① ) tickets?")).toBeDefined();
  });

  it("배점(2026-12-08 — 수학처럼 발문 끝)은 발문 글과 같은 줄로 HWPX 에 간다 · 숨기면 0", async () => {
    const shown = (await collect(0, { hideScores: false }))
      .filter((object) => object.type === "text")
      .map((object) => object.text)
      .join("");
    expect(shown).toContain("true according to the passage? [2.7점]");
    const hidden = (await collect(0, { hideScores: true }))
      .filter((object) => object.type === "text")
      .map((object) => object.text)
      .join("");
    expect(hidden).not.toContain("점]");
  });

  it("여러 열 보기(보기 번호 배치)는 행마다 격자 — writer 가 한 행을 한 문단으로 묶는다", async () => {
    // 5번 보기 «(A) - (B)» · «(B) - (A)» — «자동»이면 2열 한 행
    const texts = (await collect(2, { choiceLayout: "auto" })).filter(
      (object) => object.type === "text",
    );
    const at = (start: string) =>
      texts.find((object) => object.text?.startsWith(start))!;
    expect(at("(A) - (B)").gridId).toBeDefined();
    expect(at("(A) - (B)").gridId).toBe(at("(B) - (A)").gridId);
    // «5행»이면 격자가 아니다(지금처럼 줄마다 한 문단)
    const lines = (await collect(2, { choiceLayout: "5x1" })).filter(
      (object) => object.type === "text",
    );
    expect(
      lines.find((object) => object.text?.startsWith("(A) - (B)"))?.gridId,
    ).toBeUndefined();
  });
});
