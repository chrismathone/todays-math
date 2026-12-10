// @vitest-environment node
/**
 * 듣기평가 연습 세트 싣기(D-166) — 계획(아무것도 안 씀) · 원본 스위치 · 자리표 바꾸기 · 다시 돌려도 하나(멱등) · 판 올리기.
 * 폴더는 임시 자리에 지어낸 세트로 만든다(원본 글 없음). 음원은 실제 비공개 Storage API(가짜 fetch) 로 올린다.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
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
import {
  applyPracticeImportPlan,
  describePracticeImportPlan,
  planPracticeSetFolder,
  practiceAudioAssetId,
} from "@/lib/english/listening/practice/setImport";
import {
  createStoredPracticeCatalog,
  readPracticeSetState,
} from "@/lib/english/listening/practice/setStore";
import { decodeMp3 } from "@/lib/english/listening/media/mp3";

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
    }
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
    ).toEqual(["IMAGE_SIZE", "IMAGE_MISSING"]);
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
    ).toEqual(["PLACEHOLDER_MISMATCH"]);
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
    ).toEqual(["PLACEHOLDER_MISMATCH", "AUDIO_SHORT"]);
  });

  it("폴더 이름과 세트가 다르면 거절 · 계약을 지나지 못하면 거절", async () => {
    const low = writeVariantFolder(root, "low");
    const moved = path.join(root, "listening-variants", "중2", "2026-1", "low");
    const { renameSync, mkdirSync } = await import("node:fs");
    mkdirSync(path.dirname(moved), { recursive: true });
    renameSync(low.folder, moved);
    expect(
      codes(
        await planPracticeSetFolder({ folder: moved, nationalImport: false }),
      ),
    ).toEqual(["FOLDER_MISMATCH"]);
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
  });
});
