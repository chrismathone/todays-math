// @vitest-environment node
/**
 * 듣기평가 연습 세트 저장소(D-166) — 미적용 초안 `listening-practice-set-tables.sql` 을 PGlite 에 그대로 깔고,
 * Prisma 6 의 매개변수 형을 흉내 내어 돈다(교훈 2026-11-25). 세트 글은 지어낸 것이다.
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  practicePglite,
  practiceSetPglite,
  rejects,
  uuid,
} from "../helpers/listeningPracticeFixture";
import { makeSet } from "../helpers/listeningPracticeSetFolder";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import {
  PRACTICE_CLIP_RULE,
  type PracticeSetMedia,
} from "@/lib/english/listening/practice/mediaMap";
import {
  canonicalJson,
  createStoredPracticeCatalog,
  practiceContentSha256,
  putPracticeImage,
  putPracticeSetVersion,
  readPracticeImage,
  readPracticeItemIdOwners,
} from "@/lib/english/listening/practice/setStore";
import {
  PracticeUnavailableError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";

const OWNER = uuid(1);
const ASSET = uuid(30);
const CARRIER = uuid(31);
const PLACEHOLDER = uuid(32);
const AT = "2026-12-11T01:00:00.000Z";

/** 계약 세트를 «들인 뒤» 꼴로 — 자리표를 자산으로 바꾸고 그 판의 매체 지도를 붙인다 */
function stored(spec: Partial<Parameters<typeof makeSet>[0]> = {}) {
  const raw = makeSet({
    placeholder: PLACEHOLDER,
    imagePrefix: "listening-variant/middle2/2026-2/low",
    kind: "low",
    ...spec,
  });
  const set: ListeningPracticeSet = {
    ...raw,
    items: raw.items.map((i) => ({
      ...i,
      audio: { ...i.audio, assetId: ASSET },
    })),
  };
  const images: PracticeSetMedia["images"] = {};
  for (const item of set.items) {
    const refs = [
      ...(item.stemImage ? [item.stemImage] : []),
      ...item.choices.flatMap((c) => (c.kind === "image" ? [c.image] : [])),
    ];
    for (const ref of refs)
      images[ref.key] = {
        sha256: createHash("sha256").update(ref.key).digest("hex"),
        mimeType: "image/png",
        width: ref.width,
        height: ref.height,
        bytes: 100,
      };
  }
  const media: PracticeSetMedia = {
    v: 1,
    carrierSetId: CARRIER,
    ownerId: OWNER,
    audio: [
      {
        placeholder: PLACEHOLDER,
        assetId: ASSET,
        mimeType: "audio/mpeg",
        originalSha256: "a".repeat(64),
        playbackSha256: "b".repeat(64),
        playbackBytes: 500_000,
        durationMs: 31_000,
      },
    ],
    clips: Object.fromEntries(
      set.items.map((i, n) => [
        i.itemId,
        {
          assetId: ASSET,
          start: n * 100_000,
          endExclusive: n * 100_000 + 50_000,
          durationMs: 7_200,
        },
      ]),
    ),
    images,
  };
  const contentSha256 = practiceContentSha256({
    set: raw,
    audio: [{ placeholder: PLACEHOLDER, playbackSha256: "b".repeat(64) }],
    images: Object.fromEntries(
      Object.entries(images).map(([k, v]) => [k, v.sha256]),
    ),
    clipRule: PRACTICE_CLIP_RULE,
  });
  return { set, media, contentSha256 };
}

const put = (db: PracticeDatabase, s: ReturnType<typeof stored>) =>
  db.transaction((tx) =>
    putPracticeSetVersion(tx, {
      ...s,
      source: { folder: "중2/2026-2/low" },
      importedAt: AT,
      importedBy: OWNER,
    }),
  );

async function bench() {
  return practiceSetPglite({
    users: [OWNER],
    branches: [],
    classes: [],
    students: [],
  });
}

