// @vitest-environment node
/**
 * 듣기평가 연습 세트 싣기(D-166) — 계획(아무것도 안 씀) · 원본 스위치 · 자리표 바꾸기 · 다시 돌려도 하나(멱등) · 판 올리기.
 * 폴더는 임시 자리에 지어낸 세트로 만든다(원본 글 없음). 음원은 실제 비공개 Storage API(가짜 fetch) 로 올린다.
 */
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { practiceSetPglite, uuid } from "../helpers/listeningPracticeFixture";
import {
  grayPng,
  memoryPracticeAudio,
  toneAudio,
  writeOriginalFolder,
  writeVariantFolder,
} from "../helpers/listeningPracticeSetFolder";
import type { ListeningPracticeItem } from "@/contracts/listeningPractice.contract";
import {
  applyPracticeImportPlan,
  describePracticeImportPlan,
  planPracticeSetFolder,
  practiceAudioAssetId,
  checkPracticeItemIdCollisions,
} from "@/lib/english/listening/practice/setImport";
import {
  createStoredPracticeCatalog,
  readPracticeItemIdOwners,
  readPracticeSetState,
} from "@/lib/english/listening/practice/setStore";
import { decodeMp3, parseMp3 } from "@/lib/english/listening/media/mp3";
import {
  PRACTICE_CLIP_LEAD_FRAMES,
  PRACTICE_CLIP_RULE,
  PRACTICE_CLIP_TRAIL_FRAMES,
  practiceImageRefs,
  practiceVariableBitrate,
} from "@/lib/english/listening/practice/mediaMap";
import { examSteps } from "@/lib/english/listening/practice/exam";

vi.mock("server-only", () => ({}));

const OWNER = uuid(1);
let root: string;
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "practice-import-"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const bench = () =>
  practiceSetPglite({
    users: [OWNER],
    branches: [],
    classes: [],
    students: [],
  });
const codes = (plan: { refusals: { code: string }[] }) =>
  plan.refusals.map((r) => r.code);

