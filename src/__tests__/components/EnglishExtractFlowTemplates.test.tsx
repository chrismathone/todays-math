/**
 * 영어 «문제 이어 싣기» — 여섯 템플릿 모두 같은 문항을 조각마다 감싸 그린다(2026-12-08).
 * 몫(`itemPieces`)이 없는 항목은 지금까지와 똑같이 감싸지 않고, 측정 틀(`measure`)은 몫을 받지 않는다.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "@/components/english/print/englishPrintRenderer";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import { TEMPLATE_COMPONENTS } from "@/components/unified/print/templateComponents";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type FlowPiece,
  type PrintTemplate,
} from "@/components/unified/print/types";
import { englishExtractSample } from "../fixtures/englishExtractSheet";

function render(
  template: PrintTemplate,
  pieces: (FlowPiece | undefined)[] | undefined,
  extra: { columns?: 1 | 2; splitIndex?: number; measure?: boolean } = {},
) {
  const Template = TEMPLATE_COMPONENTS[template];
  const problems = englishExtractSheetProblems(englishExtractSample());
  // 2번 문항(지면 번호 2)을 두 조각으로: 왼쪽 단 아래 · 오른쪽 단 위
  const list = [problems[0], problems[1], problems[1]].map((problem) => ({
    id: problem.id,
    number: problem.id === problems[1].id ? 2 : 1,
    variant: { ...problem, topic: "" },
  }));
  return renderToStaticMarkup(
    <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
      <Template
        page={1}
        totalPages={1}
        startingNumber={1}
        columns={extra.columns ?? 2}
        meta={{ ...DEFAULT_PRINT_META, subject: "영어", title: "English" }}
        options={{
          ...DEFAULT_PRINT_OPTIONS,
          template,
          columns: extra.columns ?? 2,
        }}
        problems={list}
        splitIndex={extra.splitIndex ?? 2}
        itemWhitespace={[16, 0, 40]}
        itemPieces={pieces}
        measure={extra.measure ? { columnWidthPx: 340 } : undefined}
      />
    </EnglishPrintRendererProvider>,
  );
}

const PIECES: (FlowPiece | undefined)[] = [
  undefined,
  { from: 0, to: 210, scale: 1 },
  { from: 210, to: 330, scale: 1 },
];
const count = (html: string, text: string) => html.split(text).length - 1;

describe.each(Object.keys(TEMPLATE_COMPONENTS) as PrintTemplate[])(
  "%s — 문제 이어 싣기 조각",
  (template) => {
    it("몫이 있는 둘만 창으로 감싼다 — 앞 조각은 아래를 자르고 뒷 조각은 끌어올린다", () => {
      const html = render(template, PIECES);
      expect(count(html, "data-flow-piece")).toBe(2);
      expect(html).toContain("height:210px;overflow:hidden");
      expect(html).toContain("height:120px;overflow:hidden");
      expect(html).toContain("margin-top:-210px");
      // 번호는 조각마다 문항 안에 있지만 뒷 조각은 위가 가려진다 — 같은 문항의 글이 두 번 그려진다
      const label = englishExtractSample()[1].englishExtract!.label;
      expect(count(html, `data-english-extract-question="${label}"`)).toBe(2);
      expect(html).toContain('aria-hidden="true"');
    });

    it("몫이 없으면 지금과 똑같다 — 감싸지 않는다", () => {
      expect(count(render(template, undefined), "data-flow-piece")).toBe(0);
      expect(
        count(
          render(template, [undefined, undefined, undefined]),
          "data-flow-piece",
        ),
      ).toBe(0);
    });

    it("측정 틀은 몫을 받지 않는다 — 문항 전체를 잰다", () => {
      const html = render(template, undefined, { measure: true, columns: 1 });
      expect(count(html, "data-flow-piece")).toBe(0);
      expect(count(html, "data-measure-idx")).toBe(3);
    });

    it("1단에서도 같다", () => {
      const html = render(template, PIECES, { columns: 1, splitIndex: 3 });
      expect(count(html, "data-flow-piece")).toBe(2);
    });
  },
);
