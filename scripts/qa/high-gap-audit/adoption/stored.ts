/**
 * 처음 적재한 840행을 엔진으로 다시 만든다. 운영에서 뜬 글을 저장소에 두지 않고도 옛 상태를 그대로 세울 수 있다.
 * 만든 행이 운영의 행과 같은지는 지문으로 견준다(build.ts · 시험).
 */
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import { renderFigureSpec } from "../../../../src/lib/figure/renderFigureSpec";
import { parseHighExternalId } from "../../../../src/lib/high/loadKey";
import {
  buildTargetRows,
  problemMetadata,
} from "../../../import/load-engine-problems";
import type { Body } from "./manifest";

type Unit = { id: string; chapter: string; section: string };
type Evidence = NonNullable<
  NonNullable<Parameters<typeof buildTargetRows>[2]>["evidence"]
>;

export async function replayStored(
  externalIds: readonly string[],
  units: readonly Unit[],
): Promise<Map<string, Body & { chapter: string; metadata: ProblemMetadata }>> {
  const wanted = new Set(externalIds);
  const groups = new Map<string, { seed: number; variants: Set<number> }>();
  for (const id of externalIds) {
    const at = parseHighExternalId(id);
    if (!at) throw new Error(`열쇠를 못 읽는다: ${id}`);
    const group = groups.get(at.typeKey) ?? {
      seed: at.seed,
      variants: new Set<number>(),
    };
    if (group.seed !== at.seed) throw new Error(`씨앗이 둘이다: ${at.typeKey}`);
    group.variants.add(at.variant);
    groups.set(at.typeKey, group);
  }
  const out = new Map<
    string,
    Body & { chapter: string; metadata: ProblemMetadata }
  >();
  for (const [typeKey, { seed, variants }] of groups) {
    const evidence: Evidence = new Map();
    for (const row of buildTargetRows(
      { engine: "high-gap", typeKeys: [typeKey], variants: variants.size },
      seed,
      { evidence },
    )) {
      if (!wanted.has(row.externalId)) continue;
      const unit = units.filter((u) => u.section === row.section);
      if (unit.length !== 1)
        throw new Error(`단원이 하나가 아니다: ${row.section}`);
      const drawn = row.figureSpec
        ? await renderFigureSpec(row.figureSpec as never)
        : null;
      if (drawn && !drawn.ok) throw new Error(`그림 실패: ${row.externalId}`);
      const drawing = drawn?.ok
        ? { svg: drawn.svg, dropped: drawn.droppedDimensions ?? [] }
        : null;
      out.set(row.externalId, {
        externalId: row.externalId,
        familyKey: row.familyKey,
        unitId: unit[0]!.id,
        grade: row.grade,
        chapter: unit[0]!.chapter,
        section: row.section,
        difficulty: row.difficulty,
        problemType: row.problemType,
        questionType: row.questionType,
        content: row.content,
        answer: row.answer,
        solution: row.solution,
        figureSvg: drawing?.svg ?? null,
        metadata: problemMetadata(
          row,
          { grade: row.grade, ...unit[0]! },
          drawing,
          evidence.get(row.externalId),
        ),
      });
    }
  }
  const missing = externalIds.filter((id) => !out.has(id));
  if (missing.length) throw new Error(`다시 만들지 못한 행 ${missing.length}`);
  return out;
}
