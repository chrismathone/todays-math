import { describe, expect, it } from "vitest";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  quickCreateInputSchema,
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  type QuickCreateComponents,
} from "@/contracts/textbookQuickCreate.contract";
import {
  contrastRatio,
  DEFAULT_TEXTBOOK_THEME,
  defaultComponentOrder,
  moveComponent,
  normalizeComponentOrder,
  QUICK_CREATE_COMPONENT_GROUPS,
  QUICK_CREATE_FIXED_COMPONENTS,
  QUICK_CREATE_ORDER_RULES,
  TEXTBOOK_THEME_PRESETS,
  TEXTBOOK_THEME_SLOTS,
  componentOrderIssue,
  textbookThemeSchema,
  themeSlotIssue,
} from "@/contracts/textbookQuickCreateLayout.contract";

const UNIT = "11111111-1111-4111-8111-111111111111";
const base = {
  requestId: "22222222-2222-4222-8222-222222222222",
  schoolLevel: "middle" as const,
  grade: 1,
  semester: 1 as const,
  startUnitId: UNIT,
  endUnitId: UNIT,
  difficulty: "standard" as const,
  problemCountPerUnit: 8,
  includeConcepts: true,
};
const all = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, true]),
) as QuickCreateComponents;

describe("component groups", () => {
  it("cover every component exactly once, fixed ones outside the movable groups", () => {
    const movable = Object.values(QUICK_CREATE_COMPONENT_GROUPS).flat();
    const fixed = Object.values(QUICK_CREATE_FIXED_COMPONENTS).flat();
    expect(new Set([...movable, ...fixed]).size).toBe(
      movable.length + fixed.length,
    );
    expect([...movable, ...fixed].sort()).toEqual(
      Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).sort(),
    );
    expect(fixed).toEqual(["cover", "tableOfContents", "unitIntro"]);
  });

  it("start from the order the book is assembled in today", () => {
    // quickCreate.ts: the dialogue is prepended, then preparation, error check,
    // concept + recall + bank activities, then the problem stages.
    expect(QUICK_CREATE_COMPONENT_GROUPS.section).toEqual([
      "dialogue",
      "preparation",
      "errorCheck",
      "concepts",
      "termRecall",
      "conceptStudy",
      "clozeRecall",
      "sentenceRecall",
      "dialogueCheck",
      "conceptBlankTest",
      "explainActivity",
      "conceptMap",
      "basicCheck",
      "workedExamples",
      "practice",
      "reasoning",
      "review",
      "assessment",
      "written",
    ]);
    expect(QUICK_CREATE_COMPONENT_GROUPS.front).toEqual([
      "learningGuide",
      "learningPlan",
      "questionLog",
    ]);
    expect(QUICK_CREATE_COMPONENT_GROUPS.unitEnd).toEqual(["rest"]);
    expect(QUICK_CREATE_COMPONENT_GROUPS.back).toEqual([
      "conceptIndex",
      "typeIndex",
    ]);
    expect(defaultComponentOrder()).toEqual({
      front: [...QUICK_CREATE_COMPONENT_GROUPS.front],
      section: [...QUICK_CREATE_COMPONENT_GROUPS.section],
      unitEnd: [...QUICK_CREATE_COMPONENT_GROUPS.unitEnd],
      back: [...QUICK_CREATE_COMPONENT_GROUPS.back],
    });
  });

  it("block only one pair: the reading check after the concept explanation", () => {
    expect(QUICK_CREATE_ORDER_RULES).toEqual([
      {
        group: "section",
        before: "dialogue",
        after: "dialogueCheck",
        reason: expect.stringContaining("개념 설명"),
      },
    ]);
  });
});

