/**
 * 듣기평가 연습 세트 싣기 · 음원 · 그림 시험의 바탕 — 지어낸 세트 폴더를 임시 자리에 만든다(원본 글은 없다).
 *
 *  - 음원: 시험 소리(`tone.mp3`, 1초 남짓 · 44.1kHz 단일)를 이어 붙인 MP3. 앞에 ID3 머리를 붙일 수 있다(재생 표현은 그것을 걷는다).
 *  - 그림: 회색 PNG(진짜 PNG — 서명 · IHDR · IDAT · IEND).
 *  - 세트: 문항 셋(1 ~ 8초 · 10 ~ 17초 · 20 ~ 27초). 1번은 발문 그림, 3번은 그림 보기 다섯.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { createListeningStorageApi } from "@/lib/english/listening/media/storageApi";
import type { ListeningMediaRecord } from "@/lib/english/listening/media/store";
import { storageReadyRecord } from "@/lib/english/listening/runtime/storageAssets";
import {
  originalAudioPlaceholder,
  type PracticeAudioStore,
} from "@/lib/english/listening/practice/setImport";
import { practiceStoreUuid } from "@/lib/english/listening/practice/setStore";
import { fakeListeningStorage } from "../fixtures/english-listening/fakeStorage";

const TONE = readFileSync(
  new URL("../fixtures/english-listening/tone.mp3", import.meta.url),
);

/** 시험 소리를 `copies` 번 이은 MP3(1번 ≈ 1.045초). `id3` 면 앞에 ID3v2 머리(글 10바이트)를 붙인다 */
export function toneAudio(copies: number, options: { id3?: boolean } = {}) {
  const body = Buffer.concat(Array.from({ length: copies }, () => TONE));
  if (!options.id3) return body;
  const text = Buffer.from("TAG-TEXT-0");
  return Buffer.concat([
    Buffer.from([73, 68, 51, 3, 0, 0, 0, 0, 0, text.length]),
    text,
    body,
  ]);
}

