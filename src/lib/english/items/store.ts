/**
 * 문항 표 쓰기 — 원본 하나의 초안을 표에 맞춘다(새로 · 바뀜 · 같음 · 빠짐). 같은 것을 두 번 돌려도 하나다.
 *
 * 계획과 쓰기가 같은 함수다 — `write` 가 거짓이면 무엇이 바뀔지만 센다. 코드 · 교사가 고친 칸 · 글이 그대로인 분류는 지킨다.
 * 원본에서 빠진 문항은 지우지 않고 `removed_at` 을 적는다(코드를 다른 문항에 다시 주지 않게).
 * 🔴 SQL 매개변수마다 형을 적는다(`practice/store.ts` 머리말). 표가 없으면 `PracticeUnavailableError`.
 */
import { createHash, randomInt } from "node:crypto";
import { ENGLISH_GRADES } from "@/contracts/english.contract";
import {
  englishItemMetadataSchema,
  type EnglishItemPatch,
  type EnglishItemRef,
} from "@/contracts/englishItem.contract";
import {
  PROBLEM_CODE_ALPHABET,
  PROBLEM_CODE_SUFFIX_LENGTH,
} from "@/contracts/problemCode.contract";
import { canonicalJson } from "../listening/practice/setStore";
import type {
  PracticeDatabase,
  PracticeSql,
} from "../listening/practice/store";
import {
  composeEnglishItem,
  readClassification,
  readEdits,
  searchTextOf,
} from "./compose";
import {
  ENGLISH_ITEM_MEASURE_VERSION,
  type EnglishItemDraft,
  type EnglishItemSetDraft,
} from "./draft";

const sha256 = (value: unknown) =>
  createHash("sha256").update(canonicalJson(value)).digest("hex");

export function englishItemCode(
  skill: EnglishItemSetDraft["skill"],
  grade: EnglishItemSetDraft["grade"],
  random: (below: number) => number = randomInt,
): string {
  const at = ENGLISH_GRADES.indexOf(grade);
  const suffix = Array.from(
    { length: PROBLEM_CODE_SUFFIX_LENGTH },
    () => PROBLEM_CODE_ALPHABET[random(PROBLEM_CODE_ALPHABET.length)],
  ).join("");
  return `E${skill === "listening" ? "L" : "R"}${at < 3 ? 1 : 2}${(at % 3) + 1}-${suffix}`;
}

interface StoredRow {
  code: string;
  item_id: string;
  version: number;
  number: number;
  content_sha256: string;
  edits: unknown;
  classified: unknown;
  classify_state: "waiting" | "done" | "failed";
  classify_tries: number;
  row_sha256: string;
  removed: boolean;
}

/**
 * 지문 세트의 문항에는 번호가 없다 — 이미 있는 줄과 맞대어 앞서 붙인 이름을 돌려준다. 글이 그대로면 자리가 옮겨져도 그 문항이고,
 * 글이 바뀌었으면 같은 자리에 남은 줄이 그 문항이다. 둘 다 아니면 새 문항이라 글의 지문으로 이름을 짓는다.
 */
export function keepQuestionIds(
  items: readonly EnglishItemDraft[],
  stored: readonly Pick<
    StoredRow,
    "item_id" | "number" | "content_sha256" | "removed"
  >[],
): EnglishItemDraft[] {
  const left = [...stored].sort(
    (a, b) => Number(a.removed) - Number(b.removed) || a.number - b.number,
  );
  const take = (test: (row: (typeof left)[number]) => boolean) => {
    const at = left.findIndex(test);
    return at < 0 ? null : left.splice(at, 1)[0].item_id;
  };
  const ids = items.map((item) =>
    take((row) => row.content_sha256 === item.contentSha256),
  );
  items.forEach((item, index) => {
    ids[index] ??= take((row) => !row.removed && row.number === item.number);
  });
  const used = new Set([
    ...stored.map((row) => row.item_id),
    ...ids.filter((id) => id !== null),
  ]);
  return items.map((item, index) => {
    let itemId = ids[index];
    for (let n = 1; !itemId; n++) {
      const name = `q-${item.contentSha256.slice(0, 16)}${n > 1 ? `-${n}` : ""}`;
      if (!used.has(name)) itemId = name;
    }
    used.add(itemId);
    return { ...item, itemId };
  });
}

export interface EnglishItemSyncResult {
  added: number;
  changed: number;
  same: number;
  removed: number;
  /** 표에 더 새 판이 이미 있다 — 아무것도 하지 않았다 */
  stale: boolean;
}

const COLUMNS = `code text, store text, set_id uuid, version int, item_id text, skill text, owner_id uuid, branch_id uuid,
  "national" boolean, grade text, difficulty text, type text, theme text, ability text, origin text,
  source_year smallint, source_round smallint, number smallint, set_title text, set_item_count smallint,
  set_duration_ms int, family text, family_order smallint, prompt text, words int, words_per_minute smallint,
  duration_ms int, grammar text[], search text, assignable boolean, blocked_reason text, metadata jsonb,
  content_sha256 text, measured_version smallint, classify_state text, classify_tries smallint, classified jsonb,
  row_sha256 text, source_updated_at timestamptz`;