describe("세트 저장소 — 판", () => {
  it("처음 → 판 1 · 같은 내용 → 그대로 · 다른 내용 → 판 2(옛 판은 남는다)", async () => {
    const { pg, db } = await bench();
    const first = stored();
    expect(await put(db, first)).toEqual({ outcome: "created", version: 1 });
    expect(await put(db, first)).toEqual({ outcome: "unchanged", version: 1 });
    const changed = stored({ firstStem: "고친 발문" });
    expect(changed.contentSha256).not.toBe(first.contentSha256);
    expect(await put(db, changed)).toEqual({
      outcome: "new_version",
      version: 2,
    });
    expect(await put(db, changed)).toEqual({
      outcome: "unchanged",
      version: 2,
    });
    const rows = await pg.query<{ version: number; stem: string }>(
      `SELECT version, document->'items'->0->>'stemKo' AS stem
       FROM english_listening_practice_set_version ORDER BY version`,
    );
    expect(rows.rows).toEqual([
      { version: 1, stem: "1번 지어낸 발문" },
      { version: 2, stem: "고친 발문" },
    ]);
    const catalog = createStoredPracticeCatalog(db, {
      includeOriginals: () => false,
    });
    expect((await catalog.get(first.set.setId))?.items[0]!.stemKo).toBe(
      "고친 발문",
    );
    expect(
      (await catalog.version(first.set.setId, 1))?.set.items[0]!.stemKo,
    ).toBe("1번 지어낸 발문");
    expect(await catalog.version(first.set.setId, 3)).toBeNull();
  });

  it("되돌린 내용도 새 판이다 — 지금 판하고만 견준다", async () => {
    const { db } = await bench();
    const a = stored();
    const b = stored({ firstStem: "고친 발문" });
    await put(db, a);
    await put(db, b);
    expect(await put(db, a)).toEqual({ outcome: "new_version", version: 3 });
  });

  it("같은 setId 의 회차가 다르거나, 같은 회차에 다른 setId 면 409", async () => {
    const { db } = await bench();
    const a = stored();
    await put(db, a);
    const moved = stored();
    moved.set = { ...moved.set, round: 1 };
    await rejects(put(db, moved), 409, "IDENTITY_MISMATCH");
    const twin = stored();
    twin.set = { ...twin.set, setId: uuid(77) };
    await rejects(put(db, twin), 409, "ROUND_TAKEN");
  });

  it("문서와 매체 지도가 어긋나면 쓰지 않는다 — 실전 구간 · 그림이 빠진 판", async () => {
    const { pg, db } = await bench();
    const s = stored();
    const noClip = {
      ...s,
      media: {
        ...s.media,
        clips: {
          [s.set.items[0]!.itemId]: s.media.clips[s.set.items[0]!.itemId]!,
        },
      },
    };
    await rejects(put(db, noClip), 400, "VALIDATION_ERROR");
    const fewer = { ...s.media.images };
    delete fewer[s.set.items[0]!.stemImage!.key];
    await rejects(
      put(db, { ...s, media: { ...s.media, images: fewer } }),
      400,
      "VALIDATION_ERROR",
    );
    expect(
      (await pg.query(`SELECT 1 FROM english_listening_practice_set`)).rows,
    ).toHaveLength(0);
  });

  it("판 문서의 그림 지문이 매체 지도의 지문과 다르면 쓰지도 읽지도 않는다 — 겹친 열쇠의 뒤 자리까지(세트 저장소 4차 4S3)", async () => {
    const { pg, db } = await bench();
    const s = stored();
    const stamp = <T extends { key: string }>(ref: T, sha?: string) => ({
      ...ref,
      sha256: sha ?? s.media.images[ref.key]!.sha256,
    });
    const stamped = (
      edit: (
        item: ListeningPracticeSet["items"][number],
        i: number,
      ) => ListeningPracticeSet["items"][number] = (item) => item,
    ) => ({
      ...s,
      set: {
        ...s.set,
        items: s.set.items.map((item, i) =>
          edit(
            {
              ...item,
              ...(item.stemImage ? { stemImage: stamp(item.stemImage) } : {}),
              choices: item.choices.map((c) =>
                c.kind === "image" ? { ...c, image: stamp(c.image) } : c,
              ),
            },
            i,
          ),
        ),
      },
    });
    const wrong = "e".repeat(64);
    // 뒤 문항의 넷째 그림 보기만 지문이 다르다
    await rejects(
      put(
        db,
        stamped((item, i) =>
          i === 2
            ? {
                ...item,
                choices: item.choices.map((c, n) =>
                  n === 3 && c.kind === "image"
                    ? { ...c, image: { ...c.image, sha256: wrong } }
                    : c,
                ),
              }
            : item,
        ),
      ),
      400,
      "VALIDATION_ERROR",
    );
    // 같은 열쇠가 두 번 — 앞 자리는 맞고 뒤 자리(2번 발문 그림)만 다르다
    const first = s.set.items[0]!.stemImage!;
    await rejects(
      put(
        db,
        stamped((item, i) =>
          i === 1 ? { ...item, stemImage: stamp(first, wrong) } : item,
        ),
      ),
      400,
      "VALIDATION_ERROR",
    );
    // 지문이 맞으면(또는 없으면 — 지문을 채우기 전에 실린 판) 쓰고 읽힌다
    await put(db, stamped());
    const catalog = () =>
      createStoredPracticeCatalog(db, { includeOriginals: () => false });
    expect(
      (await catalog().current(s.set.setId))!.set.items[2]!.choices[3],
    ).toMatchObject({
      image: { sha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
    });
    // 표를 손으로 고쳐 갈라 놓으면 읽지 않는다
    await pg.query(
      `UPDATE english_listening_practice_set_version
       SET document = jsonb_set(document, '{items,2,choices,3,image,sha256}', to_jsonb($1::text))`,
      [wrong],
    );
    await rejects(catalog().get(s.set.setId), 500, "SET_CORRUPT");
  });

  it("문항 id 가 다른 세트의 판(옛 판 포함)과 겹치면 409 ITEM_ID_COLLISION — 같은 세트의 새 판은 된다(연습 서버 6차 S22)", async () => {
    const { pg, db } = await bench();
    const s = stored();
    await put(db, s);
    expect(
      (
        await put(db, {
          ...s,
          set: {
            ...s.set,
            items: s.set.items.map((item, i) =>
              i === 0 ? { ...item, stemKo: "고친 지어낸 발문" } : item,
            ),
          },
          contentSha256: "f".repeat(64),
        })
      ).version,
    ).toBe(2);
    const other = stored({ round: 1 });
    expect(other.set.setId).not.toBe(s.set.setId);
    const taken = {
      ...other,
      set: {
        ...other.set,
        items: other.set.items.map((item, i) =>
          i === 1 ? { ...item, itemId: s.set.items[1]!.itemId } : item,
        ),
      },
    };
    taken.media = {
      ...taken.media,
      clips: Object.fromEntries(
        taken.set.items.map((item, n) => [
          item.itemId,
          Object.values(other.media.clips)[n]!,
        ]),
      ),
    };
    await rejects(put(db, taken), 409, "ITEM_ID_COLLISION");
    expect(
      (
        await pg.query(
          `SELECT 1 FROM english_listening_practice_set WHERE id = $1::uuid`,
          [other.set.setId],
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      await readPracticeItemIdOwners(
        db,
        other.set.setId,
        taken.set.items.map((i) => i.itemId),
      ),
    ).toEqual(new Map([[s.set.items[1]!.itemId, s.set.setId]]));
    // 제 세트의 id 는 «겹침»이 아니다
    expect(
      await readPracticeItemIdOwners(
        db,
        s.set.setId,
        s.set.items.map((i) => i.itemId),
      ),
    ).toEqual(new Map());
    expect((await put(db, other)).outcome).toBe("created");
  });

  it("지금 판 FK 는 거래 끝에 잰다 — 판 없는 세트 줄은 남지 않는다", async () => {
    const { pg } = await bench();
    await expect(
      pg.exec(`INSERT INTO english_listening_practice_set
        (id, grade, year, round, kind, origin, current_version, created_at, updated_at)
        VALUES ('${uuid(90)}', 'middle2', 2026, 2, 'low', 'variant', 1, now(), now())`),
    ).rejects.toThrow();
    await expect(
      pg.exec(`INSERT INTO english_listening_practice_set
        (id, grade, year, round, kind, origin, current_version, created_at, updated_at)
        VALUES ('${uuid(91)}', 'middle2', 2026, 2, 'mid', 'original', 1, now(), now())`),
    ).rejects.toThrow();
  });

  it("내용 지문은 칸 차례에 흔들리지 않는다 · 매체 규칙 판이 바뀌면 다른 지문(검토 F3)", () => {
    expect(canonicalJson({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(
      canonicalJson({ a: [{ c: 3, d: 2 }], b: 1 }),
    );
    const input = {
      set: makeSet({ placeholder: PLACEHOLDER, imagePrefix: "x/y" }),
      audio: [{ placeholder: PLACEHOLDER, playbackSha256: "b".repeat(64) }],
      images: {},
    };
    expect(
      practiceContentSha256({ ...input, clipRule: PRACTICE_CLIP_RULE }),
    ).not.toBe(
      practiceContentSha256({ ...input, clipRule: PRACTICE_CLIP_RULE + 1 }),
    );
  });
});

describe("세트 저장소 — 목록 · 원본 스위치 · 표 없음", () => {
  it("원본은 스위치가 켜져 있을 때만 — 목록에서도 get 에서도", async () => {
    const { db } = await bench();
    const original = stored({
      kind: "original",
      imagePrefix: "listening-original/middle2/2026-2",
    });
    const low = stored();
    const high1 = stored({ grade: "high1", kind: "mid" });
    await put(db, high1);
    await put(db, low);
    await put(db, original);
    let on = false;
    const catalog = createStoredPracticeCatalog(db, {
      includeOriginals: () => on,
    });
    expect((await catalog.summaries()).map((s) => [s.grade, s.kind])).toEqual([
      ["middle2", "low"],
      ["high1", "mid"],
    ]);
    expect(await catalog.get(original.set.setId)).toBeNull();
    expect(await catalog.current(original.set.setId)).toBeNull();
    // 옛 판 읽기도 같은 거름 — 판 · 실전이 적은 판 번호로 꺼진 원본을 읽지 못한다
    expect(await catalog.version(original.set.setId, 1)).toBeNull();
    on = true;
    expect((await catalog.version(original.set.setId, 1))?.version).toBe(1);
    expect((await catalog.summaries()).map((s) => [s.grade, s.kind])).toEqual([
      ["middle2", "original"],
      ["middle2", "low"],
      ["high1", "mid"],
    ]);
    expect((await catalog.current(original.set.setId))?.version).toBe(1);

    // 캐시 상한보다 많은 판을 한 번에 읽어도 목록에서 빠지지 않는다(검토 S5)
    const tiny = createStoredPracticeCatalog(db, {
      includeOriginals: () => true,
      cacheLimit: 1,
    });
    expect(await tiny.list()).toHaveLength(3);
    expect(await tiny.list()).toHaveLength(3);
  });

  it("판의 문서가 계약을 지나지 못하면 500 — 고친 줄을 그대로 내지 않는다", async () => {
    const { pg, db } = await bench();
    const s = stored();
    await put(db, s);
    await pg.query(
      `UPDATE english_listening_practice_set_version
       SET media = jsonb_set(media, '{clips}', '{}'::jsonb)`,
    );
    const catalog = createStoredPracticeCatalog(db, {
      includeOriginals: () => false,
    });
    await rejects(catalog.get(s.set.setId), 500, "SET_CORRUPT");
  });

  it("표가 없으면 503 — 지금처럼", async () => {
    const { db } = await practicePglite({
      users: [OWNER],
      branches: [],
      classes: [],
      students: [],
    });
    const catalog = createStoredPracticeCatalog(db, {
      includeOriginals: () => true,
    });
    await expect(catalog.summaries()).rejects.toBeInstanceOf(
      PracticeUnavailableError,
    );
    await expect(catalog.get(uuid(50))).rejects.toBeInstanceOf(
      PracticeUnavailableError,
    );
  });
});

describe("세트 저장소 — 그림", () => {
  it("지문으로 한 번만 · 지문이 내용과 다르면 표가 막는다 · 바이트 그대로 돌아온다", async () => {
    const { db } = await bench();
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 250, 10, 13]);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const image = {
      sha256,
      mimeType: "image/png" as const,
      width: 2,
      height: 2,
      bytes,
      now: AT,
    };
    expect(await putPracticeImage(db, image)).toBe("inserted");
    expect(await putPracticeImage(db, image)).toBe("existing");
    expect((await readPracticeImage(db, sha256))?.bytes.equals(bytes)).toBe(
      true,
    );
    await expect(
      putPracticeImage(db, { ...image, sha256: "c".repeat(64) }),
    ).rejects.toThrow();
    expect(await readPracticeImage(db, "d".repeat(64))).toBeNull();
  });
});

describe("세트 저장소 — 공개 API 로는 닫힘", () => {
  it("세 표 모두 RLS 가 켜져 있다(정책 없음 — 표 주인만)", async () => {
    const { pg } = await bench();
    const rows = await pg.query<{ relname: string; relrowsecurity: boolean }>(
      `SELECT relname, relrowsecurity FROM pg_class
       WHERE relname IN ('english_listening_practice_set', 'english_listening_practice_set_version', 'english_listening_practice_image')
       ORDER BY relname`,
    );
    expect(rows.rows).toEqual([
      { relname: "english_listening_practice_image", relrowsecurity: true },
      { relname: "english_listening_practice_set", relrowsecurity: true },
      {
        relname: "english_listening_practice_set_version",
        relrowsecurity: true,
      },
    ]);
  });
});
