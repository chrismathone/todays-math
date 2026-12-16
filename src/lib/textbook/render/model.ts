import type {
  AssetRef,
  FigureRef,
  TextbookConfig,
  TextbookExchange,
  TextbookItem,
} from "@/contracts/textbookExchange.contract";
import type { TextbookConceptBody } from "@/contracts/textbookConcept.contract";
import type { TextbookRenderedConceptFigure } from "@/contracts/textbookConceptFormats.contract";
import type {
  TextbookDialoguePresentation,
  TextbookSemantic,
  TextbookSourceFragment,
} from "@/contracts/textbookSemantic.contract";
import {
  recallPieces,
  splitRecallMarkdown,
  splitTextbookMarkdown,
  type RecallPiece,
} from "./markdown";
import { answerCaseLayout, type AnswerPlacement } from "./answerLayout";
import { splitConceptBody } from "./conceptParts";
import { projectEditorialSection } from "./editorialProjection";
import { frozenConceptGroups } from "../conceptRows";
import { memoryRowMarkdown } from "../conceptRows";
import { recallDisplayRows, type RecallDisplayRow } from "./blocks/recall";
import { renumberSnapshotSlots } from "../snapshotSlots";
import type { TextbookLectureCheck } from "@/contracts/textbookLectureCheck.contract";
import { lectureQrPolicy, studentRenderAssets } from "../lectureChecks";

export {
  TEXTBOOK_RENDERER_VERSION,
  TEXTBOOK_TEMPLATE_VERSION,
} from "./versions";
export type TextbookVariant = "student" | "teacher" | "answers";
export type TextbookEditorialStage =
  | "opening"
  | "concept"
  | "recall"
  | "basic"
  | "practice"
  | "application"
  | "review"
  | "guide"
  | "unit"
  | "rest";
type BlockBase = {
  id: string;
  sourceBlockId: string;
  unitKey: string;
  sectionKey: string;
  editorialStage?: TextbookEditorialStage;
  startNewPage?: boolean;
  unitNumber?: number;
  semantic?: TextbookSemantic;
  progressSteps?: readonly { activity: string; label: string }[];
  relativePageIndex?: number;
  dialogueSizePt?: number;
  dialogueGapMm?: number;
  dialogueTopMm?: number;
  dialogueLesson?: { lessonKey: string; lessonTitle: string };
  dialogueGuide?: string;
  measurementMinHeightMm?: number;
  /** Pagination moves this block to the page of the row after it when that row leaves its page. */
  keepWithNext?: boolean;
  unitIntroPart?: "left" | "right" | "single";
  exampleGroupNumber?: number;
  exampleConfirmIndex?: number;
  dialogueScriptTotal?: number;
  memoryContinuationTitle?: string;
  continuedPage?: boolean;
  omitNameDate?: boolean;
  afterLecture?: boolean;
  lectureLesson?: boolean;
  sourceQuestionHeadHeightMm?: number;
  sourceQuestionPromptMinHeightMm?: number;
  sourceQuestionMainMinHeightMm?: number;
  sourceWorkLines?: number;
  sourceWorkMarginTopMm?: number;
  sourceQuestionMinHeightMm?: number;
};
export type RenderLectureCheck = Pick<
  TextbookLectureCheck,
  | "lectureId"
  | "ordinal"
  | "displayNumber"
  | "choices"
  | "choicePresentation"
  | "materials"
  | "solutionLayout"
> & {
  title: string;
  seconds: number;
  workHeightMm?: number;
  answerFigures?: TextbookLectureCheck["answerFigures"];
  teacherOverlay?: TextbookLectureCheck["teacherOverlay"];
};