describe("normalizeComponentOrder", () => {
  it("keeps listed keys first and adds the missing ones in their default order", () => {
    const order = normalizeComponentOrder({
      front: ["questionLog"],
      section: ["practice", "dialogue"],
      unitEnd: [],
      back: ["typeIndex"],
    });
    expect(order.front).toEqual([
      "questionLog",
      "learningGuide",
      "learningPlan",
    ]);
    expect(order.section.slice(0, 3)).toEqual([
      "practice",
      "dialogue",
      "preparation",
    ]);
    expect(order.section).toHaveLength(19);
    expect(order.back).toEqual(["typeIndex", "conceptIndex"]);
    expect(normalizeComponentOrder(undefined)).toEqual(defaultComponentOrder());
  });
});

describe("moveComponent", () => {
  const order = defaultComponentOrder();
  const enabled = RECOMMENDED_QUICK_CREATE_COMPONENTS;

  it("moves past disabled neighbours to the next shown card", () => {
    // Recommended: dialogue, concepts, conceptStudy, clozeRecall, sentenceRecall,
    // workedExamples, practice. concepts → after conceptStudy (skips hidden termRecall).
    const moved = moveComponent(order, enabled, "concepts", 1)!;
    const shown = moved.section.filter((key) => enabled[key]);
    expect(shown).toEqual([
      "dialogue",
      "conceptStudy",
      "concepts",
      "clozeRecall",
      "sentenceRecall",
      "workedExamples",
      "practice",
    ]);
    expect(moveComponent(order, enabled, "dialogue", -1)).toBeNull();
    expect(moveComponent(order, enabled, "practice", 1)).toBeNull();
  });

  it("drops a card before another card of the same group only", () => {
    const moved = moveComponent(order, enabled, "practice", {
      before: "dialogue",
    })!;
    expect(moved.section.filter((key) => enabled[key])[0]).toBe("practice");
    expect(
      moveComponent(order, enabled, "practice", { before: "learningGuide" }),
    ).toBeNull();
  });

  it("refuses a move that puts the reading check before the explanation", () => {
    const both = { ...enabled, dialogueCheck: true };
    expect(
      moveComponent(order, both, "dialogueCheck", { before: "dialogue" }),
    ).toBeNull();
    // Without the explanation the check has nothing to follow, and moves freely.
    const alone = { ...both, dialogue: false };
    expect(
      moveComponent(order, alone, "dialogueCheck", { before: "concepts" }),
    ).not.toBeNull();
  });
});

describe("componentOrderIssue", () => {
  it("names the blocked pair only when both are in the book", () => {
    const order = normalizeComponentOrder({
      front: [],
      section: ["dialogueCheck", "dialogue"],
      unitEnd: [],
      back: [],
    });
    expect(componentOrderIssue(order, all)).toMatch(/개념 설명/);
    expect(
      componentOrderIssue(order, { ...all, dialogueCheck: false }),
    ).toBeNull();
    expect(componentOrderIssue(defaultComponentOrder(), all)).toBeNull();
  });
});

