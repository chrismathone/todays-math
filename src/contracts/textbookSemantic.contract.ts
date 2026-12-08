import { z } from "zod";
import {
  textbookBookBlockSchema,
  textbookLectureBlockSchema,
  textbookRenderedConceptFigureSchema,
} from "./textbookConceptFormats.contract";
import {
  textbookIdSchema,
  textbookKeySchema,
  textbookTextSchema,
  textbookHashSchema,
} from "./textbookPrimitives.contract";

/** Independent activities. This vocabulary is shared by the request, manuscript and renderer. */
export const TEXTBOOK_ACTIVITIES = [
  "unitIntro",
  "dialogue",
  "concepts",
  "termRecall",
  "clozeRecall",
  "sentenceRecall",
  "practice",
  "workedExamples",
  "review",
  "assessment",
  "written",
  "rest",
  "cover",
  "learningGuide",
  "learningPlan",
  "questionLog",
  "preparation",
  "errorCheck",
  "tableOfContents",
  "dialogueCheck",
  "conceptStudy",
  "conceptBlankTest",
  "basicCheck",
  "explainActivity",
  "conceptMap",
  "reasoning",
  "conceptIndex",
  "typeIndex",
] as const;
export const textbookActivitySchema = z.enum(TEXTBOOK_ACTIVITIES);

export const textbookDialoguePresentationSchema = z.strictObject({
  kind: z.enum(["speech", "board"]),
  lessonKey: z.string().min(1).max(120),
  lessonTitle: z.string().min(1).max(200),
});

export const textbookSemanticRowSchema = z.strictObject({
  rowKey: textbookKeySchema,
  label: z.string().max(200),
  /** Canonical source text; delimiters are interpreted only by the display adapter. */
  rawText: textbookTextSchema,
  textFormat: z.enum(["markdown", "bank-blank", "v15-tex"]).optional(),
});
export const textbookSemanticSourceSchema = z.strictObject({
  unit: z.string().min(1).max(200),
  page: z.number().int().positive().max(10_000),
  kind: z.string().min(1).max(100),
  tone: z.enum(["forest", "tree"]).optional(),
  sectionName: z.string().max(200).optional(),
  path: z.string().min(1).max(500),
  scriptIndex: z.number().int().nonnegative().optional(),
  blockIndex: z.number().int().nonnegative().optional(),
  questionId: z.string().min(1).max(200).optional(),
});
const referenceEntrySchema = z.strictObject({
  key: textbookKeySchema,
  label: z.string().min(1).max(500),
  targetSectionKey: textbookKeySchema.optional(),
  targetUnitKey: textbookKeySchema.optional(),
  targetItemId: textbookIdSchema.optional(),
  targetConceptId: textbookKeySchema.optional(),
  pageLabel: z.string().max(40).optional(),
});
export type TextbookSourceFragment = {
  tag:
    | "div"
    | "section"
    | "span"
    | "p"
    | "h2"
    | "h3"
    | "h4"
    | "strong"
    | "em"
    | "ul"
    | "ol"
    | "li"
    | "table"
    | "thead"
    | "tbody"
    | "tr"
    | "th"
    | "td"
    | "br"
    | "img";
  attributes?: {
    className?: string;
    colSpan?: number;
    rowSpan?: number;
    assetId?: string;
    alt?: string;
  };
  rawText?: string;
  children?: TextbookSourceFragment[];
};
/** Source layout is a bounded allowlist tree, never executable HTML or arbitrary attributes. */
export const textbookSourceFragmentSchema: z.ZodType<TextbookSourceFragment> =
  z.lazy(() =>
    z
      .strictObject({
        tag: z.enum([
          "div",
          "section",
          "span",
          "p",
          "h2",
          "h3",
          "h4",
          "strong",
          "em",
          "ul",
          "ol",
          "li",
          "table",
          "thead",
          "tbody",
          "tr",
          "th",
          "td",
          "br",
          "img",
        ]),
        attributes: z
          .strictObject({
            className: z
              .string()
              .max(500)
              .regex(/^[A-Za-z0-9 _-]*$/)
              .optional(),
            colSpan: z.number().int().min(1).max(20).optional(),
            rowSpan: z.number().int().min(1).max(100).optional(),
            assetId: textbookIdSchema.optional(),
            alt: z.string().max(500).optional(),
          })
          .optional(),
        rawText: textbookTextSchema.optional(),
        children: z.array(textbookSourceFragmentSchema).max(500).optional(),
      })
      .superRefine((fragment, ctx) => {
        if (fragment.tag === "img" && !fragment.attributes?.assetId)
          ctx.addIssue({
            code: "custom",
            path: ["attributes", "assetId"],
            message: "그림은 고정 자산 ID가 필요합니다.",
          });
        if (
          fragment.tag !== "img" &&
          (fragment.attributes?.assetId || fragment.attributes?.alt)
        )
          ctx.addIssue({
            code: "custom",
            path: ["attributes"],
            message: "그림 속성은 img 노드에만 허용됩니다.",
          });
        if (
          fragment.tag === "img" &&
          (fragment.rawText || fragment.children?.length)
        )
          ctx.addIssue({
            code: "custom",
            message: "그림 노드는 본문이나 자식 노드를 갖지 않습니다.",
          });
      }),
  );
