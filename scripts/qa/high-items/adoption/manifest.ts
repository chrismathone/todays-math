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
import { x1Families } from "@/lib/examStudy/families/high/expansion";
import { highCourseFamilies } from "@/lib/examStudy/families/high/course";
import type { HighItemFamily } from "@/lib/examStudy/families/high/family";
import { HIGH_COURSE_TABLE } from "@/lib/examStudy/families/reasoning/high/courses";
import { generate } from "@/lib/examStudy/serve";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";
import type { HighEngineEntry } from "@/lib/problem/engineProvenance";
import { sha256 } from "../../../db/problem-actual-format";
import { stableJson } from "../../../import/protected-question-maintenance";
import { textKey } from "../shape";

export const ITEMS_VERSION = "high-common1-items-v1";
export const MANIFEST_PATH =
  "scripts/qa/reports/high-common1-items/manifest.json.gz";
/**
 * 확장 판(`highExpansionFamilies`)의 명부. 공개한 판의 명부는 지문(`--manifest-sha`)이 저장 · 공개 · 되돌리기의
 * 근거이므로 묶음을 더하지 않고 따로 적는다. 확장 판의 묶음에만 `edition` 칸이 있다.
 */
export const EXPANSION = {
  edition: "x1",
  version: "high-common1-items-x1",
  path: "scripts/qa/reports/high-common1-items-x1/manifest.json.gz",
} as const;
/**
 * 한 판으로 만드는 과목(공통수학2 부터)의 명부. 과목마다 따로 두고 판 이름이 과목의 폴더 이름이다
 * (`--edition common2`). 공통수학1 의 두 명부(공개한 판 · `x1`)와 그 지문은 이 표와 상관없이 그대로다.
 */
export const COURSE_EDITIONS = Object.fromEntries(
  HIGH_COURSE_TABLE.flatMap((c) =>
    c.folder
      ? [
          [
            c.folder,
            {
              course: c.course,
              version: `high-${c.folder}-items-v1`,
              path: `scripts/qa/reports/high-${c.folder}-items/manifest.json.gz`,
              entries: `src/lib/problem/highItemEntries.${c.folder}.json`,
            },
          ] as const,
        ]
      : [],
  ),
) as Readonly<
  Record<
    string,
    { course: string; version: string; path: string; entries: string }
  >
>;
export type Edition = typeof EXPANSION.edition | (string & {});
const courseEdition = (edition?: string) =>
  edition === undefined || edition === EXPANSION.edition
    ? undefined
    : COURSE_EDITIONS[edition];
export function manifestPath(edition?: string): string {
  if (edition === undefined) return MANIFEST_PATH;
  if (edition === EXPANSION.edition) return EXPANSION.path;
  const c = courseEdition(edition);
  if (c) return c.path;
  throw new Error(`모르는 판: ${edition}`);
}
export const versionOf = (b: { edition?: Edition }) =>
  courseEdition(b.edition)?.version ??
  (b.edition ? EXPANSION.version : ITEMS_VERSION);
export const poolOf = (b: { edition?: Edition }) => {
  const c = courseEdition(b.edition);
  if (c) return highCourseFamilies(c.course);
  return b.edition ? x1Families() : highItemFamilies();
};
export const COURSE = "공통수학1";
/** 묶음 · 명부의 과목. 공통수학1 의 두 판은 `COURSE`다. */
export const courseOf = (b: { edition?: Edition }) =>
  courseEdition(b.edition)?.course ?? COURSE;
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
  /** 보기마다 그림인 객관식만. 없는 행에는 두 칸이 없다(행 지문이 전과 같다). */
  figureUrls?: string[];
  choiceFigureIndex?: number[];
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
  /**
   * 그림(보기 그림 포함)의 지문. 공통수학2 부터, 그림이 있는 행에만 있다. 발문이 «그림과 같이»뿐이고 수가 그림에만
   * 있는 문항은 글이 같아도 다른 문항이다. 공통수학1 의 두 판은 공개한 명부의 지문을 지키려고 이 칸을 두지 않는다.
   */
  figureDigest?: string;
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
  /**
   * 씨앗마다 생성 결과의 지문. 문항은 familyIds의 유형마다 하나씩이다. 확장 판은 유형마다 문항 수가 다를 수
   * 있어, 그 씨앗에서 부른 유형만 `familyIds`에 적는다.
   */
  recipes: {
    seed: number;
    digest: string;
    externalIds: string[];
    familyIds?: string[];
    /**
     * 이 씨앗이 만들지만 이번 공개에서 뺀 문항의 외부 ID(`withheld.json` — 별책 풀이가 한 쪽을 넘는 것).
     * 행이 없고 `externalIds` 에도 없다. 다시 만들 때 이 문항은 건너뛴다.
     */
    withheld?: string[];
  }[];
  rows: ItemRow[];
  /** 확장 판의 묶음에만 있다. */
  edition?: Edition;
};
export type ItemManifest = {
  /** 공통수학1 은 `ITEMS_VERSION` · `EXPANSION.version`, 그 뒤 과목은 `COURSE_EDITIONS`의 판 이름 */
  version: string;
  course: string;
  formatVersion: string;
  batches: Batch[];
};