describe("quick create input", () => {
  it("accepts no order and no theme, unchanged", () => {
    const parsed = quickCreateInputSchema.parse(base);
    expect(parsed).not.toHaveProperty("componentOrder");
    expect(parsed).not.toHaveProperty("theme");
  });

  it("takes an order per group", () => {
    const componentOrder = {
      front: ["questionLog", "learningGuide", "learningPlan"],
      section: [
        "practice",
        ...QUICK_CREATE_COMPONENT_GROUPS.section.filter(
          (k) => k !== "practice",
        ),
      ],
      unitEnd: ["rest"],
      back: ["typeIndex", "conceptIndex"],
    };
    expect(
      quickCreateInputSchema.parse({ ...base, componentOrder }).componentOrder,
    ).toEqual(componentOrder);
  });

  it.each([
    [
      "a fixed component",
      { front: ["cover"], section: [], unitEnd: [], back: [] },
    ],
    [
      "a component of another group",
      { front: ["practice"], section: [], unitEnd: [], back: [] },
    ],
    [
      "a repeated key",
      { front: [], section: ["practice", "practice"], unitEnd: [], back: [] },
    ],
    [
      "an unknown key",
      { front: [], section: ["video"], unitEnd: [], back: [] },
    ],
    ["a missing group", { front: [], section: [], back: [] }],
  ])("refuses %s", (_, componentOrder) => {
    expect(
      quickCreateInputSchema.safeParse({ ...base, componentOrder }).success,
    ).toBe(false);
  });

  it("refuses the reading check before the explanation when both are on", () => {
    const componentOrder = {
      front: [],
      section: ["dialogueCheck", "dialogue"],
      unitEnd: [],
      back: [],
    };
    const result = quickCreateInputSchema.safeParse({
      ...base,
      components: all,
      componentOrder,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([
      "componentOrder",
      "section",
    ]);
    expect(
      quickCreateInputSchema.safeParse({
        ...base,
        components: { ...all, dialogueCheck: false },
        componentOrder,
      }).success,
    ).toBe(true);
  });

  it("takes a theme of six colours and refuses a low-contrast one", () => {
    const theme = TEXTBOOK_THEME_PRESETS.ocean.theme;
    expect(quickCreateInputSchema.parse({ ...base, theme }).theme).toEqual(
      theme,
    );
    const low = quickCreateInputSchema.safeParse({
      ...base,
      theme: { ...theme, board: "#9fb7a8" },
    });
    expect(low.success).toBe(false);
    expect(low.error?.issues[0]?.path).toEqual(["theme", "board"]);
    expect(
      quickCreateInputSchema.safeParse({
        ...base,
        theme: { ...theme, accent: "#2f5d8a", extra: "#000000" },
      }).success,
    ).toBe(false);
    expect(
      quickCreateInputSchema.safeParse({
        ...base,
        theme: { ...theme, accent: "blue" },
      }).success,
    ).toBe(false);
  });
});

describe("theme contrast", () => {
  it("measures WCAG contrast", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("has six slots and four presets that all print readable text", () => {
    expect(TEXTBOOK_THEME_SLOTS.map((slot) => slot.key)).toEqual([
      "accent",
      "student1",
      "student2",
      "teacher",
      "board",
      "conceptBox",
    ]);
    expect(Object.keys(TEXTBOOK_THEME_PRESETS)).toEqual([
      "basic",
      "ocean",
      "sunset",
      "mono",
    ]);
    expect(TEXTBOOK_THEME_PRESETS.basic.theme).toEqual(DEFAULT_TEXTBOOK_THEME);
    for (const preset of Object.values(TEXTBOOK_THEME_PRESETS)) {
      expect(textbookThemeSchema.safeParse(preset.theme).success).toBe(true);
      for (const slot of TEXTBOOK_THEME_SLOTS)
        expect(themeSlotIssue(preset.theme, slot.key)).toBeNull();
    }
  });

  it("starts the presets from the swatches of the approved draft", () => {
    expect(TEXTBOOK_THEME_PRESETS.ocean.theme.accent).toBe("#2f5d8a");
    expect(TEXTBOOK_THEME_PRESETS.ocean.theme.student1).toBe("#fde7c8");
    expect(TEXTBOOK_THEME_PRESETS.sunset.theme.accent).toBe("#9a4b2f");
    expect(TEXTBOOK_THEME_PRESETS.sunset.theme.student1).toBe("#fbe3d4");
    expect(TEXTBOOK_THEME_PRESETS.mono.theme.accent).toBe("#333333");
    expect(TEXTBOOK_THEME_PRESETS.mono.theme.student1).toBe("#eeeeee");
  });

  it("explains a refused colour in one line, with its ratio", () => {
    const issue = themeSlotIssue(
      { ...DEFAULT_TEXTBOOK_THEME, student1: "#5a6b60" },
      "student1",
    );
    expect(issue).toMatch(/^글자와의 대비가 \d\.\d:1/);
    expect(issue).toMatch(/4\.5:1/);
    expect(
      themeSlotIssue({ ...DEFAULT_TEXTBOOK_THEME, board: "#c8d8cc" }, "board"),
    ).toMatch(/분필 글자/);
    expect(
      themeSlotIssue(
        { ...DEFAULT_TEXTBOOK_THEME, accent: "#9fd0c8" },
        "accent",
      ),
    ).toMatch(/^글자와의 대비가/);
  });
});
