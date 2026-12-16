// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { TextbookActivity } from "@/contracts/textbookSemantic.contract";
import {
  blockWidthMm,
  paginateTextbookSections,
  studentPageMapFromPages,
} from "@/lib/textbook/layout/paginate";
import { renderInlineHeadingHtml } from "@/lib/textbook/render/blocks/front";
import { codexRenderer } from "@/lib/textbook/publish/codexRenderer";
import {
  TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION,
  TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
  TEXTBOOK_TEMPLATE_VERSION,
  textbookFrontBackFlowForEdition,
  textbookPageFlowForEdition,
} from "@/lib/textbook/render/versions";
import type { RenderBlock, RenderSection } from "@/lib/textbook/render/model";
import { textbookFixture } from "../helpers/textbookFixture";

const config = textbookFixture().config;
function activity(sectionKey: string, key: TextbookActivity, count = 1) {
  const shared = { unitKey: "u1", sectionKey, semantic: { activity: key } };
  const heading: RenderBlock = {
    ...shared,
    id: `${key}-heading`,
    sourceBlockId: `${key}-heading`,
    kind: "heading",
    title: key,
    startNewPage: true,
  };
  return [
    heading,
    ...Array.from({ length: count }, (_, index): RenderBlock => ({
      ...shared,
      id: `${key}-${index}`,
      sourceBlockId: `${key}-${index}`,
      kind: "text",
      markdown: "본문",
    })),
  ];
}

function part(sectionKey: string, blocks: RenderBlock[]): RenderSection {
  return {
    unitKey: "u1",
    sectionKey,
    unitTitle: "단원",
    title: "차시",
    templateKey: "auto-lesson-part",
    startPolicy: "continue",
    blocks,
  };
}

function render(sections: RenderSection[], height: number, enabled = true) {
  const measures = sections.flatMap((section) =>
    section.blocks.map((block) => ({
      blockId: block.id,
      heightMm: block.kind === "heading" ? 30 : height,
      widthMm: blockWidthMm(config, block),
      ...(block.kind === "heading" ? { inlineHeadingHeightMm: 8 } : {}),
    })),
  );
  const options = { firstPhysicalPageIndex: 2, pageFlow: enabled };
  return paginateTextbookSections(sections, measures, config, options);
}

