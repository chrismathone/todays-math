/**
 * 직접 만든 듣기(직접 쓰기 · 파일 · AI)의 발행본을 연습 세트처럼 읽는다 — DB 를 바꾸지 않고 과제로 잇는 길(원장님 2026-12-22).
 *
 * 전국 세트(`setStore.ts`)는 서비스 전체의 것이라 «목록에 있으면 볼 수 있다». 직접 만든 듣기는 만든 선생님의 것이라 다르다:
 * 🔴 판정 없이 읽는 함수를 두지 않는다 — 교사의 길(`list` · `forTeacher` · `picked` · `made`)은 모두 만든 선생님 · 그 지점 관리자
 *    (`withinOwnerScope`), 학생의 길은 `forStudent`(그 자료가 든 과제를 받은 학생) 하나다. 전국 세트의 목록(`PracticeCatalog`)에도
 *    섞지 않는다 — 그 목록은 누가 묻는지 모른다.
 *
 * 세트 번호는 발행 번호이고 발행본은 고쳐지지 않는다(표의 방아쇠). 그래서 푼 것을 번호로 기억해 두고, 열려 있는지 — 지운 자료 ·
 * 거둔 발행본 · 이용 허락을 거둔 자료가 아닌지 — 만 요청마다 다시 본다. 발행한 뒤 자료를 고치는 중이어도 과제는 발행한 때 그대로다.
 */
import type {
  EnglishListeningDocument,
  ListeningQuestion,
} from "@/contracts/englishListening.contract";
import {
  listeningDraftSchema,
  type ListeningDraft,
} from "@/contracts/englishListeningHttp.contract";
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  LISTENING_PRACTICE_GRADES,
} from "@/contracts/listeningPractice.contract";
import {
  ownListeningSetSchema,
  type MadeListeningSet,
  type OwnListeningSet,
  type OwnListeningSetSummary,
} from "@/contracts/listeningPracticeOwn.contract";
import { withinOwnerScope, type ScopeViewer } from "@/lib/ownerScope";
import { isKnownExternalListeningDocument } from "../externalSourcePolicy";
import { carriesNationalListening } from "../nationalImport";
import { validateListeningPublication } from "../publication";
import { spokenScript } from "../script";
import { addDays, HOMEWORK_LATE_DAYS, planForDate } from "./homework";
import { PRACTICE_STORE_NAMESPACE, practiceStoreUuid } from "./setStore";
import { studentHomeworks, type PracticeSql } from "./store";

/** 발행본은 고쳐지지 않는다 */
export const OWN_SET_VERSION = 1;
const LIST_LIMIT = 200;

export interface OwnPracticeSet {
  set: OwnListeningSet;
  version: typeof OWN_SET_VERSION;
  media: {
    /** 음원이 매달린 듣기 자료(`english_listening_set`) */
    carrierSetId: string;
    audio: { assetId: string; durationMs: number }[];
  };
}

/** 만든 자료 하나 — 발행 전의 초안(교사의 «듣기 문항» 화면) */
export interface MadePracticeSet {
  set: MadeListeningSet;
  /** 자료의 판(`document.revision`) */
  version: number;
  media: OwnPracticeSet["media"];
}

/** 문항 번호는 세트를 넘어 열쇠로 쓰인다(연습 기록) — 같은 자료를 다시 발행한 것과 겹치지 않게 발행본마다 짓는다 */
export const ownItemId = (publicationId: string, questionId: string) =>
  practiceStoreUuid(`own:${publicationId}:${questionId}`);
/**
 * 위와 같은 번호를 SQL 안에서 — 과제 · 연습 기록에 적힌 발행본의 문항을 자료의 문항으로 되돌려 셀 때 쓴다(번호에서 거꾸로는 못 간다).
 * 🔴 `ownItemId` 와 같은 값이어야 한다(시험이 견준다). `publication` 은 uuid, `question` 은 글 식이다.
 */
