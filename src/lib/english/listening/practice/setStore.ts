/**
 * 듣기평가 연습 — 세트 저장소(D-166). 표는 미적용 초안 `prisma/drafts/listening-practice-set-tables.sql` 의 것이다.
 *
 *  - 읽기: `createStoredPracticeCatalog` — 연습 서비스가 기대는 `PracticeCatalog` 의 운영 구현. 지금 판만 읽는다.
 *    🔴 원본(kind = original)은 서버 스위치(`ENGLISH_LISTENING_NATIONAL_IMPORT`)가 켜져 있을 때만 보인다 — 꺼져 있으면
 *    목록에서도 `get` 에서도 없는 세트다(권리 확인 전). 판은 고치지 않으므로 풀어 본 세트를 (setId, 판)으로 기억해 둔다.
 *  - 쓰기: `putPracticeSetVersion` — 같은 setId 를 다시 들이면 내용 지문이 지금 판과 같을 때 그대로, 다르면 판을 하나
 *    올린다(옛 판은 남는다). 세트 줄과 판은 한 거래에서 — 지금 판 FK 가 거래 끝에 잰다.
 *  - 은행 묶음(`english_listening_bank_set`)도 같은 길로 읽고 쓴다 — 번호로 찾으면(`current` · `version` · `get`) 나오고, 목록
 *    (`list` · `summaries` — 회차 탭 · 회차로 내는 과제 · 실전)에는 나오지 않는다. 표를 나눈 까닭은 그 마이그레이션 머리말에 있다.
 * 🔴 모든 SQL 매개변수에 형을 적는다(`store.ts` 머리말 · 교훈 2026-11-25). 표가 없으면 `PracticeUnavailableError`(503).
 */
import { createHash } from "node:crypto";
import {
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  listeningBankSetSchema,
  type ListeningBankName,
  type ListeningBankSet,
  type SharedPracticeSet,
} from "@/contracts/listeningPracticeBank.contract";
import {
  summarizeSet,
  type PracticeCatalog,
  type VersionedPracticeSet,
} from "./catalog";
import {
  bankSetMediaSchema,
  practiceMediaMismatches,
  practiceSetMediaSchema,
  type BankSetMedia,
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
  set: SharedPracticeSet;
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
  media: PracticeSetMedia;
  contentSha256: string;
}
/** 은행 묶음 한 판 */
export interface StoredBankSet extends VersionedPracticeSet {
  set: ListeningBankSet;
  media: BankSetMedia;
  contentSha256: string;
  /** 거둔 묶음 — 이미 낸 과제에서만 읽는다 */
  retired: boolean;
}
export type StoredSharedSet = StoredPracticeSet | StoredBankSet;
export const isStoredBank = (
  stored: StoredSharedSet,
): stored is StoredBankSet => "retired" in stored;

const TABLES = {
  round: {
    set: "english_listening_practice_set",
    version: "english_listening_practice_set_version",
  },
  bank: {
    set: "english_listening_bank_set",
    version: "english_listening_bank_set_version",
  },
} as const;
type Shelf = keyof typeof TABLES;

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
function parseVersion(shelf: Shelf, row: VersionRow) {
  const [set, media] =
    shelf === "bank"
      ? [
          listeningBankSetSchema.safeParse(row.document),
          bankSetMediaSchema.safeParse(row.media),
        ]
      : [
          listeningPracticeSetSchema.safeParse(row.document),
          practiceSetMediaSchema.safeParse(row.media),
        ];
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
  } as Omit<StoredSharedSet, "retired">;
}

/**
 * 운영 목록 — `PracticeCatalog` 의 선택 자리 `current` · `version` 을 채운다. 연습 서비스는 판 · 실전을 열 때 `current` 의 판 번호를
 * 적고(`set_version`), 문항 화면 · 채점 · 리포트의 문장 글을 `version` 으로 읽는다(`catalog.ts` `currentSet` · `setAtVersion`).
 * 음원 · 그림 길(`media.ts`)도 같은 두 자리로 그 판의 매체 지도를 읽는다.
 */
export interface StoredPracticeCatalog extends PracticeCatalog {
  /** 지금 판(원본은 스위치가 켜져 있을 때만) — 판 · 실전을 열 때 · 음원 · 그림 길이 매체 지도를 읽는다 */
  current(setId: string): Promise<StoredSharedSet | null>;
  /** 옛 판 — 판 · 실전이 적은 판 번호로(원본 스위치는 같게 본다 · 판은 지우지 않으니 적힌 판은 늘 있다) */
  version(setId: string, version: number): Promise<StoredSharedSet | null>;
  /** 보이는 회차 세트 전부의 지금 판 — 학년 · 해 · 회 · 난이도 차례(교사 «회차» 탭). 🔴 은행 묶음은 없다 */
  list(): Promise<StoredPracticeSet[]>;
}