describe("계획 — 아무것도 쓰지 않는다", () => {
  it("원본은 스위치가 꺼져 있으면 거절 · 켜면 음원 하나 · 실전 구간 셋 · 그림 여섯 · 지문", async () => {
    const { folder, set, audio, placeholder } = writeOriginalFolder(root);
    const off = await planPracticeSetFolder({ folder, nationalImport: false });
    expect(codes(off)).toEqual(["NATIONAL_IMPORT_OFF"]);
    expect(off.contentSha256).toBeNull();

    const plan = await planPracticeSetFolder({ folder, nationalImport: true });
    expect(plan.refusals).toEqual([]);
    expect(plan.label).toBe("중2/2026-2");
    expect(plan.origin).toBe("original");
    expect(plan.audio).toMatchObject({
      placeholder,
      originalSha256: createHash("sha256").update(audio).digest("hex"),
      start: 0,
      endExclusive: audio.length,
    });
    expect(plan.clips).toHaveLength(3);
    expect(plan.images.map((i) => path.basename(i.file))).toEqual([
      "q01-stem.png",
      "q03-choice1.png",
      "q03-choice2.png",
      "q03-choice3.png",
      "q03-choice4.png",
      "q03-choice5.png",
    ]);
    expect(plan.contentSha256).toMatch(/^[a-f0-9]{64}$/);
    // 실전 구간 — 재생 표현의 프레임 경계 · 그 바이트만으로 풀리고 문항 길이 이상
    const playback = audio.subarray(
      plan.audio!.start,
      plan.audio!.endExclusive,
    );
    for (const [n, clip] of plan.clips.entries()) {
      const item = set.items[n]!;
      expect(clip.start).toBeLessThan(clip.endExclusive);
      const decoded = await decodeMp3(
        playback.subarray(clip.start, clip.endExclusive),
        { maxDurationMs: 600_000, maxPlaybackBytes: 50_000_000 },
        async () => {},
      );
      expect(decoded.durationMs).toBeGreaterThanOrEqual(
        item.audio.endMs - item.audio.startMs,
      );
      expect(decoded.durationMs).toBeLessThan(
        item.audio.endMs - item.audio.startMs + 1_000,
      );
      // 앞뒤 여유 4프레임씩(검토 S9 — M5 · M6): 시험 소리는 44.1kHz MPEG-1 이라 한 프레임 1152표본 ≈ 26.1ms
      expect(decoded.durationMs).toBeGreaterThanOrEqual(
        item.audio.endMs - item.audio.startMs + (8 * 1152 * 1000) / 44_100,
      );
    }
    expect(PRACTICE_CLIP_LEAD_FRAMES + PRACTICE_CLIP_TRAIL_FRAMES).toBe(8);
    // 이웃 문항과 겹치지 않는다
    expect(plan.clips[0]!.endExclusive).toBeLessThanOrEqual(
      plan.clips[1]!.start,
    );
    // 계획 줄에는 글(발문 · 대본 · 보기)이 없다
    const text = describePracticeImportPlan(plan, null).join("\n");
    expect(text).toContain("판: 새 세트 → 판 1");
    for (const secret of ["지어낸", "made-up"])
      expect(text).not.toContain(secret);
  });

  it("실전 구간의 바이트는 매체 규칙 판과 한 기대값 · Info 프레임은 구간에 넣지 않는다(2차 2S5 · 2S6)", async () => {
    const ranges = (plan: Awaited<ReturnType<typeof planPracticeSetFolder>>) =>
      plan.clips.map((clip) => [clip.start, clip.endExclusive]);
    const plain = await planPracticeSetFolder({
      folder: writeOriginalFolder(root).folder,
      nationalImport: true,
    });
    // ffmpeg(libmp3lame)이 기본으로 쓰는 LAME Info 프레임이 든 지어낸 사인파(fixtures README) — 1번은 0ms 부터
    const info = readFileSync(
      path.join(
        __dirname,
        "..",
        "fixtures",
        "english-listening",
        "tone-info-28s.mp3",
      ),
    );
    const infoFrame = parseMp3(info, 600_000);
    expect(infoFrame.expectedSamples).toBeDefined();
    const withInfo = await planPracticeSetFolder({
      folder: writeVariantFolder(root, "low", {
        audio: info,
        edit: (set) => ({
          ...set,
          items: set.items.map((item, i) =>
            i === 0 ? { ...item, audio: { ...item.audio, startMs: 0 } } : item,
          ),
        }),
      }).folder,
      nationalImport: false,
    });
    expect(withInfo.refusals).toEqual([]);
    expect(withInfo.audio!.start).toBe(0);
    // 첫 구간은 Info 프레임 바로 뒤에서 시작한다(소리 프레임만 — 검토 1차 M7)
    expect(withInfo.clips[0]!.start).toBe(infoFrame.frames[0]!.length);
    // 🔴 구간의 바이트가 바뀌면(여유 프레임 · Info 프레임 · 공용 parseMp3) 같은 기대값의 규칙 판도 올린다 —
    //    판이 그대로면 운영의 옛 판 구간이 새 규칙으로 다시 잘리지 않는다(검토 F3 · 2S5)
    expect({
      rule: PRACTICE_CLIP_RULE,
      plain: ranges(plain),
      info: ranges(withInfo),
    }).toEqual({
      rule: 1,
      plain: [
        [14_210, 129_982],
        [157_985, 273_757],
        [318_059, 433_832],
      ],
      info: [
        [182, 8_306],
        [10_057, 17_293],
        [20_062, 27_297],
      ],
    });
  });

  it("VBR 음원은 거절 — Xing 머리 · 고르지 않은 프레임 비트율 · Info 머리(CBR)는 통과(혼자 연습은 currentTime 으로 옮겨 튼다)", async () => {
    // 지어낸 사인파 둘(fixtures README) — 둘 다 22.05kHz 모노 · LAME Info 머리
    const fixture = (name: string) =>
      readFileSync(
        path.join(__dirname, "..", "fixtures", "english-listening", name),
      );
    const info = fixture("tone-info-28s.mp3");
    const variant = (audio: Buffer) =>
      planPracticeSetFolder({
        folder: writeVariantFolder(root, "low", { audio }).folder,
        nationalImport: false,
      });
    // Info 머리 · 비트율 하나(8k) — 통과
    expect((await variant(info)).refusals).toEqual([]);
    // 같은 바이트에 머리 표지만 Xing(VBR 표지)으로 — 비트율이 고르더라도 거절
    const marker = info.indexOf("Info", 0, "latin1");
    expect(marker).toBeGreaterThan(0);
    expect(marker).toBeLessThan(64);
    const xing = Buffer.from(info);
    xing.write("Xing", marker, "latin1");
    const refusedXing = await variant(xing);
    expect(codes(refusedXing)).toEqual(["AUDIO_VBR"]);
    expect(refusedXing.refusals[0]!.message).toContain("Xing");
    // 첫 프레임 36바이트 자리의 VBRI 표지(Fraunhofer 의 VBR 표지)도 — 이 시험 소리는 ID3 가 없어 첫 프레임이 0 에서 시작한다
    const vbri = Buffer.from(info);
    vbri.write("VBRI", 36, "latin1");
    const refusedVbri = await variant(vbri);
    expect(codes(refusedVbri)).toEqual(["AUDIO_VBR"]);
    expect(refusedVbri.refusals[0]!.message).toContain("VBRI");
    // 머리 없이 프레임 비트율이 둘(8k 다음 64k) — 거절
    const body = (bytes: Buffer) =>
      Buffer.concat(parseMp3(bytes, 600_000).frames.slice(1));
    const uneven = Buffer.concat([body(info), body(fixture("tone-mpeg2.mp3"))]);
    const refusedUneven = await variant(uneven);
    expect(codes(refusedUneven)).toEqual(["AUDIO_VBR"]);
    expect(refusedUneven.refusals[0]!.message).toContain("2가지");
    // 머리 없이 비트율 하나 — 통과
    expect((await variant(body(info))).refusals).toEqual([]);
    // 원본도 같은 규칙
    expect(
      codes(
        await planPracticeSetFolder({
          folder: writeOriginalFolder(root, { audio: uneven }).folder,
          nationalImport: true,
        }),
      ),
    ).toEqual(["AUDIO_VBR"]);
  });

  it("VBR 판정의 표지 자리는 CRC 가 있어도 «4 + 곁 정보» — LAME · ffmpeg 와 같다 · CRC 뒤(6 + 곁 정보)도 받는다(세트 저장소 3차 3S1)", () => {
    const fixture = (name: string) =>
      readFileSync(
        path.join(__dirname, "..", "fixtures", "english-listening", name),
      );
    // LAME `-p`(CRC)로 구운 지어낸 사인파 1초 둘(fixtures README) — MPEG-2 모노라 곁 정보 9바이트, 표지는 13 자리
    const cbr = fixture("tone-crc-cbr.mp3");
    const vbr = fixture("tone-crc-vbr.mp3");
    for (const bytes of [cbr, vbr]) expect(bytes[1]! & 1).toBe(0);
    expect(cbr.subarray(13, 17).toString("latin1")).toBe("Info");
    expect(vbr.subarray(13, 17).toString("latin1")).toBe("Xing");
    expect(practiceVariableBitrate(cbr)).toBeNull();
    expect(practiceVariableBitrate(vbr)).toContain("Xing");
    // ffmpeg 처럼 머리 프레임만 비트율이 다른 CBR(시험 소리의 182바이트 머리)에 CRC 표지가 붙어도 CBR
    const info = fixture("tone-info-28s.mp3");
    const withCrc = (bytes: Buffer) =>
      Buffer.concat(
        parseMp3(bytes, 600_000).frames.map((frame) => {
          const copy = Buffer.from(frame);
          copy[1] = copy[1]! & 0xfe;
          return copy;
        }),
      );
    const crc = withCrc(info);
    expect(crc.subarray(13, 17).toString("latin1")).toBe("Info");
    expect(practiceVariableBitrate(crc)).toBeNull();
    // 표지를 CRC 뒤(15)에 둔 꼴도 받는다 — 머리 프레임의 나머지는 2바이트 뒤로 민다
    const head = parseMp3(info, 600_000).frames[0]!.length;
    const late = Buffer.from(crc);
    crc.copy(late, 15, 13, head - 2);
    late.fill(0, 13, 15);
    expect(late.subarray(15, 19).toString("latin1")).toBe("Info");
    expect(practiceVariableBitrate(late)).toBeNull();
    late.write("Xing", 15, "latin1");
    expect(practiceVariableBitrate(late)).toContain("Xing");
    // 옛 인코더의 «CBR 인데 Xing 표지»는 닫힌 쪽(거절) — 사유에 비트율 수를 같이 적어 사람이 가린다
    const xing = Buffer.from(info);
    xing.write("Xing", 13, "latin1");
    expect(practiceVariableBitrate(xing)).toContain("비트율 1가지");
  });

  it("세트의 그림 참조마다 그림 바이트의 sha256 을 채워 싣는다 · set.json 이 적은 지문이 다르면 거절(세트 저장소 3차 3F1)", async () => {
    const low = writeVariantFolder(root, "low");
    const planOf = () =>
      planPracticeSetFolder({ folder: low.folder, nationalImport: false });
    const shaOfImage = (key: string) =>
      createHash("sha256")
        .update(
          readFileSync(
            path.join(low.folder, "images", path.posix.basename(key)),
          ),
        )
        .digest("hex");
    const plan = await planOf();
    expect(plan.refusals).toEqual([]);
    const refs = practiceImageRefs(plan.set!);
    expect(refs).toHaveLength(6);
    for (const ref of refs) expect(ref.sha256).toBe(shaOfImage(ref.key));
    // 보기 그림 · 발문 그림 모두(참조가 놓인 자리마다)
    for (const item of plan.set!.items) {
      if (item.stemImage)
        expect(item.stemImage.sha256).toBe(shaOfImage(item.stemImage.key));
      for (const choice of item.choices)
        if (choice.kind === "image")
          expect(choice.image.sha256).toBe(shaOfImage(choice.image.key));
    }
    // 저장된 판도 — 그림 참조의 지문이 판의 그림 자료와 같다
    const { db } = await bench();
    const media = memoryPracticeAudio();
    await applyPracticeImportPlan(
      plan,
      { ownerId: OWNER },
      { db, audio: media.audio },
    );
    const stored = (await createStoredPracticeCatalog(db, {
      includeOriginals: () => true,
    }).current(plan.set!.setId))!;
    for (const ref of practiceImageRefs(stored.set))
      expect(ref.sha256).toBe(stored.media.images[ref.key]!.sha256);

    // set.json 이 지문을 적어 왔으면 그림 바이트와 같아야 한다 — 같으면 채운 것과 같은 판(내용 지문이 같다)
    const rewrite = (edit: (sha: string) => string) => {
      const setFile = path.join(low.folder, "set.json");
      const set = JSON.parse(readFileSync(setFile, "utf8")) as {
        items: { stemImage?: { key: string; sha256?: string } }[];
      };
      const stem = set.items[0]!.stemImage!;
      stem.sha256 = edit(shaOfImage(stem.key));
      const bytes = Buffer.from(JSON.stringify(set, null, 2));
      writeFileSync(setFile, bytes);
      const reviewFile = path.join(low.folder, "review.json");
      const review = JSON.parse(readFileSync(reviewFile, "utf8")) as {
        setSha256: string;
        files: Record<string, string>;
      };
      review.setSha256 = review.files["set.json"] = createHash("sha256")
        .update(bytes)
        .digest("hex");
      writeFileSync(reviewFile, JSON.stringify(review));
    };
    rewrite((sha) => sha);
    const carried = await planOf();
    expect(carried.refusals).toEqual([]);
    expect(carried.contentSha256).toBe(plan.contentSha256);
    rewrite((sha) => sha.replace(/^./, (c) => (c === "0" ? "1" : "0")));
    const wrong = await planOf();
    expect(codes(wrong)).toEqual(["IMAGE_SHA256"]);
    expect(wrong.refusals[0]!.message).toContain("q01-stem.png");
  });

  it("set.json 의 uuid 는 소문자만 — 대문자면 계획에서 거절(세트 저장소 3차 3S2)", async () => {
    const planOf = (folder: string) =>
      planPracticeSetFolder({ folder, nationalImport: false });
    const upperItem = await planOf(
      writeVariantFolder(root, "low", {
        edit: (set) => ({
          ...set,
          items: set.items.map((item, i) =>
            i === 0 ? { ...item, itemId: item.itemId.toUpperCase() } : item,
          ),
        }),
      }).folder,
    );
    expect(codes(upperItem)).toEqual(["ID_CASE"]);
    expect(upperItem.refusals[0]!.message).toContain("items.0.itemId");
    const upperSet = await planOf(
      writeVariantFolder(root, "low", {
        edit: (set) => ({
          ...set,
          setId: set.setId.toUpperCase(),
          items: set.items.map((item) => ({
            ...item,
            audio: { ...item.audio, assetId: item.audio.assetId.toUpperCase() },
          })),
        }),
      }).folder,
    );
    expect(codes(upperSet)).toEqual(["ID_CASE"]);
    expect(upperSet.refusals[0]!.message).toContain("setId");
    expect(upperSet.refusals[0]!.message).toContain("items.0.audio.assetId");
  });

  it("대문자 uuid 가 뒤 문항(그림 보기 문항)에만 있어도 거절 — 배열의 첫 자리만 보지 않는다(세트 저장소 4차 4S4)", async () => {
    // 3번(배열 자리 2)이 그림 보기 다섯의 문항이다. 그림 참조에는 uuid 칸이 없다(열쇠 · 크기 · 설명 · 지문 — 열쇠는 .png · .webp 로
    // 끝나 uuid 꼴이 될 수 없다) — 그래서 그 문항의 id 와, 보기 그림 뒤에 놓인 음원 자리표로 묻는다.
    const planOf = (
      edit: (item: ListeningPracticeItem) => ListeningPracticeItem,
    ) =>
      planPracticeSetFolder({
        folder: writeVariantFolder(root, "low", {
          edit: (set) => ({
            ...set,
            items: set.items.map((item, i) => (i === 2 ? edit(item) : item)),
          }),
        }).folder,
        nationalImport: false,
      });
    const upperItem = await planOf((item) => ({
      ...item,
      itemId: item.itemId.toUpperCase(),
    }));
    expect(upperItem.set!.items[2]!.choices.map((c) => c.kind)).toEqual(
      Array(5).fill("image"),
    );
    expect(codes(upperItem)).toEqual(["ID_CASE"]);
    expect(upperItem.refusals[0]!.message).toContain("items.2.itemId");
    expect(upperItem.refusals[0]!.message).not.toContain("items.0");
    const upperAudio = await planOf((item) => ({
      ...item,
      audio: { ...item.audio, assetId: item.audio.assetId.toUpperCase() },
    }));
    expect(codes(upperAudio)).toContain("ID_CASE");
    expect(
      upperAudio.refusals.find((r) => r.code === "ID_CASE")!.message,
    ).toContain("items.2.audio.assetId");
  });

  it("문항 id 가 이미 실린 다른 세트(옛 판 포함)와 겹치면 ITEM_ID_COLLISION — 같은 세트의 옛 판은 빼고(연습 서버 6차 S22)", async () => {
    // 연습 서버는 문항 id 를 세트를 넘어 열쇠로 쓴다. 겹침은 DB 의 실린 판 전부(`readPracticeItemIdOwners`)와 같은 실행의 앞 폴더로 잰다
    const { db } = await practiceSetPglite({
      users: [uuid(1)],
      branches: [],
      classes: [],
      students: [],
    });
    const audio = memoryPracticeAudio();
    const load = async (folder: string) =>
      applyPracticeImportPlan(
        await planPracticeSetFolder({ folder, nationalImport: false }),
        { ownerId: uuid(1) },
        { db, audio: audio.audio },
      );
    const low = writeVariantFolder(root, "low");
    await load(low.folder);
    const lowIds = low.set.items.map((i) => i.itemId);
    // 같은 세트의 새 판(발문만 고침) — 제 옛 판과는 겹쳐도 된다
    const lowAgain = writeVariantFolder(root, "low", {
      edit: (set) => ({
        ...set,
        items: set.items.map((item, i) =>
          i === 0 ? { ...item, stemKo: "고친 지어낸 발문" } : item,
        ),
      }),
    });
    const again = await planPracticeSetFolder({
      folder: lowAgain.folder,
      nationalImport: false,
    });
    await checkPracticeItemIdCollisions(again, { planned: new Map(), db });
    expect(again.refusals).toEqual([]);
    expect((await load(lowAgain.folder)).version).toBe(2);
    // 다른 세트(mid)가 low 의 셋째 문항 id 를 쓴다 → 계획에서 거절 · 저장소도 막는다
    const mid = writeVariantFolder(root, "mid", {
      edit: (set) => ({
        ...set,
        items: set.items.map((item, i) =>
          i === 2 ? { ...item, itemId: lowIds[2]! } : item,
        ),
      }),
    });
    const plan = await planPracticeSetFolder({
      folder: mid.folder,
      nationalImport: false,
    });
    expect(plan.refusals).toEqual([]);
    const owners = await readPracticeItemIdOwners(
      db,
      plan.set!.setId,
      plan.set!.items.map((i) => i.itemId),
    );
    expect([...owners]).toEqual([[lowIds[2], low.set.setId]]);
    const planned = new Map<string, string>();
    await checkPracticeItemIdCollisions(plan, { planned, db });
    expect(codes(plan)).toEqual(["ITEM_ID_COLLISION"]);
    // 계획한 폴더의 id 는 같은 실행의 다음 폴더를 위해 적힌다(거절된 폴더도)
    expect(planned.get(plan.set!.items[0]!.itemId)).toBe(plan.set!.setId);
    // DB 를 안 읽으면(계획만) DB 의 실린 판과는 견주지 못한다 — 같은 실행의 앞 폴더와만
    const offline = await planPracticeSetFolder({
      folder: mid.folder,
      nationalImport: false,
    });
    await checkPracticeItemIdCollisions(offline, {
      planned: new Map(),
      db: null,
    });
    expect(offline.refusals).toEqual([]);
    expect(plan.refusals[0]!.message).toContain("3번");
    expect(plan.refusals[0]!.message).toContain(low.set.setId);
    expect(
      describePracticeImportPlan(plan).some((line) =>
        line.includes("ITEM_ID_COLLISION"),
      ),
    ).toBe(true);
    const unchecked = await planPracticeSetFolder({
      folder: mid.folder,
      nationalImport: false,
    });
    await expect(load(mid.folder)).rejects.toMatchObject({
      status: 409,
      code: "ITEM_ID_COLLISION",
    });
    expect(unchecked.set!.setId).not.toBe(low.set.setId);
    expect(await readPracticeSetState(db, unchecked.set!.setId)).toBeNull();
    // 옛 판에만 있던 id 도 겹침이다 — low 3판이 첫 문항 id 를 바꿔도 1 · 2판의 id 는 남는다
    const lowThird = writeVariantFolder(root, "low", {
      edit: (set) => ({
        ...set,
        items: set.items.map((item, i) =>
          i === 0 ? { ...item, itemId: uuid(901) } : item,
        ),
      }),
    });
    expect((await load(lowThird.folder)).version).toBe(3);
    const high = writeVariantFolder(root, "high", {
      edit: (set) => ({
        ...set,
        items: set.items.map((item, i) =>
          i === 0 ? { ...item, itemId: lowIds[0]! } : item,
        ),
      }),
    });
    await expect(load(high.folder)).rejects.toMatchObject({
      code: "ITEM_ID_COLLISION",
    });
  });

  it("files 만 있는 표지(옛 칸 setSha256 없음)에서도 set.json 만 바꾸면 낡은 표지(세트 저장소 3차 3S3)", async () => {
    const low = writeVariantFolder(root, "low");
    const planOf = () =>
      planPracticeSetFolder({ folder: low.folder, nationalImport: false });
    const reviewFile = path.join(low.folder, "review.json");
    const review = JSON.parse(readFileSync(reviewFile, "utf8")) as {
      setSha256?: string;
    };
    delete review.setSha256;
    writeFileSync(reviewFile, JSON.stringify(review));
    expect((await planOf()).refusals).toEqual([]);
    const setFile = path.join(low.folder, "set.json");
    const set = JSON.parse(readFileSync(setFile, "utf8")) as {
      items: { stemKo: string }[];
    };
    set.items[0]!.stemKo = "검수 뒤에 고친 지어낸 발문";
    writeFileSync(setFile, JSON.stringify(set, null, 2));
    const stale = await planOf();
    expect(codes(stale)).toEqual(["REVIEW_STALE"]);
    expect(stale.refusals[0]!.message).toContain("set.json");
  });

  it("변형 — ID3 머리는 재생 표현에서 빠지고, pending/ 열쇠 · 없는 그림 · 크기 다른 그림은 거절", async () => {
    const low = writeVariantFolder(root, "low");
    const plan = await planPracticeSetFolder({
      folder: low.folder,
      nationalImport: false,
    });
    expect(plan.refusals).toEqual([]);
    expect(plan.origin).toBe("variant");
    expect(plan.audio!.start).toBe(20);
    expect(plan.audio!.endExclusive).toBe(low.audio.length);

    const mid = writeVariantFolder(root, "mid", {
      imagePrefix: "pending/middle2-2026-2/mid",
    });
    expect(
      codes(
        await planPracticeSetFolder({
          folder: mid.folder,
          nationalImport: false,
        }),
      ),
    ).toEqual(Array(6).fill("IMAGE_PENDING"));

    const high = writeVariantFolder(root, "high");
    unlinkSync(path.join(high.folder, "images", "q03-choice2.png"));
    writeFileSync(
      path.join(high.folder, "images", "q01-stem.png"),
      grayPng(41, 20),
    );
    expect(
      codes(
        await planPracticeSetFolder({
          folder: high.folder,
          nationalImport: false,
        }),
      ),
      // 표지를 쓴 뒤 그림을 바꿨다 — 표지도 낡았다(2차 2F2)
    ).toEqual(["IMAGE_SIZE", "IMAGE_MISSING", "REVIEW_STALE"]);
  });

  it("원본 세트에 다른 음원을 짝지으면 자리표가 맞지 않아 거절 · 문항보다 짧은 음원도 거절", async () => {
    const { folder } = writeOriginalFolder(root);
    const other = path.join(root, "other.mp3");
    writeFileSync(other, toneAudio(31));
    expect(
      codes(
        await planPracticeSetFolder({
          folder,
          audioPath: other,
          nationalImport: true,
        }),
      ),
      // 표지의 files["audio.mp3"] 는 그 회차의 원본 음원 지문이라 다른 음원은 표지와도 어긋난다(3차 — 원본도 files 필수)
    ).toEqual(["PLACEHOLDER_MISMATCH", "REVIEW_STALE"]);
    const short = path.join(root, "short.mp3");
    writeFileSync(short, toneAudio(20));
    expect(
      codes(
        await planPracticeSetFolder({
          folder,
          audioPath: short,
          nationalImport: true,
        }),
      ),
    ).toEqual(["PLACEHOLDER_MISMATCH", "AUDIO_SHORT", "REVIEW_STALE"]);
  });

  it("폴더 이름과 세트가 다르면 거절 · 계약을 지나지 못하면 거절", async () => {
    const low = writeVariantFolder(root, "low");
    const moved = path.join(root, "listening-variants", "중2", "2026-1", "low");
    const { renameSync } = await import("node:fs");
    mkdirSync(path.dirname(moved), { recursive: true });
    renameSync(low.folder, moved);
    // 옮긴 자리(2026-1)의 원본 음원도 없다 — 그 회차의 원본과 견주지 못한다(2차 2F1)
    expect(
      codes(
        await planPracticeSetFolder({ folder: moved, nationalImport: false }),
      ),
    ).toEqual(["FOLDER_MISMATCH", "ORIGINALS_MISSING"]);
    writeFileSync(path.join(moved, "set.json"), JSON.stringify({ setId: "x" }));
    expect(
      codes(
        await planPracticeSetFolder({ folder: moved, nationalImport: false }),
      ),
    ).toEqual(["CONTRACT"]);
  });
});