const NAMES = COLUMNS.split(",").map((column) => column.trim().split(" ")[0]);
/** 다시 쓸 때도 바꾸지 않는 칸 — 코드와 그 문항이 누구인지 */
const FIXED = new Set(["code", "store", "set_id", "item_id", "skill"]);

type Record_ = ReturnType<typeof recordOf>;
function recordOf(
  set: EnglishItemSetDraft,
  item: EnglishItemDraft,
  code: string,
  stored: StoredRow | null,
  parentCode: string | null,
) {
  // 글이 바뀌었으면 앞의 분류는 다른 글의 것이다
  const unchanged = stored?.content_sha256 === item.contentSha256;
  const classified = unchanged ? readClassification(stored.classified) : null;
  const { type, difficulty, theme, metadata } = composeEnglishItem(
    parentCode
      ? {
          ...item,
          metadata: {
            ...item.metadata,
            source: { ...item.metadata.source, parentCode },
          },
        }
      : item,
    classified,
    readEdits(stored?.edits),
  );
  const shape =
    metadata.skill === "reading" ? metadata.passage : metadata.script;
  const audio = metadata.skill === "listening" ? metadata.audio : null;
  const row = {
    code,
    store: set.store,
    set_id: set.setId,
    version: set.version,
    item_id: item.itemId,
    skill: set.skill,
    owner_id: set.ownerId,
    branch_id: set.branchId,
    national: set.national,
    grade: set.grade,
    difficulty,
    type,
    theme,
    ability: metadata.ability,
    origin: item.origin,
    source_year: metadata.source.year,
    source_round: metadata.source.round,
    number: item.number,
    set_title: set.title,
    set_item_count: set.items.length,
    set_duration_ms: set.durationMs,
    family: set.family,
    family_order: set.familyOrder,
    prompt: item.prompt,
    words: shape.words,
    words_per_minute: audio?.wordsPerMinute
      ? Math.round(audio.wordsPerMinute)
      : null,
    duration_ms: audio?.durationMs ?? null,
    grammar: shape.grammar,
    search: searchTextOf({
      code,
      prompt: item.prompt,
      setTitle: set.title,
      theme,
      metadata,
    }),
    assignable: item.assignable,
    blocked_reason: item.blockedReason,
    metadata,
    content_sha256: item.contentSha256,
    measured_version: ENGLISH_ITEM_MEASURE_VERSION,
    classify_state: classified
      ? "done"
      : unchanged && stored.classify_state === "failed"
        ? "failed"
        : "waiting",
    classify_tries: unchanged ? Number(stored.classify_tries) : 0,
    classified,
    source_updated_at: set.updatedAt,
  };
  return { ...row, row_sha256: sha256(row) };
}

async function freshCodes(
  tx: PracticeSql,
  set: EnglishItemSetDraft,
  count: number,
  random?: (below: number) => number,
): Promise<string[]> {
  const codes = new Set<string>();
  for (let round = 0; codes.size < count; round++) {
    if (round > 20) throw new Error("남은 영어 문항 코드가 없습니다.");
    const made = new Set<string>();
    while (made.size < count - codes.size)
      made.add(englishItemCode(set.skill, set.grade, random));
    const taken = await tx.query<{ code: string }>(
      `SELECT code FROM english_item WHERE code = ANY($1::text[])`,
      [[...made]],
    );
    for (const { code } of taken) made.delete(code);
    for (const code of made) codes.add(code);
  }
  return [...codes];
}

/** 같은 자료를 두 요청이 같이 저장해도 한 번에 하나씩 — 거래가 끝나면 풀린다. 결과가 void 인 함수라 FROM 에 둔다 */
export async function lockEnglishItemSet(
  tx: PracticeSql,
  setId: string,
): Promise<void> {
  await tx.query(
    `SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended($1::text, 0))`,
    [`english-item:${setId}`],
  );
}

