// @vitest-environment node
/**
 * 듣기 문항 은행(원장님 2026-12-22) — 폴더 → 싣기 → «듣기 문항»에서 담아 낸 과제 → 학생의 음원 · 그림까지. 표는 마이그레이션 그대로
 * (PGlite), 보관함은 실제 Storage API 에 가짜 fetch.
 *
 * 🔴 지키는 것: 음성이 없는 묶음은 싣지 않는다 · 회차 목록 · 회차로 낸 과제 · 실전에 은행이 섞이지 않는다 · 학생은 자기 과제에 든
 * 문항의 음원과 그림만 받는다 · 그림 하나를 여러 묶음이 같이 써도 막히지도 새지도 않고, 묶음을 거둬도 남는다.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ListeningBankSet } from "@/contracts/listeningPracticeBank.contract";
import { createListeningStorageApi } from "@/lib/english/listening/media/storageApi";
import {
  applyBankImportPlan,
  bankFolderName,
  describeBankImportPlan,
  planBankSetFolder,
  shrinkBankPicture,
} from "@/lib/english/listening/practice/bankImport";
import { createBankImageStore } from "@/lib/english/listening/practice/bankImages";
import { createListeningMediaService } from "@/lib/english/listening/media/service";
import type { ListeningMediaStore } from "@/lib/english/listening/media/store";
import {
  createPracticeMedia,
  type PracticeAudioGrant,
} from "@/lib/english/listening/practice/media";
import {
  handlePracticeMediaHttp,
  handlePracticePreviewHttp,
} from "@/lib/english/listening/practice/mediaHttp";
import {
  practiceMediaPaths,
  practicePreviewPaths,
} from "@/lib/english/listening/practice/mediaPaths";
import {
  checkPracticeItemIdCollisions,
  applyPracticeImportPlan,
  planPracticeSetFolder,
} from "@/lib/english/listening/practice/setImport";
import {
  createStoredPracticeCatalog,
  readBankSetState,
  readPracticeImage,
  retireBankSet,
} from "@/lib/english/listening/practice/setStore";
import { createPracticeService } from "@/lib/english/listening/practice/service";
import {
  rawPicture,
  writeBankFolder,
  writePicture,
} from "../helpers/listeningBankFolder";
import {
  practicePglite,
  studentSession,
  uuid,
} from "../helpers/listeningPracticeFixture";
import {
  memoryPracticeAudio,
  toneAudio,
  writeVariantFolder,
} from "../helpers/listeningPracticeSetFolder";
import { practiceCaller } from "../helpers/listeningPracticeServer";

vi.mock("server-only", () => ({}));

const TEACHER = uuid(1);
const [S1, S2, S3] = [uuid(11), uuid(12), uuid(13)];
const CLASS = uuid(4);
let root: string;
let fixture: Awaited<ReturnType<typeof practicePglite>>;
const audio = memoryPracticeAudio();
let clock = Date.parse("2026-12-14T01:00:00.000Z");
const now = () => new Date(clock);
const pictures = () => path.join(root, "listening-bank/_shared/images/webp");
const plan = (folder: string) =>
  planBankSetFolder({ folder, pictures: pictures() });
const codes = (found: Awaited<ReturnType<typeof plan>>) =>
  found.refusals.map((r) => r.code);
const images = () => createBankImageStore(fixture.db, audio.storage);
const load = async (folder: string) =>
  applyBankImportPlan(
    await plan(folder),
    { ownerId: TEACHER },
    { db: fixture.db, audio: audio.audio, images: images(), now },
  );
/** 보관함의 그림 — 음원이 아닌 것 */
const storedImages = async () =>
  (
    await fixture.pg.query<{ sha256: string; storage_key: string }>(
      `SELECT sha256, storage_key FROM english_listening_bank_image ORDER BY 1`,
    )
  ).rows;