describe("automatic lesson page flow", () => {
  it("uses the existing renderer and template unless the process explicitly enables page flow", () => {
    try {
      for (const value of [undefined, "off", "ON"]) {
        vi.stubEnv("TEXTBOOK_PAGE_FLOW", value);
        expect(codexRenderer.templateVersion).toBe(TEXTBOOK_TEMPLATE_VERSION);
      }
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
      expect(codexRenderer.rendererVersion).toBe(
        "injaewon.textbook.renderer.v5",
      );
      expect(codexRenderer.templateVersion).not.toBe(TEXTBOOK_TEMPLATE_VERSION);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("shows the compact section's stage only when it differs from the running stage", () => {
    const block = {
      ...activity("s1", "errorCheck")[0],
      editorialStage: "application" as const,
    };
    if (block.kind !== "heading") throw new Error("Expected a heading");
    expect(renderInlineHeadingHtml(block, "basic")).toContain(
      'data-inline-stage="application"',
    );
    expect(renderInlineHeadingHtml(block, "application")).not.toContain(
      "data-inline-stage",
    );
  });

  it("measures and places a whole activity after an activity of the same lesson across storage parts", () => {
    const sections = [
      part("s1", activity("s1", "preparation")),
      part("s1.part-2", activity("s1.part-2", "errorCheck")),
    ];
    const enabled = render(sections, 70);
    expect(enabled.pages).toHaveLength(1);
    expect(enabled.pages[0]).toMatchObject({
      sectionKey: "s1",
      physicalPageIndex: 2,
    });
    expect(enabled.pages[0].blocks.map(({ blockId }) => blockId)).toEqual([
      "preparation-heading",
      "preparation-0",
      "errorCheck-heading",
      "errorCheck-0",
    ]);
    expect(enabled.pages[0].blocks[2]).toMatchObject({
      inlineHeading: true,
      heightMm: 8,
    });
    expect(render(sections, 70, false).pages).toHaveLength(2);
  });

  it("leaves the next activity intact when even its compact form will not fit", () => {
    const sections = [
      part("s1", [
        ...activity("s1", "preparation"),
        ...activity("s1", "errorCheck", 2),
      ]),
    ];
    const result = render(sections, 100);
    expect(result.pages).toHaveLength(2);
    expect(result.pages[0].blocks).toHaveLength(2);
    expect(result.pages[1].blocks[0]).toMatchObject({
      blockId: "errorCheck-heading",
      heightMm: 30,
    });
  });

  it("never puts the same lesson's study material on its closed-book activity's page", () => {
    const sections = [
      part("s1", [
        ...activity("s1", "conceptStudy"),
        ...activity("s1", "preparation"),
        ...activity("s1", "sentenceRecall"),
      ]),
    ];
    const result = render(sections, 42);
    expect(result.pages).toHaveLength(2);
    expect(
      result.pages[0].blocks.some(
        ({ blockId }) => blockId === "sentenceRecall-heading",
      ),
    ).toBe(false);
  });

  it("gives an assessment its own page when the preceding page has its lesson's answers", () => {
    const sections = [
      part("s1", [
        ...activity("s1", "concepts"),
        ...activity("s1", "assessment"),
      ]),
    ];
    const result = render(sections, 45);
    expect(result.pages).toHaveLength(2);
    expect(result.pageFlowDecisions).toEqual(["answer-visible"]);
  });

  it("never joins two different lessons or the dedicated blank page", () => {
    const sections = [
      part("s1", activity("s1", "preparation")),
      part("s2", activity("s2", "errorCheck")),
      part("s2.part-2", activity("s2.part-2", "conceptBlankTest")),
    ];
    expect(render(sections, 45).pages).toHaveLength(3);
  });
});

describe("automatic front matter and index pairs", () => {
  it("preserves each published template's own layout regardless of the current switch", () => {
    const exchange = textbookFixture();
    exchange.edition.status = "published";
    for (const [templateVersion, lesson, pairs] of [
      [TEXTBOOK_TEMPLATE_VERSION, false, false],
      [TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION, true, false],
      [TEXTBOOK_FRONT_BACK_FLOW_TEMPLATE_VERSION, true, true],
    ] as const) {
      exchange.templateVersion = templateVersion;
      try {
        for (const flag of ["on", "off"]) {
          vi.stubEnv("TEXTBOOK_PAGE_FLOW", flag);
          expect(textbookPageFlowForEdition(exchange)).toBe(lesson);
          expect(textbookFrontBackFlowForEdition(exchange)).toBe(pairs);
        }
      } finally {
        vi.unstubAllEnvs();
      }
    }
  });

  const pairCases = [
    {
      left: "learningGuide",
      right: "learningPlan",
      unit: "front-matter",
      leftTemplate: "auto-learning-guide",
      rightTemplate: "auto-learning-plan",
    },
    {
      left: "conceptIndex",
      right: "typeIndex",
      unit: "indexes",
      leftTemplate: "auto-concept-index",
      rightTemplate: "auto-type-index",
    },
  ] as const;

  it.each(pairCases)(
    "joins only the complete $left → $right pair in order",
    ({ left, right, unit, leftTemplate, rightTemplate }) => {
      function role(
        key: string,
        kind: TextbookActivity,
        templateKey: string,
        count = 1,
      ): RenderSection {
        return {
          ...part(key, activity(key, kind, count)),
          unitKey: unit,
          templateKey,
          blocks: activity(key, kind, count).map((block) => ({
            ...block,
            unitKey: unit,
          })),
        };
      }
      const first = role("one", left, leftTemplate);
      const second = role("two", right, rightTemplate);
      const joined = render([first, second], 65);
      expect(joined.pages).toHaveLength(1);
      expect(joined.pages[0]).toMatchObject({
        sectionKey: "one",
        physicalPageIndex: 2,
      });
      expect(joined.pages[0].blocks[2]).toMatchObject({
        blockId: `${right}-heading`,
        inlineHeading: true,
      });
      expect(
        studentPageMapFromPages([first, second], joined.pages, config),
      ).toEqual([]);
      const firstWithTeacherText = {
        ...first,
        blocks: first.blocks.map((block, index) =>
          index === 0 ? block : { ...block, semantic: undefined },
        ),
      };
      expect(render([firstWithTeacherText, second], 65).pages).toHaveLength(1);
      expect(render([first, second], 65, false).pages).toHaveLength(2);
      expect(render([second, first], 65).pages).toHaveLength(2);
      for (const alone of [first, second]) {
        const pages = render([alone], 65).pages;
        expect(pages).toHaveLength(1);
        expect(pages[0].blocks[0].inlineHeading).toBeUndefined();
      }
      const fence = role("fence", "questionLog", "auto-question-log");
      expect(render([first, fence, second], 65).pages).toHaveLength(3);
      const overflow = render(
        [first, role("two", right, rightTemplate, 2)],
        95,
      );
      expect(overflow.pages).toHaveLength(2);
      expect(overflow.pages[0].blocks).toHaveLength(2);
      expect(overflow.pages[1].blocks[0]).toMatchObject({
        blockId: `${right}-heading`,
        heightMm: 30,
      });
    },
  );
});