export const ownItemIdSql = (publication: string, question: string) =>
  `(SELECT (substr(h, 1, 12) || '8' || substr(h, 14, 3)
      || substr('89ab', (('x' || substr(h, 17, 1))::bit(4)::int & 3) + 1, 1) || substr(h, 18, 15))::uuid
    FROM (SELECT encode(sha256(convert_to('${PRACTICE_STORE_NAMESPACE}own:' || ${publication}::text || ':' || ${question}, 'UTF8')), 'hex') AS h) hashed)`;
const imageKeyOf = (questionId: string) => `own/${questionId}.png`;
const pngOf = (dataUrl: string | undefined) => {
  const base64 = dataUrl?.split(",")[1];
  return base64 ? Buffer.from(base64, "base64") : null;
};
const gradeOf = (level: string | null) =>
  LISTENING_PRACTICE_GRADES.find(
    (grade) => LISTENING_PRACTICE_GRADE_LABELS[grade] === level?.trim(),
  ) ?? null;
type Range = { startMs: number; endMs: number };
const rangeOf = (
  question: { audioRange?: Range | null },
  durationMs: number,
): Range => question.audioRange ?? { startMs: 0, endMs: durationMs };
const inside = (time: Range, range: Range) =>
  time.startMs >= range.startMs && time.endMs <= range.endMs;
const typeOf = (question: Pick<ListeningQuestion, "metadata">) =>
  question.metadata?.questionType ?? "unknown";

/**
 * 문항 하나 — 발행본과 초안이 같이 쓴다. 문장은 시각이 다 있고 음성 뒤에 고치지 않은 대본에서만 싣는다(일부만 있으면 없는 것이다).
 * 한국어 안내(N)는 다시 듣기 · 받아쓰기의 문장이 아니다. 실을 문장이 없으면 대본 글만 싣는다.
 */
function practiceItem(
  { audio, transcript }: ListeningDraft["groups"][number],
  question: ListeningDraft["groups"][number]["questions"][number],
) {
  const range = audio && rangeOf(question, audio.durationMs);
  const lines = (transcript.lines ?? []).filter(
    ({ speaker }) => speaker !== "N",
  );
  const timed =
    range && !transcript.linesStale && lines.every(({ time }) => time)
      ? lines.filter(({ time }) => inside(time!, range))
      : [];
  return {
    type: typeOf(question),
    stemKo: [question.instruction, question.prompt].filter(Boolean).join("\n"),
    ...(question.image
      ? {
          stemImage: {
            key: imageKeyOf(question.id),
            width: question.image.width,
            height: question.image.height,
          },
        }
      : {}),
    choices: question.choices.map(({ text }) => ({
      kind: "text" as const,
      text,
    })),
    answer:
      question.choices.findIndex(({ id }) => id === question.answerChoiceId) +
        1 || null,
    audio: audio && range ? { assetId: audio.assetId, ...range } : null,
    sentences: timed.map((line, index) => ({
      index,
      speaker: line.speaker as string,
      en: line.text,
      ko: line.translation ?? "",
      ...line.time!,
    })),
    ...(timed.length ? {} : { script: spokenScript(transcript) }),
  };
}
const practiceItems = (
  document: ListeningDraft,
  itemId: (questionId: string) => string,
) =>
  document.groups
    .flatMap((group) =>
      group.questions.map((question) => ({
        itemId: itemId(question.id),
        ...practiceItem(group, question),
      })),
    )
    .map((item, i) => ({ ...item, number: i + 1 }));
const mediaOf = (document: ListeningDraft): OwnPracticeSet["media"] => ({
  carrierSetId: document.id,
  audio: document.groups.flatMap(({ audio }) =>
    audio ? [{ assetId: audio.assetId, durationMs: audio.durationMs }] : [],
  ),
});

export const ownPracticeSet = (
  publicationId: string,
  document: EnglishListeningDocument,
): OwnPracticeSet => ({
  set: ownListeningSetSchema.parse({
    setId: publicationId,
    origin: "own",
    title: document.title,
    grade: gradeOf(document.level),
    items: practiceItems(document, (id) => ownItemId(publicationId, id)),
  }),
  version: OWN_SET_VERSION,
  media: mediaOf(document),
});