/** 회색 PNG 한 장 — `shade` 로 내용(지문)을 바꾼다 */
export function grayPng(width: number, height: number, shade = 128) {
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 비트 깊이
  ihdr[9] = 0; // 회색
  const rows = Buffer.alloc((width + 1) * height, shade);
  for (let y = 0; y < height; y++) rows[y * (width + 1)] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const id = (name: string) => {
  const hex = createHash("sha256").update(`test:${name}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

export interface SetSpec {
  grade?: ListeningPracticeSet["grade"];
  year?: 2025 | 2026;
  round?: 1 | 2;
  kind?: ListeningPracticeSet["kind"];
  /** 음원 자리표 — 원본은 음원 sha256 에서 정해진다(`originalAudioPlaceholder`) */
  placeholder: string;
  /** 그림 열쇠 앞머리(`listening-original/middle2/2026-2` · `pending/…`) */
  imagePrefix: string;
  /** 문항 1번 발문 글(판을 바꿀 때) */
  firstStem?: string;
}

/** 문항 하나 — 문항 id 는 세트마다 다르다(`setKey` — 연습 서버는 문항 id 를 세트를 넘어 열쇠로 쓴다 · 싣기의 `ITEM_ID_COLLISION`) */
const item = (
  setKey: string,
  n: number,
  start: number,
  placeholder: string,
  extra: Partial<ListeningPracticeSet["items"][number]> = {},
): ListeningPracticeSet["items"][number] => ({
  itemId: id(`item:${setKey}:${n}`),
  number: n,
  type: "gist",
  stemKo: `${n}번 지어낸 발문`,
  choices: ["one", "two", "three", "four", "five"].map((t) => ({
    kind: "text" as const,
    text: `${t} made-up choice`,
  })),
  answer: 2,
  audio: { assetId: placeholder, startMs: start, endMs: start + 7_000 },
  sentences: [
    {
      index: 0,
      speaker: "M",
      en: "This is a made-up line.",
      ko: "지어낸 줄입니다.",
      startMs: start + 500,
      endMs: start + 3_000,
    },
    {
      index: 1,
      speaker: "W",
      en: "Another made-up line.",
      ko: "또 지어낸 줄입니다.",
      startMs: start + 3_000,
      endMs: start + 6_500,
    },
  ],
  ...extra,
});

export function makeSet(spec: SetSpec): ListeningPracticeSet {
  const grade = spec.grade ?? "middle2";
  const year = spec.year ?? 2026;
  const round = spec.round ?? 2;
  const kind = spec.kind ?? "original";
  const key = (name: string) => `${spec.imagePrefix}/${name}`;
  const setKey = `set:${grade}:${year}:${round}:${kind}`;
  return {
    setId: id(setKey),
    grade,
    year,
    round,
    kind,
    approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
    items: [
      item(setKey, 1, 1_000, spec.placeholder, {
        stemKo: spec.firstStem ?? "1번 지어낸 발문",
        stemImage: { key: key("q01-stem.png"), width: 40, height: 20 },
      }),
      item(setKey, 2, 10_000, spec.placeholder),
      item(setKey, 3, 20_000, spec.placeholder, {
        choices: [1, 2, 3, 4, 5].map((c) => ({
          kind: "image" as const,
          image: { key: key(`q03-choice${c}.png`), width: 16, height: 16 },
        })),
      }),
    ],
  };
}

/** 세트가 쓰는 그림 파일 — 열쇠의 마지막 이름 → PNG */
export function setImages(set: ListeningPracticeSet, shade = 128) {
  const files = new Map<string, Buffer>();
  for (const it of set.items) {
    if (it.stemImage)
      files.set(
        path.posix.basename(it.stemImage.key),
        grayPng(it.stemImage.width, it.stemImage.height, shade),
      );
    for (const c of it.choices)
      if (c.kind === "image")
        files.set(
          path.posix.basename(c.image.key),
          grayPng(c.image.width, c.image.height, shade + files.size),
        );
  }
  return files;
}

export const GRADE_FOLDER: Record<ListeningPracticeSet["grade"], string> = {
  middle1: "중1",
  middle2: "중2",
  middle3: "중3",
  high1: "고1",
  high2: "고2",
  high3: "고3",
};

/**
 * 원본 세트 폴더 — `{root}/listening-original-sets/중2/2026-2/` 에 set.json · review.json · images/, 음원은
 * `{root}/listening-originals/중2/2026-2/audio.mp3`. 자리표는 음원 sha256 에서 정한다.
 */
export function writeOriginalFolder(
  root: string,
  options: {
    audio?: Buffer;
    /** review.json 의 확인 목록 수 — 기본 0(확인 끝) · null 이면 review.json 을 쓰지 않는다 */
    review?: number | null;
    /** 원본 다리처럼 확인이 남은 회차를 `set.pending.json` 으로만 쓴다 */
    pending?: boolean;
    firstStem?: string;
    shade?: number;
    edit?: (set: ListeningPracticeSet) => ListeningPracticeSet;
    /** 학년(기본 중2) — 2026-2 회차 */
    grade?: ListeningPracticeSet["grade"];
    /** 원본 다리처럼 `files`(싣는 바이트 전부의 지문 — 음원은 폴더 밖 원본 음원)를 쓴 표지 — 기본 참(3차 — 원본도 `files` 가 있어야 싣는다) */
    stamp?: boolean;
  } = {},
) {
  const audio = options.audio ?? toneAudio(30);
  const grade = options.grade ?? "middle2";
  const placeholder = originalAudioPlaceholder(
    createHash("sha256").update(audio).digest("hex"),
  );
  let set = makeSet({
    grade,
    placeholder,
    imagePrefix: `listening-original/${grade}/2026-2`,
    firstStem: options.firstStem,
  });
  if (options.edit) set = options.edit(set);
  const folder = path.join(
    root,
    "listening-original-sets",
    GRADE_FOLDER[grade],
    "2026-2",
  );
  const audioFolder = path.join(
    root,
    "listening-originals",
    GRADE_FOLDER[grade],
    "2026-2",
  );
  writeFolder(
    folder,
    set,
    setImages(set, options.shade),
    options.review === undefined ? 0 : options.review,
    options.pending ? "set.pending.json" : "set.json",
    options.stamp === false ? null : audio,
  );
  mkdirSync(audioFolder, { recursive: true });
  writeFileSync(path.join(audioFolder, "audio.mp3"), audio);
  return { folder, set, audio, placeholder };
}

/**
 * 변형 세트 폴더 — `{root}/listening-variants/중2/2026-2/{low|mid|high}/` 에 set.json · review.json(검수 끝 표지 — 변형 도구처럼
 * `setSha256` · `files`) · audio.mp3 · images/.
 * 변형 음원은 그 회차의 원본 음원과 견주므로(2차 2F1) `listening-originals/중2/2026-2/audio.mp3` 가 없으면 원본 기본 음원(30초)을 둔다.
 * 기본 변형 음원(29초 · ID3)은 원본 기본(30초)과 재생 표현이 다르다.
 */
export function writeVariantFolder(
  root: string,
  level: "low" | "mid" | "high",
  options: {
    audio?: Buffer;
    imagePrefix?: string;
    images?: boolean;
    /** review.json 의 확인 목록 수 — 기본 0 · null 이면 쓰지 않는다 */
    review?: number | null;
    edit?: (set: ListeningPracticeSet) => ListeningPracticeSet;
  } = {},
) {
  const audio = options.audio ?? toneAudio(29, { id3: true });
  const originalRound = path.join(root, "listening-originals", "중2", "2026-2");
  mkdirSync(originalRound, { recursive: true });
  if (!existsSync(path.join(originalRound, "audio.mp3")))
    writeFileSync(path.join(originalRound, "audio.mp3"), toneAudio(30));
  let set = makeSet({
    kind: level,
    placeholder: id(`variant:${level}:audio`),
    imagePrefix:
      options.imagePrefix ?? `listening-variant/middle2/2026-2/${level}`,
  });
  if (options.edit) set = options.edit(set);
  const folder = path.join(root, "listening-variants", "중2", "2026-2", level);
  writeFolder(
    folder,
    set,
    options.images === false ? new Map() : setImages(set),
    options.review === undefined ? 0 : options.review,
    "set.json",
    audio,
  );
  writeFileSync(path.join(folder, "audio.mp3"), audio);
  return { folder, set, audio };
}

function writeFolder(
  folder: string,
  set: ListeningPracticeSet,
  images: Map<string, Buffer>,
  review: number | null,
  setFile = "set.json",
  /**
   * 변형 도구처럼 검수한 바이트를 표지에 적는다 — `setSha256`(옛 칸 · set.json) · `files`(2차 2F2 — set.json · 싣기가 읽는 음원 ·
   * images/ 아래 파일). 값은 싣기가 읽을 음원(변형은 폴더의 audio.mp3 · 원본은 폴더 밖 원본 음원). null 이면 표지에 지문을 안 적는다
   */
  stamp: Buffer | null = null,
) {
  mkdirSync(path.join(folder, "images"), { recursive: true });
  const setBytes = Buffer.from(JSON.stringify(set, null, 2));
  writeFileSync(path.join(folder, setFile), setBytes);
  const sha = (bytes: Uint8Array) =>
    createHash("sha256").update(bytes).digest("hex");
  if (review !== null)
    writeFileSync(
      path.join(folder, "review.json"),
      JSON.stringify({
        review: Array.from({ length: review }, (_, i) => ({ number: i + 1 })),
        ...(stamp
          ? {
              setSha256: sha(setBytes),
              files: {
                [setFile]: sha(setBytes),
                "audio.mp3": sha(stamp),
                ...Object.fromEntries(
                  [...images].map(([name, bytes]) => [
                    `images/${name}`,
                    sha(bytes),
                  ]),
                ),
              },
            }
          : {}),
      }),
    );
  for (const [name, bytes] of images)
    writeFileSync(path.join(folder, "images", name), bytes);
}

/**
 * 싣기 도구의 음원 자리 — 실제 비공개 Storage API(가짜 fetch) 에 올리고, 자산 줄은 기억 속 Map 에 `storageReadyRecord` 그대로 둔다.
 * 운반 세트는 Map 하나(주인 · 숨김). 기존 음원 길(`createListeningMediaService`)이 같은 Map 을 `store.get` 으로 읽는다.
 */
export function memoryPracticeAudio() {
  const fake = fakeListeningStorage();
  const storage = createListeningStorageApi(fake.config, fake.fetchImpl);
  const records = new Map<string, ListeningMediaRecord>();
  const carriers = new Map<string, { ownerId: string }>();
  const calls = { ensureCarrier: 0, putAsset: 0 };
  const audio: PracticeAudioStore = {
    async ensureCarrier(ownerId) {
      calls.ensureCarrier++;
      const setId = practiceStoreUuid(`media-carrier:${ownerId}`);
      carriers.set(setId, { ownerId });
      return setId;
    },
    async findAsset(assetId) {
      const record = records.get(assetId);
      return record
        ? {
            setId: record.setId,
            ownerId: record.ownerId,
            state: record.state,
            playbackSha256: record.playback?.sha256 ?? null,
            playbackBytes: record.playback?.totalBytes ?? null,
          }
        : null;
    },
    async checkAsset(assetId) {
      const record = records.get(assetId);
      if (!record?.storage) throw new Error("자산 없음");
      await storage.check(record.storage);
    },
    async putAsset(input) {
      calls.putAsset++;
      const ref = await storage.upload({
        ownerId: input.ownerId,
        assetId: input.assetId,
        bytes: input.bytes.length,
        mimeType: "audio/mpeg",
        // 실제 저장(`setImport.server.ts`)처럼 1MB 씩
        read: async function* () {
          for (let at = 0; at < input.bytes.length; at += 1024 * 1024)
            yield input.bytes.subarray(at, at + 1024 * 1024);
        },
      });
      records.set(
        input.assetId,
        storageReadyRecord({
          assetId: input.assetId,
          setId: input.carrierSetId,
          ownerId: input.ownerId,
          branchId: null,
          storage: {
            ...ref,
            start: input.playback.start,
            endExclusive: input.playback.endExclusive,
          },
          mimeType: "audio/mpeg",
          sha256: input.playback.sha256,
          durationMs: input.playback.durationMs,
          now: input.now.getTime(),
        }),
      );
    },
  };
  return { fake, storage, records, carriers, calls, audio };
}

/** `first` 번째와 그 다음 문항이 한 담화(같은 음원 구간 · 같은 문장)를 쓰게 — 실전에서 한 걸음(고2 · 고3 19 · 20번 꼴) */
export function shareSegment(set: ListeningPracticeSet, first = 0) {
  return {
    ...set,
    items: set.items.map((item, i) =>
      i === first + 1
        ? {
            ...item,
            audio: set.items[first]!.audio,
            sentences: set.items[first]!.sentences,
          }
        : item,
    ),
  };
}
