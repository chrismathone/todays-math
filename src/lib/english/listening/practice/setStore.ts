/**
 * 듣기평가 연습 — 세트 저장소(D-166). 표는 미적용 초안 `prisma/drafts/listening-practice-set-tables.sql` 의 것이다.
 *
 *  - 읽기: `createStoredPracticeCatalog` — 연습 서비스가 기대는 `PracticeCatalog` 의 운영 구현. 지금 판만 읽는다.
 *    🔴 원본(kind = original)은 서버 스위치(`ENGLISH_LISTENING_NATIONAL_IMPORT`)가 켜져 있을 때만 보인다 — 꺼져 있으면
 *    목록에서도 `get` 에서도 없는 세트다(권리 확인 전). 판은 고치지 않으므로 풀어 본 세트를 (setId, 판)으로 기억해 둔다.
 *  - 쓰기: `putPracticeSetVersion` — 같은 setId 를 다시 들이면 내용 지문이 지금 판과 같을 때 그대로, 다르면 판을 하나
 *    올린다(옛 판은 남는다). 세트 줄과 판은 한 거래에서 — 지금 판 FK 가 거래 끝에 잰다.
 * 🔴 모든 SQL 매개변수에 형을 적는다(`store.ts` 머리말 · 교훈 2026-11-25). 표가 없으면 `PracticeUnavailableError`(503).
 */
import { createHash } from "node:crypto";
import {
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  summarizeSet,
  type PracticeCatalog,
  type VersionedPracticeSet,
} from "./catalog";
import {
  practiceMediaMismatches,
  practiceSetMediaSchema,
  type PracticeSetMedia,
} from "./mediaMap";
import { PracticeError, type PracticeSql } from "./store";