describe("싣기 — 자리표를 실제 자산으로 · 다시 돌려도 하나 · 판", () => {
  it("처음 싣기 → 자산 하나 · 그림 여섯 · 판 1, 문서의 음원은 모두 실제 자산 ID", async () => {
    const { pg, db } = await bench();
    const media = memoryPracticeAudio();
    const { folder, placeholder } = writeOriginalFolder(root);
    const plan = await planPracticeSetFolder({ folder, nationalImport: true });
    const result = await applyPracticeImportPlan(
      plan,
      { ownerId: OWNER },
      { db, audio: media.audio, now: () => new Date("2026-12-11T01:00:00Z") },
    );
    const carrier = [...media.carriers.keys()][0]!;
    const assetId = practiceAudioAssetId(carrier, plan.audio!.originalSha256);
    expect(result).toEqual({
      outcome: "created",
      version: 1,
      audio: "uploaded",
      assetId,
      images: { inserted: 6, existing: 0 },
    });
    expect(media.calls.putAsset).toBe(1);
    expect(media.records.get(assetId)).toMatchObject({
      setId: carrier,
      ownerId: OWNER,
      state: "ready",
    });
    const row = (
      await pg.query<{
        document: string;
        media: { audio: { placeholder: string }[] };
      }>(
        `SELECT document::text AS document, media FROM english_listening_practice_set_version`,
      )
    ).rows[0]!;
    expect(row.document).not.toContain(placeholder);
    expect(row.document.split(assetId)).toHaveLength(4); // 문항 셋
    expect(row.media.audio[0]!.placeholder).toBe(placeholder);
    const catalog = createStoredPracticeCatalog(db, {
      includeOriginals: () => true,
    });
    const current = await catalog.current(plan.set!.setId);
    expect(current?.set.items.map((i) => i.audio.assetId)).toEqual([
      assetId,
      assetId,
      assetId,
    ]);
    expect(Object.keys(current!.media.images)).toHaveLength(6);
  });

  it("같은 폴더를 두 번 → 그대로(올리지 않음 · 판 그대로) · 글을 고치면 판 2, 음원은 다시 쓴다", async () => {
    const { pg, db } = await bench();
    const media = memoryPracticeAudio();
    const audio = toneAudio(30);
    const first = writeOriginalFolder(root, { audio });
    const deps = { db, audio: media.audio };
    await applyPracticeImportPlan(
      await planPracticeSetFolder({
        folder: first.folder,
        nationalImport: true,
      }),
      { ownerId: OWNER },
      deps,
    );
    const again = await planPracticeSetFolder({
      folder: first.folder,
      nationalImport: true,
    });
    expect(
      describePracticeImportPlan(
        again,
        await readPracticeSetState(db, first.set.setId),
      ),
    ).toContain("  판: 그대로(판 1) — 쓸 것이 없다");
    expect(
      await applyPracticeImportPlan(again, { ownerId: OWNER }, deps),
    ).toEqual({
      outcome: "unchanged",
      version: 1,
      audio: "skipped",
      assetId: null,
      images: { inserted: 0, existing: 0 },
    });
    expect(media.calls).toEqual({ ensureCarrier: 1, putAsset: 1 });

    writeOriginalFolder(root, { audio, firstStem: "고친 지어낸 발문" });
    const edited = await planPracticeSetFolder({
      folder: first.folder,
      nationalImport: true,
    });
    expect(
      describePracticeImportPlan(
        edited,
        await readPracticeSetState(db, first.set.setId),
      ),
    ).toContain("  판: 바뀜 → 판 1 에서 판 2(옛 판은 남는다)");
    expect(
      await applyPracticeImportPlan(edited, { ownerId: OWNER }, deps),
    ).toMatchObject({
      outcome: "new_version",
      version: 2,
      audio: "reused",
      images: { inserted: 0, existing: 6 },
    });
    expect(media.calls.putAsset).toBe(1);
    expect(
      (
        await pg.query(
          `SELECT version FROM english_listening_practice_set_version`,
        )
      ).rows,
    ).toHaveLength(2);
    expect(
      (await pg.query(`SELECT 1 FROM english_listening_practice_image`)).rows,
    ).toHaveLength(6);
  });

  it("올린 뒤 판 쓰기가 끊겨도, 다시 돌리면 자산을 또 올리지 않는다", async () => {
    const { db } = await bench();
    const media = memoryPracticeAudio();
    const { folder } = writeVariantFolder(root, "low");
    const plan = await planPracticeSetFolder({ folder, nationalImport: false });
    let fail = true;
    const flaky = {
      ...db,
      transaction: <T>(run: Parameters<typeof db.transaction<T>>[0]) => {
        if (fail) {
          fail = false;
          return Promise.reject(new Error("끊김"));
        }
        return db.transaction(run);
      },
    };
    await expect(
      applyPracticeImportPlan(
        plan,
        { ownerId: OWNER },
        { db: flaky, audio: media.audio },
      ),
    ).rejects.toThrow("끊김");
    expect(
      await applyPracticeImportPlan(
        plan,
        { ownerId: OWNER },
        { db: flaky, audio: media.audio },
      ),
    ).toMatchObject({ outcome: "created", audio: "reused" });
    expect(media.calls.putAsset).toBe(1);
    expect(media.records.size).toBe(1);
  });

  it("거절된 계획 · 사람 확인이 남은 회차는 쓰지 않는다 — set.pending.json 은 «확인 대기 N건», set.json 이어도 목록이 남으면 거절", async () => {
    const { db } = await bench();
    const media = memoryPracticeAudio();
    const deps = { db, audio: media.audio };
    // 원본 다리가 확인이 남은 회차를 set.pending.json 으로만 쓴 폴더
    const { folder } = writeOriginalFolder(root, { review: 2, pending: true });
    const pending = await planPracticeSetFolder({
      folder,
      nationalImport: true,
    });
    expect(codes(pending)).toEqual(["REVIEW_PENDING"]);
    expect(pending.refusals[0]!.message).toContain("확인 대기 2건");
    expect(describePracticeImportPlan(pending)).toContain(
      "  확인 대기 2건 — 확인을 마친 뒤에 싣는다",
    );
    await expect(
      applyPracticeImportPlan(pending, { ownerId: OWNER }, deps),
    ).rejects.toThrow("REVIEW_PENDING");
    // set.json 인데 확인 목록이 남은 폴더(어긋난 상태)도 거절 — 넘기는 손잡이는 없다
    writeOriginalFolder(root, { review: 2 });
    const left = await planPracticeSetFolder({ folder, nationalImport: true });
    expect(codes(left)).toEqual(["REVIEW_LEFT"]);
    await expect(
      applyPracticeImportPlan(left, { ownerId: OWNER }, deps),
    ).rejects.toThrow("REVIEW_LEFT");
    // 스위치가 꺼진 원본도 쓰지 않는다
    writeOriginalFolder(root, { review: 0 });
    const off = await planPracticeSetFolder({ folder, nationalImport: false });
    await expect(
      applyPracticeImportPlan(off, { ownerId: OWNER }, deps),
    ).rejects.toThrow("NATIONAL_IMPORT_OFF");
    expect(media.calls).toEqual({ ensureCarrier: 0, putAsset: 0 });
    // 확인을 마치면(목록 0건) 싣는다
    const done = await planPracticeSetFolder({ folder, nationalImport: true });
    expect(done.refusals).toEqual([]);
    expect(describePracticeImportPlan(done)).toContain("  사람 확인: 끝(0건)");
    expect(
      await applyPracticeImportPlan(done, { ownerId: OWNER }, deps),
    ).toMatchObject({ outcome: "created", version: 1 });
    // 계획을 손으로 바꿔 확인 수를 남겨도 쓰기가 한 번 더 막는다
    await expect(
      applyPracticeImportPlan({ ...done, review: 1 }, { ownerId: OWNER }, deps),
    ).rejects.toThrow("확인 대기 1건");
  });

  it("같은 ID 의 자산이 다른 음원이면 멈춘다", async () => {
    const { db } = await bench();
    const media = memoryPracticeAudio();
    const { folder } = writeVariantFolder(root, "low");
    const plan = await planPracticeSetFolder({ folder, nationalImport: false });
    const carrier = await media.audio.ensureCarrier(OWNER, new Date());
    const assetId = practiceAudioAssetId(carrier, plan.audio!.originalSha256);
    await media.audio.putAsset({
      assetId,
      carrierSetId: carrier,
      ownerId: OWNER,
      bytes: toneAudio(2),
      playback: {
        start: 0,
        endExclusive: toneAudio(2).length,
        sha256: createHash("sha256").update(toneAudio(2)).digest("hex"),
        durationMs: 2_000,
      },
      now: new Date(),
    });
    await expect(
      applyPracticeImportPlan(
        plan,
        { ownerId: OWNER },
        { db, audio: media.audio },
      ),
    ).rejects.toThrow("같은 ID 의 음원 자산");

    // 크기 · 자리가 같고 재생 음원 지문만 다른 자산도 멈춘다(검토 S9 — M17)
    const twin = memoryPracticeAudio();
    const twinCarrier = await twin.audio.ensureCarrier(OWNER, new Date());
    await twin.audio.putAsset({
      assetId: practiceAudioAssetId(twinCarrier, plan.audio!.originalSha256),
      carrierSetId: twinCarrier,
      ownerId: OWNER,
      bytes: plan.audio!.bytes,
      playback: {
        start: plan.audio!.start,
        endExclusive: plan.audio!.endExclusive,
        sha256: "f".repeat(64),
        durationMs: plan.audio!.durationMs,
      },
      now: new Date(),
    });
    await expect(
      applyPracticeImportPlan(
        plan,
        { ownerId: OWNER },
        { db, audio: twin.audio },
      ),
    ).rejects.toThrow("같은 ID 의 음원 자산");
  });

  it("들이는 사람 id 는 소문자 한 꼴 — 대문자로 줘도 같은 운반 세트 · 같은 자산(2차 2S2)", async () => {
    const { practiceCarrierSetId } =
      await import("@/lib/english/listening/practice/setImport.server");
    // 글자(a ~ f)가 든 id — 숫자뿐인 id(uuid(1))는 대문자로 바꿔도 같아 시험이 되지 않는다
    const owner = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
    expect(practiceCarrierSetId(owner.toUpperCase())).toBe(
      practiceCarrierSetId(owner),
    );
    const { db } = await practiceSetPglite({
      users: [owner],
      branches: [],
      classes: [],
      students: [],
    });
    const media = memoryPracticeAudio();
    const deps = { db, audio: media.audio };
    const first = writeOriginalFolder(root);
    expect(
      await applyPracticeImportPlan(
        await planPracticeSetFolder({
          folder: first.folder,
          nationalImport: true,
        }),
        { ownerId: owner.toUpperCase() },
        deps,
      ),
    ).toMatchObject({ outcome: "created" });
    writeOriginalFolder(root, { firstStem: "고친 지어낸 발문" });
    expect(
      await applyPracticeImportPlan(
        await planPracticeSetFolder({
          folder: first.folder,
          nationalImport: true,
        }),
        { ownerId: owner },
        deps,
      ),
    ).toMatchObject({ outcome: "new_version", audio: "reused" });
    expect([...media.carriers.values()]).toEqual([{ ownerId: owner }]);
    expect(media.calls.putAsset).toBe(1);
  });

  it("있던 자산을 다시 쓸 때 저장소의 객체가 없으면 멈춘다(검토 S2)", async () => {
    const { db } = await bench();
    const media = memoryPracticeAudio();
    const deps = { db, audio: media.audio };
    const first = writeOriginalFolder(root);
    const created = await applyPracticeImportPlan(
      await planPracticeSetFolder({
        folder: first.folder,
        nationalImport: true,
      }),
      { ownerId: OWNER },
      deps,
    );
    writeOriginalFolder(root, { firstStem: "고친 지어낸 발문" });
    const edited = await planPracticeSetFolder({
      folder: first.folder,
      nationalImport: true,
    });
    await media.storage.remove(media.records.get(created.assetId!)!.storage!);
    await expect(
      applyPracticeImportPlan(edited, { ownerId: OWNER }, deps),
    ).rejects.toThrow("저장소의 객체가 없습니다");
    expect(await readPracticeSetState(db, first.set.setId)).toMatchObject({
      currentVersion: 1,
    });
  });

  it("그림만 · 음원만 바뀐 폴더도 새 판이다(검토 S9 — M9 · M10)", async () => {
    const { db } = await bench();
    const media = memoryPracticeAudio();
    const deps = { db, audio: media.audio };
    const put = async (folder: string, nationalImport: boolean) =>
      applyPracticeImportPlan(
        await planPracticeSetFolder({ folder, nationalImport }),
        { ownerId: OWNER },
        deps,
      );
    const original = writeOriginalFolder(root);
    expect(await put(original.folder, true)).toMatchObject({ version: 1 });
    writeOriginalFolder(root, { shade: 40 });
    expect(await put(original.folder, true)).toMatchObject({
      outcome: "new_version",
      version: 2,
      audio: "reused",
    });
    // 변형은 자리표가 음원과 묶이지 않아 세트 글은 그대로 · 음원만 바뀐다
    const low = writeVariantFolder(root, "low");
    expect(await put(low.folder, false)).toMatchObject({ version: 1 });
    writeVariantFolder(root, "low", { audio: toneAudio(28, { id3: true }) });
    expect(await put(low.folder, false)).toMatchObject({
      outcome: "new_version",
      version: 2,
      audio: "uploaded",
    });
  });
});