export const textbookSemanticNodeSchema = z.discriminatedUnion("kind", [
  z
    .strictObject({
      kind: z.literal("lecture"),
      block: textbookLectureBlockSchema,
      figure: textbookRenderedConceptFigureSchema.optional(),
      lessonStart: z.boolean(),
      speaker: z
        .strictObject({
          name: z.string().min(1).max(100),
          speakerId: textbookIdSchema,
          portraitAssetId: textbookIdSchema,
          continued: z.boolean(),
        })
        .optional(),
    })
    .refine(({ block, speaker }) => (block.kind === "say") === !!speaker, {
      path: ["speaker"],
      message: "강의에서 말하는 블록에는 등장인물 자산이 필요합니다.",
    })
    .refine(
      ({ block, figure }) =>
        !figure || (block.kind === "board" && block.figure === figure.id),
      {
        path: ["figure"],
        message: "강의 판서가 가리키는 그림을 넣으세요.",
      },
    ),
  z
    .strictObject({
      kind: z.literal("conceptBook"),
      block: textbookBookBlockSchema,
      figure: textbookRenderedConceptFigureSchema.optional(),
    })
    .refine(
      ({ block, figure }) =>
        !figure || (block.kind === "figure" && block.ref === figure.id),
      {
        path: ["figure"],
        message: "개념서 블록이 가리키는 그림을 넣으세요.",
      },
    ),
  z.strictObject({
    kind: z.literal("conceptQuestions"),
    version: z.literal(1),
    questions: z
      .array(
        z.strictObject({
          entryId: textbookKeySchema,
          // Frozen v1 vocabulary belongs to textbooks, independent of live bank schemas.
          question: z.strictObject({
            prompt: textbookTextSchema,
            answer: textbookTextSchema,
            requiredIdeas: z
              .array(
                z.strictObject({
                  anyOf: z.array(textbookTextSchema).min(1).max(8),
                }),
              )
              .min(1)
              .max(6),
          }),
        }),
      )
      .min(1)
      .max(2),
  }),
  z.strictObject({
    kind: z.literal("writing"),
    prompts: z.array(textbookTextSchema).min(1).max(100),
    lines: z.number().int().min(1).max(30),
  }),
  z.strictObject({
    kind: z.literal("board"),
    title: z.string().max(200),
    tex: textbookTextSchema,
    note: textbookTextSchema.optional(),
  }),
  z.strictObject({
    kind: z.literal("concept"),
    conceptId: textbookKeySchema,
    title: z.string().max(200),
    rows: z.array(textbookSemanticRowSchema).min(1).max(200),
  }),
  z.strictObject({
    kind: z.literal("rows"),
    rows: z.array(textbookSemanticRowSchema).min(1).max(200),
    groupKey: textbookKeySchema.optional(),
  }),
  z.strictObject({
    kind: z.literal("exampleGroup"),
    groupId: textbookKeySchema,
    title: z.string().max(200),
    strategy: textbookTextSchema,
    strategyKind: z.literal("captured-solution").optional(),
    exampleItemId: textbookIdSchema,
    confirmItemIds: z.array(textbookIdSchema).min(1).max(20),
  }),
  z.strictObject({
    kind: z.literal("referencePage"),
    referenceKind: z.string().min(1).max(100),
    sourcePage: z.number().int().positive().max(10_000),
  }),
  z.strictObject({
    kind: z.literal("unitIntro"),
    keyPhrase: z.string().max(200).optional(),
    provenance: z
      .strictObject({
        origin: z.literal("bank-derived"),
        sourceHash: textbookHashSchema,
        sourceConceptIds: z.array(textbookKeySchema).max(1657),
        sourceHashes: z.array(textbookHashSchema).max(360),
        editor: z.string().max(200),
        reviewer: z.string().max(200),
        status: z.literal("AI 검수"),
        humanReview: z.literal(false),
      })
      .optional(),
    question: textbookTextSchema,
    explanation: textbookTextSchema,
    goals: z.array(textbookTextSchema).max(100),
    path: z.array(textbookTextSchema).max(100),
    check: z.array(textbookTextSchema).max(100),
    dateLabel: z.string().max(200).optional(),
  }),
  z.strictObject({
    kind: z.literal("references"),
    entries: z.array(referenceEntrySchema).max(5000),
  }),
  z.strictObject({
    kind: z.literal("fragments"),
    fragments: z.array(textbookSourceFragmentSchema).min(1).max(500),
  }),
]);

