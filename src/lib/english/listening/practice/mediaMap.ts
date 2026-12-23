/**
 * 듣기평가 연습 세트 판의 «매체 지도»(D-166) — 판 줄의 `media` 칸. 순수 함수다.
 *
 *  - `audio`: 세트의 음원 자리표(`audio.assetId`)를 실제 듣기 음원 자산(`english_listening_media_asset`)으로 바꾼 표.
 *    자산은 싣기 도구가 들인 사람의 «숨긴 운반 세트»(`carrierSetId`)에 매단다 — 표 초안 머리말.
 *  - `clips`: 실전에서 «지금 문항 구간만» 내 줄 바이트 구간. 재생 표현(ID3 를 걷은 MP3 프레임 열) 안의 `[start, endExclusive)`.
 *    들일 때 MP3 프레임 경계로 재 둔다(`practiceClipRanges`) — 내 줄 때 음원을 풀지 않는다.
 *  - `images`: 그림 열쇠 → 지문(sha256). 그림 바이트는 `english_listening_practice_image` 에 지문으로 한 번 둔다.
 */
import { z } from "zod";
import type {
  ListeningPracticeImageRef,
  ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import { MAX_DURATION_MS, parseMp3 } from "../media/mp3";

/** 연습 그림 한 장의 상한 — 싣기(setImport) · 변형본 도구(attach-images)가 같이 쓴다. */
export const PRACTICE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

const sha256 = z.string().regex(/^[a-f0-9]{64}$/);
const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

const setMediaSchema = <Mime extends string>(imageMime: Mime) =>
  z
    .strictObject({
      v: z.literal(1),
      carrierSetId: z.uuid(),
      ownerId: z.uuid(),
      audio: z
        .array(
          z.strictObject({
            /** 세트 원고(set.json)의 자리표 — 들인 뒤 문서에서는 `assetId` 로 바뀌어 있다 */
            placeholder: z.uuid(),
            assetId: z.uuid(),
            mimeType: z.literal("audio/mpeg"),
            originalSha256: sha256,
            playbackSha256: sha256,
            playbackBytes: count.min(1),
            durationMs: count.min(1),
          }),
        )
        .min(1)
        .max(4),
      clips: z.record(
        z.uuid(),
        z.strictObject({
          assetId: z.uuid(),
          start: count,
          endExclusive: count.min(1),
          durationMs: count.min(1),
        }),
      ),
      images: z.record(
        z.string().min(5).max(300),
        z.strictObject({
          sha256,
          mimeType: z.literal(imageMime),
          width: z.number().int().min(1).max(4000),
          height: z.number().int().min(1).max(4000),
          bytes: count.min(1),
        }),
      ),
    })
    .superRefine((media, ctx) => {
      const assets = new Map(media.audio.map((a) => [a.assetId, a]));
      if (assets.size !== media.audio.length)
        ctx.addIssue({ code: "custom", message: "음원 자산이 겹칩니다." });
      for (const [itemId, clip] of Object.entries(media.clips)) {
        const asset = assets.get(clip.assetId);
        if (
          !asset ||
          clip.start >= clip.endExclusive ||
          clip.endExclusive > asset.playbackBytes
        )
          ctx.addIssue({
            code: "custom",
            path: ["clips", itemId],
            message: "실전 구간이 음원 밖입니다.",
          });
      }
    });
export const practiceSetMediaSchema = setMediaSchema("image/png");
export type PracticeSetMedia = z.infer<typeof practiceSetMediaSchema>;
/** 은행 묶음의 그림은 WebP 이고, 바이트는 비공개 보관함에 있다(`bankImages.ts`) */
export const bankSetMediaSchema = setMediaSchema("image/webp");
export type BankSetMedia = z.infer<typeof bankSetMediaSchema>;

/** 세트가 쓰는 그림 열쇠 전부(발문 그림 · 그림 보기) — 문항 차례대로, 겹치면 한 번 */
export function practiceImageRefs(set: Pick<ListeningPracticeSet, "items">) {
  const refs = new Map<
    string,
    ListeningPracticeImageRef & { itemId: string }
  >();
  for (const item of set.items) {
    const images = [
      ...(item.stemImage ? [item.stemImage] : []),
      ...item.choices.flatMap((c) => (c.kind === "image" ? [c.image] : [])),
    ];
    for (const image of images)
      if (!refs.has(image.key))
        refs.set(image.key, { ...image, itemId: item.itemId });
  }
  return [...refs.values()];
}

/**
 * 판 문서가 이 열쇠의 그림 참조에 적은 지문 전부 — 열쇠가 두 자리 이상에 놓이면 자리마다(겹친 열쇠의 뒤 자리도 본다).
 * 지문이 없는 참조(지문을 채우기 전에 실린 판)는 뺀다. 다시 판정은 이 값을 믿고, 그림 길은 매체 지도의 지문으로 바이트를 찾는다 —
 * 둘이 하나여야 학생이 본 그림과 다시 판정이 믿는 그림이 같다(세트 저장소 4차 4S3).
 */
export function practiceImageSha256s(
  set: Pick<ListeningPracticeSet, "items">,
  key: string,
): string[] {
  return set.items.flatMap((item) =>
    [
      ...(item.stemImage ? [item.stemImage] : []),
      ...item.choices.flatMap((c) => (c.kind === "image" ? [c.image] : [])),
    ].flatMap((ref) =>
      ref.key === key && ref.sha256 !== undefined ? [ref.sha256] : [],
    ),
  );
}

/** 한 문항이 화면에 그리는 그림 열쇠(실전 중 «지금 문항»의 그림만 내 줄 때) */
export function practiceItemImageKeys(
  item: ListeningPracticeSet["items"][number],
): string[] {
  return [
    ...(item.stemImage ? [item.stemImage.key] : []),
    ...item.choices.flatMap((c) => (c.kind === "image" ? [c.image.key] : [])),
  ];
}

/**
 * 세트 문서가 매체 지도와 맞는가 — 모든 문항 음원이 지도의 자산이고, 실전 구간이 있고, 모든 그림 열쇠가 지도에 있고 크기 ·
 * 지문(판 문서가 적었으면 — 4차 4S3)이 같다. 쓸 때(`putPracticeSetVersion`)와 읽을 때(`parseVersion`) 둘 다 거른다.
 * 맞지 않는 까닭을 글로 돌려준다(빈 배열이면 맞다).
 */
export function practiceMediaMismatches(
  set: Pick<ListeningPracticeSet, "items">,
  media: PracticeSetMedia | BankSetMedia,
): string[] {
  const out: string[] = [];
  const assets = new Set(media.audio.map((a) => a.assetId));
  for (const item of set.items) {
    if (!assets.has(item.audio.assetId))
      out.push(`${item.number}번 음원이 매체 지도에 없습니다.`);
    const clip = media.clips[item.itemId];
    if (!clip || clip.assetId !== item.audio.assetId)
      out.push(`${item.number}번 실전 구간이 없습니다.`);
  }
  for (const ref of practiceImageRefs(set)) {
    const image = media.images[ref.key];
    if (!image) out.push(`그림 ${ref.key} 가 매체 지도에 없습니다.`);
    else if (image.width !== ref.width || image.height !== ref.height)
      out.push(`그림 ${ref.key} 의 크기가 다릅니다.`);
    else if (
      practiceImageSha256s(set, ref.key).some((sha) => sha !== image.sha256)
    )
      out.push(`그림 ${ref.key} 의 지문이 매체 지도와 다릅니다.`);
  }
  if (Object.keys(media.clips).length !== set.items.length)
    out.push("실전 구간 수가 문항 수와 다릅니다.");
  if (Object.keys(media.images).length !== practiceImageRefs(set).length)
    out.push("그림 수가 세트의 그림 열쇠 수와 다릅니다.");
  return out;
}

/** 실전 구간 앞뒤로 더 넣는 프레임 수 — 비트 저장소(앞 프레임의 자료를 빌려 쓰는 MP3 프레임)와 인코더 지연을 덮는다 */
export const PRACTICE_CLIP_LEAD_FRAMES = 4;
export const PRACTICE_CLIP_TRAIL_FRAMES = 4;
/**
 * «매체 규칙 판» — 실전 구간을 자르는 규칙(위의 여유 프레임 · `practiceClipRanges` 의 셈)의 판. 내용 지문에 든다(`setStore.ts`) —
 * 규칙을 바꾸면 이 수를 올려라. 그래야 같은 폴더를 다시 들일 때 «그대로»가 아니라 새 판(고친 구간)이 선다(검토 F3).
 */
export const PRACTICE_CLIP_RULE = 1;

/**
 * 실전 걸음 사이의 «쉼»이 이보다 짧으면 싣기가 경고한다 — 구간 앞뒤 여유(약 0.1초)에 이웃 소리가 든다(검토 S1).
 * 걸음(같은 음원 구간을 쓰는 이웃 문항은 한 걸음 — 검토 F1)의 정의는 실전의 `exam.ts` `examSteps` 한 곳이다.
 */
export const PRACTICE_CLIP_GAP_WARN_MS = 300;

export interface PracticeClipRange {
  itemId: string;
  /** 재생 표현(ID3 를 걷은 프레임 열) 안의 바이트 */
  start: number;
  endExclusive: number;
  frames: number;
}

/**
 * 회차 음원(원본 파일 바이트)에서 문항마다 «실전 구간»의 바이트를 MP3 프레임 경계로 정한다.
 * 기존 엄격한 프레임 읽기(`parseMp3`)를 그대로 쓴다 — 같은 꼴 · 같은 표본률의 프레임만 받는다.
 * 시각 → 프레임은 «정보 프레임(Xing/Info) + 표본 위치 ÷ 프레임당 표본»으로 어림하고, 앞뒤로 몇 프레임씩 더 넣어
 * 인코더 지연(수십 ms)과 비트 저장소를 덮는다. 구간 사이는 답 쓰는 쉼이라 이웃 문항의 말이 들어오지 않는다.
 */
export function practiceClipRanges(
  original: Buffer,
  items: readonly {
    itemId: string;
    audio: { startMs: number; endMs: number };
  }[],
): PracticeClipRange[] {
  const parsed = parseMp3(original, MAX_DURATION_MS);
  const offsets = [0];
  for (const frame of parsed.frames)
    offsets.push(offsets.at(-1)! + frame.length);
  if (offsets.at(-1) !== parsed.audioEnd - parsed.audioStart)
    throw new Error("음원 프레임의 길이가 재생 표현과 맞지 않습니다.");
  const perFrame = parsed.samples / parsed.frames.length;
  // LAME 정보 프레임이 있으면(무음 틈 정보) 첫 프레임은 소리가 없다
  const info = parsed.expectedSamples !== undefined ? 1 : 0;
  const frameAt = (ms: number) =>
    info + Math.floor((ms * parsed.sampleRate) / 1000 / perFrame);
  return items.map((item) => {
    const first = Math.max(
      info,
      frameAt(item.audio.startMs) - PRACTICE_CLIP_LEAD_FRAMES,
    );
    const last = Math.min(
      parsed.frames.length,
      frameAt(item.audio.endMs) + 1 + PRACTICE_CLIP_TRAIL_FRAMES,
    );
    if (last - first < 2)
      throw new Error("문항 구간이 음원 밖이거나 너무 짧습니다.");
    return {
      itemId: item.itemId,
      start: offsets[first]!,
      endExclusive: offsets[last]!,
      frames: last - first,
    };
  });
}

/**
 * 회차 음원이 가변 비트율(VBR)이면 그 까닭, 고정 비트율(CBR)이면 null.
 * 혼자 연습은 회차 음원 전체 안을 `currentTime` 으로 옮겨 문장 구간을 튼다 — VBR 이면 브라우저(Safari 등)가 시각을 바이트로
 * 어림하다 문장 경계가 어긋난다(학생 화면 검토 S4). 그래서 싣기가 거절한다(`AUDIO_VBR`).
 * - 첫 프레임의 머리 표지가 `Xing`(LAME 의 VBR 표지) 또는 `VBRI` 면 VBR. `Info`(CBR 표지)는 CBR.
 * - 소리 프레임(머리 프레임을 뺀)의 비트율이 둘 이상이면 VBR(머리 없는 VBR).
 * 프레임 읽기는 `parseMp3` 그대로 — 같은 꼴 · 같은 표본률의 프레임만 받는다(아니면 던진다).
 */
export function practiceVariableBitrate(original: Buffer): string | null {
  const parsed = parseMp3(original, MAX_DURATION_MS);
  const first = parsed.frames[0]!;
  const a = first[1]!;
  const mpeg1 = ((a >> 3) & 3) === 3;
  const mono = first[3]! >> 6 === 3;
  const side = mpeg1 ? (mono ? 17 : 32) : mono ? 9 : 17;
  // 표지는 «머리 4 + 곁 정보» 자리 — CRC 가 있어도 LAME · ffmpeg 는 그 자리에 쓴다(세트 저장소 3차 3S1).
  // CRC 뒤(6 + 곁 정보)에 둔 꼴도 받는다(공용 `parseMp3` 가 그 자리를 읽는다)
  const at = [4 + side, ...(a & 1 ? [] : [6 + side])];
  const marker =
    at
      .map((n) => first.subarray(n, n + 4).toString("latin1"))
      .find((m) => m === "Xing" || m === "Info") ?? null;
  const vbri = first.subarray(36, 40).toString("latin1") === "VBRI";
  const sound = marker || vbri ? parsed.frames.slice(1) : parsed.frames;
  const rates = new Set(sound.map((frame) => frame[2]! >> 4)).size;
  // 머리 표지가 VBR 이면 비트율 수를 같이 적는다 — «CBR 인데 Xing 표지»(옛 인코더)를 사람이 가린다
  if (marker === "Xing")
    return `첫 프레임이 Xing 머리(VBR 표지)입니다(소리 프레임 비트율 ${rates}가지)`;
  if (vbri)
    return `첫 프레임이 VBRI 머리(VBR 표지)입니다(소리 프레임 비트율 ${rates}가지)`;
  return rates > 1 ? `소리 프레임의 비트율이 ${rates}가지입니다` : null;
}

/** PNG 머리(IHDR)의 가로 · 세로. PNG 가 아니면 null */
export function pngSize(
  bytes: Uint8Array,
): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (
    bytes.length < 33 ||
    signature.some((b, i) => bytes[i] !== b) ||
    Buffer.from(bytes.subarray(12, 16)).toString("ascii") !== "IHDR"
  )
    return null;
  const view = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.readUInt32BE(16), height: view.readUInt32BE(20) };
}