/** 열려 있는 발행본 — 지우지 않은 자료 · 거두지 않은 발행본 · 배포가 허락된 자료 */
const OPEN = `s.deleted_at IS NULL AND p.withdrawn_at IS NULL
  AND s.document->'rights'->>'rightsStatus' = 'approved'
  AND s.document->'rights'->'allowedUses' @> '["distribution"]'::jsonb`;

/** 목록에 쓰는 만큼만 추린 문서 — 그림 · 대본 글까지 읽으면 자료 하나가 몇 MB 다 */
interface LightDocument {
  title: string;
  level: string | null;
  source: { kind?: unknown } | null;
  groups: {
    durationMs: number;
    /** 안내(N)를 뺀 문장의 시각 */
    times: (Range | null)[];
    questions: (Pick<ListeningQuestion, "id" | "metadata"> & {
      audioRange: Range | null;
    })[];
  }[];
}
const LIGHT_DOCUMENT = `jsonb_build_object(
  'title', d.document->'title', 'level', d.document->'level', 'source', d.document->'source',
  'groups', (SELECT jsonb_agg(jsonb_build_object(
      'durationMs', g.value->'audio'->'durationMs',
      'times', jsonb_path_query_array(g.value, '$.transcript.lines[*] ? (@.speaker != "N").time'),
      'questions', (SELECT jsonb_agg(jsonb_build_object(
          'id', q.value->'id', 'metadata', q.value->'metadata', 'audioRange', q.value->'audioRange') ORDER BY q.ordinality)
        FROM jsonb_array_elements(g.value->'questions') WITH ORDINALITY AS q)) ORDER BY g.ordinality)
    FROM jsonb_array_elements(d.document->'groups') WITH ORDINALITY AS g))`;

