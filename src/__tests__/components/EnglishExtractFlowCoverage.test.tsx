/**
 * 영어 «문제 이어 싣기» — 자를 자리를 읽는 쪽(`flowMeasure.ts`)과 영어 지면 마크업(`EnglishExtractQuestion` · `ProblemHeader`)이
 * 같은 data-* 표지를 쓰는지 잰다. 영어 지면이 새 글 상자를 더하면 «어디서나 자를 수 있는 모르는 칸»이 생기므로 여기서 빨개진다.
 * (공용 지면은 영어를 import 하지 못해 표지 글자만으로 읽는다 — 그 약속이 어긋나면 글줄 한가운데서 자를 수 있다.)
 */
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { StudioProblem } from "@/components/unified/types";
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

/** 안내문 — 지문이 테두리 상자 하나에 줄마다 문단으로 든다 */
const NOTICE_PROBLEM: StudioProblem = {
  ...englishExtractSample()[0]!,
  id: "notice",
  englishExtract: {
    mode: "text",
    label: "",
    heads: [],
    question: {
      prompt: "다음 안내문의 내용과 일치하지 않는 것은?",
      points: null,
      given: "",
      passage:
        "Kite Day\nFly a kite with us!\n• When: May 5\n• Place: Hill Park\n• Fee: $3",
      notes: [],
      options: ["언덕에서 연다.", "무료이다."],
      optionHeader: null,
      figure: null,
      warnings: [],
    },
  },
};

function measureDom(template: PrintTemplate) {
  const Template = TEMPLATE_COMPONENTS[template];
  const problems = englishExtractSheetProblems([
    NOTICE_PROBLEM,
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
        // 배점을 보이고(2026-12-08 — 수학처럼 발문 끝) · 보기 번호 배치는 기본 «자동»(짧은 보기는 여러 열 — 행 단위)
        options={{
          ...DEFAULT_PRINT_OPTIONS,
          template,
          columns: 2,
          hideScores: false,
        }}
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
        '[data-english-extract-options="grid"] > [data-english-extract-option-row]',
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

    it("배점 « [N점]»은 발문 조각 안 · 여러 열 보기는 행이 한 조각이고 그 안의 칸은 따로 세지 않는다", () => {
      const dom = measureDom(template);
      const scores = [...dom.querySelectorAll("[data-english-extract-prompt]")]
        .map((prompt) => prompt.textContent ?? "")
        .filter((text) => /\[\d+(?:\.\d+)?점\]$/.test(text));
      expect(scores.length).toBeGreaterThanOrEqual(3);
      const rows = dom.querySelectorAll(
        '[data-english-extract-options="grid"] > [data-english-extract-option-row]',
      );
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.matches(FLOW_BODY_UNITS)).toBe(true);
        // 칸(li)은 조각이 아니다 — 나란한 칸을 따로 세면 글줄이 부풀어 «한 줄만 남기지 않기»가 빗나간다
        for (const cell of row.querySelectorAll("li"))
          expect(cell.matches(FLOW_BODY_UNITS)).toBe(false);
      }
    });

    it("지문의 글은 모두 <p> 안에 있고 <p> 끼리 겹치지 않는다 — 글줄을 문단 단위로 읽는다", () => {
      const dom = measureDom(template);
      expect(dom.querySelector("[data-english-notice]")).not.toBeNull();
      for (const passage of dom.querySelectorAll(FLOW_PASSAGE)) {
        const paragraphs = [...passage.querySelectorAll("p")];
        expect(paragraphs.map((p) => p.textContent).join("")).toBe(
          passage.textContent,
        );
        expect(passage.querySelector("p p")).toBeNull();
      }
    });
  },
);
