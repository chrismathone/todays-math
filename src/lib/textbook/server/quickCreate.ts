import "server-only";
import { teacherFeatureEnabled } from "@/lib/teacherFeatureSwitch.server";
import { randomUUID } from "node:crypto";
import type { TextbookConcept } from "@/contracts/textbookConcept.contract";
import {
  textbookConfigSchema,
  textbookSectionSchema,
  type ManuscriptBlock,
  type TextbookConfig,
  type TextbookExchange,
} from "@/contracts/textbookExchange.contract";
import {
  effectiveQuickCreateComponents,
  QUICK_CREATE_HIGH_COURSE,
  quickCreateInputSchema,
  quickCreateScopeSchema,
  type QuickCreateCatalog,
  type QuickCreateInput,
  type QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
import {
  textbookCanonicalizationVersion,
  textbookVersion,
} from "@/contracts/textbookPrimitives.contract";
import { CURRICULUM_UNITS } from "../../../../prisma/seed-data/units";
import { sectionTitleTex } from "@/lib/concept-blank/sections";
import { textbookConceptFormatGradeSchema } from "@/contracts/textbookConceptFormats.contract";
import { problemIneligibleReason } from "@/lib/problemEligibility";
import { DEFAULT_PROBLEM_POOL } from "@/lib/problemPool";
import { MISSING_ANSWER } from "@/lib/missingAnswer";
import { requireOwnedDraft, type TextbookActor } from "../access";
import { canonicalHash } from "../hash.server";
import type { FrozenAsset } from "../snapshotFromProblem";
import {
  bookSummary,
  DRAFT_RENDERER_VERSION,
  DRAFT_TEMPLATE_VERSION,
} from "./books";
import { TEXTBOOK_BANK_ROW_SQL } from "./bankSource";
import { linkEditionAssets, putAsset } from "./blobs";
import { actorTextbookAcademy } from "./academy";
import { academyConfigEntry } from "../academy";
import type { OutlineUnitMeta } from "./editions";
import { TextbookError, conflict, invalid } from "./errors";
import {
  quickCreateReceiptSchema,
  type QuickCreateReceipt,
} from "./quickCreate/receipt";
import {
  CAPTURE_MAX_FIGURE_BYTES,
  EDITION_MAX_ITEMS,
  insertSnapshots,
  loadProblemRows,
} from "./items";
import { runOnce, settleRequestResult } from "./requests";
import { EDITION_MAX_SECTIONS, SECTION_MAX_BYTES } from "./sections";
import { sectionLimitMessage } from "./quickCreate/sectionLimit";
import { SQL_NOW, type TextbookDb, type TextbookSql, uuidList } from "./sql";
import {
  appendConceptAndRecall,
  wantsConceptFamily,
} from "./quickCreate/conceptRecall";
import {
  getConceptIndex,
  DEFAULT_QUICK_CREATE_CAST,
  defaultTitleOf,
  displayCodeOf,
  gradeLabel,
  keyOf,
  type ItemPlan,
  type QuickCreateAssembly,
  type QuickCreateDependencies,
  type QuickCreateLesson,
  type SectionPlan,
  type UnitRow,
} from "./quickCreate/context";
import {
  orderFrontMatter,
  orderLessonBlocks,
} from "./quickCreate/componentOrder";
import { prependConceptFormat } from "./quickCreate/conceptFormats";
import { loadTextbookConceptFormat } from "./quickCreate/conceptFormatSource";
import { appendErrorCheck } from "./quickCreate/errorCheck";
import { appendFrontMatter } from "./quickCreate/frontMatter";
import { appendPreparation } from "./quickCreate/preparation";
import {
  appendProblemStages,
  enabledProblemStages,
  automaticItemLayout,
  placeLectureChecks,
} from "./quickCreate/problemStages";
import { appendRest } from "./quickCreate/rest";
import { appendUnitIntro } from "./quickCreate/unitIntro";
import { coreConceptsForSection } from "../coreConceptBank";
import { appendIndexes } from "./quickCreate/indexes";
import { splitLargeAutomaticLesson } from "./quickCreate/lessonSections";
import {
  quickCreateLectureQrBlocks,
  quickCreateLectureQrSource,
} from "./quickCreate/lectureQrs";
import {
  loadQuickCreateAvailability,
  loadQuickCreateFamilies,
} from "./quickCreate/availability";
import { quickCreateLectures } from "./lectureChecks";
import { assembleExchange } from "./exchange";
import { compareLectures } from "./lectureComparison";
import { TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION } from "../render/versions";

export {
  DEFAULT_QUICK_CREATE_CAST,
  QUICK_CREATE_DIFFICULTIES,
} from "./quickCreate/context";
export type { QuickCreateDependencies } from "./quickCreate/context";

const seedKeys = new Set(CURRICULUM_UNITS.map(keyOf));
/** Elementary seed chapters encode semester directly. Middle seed chapters 1–4 are algebra;
 * 5 onward are the second-semester geometry/statistics sequence (all three middle grades).
 * 공통수학1 is a whole first-semester course. Other high-school courses are not offered. */
export function quickCreateSemester(
  unit: Pick<UnitRow, "grade" | "chapter" | "section">,
): 1 | 2 | null {
  if (!seedKeys.has(keyOf(unit))) return null;
  if (/^초[3-6]$/.test(unit.grade)) {
    const prefix = /^([12])-\d+\s/.exec(unit.chapter);
    return prefix ? (Number(prefix[1]) as 1 | 2) : null;
  }
  if (/^중[1-3]$/.test(unit.grade)) {
    const chapter = /^(\d+)\.\s/.exec(unit.chapter);
    return chapter ? (Number(chapter[1]) <= 4 ? 1 : 2) : null;
  }
  if (unit.grade === QUICK_CREATE_HIGH_COURSE) return 1;
  return null;
}
export async function scopedUnits(
  sql: TextbookSql,
  scope: QuickCreateScope,
  lock = false,
): Promise<UnitRow[]> {
  const rows = await sql.query<UnitRow>(
    `SELECT u."id", u."grade", u."chapter", u."section", u."order_index" AS "orderIndex",
      (SELECT count(*)::int FROM "problem" p WHERE p."unit_id" = u."id" AND p."pool"::text = $2::text
       AND p."review_status"::text = 'approved' AND p."direct_use_allowed" = true AND p."answer" <> $3::text
       AND ${TEXTBOOK_BANK_ROW_SQL}) AS "problemCount"
     FROM "unit" u WHERE u."grade" = $1::text ORDER BY u."order_index", u."id"${lock ? " FOR SHARE OF u" : ""}`,
    [gradeLabel(scope), DEFAULT_PROBLEM_POOL, MISSING_ANSWER],
  );
  return rows.filter((unit) => quickCreateSemester(unit) === scope.semester);
}
export async function listQuickCreateUnits(
  sql: TextbookSql,
  input: QuickCreateScope,
): Promise<QuickCreateCatalog> {
  const scope = quickCreateScopeSchema.parse(input);
  const units = await scopedUnits(sql, scope);
  const unitIds = units.map((unit) => unit.id);
  const availability = await loadQuickCreateAvailability(sql, unitIds);
  const families =
    scope.schoolLevel === "high"
      ? await loadQuickCreateFamilies(sql, unitIds)
      : undefined;
  return {
    units: units.map((unit) => ({
      id: unit.id,
      chapter: unit.chapter,
      section: unit.section,
      label: `${unit.chapter} · ${unit.section}`,
      problemCount: unit.problemCount,
      conceptCount: getConceptIndex(unit.grade).get(keyOf(unit))?.length ?? 0,
      availability: availability.get(unit.id),
      ...(families ? { families: families.get(unit.id) } : {}),
    })),
  };
}

type PendingQuickCreateReceipt = QuickCreateReceipt & {
  pageFillUntil?: number;
};

/** Commit the draft before optional measurement. An interrupted measurement can replay the base receipt. */
export async function createQuickTextbook(
  db: TextbookDb,
  actor: TextbookActor,
  raw: QuickCreateInput,
  deps: QuickCreateDependencies,
  deadline = performance.now() + 60_000,
): Promise<QuickCreateReceipt> {
  const input = quickCreateInputSchema.parse(raw);
  const components = effectiveQuickCreateComponents(input);
  const { conceptFormat, ...legacyInput } = input;
  // An explicit default and an omitted format must replay pre-format receipts.
  const idempotentInput = conceptFormat === "dialogue" ? legacyInput : input;
  const cast =
    input.conceptFormat === "book"
      ? DEFAULT_QUICK_CREATE_CAST
      : (input.cast ?? DEFAULT_QUICK_CREATE_CAST);
  const key = {
    userId: actor.id,
    requestId: input.requestId,
    operation: "textbook-quick-create",
    bodyHash: canonicalHash(JSON.parse(JSON.stringify(idempotentInput))),
  };
  const fillEnabled =
    teacherFeatureEnabled("TEXTBOOK_PAGE_FLOW", actor.id) &&
    teacherFeatureEnabled("TEXTBOOK_EXERCISE_FILL", actor.id);
  const measureUntil = deadline - 10_000;
  const fillSignal = fillEnabled
    ? AbortSignal.timeout(
        Math.max(0, Math.floor(measureUntil - performance.now())),
      )
    : undefined;
  const pending: {
    run?: (baseReceipt: QuickCreateReceipt) => Promise<QuickCreateReceipt>;
  } = {};
  const { result } = await db.transaction((tx) =>
    runOnce<PendingQuickCreateReceipt>(
      tx,
      key,
      async () => {
        const scope = quickCreateScopeSchema.parse({
          schoolLevel: input.schoolLevel,
          grade: input.grade,
          semester: input.semester,
        });
        const catalog = await scopedUnits(tx, scope, true);
        const start = catalog.findIndex(
          (unit) => unit.id === input.startUnitId,
        );
        const end = catalog.findIndex((unit) => unit.id === input.endUnitId);
        if (start < 0 || end < 0)
          throw invalid("시작·끝 단원은 선택한 학년과 학기에 속해야 합니다.");
        if (start > end)
          throw invalid("끝 단원은 시작 단원보다 앞설 수 없습니다.");
        const units = catalog.slice(start, end + 1);
        const wantsConcept = wantsConceptFamily(components);
        const stages = enabledProblemStages(components);
        const { lectures, warnings } = await quickCreateLectures(
          tx,
          units.map((u) => u.id),
          deps.loadFigure,
          true,
          actor.id,
        );
        if (
          stages.length &&
          units.length * input.problemCountPerUnit > EDITION_MAX_ITEMS
        )
          throw invalid(
            `한 교재의 문항은 ${EDITION_MAX_ITEMS}개까지입니다. 범위나 문항 수를 줄여 주세요.`,
          );
        const bookId = randomUUID(),
          editionId = randomUUID();
        const title = input.title ?? defaultTitleOf(scope);
        // 지면의 학원 이름 — 지금 지점의 값을 판본에 얼린다(기본 이름이면 적지 않는다)
        const academy = await actorTextbookAcademy(tx, actor);
        const config: TextbookConfig = textbookConfigSchema.parse({
          bookId,
          schoolLevel: scope.schoolLevel,
          grade: scope.grade,
          semester: scope.semester,
          volume: 1,
          volumeCount: 1,
          displayCode: displayCodeOf(scope),
          title,
          curriculumVersion: "2022",
          mode:
            wantsConcept || components.dialogue
              ? stages.length
                ? "integrated"
                : "concept"
              : "practice",
          pageBudget: {
            target: Math.min(5000, Math.max(12, units.length * 6)),
            tolerance: 100,
            strict: false,
          },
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
          ...academyConfigEntry(academy),
          ...(input.insertLectureQr ? { insertLectureQr: true } : {}),
          ...(input.linkDailyTests ? { linkDailyTests: true } : {}),
        });
        await tx.execute(
          `INSERT INTO "textbook" ("id", "user_id", "school_level", "grade", "semester", "volume", "volume_count", "display_code", "title", "updated_at")
        VALUES ($1::uuid,$2::uuid,$3::text,$4::int,$5::int,1,1,$6::text,$7::text,${SQL_NOW})`,
          [
            bookId,
            actor.id,
            scope.schoolLevel,
            scope.grade,
            scope.semester,
            config.displayCode,
            title,
          ],
        );
        await tx.execute(
          `INSERT INTO "textbook_edition" ("id","textbook_id","user_id","ordinal","label","schema_version","c14n_version","config","outline","renderer_version","template_version","updated_at")
        VALUES ($1::uuid,$2::uuid,$3::uuid,1,'1판',$4::text,$5::text,$6::jsonb,'{"units":[]}'::jsonb,$7::text,$8::text,${SQL_NOW})`,
          [
            editionId,
            bookId,
            actor.id,
            textbookVersion,
            textbookCanonicalizationVersion,
            JSON.stringify(config),
            DRAFT_RENDERER_VERSION,
            DRAFT_TEMPLATE_VERSION,
          ],
        );
        const source =
          components.dialogue || components.dialogueCheck
            ? await (deps.loadConceptFormat ?? loadTextbookConceptFormat)(
                textbookConceptFormatGradeSchema.parse(
                  `${input.schoolLevel === "elementary" ? "e" : "m"}${input.grade}`,
                ),
                conceptFormat,
                components.dialogue && conceptFormat !== "book"
                  ? cast
                  : undefined,
              )
            : undefined;
        const lessonSources = new Map(
          source
            ? units.map((unit) => {
                const entries = coreConceptsForSection(keyOf(unit));
                // Bank IDs are grade + short section key + the concept ordinal.
                const code = entries[0]?.id.match(/^[em]\d-(.+)-c\d+$/)?.[1];
                return [
                  unit.id,
                  { entries, conceptFormat: code ? source(code) : undefined },
                ] as const;
              })
            : [],
        );
        const needsCast =
          components.dialogue &&
          (conceptFormat !== "book" ||
            [...lessonSources.values()].some(
              (lesson) => !lesson.conceptFormat,
            ));
        const visuals =
          needsCast || components.rest
            ? await deps.prepareVisuals?.(tx, {
                userId: actor.id,
                editionId,
                cast,
                units,
                dialogue: needsCast,
                rest: components.rest,
                semester: input.semester,
              })
            : undefined;
        const sections: SectionPlan[] = [],
          items: ItemPlan[] = [],
          concepts: TextbookConcept[] = [];
        const assets = new Map<
          string,
          { asset: FrozenAsset; kind: "figure" | "portrait" }
        >();
        const outline: OutlineUnitMeta[] = [];
        warnings.push(...(visuals?.warnings ?? []));
        const now = (deps.now?.() ?? new Date()).toISOString();
        const ctx: QuickCreateAssembly = {
          tx,
          actor,
          input,
          components,
          deps,
          units,
          visuals,
          stages,
          now,
          sections,
          items,
          concepts,
          assets,
          outline,
          warnings,
          ...(fillSignal && stages.length
            ? {
                exerciseFill: {
                  anchors: [],
                  offers: [],
                  prepareOffers: [],
                  assetSizes: new Map(),
                  assetBytes: 0,
                  signal: fillSignal,
                },
              }
            : {}),
          chapter: "",
          unitKey: "",
          addSection: (
            title: string,
            templateKey: string,
            blocks: ManuscriptBlock[],
          ): SectionPlan => {
            const section = {
              id: randomUUID(),
              unitKey: ctx.unitKey,
              sectionKey: `s-${randomUUID()}`,
              title,
              templateKey,
              startPolicy: "continue" as const,
              blocks,
            };
            sections.push(section);
            return section;
          },
        };
        appendFrontMatter(ctx);
        orderFrontMatter(ctx);
        const lectureQrSources: NonNullable<
          ReturnType<typeof quickCreateLectureQrSource>
        >[] = [];
        for (const unit of units) {
          if (ctx.chapter !== unit.chapter) {
            if (ctx.chapter) appendRest(ctx);
            ctx.chapter = unit.chapter;
            ctx.unitKey = `u-${unit.id}`;
            outline.push({
              unitKey: ctx.unitKey,
              title: ctx.chapter,
              sourceUnitIds: [],
              prerequisites: [],
              goals: [],
              conceptLectureRefs: [],
            });
            appendUnitIntro(ctx);
          }
          const meta = outline.at(-1)!;
          meta.sourceUnitIds.push(unit.id);
          meta.goals.push(sectionTitleTex(unit.section));
          if (
            !wantsConcept &&
            !components.dialogue &&
            !components.preparation &&
            !components.errorCheck &&
            !lectures.has(unit.id) &&
            !stages.length
          )
            continue;
          const section = ctx.addSection(unit.section, "auto-lesson", []);
          const lesson: QuickCreateLesson = {
            unit,
            section,
            ...(lessonSources.get(unit.id) ?? {
              entries: coreConceptsForSection(keyOf(unit)),
            }),
          };
          appendPreparation(ctx, lesson);
          appendErrorCheck(ctx, lesson);
          await appendConceptAndRecall(ctx, lesson);
          await prependConceptFormat(ctx, lesson);
          await appendProblemStages(ctx, lesson);
          orderLessonBlocks(ctx, section);
          placeLectureChecks(ctx, lesson, lectures.get(unit.id));
          const qrSource = quickCreateLectureQrSource(ctx, lesson);
          if (qrSource) lectureQrSources.push(qrSource);
          splitLargeAutomaticLesson(ctx, section);
          if (!section.blocks.length)
            sections.splice(sections.indexOf(section), 1);
        }
        appendRest(ctx);
        await appendIndexes(ctx);
        if (
          stages.length &&
          !items.length &&
          !wantsConcept &&
          !components.dialogue &&
          !components.preparation &&
          !components.errorCheck
        )
          throw invalid(
            "선택한 범위와 난이도에서 출제 가능한 문항이 없습니다. 난이도나 범위를 바꾸거나 개념 구성을 켜 주세요.",
          );
        if (items.length > EDITION_MAX_ITEMS)
          throw invalid(
            `강의 확인 문제를 포함한 문항은 한 교재에 ${EDITION_MAX_ITEMS}개까지입니다. 범위나 일반 문항 수를 줄여 주세요.`,
          );
        if (!sections.length) throw invalid("교재에 넣을 구성요소가 없습니다.");
        if (sections.length > EDITION_MAX_SECTIONS)
          throw invalid(
            sectionLimitMessage(sections, units.length, EDITION_MAX_SECTIONS),
          );
        if (
          [...assets.values()].reduce(
            (sum, entry) => sum + entry.asset.bytes.byteLength,
            0,
          ) > CAPTURE_MAX_FIGURE_BYTES
        )
          throw invalid("교재 그림 용량이 너무 큽니다. 범위를 줄여 주세요.");
        for (const section of sections) {
          textbookSectionSchema.parse({
            sectionKey: section.sectionKey,
            title: section.title,
            templateKey: section.templateKey,
            startPolicy: section.startPolicy,
            blocks: section.blocks,
          });
          if (
            Buffer.byteLength(JSON.stringify({ blocks: section.blocks })) >
            SECTION_MAX_BYTES
          )
            throw invalid("소단원의 원고가 너무 큽니다.");
        }
        await tx.execute(
          `UPDATE "textbook_edition" SET "outline"=$2::jsonb,"updated_at"=${SQL_NOW} WHERE "id"=$1::uuid`,
          [editionId, JSON.stringify({ units: outline })],
        );
        if (lectureQrSources.length) {
          const lectureQrBlocks = await quickCreateLectureQrBlocks(
            tx,
            lectureQrSources,
          );
          const updated = textbookConfigSchema.parse({
            ...config,
            lectureQrBlocks,
          });
          await tx.execute(
            `UPDATE "textbook_edition" SET "config"=$2::jsonb WHERE "id"=$1::uuid`,
            [editionId, JSON.stringify(updated)],
          );
        }
        for (const asset of assets.values())
          await putAsset(tx, actor.id, asset.asset, asset.kind);
        await linkEditionAssets(tx, editionId, actor.id, [...assets.keys()]);
        for (const [index, section] of sections.entries())
          await tx.execute(
            `INSERT INTO "textbook_section" ("id","edition_id","unit_key","section_key","order_index","title","template_key","start_policy","content","updated_at")
        VALUES ($1::uuid,$2::uuid,$3::text,$4::text,$5::int,$6::text,$7::text,$8::text,$9::jsonb,${SQL_NOW})`,
            [
              section.id,
              editionId,
              section.unitKey,
              section.sectionKey,
              index,
              section.title,
              section.templateKey,
              section.startPolicy,
              JSON.stringify({ blocks: section.blocks }),
            ],
          );
        for (const concept of concepts)
          await tx.execute(
            `INSERT INTO "textbook_concept" ("edition_id","concept_key","unit_key","section_id","title","kind","unit_id","body","blank_items","blank_forms","links","mapping_version","frozen","updated_at")
        VALUES ($1::uuid,$2::text,$3::text,$4::uuid,$5::text,$6::text,$7::uuid,$8::jsonb,$9::jsonb,$10::jsonb,'[]'::jsonb,$11::text,$12::jsonb,${SQL_NOW})`,
            [
              editionId,
              concept.conceptKey,
              concept.unitKey,
              concept.sectionKey === null
                ? null
                : sections.find((s) => s.sectionKey === concept.sectionKey)!.id,
              concept.title,
              concept.kind,
              concept.unitId,
              JSON.stringify(concept.body),
              JSON.stringify(concept.blankItems),
              JSON.stringify(concept.blankForms),
              concept.mappingVersion,
              JSON.stringify(concept.frozen),
            ],
          );
        await persistQuickCreateItems(tx, actor, editionId, items);
        if (lectures.size) {
          const saved = await assembleExchange(tx, editionId, {
            exportedAt: new Date().toISOString(),
            qrStates: [],
          });
          const checked = compareLectures(saved, lectures);
          if (checked.issues.length)
            throw invalid(checked.issues[0].message, checked.issues);
        }
        const stats = ctx.exerciseFill
          ? {
              targetProblemCount: units.length * input.problemCountPerUnit,
              baseProblemCount: items.filter(
                (item) => !item.snapshot.payload.lectureCheck,
              ).length,
              addedProblemCount: 0,
              supplyShortPages: 0,
              measured: false,
            }
          : undefined;
        const baseReceipt = quickCreateReceiptSchema.parse({
          book: await bookSummary(tx, actor, bookId),
          conceptFormat,
          problemCount: items.length,
          ...(stats ? { pageFill: stats } : {}),
          conceptCount: concepts.length,
          warnings,
        });
        const fill = ctx.exerciseFill;
        if (
          !stats ||
          !fill?.anchors.length ||
          performance.now() >= measureUntil
        )
          return baseReceipt;
        const base = await assembleExchange(tx, editionId, {
          exportedAt: ctx.now,
          qrStates: [],
        });
        pending.run = async (baseReceipt) => {
          let receipt = baseReceipt;
          try {
            for (const capture of fill.prepareOffers) {
              fill.signal.throwIfAborted();
              await capture();
            }
            const { measureExerciseFill } =
              await import("./quickCreate/exerciseFill");
            fill.signal.throwIfAborted();
            const measured = await new Promise<
              Awaited<ReturnType<typeof measureExerciseFill>>
            >((resolve, reject) => {
              const abort = () => reject(fill.signal.reason);
              fill.signal.addEventListener("abort", abort, { once: true });
              void measureExerciseFill(ctx, base, db, stats)
                .then(resolve, reject)
                .finally(() => fill.signal.removeEventListener("abort", abort));
            });
            if (!measured.exchange) {
              receipt = { ...baseReceipt, pageFill: measured.stats };
            } else if (
              !fill.signal.aborted &&
              performance.now() < measureUntil
            ) {
              const remaining =
                Math.floor(deadline - performance.now()) - 1_000;
              const saved = await db
                .transaction(
                  async (write) => {
                    const current = await requireOwnedDraft(
                      write,
                      actor,
                      editionId,
                    );
                    if (current.revision !== base.edition.revision) return null;
                    await persistExerciseFill(
                      write,
                      ctx,
                      base,
                      measured,
                      editionId,
                    );
                    if (lectures.size) {
                      const final = await assembleExchange(write, editionId, {
                        exportedAt: ctx.now,
                        qrStates: [],
                      });
                      if (compareLectures(final, lectures).issues.length)
                        throw conflict(
                          "채움 뒤 강의 확인 문제 배치를 검증할 수 없습니다.",
                        );
                    }
                    const committed = quickCreateReceiptSchema.parse({
                      ...baseReceipt,
                      book: await bookSummary(write, actor, bookId),
                      problemCount:
                        baseReceipt.problemCount +
                        measured.stats.addedProblemCount,
                      pageFill: measured.stats,
                    });
                    if (!(await settleRequestResult(write, key, committed)))
                      throw conflict("쪽 채움 요청의 처리 시간이 지났습니다.");
                    return committed;
                  },
                  { maxWait: 1_000, timeout: remaining - 1_000 },
                )
                .catch((error: unknown) => {
                  console.warn("Textbook exercise fill write failed", {
                    bookId,
                    reason:
                      error instanceof TextbookError
                        ? error.code
                        : "transaction-error",
                  });
                  return null;
                });
              if (saved) return saved;
            }
          } catch {
            // Optional work may roll back independently of the already committed draft.
          }
          // A retry can close the same fallback after the lease if this function stops early.
          if (performance.now() + 1_000 < deadline) {
            try {
              const settled = await db.transaction(
                (write) => settleRequestResult(write, key, receipt),
                {
                  maxWait: 500,
                  timeout: Math.min(
                    2_000,
                    Math.floor(deadline - performance.now()) - 500,
                  ),
                },
              );
              if (settled) return receipt;
            } catch {
              // The committed base is still recoverable from the open receipt.
            }
          }
          return baseReceipt;
        };
        return {
          ...baseReceipt,
          pageFillUntil: Date.now() + Math.max(0, deadline - performance.now()),
        };
      },
      (receipt) => receipt.pageFillUntil,
    ),
  );
  const { pageFillUntil, ...publicResult } = result;
  const parsed = quickCreateReceiptSchema.parse(
    withoutRetiredBookKeys(publicResult),
  );
  return pageFillUntil !== undefined && pending.run
    ? pending.run(parsed)
    : parsed;
}

async function persistExerciseFill(
  tx: TextbookSql,
  ctx: QuickCreateAssembly,
  base: TextbookExchange,
  result: Extract<
    Awaited<
      ReturnType<
        typeof import("./quickCreate/exerciseFill").measureExerciseFill
      >
    >,
    { exchange: TextbookExchange }
  >,
  editionId: string,
) {
  const { actor, items, outline } = ctx;
  const added = new Map(result.extraItems.map(({ item }) => [item.id, item]));
  const original = new Map(items.map((item) => [item.id, item]));
  for (const asset of result.assets.values())
    if (!ctx.assets.has(asset.assetId))
      await putAsset(tx, actor.id, asset, "figure");
  await linkEditionAssets(tx, editionId, actor.id, [...result.assets.keys()]);
  const plans: ItemPlan[] = [];
  for (const item of result.exchange.items) {
    const proposal = added.get(item.itemId);
    const orderIndex = result.sectionOrder.get(item.itemId)!;
    if (proposal) {
      plans.push({
        ...proposal,
        orderIndex,
        displayNumber: item.displayNumber,
      });
      continue;
    }
    const previous = original.get(item.itemId)!;
    if (
      previous.orderIndex !== orderIndex ||
      (previous.displayNumber ?? String(previous.orderIndex + 1)) !==
        item.displayNumber
    )
      await tx.execute(
        `UPDATE "textbook_item" SET "order_index"=$2::int, "display_number"=$3::text,
              "revision"="revision"+1, "updated_at"=${SQL_NOW} WHERE "id"=$1::uuid`,
        [item.itemId, orderIndex, item.displayNumber],
      );
  }
  await persistQuickCreateItems(tx, actor, editionId, plans);
  const originalSections = new Map(
    base.units.flatMap((unit) =>
      unit.sections.map(
        (section) =>
          [section.sectionKey, JSON.stringify(section.blocks)] as const,
      ),
    ),
  );
  for (const unit of result.exchange.units) {
    const meta = outline.find(({ unitKey }) => unitKey === unit.unitKey);
    if (meta && unit.lectureChecks) meta.lectureChecks = unit.lectureChecks;
    for (const section of unit.sections) {
      if (
        JSON.stringify(section.blocks) ===
        originalSections.get(section.sectionKey)
      )
        continue;
      await tx.execute(
        `UPDATE "textbook_section" SET "content"=$3::jsonb,
                "revision"="revision"+1, "updated_at"=${SQL_NOW}
          WHERE "edition_id"=$1::uuid AND "section_key"=$2::text`,
        [
          editionId,
          section.sectionKey,
          JSON.stringify({ blocks: section.blocks }),
        ],
      );
    }
  }
  await tx.execute(
    `UPDATE "textbook_edition" SET "outline"=$2::jsonb, "template_version"=$3::text,
            "structure_revision"="structure_revision" + CASE WHEN "outline" IS DISTINCT FROM $2::jsonb THEN 1 ELSE 0 END,
            "updated_at"=${SQL_NOW} WHERE "id"=$1::uuid`,
    [
      editionId,
      JSON.stringify({ units: outline }),
      TEXTBOOK_PAGE_FLOW_TEMPLATE_VERSION,
    ],
  );
}

async function persistQuickCreateItems(
  tx: TextbookSql,
  actor: TextbookActor,
  editionId: string,
  items: ItemPlan[],
) {
  if (!items.length) return;
  const snapshots = await insertSnapshots(
    tx,
    actor.id,
    items.map((item) => item.snapshot),
  );
  // Locks protect the final eligibility decision against concurrent bank moderation.
  await tx.query(
    `SELECT "id" FROM "problem" WHERE "id" IN ${uuidList("$1")} FOR SHARE`,
    [JSON.stringify(items.map((item) => item.snapshot.source.problemId))],
  );
  // 강의 문항은 전용 조회에서 은행·게시 강의를 잠그고 승인 판과 이미 대조했다.
  const ordinary = items.filter((item) => !item.snapshot.payload.lectureCheck);
  const live = await loadProblemRows(
    tx,
    ordinary.map((item) => item.snapshot.source.problemId),
  );
  for (const item of ordinary) {
    const row = live.get(item.snapshot.source.problemId);
    if (
      !row ||
      problemIneligibleReason(row) ||
      row.unitId !== item.snapshot.unitId ||
      row.difficulty !== item.snapshot.difficulty ||
      row.updatedAt !== item.snapshot.sourceUpdatedAt
    )
      throw conflict("그사이 원본 문항이 바뀌었습니다. 다시 시도해 주세요.");
  }
  for (const item of items)
    await tx.execute(
      `INSERT INTO "textbook_item" ("id","edition_id","user_id","snapshot_id","link_status","unit_key","section_id","learning_stage","order_index","layout","concept_keys","display_number","updated_at")
  VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,'linked',$5::text,$6::uuid,$7::text,$8::int,$9::jsonb,$10::jsonb,$11::text,${SQL_NOW})`,
      [
        item.id,
        editionId,
        actor.id,
        snapshots.get(item.snapshot.snapshotHash)!,
        item.unitKey,
        item.sectionId,
        item.stage,
        item.orderIndex,
        JSON.stringify(automaticItemLayout(item)),
        JSON.stringify(item.conceptKeys),
        item.displayNumber ?? String(item.orderIndex + 1),
      ],
    );
}

/**
 * 완료 기록을 다시 읽을 때 지금 계약에 없는 옛 칸을 버린다 — f1f06135e(교재 제작 탭 H1 첫 판)는 교재 요약에
 * `publishing` 을 두어 기록에 남겼고, 지금 strict 계약은 그 칸을 거절한다(codex 둘째 재검토 2). 그 칸만 버린다.
 */
function withoutRetiredBookKeys(result: unknown): unknown {
  if (typeof result !== "object" || result === null) return result;
  const record = result as { book?: unknown };
  if (typeof record.book !== "object" || record.book === null) return result;
  if (!("publishing" in record.book)) return result;
  const book = { ...record.book } as Record<string, unknown>;
  delete book.publishing;
  return { ...record, book };
}