/** 강의 원천과 답 자료의 식별자는 학생 렌더링 자료에 복사하지 않는다. */
function projectLecture(
  check: TextbookLectureCheck,
  variant: TextbookVariant,
): RenderLectureCheck {
  const {
    lectureId,
    ordinal,
    displayNumber,
    choices,
    choicePresentation,
    materials,
    video,
    answerFigures,
    teacherOverlay,
  } = check;
  return {
    lectureId,
    ordinal,
    displayNumber,
    choices,
    choicePresentation,
    materials,
    title: video.title,
    seconds: video.seconds,
    solutionLayout: check.solutionLayout,
    ...(!teacherOverlay && answerFigures.length
      ? {
          workHeightMm: Math.max(
            ...answerFigures.map(
              (f) => (f.sourceWidthMm * f.heightPx) / f.widthPx,
            ),
          ),
        }
      : {}),
    ...(variant === "answers" || (variant === "teacher" && !teacherOverlay)
      ? { answerFigures }
      : {}),
    ...(variant === "teacher" && teacherOverlay ? { teacherOverlay } : {}),
  };
}

export type RenderBlock = BlockBase &
  (
    | {
        kind: "unit-intro";
        title: string;
        goals: string[];
        prerequisites: string[];
      }
    | {
        kind: "heading";
        title: string;
        subtitle?: string;
        stageNumber?: string;
        lectureQrUrl?: string;
      }
    | { kind: "text"; markdown: string }
    | { kind: "image"; assetId: string; caption: string | null }
    | {
        kind: "dialogue";
        speakerId: string;
        side: "left" | "right";
        expression: string;
        portraitAssetId: string;
        mirrorPortrait: boolean;
        markdown: string;
        presentation?: TextbookDialoguePresentation;
        boardFigure?: TextbookRenderedConceptFigure;
        speakerName?: string;
      }
    | {
        kind: "concept";
        conceptKey: string;
        title: string;
        body: TextbookConceptBody;
        continuation?: boolean;
        qr: RenderQr | null;
        ordinal?: number;
      }
    | {
        kind: "recall";
        phase: "study" | "keywords" | "sentences";
        pieces: RecallPiece[];
        repetitionChecks: boolean;
        continuation?: boolean;
        lastPart?: boolean;
        answersVisible?: boolean;
        teacherAnswers?: true;
        memoryPhases?: readonly ("study" | "keywords" | "sentences")[];
        displayRows?: RecallDisplayRow[];
        rowHeightsMm?: Readonly<Record<string, number>>;
        questionRows?: {
          entryId: string;
          prompt: string;
          answer?: string;
          requiredIdeas?: { anyOf: string[] }[];
        }[];
      }
    | {
        kind: "problem";
        itemId: string;
        displayNumber: string;
        content: string;
        figures: FigureRef[];
        questionType: string | null;
        lectureCheck?: RenderLectureCheck;
        learningStage?: TextbookItem["learningStage"];
        layout: TextbookItem["layout"];
        qr: RenderQr | null;
        sourcePageLabel: string | null;
        answer?: string;
        teacherAnswer?: string;
        solution?: string | null;
        /** Answer variant only: the answer stands beside the question (see answerLayout). */
        answerPlacement?: AnswerPlacement;
        publicWorkedExample?: { answer: string; solution: string | null };
      }
  );
export interface RenderQr {
  id: string;
  url: string;
}
export interface RenderSection {
  unitKey: string;
  sectionKey: string;
  unitTitle: string;
  title: string;
  templateKey: string;
  startPolicy: "even-left" | "continue";
  editorialStage?: TextbookEditorialStage;
  blocks: RenderBlock[];
}
export interface TextbookRenderModel {
  title: string;
  editionId: string;
  config: TextbookConfig;
  variant: TextbookVariant;
  sections: RenderSection[];
  assets: AssetRef[];
}

/** Native concept pages. Their container sets its children 2.6mm apart (see contentCss). */
const NATIVE_CONCEPT_KINDS = ["concept1", "concept2", "concept3"];
/**
 * Answer variant only. The authored body of a native concept page ends with the «CHECK»
 * subheading of the questions that follow it. In the answer book those questions are taller and
 * may leave the page, so the subheading becomes a block of its own that pagination keeps with
 * them. The fragments are the manuscript's own objects in their order; nothing is rewritten.
 * Body and subheading stand 2.6mm apart either way: that is the gap of the page's container and
 * the distance pagination puts between two blocks of a concept page.
 */
