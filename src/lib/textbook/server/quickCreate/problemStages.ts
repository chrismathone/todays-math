import "server-only";
import { randomUUID } from "node:crypto";
import type { TextbookItem } from "@/contracts/textbookExchange.contract";
import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";
import type { TextbookSemantic } from "@/contracts/textbookSemantic.contract";
import { problemIneligibleReason } from "@/lib/problemEligibility";
import { DEFAULT_PROBLEM_POOL } from "@/lib/problemPool";
import { MISSING_ANSWER } from "@/lib/missingAnswer";
import { TEXTBOOK_BANK_ROW_SQL } from "../bankSource";
import {
  captureProblemSnapshot,
  type CapturedSnapshot,
} from "../../snapshotFromProblem";
import {
  CAPTURE_MAX_FIGURE_BYTES,
  DEFAULT_ITEM_LAYOUT,
  loadProblemRows,
} from "../items";
import type { CapturedLecture } from "../lectureChecks";
import { activityText } from "../quickCreateRecovery";
import {
  QUICK_CREATE_DIFFICULTIES,
  type ItemPlan,
  type QuickCreateAssembly,
  type QuickCreateLesson,
  type QuickCreateStage,
} from "./context";
import { additionalLessonGroups, selectLessonProblems } from "./variety";
import { loadDailyTestLink } from "./dailyTestLink";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import textbookLayout from "../../../../../scripts/import/lectureChecks/textbook-layout.json";

const lectureWorkLines: Readonly<Record<string, number>> = textbookLayout;

/** Every printed question, including an example's confirmation, consumes the shared quota. */
export function enabledProblemStages(
  components: QuickCreateComponents,
): QuickCreateStage[] {
  const options: QuickCreateStage[] = [
    {
      enabled: components.basicCheck,
      activity: "basicCheck",
      stage: "concept-check",
      title: "기본 확인",
    },
    {
      enabled: components.workedExamples,
      activity: "workedExamples",
      stage: "worked-example",
      title: "대표예제와 확인문제",
    },
    {
      enabled: components.practice,
      activity: "practice",
      stage: "type-practice",
      title: "유형 연습",
    },
    {
      enabled: components.reasoning,
      activity: "reasoning",
      stage: "application",
      title: "생각을 설명하기",
    },
    {
      enabled: components.review,
      activity: "review",
      stage: "cumulative-review",
      title: "누적 복습",
    },
    {
      enabled: components.assessment,
      activity: "assessment",
      stage: "unit-assessment",
      title: "단원 평가",
    },
    {
      enabled: components.written,
      activity: "written",
      stage: "written",
      title: "서술형",
    },
  ];
  return options.filter((stage) => stage.enabled);
}

/** New automatic items only. Existing saved layouts, including zero lines, are never updated. */
export function quickCreateItemLayout(
  stage: TextbookItem["learningStage"],
  questionType?: string | null,
): TextbookItem["layout"] {
  const written = stage === "written" || questionType === "서술형";
  const lines = written
    ? 6
    : stage === "application"
      ? 4
      : questionType === "객관식"
        ? 2
        : 3;
  return {
    ...DEFAULT_ITEM_LAYOUT,
    minWorkLines: written ? 4 : lines,
    preferredWorkLines: lines,
    maxWorkLines: written ? 10 : lines,
  };
}

export { verifiedExamplePairKey } from "./variety";

