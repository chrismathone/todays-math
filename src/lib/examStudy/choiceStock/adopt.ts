import "server-only";

import { Prisma } from "@prisma/client";
import type { ChoiceStockAdoptionRequest } from "@/contracts/choiceStockAdoption.contract";
import { actualFormatDigest } from "@/lib/problem/actualFormat";
import { practiceJosa } from "../practiceJosa";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  storePendingAdoption,
  PendingAdoptionConflict,
  type PendingAdoptionItem,
} from "../storePendingAdoption";
import { liveChoiceStockManifests } from "./liveManifests";
import { collisionDecisions, type BankRow } from "./registration";
import { loadStockReplay } from "./replay";
import { matchesStatisticsFigure } from "../statisticsFigure";

const manifests = new Map(
  liveChoiceStockManifests.map(({ manifestDigest, entries }) => [
    manifestDigest,
    new Map(entries.map((recipe) => [recipe.id, recipe])),
  ]),
);
let replayIndex: ReturnType<typeof loadStockReplay> | undefined;

export async function prepareChoiceStockAdoption(
  request: ChoiceStockAdoptionRequest,
) {
  const byId = manifests.get(request.manifestDigest);
  if (!byId) throw Error("MCQ_MANIFEST_STALE");
  const recipes = request.items.map((item) => {
    const recipe = byId.get(item.id);
    if (
      !recipe ||
      item.candidateDigest !== recipe.candidateDigest ||
      item.proofDigest !== recipe.proofDigest
    )
      throw Error("MCQ_MANIFEST_SELECTION_MISMATCH");
    return recipe;
  });
  const { replay } = await (replayIndex ??= loadStockReplay());
  return recipes.map(replay);
}

export async function storeChoiceStockAdoption(
  teacherId: string,
  entries: Awaited<ReturnType<typeof prepareChoiceStockAdoption>>,
) {
  const rows: PendingAdoptionItem[] = [];
  const signal = AbortSignal.timeout(20_000);
  for (const {
    body,
    id,
    unit,
    questionType,
    actualFormat,
    selectionFamilyKey,
    figureSpec,
    metadata,
  } of entries) {
    let figureSvg = null;
    if (figureSpec) {
      const rendered = await renderFigureSpec(figureSpec, {
        strict: true,
        signal,
      });
      if (
        !rendered.ok ||
        rendered.droppedDimensions?.length ||
        (figureSpec.version === 2 &&
          figureSpec.kind === "scatterPlot" &&
          !matchesStatisticsFigure(figureSpec, rendered.svg))
      )
        throw Error("MCQ_REVIEW_FIGURE_UNAVAILABLE");
      figureSvg = rendered.svg;
    }
    const facts = {
      // 지문은 검토본의 글자로 견주고, 은행에는 조사를 바로잡은 글을 싣는다.
      content: practiceJosa(body.content),
      answer: body.answer,
      solution: practiceJosa(body.solution!),
      questionType,
      problemType: "활용" as const,
      familyKey: selectionFamilyKey,
    };
    rows.push({
      ...facts,
      externalId: id,
      unit,
      metadata,
      difficulty: body.difficulty,
      figureSvg,
      actualFormat,
      actualFormatDigest: actualFormatDigest(facts),
    });
  }
  const unitIds = [...new Set(rows.map(({ unit }) => unit.id))];
  const externalIds = new Set(rows.map(({ externalId }) => externalId));
  return storePendingAdoption(teacherId, rows, async (tx, units) => {
    // Read all states and pools for the affected lessons. The shared writer's
    // locked readback verifies exact rows carrying our own stable external ID.
    const otherRows = await tx.$queryRaw<BankRow[]>(Prisma.sql`
      SELECT id::text, unit_id::text AS "unitId", external_id AS "externalId",
        family_key AS "familyKey", content, answer, solution,
        choice_figure_index AS "choiceFigureIndex", figure_urls AS "figureUrls",
        figure_svg AS "figureSvg", source::text, pool::text, difficulty::text,
        problem_type AS "problemType", question_type AS "questionType",
        review_status::text AS "reviewStatus", direct_use_allowed AS "directUseAllowed"
      FROM public.problem
      WHERE unit_id IN (${Prisma.join(unitIds.map((id) => Prisma.sql`${id}::uuid`))})
    `);
    if (
      collisionDecisions(
        entries,
        units,
        otherRows.filter(
          ({ externalId }) =>
            externalId === null || !externalIds.has(externalId),
        ),
      ).some(({ state }) => state !== "manual-pending-input")
    )
      throw new PendingAdoptionConflict(
        "같은 단원의 기존 문항 또는 등록 목록과 겹칩니다. 검수 자료를 확인해 주세요.",
      );
  });
}
