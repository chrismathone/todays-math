/**
 * 문항 표의 원본 다섯을 읽어 표에 맞춘다 — 저장한 뒤(`capture.ts`)와 채우기 도구(`scripts/english-items/backfill.ts`)가 같은 길을 쓴다.
 *
 * 저장하는 쪽은 «이 자료가 바뀌었다»만 알리고, 값은 여기서 원본 표를 다시 읽어 짓는다. 그래서 알림이 겹치거나 늦어도 표에는 그때의
 * 원본이 남는다. 읽을 수 없는 원본은 던지지 않고 까닭을 돌려준다 — 이미 있던 줄은 거둔다.
 */
import { z } from "zod";
import {
  englishGradeSchema,
  englishQuestionSchema,
  englishSetMetaSchema,
  englishSetSourceSchema,
} from "@/contracts/english.contract";
import {
  ENGLISH_ITEM_STORES,
  type EnglishItemRef,
} from "@/contracts/englishItem.contract";
import { listeningDraftSchema } from "@/contracts/englishListeningHttp.contract";
import { listeningPracticeSetSchema } from "@/contracts/listeningPractice.contract";
import { listeningBankSetSchema } from "@/contracts/listeningPracticeBank.contract";
import type {
  PracticeDatabase,
  PracticeSql,
} from "../listening/practice/store";
import { readingUnitItemDrafts } from "../reading-bank/itemDrafts";
import { readCurrentReadingUnit } from "../reading-bank/store";
import {
  listeningItemDrafts,
  practiceItemDrafts,
  questionItemDrafts,
  type EnglishItemSetDraft,
} from "./draft";
import {
  lockEnglishItemSet,
  removeEnglishItems,
  syncEnglishItemsIn,
  type EnglishItemSyncResult,
} from "./store";

export type EnglishItemStore = EnglishItemRef["store"];
export { ENGLISH_ITEM_STORES };
export type EnglishItemSetRef = Pick<EnglishItemRef, "store" | "setId">;

export type EnglishItemSource =
  | { state: "ready"; set: EnglishItemSetDraft }
  | { state: "skipped"; reason: string }
  /** 원본이 없다(지웠다) */
  | { state: "gone" };