/** 사용자가 정한 일반 활동 순서를 먼저 적용한 뒤 개념 바로 다음에 필수 묶음을 넣는다. */
export function placeLectureChecks(
  ctx: QuickCreateAssembly,
  lesson: QuickCreateLesson,
  lecture: CapturedLecture | undefined,
) {
  if (!lecture) return;
  const { section, unit } = lesson;
  const meta = ctx.outline.at(-1)!;
  const ordinary = ctx.items.filter((item) => item.sectionId === section.id);
  const first = lecture.snapshots[0].payload.lectureCheck!;
  (meta.lectureChecks ??= []).push({
    unitId: unit.id,
    title: unit.section,
    sectionKey: section.sectionKey,
    lectureId: first.lectureId,
    editionRevision: first.editionRevision,
    questionCount: lecture.snapshots.length,
    generalLimit: ctx.stages.length ? ctx.input.problemCountPerUnit : 0,
    generalCount: ordinary.length,
  });
  const after =
    section.blocks.findLastIndex((block) => block.kind === "concept") + 1;
  const concept = ctx.concepts.find((c) => c.unitId === unit.id);
  if (after && concept)
    meta.conceptLectureRefs.push({
      conceptKey: concept.conceptKey,
      lectureId: first.video.conceptLectureId,
    });
  const plans: ItemPlan[] = lecture.snapshots.map((snapshot, index) => ({
    id: randomUUID(),
    sectionId: section.id,
    unitKey: ctx.unitKey,
    snapshot,
    stage: "concept-check",
    orderIndex: index,
    displayNumber:
      snapshot.payload.lectureCheck!.displayNumber ?? String(index + 1),
    conceptKeys: concept ? [concept.conceptKey] : [],
  }));
  section.blocks.splice(
    after,
    0,
    ...plans.map((item) => ({
      blockId: randomUUID(),
      kind: "problem" as const,
      itemId: item.id,
      semantic: { activity: "concepts" as const, title: "강의와 함께 풀기" },
    })),
  );
  const printed = section.blocks.flatMap((block) =>
    block.kind === "problem" ? [block.itemId] : [],
  );
  for (const item of ordinary) item.displayNumber = String(item.orderIndex + 1);
  for (const item of [...ordinary, ...plans])
    item.orderIndex = printed.indexOf(item.id);
  for (const item of plans)
    for (const asset of item.snapshot.assets)
      ctx.assets.set(asset.assetId, { asset, kind: "figure" });
  ctx.items.splice(
    ctx.items.length - ordinary.length,
    ordinary.length,
    ...[...ordinary, ...plans].sort((a, b) => a.orderIndex - b.orderIndex),
  );
}

export function automaticItemLayout(item: ItemPlan): TextbookItem["layout"] {
  const check = item.snapshot.payload.lectureCheck;
  if (!check)
    return quickCreateItemLayout(
      item.stage,
      item.snapshot.payload.questionType,
    );
  const lines = lectureWorkLines[check.lectureId] ?? 2;
  return {
    ...DEFAULT_ITEM_LAYOUT,
    columnSpan: 2,
    minWorkLines: lines,
    preferredWorkLines: lines,
    maxWorkLines: lines,
  };
}