/** 이미 열린 거래 안에서 맞춘다 */
export async function syncEnglishItemsIn(
  tx: PracticeSql,
  set: EnglishItemSetDraft,
  options: { write: boolean; random?: (below: number) => number },
): Promise<EnglishItemSyncResult> {
  if (options.write) await lockEnglishItemSet(tx, set.setId);
  const stored = await tx.query<StoredRow>(
    `SELECT code, item_id, version, number, content_sha256, edits, classified, classify_state, classify_tries, row_sha256,
       removed_at IS NOT NULL AS removed
     FROM english_item WHERE store = $1::text AND set_id = $2::uuid`,
    [set.store, set.setId],
  );
  const result: EnglishItemSyncResult = {
    added: 0,
    changed: 0,
    same: 0,
    removed: 0,
    stale: stored.some((row) => Number(row.version) > set.version),
  };
  if (result.stale) return result;
  const parents = new Map(
    set.family && set.familyOrder > 0
      ? (
          await tx.query<{ number: number; code: string }>(
            `SELECT number, code FROM english_item
             WHERE family = $1::text AND family_order = 0 AND removed_at IS NULL`,
            [set.family],
          )
        ).map((row) => [Number(row.number), row.code] as const)
      : [],
  );
  const items =
    set.store === "question_set"
      ? keepQuestionIds(
          set.items,
          stored.map((row) => ({ ...row, number: Number(row.number) })),
        )
      : set.items;
  const byItem = new Map(stored.map((row) => [row.item_id, row]));
  const missing = items.filter((item) => !byItem.has(item.itemId)).length;
  const codes = missing
    ? await freshCodes(tx, set, missing, options.random)
    : [];
  const writes: Record_[] = [];
  for (const item of items) {
    const row = byItem.get(item.itemId) ?? null;
    byItem.delete(item.itemId);
    const record = recordOf(
      set,
      item,
      row?.code ?? codes.pop()!,
      row,
      parents.get(item.number) ?? null,
    );
    if (row && !row.removed && row.row_sha256 === record.row_sha256)
      result.same++;
    else {
      if (row) result.changed++;
      else result.added++;
      writes.push(record);
    }
  }
  const gone = [...byItem.values()].filter((row) => !row.removed);
  result.removed = gone.length;
  if (!options.write) return result;
  if (writes.length)
    await tx.query(
      `INSERT INTO english_item (${NAMES.join(", ")})
       SELECT ${NAMES.map((name) => `r.${name}`).join(", ")} FROM jsonb_to_recordset($1::jsonb) AS r(${COLUMNS})
       ON CONFLICT (store, set_id, item_id) DO UPDATE SET
         ${NAMES.filter((name) => !FIXED.has(name))
           .map((name) => `${name} = EXCLUDED.${name}`)
           .join(", ")}, updated_at = now(), removed_at = NULL`,
      [JSON.stringify(writes)],
    );
  if (gone.length)
    await tx.query(
      `UPDATE english_item SET removed_at = now(), updated_at = now() WHERE code = ANY($1::text[])`,
      [gone.map((row) => row.code)],
    );
  return result;
}

export const syncEnglishItems = (
  db: PracticeDatabase,
  set: EnglishItemSetDraft,
  options: { write: boolean; random?: (below: number) => number },
): Promise<EnglishItemSyncResult> =>
  options.write
    ? db.transaction((tx) => syncEnglishItemsIn(tx, set, options))
    : syncEnglishItemsIn(db, set, options);

/** 원본이 지워졌다 — 거둔(계획이면 거둘) 줄 수 */
export async function removeEnglishItems(
  db: PracticeSql,
  ref: Pick<EnglishItemRef, "store" | "setId">,
  write = true,
): Promise<number> {
  const where = `store = $1::text AND set_id = $2::uuid AND removed_at IS NULL`;
  const rows = await db.query<{ code: string }>(
    write
      ? `UPDATE english_item SET removed_at = now(), updated_at = now() WHERE ${where} RETURNING code`
      : `SELECT code FROM english_item WHERE ${where}`,
    [ref.store, ref.setId],
  );
  return rows.length;
}

/**
 * 교사가 고친 칸을 얹는다. 🔴 누가 고칠 수 있는지는 보지 않는다 — 부르는 쪽(`http.ts`)이 먼저 가른다.
 * 줄에 이미 합쳐진 값 위에 얹으면 되므로 원본을 다시 읽지 않는다.
 */
export async function editEnglishItem(
  db: PracticeDatabase,
  code: string,
  patch: EnglishItemPatch,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [row] = await tx.query<{
      type: EnglishItemDraft["type"];
      difficulty: EnglishItemDraft["difficulty"];
      theme: Parameters<typeof searchTextOf>[0]["theme"];
      prompt: string;
      set_title: string;
      metadata: unknown;
      edits: unknown;
    }>(
      `SELECT type, difficulty, theme, prompt, set_title, metadata, edits FROM english_item
       WHERE code = $1::text AND removed_at IS NULL FOR UPDATE`,
      [code],
    );
    if (!row) return false;
    const next = composeEnglishItem(
      {
        type: row.type,
        difficulty: row.difficulty,
        metadata: englishItemMetadataSchema.parse(row.metadata),
      },
      null,
      patch,
    );
    const theme = patch.theme === undefined ? row.theme : patch.theme;
    // 앞서 고쳐 둔 평가 요소는 유형을 바꿔도 남는다
    const edits = { ...readEdits(row.edits), ...patch };
    if (edits.ability !== undefined) next.metadata.ability = edits.ability;
    await tx.query(
      `UPDATE english_item SET type = $2::text, difficulty = $3::text, theme = $4::text, ability = $5::text,
         metadata = $6::jsonb, edits = $7::jsonb, search = $8::text, row_sha256 = $9::text, updated_at = now()
       WHERE code = $1::text`,
      [
        code,
        next.type,
        next.difficulty,
        theme,
        next.metadata.ability,
        JSON.stringify(next.metadata),
        JSON.stringify(edits),
        searchTextOf({
          code,
          prompt: row.prompt,
          setTitle: row.set_title,
          theme,
          metadata: next.metadata,
        }),
        // 다음에 맞출 때 «바뀜»으로 한 번 다시 쓰인다
        "0".repeat(64),
      ],
    );
    return true;
  });
}