export const rowDigest = (r: Stored, version: string = ITEMS_VERSION) =>
  sha256(
    stableJson(
      JSON.parse(
        JSON.stringify([
          version,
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
          // 보기마다 그림인 객관식만 — 없는 행의 지문은 이 칸이 생기기 전과 같다.
          ...(r.figureUrls ? [r.figureUrls, r.choiceFigureIndex] : []),
        ]),
      ),
    ),
  );
export const textDigest = (content: string) => sha256(textKey(content));
const seesFigures = (version: string) =>
  Object.values(COURSE_EDITIONS).some((c) => c.version === version);
export const storedOf = ({ unit, ...item }: PendingAdoptionItem): Stored => ({
  ...item,
  grade: unit.grade,
  chapter: unit.chapter,
  section: unit.section,
});
export const rowOf = (
  item: PendingAdoptionItem,
  version: string = ITEMS_VERSION,
): ItemRow => ({
  externalId: item.externalId,
  familyId: item.metadata.typeKey!,
  familyKey: item.familyKey,
  difficulty: item.difficulty,
  rowDigest: rowDigest(storedOf(item), version),
  textDigest: textDigest(item.content),
  ...(seesFigures(version) &&
    (item.figureSvg || item.figureUrls?.length) && {
      figureDigest: sha256(
        JSON.stringify([item.figureSvg ?? null, item.figureUrls ?? []]),
      ),
    }),
});

/**
 * 제품의 생성 · 채택 준비를 그대로 지나 다시 만든다. 이 묶음의 유형만 등록부로 넘기므로, 다른 차시를
 * 더해도 등록부의 판 번호가 바뀌지 않는다.
 */
export async function replay(
  familyIds: readonly string[],
  format: Format,
  seed: number,
  pool: readonly HighItemFamily[] = highItemFamilies(),
  course: string = COURSE,
) {
  const families = familyIds.map((id) => {
    const family = pool.find((f) => f.id === id);
    if (!family) throw new Error(`등록부에 없는 유형: ${id}`);
    return family;
  });
  const current = await generate(
    new Request("http://localhost/high"),
    {
      course: course as typeof COURSE,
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
export async function replayBatch(
  b: Batch,
  /** 시험이 작은 등록부를 줄 때. 없으면 그 판의 등록부(`poolOf`). */
  pool: readonly HighItemFamily[] = poolOf(b),
): Promise<PendingAdoptionItem[]> {
  const wanted = new Map(b.rows.map((r) => [r.externalId, r]));
  const out: PendingAdoptionItem[] = [];
  for (const recipe of b.recipes) {
    const made = await replay(
      recipe.familyIds ?? b.familyIds,
      b.format,
      recipe.seed,
      pool,
      courseOf(b),
    );
    if (made.digest !== recipe.digest)
      throw new Error(
        `${b.key} 씨앗 ${recipe.seed}: 생성 결과가 명부와 다르다`,
      );
    for (const item of made.items) {
      if (recipe.withheld?.includes(item.externalId)) continue;
      const want = wanted.get(item.externalId);
      if (
        !want ||
        !recipe.externalIds.includes(item.externalId) ||
        item.unit.section !== b.section ||
        stableJson(want) !== stableJson(rowOf(item, versionOf(b)))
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
  const own = Object.values(COURSE_EDITIONS).find(
    (c) => c.version === m.version,
  );
  if (
    ![ITEMS_VERSION, EXPANSION.version, ...(own ? [own.version] : [])].includes(
      m.version,
    ) ||
    m.course !== (own?.course ?? COURSE) ||
    m.batches.some((b) => versionOf(b) !== m.version)
  )
    out.push("명부의 판이나 과목이 다르다");
  const rows = m.batches.flatMap((b) => b.rows);
  for (const [name, values] of [
    ["묶음", m.batches.map((b) => b.key)],
    ["외부 ID", rows.map((r) => r.externalId)],
    ["발문", rows.map((r) => r.textDigest + (r.figureDigest ?? ""))],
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
    if (
      b.rows.some((r) => !b.familyIds.includes(r.familyId)) ||
      b.recipes.some((r) =>
        r.familyIds?.some((id) => !b.familyIds.includes(id)),
      )
    )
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
