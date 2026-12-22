/** 서술형 — 등록된 추론 문형의 아직 안 쓴 사례를 공식 생성 · 독립 검산 · 보관 준비 경로로만 낸다. */
import type { Difficulty } from "../../../../src/contracts/difficulty";
import type {
  ExamStudyDraft,
  ExamStudyFamily,
} from "../../../../src/contracts/examStudy.contract";
import { reasoningAdoptionRequestSchema } from "../../../../src/contracts/reasoningAdoption.contract";
import {
  reasoningChecksFor,
  type PreparedReasoningItem,
} from "../../../../src/lib/examStudy/adoptReasoningCore";
import { loadReasoningCollections } from "../../../../src/lib/examStudy/families/reasoning/collections";
import { generateExamStudy } from "../../../../src/lib/examStudy/generate";
import { seedFrom, sha256 } from "../../../../src/lib/examStudy/identity";
import { writtenEditorialVersion } from "../../../../src/lib/examStudy/registryCore";
import { loadStudyFamilies } from "../../../../src/lib/examStudy/runtime";
import { renderFigureSpec } from "../../../../src/lib/figure/renderFigureSpec";
import type { Existing } from "./candidates";
import { existingKeys } from "./candidates";
import { skeleton, strictKey, semanticKey } from "./keys";

export type ReasoningCase = {
  family: ExamStudyFamily;
  index: number;
  externalId: string;
  difficulty: Difficulty;
  skeleton: string;
};

/** 운영에 승인된 문형의 사례 가운데, 본문 · 조건이 아직 없는 것. 유한 문형만(전수가 되는 것만) 쓴다. */
export async function freshReasoningCases(rows: readonly Existing[]) {
  const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
  const mine = rows.filter((r) => r.f?.startsWith("reasoning:"));
  const used = new Set(mine.map((r) => r.x));
  const known = existingKeys(mine);
  const stock = new Set(
    mine.filter((r) => r.st === "approved" && r.ok).map((r) => r.f),
  );
  const cases: ReasoningCase[] = [];
  for (const family of REASONING_STUDY_FAMILIES) {
    const key = `reasoning:${family.id}`;
    if (!stock.has(key) || family.paramDomain.kind !== "finite") continue;
    const seen = new Set<string>();
    for (
      let index = 0;
      index < Math.min(family.paramDomain.size, 40);
      index += 1
    ) {
      const draft = family.generate(index, 0);
      const figure = draft.figureSpec ? JSON.stringify(draft.figureSpec) : "";
      const externalId = `reasoning:${sha256([family.id, family.canonicalParams(draft)])}`;
      const semantic = semanticKey(key, draft.content, draft.answer, figure);
      if (
        used.has(externalId) ||
        seen.has(semantic) ||
        known.strict.has(strictKey(draft.content, draft.answer, "")) ||
        (!figure && known.semantic.has(semantic))
      )
        continue;
      seen.add(semantic);
      cases.push({
        family,
        index,
        externalId,
        difficulty: draft.difficulty,
        skeleton: skeleton(draft.content),
      });
    }
  }
  return cases;
}

async function prepare(draft: ExamStudyDraft) {
  if (!draft.figureSpec) return { ok: true as const, figureSvg: null };
  const drawn = await renderFigureSpec(draft.figureSpec, { strict: true });
  return drawn.ok
    ? { ok: true as const, figureSvg: drawn.svg }
    : { ok: false as const, reason: drawn.error };
}

/**
 * 화면의 «문제은행에 보관»과 같은 길: 생성 → 검산 → 보관 준비. 고른 사례가 아니면 그 사례는 못 낸 것으로 돌려준다.
 * 한 번의 요청은 씨앗 하나를 문형들이 같이 쓴다 — 같은 씨앗으로 닿는 사례끼리 묶어 30개씩 부른다.
 */
export async function prepareReasoning(
  cases: readonly ReasoningCase[],
  onItem: (c: ReasoningCase, item: PreparedReasoningItem | null) => void,
) {
  const families = await loadStudyFamilies();
  const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
  const checks = reasoningChecksFor(REASONING_STUDY_FAMILIES);
  const groups = new Map<string, ReasoningCase[]>();
  for (const c of cases) {
    const { family } = c;
    const size =
      family.paramDomain.kind === "finite" ? family.paramDomain.size : 1;
    const start =
      seedFrom(
        `${family.id}@${writtenEditorialVersion(family.id) ?? family.version}`,
      ) % size;
    const key = `${family.course}|${(c.index - start + size) % size}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  for (const [key, group] of groups)
    for (let at = 0; at < group.length; at += 30) {
      const chunk = group.slice(at, at + 30);
      const [course, seed] = key.split("|");
      const current = await generateExamStudy(
        {
          course,
          familyIds: chunk.map((c) => c.family.id),
          seed: Number(seed),
          count: chunk.length,
          format: "서술형",
          maxPerFamily: 1,
        },
        { prepare, families },
      );
      const items = new Map<string, PreparedReasoningItem>();
      if (current.status === "complete") {
        const request = reasoningAdoptionRequestSchema.parse({
          recipe: current.recipe,
          expectedDigest: current.digest,
          itemIds: current.questions.map((q) => q.id),
        });
        for (const item of checks.prepareReasoningAdoption(request, current))
          items.set(item.externalId, item);
      }
      for (const c of chunk) onItem(c, items.get(c.externalId) ?? null);
    }
}