export function createStoredPracticeCatalog(
  db: PracticeSql,
  options: { includeOriginals: () => boolean; cacheLimit?: number },
): StoredPracticeCatalog {
  const cache = new Map<string, ReturnType<typeof parseVersion>>();
  const limit = options.cacheLimit ?? 500;
  const originFilter = (first: number) => ({
    sql: `($${first}::boolean OR s.origin <> 'original')`,
    value: options.includeOriginals(),
  });

  /**
   * 판 여럿 — 캐시에 있는 것은 먼저 집어 두고, 없는 것만 한 번에 읽는다. 답은 이 호출에서 모은 것으로 낸다 — 캐시가 상한을 넘겨
   * 앞엣것을 지워도 목록에서 조용히 빠지지 않게(검토 S5).
   */
  async function load(
    shelf: Shelf,
    keys: { setId: string; version: number }[],
  ) {
    const found = new Map<string, ReturnType<typeof parseVersion>>();
    const missing: { setId: string; version: number }[] = [];
    for (const k of keys) {
      const hit = cache.get(`${k.setId}:${k.version}`);
      if (hit) found.set(`${k.setId}:${k.version}`, hit);
      else missing.push(k);
    }
    if (missing.length) {
      const rows = await db.query<VersionRow>(
        `SELECT v.set_id::text AS set_id, v.version, v.document, v.media, v.content_sha256
         FROM ${TABLES[shelf].version} v
         JOIN unnest($1::text[], $2::int[]) AS k(set_id, version)
           ON v.set_id = k.set_id::uuid AND v.version = k.version`,
        [missing.map((k) => k.setId), missing.map((k) => k.version)],
      );
      for (const row of rows) {
        const stored = parseVersion(shelf, row);
        const key = `${stored.set.setId}:${stored.version}`;
        if (cache.size >= limit) cache.delete(cache.keys().next().value!);
        cache.set(key, stored);
        found.set(key, stored);
      }
    }
    return keys.flatMap((k) => {
      const hit = found.get(`${k.setId}:${k.version}`);
      return hit ? [hit] : [];
    });
  }

  async function versionOf(
    setId: string,
    version: number | null,
  ): Promise<StoredSharedSet | null> {
    const filter = originFilter(2);
    const at = (shelf: Shelf) =>
      version === null
        ? "s.current_version"
        : `(SELECT v.version FROM ${TABLES[shelf].version} v WHERE v.set_id = s.id AND v.version = $3::int)`;
    const [row] = await db.query<{
      shelf: Shelf;
      id: string;
      version: number | null;
      retired: boolean;
    }>(
      `SELECT 'round' AS shelf, s.id::text AS id, ${at("round")} AS version, false AS retired
       FROM ${TABLES.round.set} s WHERE s.id = $1::uuid AND ${filter.sql}
       UNION ALL
       SELECT 'bank', s.id::text, ${at("bank")}, s.retired_at IS NOT NULL
       FROM ${TABLES.bank.set} s WHERE s.id = $1::uuid`,
      version === null ? [setId, filter.value] : [setId, filter.value, version],
    );
    if (!row || row.version === null) return null;
    const [stored] = await load(row.shelf, [
      { setId: row.id, version: Number(row.version) },
    ]);
    if (!stored) return null;
    return (
      row.shelf === "bank" ? { ...stored, retired: row.retired } : stored
    ) as StoredSharedSet;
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
    return load(
      "round",
      rows.map((r) => ({ setId: r.id, version: Number(r.version) })),
    ) as Promise<StoredPracticeSet[]>;
  }
}

// ── 쓰기(싣기 도구) ─────────────────────────────────────────────────────

export interface PracticeSetState {
  currentVersion: number;
  contentSha256: string;
  retired: boolean;
}
type Identity = Record<string, string | number>;

/** 회차 세트 · 은행 묶음의 이름 — 같은 번호의 다른 이름, 같은 이름의 다른 번호는 싣지 않는다 */
const roundIdentity = (set: ListeningPracticeSet): Identity => ({
  grade: set.grade,
  year: set.year,
  round: set.round,
  kind: set.kind,
  origin: set.kind === "original" ? "original" : "variant",
});
const bankIdentity = (set: ListeningBankSet): Identity => ({
  grade: set.grade,
  bank: set.bank,
  kind: set.kind,
});