beforeAll(async () => {
  root = mkdtempSync(path.join(tmpdir(), "listening-bank-"));
  fixture = await practicePglite(
    {
      users: [TEACHER],
      branches: [],
      classes: [CLASS],
      students: [S1, S2, S3],
    },
    { setTables: true },
  );
  for (const name of ["scene-001", "scene-002"]) await writePicture(root, name);
  for (const set of ["set-001", "set-002"])
    for (let n = 1; n <= 5; n++) await writePicture(root, `${set}-${n}`);
});
afterAll(async () => {
  rmSync(root, { recursive: true, force: true });
  await fixture.pg.close();
});

/** 1묶음을 고친 판 */
const SECOND = { bank: 1, scene: "scene-002", audio: toneAudio(60) };

/** 줄여도 작아지지 않는 그림 */
const noise = (width: number, height: number) =>
  sharp({
    create: {
      width,
      height,
      channels: 3,
      background: "#fff",
      noise: { type: "gaussian", mean: 128, sigma: 90 },
    },
  });

describe("그림을 규격으로", () => {
  it("보기 그림 400×400 · 한 장 그림 800×500 의 WebP", async () => {
    for (const [raw, width, height] of [
      [await rawPicture("가"), 400, 400],
      [await rawPicture("나", 1584, 990), 800, 500],
    ] as const)
      expect(
        await sharp(await shrinkBankPicture(raw)).metadata(),
      ).toMatchObject({ format: "webp", width, height });
  });
  it("비율이 다르거나 상한을 넘으면 만들지 않는다", async () => {
    await expect(
      shrinkBankPicture(await rawPicture("다", 1000, 900)),
    ).rejects.toThrow("1:1 이나 8:5");
    await expect(
      shrinkBankPicture(await noise(400, 400).png().toBuffer()),
    ).rejects.toThrow("25KB");
  });
});

describe("계획 — 싣지 않는 묶음", () => {
  it("음성이 없는 묶음 · 음성을 만든 뒤 원고를 고친 묶음", async () => {
    expect(
      codes(await plan(writeBankFolder(root, { bank: 9, audio: null }).folder)),
    ).toEqual(["AUDIO_MISSING"]);
    const stale = await plan(
      writeBankFolder(root, { bank: 10, stale: true }).folder,
    );
    expect(codes(stale)).toEqual(["AUDIO_STALE"]);
    await expect(
      applyBankImportPlan(
        stale,
        { ownerId: TEACHER },
        { db: fixture.db, audio: audio.audio, images: images() },
      ),
    ).rejects.toThrow("AUDIO_STALE");
  });
  it("그림이 없는 묶음 · 규격이 아닌 그림 · 자산 이름이 아닌 열쇠", async () => {
    expect(
      codes(
        await plan(
          writeBankFolder(root, { bank: 11, scene: "scene-404" }).folder,
        ),
      ),
    ).toEqual(["IMAGE_MISSING"]);
    for (const [name, bytes, why] of [
      ["scene-png", await rawPicture("png", 800, 500), "WebP 가 아닙니다"],
      [
        "scene-heavy",
        await noise(800, 500).webp({ quality: 75 }).toBuffer(),
        "60KB 를 넘습니다",
      ],
      [
        "scene-big",
        await sharp(await rawPicture("큼", 1584, 990))
          .webp()
          .toBuffer(),
        "규격 크기가 아닙니다(1584×990)",
      ],
    ] as const) {
      writeFileSync(path.join(pictures(), `${name}.webp`), bytes);
      const found = await plan(
        writeBankFolder(root, { bank: 11, scene: name }).folder,
      );
      expect(codes(found)).toEqual(["IMAGE_SPEC"]);
      expect(JSON.stringify(found.refusals)).toContain(why);
    }
    const old = writeBankFolder(root, {
      bank: 11,
      edit: (set) => ({
        ...set,
        items: set.items.map((item) =>
          item.stemImage
            ? {
                ...item,
                stemImage: {
                  ...item.stemImage,
                  key: "pending/bank-middle2-1/mid/q01-stem.png",
                },
              }
            : item,
        ),
      }),
    });
    expect(codes(await plan(old.folder))).toEqual(["IMAGE_KEY"]);
  });
  it("폴더와 이름이 다른 묶음 · 묶음 번호는 1 ~ 15", async () => {
    const other = writeBankFolder(root, {
      bank: 12,
      edit: (set) => ({ ...set, bank: 13 }),
    });
    expect(codes(await plan(other.folder))).toEqual(["FOLDER_MISMATCH"]);
    const over = writeBankFolder(root, {
      bank: 12,
      edit: (set) => ({ ...set, bank: 16 }),
    });
    expect(codes(await plan(over.folder))).toEqual(["CONTRACT"]);
    expect(bankFolderName("중2/15/high")).toEqual({
      grade: "middle2",
      bank: 15,
      kind: "high",
    });
    for (const wrong of ["중2/16/high", "중2/1", "초6/1/low", "중2/2026-1/low"])
      expect(bankFolderName(wrong), wrong).toBeNull();
  });
  it("회차 세트와 문항 id 가 겹치는 묶음", async () => {
    const found = await plan(writeBankFolder(root, { bank: 12 }).folder);
    await checkPracticeItemIdCollisions(found, {
      planned: new Map([[found.set!.items[0]!.itemId, uuid(999)]]),
      db: fixture.db,
    });
    expect(codes(found)).toEqual(["ITEM_ID_COLLISION"]);
  });
});