describe("확인 표지 · 원본 견주기 · 걸음(검토 F2 · F4 · F1 · S1)", () => {
  it("review.json 이 없거나 확인 목록이 배열이 아니면 거절 — 원본도 변형도(닫힌 쪽으로)", async () => {
    const { db } = await bench();
    const media = memoryPracticeAudio();
    const { folder } = writeOriginalFolder(root, { review: null });
    const missing = await planPracticeSetFolder({
      folder,
      nationalImport: true,
    });
    expect(codes(missing)).toEqual(["REVIEW_MISSING"]);
    await expect(
      applyPracticeImportPlan(
        missing,
        { ownerId: OWNER },
        { db, audio: media.audio },
      ),
    ).rejects.toThrow("REVIEW_MISSING");
    writeFileSync(
      path.join(folder, "review.json"),
      JSON.stringify({ review: "none" }),
    );
    expect(
      codes(await planPracticeSetFolder({ folder, nationalImport: true })),
    ).toEqual(["REVIEW_UNREADABLE"]);
    writeFileSync(path.join(folder, "review.json"), "{");
    expect(
      codes(await planPracticeSetFolder({ folder, nationalImport: true })),
    ).toEqual(["REVIEW_UNREADABLE"]);

    const low = writeVariantFolder(root, "low", { review: null });
    expect(
      codes(
        await planPracticeSetFolder({
          folder: low.folder,
          nationalImport: false,
        }),
      ),
    ).toEqual(["REVIEW_MISSING"]);
    writeVariantFolder(root, "low", { review: 1 });
    expect(
      codes(
        await planPracticeSetFolder({
          folder: low.folder,
          nationalImport: false,
        }),
      ),
    ).toEqual(["REVIEW_LEFT"]);

    // 낡은 검수 표지 — 검수 뒤에 set.json 을 고치면 거절 · 변형 표지에 지문이 없어도 거절(검토 F2 · 리드 2026-12-11)
    const setFile = path.join(low.folder, "set.json");
    const reviewFile = path.join(low.folder, "review.json");
    writeVariantFolder(root, "low");
    writeFileSync(setFile, `${readFileSync(setFile, "utf8")}\n`);
    const stale = await planPracticeSetFolder({
      folder: low.folder,
      nationalImport: false,
    });
    expect(codes(stale)).toEqual(["REVIEW_STALE"]);
    expect(stale.refusals[0]!.message).toContain("낡은 검수 표지");
    writeVariantFolder(root, "low");
    writeFileSync(reviewFile, JSON.stringify({ review: [] }));
    expect(
      codes(
        await planPracticeSetFolder({
          folder: low.folder,
          nationalImport: false,
        }),
      ),
    ).toEqual(["REVIEW_STALE"]);
    // 원본도 옛 칸이 다르면 낡은 표지 · files 없이 옛 칸만 맞는 표지도 이제 거절(3차 — 원본의 files 예외를 걷었다)
    const originalSet = path.join(folder, "set.json");
    writeFileSync(
      path.join(folder, "review.json"),
      JSON.stringify({ review: [], setSha256: "0".repeat(64) }),
    );
    expect(
      codes(await planPracticeSetFolder({ folder, nationalImport: true })),
    ).toEqual(["REVIEW_STALE"]);
    writeFileSync(
      path.join(folder, "review.json"),
      JSON.stringify({
        review: [],
        setSha256: createHash("sha256")
          .update(readFileSync(originalSet))
          .digest("hex"),
      }),
    );
    const onlyOld = await planPracticeSetFolder({
      folder,
      nationalImport: true,
    });
    expect(codes(onlyOld)).toEqual(["REVIEW_STALE"]);
    expect(onlyOld.refusals[0]!.message).toContain("files");

    // 손으로 표지를 지운 계획도 쓰기가 한 번 더 막는다
    writeVariantFolder(root, "low");
    const ok = await planPracticeSetFolder({
      folder: low.folder,
      nationalImport: false,
    });
    expect(ok.refusals).toEqual([]);
    await expect(
      applyPracticeImportPlan(
        { ...ok, review: null },
        { ownerId: OWNER },
        { db, audio: media.audio },
      ),
    ).rejects.toThrow("확인을 마친 표지");
    expect(media.calls).toEqual({ ensureCarrier: 0, putAsset: 0 });
  });

  it("변형 음원이 원본 음원과 같으면 거절 — 그대로 복사 · 꼬리표만 바꾼 복사 · 원본 폴더 없음", async () => {
    const original = writeOriginalFolder(root);
    const plan = async (audio?: Buffer, originalsRoot?: string) =>
      planPracticeSetFolder({
        folder: writeVariantFolder(root, "low", audio ? { audio } : {}).folder,
        nationalImport: false,
        originalsRoot,
      });
    const copied = await plan(original.audio);
    expect(codes(copied)).toEqual(["ORIGINAL_AUDIO"]);
    expect(copied.refusals[0]!.message).toContain(
      path.join("중2", "2026-2", "audio.mp3"),
    );
    // ID3 머리만 붙인 복사 — 재생 표현이 같다
    expect(codes(await plan(toneAudio(30, { id3: true })))).toEqual([
      "ORIGINAL_AUDIO",
    ]);
    expect((await plan()).refusals).toEqual([]);
    // 견줄 원본이 없으면 «같지 않음»이 아니라 거절(2차 2F1) — 원본 폴더째 없음 · 빈 폴더 · 그 회차의 MP3 만 없음
    const variantFolder = path.join(
      root,
      "listening-variants",
      "중2",
      "2026-2",
      "low",
    );
    const missing = async (originalsRoot?: string) =>
      codes(
        await planPracticeSetFolder({
          folder: variantFolder,
          nationalImport: false,
          originalsRoot,
        }),
      );
    rmSync(path.join(root, "listening-originals"), {
      recursive: true,
      force: true,
    });
    expect(await missing()).toEqual(["ORIGINALS_MISSING"]);
    const empty = path.join(root, "empty");
    mkdirSync(empty);
    expect(await missing(empty)).toEqual(["ORIGINALS_MISSING"]);
    // 다른 회차의 음원(원본 그대로)과 이 회차의 PDF 는 있다 — 그 회차의 MP3 가 없으니 거절(다른 회차와 견주지 않는다)
    const partial = path.join(root, "partial");
    mkdirSync(path.join(partial, "중2", "2026-1"), { recursive: true });
    mkdirSync(path.join(partial, "중2", "2026-2"), { recursive: true });
    writeFileSync(
      path.join(partial, "중2", "2026-1", "audio.mp3"),
      original.audio,
    );
    writeFileSync(path.join(partial, "중2", "2026-2", "question.pdf"), "pdf");
    const refused = await planPracticeSetFolder({
      folder: variantFolder,
      nationalImport: false,
      originalsRoot: partial,
    });
    expect(codes(refused)).toEqual(["ORIGINALS_MISSING"]);
    expect(refused.refusals[0]!.message).toContain(
      "listening-originals/중2/2026-2/audio.mp3",
    );
    // 다른 자리를 주면 그 자리의 같은 회차와 견준다
    const elsewhere = path.join(root, "elsewhere");
    mkdirSync(path.join(elsewhere, "중2", "2026-2"), { recursive: true });
    writeFileSync(
      path.join(elsewhere, "중2", "2026-2", "audio.mp3"),
      original.audio,
    );
    expect(codes(await plan(original.audio, elsewhere))).toEqual([
      "ORIGINAL_AUDIO",
    ]);
    expect(
      (await plan(toneAudio(29, { id3: true }), elsewhere)).refusals,
    ).toEqual([]);
  });

  it("검수 표지는 싣는 바이트 전부에 묶인다 — 싣기가 읽는 파일마다 files[경로] 가 같아야 한다(2차 2F2)", async () => {
    const stampOf = (folder: string) =>
      JSON.parse(readFileSync(path.join(folder, "review.json"), "utf8")) as {
        review: unknown[];
        setSha256?: string;
        files?: Record<string, string>;
      };
    const restamp = (
      folder: string,
      edit: (stamp: ReturnType<typeof stampOf>) => void,
    ) => {
      const stamp = stampOf(folder);
      edit(stamp);
      writeFileSync(path.join(folder, "review.json"), JSON.stringify(stamp));
    };
    const planOf = (folder: string, nationalImport = false) =>
      planPracticeSetFolder({ folder, nationalImport });
    const low = writeVariantFolder(root, "low");
    expect(Object.keys(stampOf(low.folder).files!).sort()).toEqual([
      "audio.mp3",
      "images/q01-stem.png",
      ...[1, 2, 3, 4, 5].map((c) => `images/q03-choice${c}.png`),
      "set.json",
    ]);

    // 안 쓰는 그림 · 숨김 파일 · 작업 파일이 폴더에 더 있어도 · files 에 안 읽는 열쇠가 더 있어도 싣는다(통째 견주기 아님)
    writeFileSync(path.join(low.folder, "images", "unused.png"), grayPng(9, 9));
    writeFileSync(path.join(low.folder, "images", ".DS_Store"), "finder");
    writeFileSync(path.join(low.folder, "manifest.json"), "{}");
    restamp(low.folder, (stamp) => {
      stamp.files!["images/unused.png"] = "a".repeat(64);
      stamp.files!["manifest.json"] = "b".repeat(64);
    });
    const ok = await planOf(low.folder);
    expect(ok.refusals).toEqual([]);
    const { db } = await bench();
    const media = memoryPracticeAudio();
    expect(
      await applyPracticeImportPlan(
        ok,
        { ownerId: OWNER },
        { db, audio: media.audio },
      ),
    ).toMatchObject({ outcome: "created" });

    // set.json 이 가리키는 그림의 열쇠가 files 에 없으면 거절
    restamp(low.folder, (stamp) => {
      delete stamp.files!["images/q01-stem.png"];
    });
    const unlisted = await planOf(low.folder);
    expect(codes(unlisted)).toEqual(["REVIEW_STALE"]);
    expect(unlisted.refusals[0]!.message).toContain("images/q01-stem.png");

    // 검수 뒤에 음원만 바꿨다(검토 2F2 탐침 B) — set.json 은 그대로
    writeVariantFolder(root, "low");
    writeFileSync(path.join(low.folder, "audio.mp3"), toneAudio(31));
    const swapped = await planOf(low.folder);
    expect(codes(swapped)).toEqual(["REVIEW_STALE"]);
    expect(swapped.refusals[0]!.message).toContain("audio.mp3");
    expect(swapped.refusals[0]!.message).not.toContain("set.json");

    // 변형은 files 가 있어야 한다 · 꼴이 아니면(대문자 hex · 배열) 읽지 못함
    writeVariantFolder(root, "low");
    restamp(low.folder, (stamp) => {
      delete stamp.files;
    });
    expect(codes(await planOf(low.folder))).toEqual(["REVIEW_STALE"]);
    writeVariantFolder(root, "low");
    restamp(low.folder, (stamp) => {
      stamp.files!["set.json"] = stamp.files!["set.json"]!.toUpperCase();
    });
    expect(codes(await planOf(low.folder))).toEqual(["REVIEW_UNREADABLE"]);
    restamp(low.folder, (stamp) => {
      (stamp as { files: unknown }).files = ["set.json"];
    });
    expect(codes(await planOf(low.folder))).toEqual(["REVIEW_UNREADABLE"]);

    // 원본도 files 가 있어야 한다(3차 — 원본 다리가 늘 쓴다 · store.md §14.2 의 예외를 걷음) · 폴더 밖 원본 음원까지 «audio.mp3» 로 견준다
    const original = writeOriginalFolder(root, { stamp: false });
    expect(codes(await planOf(original.folder, true))).toEqual([
      "REVIEW_STALE",
    ]);
    writeOriginalFolder(root, { stamp: true });
    expect(stampOf(original.folder).files!["audio.mp3"]).toBe(
      createHash("sha256").update(original.audio).digest("hex"),
    );
    expect((await planOf(original.folder, true)).refusals).toEqual([]);
    writeFileSync(
      path.join(original.folder, "images", "q01-stem.png"),
      grayPng(40, 20, 7),
    );
    expect(codes(await planOf(original.folder, true))).toEqual([
      "REVIEW_STALE",
    ]);
  });

  it("같은 음원 구간을 쓰는 이웃 문항은 한 걸음 · 걸음 사이 쉼이 짧으면 경고", async () => {
    const { folder } = writeOriginalFolder(root, {
      edit: (set) => {
        const second = {
          ...set.items[1]!,
          audio: { ...set.items[1]!.audio, startMs: 8_100 },
        };
        return {
          ...set,
          items: [
            set.items[0]!,
            second,
            {
              ...set.items[2]!,
              audio: second.audio,
              sentences: second.sentences,
            },
          ],
        };
      },
    });
    const plan = await planPracticeSetFolder({ folder, nationalImport: true });
    expect(plan.refusals).toEqual([]);
    expect(plan.steps).toEqual([[2, 3]]);
    expect(plan.warnings).toEqual([
      "문항 사이 쉼이 100ms 입니다(1 · 2번) — 실전 구간 앞뒤 여유(약 0.1초)에 이웃 소리가 섞일 수 있습니다.",
    ]);
    const text = describePracticeImportPlan(plan).join("\n");
    expect(text).toContain("같은 구간 묶음(실전 한 걸음): 2 · 3번");
    expect(text).toContain("⚠ 문항 사이 쉼이 100ms");
    // 떨어져 있는 같은 구간은 묶지 않는다(한 화면에 둘 수 없다)
    const a = { assetId: "a", startMs: 0, endMs: 5_000 };
    const b = { assetId: "a", startMs: 6_000, endMs: 9_000 };
    expect(
      examSteps({ items: [{ audio: a }, { audio: b }, { audio: a }] }).map(
        (step) => step.items,
      ),
    ).toEqual([[0], [1], [2]]);
  });
});
