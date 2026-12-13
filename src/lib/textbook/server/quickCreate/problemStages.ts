import "server-only";
import { randomUUID } from "node:crypto";
import type { TextbookItem } from "@/contracts/textbookExchange.contract";
import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";
import type { TextbookSemantic } from "@/contracts/textbookSemantic.contract";
import { problemIneligibleReason } from "@/lib/problemEligibility";
import { DEFAULT_PROBLEM_POOL } from "@/lib/problemPool";
import { MISSING_ANSWER } from "@/lib/missingAnswer";
import { NON_LECTURE_ROW_SQL } from "@/lib/problem/lectureCheck";
import {
  captureProblemSnapshot,
  type CapturedSnapshot,
} from "../../snapshotFromProblem";
import { DEFAULT_ITEM_LAYOUT, loadProblemRows } from "../items";
import { activityText } from "../quickCreateRecovery";
import {
  QUICK_CREATE_DIFFICULTIES,
  type ItemPlan,
  type QuickCreateAssembly,
  type QuickCreateLesson,
  type QuickCreateStage,
} from "./context";
import { selectLessonProblems } from "./variety";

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
  const ids = await tx.query<{ id: string }>(
    `SELECT "id" FROM "problem" p WHERE "unit_id" = $1::uuid AND "difficulty"::text IN
     (SELECT value FROM jsonb_array_elements_text($2::jsonb)) AND "pool"::text = $3::text
     AND "review_status"::text = 'approved' AND "direct_use_allowed" = true AND "answer" <> $4::text
     AND ${NON_LECTURE_ROW_SQL}
     ORDER BY "problem_code", "id"`,
    [
      unit.id,
      JSON.stringify(QUICK_CREATE_DIFFICULTIES[input.difficulty]),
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
    return row && row.unitId === unit.id && !problemIneligibleReason(row)
      ? [row]
      : [];
  });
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
  if (searchLimited)
    warnings.push(
      `${unit.section}: 문항 조합 탐색 한도에 도달해 일부 활동은 다른 조합으로 더 채울 수 있습니다.`,
    );

  const conceptKeys = concepts
    .filter((c) => c.unitId === unit.id)
    .map((c) => c.conceptKey);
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
}
