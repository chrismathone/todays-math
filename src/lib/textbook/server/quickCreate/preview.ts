import "server-only";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { TextbookConcept } from "@/contracts/textbookConcept.contract";
import {
  textbookAssetSchema,
  textbookConfigSchema,
  type AssetRef,
  type ManuscriptBlock,
  type TextbookExchange,
} from "@/contracts/textbookExchange.contract";
import {
  effectiveQuickCreateComponents,
  quickCreateInputSchema,
  quickCreateScopeSchema,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  quickCreatePreviewSchema,
  type QuickCreatePreview,
} from "@/contracts/textbookQuickCreatePreview.contract";
import {
  textbookCanonicalizationVersion,
  textbookVersion,
} from "@/contracts/textbookPrimitives.contract";
import { readImageDimensions } from "@/lib/printImageDimensions";
import { sectionTitleTex } from "@/lib/concept-blank/sections";
import type { TextbookActor } from "../../access";
import { resolveTextbookCast, textbookDialogueSeat } from "../../characters";
import { conceptScriptForCast } from "../../conceptScripts";
import { coreConceptsForSection } from "../../coreConceptBank";
import { sha256 } from "../../hash.server";
import { planRestStories } from "../../restStories";
import type { FrozenAsset } from "../../snapshotFromProblem";
import { DRAFT_RENDERER_VERSION, DRAFT_TEMPLATE_VERSION } from "../books";
import type { OutlineUnitMeta } from "../editions";
import { academyConfigEntry } from "../../academy";
import { actorTextbookAcademy } from "../academy";
import { invalid } from "../errors";
import { assetPackagePath } from "../exchange";
import { scopedUnits } from "../quickCreate";
import { quickCreateLectures } from "../lectureChecks";
import type { TextbookDb, TextbookSql } from "../sql";
import { orderFrontMatter, orderLessonBlocks } from "./componentOrder";
import { appendConceptAndRecall, wantsConceptFamily } from "./conceptRecall";
import {
  DEFAULT_QUICK_CREATE_CAST,
  defaultTitleOf,
  displayCodeOf,
  keyOf,
  type ItemPlan,
  type QuickCreateAssembly,
  type QuickCreateDependencies,
  type QuickCreateVisuals,
  type SectionPlan,
  type UnitRow,
} from "./context";
import { prependDialogue } from "./dialogue";
import { appendErrorCheck } from "./errorCheck";
import { appendFrontMatter } from "./frontMatter";
import { appendIndexes } from "./indexes";
import { splitLargeAutomaticLesson } from "./lessonSections";
import {
  quickCreateLectureQrBlocks,
  quickCreateLectureQrSource,
} from "./lectureQrs";
import { appendPreparation } from "./preparation";
import {
  appendProblemStages,
  enabledProblemStages,
  automaticItemLayout,
  placeLectureChecks,
} from "./problemStages";
import { appendRest } from "./rest";
import { appendUnitIntro } from "./unitIntro";