describe("싣기 → 담아 낸 과제 → 학생", () => {
  let one: ListeningBankSet;
  let two: ListeningBankSet;
  let round: string;
  let serve: (over?: {
    selfPractice?: boolean;
  }) => ReturnType<typeof createPracticeService>;
  let catalog: ReturnType<typeof createStoredPracticeCatalog>;
  let call: ReturnType<typeof practiceCaller>;
  let practice: ReturnType<typeof createPracticeMedia>;
  let ids = 7_000;
  /** 1묶음의 1번(장면 그림) → S1 · 2묶음의 1번(같은 그림) → S2 */
  const homework: Record<string, string> = {};

  const media = (student: string, url: string, headers?: HeadersInit) => {
    const { href, pathname } = new URL(url, "https://app.test");
    return handlePracticeMediaHttp(
      new Request(href, { headers }),
      pathname
        .slice("/api/english/learn/listening/practice/media/".length)
        .split("/")
        .map(decodeURIComponent),
      studentSession(student),
      { media: practice, enabled: () => true },
    );
  };
  const image = (who: string, set: ListeningBankSet, name: string, v = 1) =>
    media(who, practiceMediaPaths.image(set.setId, v, `bank/${name}.webp`));
  const pick = (set: ListeningBankSet, at: number, version = 1) => ({
    store: "bank_set" as const,
    setId: set.setId,
    version,
    itemId: set.items[at]!.itemId,
  });
  const assign = (students: string[], picked: object[], extra: object = {}) =>
    call(TEACHER, "POST", "homeworks", {
      requestId: uuid(ids++),
      classIds: [],
      studentIds: students,
      settings: {
        start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
        kind: "low",
        weekdays: [1, 2, 3, 4, 5],
        itemsPerDay: 5,
        startDate: "2026-12-14",
        endDate: "2026-12-18",
        dictationScope: "wrongOnly",
        passMark: 70,
      },
      pickedItems: picked,
      ...extra,
    });

  beforeAll(async () => {
    const variant = writeVariantFolder(root, "low");
    round = variant.set.setId;
    await applyPracticeImportPlan(
      await planPracticeSetFolder({
        folder: variant.folder,
        nationalImport: false,
      }),
      { ownerId: TEACHER },
      { db: fixture.db, audio: audio.audio, now },
    );
    catalog = createStoredPracticeCatalog(fixture.db, {
      includeOriginals: () => true,
    });
    serve = (over = {}) =>
      createPracticeService({
        db: fixture.db,
        catalog,
        access: {
          teacher: async () => ({
            viewer: { id: TEACHER, branchId: null },
            branchName: async () => null,
            classStudentIds: async () => [S1, S2, S3],
            students: async (wanted) => wanted.map((id) => ({ id, name: id })),
          }),
          student: async ({ studentId }) => ({
            studentId,
            ownerId: TEACHER,
            branchId: null,
          }),
        },
        now,
        newId: () => uuid(ids++),
        ...over,
      });
    call = practiceCaller(serve(), (who) => who !== TEACHER);
    const listening = createListeningMediaService<PracticeAudioGrant>({
      store: {
        get: async (assetId: string) => audio.records.get(assetId) ?? null,
      } as unknown as ListeningMediaStore,
      storage: audio.storage,
      authorize: async (grant, target) =>
        target.action === "playback" && target.assetId === grant.assetId,
      resolveScope: async (_grant, setId) => {
        const carrier = audio.carriers.get(setId);
        return carrier ? { ownerId: carrier.ownerId, branchId: null } : null;
      },
    });
    practice = createPracticeMedia({
      db: fixture.db,
      student: async ({ studentId }) => ({ studentId }),
      teacher: async () => undefined,
      current: (setId) => catalog.current(setId),
      version: (setId, version) => catalog.version(setId, version),
      list: () => catalog.list(),
      serveAudio: (grant, request, signal) =>
        listening.serve(
          grant,
          {
            setId: grant.carrierSetId,
            assetId: grant.assetId,
            method: request.method,
            range: request.range,
          },
          { signal },
        ),
      readImage: (sha) => readPracticeImage(fixture.db, sha),
      readBankImage: images().read,
      now,
    });
  });

  it("새 묶음 → 다시 돌리면 그대로 · 두 묶음이 같이 쓰는 그림은 한 번만 올린다", async () => {
    const first = writeBankFolder(root, { bank: 1 });
    one = first.set;
    expect(await load(first.folder)).toEqual({
      outcome: "created",
      version: 1,
      images: { inserted: 6, existing: 0 },
    });
    const uploads = audio.fake.files.size;
    expect(await load(first.folder)).toEqual({
      outcome: "unchanged",
      version: 1,
      images: { inserted: 0, existing: 0 },
    });
    expect(audio.fake.files.size).toBe(uploads);

    // 2묶음은 장면 그림을 같이 쓰고 보기 그림은 다르다
    const second = writeBankFolder(root, { bank: 2, choices: "set-002" });
    two = second.set;
    expect(await load(second.folder)).toMatchObject({
      outcome: "created",
      images: { inserted: 5, existing: 1 },
    });
    const rows = await storedImages();
    expect(rows).toHaveLength(11);
    expect(new Set(rows.map((r) => r.storage_key)).size).toBe(11);
    // 표에는 바이트가 없다
    const { rows: columns } = await fixture.pg.query<{ name: string }>(
      `SELECT column_name AS name FROM information_schema.columns
       WHERE table_name = 'english_listening_bank_image' AND data_type = 'bytea'`,
    );
    expect(columns).toEqual([]);
  });

  it("올린 뒤 줄을 적기 전에 끊겨도 다시 돌리면 그 그림을 그대로 쓴다", async () => {
    const [gone] = await storedImages();
    await fixture.pg.query(
      `DELETE FROM english_listening_bank_image WHERE sha256 = $1`,
      [gone!.sha256],
    );
    const files = audio.fake.files.size;
    const all = [
      ...(await plan(writeBankFolder(root, { bank: 1 }).folder)).images,
      ...(
        await plan(
          writeBankFolder(root, { bank: 2, choices: "set-002" }).folder,
        )
      ).images,
    ];
    const file = all.find((i) => i.sha256 === gone!.sha256)!;
    expect(
      await images().put(file, {
        ownerId: TEACHER,
        now: now().toISOString(),
      }),
    ).toBe("inserted");
    expect(audio.fake.files.size).toBe(files);
    expect((await storedImages())[0]).toEqual(gone);
  });

  it("🔴 회차 목록 · 실전 · 회차 리포트 · 과제 없는 연습에는 없다", async () => {
    expect((await catalog.summaries()).map((x) => x.setId)).toEqual([round]);
    expect((await catalog.list()).map((x) => x.set.setId)).toEqual([round]);
    expect((await practice.previewSets(TEACHER)).sets).toHaveLength(1);
    // 과제 없이도 여는 자리(교사 미리 보기의 연습 · 실전)에서도 — 회차 세트는 열리고 은행은 없는 세트다
    const self = practiceCaller(serve({ selfPractice: true }), () => true);
    const run = (set: Pick<ListeningBankSet, "setId" | "items">) =>
      self(S3, "POST", "runs", {
        setId: set.setId,
        itemId: set.items[0]!.itemId,
        dictationForm: "basic",
      });
    expect((await run((await catalog.list())[0]!.set)).status).toBe(201);
    expect((await run(one)).status).toBe(404);
    expect((await self(S3, "POST", "exams", { setId: one.setId })).status).toBe(
      404,
    );
    expect(
      (await call(TEACHER, "GET", `students/${S1}/sets/${one.setId}`)).status,
    ).toBe(404);
  });

  it("출처를 바꿔 적은 문항은 담지 못한다", async () => {
    const [stored] = await catalog.list();
    const set = stored!.set as unknown as ListeningBankSet;
    for (const wrong of [
      { ...pick(one, 0), store: "practice_set" },
      pick(set, 0),
    ])
      expect((await assign([S3], [wrong])).status).toBe(400);
    expect(
      (await assign([S3], [{ ...pick(set, 0), store: "practice_set" }])).status,
    ).toBe(201);
  });

  it("담아서 과제로 낸다 — 이름은 «중2 은행 1 · 중», 그림은 WebP 그대로", async () => {
    const made = await assign([S1], [pick(one, 0)]);
    expect(made.status).toBe(201);
    homework[S1] = made.body.homeworkId;
    homework[S2] = (await assign([S2], [pick(two, 0)])).body.homeworkId;
    const { homeworks } = (await call(S1, "GET", "today")).body;
    expect(homeworks).toHaveLength(1);
    expect(JSON.stringify(homeworks[0])).toContain("중2 은행 1 · 중");

    const run = (
      await call(S1, "POST", "runs", {
        setId: one.setId,
        itemId: one.items[0]!.itemId,
        homeworkId: homework[S1],
      })
    ).body;
    const key = JSON.stringify(run).match(/bank\/scene-001\.webp/)?.[0];
    expect(key).toBe("bank/scene-001.webp");
    const response = await image(S1, one, "scene-001", run.setVersion);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(
      await sharp(Buffer.from(await response.arrayBuffer())).metadata(),
    ).toMatchObject({ format: "webp", width: 800, height: 500 });
  });

  it("교사가 읽는 자리 — 그날 몫과 그날 기록에 묶음의 이름과 번호가 있고, 학생 리포트가 열린다", async () => {
    const read = async (path: string) => {
      const response = await call(TEACHER, "GET", path);
      expect(response.status, path).toBe(200);
      return response.body;
    };
    const named = { number: 1, type: "gist", title: "중2 은행 1 · 중" };
    const plan = await read(`homeworks/${homework[S1]}/plan?date=2026-12-14`);
    expect(plan.items).toMatchObject([named]);
    const day = await read(
      `homeworks/${homework[S1]}/students/${S1}/days/2026-12-14`,
    );
    expect(day.items).toMatchObject([
      { number: 1, type: "gist", answer: one.items[0]!.answer },
    ]);
    expect(day.titles).toEqual({ [one.setId]: "중2 은행 1 · 중" });
    // 아직 푼 것이 없는 학생의 리포트도 열린다
    const report = await read(
      `students/${S1}/report?from=2026-12-01&to=2026-12-31`,
    );
    expect(report.homeworks[0].setIds).toEqual([one.setId]);
  });

  it("🔴 자기 과제에 든 문항이 가리키는 그림만 받는다 — 같이 쓰는 그림은 막히지도 새지도 않는다", async () => {
    const status = async (...a: Parameters<typeof image>) =>
      (await image(...a)).status;
    // 같은 그림 — 저마다 제 과제의 묶음으로는 받고, 남의 묶음으로는 못 받는다
    expect(await status(S2, two, "scene-001")).toBe(200);
    expect(await status(S1, two, "scene-001")).toBe(404);
    expect(await status(S2, one, "scene-001")).toBe(404);
    // 같은 묶음이라도 내 문항이 가리키지 않는 그림
    expect(await status(S1, one, "set-001-1")).toBe(404);
    // 과제가 없는 학생 · 담지 않은 판 · 없는 그림
    expect(await status(S3, one, "scene-001")).toBe(404);
    expect(await status(S1, one, "scene-001", 2)).toBe(404);
    expect(await status(S1, one, "scene-404")).toBe(404);
  });

  it("🔴 음원도 그 묶음의 문항을 받은 학생만", async () => {
    const [asset] = (await catalog.current(one.setId))!.media.audio;
    const url = practiceMediaPaths.setAudio(one.setId, asset!.assetId);
    const mine = await media(S1, url, { range: "bytes=0-99" });
    expect(mine.status).toBe(206);
    expect((await mine.arrayBuffer()).byteLength).toBe(100);
    expect((await media(S2, url)).status).toBe(404);
    expect((await media(S3, url)).status).toBe(404);
  });

  it("교사 미리 듣기 — 묶음의 본문과 그림", async () => {
    const preview = (url: string) => {
      const { pathname } = new URL(url, "https://app.test");
      return handlePracticePreviewHttp(
        new Request(`https://app.test${pathname}`),
        pathname
          .slice("/api/english/listening/practice/preview/".length)
          .split("/")
          .map(decodeURIComponent),
        TEACHER,
        { media: practice, enabled: () => true },
      );
    };
    const body = await (
      await preview(practicePreviewPaths.set(one.setId))
    ).json();
    expect(body).toMatchObject({ origin: "bank", set: { bank: 1 } });
    const picture = await preview(
      practicePreviewPaths.image(one.setId, "bank/set-001-3.webp"),
    );
    expect(picture.headers.get("content-type")).toBe("image/webp");
  });

  it("묶음을 고쳐 실어도 낸 과제는 담은 판과 그 판의 그림으로 푼다", async () => {
    // 그림을 바꾸고 음성도 다시 만들었다
    const edited = writeBankFolder(root, SECOND);
    expect(await load(edited.folder)).toMatchObject({
      outcome: "new_version",
      version: 2,
      images: { inserted: 1, existing: 5 },
    });
    expect((await image(S1, one, "scene-001")).status).toBe(200);
    expect((await image(S1, one, "scene-002", 2)).status).toBe(404);
    const next = await assign([S3], [pick(one, 0, 2)]);
    expect(next.status).toBe(201);
    expect((await image(S3, one, "scene-002", 2)).status).toBe(200);
    expect((await image(S3, one, "scene-001")).status).toBe(404);
    // 두 판이 함께 든 학생은 저마다의 음원을 받는다
    expect((await assign([S1], [pick(one, 1, 2)])).status).toBe(201);
    for (const version of [1, 2]) {
      const { media: map } = (await catalog.version(one.setId, version))!;
      const url = practiceMediaPaths.setAudio(one.setId, map.audio[0]!.assetId);
      const range = { range: "bytes=0-99" };
      expect((await media(S1, url, range)).status, `${version}판`).toBe(206);
      expect((await media(S3, url, range)).status, `${version}판`).toBe(
        version === 2 ? 206 : 404,
      );
    }
  });

  it("거둔 묶음 — 새로 담지 못하고, 낸 과제와 같이 쓰는 그림은 남는다 · 다시 실으면 열린다", async () => {
    const before = await storedImages();
    const at = now().toISOString();
    const name = { grade: "middle2", bank: 1, kind: "mid" } as const;
    expect(await retireBankSet(fixture.db, name, at)).toBe(one.setId);
    expect(await retireBankSet(fixture.db, name, at)).toBeNull();
    const refused = await assign([S3], [pick(one, 1, 2)]);
    expect(refused.status).toBe(400);
    expect((await image(S1, one, "scene-001")).status).toBe(200);
    expect((await image(S2, two, "scene-001")).status).toBe(200);
    expect(await storedImages()).toEqual(before);

    const state = await readBankSetState(fixture.db, one.setId);
    const again = await plan(writeBankFolder(root, SECOND).folder);
    expect(describeBankImportPlan(again, state).join("\n")).toContain(
      "거둔 묶음 → 다시 연다",
    );
    expect(await load(path.join(root, "listening-bank/중2/1/mid"))).toEqual({
      outcome: "unchanged",
      version: 2,
      images: { inserted: 0, existing: 6 },
    });
    expect((await assign([S3], [pick(one, 1, 2)])).status).toBe(201);
  });

  it("과제에서 빠진 학생은 그림도 음원도 못 받는다", async () => {
    await fixture.pg.query(
      `UPDATE english_listening_practice_homework_target SET revoked_at = now() WHERE homework_id = $1`,
      [homework[S1]],
    );
    expect((await image(S1, one, "scene-001")).status).toBe(404);
  });

  it("🔴 «실전처럼» 낸 문항 — 끝나기 전에는 음원 전체도 그림도 안 나가고, 지금 걸음의 구간과 그림만 받는다", async () => {
    const { media: map } = (await catalog.current(two.setId))!;
    const whole = async () =>
      (
        await media(
          S3,
          practiceMediaPaths.setAudio(two.setId, map.audio[0]!.assetId),
          { range: "bytes=0-99" },
        )
      ).status;
    const picture = async () => (await image(S3, two, "scene-001")).status;
    const made = await assign([S3], [pick(two, 0)], { mode: "exam" });
    expect(made.status, JSON.stringify(made.body)).toBe(201);
    // 과제는 받았지만 아직 시작하지 않았다
    expect([await whole(), await picture()]).toEqual([404, 404]);

    const started = await call(S3, "POST", "exams", {
      homeworkId: made.body.homeworkId,
    });
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    let exam = started.body;
    const send = async (event: object) => {
      const sent = await call(S3, "POST", `exams/${exam.examId}/events`, {
        revision: exam.revision,
        event: { index: 0, ...event },
      });
      expect(sent.status, JSON.stringify(sent.body)).toBe(200);
      exam = sent.body;
    };
    await send({ type: "played" });
    const step = await media(S3, practiceMediaPaths.examAudio(exam.examId, 0));
    expect(step.status).toBe(200);
    expect((await step.arrayBuffer()).byteLength).toBeLessThan(
      map.audio[0]!.playbackBytes,
    );
    expect([await whole(), await picture()]).toEqual([404, 200]);

    // 음성은 끝났고 시간은 1초 남았다
    clock = Date.parse(exam.deadline) - 1_000;
    const { itemId, answer } = two.items[0]!;
    await send({ type: "answer", itemId, choice: answer });
    await send({ type: "next" });
    expect(exam).toMatchObject({ finished: true, grade: { score: 100 } });
    expect([await whole(), await picture()]).toEqual([206, 200]);
  });
});

describe("보관함의 버킷", () => {
  it("받는 형식에 WebP 를 더한다 — 그 밖의 설정은 그대로, 이미 있으면 건드리지 않는다", async () => {
    const bucket = {
      id: audio.fake.config.bucket,
      public: false,
      file_size_limit: null,
      allowed_mime_types: ["audio/mpeg"],
    };
    const puts: object[] = [];
    const storage = createListeningStorageApi(audio.fake.config, (async (
      _url: string,
      init?: RequestInit,
    ) => {
      if (init?.method === "PUT") {
        const body = JSON.parse(String(init.body));
        puts.push(body);
        Object.assign(bucket, body);
        return Response.json({ message: "Successfully updated" });
      }
      return Response.json(bucket);
    }) as typeof fetch);
    expect(await storage.allowedMimes()).toEqual(["audio/mpeg"]);
    await storage.allowMime("image/webp");
    await storage.allowMime("image/webp");
    expect(puts).toEqual([
      {
        public: false,
        file_size_limit: null,
        allowed_mime_types: ["audio/mpeg", "image/webp"],
      },
    ]);
  });
});
