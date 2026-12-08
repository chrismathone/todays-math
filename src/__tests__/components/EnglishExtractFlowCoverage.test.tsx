/**
 * 영어 «문제 이어 싣기» — 자를 자리를 읽는 쪽(`flowMeasure.ts`)과 영어 지면 마크업(`EnglishExtractQuestion` · `ProblemHeader`)이
 * 같은 data-* 표지를 쓰는지 잰다. 영어 지면이 새 글 상자를 더하면 «어디서나 자를 수 있는 모르는 칸»이 생기므로 여기서 빨개진다.
 * (공용 지면은 영어를 import 하지 못해 표지 글자만으로 읽는다 — 그 약속이 어긋나면 글줄 한가운데서 자를 수 있다.)
 */
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "@/components/english/print/englishPrintRenderer";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import {
  FLOW_BODY_UNITS,
  FLOW_PASSAGE,
  FLOW_PLAIN_UNITS,
} from "@/components/unified/print/flowMeasure";
import { TEMPLATE_COMPONENTS } from "@/components/unified/print/templateComponents";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintTemplate,
} from "@/components/unified/print/types";
import {
  englishExtractDescriptiveSample,
  englishExtractFigureSample,
  englishExtractSample,
} from "../fixtures/englishExtractSheet";

function measureDom(template: PrintTemplate) {
  const Template = TEMPLATE_COMPONENTS[template];
  const problems = englishExtractSheetProblems([
    ...englishExtractSample(),
    ...englishExtractFigureSample(),
    ...englishExtractDescriptiveSample(),
  ]);
  return render(
    <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
      <Template
        page={1}
        totalPages={1}
        startingNumber={1}
        columns={2}
        meta={{ ...DEFAULT_PRINT_META, subject: "영어", title: "English" }}
        options={{ ...DEFAULT_PRINT_OPTIONS, template, columns: 2 }}
        problems={problems.map((problem, index) => ({
          id: problem.id,
          number: index + 1,
          variant: { ...problem, topic: "" },
        }))}
        measure={{ columnWidthPx: 340 }}
      />
    </EnglishPrintRendererProvider>,
  ).container;
}

describe.each(["jeongtong", "workbook"] as PrintTemplate[])(
  "%s — 영어 지면의 표지와 자를 자리 읽기",
  (template) => {
    it("읽는 쪽이 아는 표지가 실제 마크업에 모두 있다", () => {
      const dom = measureDom(template);
      for (const selector of [
        "[data-problem-header]",
        "[data-english-extract-prompt]",
        "[data-english-extract-instruction]",
        "[data-english-extract-figures]",
        "[data-english-extract-given]",
        "[data-english-extract-notes] > li",
        '[data-english-extract-options="lines"] > li',
        '[data-english-extract-options="table"]',
        "[data-english-extract-box]",
        "[data-english-extract-answer-lines] > div",
        FLOW_PASSAGE,
      ])
        expect(dom.querySelector(selector), selector).not.toBeNull();
      // 알려진 표지 묶음이 실제로 그것들을 다 집는다
      const known = `${FLOW_PLAIN_UNITS},${FLOW_BODY_UNITS},${FLOW_PASSAGE}`;
      expect(dom.querySelectorAll(known).length).toBeGreaterThan(10);
    });

    it("문항 안의 글은 하나도 «모르는 칸»에 있지 않다 — 모르는 글 상자는 어디서나 잘릴 수 있다", () => {
      const dom = measureDom(template);
      const known = `${FLOW_PLAIN_UNITS},${FLOW_BODY_UNITS},${FLOW_PASSAGE}`;
      const walker = document.createTreeWalker(dom, NodeFilter.SHOW_TEXT);
      const stray: string[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent?.trim();
        if (!text) continue;
        const parent = node.parentElement!;
        // 풀이 공간 안내(«풀이») 같은 지면 장식은 문항 글이 아니다
        if (parent.closest("[data-writing-space]")) continue;
        if (!parent.closest(known)) stray.push(text);
      }
      expect(stray).toEqual([]);
    });

    it("지문 문단은 <p> 이고 지문 묶음의 직계 자식이다 — 글줄을 문단 단위로 읽는다", () => {
      const dom = measureDom(template);
      for (const passage of dom.querySelectorAll(FLOW_PASSAGE))
        for (const child of Array.from(passage.children))
          expect(child.tagName, passage.getAttribute("aria-label")!).toBe("P");
    });
  },
);