const UNREADABLE = "지금 형식으로 읽을 수 없는 자료입니다.";
/** 시간대가 없는 칸은 UTC 로 적혀 있다 */
const UTC = (column: string) =>
  `to_char(${column}, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** 서비스 전체의 세트 — 회차 세트와 은행 묶음. 거둔 묶음은 없는 원본이다 */
async function readSharedSet(
  db: PracticeSql,
  setId: string,
  from: "practice" | "bank",
): Promise<EnglishItemSource> {
  const [row] = await db.query<{
    version: number;
    document: unknown;
    updated_at: string;
  }>(
    `SELECT s.current_version AS version, v.document, ${UTC("s.updated_at AT TIME ZONE 'UTC'")} AS updated_at
     FROM english_listening_${from}_set s
     JOIN english_listening_${from}_set_version v ON v.set_id = s.id AND v.version = s.current_version
     WHERE s.id = $1::uuid${from === "bank" ? " AND s.retired_at IS NULL" : ""}`,
    [setId],
  );
  if (!row) return { state: "gone" };
  const set = (
    from === "bank" ? listeningBankSetSchema : listeningPracticeSetSchema
  ).safeParse(row.document);
  return set.success
    ? {
        state: "ready",
        set: practiceItemDrafts({
          set: set.data,
          version: Number(row.version),
          updatedAt: row.updated_at,
        }),
      }
    : { state: "skipped", reason: UNREADABLE };
}

async function readListeningSet(
  db: PracticeSql,
  setId: string,
): Promise<EnglishItemSource> {
  const [row] = await db.query<{
    document: unknown;
    published: boolean;
    updated_at: string;
  }>(
    `SELECT s.document, ${UTC("s.updated_at")} AS updated_at,
       EXISTS (SELECT 1 FROM english_listening_publication p
         WHERE p.set_id = s.id AND p.withdrawn_at IS NULL
           AND p.source_revision = (s.document->>'revision')::int) AS published
     FROM english_listening_set s WHERE s.id = $1::uuid AND s.deleted_at IS NULL`,
    [setId],
  );
  if (!row) return { state: "gone" };
  const document = listeningDraftSchema.safeParse(row.document);
  if (!document.success) return { state: "skipped", reason: UNREADABLE };
  const draft = listeningItemDrafts({
    document: document.data,
    published: row.published,
    updatedAt: row.updated_at,
  });
  return draft.ok
    ? { state: "ready", set: draft.set }
    : { state: "skipped", reason: draft.reason };
}

const questionRowSchema = z.object({
  id: z.uuid(),
  revision: z.coerce.number().int().positive(),
  ownerId: z.uuid(),
  branchId: z.uuid().nullable(),
  grade: englishGradeSchema,
  school: z.string(),
  examTitle: z.string(),
  title: z.string(),
  source: englishSetSourceSchema,
  passage: z.string(),
  questions: z.array(englishQuestionSchema).min(1),
  // 만든 조건은 없거나 옛 꼴이어도 문항은 읽는다
  meta: englishSetMetaSchema.nullable().catch(null),
  updatedAt: z.string(),
});

async function readQuestionSet(
  db: PracticeSql,
  setId: string,
): Promise<EnglishItemSource> {
  // 학교 · 시험 이름은 부모 시험의 것이라 둘 가운데 나중에 고친 때를 적는다
  const [row] = await db.query<object>(
    `SELECT q.id::text AS id, q.revision, e.user_id::text AS "ownerId", e.branch_id::text AS "branchId", e.grade, e.school,
       e.title AS "examTitle", q.title, q.source, q.passage, q.questions, q.meta, ${UTC("q.updated_at")} AS "updatedAt"
     FROM english_question_set q JOIN english_exam e ON e.id = q.exam_id WHERE q.id = $1::uuid`,
    [setId],
  );
  if (!row) return { state: "gone" };
  const stored = questionRowSchema.safeParse(row);
  return stored.success
    ? { state: "ready", set: questionItemDrafts(stored.data) }
    : { state: "skipped", reason: UNREADABLE };
}

/** 은행 지문 — 거둔 지문은 없는 원본이다 */
async function readBankUnit(
  db: PracticeSql,
  unitId: string,
): Promise<EnglishItemSource> {
  const found = await readCurrentReadingUnit(db, unitId);
  if (!found) return { state: "gone" };
  return found.unit
    ? { state: "ready", set: readingUnitItemDrafts(found) }
    : { state: "skipped", reason: UNREADABLE };
}

const READ = {
  practice_set: (db, setId) => readSharedSet(db, setId, "practice"),
  bank_set: (db, setId) => readSharedSet(db, setId, "bank"),
  listening_set: readListeningSet,
  question_set: readQuestionSet,
  reading_unit: readBankUnit,
} satisfies Record<
  EnglishItemStore,
  (db: PracticeSql, setId: string) => Promise<EnglishItemSource>
>;
export const readEnglishItemSource = (
  db: PracticeSql,
  ref: EnglishItemSetRef,
): Promise<EnglishItemSource> => READ[ref.store](db, ref.setId);

export type EnglishItemRefreshResult =
  | ({
      state: "ready";
      dropped: EnglishItemSetDraft["dropped"];
    } & EnglishItemSyncResult)
  | { state: "skipped"; reason: string; removed: number }
  | { state: "gone"; removed: number };

async function refresh(
  tx: PracticeSql,
  ref: EnglishItemSetRef,
  write: boolean,
): Promise<EnglishItemRefreshResult> {
  // 읽기 전에 잠근다 — 두 저장이 겹쳐도 늦게 도는 쪽이 새 원본을 읽는다
  if (write) await lockEnglishItemSet(tx, ref.setId);
  const source = await readEnglishItemSource(tx, ref);
  if (source.state === "ready")
    return {
      state: "ready",
      dropped: source.set.dropped,
      ...(await syncEnglishItemsIn(tx, source.set, { write })),
    };
  return { ...source, removed: await removeEnglishItems(tx, ref, write) };
}

/** 원본 하나를 표에 맞춘다. `write` 가 거짓이면 무엇이 바뀔지만 센다. */
export const refreshEnglishItems = (
  db: PracticeDatabase,
  ref: EnglishItemSetRef,
  options: { write: boolean },
): Promise<EnglishItemRefreshResult> =>
  options.write
    ? db.transaction((tx) => refresh(tx, ref, true))
    : refresh(db, ref, false);

/** 볼 원본의 번호 — 표에만 남은 것(원본이 지워진 것)도 든다. 실제 기출이 변형보다 앞이라 변형이 제 원본의 코드를 찾는다. */
export async function listEnglishItemSets(
  db: PracticeSql,
  store: EnglishItemStore,
): Promise<string[]> {
  const SETS: Record<EnglishItemStore, string> = {
    practice_set: `SELECT id, CASE origin WHEN 'original' THEN 0 ELSE 1 END AS at FROM english_listening_practice_set`,
    bank_set: `SELECT id, 0 AS at FROM english_listening_bank_set WHERE retired_at IS NULL`,
    listening_set: `SELECT id, 0 AS at FROM english_listening_set WHERE deleted_at IS NULL`,
    question_set: `SELECT id, 0 AS at FROM english_question_set`,
    reading_unit: `SELECT id, 0 AS at FROM english_reading_bank_unit WHERE retired_at IS NULL`,
  };
  const rows = await db.query<{ id: string }>(
    `SELECT id::text AS id FROM (
       SELECT id, min(at) AS at FROM (
         ${SETS[store]}
         UNION ALL
         SELECT set_id, 2 FROM english_item WHERE store = $1::text AND removed_at IS NULL
       ) every GROUP BY id
     ) sets ORDER BY at, id`,
    [store],
  );
  return rows.map((row) => row.id);
}

/** 시험의 이름이 바뀌었거나 시험째 지워졌다 — 그 시험에 든 세트와, 표에만 남은 이 사람의 세트 */
export async function listExamItemSets(
  db: PracticeSql,
  examId: string,
  ownerId: string,
): Promise<string[]> {
  const rows = await db.query<{ id: string }>(
    `SELECT id::text AS id FROM english_question_set WHERE exam_id = $1::uuid
     UNION
     SELECT i.set_id::text FROM english_item i
     WHERE i.store = 'question_set' AND i.owner_id = $2::uuid AND i.removed_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM english_question_set q WHERE q.id = i.set_id)`,
    [examId, ownerId],
  );
  return rows.map((row) => row.id);
}