async function readState(
  tx: PracticeSql,
  shelf: Shelf,
  setId: string,
  lock = false,
): Promise<(PracticeSetState & { identity: Identity }) | null> {
  const [row] = await tx.query<{
    row: Identity;
    retired: boolean;
    current_version: number;
    content_sha256: string;
  }>(
    `SELECT to_jsonb(s) AS row, ${shelf === "bank" ? "s.retired_at IS NOT NULL" : "false"} AS retired,
       s.current_version, v.content_sha256
     FROM ${TABLES[shelf].set} s
     JOIN ${TABLES[shelf].version} v ON v.set_id = s.id AND v.version = s.current_version
     WHERE s.id = $1::uuid${lock ? " FOR UPDATE OF s" : ""}`,
    [setId],
  );
  return row
    ? {
        identity: row.row,
        currentVersion: Number(row.current_version),
        contentSha256: row.content_sha256,
        retired: row.retired,
      }
    : null;
}
/** 지금 세트 줄과 지금 판의 지문(없으면 null) — 계획에 «바뀌는 판»을 적을 때 */
export const readPracticeSetState = (
  tx: PracticeSql,
  setId: string,
): Promise<PracticeSetState | null> => readState(tx, "round", setId);
export const readBankSetState = (
  tx: PracticeSql,
  setId: string,
): Promise<PracticeSetState | null> => readState(tx, "bank", setId);

/**
 * 다른 세트의 판(옛 판까지 — 판은 지우지 않고, 연 판 · 실전이 옛 판의 문항 id 를 쥔다)이 쓰는 문항 id 가운데 `itemIds` 에 든 것 →
 * 그 세트 id. 같은 세트(`setId`)의 판은 뺀다 — 새 판이 제 문항 id 를 그대로 쓰는 것은 겹침이 아니다.
 * 연습 서버는 문항 id 를 세트를 넘어 열쇠로 쓴다(연습 서버 6차 검토 S22) — 싣기 계획(`checkPracticeItemIdCollisions`)과
 * 판을 넣는 거래(`putVersion`)가 이것으로 막는다. 회차 세트와 은행 묶음을 함께 본다.
 */
export async function readPracticeItemIdOwners(
  tx: PracticeSql,
  setId: string,
  itemIds: readonly string[],
): Promise<Map<string, string>> {
  if (!itemIds.length) return new Map();
  const rows = await tx.query<{ item_id: string; set_id: string }>(
    `${Object.values(TABLES)
      .map(
        ({
          version,
        }) => `SELECT i.value->>'itemId' AS item_id, v.set_id::text AS set_id
     FROM ${version} v
     CROSS JOIN LATERAL jsonb_array_elements(v.document->'items') AS i(value)
     WHERE v.set_id <> $1::uuid AND i.value->>'itemId' = ANY($2::text[])`,
      )
      .join("\n     UNION\n     ")}
     ORDER BY 1, 2`,
    [setId, [...itemIds]],
  );
  return new Map(rows.map((r) => [r.item_id, r.set_id]));
}

export type PracticeSetPutOutcome = "created" | "new_version" | "unchanged";
interface PutRecord {
  contentSha256: string;
  source: Record<string, unknown>;
  importedAt: string;
  importedBy: string;
}

/**
 * 세트 한 판을 넣는다(🔴 거래 안에서 부른다 — 지금 판 FK 는 거래 끝에 잰다).
 * 세트 줄이 없으면 만들고 첫 판, 있으면 지금 판의 지문과 견줘 같으면 그대로 · 다르면 판을 올린다.
 * 같은 setId 의 이름(학년 · 해 · 회 · 난이도)이 다르거나, 같은 이름에 다른 setId 가 있거나, 문항 id 가 다른 세트의 판과 겹치면 409
 * (`ITEM_ID_COLLISION` — 판을 넣기 직전에 잰다. 표에 문항 id 의 유일 제약은 없다 — 싣기는 리드 한 사람이 차례로 돌린다).
 */
export async function putPracticeSetVersion(
  tx: PracticeSql,
  input: PutRecord & { set: ListeningPracticeSet; media: PracticeSetMedia },
): Promise<{ outcome: PracticeSetPutOutcome; version: number }> {
  const set = listeningPracticeSetSchema.parse(input.set);
  return putVersion(tx, "round", {
    ...input,
    set,
    media: practiceSetMediaSchema.parse(input.media),
    identity: roundIdentity(set),
    name: "학년 · 해 · 회 · 난이도",
  });
}
/** 은행 묶음 한 판 — 거둔 묶음을 다시 실으면 도로 열린다 */
export async function putBankSetVersion(
  tx: PracticeSql,
  input: PutRecord & { set: ListeningBankSet; media: BankSetMedia },
): Promise<{ outcome: PracticeSetPutOutcome; version: number }> {
  const set = listeningBankSetSchema.parse(input.set);
  const put = await putVersion(tx, "bank", {
    ...input,
    set,
    media: bankSetMediaSchema.parse(input.media),
    identity: bankIdentity(set),
    name: "학년 · 묶음 · 난이도",
  });
  await tx.query(
    `UPDATE ${TABLES.bank.set} SET retired_at = NULL, updated_at = $2::timestamptz
     WHERE id = $1::uuid AND retired_at IS NOT NULL`,
    [set.setId, input.importedAt],
  );
  return put;
}