/** Every persisted field is optional: parsing an old edition must not change its manifest hash. */
export const textbookSemanticSchema = z
  .strictObject({
    activity: textbookActivitySchema,
    source: textbookSemanticSourceSchema.optional(),
    title: z.string().max(200).optional(),
    subtitle: z.string().max(500).optional(),
    continuation: z.boolean().optional(),
    /** Original source's fixed instruction/footer tree; absence stays absent in old editions. */
    sourceFooter: z
      .array(textbookSourceFragmentSchema)
      .min(1)
      .max(50)
      .optional(),
    /** Native question heading children, preserved separately from its immutable prompt. */
    sourceQuestionHeader: z
      .array(textbookSourceFragmentSchema)
      .min(1)
      .max(30)
      .optional(),
    node: textbookSemanticNodeSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (
      value.node?.kind !== "fragments" &&
      !value.sourceFooter &&
      !value.sourceQuestionHeader
    )
      return;
    let count = 0;
    const walk = (nodes: TextbookSourceFragment[], depth: number): boolean => {
      if (depth > 20) return false;
      for (const node of nodes) {
        if (
          ++count > 3000 ||
          (node.children && !walk(node.children, depth + 1))
        )
          return false;
      }
      return true;
    };
    const fragments = [
      ...(value.node?.kind === "fragments" ? value.node.fragments : []),
      ...(value.sourceFooter ?? []),
      ...(value.sourceQuestionHeader ?? []),
    ];
    if (!walk(fragments, 1))
      ctx.addIssue({
        code: "custom",
        path: ["node", "fragments"],
        message: "원본 구조의 깊이 또는 노드 수가 상한을 넘습니다.",
      });
  });
export type TextbookActivity = z.infer<typeof textbookActivitySchema>;
export type TextbookDialoguePresentation = z.infer<
  typeof textbookDialoguePresentationSchema
>;
export type TextbookSemantic = z.infer<typeof textbookSemanticSchema>;
export type TextbookSemanticRow = z.infer<typeof textbookSemanticRowSchema>;