export const PRACTICE_STORE_NAMESPACE = "d166-practice-store:";
/** 이름에서 정해지는 UUID(sha256 · 판 8 · RFC 4122 변형) — 운반 세트 · 자산 ID 가 다시 돌려도 같다 */
export function practiceStoreUuid(name: string): string {
  const hex = createHash("sha256")
    .update(PRACTICE_STORE_NAMESPACE + name)
    .digest("hex");
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** 키를 정렬한 JSON — 내용 지문의 바탕(칸 차례가 바뀌어도 같은 지문) */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .sort()
      .map(
        (k) =>
          `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`,
      )
      .join(",")}}`;
  return JSON.stringify(value);
}

/**
 * 내용 지문 — 자리표 그대로의 세트 + 재생 음원 sha256(자리표마다) + 그림 sha256(열쇠마다) + 매체 규칙 판(`PRACTICE_CLIP_RULE`).
 * 자산 ID(올릴 때마다 정해지는 값)는 넣지 않는다 — 같은 폴더를 두 번 들이면 같은 지문이다. 자르기 규칙을 바꾸면 규칙 판이 올라
 * 같은 폴더도 새 판이 된다(검토 F3 — 판의 `media.clips` 가 옛 규칙으로 남지 않게).
 */
export function practiceContentSha256(input: {
  set: ListeningPracticeSet;
  audio: readonly { placeholder: string; playbackSha256: string }[];
  images: Readonly<Record<string, string>>;
  clipRule: number;
}): string {
  return createHash("sha256")
    .update(
      canonicalJson({
        v: 1,
        clipRule: input.clipRule,
        set: input.set,
        audio: [...input.audio]
          .map((a) => ({
            placeholder: a.placeholder,
            playbackSha256: a.playbackSha256,
          }))
          .sort((a, b) => a.placeholder.localeCompare(b.placeholder)),
        images: input.images,
      }),
    )
    .digest("hex");
}

/** 판을 아는 목록의 한 판(`catalog.ts` `VersionedPracticeSet`) + 매체 지도 · 내용 지문 */
export interface StoredPracticeSet extends VersionedPracticeSet {
  set: ListeningPracticeSet;
  version: number;
  media: PracticeSetMedia;
  contentSha256: string;
}

const GRADE_ORDER = `array_position(ARRAY['middle1','middle2','middle3','high1','high2','high3']::varchar[], s.grade)`;
const KIND_ORDER = `array_position(ARRAY['original','low','mid','high']::varchar[], s.kind)`;

interface VersionRow {
  set_id: string;
  version: number;
  document: unknown;
  media: unknown;
  content_sha256: string;
}

/** 판 줄 하나를 계약 · 매체 지도로 거른다 — 맞지 않으면 500(싣기 도구가 거른 것이 표에서 바뀌었다) */
function parseVersion(row: VersionRow): StoredPracticeSet {
  const set = listeningPracticeSetSchema.safeParse(row.document);
  const media = practiceSetMediaSchema.safeParse(row.media);
  if (
    !set.success ||
    !media.success ||
    set.data.setId !== row.set_id ||
    practiceMediaMismatches(set.data, media.data).length
  )
    throw new PracticeError(
      500,
      "SET_CORRUPT",
      "듣기평가 연습 세트를 읽지 못했습니다.",
    );
  return {
    set: set.data,
    version: Number(row.version),
    media: media.data,
    contentSha256: row.content_sha256,
  };
}

/**
 * 운영 목록 — `PracticeCatalog` 의 선택 자리 `current` · `version` 을 채운다. 연습 서비스는 판 · 실전을 열 때 `current` 의 판 번호를
 * 적고(`set_version`), 문항 화면 · 채점 · 리포트의 문장 글을 `version` 으로 읽는다(`catalog.ts` `currentSet` · `setAtVersion`).
 * 음원 · 그림 길(`media.ts`)도 같은 두 자리로 그 판의 매체 지도를 읽는다.
 */
export interface StoredPracticeCatalog extends PracticeCatalog {
  /** 지금 판(원본은 스위치가 켜져 있을 때만) — 판 · 실전을 열 때 · 음원 · 그림 길이 매체 지도를 읽는다 */
  current(setId: string): Promise<StoredPracticeSet | null>;
  /** 옛 판 — 판 · 실전이 적은 판 번호로(원본 스위치는 같게 본다 · 판은 지우지 않으니 적힌 판은 늘 있다) */
  version(setId: string, version: number): Promise<StoredPracticeSet | null>;
  /** 보이는 세트 전부의 지금 판 — 학년 · 해 · 회 · 난이도 차례(교사 «회차» 탭) */
  list(): Promise<StoredPracticeSet[]>;
}

export function createStoredPracticeCatalog(
  db: PracticeSql,
  options: { includeOriginals: () => boolean; cacheLimit?: number },
): StoredPracticeCatalog {
  const cache = new Map<string, StoredPracticeSet>();
  const limit = options.cacheLimit ?? 500;
  const remember = (stored: StoredPracticeSet) => {
    if (cache.size >= limit) cache.delete(cache.keys().next().value!);
    cache.set(`${stored.set.setId}:${stored.version}`, stored);
    return stored;
  };
  const originFilter = (first: number) => ({
    sql: `($${first}::boolean OR s.origin <> 'original')`,
    value: options.includeOriginals(),
  });

  /**
   * 판 여럿 — 캐시에 있는 것은 먼저 집어 두고, 없는 것만 한 번에 읽는다. 답은 이 호출에서 모은 것으로 낸다 — 캐시가 상한을 넘겨
   * 앞엣것을 지워도 목록에서 조용히 빠지지 않게(검토 S5).
   */
  async function load(
    keys: { setId: string; version: number }[],
  ): Promise<StoredPracticeSet[]> {
    const found = new Map<string, StoredPracticeSet>();
    const missing: { setId: string; version: number }[] = [];
    for (const k of keys) {
      const hit = cache.get(`${k.setId}:${k.version}`);
      if (hit) found.set(`${k.setId}:${k.version}`, hit);
      else missing.push(k);
    }
    if (missing.length) {
      const rows = await db.query<VersionRow>(
        `SELECT v.set_id::text AS set_id, v.version, v.document, v.media, v.content_sha256
         FROM english_listening_practice_set_version v
         JOIN unnest($1::text[], $2::int[]) AS k(set_id, version)
           ON v.set_id = k.set_id::uuid AND v.version = k.version`,
        [missing.map((k) => k.setId), missing.map((k) => k.version)],
      );
      for (const row of rows) {
        const stored = remember(parseVersion(row));
        found.set(`${stored.set.setId}:${stored.version}`, stored);
      }
    }
    return keys.flatMap((k) => {
      const hit = found.get(`${k.setId}:${k.version}`);
      return hit ? [hit] : [];
    });
  }

  async function versionOf(setId: string, version: number | null) {
    const filter = originFilter(2);
    const rows = await db.query<{ id: string; version: number }>(
      `SELECT s.id::text AS id, ${version === null ? "s.current_version" : "v.version"} AS version
       FROM english_listening_practice_set s
       ${version === null ? "" : "JOIN english_listening_practice_set_version v ON v.set_id = s.id AND v.version = $3::int"}
       WHERE s.id = $1::uuid AND ${filter.sql}`,
      version === null ? [setId, filter.value] : [setId, filter.value, version],
    );
    const row = rows[0];
    if (!row) return null;
    return (
      (await load([{ setId: row.id, version: Number(row.version) }]))[0] ?? null
    );
  }

  return {
    async current(setId) {
      return versionOf(setId, null);
    },
    async version(setId, version) {
      return versionOf(setId, version);
    },
    async get(setId) {
      return (await versionOf(setId, null))?.set ?? null;
    },
    list,
    async summaries() {
      return (await list()).map((s) => summarizeSet(s.set));
    },
  };

  async function list() {
    const filter = originFilter(1);
    const rows = await db.query<{ id: string; version: number }>(
      `SELECT s.id::text AS id, s.current_version AS version
       FROM english_listening_practice_set s
       WHERE ${filter.sql}
       ORDER BY ${GRADE_ORDER}, s.year, s.round, ${KIND_ORDER}`,
      [filter.value],
    );
    return load(rows.map((r) => ({ setId: r.id, version: Number(r.version) })));
  }
}

// ── 쓰기(싣기 도구) ─────────────────────────────────────────────────────

export interface PracticeSetState {
  grade: string;
  year: number;
  round: number;
  kind: string;
  currentVersion: number;
  contentSha256: string;
}

/** 지금 세트 줄과 지금 판의 지문(없으면 null) — 계획에 «바뀌는 판»을 적을 때 */
export async function readPracticeSetState(
  tx: PracticeSql,
  setId: string,
  lock = false,
): Promise<PracticeSetState | null> {
  const rows = await tx.query<{
    grade: string;
    year: number;
    round: number;
    kind: string;
    current_version: number;
    content_sha256: string;
  }>(
    `SELECT s.grade, s.year::int AS year, s.round::int AS round, s.kind, s.current_version, v.content_sha256
     FROM english_listening_practice_set s
     JOIN english_listening_practice_set_version v ON v.set_id = s.id AND v.version = s.current_version
     WHERE s.id = $1::uuid${lock ? " FOR UPDATE OF s" : ""}`,
    [setId],
  );
  const row = rows[0];
  return row
    ? {
        grade: row.grade,
        year: Number(row.year),
        round: Number(row.round),
        kind: row.kind,
        currentVersion: Number(row.current_version),
        contentSha256: row.content_sha256,
      }
    : null;
}

/**
 * 다른 세트의 판(옛 판까지 — 판은 지우지 않고, 연 판 · 실전이 옛 판의 문항 id 를 쥔다)이 쓰는 문항 id 가운데 `itemIds` 에 든 것 →
 * 그 세트 id. 같은 세트(`setId`)의 판은 뺀다 — 새 판이 제 문항 id 를 그대로 쓰는 것은 겹침이 아니다.
 * 연습 서버는 문항 id 를 세트를 넘어 열쇠로 쓴다(연습 서버 6차 검토 S22) — 싣기 계획(`checkPracticeItemIdCollisions`)과
 * 판을 넣는 거래(`putPracticeSetVersion`)가 이것으로 막는다.
 */
export async function readPracticeItemIdOwners(
  tx: PracticeSql,
  setId: string,
  itemIds: readonly string[],
): Promise<Map<string, string>> {
  if (!itemIds.length) return new Map();
  const rows = await tx.query<{ item_id: string; set_id: string }>(
    `SELECT DISTINCT i.value->>'itemId' AS item_id, v.set_id::text AS set_id
     FROM english_listening_practice_set_version v
     CROSS JOIN LATERAL jsonb_array_elements(v.document->'items') AS i(value)
     WHERE v.set_id <> $1::uuid AND i.value->>'itemId' = ANY($2::text[])
     ORDER BY 1, 2`,
    [setId, [...itemIds]],
  );
  return new Map(rows.map((r) => [r.item_id, r.set_id]));
}

export type PracticeSetPutOutcome = "created" | "new_version" | "unchanged";

/**
 * 세트 한 판을 넣는다(🔴 거래 안에서 부른다 — 지금 판 FK 는 거래 끝에 잰다).
 * 세트 줄이 없으면 만들고 첫 판, 있으면 지금 판의 지문과 견줘 같으면 그대로 · 다르면 판을 올린다.
 * 같은 setId 의 학년 · 해 · 회 · 난이도가 다르거나, 같은 회차 · 난이도에 다른 setId 가 있거나, 문항 id 가 다른 세트의 판과 겹치면 409
 * (`ITEM_ID_COLLISION` — 판을 넣기 직전에 잰다. 표에 문항 id 의 유일 제약은 없다 — 싣기는 리드 한 사람이 차례로 돌린다).
 */
export async function putPracticeSetVersion(
  tx: PracticeSql,
  input: {
    set: ListeningPracticeSet;
    media: PracticeSetMedia;
    contentSha256: string;
    source: Record<string, unknown>;
    importedAt: string;
    importedBy: string;
  },
): Promise<{ outcome: PracticeSetPutOutcome; version: number }> {
  const set = listeningPracticeSetSchema.parse(input.set);
  const media = practiceSetMediaSchema.parse(input.media);
  const mismatch = practiceMediaMismatches(set, media);
  if (mismatch.length)
    throw new PracticeError(400, "VALIDATION_ERROR", mismatch[0]!);
  const origin = set.kind === "original" ? "original" : "variant";
  const insertVersion = async (version: number) => {
    const taken = await readPracticeItemIdOwners(
      tx,
      set.setId,
      set.items.map((item) => item.itemId),
    );
    if (taken.size)
      throw new PracticeError(
        409,
        "ITEM_ID_COLLISION",
        `문항 id 가 다른 세트와 겹칩니다: ${[...taken].map(([itemId, owner]) => `${itemId}(세트 ${owner})`).join(", ")}`,
      );
    return tx.query(
      `INSERT INTO english_listening_practice_set_version
         (set_id, version, document, approval, media, content_sha256, source, imported_at, imported_by)
       VALUES ($1::uuid, $2::int, $3::jsonb, $4::jsonb, $5::jsonb, $6::text, $7::jsonb, $8::timestamptz, $9::uuid)`,
      [
        set.setId,
        version,
        JSON.stringify(set),
        JSON.stringify(set.approval),
        JSON.stringify(media),
        input.contentSha256,
        JSON.stringify(input.source),
        input.importedAt,
        input.importedBy,
      ],
    );
  };
  let state = await readPracticeSetState(tx, set.setId, true);
  if (!state) {
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO english_listening_practice_set
         (id, grade, year, round, kind, origin, current_version, created_at, updated_at)
       VALUES ($1::uuid, $2::varchar, $3::int, $4::int, $5::varchar, $6::varchar, 1, $7::timestamptz, $7::timestamptz)
       ON CONFLICT DO NOTHING
       RETURNING id::text AS id`,
      [
        set.setId,
        set.grade,
        set.year,
        set.round,
        set.kind,
        origin,
        input.importedAt,
      ],
    );
    if (inserted.length) {
      await insertVersion(1);
      return { outcome: "created", version: 1 };
    }
    state = await readPracticeSetState(tx, set.setId, true);
    if (!state)
      throw new PracticeError(
        409,
        "ROUND_TAKEN",
        "같은 학년 · 해 · 회 · 난이도에 다른 세트가 이미 있습니다.",
      );
  }
  if (
    state.grade !== set.grade ||
    state.year !== set.year ||
    state.round !== set.round ||
    state.kind !== set.kind
  )
    throw new PracticeError(
      409,
      "IDENTITY_MISMATCH",
      "같은 세트 ID 의 학년 · 해 · 회 · 난이도가 다릅니다.",
    );
  if (state.contentSha256 === input.contentSha256)
    return { outcome: "unchanged", version: state.currentVersion };
  const next = await tx.query<{ next: number }>(
    `SELECT (max(version) + 1)::int AS next FROM english_listening_practice_set_version WHERE set_id = $1::uuid`,
    [set.setId],
  );
  const version = Number(next[0]!.next);
  await insertVersion(version);
  await tx.query(
    `UPDATE english_listening_practice_set SET current_version = $2::int, updated_at = $3::timestamptz
     WHERE id = $1::uuid`,
    [set.setId, version, input.importedAt],
  );
  return { outcome: "new_version", version };
}