/** A bundled PNG the page shows by its public path: hashed and measured, never stored. */
async function bundledImage(
  src: string,
): Promise<{ ref: AssetRef; url: string }> {
  let bytes: Buffer;
  try {
    bytes = await readFile(
      path.join(process.cwd(), "public", src.replace(/^\//, "")),
    );
  } catch {
    throw invalid("교재 기본 그림을 읽을 수 없습니다.");
  }
  const dimensions = readImageDimensions(bytes);
  const assetId = sha256(new Uint8Array(bytes));
  return {
    url: src,
    ref: textbookAssetSchema.parse({
      assetId,
      packagePath: assetPackagePath(assetId, "image/png"),
      sha256: assetId,
      mimeType: "image/png",
      widthPx: dimensions?.width ?? null,
      heightPx: dimensions?.height ?? null,
    }),
  };
}
const dataUrl = (asset: FrozenAsset) =>
  `data:${asset.mimeType};base64,${Buffer.from(asset.bytes).toString("base64")}`;

/**
 * The visuals the creation path freezes into the edition, read without writing: the chosen cast
 * speaks the prepared script from its seats, and the chapter's rest story keeps its illustration.
 */
async function previewVisuals(
  input: ReturnType<typeof quickCreateInputSchema.parse>,
  units: readonly UnitRow[],
  urls: Map<string, { ref: AssetRef; url: string }>,
): Promise<QuickCreateVisuals> {
  let cast;
  try {
    cast = resolveTextbookCast(input.cast ?? DEFAULT_QUICK_CREATE_CAST);
  } catch {
    throw invalid("교재 등장인물 선택이 올바르지 않습니다.");
  }
  const portraits = new Map<string, string>();
  for (const character of Object.values(cast)) {
    const image = await bundledImage(character.src);
    urls.set(image.ref.assetId, image);
    portraits.set(character.id, image.ref.assetId);
  }
  const plan = planRestStories({
    grade: units[0]!.grade,
    semester: input.semester,
    units,
  });
  const stories = new Map<
    string,
    {
      story: NonNullable<(typeof plan.assignments)[number]["story"]>;
      imageAssetId: string;
    }
  >();
  for (const entry of plan.assignments)
    if (entry.story) {
      const image = await bundledImage(entry.story.imageSrc);
      urls.set(image.ref.assetId, image);
      stories.set(entry.chapter, {
        story: entry.story,
        imageAssetId: image.ref.assetId,
      });
    }
  return {
    assetIds: [...urls.keys()],
    async dialogueForSection(sectionKey) {
      const script = await conceptScriptForCast(sectionKey, {
        student1: cast.student1.name,
        student2: cast.student2.name,
      });
      if (!script)
        throw invalid("선택한 소단원의 개념 대화를 찾을 수 없습니다.");
      return script.dialogue.map((turn) => {
        const character = cast[turn.role];
        return {
          speakerId: `tb-portrait-${character.id}`,
          portraitAssetId: portraits.get(character.id)!,
          ...textbookDialogueSeat(turn.role),
          expression: turn.expression,
          markdown: turn.markdown,
          ...(turn.presentation ? { presentation: turn.presentation } : {}),
        };
      });
    },
    restForUnit(unit) {
      const selected = stories.get(unit.chapter);
      return selected
        ? {
            title: selected.story.title,
            markdown: selected.story.markdown,
            reflectionQuestions: selected.story.reflectionQuestions,
            imageAssetId: selected.imageAssetId,
          }
        : null;
    },
  };
}

/**
 * 구성 확인의 크게 보기 — 범위의 첫 소단원 하나를 만들기와 같은 단계 함수로 조립한다(마른 실행).
 * 쓰지 않는다: 교재 · 판본 · 영수증 · 자산 · 굳힌 개념 · 문항 사본 어느 것도. 읽는 것은 단원 · 문항뿐이다.
 * 책 앞 · 단원 도입 · 단원 끝 · 책 뒤도 그 소단원 하나를 범위로 만든다 — 구성 카드 하나하나를 크게 보이려고.
 */
/**
 * Whether this dry run drew the chosen concept format. It assembles the dialogue only; the
 * `textbook-formats` lane adds `conceptFormat` (lecture · book) to the request, and until this
 * preview builds those manuscripts the screen draws today's one under «새 원고 준비 중».
 */
export function previewConceptFormatReady(raw: unknown): boolean {
  const format = (raw as { conceptFormat?: unknown } | null)?.conceptFormat;
  return format === undefined || format === "dialogue";
}

export async function previewQuickCreateLesson(
  sql: TextbookSql,
  actor: TextbookActor,
  raw: QuickCreateInput,
  deps: QuickCreateDependencies,
): Promise<QuickCreatePreview> {
  const input = quickCreateInputSchema.parse(raw);
  const components = effectiveQuickCreateComponents(input);
  const scope = quickCreateScopeSchema.parse({
    schoolLevel: input.schoolLevel,
    grade: input.grade,
    semester: input.semester,
  });
  const catalog = await scopedUnits(sql, scope);
  const start = catalog.findIndex((unit) => unit.id === input.startUnitId);
  const end = catalog.findIndex((unit) => unit.id === input.endUnitId);
  if (start < 0 || end < 0 || start > end)
    throw invalid("시작·끝 단원은 선택한 학년과 학기에 속해야 합니다.");
  const first = catalog[start]!;
  const { lectures, warnings } = await quickCreateLectures(
    sql,
    [first.id],
    deps.loadFigure,
    false,
    actor.id,
  );
  // The first lesson's chapter, as far as the range reaches: the unit opening names its sections.
  const units = catalog
    .slice(start, end + 1)
    .filter((unit) => unit.chapter === first.chapter);
  const urls = new Map<string, { ref: AssetRef; url: string }>();
  const visuals =
    components.dialogue || components.rest
      ? await previewVisuals(input, units, urls)
      : undefined;
  const sections: SectionPlan[] = [],
    items: ItemPlan[] = [],
    concepts: TextbookConcept[] = [],
    outline: OutlineUnitMeta[] = [];
  const assets = new Map<
    string,
    { asset: FrozenAsset; kind: "figure" | "portrait" }
  >();
  const stages = enabledProblemStages(components);
  const ctx: QuickCreateAssembly = {
    tx: sql,
    actor,
    input,
    components,
    deps,
    units,
    visuals,
    stages,
    now: (deps.now?.() ?? new Date()).toISOString(),
    sections,
    items,
    concepts,
    assets,
    outline,
    warnings,
    chapter: "",
    unitKey: "",
    addSection: (
      title: string,
      templateKey: string,
      blocks: ManuscriptBlock[],
    ) => {
      const section: SectionPlan = {
        id: randomUUID(),
        unitKey: ctx.unitKey,
        sectionKey: `s-${randomUUID()}`,
        title,
        templateKey,
        startPolicy: "continue",
        blocks,
      };
      sections.push(section);
      return section;
    },
  };
  appendFrontMatter(ctx);
  orderFrontMatter(ctx);
  ctx.chapter = first.chapter;
  ctx.unitKey = `u-${first.id}`;
  outline.push({
    unitKey: ctx.unitKey,
    title: first.chapter,
    sourceUnitIds: units.map((unit) => unit.id),
    prerequisites: [],
    goals: units.map((unit) => sectionTitleTex(unit.section)),
    conceptLectureRefs: [],
  });
  appendUnitIntro(ctx);
  const lesson = {
    unit: first,
    section: ctx.addSection(first.section, "auto-lesson", []),
    entries: [...coreConceptsForSection(keyOf(first))],
  };
  let lectureQrBlocks: Record<string, string[]> | undefined;
  if (
    wantsConceptFamily(components) ||
    components.dialogue ||
    components.preparation ||
    components.errorCheck ||
    lectures.has(first.id) ||
    stages.length
  ) {
    appendPreparation(ctx, lesson);
    appendErrorCheck(ctx, lesson);
    await appendConceptAndRecall(ctx, lesson);
    await prependDialogue(ctx, lesson);
    await appendProblemStages(ctx, lesson);
    orderLessonBlocks(ctx, lesson.section);
    placeLectureChecks(ctx, lesson, lectures.get(first.id));
    const qrSource = quickCreateLectureQrSource(ctx, lesson);
    if (qrSource)
      lectureQrBlocks = await quickCreateLectureQrBlocks(sql, [qrSource]);
    splitLargeAutomaticLesson(ctx, lesson.section);
    if (!lesson.section.blocks.length)
      sections.splice(sections.indexOf(lesson.section), 1);
  }
  appendRest(ctx);
  await appendIndexes(ctx);

  for (const [id, entry] of assets)
    if (!urls.has(id))
      urls.set(id, {
        url: dataUrl(entry.asset),
        ref: textbookAssetSchema.parse({
          assetId: id,
          packagePath: assetPackagePath(id, entry.asset.mimeType),
          sha256: sha256(entry.asset.bytes),
          mimeType: entry.asset.mimeType,
          widthPx: entry.asset.widthPx,
          heightPx: entry.asset.heightPx,
        }),
      });
  const editionId = randomUUID();
  const snapshotIds = new Map(
    items.map((item) => [item.snapshot.snapshotHash, randomUUID()]),
  );
  const sectionKeyOf = new Map(
    sections.map((section) => [section.id, section.sectionKey]),
  );
  const exchange: TextbookExchange = {
    schemaVersion: textbookVersion,
    exportedAt: ctx.now,
    canonicalizationVersion: textbookCanonicalizationVersion,
    config: textbookConfigSchema.parse({
      bookId: randomUUID(),
      schoolLevel: scope.schoolLevel,
      grade: scope.grade,
      semester: scope.semester,
      volume: 1,
      volumeCount: 1,
      displayCode: displayCodeOf(scope),
      title: input.title ?? defaultTitleOf(scope),
      curriculumVersion: "2022",
      mode: stages.length ? "integrated" : "concept",
      pageBudget: { target: 12, tolerance: 100, strict: false },
      print: {
        paper: "A4",
        innerMarginMm: 18,
        outerMarginMm: 13,
        sectionStart: "even-left",
        coverMode: components.cover ? "included" : "separate",
        firstPhysicalPageIndex: 1,
      },
      videoPolicy: "optional",
      studentSolutionPolicy: "never",
      ...(input.theme ? { theme: input.theme } : {}),
      // 미리보기 지면도 만들 교재와 같은 학원 이름
      ...academyConfigEntry(await actorTextbookAcademy(sql, actor)),
      ...(input.insertLectureQr
        ? { insertLectureQr: true, lectureQrBlocks }
        : {}),
      ...(input.linkDailyTests ? { linkDailyTests: true } : {}),
    }),
    edition: {
      editionId,
      label: "구성 미리보기",
      status: "draft",
      revision: 1,
      publishedAt: null,
      manifestHash: null,
    },
    units: outline.flatMap((unit) => {
      const own = sections.filter(
        (section) => section.unitKey === unit.unitKey,
      );
      return own.length
        ? [
            {
              ...unit,
              sections: own.map((section) => ({
                sectionKey: section.sectionKey,
                title: section.title,
                templateKey: section.templateKey,
                startPolicy: section.startPolicy,
                blocks: section.blocks,
              })),
            },
          ]
        : [];
    }),
    snapshots: [
      ...new Map(
        items.map((item) => [
          item.snapshot.snapshotHash,
          {
            snapshotId: snapshotIds.get(item.snapshot.snapshotHash)!,
            source: item.snapshot.source,
            sourceUpdatedAt: item.snapshot.sourceUpdatedAt,
            capturedAt: ctx.now,
            unitId: item.snapshot.unitId,
            familyKey: item.snapshot.familyKey,
            difficulty: item.snapshot.difficulty,
            problemType: item.snapshot.problemType,
            payload: item.snapshot.payload,
            contentHash: item.snapshot.contentHash,
            rawSource: item.snapshot.rawSource,
            sourceMetadata: item.snapshot.sourceMetadata,
            snapshotHash: item.snapshot.snapshotHash,
          },
        ]),
      ).values(),
    ],
    items: items.map((item) => ({
      itemId: item.id,
      editionId,
      snapshotId: snapshotIds.get(item.snapshot.snapshotHash)!,
      linkStatus: "linked",
      sourceTestId: null,
      sourceTestProblemId: null,
      unitKey: item.unitKey,
      sectionKey: sectionKeyOf.get(item.sectionId)!,
      learningStage: item.stage,
      displayNumber: item.displayNumber ?? String(item.orderIndex + 1),
      orderIndex: item.orderIndex,
      layout: automaticItemLayout(item),
      qrTargetId: null,
      conceptKeys: item.conceptKeys,
    })),
    assets: [...urls.values()].map((entry) => entry.ref),
    qrTargets: [],
    videoBindings: [],
    pageMap: [],
    rendererVersion: DRAFT_RENDERER_VERSION,
    templateVersion: DRAFT_TEMPLATE_VERSION,
    ...(concepts.length
      ? {
          conceptIntegration: {
            version: "injaewon.textbook.concepts.v1" as const,
            concepts,
          },
        }
      : {}),
  };
  return quickCreatePreviewSchema.parse({
    lesson: { unitTitle: first.chapter, sectionTitle: first.section },
    exchange,
    assetUrls: Object.fromEntries(
      [...urls].map(([id, entry]) => [id, entry.url]),
    ),
    conceptFormatReady: previewConceptFormatReady(raw),
    warnings,
  });
}

/** The statements of a dry run: reads pass, any write throws before it reaches the database. */
export function refuseWrites(sql: TextbookSql): TextbookSql {
  return {
    query: async (text, params) => {
      if (
        /^\s*(with\b[\s\S]*\b)?(insert|update|delete|merge|create|alter|drop|truncate)\b/i.test(
          text,
        ) ||
        /\bfor\s+(update|no\s+key\s+update|share|key\s+share)\b/i.test(text)
      )
        throw new Error("구성 미리보기는 저장하지 않습니다.");
      return sql.query(text, params);
    },
    execute: async () => {
      throw new Error("구성 미리보기는 저장하지 않습니다.");
    },
  };
}

/** The route's entry: one read-only transaction (the database refuses writes too), rolled back either way. */
export function previewQuickCreateLessonReadOnly(
  db: TextbookDb,
  actor: TextbookActor,
  raw: QuickCreateInput,
  deps: QuickCreateDependencies,
): Promise<QuickCreatePreview> {
  return db.transaction(async (tx) => {
    await tx.execute("SET TRANSACTION READ ONLY");
    return previewQuickCreateLesson(refuseWrites(tx), actor, raw, deps);
  });
}
