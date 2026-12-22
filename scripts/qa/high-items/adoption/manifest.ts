/**
 * 공통수학1 원작의 채택 명부. 문항마다 «어떤 생성 요청으로 만들었나»와 저장할 행 전체의 지문을 적는다.
 *
 * 본문은 싣지 않는다. 저장할 때 코드가 같은 요청으로 다시 만들고, 지문이 글자 하나까지 같을 때만 쓴다.
 * 저장한 뒤의 승인 · 되돌리기는 생성 코드를 부르지 않고 DB의 행을 같은 지문과 견준다. 그래서 나중에
 * 유형을 고치거나 더해도 이미 넣은 행을 다룰 수 있다.
 */
import type { Difficulty } from "@/contracts/difficulty";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import { highItemAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { prepareHighAdoption } from "@/lib/examStudy/adoptHigh";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { generate } from "@/lib/examStudy/serve";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import type { HighEngineEntry } from "@/lib/problem/engineProvenance";
import { sha256 } from "../../../db/problem-actual-format";
import { stableJson } from "../../../import/protected-question-maintenance";
import { textKey } from "../shape";

export const ITEMS_VERSION = "high-common1-items-v1";
export const MANIFEST_PATH =
  "scripts/qa/reports/high-common1-items/manifest.json.gz";
export const COURSE = "공통수학1";
export const FORMATS = {
  객관식: "multiple_choice",
  단답형: "short_answer",
  서술형: "descriptive",
} as const;
export type Format = keyof typeof FORMATS;

/** 저장되는 행의 모든 칸. DB에서 읽은 행과 방금 만든 문항이 같은 꼴이다. */
export type Stored = {
  externalId: string;
  familyKey: string;
  grade: string;
  chapter: string;
  section: string;
  difficulty: string;
  problemType: string;
  questionType: string;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
  actualFormat: string | null;
  actualFormatDigest: string | null;
  metadata: ProblemMetadata | null;
};
export type ItemRow = {
  externalId: string;
  familyId: string;
  familyKey: string;
  difficulty: Difficulty;
  rowDigest: string;
  /** 표기 차이까지 지운 발문의 지문 */
  textDigest: string;
};
/** 한 차시 · 한 형식. 저장과 승인의 거래 하나이다. */
export type Batch = {
  key: string;
  lesson: string;
  chapter: string;
  section: string;
  unitId: string;
  format: Format;
  familyIds: string[];
  /** 씨앗마다 생성 결과의 지문. 문항은 familyIds의 유형마다 하나씩이다. */
  recipes: { seed: number; digest: string; externalIds: string[] }[];
  rows: ItemRow[];
};
export type ItemManifest = {
  version: typeof ITEMS_VERSION;
  course: typeof COURSE;
  formatVersion: string;
  batches: Batch[];
};

export const rowDigest = (r: Stored) =>
  sha256(
    stableJson(
      JSON.parse(
        JSON.stringify([
          ITEMS_VERSION,
          r.externalId,
          r.familyKey,
          r.grade,
          r.chapter,
          r.section,
          r.difficulty,
          r.problemType,
          r.questionType,
          r.content,
          r.answer,
          r.solution,
          r.figureSvg,
          r.actualFormat,
          r.actualFormatDigest,
          r.metadata,
        ]),
      ),
    ),
  );
export const textDigest = (content: string) => sha256(textKey(content));
export const storedOf = ({ unit, ...item }: PendingAdoptionItem): Stored => ({
  ...item,
  grade: unit.grade,
  chapter: unit.chapter,
  section: unit.section,
});
export const rowOf = (item: PendingAdoptionItem): ItemRow => ({
  externalId: item.externalId,
  familyId: item.metadata.typeKey!,
  familyKey: item.familyKey,
  difficulty: item.difficulty,
  rowDigest: rowDigest(storedOf(item)),
  textDigest: textDigest(item.content),
});

/**
 * 제품의 생성 · 채택 준비를 그대로 지나 다시 만든다. 이 묶음의 유형만 등록부로 넘기므로, 다른 차시를
 * 더해도 등록부의 판 번호가 바뀌지 않는다.
 */
export async function replay(
  familyIds: readonly string[],
  format: Format,
  seed: number,
) {
  const families = familyIds.map((id) => {
    const family = highItemFamilies().find((f) => f.id === id);
    if (!family) throw new Error(`등록부에 없는 유형: ${id}`);
    return family;
  });
  const current = await generate(
    new Request("http://localhost/high"),
    {
      course: COURSE,
      familyIds: [...familyIds],
      seed,
      count: familyIds.length,
      format,
      maxPerFamily: 1,
    },
    families,
  );
  const input = highItemAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((q) => q.id),
  });
  return {
    digest: current.digest,
    items: prepareHighAdoption(families, input, current),
  };
}

/** 묶음 전체를 다시 만들어 명부의 지문과 견준다. 하나라도 다르면 던진다. */
export async function replayBatch(b: Batch): Promise<PendingAdoptionItem[]> {
  const wanted = new Map(b.rows.map((r) => [r.externalId, r]));
  const out: PendingAdoptionItem[] = [];
  for (const recipe of b.recipes) {
    const made = await replay(b.familyIds, b.format, recipe.seed);
    if (made.digest !== recipe.digest)
      throw new Error(
        `${b.key} 씨앗 ${recipe.seed}: 생성 결과가 명부와 다르다`,
      );
    for (const item of made.items) {
      const want = wanted.get(item.externalId);
      if (
        !want ||
        !recipe.externalIds.includes(item.externalId) ||
        item.unit.section !== b.section ||
        stableJson(want) !== stableJson(rowOf(item))
      )
        throw new Error(`${item.externalId}: 명부와 다른 문항이다`);
      wanted.delete(item.externalId);
      out.push({ ...item, unit: { ...item.unit, id: b.unitId } });
    }
  }
  if (wanted.size)
    throw new Error(`${b.key}: 다시 만들지 못한 문항 ${wanted.size}개`);
  return out;
}

/** 명부 안의 앞뒤가 맞는가. DB도 생성 코드도 부르지 않는다. */
export function manifestFaults(m: ItemManifest): string[] {
  const out: string[] = [];
  if (m.version !== ITEMS_VERSION || m.course !== COURSE)
    out.push("명부의 판이나 과목이 다르다");
  const rows = m.batches.flatMap((b) => b.rows);
  for (const [name, values] of [
    ["묶음", m.batches.map((b) => b.key)],
    ["외부 ID", rows.map((r) => r.externalId)],
    ["발문", rows.map((r) => r.textDigest)],
  ] as const)
    if (new Set(values).size !== values.length) out.push(`${name} 중복`);
  for (const b of m.batches) {
    const ids = b.recipes.flatMap((r) => r.externalIds);
    if (
      new Set(ids).size !== ids.length ||
      ids.length !== b.rows.length ||
      b.rows.some((r) => !ids.includes(r.externalId))
    )
      out.push(`${b.key}: 생성 요청과 문항이 맞지 않다`);
    if (b.rows.some((r) => !b.familyIds.includes(r.familyId)))
      out.push(`${b.key}: 요청에 없는 유형`);
    if (!(b.format in FORMATS) || !b.key.endsWith(b.format))
      out.push(`${b.key}: 형식`);
  }
  return out;
}

export const entriesOf = (b: Batch): HighEngineEntry[] =>
  b.rows.map((r) => ({
    externalId: r.externalId,
    familyKey: r.familyKey,
    unitId: b.unitId,
    difficulty: r.difficulty,
    questionType: b.format,
  }));