/** 그림 한 장 — 지문으로 한 번만 둔다(있으면 그대로). 지문이 내용과 다르면 표의 CHECK 가 막는다 */
export async function putPracticeImage(
  tx: PracticeSql,
  image: {
    sha256: string;
    mimeType: "image/png";
    width: number;
    height: number;
    bytes: Uint8Array;
    now: string;
  },
): Promise<"inserted" | "existing"> {
  const rows = await tx.query<{ sha256: string }>(
    `INSERT INTO english_listening_practice_image
       (sha256, mime_type, width, height, byte_length, bytes, created_at)
     VALUES ($1::text, $2::varchar, $3::int, $4::int, $5::int, decode($6::text, 'base64'), $7::timestamptz)
     ON CONFLICT (sha256) DO NOTHING
     RETURNING sha256::text AS sha256`,
    [
      image.sha256,
      image.mimeType,
      image.width,
      image.height,
      image.bytes.byteLength,
      Buffer.from(image.bytes).toString("base64"),
      image.now,
    ],
  );
  return rows.length ? "inserted" : "existing";
}

/** 그림 바이트 — 글자(base64)로 꺼낸다(드라이버마다 bytea 를 다르게 돌려준다) */
export async function readPracticeImage(
  tx: PracticeSql,
  sha256: string,
): Promise<{ mimeType: string; bytes: Buffer } | null> {
  const rows = await tx.query<{ mime_type: string; b64: string }>(
    `SELECT mime_type, encode(bytes, 'base64') AS b64
     FROM english_listening_practice_image WHERE sha256 = $1::text`,
    [sha256],
  );
  const row = rows[0];
  return row
    ? { mimeType: row.mime_type, bytes: Buffer.from(row.b64, "base64") }
    : null;
}