async function putVersion(
  tx: PracticeSql,
  shelf: Shelf,
  input: PutRecord & {
    set: SharedPracticeSet;
    media: PracticeSetMedia | BankSetMedia;
    identity: Identity;
    /** 이름을 이루는 칸 — 거절하는 글에 쓴다 */
    name: string;
  },
): Promise<{ outcome: PracticeSetPutOutcome; version: number }> {
  const { set, media, identity } = input;
  const table = TABLES[shelf];
  const mismatch = practiceMediaMismatches(set, media);
  if (mismatch.length)
    throw new PracticeError(400, "VALIDATION_ERROR", mismatch[0]!);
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
    // 원장님 승인 기록 칸(D-166)은 회차 세트에만 있다
    const approval = "approval" in set ? [JSON.stringify(set.approval)] : [];
    return tx.query(
      `INSERT INTO ${table.version}
         (set_id, version, document, media, content_sha256, source, imported_at, imported_by${approval.length ? ", approval" : ""})
       VALUES ($1::uuid, $2::int, $3::jsonb, $4::jsonb, $5::text, $6::jsonb, $7::timestamptz, $8::uuid${approval.length ? ", $9::jsonb" : ""})`,
      [
        set.setId,
        version,
        JSON.stringify(set),
        JSON.stringify(media),
        input.contentSha256,
        JSON.stringify(input.source),
        input.importedAt,
        input.importedBy,
        ...approval,
      ],
    );
  };
  let state = await readState(tx, shelf, set.setId, true);
  if (!state) {
    const columns = Object.keys(identity);
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO ${table.set} (id, ${columns.join(", ")}, current_version, created_at, updated_at)
       SELECT $1::uuid, ${columns.map((name) => `r.${name}`).join(", ")}, 1, $3::timestamptz, $3::timestamptz
       FROM jsonb_populate_record(NULL::${table.set}, $2::jsonb) r
       ON CONFLICT DO NOTHING
       RETURNING id::text AS id`,
      [set.setId, JSON.stringify(identity), input.importedAt],
    );
    if (inserted.length) {
      await insertVersion(1);
      return { outcome: "created", version: 1 };
    }
    state = await readState(tx, shelf, set.setId, true);
    if (!state)
      throw new PracticeError(
        409,
        "ROUND_TAKEN",
        `같은 ${input.name}에 다른 세트가 이미 있습니다.`,
      );
  }
  const stored = state.identity;
  if (Object.entries(identity).some(([name, value]) => stored[name] !== value))
    throw new PracticeError(
      409,
      "IDENTITY_MISMATCH",
      `같은 세트 ID 의 ${input.name}가 다릅니다.`,
    );
  if (state.contentSha256 === input.contentSha256)
    return { outcome: "unchanged", version: state.currentVersion };
  const next = await tx.query<{ next: number }>(
    `SELECT (max(version) + 1)::int AS next FROM ${table.version} WHERE set_id = $1::uuid`,
    [set.setId],
  );
  const version = Number(next[0]!.next);
  await insertVersion(version);
  await tx.query(
    `UPDATE ${table.set} SET current_version = $2::int, updated_at = $3::timestamptz
     WHERE id = $1::uuid`,
    [set.setId, version, input.importedAt],
  );
  return { outcome: "new_version", version };
}

/** 묶음을 거둔다 — «듣기 문항»에서 빠진다. 이미 낸 과제와 그림은 그대로다. 거둔 세트의 번호(없거나 이미 거뒀으면 null) */
export async function retireBankSet(
  tx: PracticeSql,
  name: ListeningBankName,
  at: string,
): Promise<string | null> {
  const [row] = await tx.query<{ id: string }>(
    `UPDATE ${TABLES.bank.set} SET retired_at = $4::timestamptz, updated_at = $4::timestamptz
     WHERE grade = $1::varchar AND bank = $2::int AND kind = $3::varchar AND retired_at IS NULL
     RETURNING id::text AS id`,
    [name.grade, name.bank, name.kind, at],
  );
  return row?.id ?? null;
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