export function createOwnPracticeSets(
  db: PracticeSql,
  options: {
    /** 전국 원본을 여는 서버 스위치 — 선생님이 등록해 둔 원본도 이 뒤에 있다 */
    nationalOpen: () => boolean;
    cacheLimit?: number;
  },
) {
  const cache = new Map<string, OwnPracticeSet & { national: boolean }>();
  const limit = options.cacheLimit ?? 100;

  async function openRow(where: string, values: readonly unknown[]) {
    const rows = await db.query<{
      id: string;
      owner_id: string;
      branch_id: string | null;
    }>(
      `SELECT p.id::text AS id, s.owner_id::text AS owner_id, s.branch_id::text AS branch_id
       FROM english_listening_publication p JOIN english_listening_set s ON s.id = p.set_id
       WHERE ${where} AND ${OPEN}`,
      values,
    );
    return rows[0] ?? null;
  }
  const openSet = (setId: string) => openRow("p.id = $1::uuid", [setId]);
  /** 판정을 지난 만든 자료의 문서 — 아니면 null */
  async function madeDocument(viewer: ScopeViewer, setId: string) {
    const [row] = await db.query<{
      owner_id: string;
      branch_id: string | null;
      document: unknown;
    }>(
      `SELECT owner_id::text AS owner_id, branch_id::text AS branch_id, document
       FROM english_listening_set WHERE id = $1::uuid AND deleted_at IS NULL`,
      [setId],
    );
    if (!row || !withinOwnerScope(viewer, row.owner_id, row.branch_id))
      return null;
    const { data: document } = listeningDraftSchema.safeParse(row.document);
    return !document ||
      isKnownExternalListeningDocument(document) ||
      (carriesNationalListening(document) && !options.nationalOpen())
      ? null
      : document;
  }
  /** 🔴 판정을 지난 뒤에만 부른다 */
  async function load(setId: string): Promise<OwnPracticeSet | null> {
    let found = cache.get(setId);
    if (!found) {
      const rows = await db.query<{ snapshot: unknown }>(
        `SELECT p.snapshot FROM english_listening_publication p WHERE p.id = $1::uuid`,
        [setId],
      );
      if (!rows[0]) return null;
      const { document } = validateListeningPublication(rows[0].snapshot);
      if (isKnownExternalListeningDocument(document)) return null;
      found = {
        ...ownPracticeSet(setId, document),
        national: carriesNationalListening(document),
      };
      if (cache.size >= limit) cache.delete(cache.keys().next().value!);
      cache.set(setId, found);
    }
    return found.national && !options.nationalOpen() ? null : found;
  }

  /**
   * 이 자료가 든 과제를 받았나 — 판을 여는 규칙(`service.ts` `startRun`)과 같다: 취소 안 한 과제의 오늘 몫이거나 늦은 과제를 받는
   * 7일 안의 몫. 이미 연 문항이 있으면 과제가 취소되거나 7일이 지나도 듣는다(열린 판을 끝내고 결과를 다시 듣는다).
   * 대상에서 빠진 학생은 어느 쪽도 아니다.
   */
  async function assigned(studentId: string, setId: string, today: string) {
    const from = addDays(today, -HOMEWORK_LATE_DAYS);
    for (const hw of await studentHomeworks(db, studentId, from, today))
      if (hw.sequence.some((item) => item.setId === setId))
        for (let date = from; date <= today; date = addDays(date, 1))
          if (
            planForDate(hw.settings, hw.sequence, date).some(
              (item) => item.setId === setId,
            )
          )
            return true;
    const runs = await db.query<{ ok: number }>(
      `SELECT 1::int AS ok FROM english_listening_practice_run r
       JOIN english_listening_practice_homework_target t
         ON t.homework_id = r.homework_id AND t.student_id = r.student_id AND t.revoked_at IS NULL
       WHERE r.student_id = $1::uuid AND r.set_id = $2::uuid LIMIT 1`,
      [studentId, setId],
    );
    return runs.length === 1;
  }

  return {
    /** 과제로 고를 목록 — 이 사람이 볼 수 있는 자료마다 가장 새 발행본 하나, 새것부터 */
    async list(viewer: ScopeViewer): Promise<OwnListeningSetSummary[]> {
      const rows = await db.query<{
        id: string;
        owner_id: string;
        branch_id: string | null;
        published_at: string;
        document: LightDocument;
      }>(
        `SELECT x.id::text AS id, x.owner_id::text AS owner_id, x.branch_id::text AS branch_id, x.published_at, x.document
         FROM (
           SELECT DISTINCT ON (p.set_id) p.id, s.owner_id, s.branch_id, p.created_at,
             p.snapshot->>'publishedAt' AS published_at, ${LIGHT_DOCUMENT} AS document
           FROM english_listening_publication p
           JOIN english_listening_set s ON s.id = p.set_id
           CROSS JOIN LATERAL (SELECT p.snapshot->'document' AS document) d
           WHERE ${OPEN} AND ($1::boolean OR s.owner_id = $2::uuid OR ($3::boolean AND s.branch_id = $4::uuid))
           ORDER BY p.set_id, p.source_revision DESC
         ) x ORDER BY x.created_at DESC, x.id LIMIT ${LIST_LIMIT}`,
        [
          viewer.isSuperAdmin === true,
          viewer.id,
          viewer.isAdmin === true,
          viewer.branchId ?? null,
        ],
      );
      return rows
        .filter(
          ({ owner_id, branch_id, document }) =>
            withinOwnerScope(viewer, owner_id, branch_id) &&
            !isKnownExternalListeningDocument(document) &&
            (options.nationalOpen() || !carriesNationalListening(document)),
        )
        .map(({ id, published_at, document }) => ({
          setId: id,
          origin: "own" as const,
          title: document.title,
          grade: gradeOf(document.level),
          publishedAt: published_at,
          durationMs: document.groups.reduce(
            (sum, group) => sum + group.durationMs,
            0,
          ),
          items: document.groups
            .flatMap((group) =>
              group.questions.map((question) => {
                const range = rangeOf(question, group.durationMs);
                return {
                  itemId: ownItemId(id, question.id),
                  type: typeOf(question),
                  sentences: group.times.filter(
                    (time) => time && inside(time, range),
                  ).length,
                };
              }),
            )
            .map((item, i) => ({ ...item, number: i + 1 })),
        }));
    },

    /** 만든 선생님 · 그 지점 관리자 · 서비스 관리자 — 아니면 없는 세트 */
    async forTeacher(
      viewer: ScopeViewer,
      setId: string,
    ): Promise<OwnPracticeSet | null> {
      const row = await openSet(setId);
      return row && withinOwnerScope(viewer, row.owner_id, row.branch_id)
        ? load(row.id)
        : null;
    },

    /**
     * 담은 문항(자료의 번호 · 담은 때의 판)의 발행본 — 그 판을 발행하지 않았으면 null. 과제는 발행본으로만 나간다.
     */
    async picked(
      viewer: ScopeViewer,
      material: { setId: string; version: number },
    ): Promise<OwnPracticeSet | null> {
      const row = await openRow(
        "p.set_id = $1::uuid AND p.source_revision = $2::int",
        [material.setId, material.version],
      );
      return row && withinOwnerScope(viewer, row.owner_id, row.branch_id)
        ? load(row.id)
        : null;
    },

    /** 만든 자료의 지금 모습 — 발행 전이어도 만든 선생님 · 그 지점 관리자가 듣고 읽는다 */
    async made(
      viewer: ScopeViewer,
      setId: string,
    ): Promise<MadePracticeSet | null> {
      const document = await madeDocument(viewer, setId);
      return (
        document && {
          set: {
            setId: document.id,
            origin: "made",
            title: document.title,
            grade: gradeOf(document.level),
            items: practiceItems(document, (id) => id),
          },
          version: document.revision,
          media: mediaOf(document),
        }
      );
    },
    async madeImage(
      viewer: ScopeViewer,
      setId: string,
      key: string,
    ): Promise<Buffer | null> {
      const document = await madeDocument(viewer, setId);
      return pngOf(
        document?.groups
          .flatMap(({ questions }) => questions)
          .find(({ id }) => imageKeyOf(id) === key)?.image?.dataUrl,
      );
    },

    /** 그 자료가 든 과제를 받은 학생 — 아니면 없는 세트 */
    async forStudent(
      studentId: string,
      setId: string,
      today: string,
    ): Promise<OwnPracticeSet | null> {
      return (await openSet(setId)) && (await assigned(studentId, setId, today))
        ? load(setId)
        : null;
    },

    /** 판정을 지난 세트의 그림 한 장 — 발행본에서 그때그때 꺼낸다(기억해 두기에는 크다) */
    async image({ set }: OwnPracticeSet, key: string): Promise<Buffer | null> {
      if (!set.items.some(({ stemImage }) => stemImage?.key === key))
        return null;
      const rows = await db.query<{ url: string }>(
        `SELECT q.value->'image'->>'dataUrl' AS url
         FROM english_listening_publication p
         CROSS JOIN LATERAL jsonb_array_elements(p.snapshot->'document'->'groups') AS g(value)
         CROSS JOIN LATERAL jsonb_array_elements(g.value->'questions') AS q(value)
         WHERE p.id = $1::uuid AND 'own/' || (q.value->>'id') || '.png' = $2::text`,
        [set.setId, key],
      );
      return pngOf(rows[0]?.url);
    },
  };
}
export type OwnPracticeSets = ReturnType<typeof createOwnPracticeSets>;

/** 음원 저장소에 대는 범위 — 자산이 그 자료 주인의 것인지 저장소가 다시 본다 */
export async function ownCarrierScope(
  db: PracticeSql,
  setId: string,
): Promise<{ ownerId: string; branchId: string | null } | null> {
  const rows = await db.query<{ ownerId: string; branchId: string | null }>(
    `SELECT owner_id::text AS "ownerId", branch_id::text AS "branchId"
     FROM english_listening_set WHERE id = $1::uuid AND deleted_at IS NULL`,
    [setId],
  );
  return rows[0] ?? null;
}