export async function appendProblemStages(
  ctx: QuickCreateAssembly,
  lesson: QuickCreateLesson,
): Promise<void> {
  const {
    tx,
    input,
    deps,
    stages,
    warnings,
    items,
    concepts,
    assets,
    unitKey,
  } = ctx;
  const { unit, section } = lesson;
  if (!stages.length) return;
  // 일일테스트 연계 — 세트가 있는 차시만. 그 유형의 행은 교재 난이도 밖이어도 읽는다(고르기가 가린다).
  const link = input.linkDailyTests
    ? await loadDailyTestLink(tx, unit.id)
    : null;
  const ids = await tx.query<{ id: string }>(
    `SELECT "id" FROM "problem" p WHERE "unit_id" = $1::uuid AND "difficulty"::text IN
     (SELECT value FROM jsonb_array_elements_text($2::jsonb)) AND "pool"::text = $3::text
     AND "review_status"::text = 'approved' AND "direct_use_allowed" = true AND "answer" <> $4::text
     AND ${TEXTBOOK_BANK_ROW_SQL}
     ORDER BY "problem_code", "id"`,
    [
      unit.id,
      JSON.stringify(
        link?.slots.length
          ? DIFFICULTY_LADDER
          : QUICK_CREATE_DIFFICULTIES[input.difficulty],
      ),
      DEFAULT_PROBLEM_POOL,
      MISSING_ANSWER,
    ],
  );
  const byId = await loadProblemRows(
    tx,
    ids.map((row) => row.id),
    "list",
  );
  const ordered = ids.flatMap(({ id }) => {
    const row = byId.get(id);
    return row &&
      row.unitId === unit.id &&
      !problemIneligibleReason(row) &&
      !link?.excludedIds.has(id)
      ? [row]
      : [];
  });
  const required = link?.slots.map(({ familyKey, difficulty }) => ({
    familyKey,
    difficulty,
  }));
  const activities = stages.map(({ activity }) => activity);
  const captures = new Map<string, CapturedSnapshot>();
  const failed = new Set<string>();
  // Only freeze rows that a plan actually needs. A failed capture releases
  // every seat (even the other half of a pair) before the next assignment.
  const select = () =>
    selectLessonProblems({
      rows: ordered.filter(({ id }) => !failed.has(id)),
      activities,
      problemCountPerUnit: input.problemCountPerUnit,
      difficulties: QUICK_CREATE_DIFFICULTIES[input.difficulty],
      ...(required ? { required } : {}),
    });
  let plan = select();
  for (;;) {
    const before = failed.size;
    for (const { row } of plan.selected.flat()) {
      if (captures.has(row.id)) continue;
      const result = await captureProblemSnapshot(row, deps.loadFigure);
      if (result.ok) captures.set(row.id, result.snapshot);
      else {
        failed.add(row.id);
        warnings.push(`${row.problemCode}: ${result.reason}`);
      }
    }
    if (failed.size === before) break;
    plan = select();
  }
  const { quota, remaining, blocked, searchLimited } = plan;
  const selected = plan.selected.map((entries) =>
    entries.map(({ row, ...entry }) => ({
      ...entry,
      snapshot: captures.get(row.id)!,
    })),
  );
  for (const [index, stage] of stages.entries()) {
    if (selected[index].length >= quota[index]) continue;
    const reason =
      stage.activity === "workedExamples"
        ? " 같은 유형·난이도의 서로 다른 예제와 확인문제가 모두 준비된 짝만 사용합니다."
        : stage.activity === "written"
          ? " 실제 서술형 문항만 사용합니다."
          : stage.activity === "reasoning"
            ? " 활용 또는 서술형 문항만 사용합니다."
            : "";
    const variety = blocked[index]
      ? " 같은 유형이나 숫자만 바꾼 문항은 대표예제와 확인문제를 짝지을 때만 함께 넣습니다."
      : "";
    const redistribution =
      remaining === 0
        ? " 부족한 수는 선택한 다른 문제 구성에 배분했습니다."
        : "";
    warnings.push(
      `${unit.section}: ${stage.title} ${quota[index]}문항 중 ${selected[index].length}문항을 넣었습니다.${reason}${variety}${redistribution}`,
    );
  }
  if (remaining)
    warnings.push(
      `${unit.section}: 요청한 최대 ${input.problemCountPerUnit}문항 중 출제 가능한 서로 다른 ${input.problemCountPerUnit - remaining}문항을 넣었습니다.`,
    );
  if (link) {
    const expected = Math.min(link.slots.length, input.problemCountPerUnit);
    if (plan.required.placed < expected)
      warnings.push(
        `${unit.section}: 일일테스트 유형 ${expected}개 중 ${plan.required.placed}개를 담았습니다. 시험지 문항은 빼고, 같은 유형의 다른 문항이 남아 있는 것만 담습니다.`,
      );
  }
  if (searchLimited)
    warnings.push(
      `${unit.section}: 문항 조합 탐색 한도에 도달해 일부 활동은 다른 조합으로 더 채울 수 있습니다.`,
    );

  const conceptKeys = concepts
    .filter((c) => c.unitId === unit.id)
    .map((c) => c.conceptKey);
  const anchors = new Map<number, string>();
  for (const [index, stage] of stages.entries()) {
    if (!selected[index].length) continue;
    section.blocks.push(
      activityText(stage.activity, stage.title, `### ${stage.title}`),
    );
    const plans: ItemPlan[] = selected[index].map((entry, offset) => ({
      id: randomUUID(),
      unitKey,
      sectionId: section.id,
      stage: entry.example === false ? "concept-check" : stage.stage,
      snapshot: entry.snapshot,
      orderIndex:
        items.filter((item) => item.sectionId === section.id).length + offset,
      conceptKeys,
    }));
    anchors.set(index, plans.at(-1)!.id);
    for (const [offset, entry] of selected[index].entries()) {
      const item = plans[offset];
      let semantic: TextbookSemantic = {
        activity: stage.activity,
        title: stage.title,
      };
      if (entry.pair !== undefined) {
        const pairIndexes = selected[index].flatMap((candidate, i) =>
          candidate.pair === entry.pair ? [i] : [],
        );
        const example = pairIndexes.find((i) => selected[index][i].example)!;
        const node = {
          kind: "exampleGroup" as const,
          groupId: `example-${plans[example].id}`,
          title: `${unit.section} · ${entry.snapshot.problemType}`,
          // Captured source solution is the verified explanation; no general strategy is invented.
          strategy: plans[example].snapshot.payload.solution!,
          exampleItemId: plans[example].id,
          strategyKind: "captured-solution" as const,
          confirmItemIds: pairIndexes
            .filter((i) => i !== example)
            .map((i) => plans[i].id),
        };
        semantic = { activity: "workedExamples", node };
        if (entry.example)
          section.blocks.push({
            blockId: randomUUID(),
            kind: "text",
            markdown: `### ${node.title}`,
            semantic,
          });
      }
      items.push(item);
      section.blocks.push({
        blockId: randomUUID(),
        kind: "problem",
        itemId: item.id,
        semantic,
      });
      for (const asset of entry.snapshot.assets)
        assets.set(asset.assetId, { asset, kind: "figure" });
    }
  }
  const fill = ctx.exerciseFill;
  if (!fill) return;
  for (const [index, anchorItemId] of anchors)
    fill.anchors.push({ unitId: unit.id, stage: stages[index], anchorItemId });

  fill.prepareOffers.push(async () => {
    const loadCandidateFigure: typeof deps.loadFigure = async (url) => {
      if (fill.signal.aborted) return null;
      let onAbort = () => {};
      try {
        const aborted = new Promise<null>((resolve) => {
          onAbort = () => resolve(null);
          fill.signal.addEventListener("abort", onAbort, { once: true });
        });
        return await Promise.race([deps.loadFigure(url), aborted]);
      } catch {
        return null;
      } finally {
        fill.signal.removeEventListener("abort", onAbort);
      }
    };
    for (const offer of additionalLessonGroups(
      ordered.filter(({ id }) => !failed.has(id)),
      activities,
      QUICK_CREATE_DIFFICULTIES[input.difficulty],
      plan.selected,
    )) {
      if (fill.signal.aborted) break;
      const snapshots: CapturedSnapshot[] = [];
      for (const row of offer.rows) {
        if (failed.has(row.id) || fill.signal.aborted) break;
        let snapshot = captures.get(row.id);
        if (!snapshot) {
          const result = await captureProblemSnapshot(row, loadCandidateFigure);
          if (!result.ok) {
            failed.add(row.id);
            break;
          }
          snapshot = result.snapshot;
          captures.set(row.id, snapshot);
        }
        snapshots.push(snapshot);
      }
      if (snapshots.length !== offer.rows.length) continue;
      const figures = snapshots
        .flatMap((snapshot) => snapshot.assets)
        .filter(
          ({ assetId }) =>
            !assets.has(assetId) && !fill.assetSizes.has(assetId),
        );
      const size = figures.reduce(
        (sum, asset) => sum + asset.bytes.byteLength,
        0,
      );
      if (fill.assetBytes + size > CAPTURE_MAX_FIGURE_BYTES) continue;
      for (const asset of figures)
        fill.assetSizes.set(asset.assetId, asset.bytes.byteLength);
      fill.assetBytes += size;
      fill.offers.push({
        unitId: unit.id,
        stage: stages[offer.index],
        anchorItemId: anchors.get(offer.index)!,
        keys: offer.keys.map((key) => `${unit.id}:${key}`),
        snapshots,
      });
    }
  });
}