function closingCheckHeading(
  semantic: TextbookSemantic | undefined,
  nextKind: string | undefined,
):
  | { body: TextbookSourceFragment[]; heading: TextbookSourceFragment }
  | undefined {
  const node = semantic?.node;
  if (
    node?.kind !== "fragments" ||
    nextKind !== "problem" ||
    !NATIVE_CONCEPT_KINDS.includes(semantic?.source?.kind ?? "")
  )
    return undefined;
  const heading = node.fragments.at(-1);
  return heading?.attributes?.className?.split(/\s+/).includes("subheading")
    ? { body: node.fragments.slice(0, -1), heading }
    : undefined;
}

/** Allowlist projection: exercise answers/solutions and teacher source data never enter student render DTOs. */
export function createTextbookRenderModel(
  exchange: TextbookExchange,
  variant: TextbookVariant,
): TextbookRenderModel {
  const items = new Map(exchange.items.map((i) => [i.itemId, i]));
  const snapshots = new Map(exchange.snapshots.map((s) => [s.snapshotId, s]));
  const concepts = new Map(
    (exchange.conceptIntegration?.concepts ?? []).map((c) => [c.conceptKey, c]),
  );
  const { skipItems, skipConcepts } = lectureQrPolicy(exchange);
  const qrs = new Map(exchange.qrTargets.map((q) => [q.qrTargetId, q]));
  const conceptQrs = new Map(
    (exchange.conceptQrTargets ?? []).map((q) => [q.conceptKey, q]),
  );
  const pages = new Map(
    exchange.pageMap.map((p) => [p.itemId, p.printedPageLabel]),
  );
  const memoryPhases = [
    ...new Set(
      exchange.units.flatMap((unit) =>
        unit.sections.flatMap((section) =>
          section.blocks.flatMap((block) =>
            block.kind === "concept-recall" &&
            ["conceptStudy", "clozeRecall", "sentenceRecall"].includes(
              block.semantic?.activity ?? "",
            )
              ? [block.phase]
              : [],
          ),
        ),
      ),
    ),
  ];
  let conceptOrdinal = 0;
  const model: TextbookRenderModel = {
    title: exchange.config.title,
    editionId: exchange.edition.editionId,
    config: exchange.config,
    variant,
    assets:
      variant === "student" ? studentRenderAssets(exchange) : exchange.assets,
    sections: exchange.units.flatMap((u) =>
      u.sections.map((s): RenderSection =>
        projectEditorialSection(
          {
            unitKey: u.unitKey,
            sectionKey: s.sectionKey,
            unitTitle: u.title,
            title: s.title,
            // Earlier quick-create drafts used "basic" for every lesson. Their frozen
            // concept provenance identifies them without rewriting the saved manuscript.
            templateKey:
              s.templateKey === "basic" &&
              s.blocks.some(
                (b) =>
                  b.kind === "concept" &&
                  concepts.get(b.conceptKey)?.mappingVersion ===
                    "quick-create.unit-triple.v1",
              )
                ? "auto-lesson"
                : s.templateKey,
            startPolicy: s.startPolicy,
            blocks: [
              ...(s.templateKey === "unit-intro"
                ? [
                    {
                      id: `generated-intro:${u.unitKey}:${s.sectionKey}`,
                      sourceBlockId: "unit-intro",
                      unitKey: u.unitKey,
                      sectionKey: s.sectionKey,
                      kind: "unit-intro" as const,
                      unitNumber: exchange.units.indexOf(u) + 1,
                      title: u.title,
                      goals: u.goals,
                      prerequisites: u.prerequisites,
                    },
                  ]
                : []),
              {
                id: `generated-heading:${u.unitKey}:${s.sectionKey}`,
                sourceBlockId: "section-heading",
                unitKey: u.unitKey,
                sectionKey: s.sectionKey,
                kind: "heading",
                unitNumber:
                  exchange.units
                    .filter((candidate) =>
                      candidate.sections.some(
                        (section) =>
                          section.templateKey === "auto-unit-intro" ||
                          section.templateKey.startsWith("auto-lesson") ||
                          section.blocks.some(
                            (block) => block.kind === "concept",
                          ),
                      ),
                    )
                    .indexOf(u) + 1,
                title: s.title,
              },
              ...s.blocks.flatMap((b): RenderBlock[] => {
                const base: BlockBase = {
                  id: b.blockId,
                  sourceBlockId: b.blockId,
                  unitKey: u.unitKey,
                  sectionKey: s.sectionKey,
                  ...(b.semantic
                    ? {
                        semantic:
                          variant !== "answers" &&
                          b.semantic.node?.kind === "conceptQuestions"
                            ? { ...b.semantic, node: undefined }
                            : b.semantic,
                      }
                    : {}),
                };
                switch (b.kind) {
                  case "text": {
                    const check =
                      variant === "answers"
                        ? closingCheckHeading(
                            b.semantic,
                            s.blocks[s.blocks.indexOf(b) + 1]?.kind,
                          )
                        : undefined;
                    if (check) {
                      // A body that is nothing but the subheading stays one block.
                      if (!check.body.length)
                        return [
                          {
                            ...base,
                            kind: "text",
                            markdown: b.markdown,
                            keepWithNext: true,
                          },
                        ];
                      // The page-end note stays with the body.
                      const semantic: TextbookSemantic = {
                        ...b.semantic!,
                        node: { kind: "fragments", fragments: [check.heading] },
                      };
                      delete semantic.sourceFooter;
                      return [
                        {
                          ...base,
                          kind: "text",
                          markdown: b.markdown,
                          semantic: {
                            ...b.semantic!,
                            node: { kind: "fragments", fragments: check.body },
                          },
                        },
                        {
                          ...base,
                          id: `${b.blockId}.subheading`,
                          kind: "text",
                          markdown: "",
                          keepWithNext: true,
                          semantic,
                        },
                      ];
                    }
                    const parts = b.semantic?.node
                      ? [b.markdown]
                      : splitTextbookMarkdown(b.markdown);
                    return parts.map((markdown, i) => ({
                      ...base,
                      id:
                        parts.length === 1
                          ? b.blockId
                          : `${b.blockId}.part-${i}`,
                      kind: "text",
                      markdown,
                      ...(b.semantic?.node?.kind === "conceptBook" &&
                      b.semantic.node.block.kind === "head"
                        ? { keepWithNext: true }
                        : {}),
                    }));
                  }
                  case "image":
                    return [
                      {
                        ...base,
                        kind: "image",
                        assetId: b.assetId,
                        caption: b.caption,
                      },
                    ];
                  case "dialogue":
                    return b.turns.map((turn, i) => ({
                      ...base,
                      ...turn,
                      id: `${b.blockId}.turn-${i}`,
                      kind: "dialogue",
                      ...(b.semantic?.source?.kind === "opening" &&
                      turn.speakerId.includes("teacher-")
                        ? { speakerName: "선생님" }
                        : {}),
                    }));
                  case "concept-recall": {
                    const teacher =
                      variant === "teacher"
                        ? { teacherAnswers: true as const }
                        : {};
                    const questionNode = b.semantic?.node;
                    if (questionNode?.kind === "conceptQuestions") {
                      return [
                        {
                          ...base,
                          ...teacher,
                          kind: "recall",
                          phase: b.phase,
                          questionRows: questionNode.questions.map(
                            ({ entryId, question }) =>
                              variant === "student"
                                ? { entryId, prompt: question.prompt }
                                : {
                                    entryId,
                                    prompt: question.prompt,
                                    answer: question.answer,
                                    requiredIdeas: question.requiredIdeas.map(
                                      (idea) => ({ anyOf: [...idea.anyOf] }),
                                    ),
                                  },
                          ),
                          answersVisible: variant === "answers",
                          pieces: [],
                          repetitionChecks: false,
                          continuation: b.semantic?.continuation,
                          lastPart: true,
                        },
                      ];
                    }
                    const phase = variant === "answers" ? "study" : b.phase;
                    const node = b.semantic?.node;
                    const rows =
                      node?.kind === "rows" || node?.kind === "concept"
                        ? node.rows
                        : null;
                    const edited =
                      rows?.every((row) => row.textFormat === "bank-blank") &&
                      rows
                        .map((row) => memoryRowMarkdown(row, b.phase))
                        .join("\n\n") !== b.markdown;
                    if (rows && !edited) {
                      const hidden =
                        variant !== "answers" && b.phase !== "study";
                      const safeNode = hidden
                        ? {
                            ...node!,
                            rows: rows.map((row) => ({ ...row, rawText: "" })),
                          }
                        : node;
                      const previous = s.blocks[s.blocks.indexOf(b) - 1];
                      return [
                        {
                          ...base,
                          ...teacher,
                          kind: "recall",
                          phase: b.phase,
                          semantic: { ...b.semantic!, node: safeNode },
                          answersVisible: variant === "answers",
                          memoryPhases,
                          displayRows: recallDisplayRows(
                            rows,
                            b.phase,
                            variant === "answers",
                            variant === "teacher",
                          ),
                          // Structured rows are validated/projected by their own format parser.
                          // TeX braces are not legacy recall delimiters.
                          pieces: [],
                          continuation:
                            b.semantic?.continuation ??
                            (previous?.kind === "concept-recall" &&
                              previous.semantic?.activity ===
                                b.semantic?.activity),
                          memoryContinuationTitle: s.title,
                          lastPart: true,
                          repetitionChecks:
                            b.phase === "study" && b.showRepetitionChecks,
                        },
                      ];
                    }
                    recallPieces(b.markdown, phase);
                    const parts = splitRecallMarkdown(b.markdown);
                    return parts.map((markdown, i) => ({
                      ...base,
                      ...teacher,
                      ...(edited
                        ? { semantic: { ...b.semantic!, node: undefined } }
                        : {}),
                      id:
                        parts.length === 1
                          ? b.blockId
                          : `${b.blockId}.part-${i}`,
                      kind: "recall",
                      phase: b.phase,
                      answersVisible: variant === "answers",
                      continuation: i > 0,
                      lastPart: i === parts.length - 1,
                      pieces: recallPieces(
                        markdown,
                        /\[\[|\{\{/.test(markdown) ? phase : "study",
                        variant === "teacher",
                      ),
                      repetitionChecks:
                        b.phase === "study" &&
                        b.showRepetitionChecks &&
                        i === parts.length - 1,
                    }));
                  }
                  case "concept": {
                    const c = concepts.get(b.conceptKey);
                    if (!c) throw new Error(`Missing concept ${b.conceptKey}`);
                    const qr = skipConcepts.has(c.conceptKey)
                      ? undefined
                      : conceptQrs.get(c.conceptKey);
                    const groups = frozenConceptGroups(c);
                    const parts = groups.length
                      ? groups.map((group) => group.body)
                      : splitConceptBody(c.body);
                    // Frozen groups are distinct concept cards. A split authored body is
                    // one concept continued over several blocks, with one printed number.
                    const bodyOrdinal = groups.length
                      ? undefined
                      : ++conceptOrdinal;
                    return parts.map((body, i) => ({
                      ...base,
                      id:
                        parts.length === 1
                          ? b.blockId
                          : `${b.blockId}.part-${i}`,
                      kind: "concept",
                      ordinal: groups.length ? ++conceptOrdinal : bodyOrdinal,
                      conceptKey: c.conceptKey,
                      title: groups[i]?.title ?? c.title,
                      body,
                      ...(groups[i]
                        ? {
                            semantic: {
                              activity: "concepts" as const,
                              node: {
                                kind: "concept" as const,
                                conceptId: groups[i].conceptId,
                                title: groups[i].title,
                                rows: groups[i].rows,
                              },
                            },
                          }
                        : {}),
                      continuation: !groups.length && i > 0,
                      qr:
                        qr && i === parts.length - 1
                          ? { id: qr.qrTargetId, url: qr.url }
                          : null,
                    }));
                  }
                  case "problem": {
                    const item = items.get(b.itemId);
                    if (!item) throw new Error(`Missing item ${b.itemId}`);
                    const snapshot = snapshots.get(item.snapshotId);
                    if (!snapshot)
                      throw new Error(`Missing snapshot ${item.snapshotId}`);
                    const payload = snapshot.payload;
                    const qr =
                      item.qrTargetId &&
                      !skipItems.has(item.itemId) &&
                      !(variant === "answers" && payload.lectureCheck)
                        ? qrs.get(item.qrTargetId)
                        : undefined;
                    // The answer book is paginated on its own: an ordinary one-column problem
                    // takes the whole row there, its answer beside the question. The student
                    // variant and the saved layout are not touched.
                    const answerCase =
                      variant === "answers"
                        ? answerCaseLayout(item.layout, b.semantic)
                        : undefined;
                    return [
                      {
                        ...base,
                        kind: "problem",
                        itemId: item.itemId,
                        displayNumber: item.displayNumber,
                        // 그림 자리 `[그림:n]` 은 은행 `figureUrls` 차례다 — 엔진 SVG 가 맨 앞인 이 배열의 차례로 옮긴다(`snapshotSlots.ts`).
                        ...(payload.lectureCheck
                          ? {
                              lectureCheck: projectLecture(
                                payload.lectureCheck,
                                variant,
                              ),
                            }
                          : {}),
                        content:
                          payload.lectureCheck?.prompt ??
                          renumberSnapshotSlots(
                            payload.content,
                            payload.figures,
                            snapshot.rawSource?.figureSvgAssetId,
                            payload.figures.map((_, index) => index),
                          ),
                        figures: payload.figures,
                        questionType: payload.questionType,
                        learningStage: item.learningStage,
                        layout: answerCase?.layout ?? item.layout,
                        ...(answerCase?.placement
                          ? { answerPlacement: answerCase.placement }
                          : {}),
                        qr: qr ? { id: qr.qrTargetId, url: qr.url } : null,
                        sourcePageLabel: pages.get(item.itemId) ?? null,
                        ...(variant === "answers"
                          ? {
                              answer: payload.answer,
                              solution: payload.solution,
                            }
                          : !payload.lectureCheck &&
                              item.learningStage === "worked-example"
                            ? {
                                publicWorkedExample: {
                                  answer: payload.answer,
                                  solution: payload.solution,
                                },
                              }
                            : variant === "teacher"
                              ? { teacherAnswer: payload.answer }
                              : {}),
                      },
                    ];
                  }
                }
              }),
            ],
          },
          [
            ...new Set(
              u.sections.flatMap((section) =>
                section.blocks.flatMap((block) =>
                  block.semantic ? [block.semantic.activity] : [],
                ),
              ),
            ),
          ],
          variant !== "answers" && exchange.config.insertLectureQr
            ? exchange.config.lectureQrBlocks
            : undefined,
        ),
      ),
    ),
  };
  const scriptTotals = new Map<string, number>();
  for (const block of model.sections.flatMap((section) => section.blocks)) {
    const source = block.semantic?.source;
    if (source?.kind === "opening" && source.scriptIndex)
      scriptTotals.set(
        source.unit,
        Math.max(scriptTotals.get(source.unit) ?? 0, source.scriptIndex),
      );
  }
  for (const block of model.sections.flatMap((section) => section.blocks)) {
    const source = block.semantic?.source;
    if (source?.kind === "opening")
      block.dialogueScriptTotal = scriptTotals.get(source.unit);
  }
  return model;
}
