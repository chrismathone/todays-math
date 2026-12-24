// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { TextbookActivity } from "@/contracts/textbookSemantic.contract";
import {
  blockWidthMm,
  paginateTextbookSections,
  studentPageMapFromPages,
} from "@/lib/textbook/layout/paginate";
import { flowMayExposeAnswer } from "@/lib/textbook/layout/pageFlow";
import { publishDepsForTeacher } from "@/lib/textbook/publish/deps.server";
import { codexRendererForPageFlow } from "@/lib/textbook/publish/codexRenderer";
import { measurementHtml } from "@/lib/textbook/render/html";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import { renderInlineHeadingHtml } from "@/lib/textbook/render/blocks/front";
import {
  TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
  TEXTBOOK_TEMPLATE_VERSION,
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

function render(
  sections: RenderSection[],
  height: number,
  enabled = true,
  headingSizes = {
    inlineHeadingHeightMm: 8,
    inlineHeadingSameStageHeightMm: 8,
  },
) {
  const measures = sections.flatMap((section) =>
    section.blocks.map((block) => ({
      blockId: block.id,
      heightMm: block.kind === "heading" ? 30 : height,
      widthMm: blockWidthMm(config, block),
      ...(block.kind === "heading" ? headingSizes : {}),
    })),
  );
  const options = {
    firstPhysicalPageIndex: 2,
    pageFlow: enabled,
  };
  return paginateTextbookSections(sections, measures, config, options);
}

describe("automatic lesson page flow", () => {
  it.each([
    ["clozeRecall", "sentenceRecall"],
    ["termRecall", "sentenceRecall"],
    ["termRecall", "clozeRecall"],
    ["errorCheck", "concepts"],
    ["errorCheck", "conceptStudy"],
    ["errorCheck", "dialogue"],
    ["errorCheck", "sentenceRecall"],
    ["concepts", "explainActivity"],
    ["conceptStudy", "conceptMap"],
    ["dialogue", "dialogueCheck"],
    ["preparation", "termRecall"],
  ] as const)(
    "keeps visible answers in %s and %s off the same face in both orders",
    (left, right) => {
      for (const [before, after] of [
        [left, right],
        [right, left],
      ] as const) {
        expect(flowMayExposeAnswer(before, after)).toBe(true);
        expect(
          render(
            [
              part("lesson", [
                ...activity("lesson", before),
                ...activity("lesson", after),
              ]),
            ],
            40,
          ).pages,
        ).toHaveLength(2);
      }
    },
  );

  it.each(["concepts", "conceptStudy", "dialogue"] as const)(
    "allows %s to precede basic confirmation in one direction",
    (concept) => {
      const sections = (a: TextbookActivity, b: TextbookActivity) => [
        part("lesson", [...activity("lesson", a), ...activity("lesson", b)]),
      ];
      expect(render(sections(concept, "basicCheck"), 40).pages).toHaveLength(1);
      expect(render(sections("basicCheck", concept), 40).pages).toHaveLength(2);
      expect(
        render(sections("errorCheck", "basicCheck"), 40).pages,
      ).toHaveLength(2);
    },
  );

  it("puts preparation above error checking only, including across lesson parts", () => {
    const sections = (before: TextbookActivity, after: TextbookActivity) => [
      part("lesson", activity("lesson", before)),
      part("lesson.part-2", activity("lesson.part-2", after)),
    ];
    const forward = sections("preparation", "errorCheck");
    expect(flowMayExposeAnswer("preparation", "errorCheck")).toBe(false);
    expect(render(forward, 60).pages[0].blocks.at(-2)).toMatchObject({
      blockId: "errorCheck-heading",
      inlineHeading: true,
    });
    expect(render(forward, 60).pages).toHaveLength(1);
    expect(render(forward, 60, false).pages).toHaveLength(2);
    expect(flowMayExposeAnswer("errorCheck", "preparation")).toBe(true);
    expect(
      render(sections("errorCheck", "preparation"), 60).pages,
    ).toHaveLength(2);
    expect(
      render(
        [
          part("lesson", [
            ...activity("lesson", "explainActivity"),
            ...activity("lesson", "preparation"),
            ...activity("lesson", "errorCheck"),
          ]),
        ],
        40,
      ).pageFlowDecisions,
    ).toEqual(["joined", "answer-visible"]);
  });

  it("bounds optional production chunks by pages and still visits every part", () => {
    vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
    try {
      const roles = [
        "workedExamples",
        "practice",
        "written",
        "review",
        "assessment",
        "basicCheck",
        "reasoning",
      ] as const;
      const exchange = textbookFixture(roles.length, 12);
      for (const [index, section] of exchange.units[0].sections.entries()) {
        const previousKey = section.sectionKey;
        section.sectionKey = index ? `lesson.part-${index + 1}` : "lesson";
        section.templateKey = "auto-lesson-part";
        section.startPolicy = "continue";
        for (const item of exchange.items)
          if (item.sectionKey === previousKey)
            item.sectionKey = section.sectionKey;
        const role = roles[index];
        for (const block of section.blocks) block.semantic = { activity: role };
        section.blocks.unshift({
          blockId: `head-${index}`,
          kind: "text",
          markdown: `### ${role}`,
          semantic: { activity: role, title: role },
        });
      }
      const plan = codexRendererForPageFlow(true).planChunks!(exchange);
      expect(plan.flat()).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(plan.length).toBeGreaterThan(1);
      expect(plan.every((group) => group.length <= 2)).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("pins each teacher's renderer and leaves the old choice ordinary", () => {
    const pilot = "7a78c5fa-832b-40f6-9f40-d078dd74ffd8";
    const colleague = "79cf22f7-2e6a-4b3d-a08e-4c816b29a53b";
    try {
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", pilot);
      const a = publishDepsForTeacher(pilot).renderer;
      const b = publishDepsForTeacher(colleague).renderer;
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "on");
      const nextB = publishDepsForTeacher(colleague).renderer;
      vi.stubEnv("TEXTBOOK_PAGE_FLOW", "off");
      expect(a.templateVersion).toBe(TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION);
      expect(b.templateVersion).toBe(TEXTBOOK_TEMPLATE_VERSION);
      expect(nextB.templateVersion).toBe(TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION);
      expect(publishDepsForTeacher(pilot).renderer.templateVersion).toBe(
        TEXTBOOK_TEMPLATE_VERSION,
      );
      expect(a.rendererVersion).toBe("injaewon.textbook.renderer.v7");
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

  it("measures both compact heading forms and uses the running page stage", () => {
    const first = part(
      "lesson",
      activity("lesson", "preparation").map((block) => ({
        ...block,
        editorialStage: "basic",
      })),
    );
    const second = (editorialStage: "basic" | "application") =>
      part(
        "lesson.part-2",
        activity("lesson.part-2", "practice").map((block) => ({
          ...block,
          editorialStage,
        })),
      );
    const model = createTextbookRenderModel(textbookFixture(), "student");
    const html = measurementHtml(
      { ...model, sections: [first, second("application")] },
      {
        assetUrl: () => "",
        qrDataUrl: () => "",
      },
      true,
    );
    expect(html).toContain("data-inline-heading-same-stage");
    expect(html).toMatch(
      /data-inline-heading-same-stage[^>]*>[^]*?<h3[^>]*>practice<\/h3>/,
    );
    const sizes = {
      inlineHeadingHeightMm: 15,
      inlineHeadingSameStageHeightMm: 8,
    };
    for (const [stage, heightMm] of [
      ["basic", 8],
      ["application", 15],
    ] as const) {
      const { pages } = render([first, second(stage)], 60, true, sizes);
      expect(
        pages[0].blocks.find(({ inlineHeading }) => inlineHeading),
      ).toMatchObject({ blockId: "practice-heading", heightMm });
    }
  });

  it("measures and places a whole activity after an activity of the same lesson across storage parts", () => {
    const sections = [
      part("s1", activity("s1", "preparation")),
      part("s1.part-2", activity("s1.part-2", "practice")),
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
      "practice-heading",
      "practice-0",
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
        ...activity("s1", "practice"),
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
    for (const [templateVersion, enabled] of [
      [TEXTBOOK_TEMPLATE_VERSION, false],
      ["injaewon.textbook.template.v1", false],
      [TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION, true],
    ] as const) {
      exchange.templateVersion = templateVersion;
      for (const draftPageFlow of [true, false]) {
        expect(textbookPageFlowForEdition(exchange, draftPageFlow)).toBe(
          enabled,
        );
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
