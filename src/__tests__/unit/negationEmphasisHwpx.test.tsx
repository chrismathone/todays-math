/**
 * 발문 부정어의 굵은 밑줄이 HWPX 로도 간다(원장님 2026-12-08). HWPX 는 미리보기 DOM 을 읽는다(`collectHwpxLayout` —
 * 계산된 굵기 ≥ 600 → `bold`, 계산된 밑줄 또는 `<u>` 안 → `underline`). 지면이 그리는 것과 HWPX 가 싣는 것이 갈리면
 * 아무도 모르게 한쪽만 나간다(«화면에는 나오는데 종이에만 없었다»).
 *
 * jsdom 은 글자 자리를 재지 않는다 — 글자 자리를 «글 속 몇째 줄 · 몇째 글자»로 대신 준다(`englishExtractHwpx.test.tsx` 와 같다).
 * 수학 지면의 굵은 밑줄은 `strong.underline` 이다 — 브라우저는 `strong` 을 700 으로, Tailwind `underline` 을 밑줄로 계산하는데
 * jsdom 은 기본 서식이 `bolder`(낱말)라 읽지 못하고 Tailwind 도 없다. 그 두 줄만 문서에 넣어 브라우저의 계산값을 흉내 낸다.
 * 영어 지면은 굵기를 칸에 바로 두므로(`NEGATION_WEIGHT`) 흉내 없이 읽힌다.
 */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EnglishExtractQuestion } from "@/components/english/print/EnglishExtractQuestion";
import { PaperProblemView } from "@/components/print/PaperProblemView";
import type { StudioEnglishExtract } from "@/components/unified/types";
import { collectHwpxLayout, type HwpxObject } from "@/lib/export/hwpxLayout";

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
  document.head.replaceChildren();
});

async function texts(container: HTMLElement) {
  return (await collectHwpxLayout(container)).pages[0]!.objects.filter(
    (object): object is HwpxObject & { text: string } =>
      object.type === "text" && Boolean(object.text?.trim()),
  );
}

describe("발문 부정어의 굵은 밑줄 — HWPX", () => {
  it("수학 지면(`PaperProblemView`) — «않은»만 굵게 · 밑줄, 나머지 발문은 보통", async () => {
    const browser = document.createElement("style");
    browser.textContent =
      "strong { font-weight: 700 } .underline { text-decoration-line: underline }";
    document.head.append(browser);
    const { container } = render(
      <section data-unified-paper>
        <PaperProblemView content="다음 중 옳지 않은 것은?" framed={false} />
      </section>,
    );
    const objects = await texts(container);
    const negation = objects.find((object) => object.text.trim() === "않은");
    expect(negation).toMatchObject({ bold: true, underline: true });
    expect(
      objects
        .filter((object) => object !== negation)
        .some((object) => object.bold || object.underline),
    ).toBe(false);
  });

  it("영어 지면(`EnglishExtractQuestion`) — 읽기가 감싼 `<u>않는</u>` 은 굵게 · 밑줄, 지문의 밑줄 낱말은 밑줄만", async () => {
    const content: StudioEnglishExtract = {
      mode: "text",
      label: "25",
      heads: [],
      question: {
        prompt: "다음 도표의 내용과 일치하지 <u>않는</u> 것은?",
        points: 2.7,
        given: "",
        passage: "The graph <u>shows</u> the weekly reading time.",
        notes: [],
        options: [],
        optionHeader: null,
        figure: null,
        warnings: [],
      },
    };
    const { container } = render(
      <section data-unified-paper>
        <EnglishExtractQuestion content={content} />
      </section>,
    );
    const objects = await texts(container);
    expect(
      objects.find((object) => object.text.trim() === "않는"),
    ).toMatchObject({ bold: true, underline: true });
    expect(
      objects.find((object) => object.text.trim() === "shows"),
    ).toMatchObject({ bold: false, underline: true });
    expect(
      objects.find((object) => object.text.startsWith("다음 도표의")),
    ).toMatchObject({ bold: false, underline: false });
  });
});
