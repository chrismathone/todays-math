/**
 * 변형 세트의 그림 — 원고의 자리 열쇠(`pending/…`)를 정식 열쇠로 바꾸는 규칙(리드 2026-12-11).
 *
 * 정식 열쇠는 원본 연습 세트(`listening-original/{학년 slug}/{해-회}/qNN-stem.png` · `qNN-cK.png`)와 같은 결이다:
 *   `listening-variant/{학년 slug}/{해-회}/{low|mid|high}/qNN-stem.png` · `qNN-cK.png`
 * 파일은 그 세트 폴더의 `images/{마지막 이름}`(예 `listening-variants/중2/2026-2/low/images/q01-c1.png`).
 * 이름은 자리에서 정한다(발문 그림 = stem · 보기 K = cK) — 원고의 자리 열쇠 글을 읽지 않는다.
 *
 * 붙이기는 «다 있거나 하나도 안 바꾸거나»다 — 세트의 그림 파일이 하나라도 없으면 자리 열쇠를 그대로 둔다(멱등).
 * 붙일 때 너비 · 높이는 PNG 머리에서 읽은 실제 값으로 바꾼다(Codex 가 만든 크기가 자리 값과 다를 수 있다).
 *
 * 그림 짝(2차 검토 2F2): 이름은 자리에서 정하므로, 그림이 온 뒤에 원고의 보기 차례나 그림 설명을 바꾸면 다른 그림이
 * 그 자리에 붙을 수 있다. 그래서 그림을 둘 때 `images/manifest.json`(파일 이름 → 그 그림을 그린 설명의 지문
 * `briefSha256`)을 같이 두고, 붙이기는 지금 원고의 설명 지문과 manifest 의 값이 다 같을 때만 붙인다
 * (적히지 않음 · 다름 = «그림이 원고와 어긋남»). 빈 그림 목록은 어긋난 칸을 다시 낸다.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ListeningPracticeSet } from "../../../../src/contracts/listeningPractice.contract";
import {
  gradeCode,
  levelDir,
  roundName,
  type RoundRef,
  type VariantLevel,
} from "./paths";
import type { VariantSource } from "./source";

export type ImageSlot = "stem" | `c${1 | 2 | 3 | 4 | 5}`;

const pad = (n: number) => String(n).padStart(2, "0");

/** 세트 폴더 `images/` 안의 파일 이름. */
export const variantImageFileName = (number: number, slot: ImageSlot) =>
  `q${pad(number)}-${slot}.png`;

/** 정식 열쇠. */
export const variantImageKey = (
  ref: RoundRef,
  level: VariantLevel,
  number: number,
  slot: ImageSlot,
) =>
  `listening-variant/${gradeCode(ref)}/${roundName(ref)}/${level}/${variantImageFileName(number, slot)}`;

/** 그 세트의 그림 폴더 `{level}/images/`. */
export const imagesDir = (ref: RoundRef, level: VariantLevel) =>
  path.join(levelDir(ref, level), "images");

/** 그 세트 `images/` 의 파일 크기(PNG 머리). 없거나 PNG 가 아니면 null. */
export const imageFileSize =
  (ref: RoundRef, level: VariantLevel) => (name: string) => {
    const file = path.join(imagesDir(ref, level), name);
    return existsSync(file) ? pngSize(readFileSync(file)) : null;
  };

export const isPendingKey = (key: string) => key.startsWith("pending/");

/** 그림 설명의 지문 — `draw` · `alt` 에만 달린다(크기 · 열쇠는 아니다). 소문자 hex sha256. */
export function briefSha256(image: { draw: string; alt: string }): string {
  return createHash("sha256")
    .update(`brief1\n${JSON.stringify({ draw: image.draw, alt: image.alt })}`)
    .digest("hex");
}

/** 원고의 그림 칸마다 파일 이름 → 지금 설명의 지문. */
export function imageBriefs(source: VariantSource): Map<string, string> {
  return new Map(
    source.items.flatMap((item) => [
      ...(item.stemImage
        ? [
            [
              variantImageFileName(item.number, "stem"),
              briefSha256(item.stemImage),
            ] as [string, string],
          ]
        : []),
      ...item.choices.flatMap((choice, index) =>
        choice.kind === "image"
          ? [
              [
                variantImageFileName(item.number, `c${index + 1}` as ImageSlot),
                briefSha256(choice.image),
              ] as [string, string],
            ]
          : [],
      ),
    ]),
  );
}

/** 그림 짝 목록 `images/manifest.json` — 파일 이름 → 그 그림을 그린 설명의 지문. */
export type ImageManifest = Record<string, string>;

export const IMAGE_MANIFEST = "manifest.json";

const IMAGE_FILE_NAME = /^q\d{2}-(stem|c[1-5])\.png$/;

/** manifest 에 한 줄 적은 새 값(순수). 이름은 `qNN-stem.png` · `qNN-cK.png`, 지문은 소문자 hex 64자만. */
export function recordImageBrief(
  manifest: ImageManifest,
  fileName: string,
  brief: string,
): ImageManifest {
  if (!IMAGE_FILE_NAME.test(fileName))
    throw new Error(
      `그림 이름은 qNN-stem.png · qNN-c1~5.png 꼴이어야 합니다: ${fileName}`,
    );
  if (!/^[0-9a-f]{64}$/.test(brief))
    throw new Error(
      `설명 지문(briefSha256)은 소문자 hex 64자여야 합니다: ${brief}`,
    );
  return Object.fromEntries(
    Object.entries({ ...manifest, [fileName]: brief }).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    ),
  );
}

/** 그 세트의 `images/manifest.json` — 없으면 빈 것. 꼴이 틀리면 던진다. */
export function readImageManifest(dir: string): ImageManifest {
  const file = path.join(dir, IMAGE_MANIFEST);
  if (!existsSync(file)) return {};
  const json = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (
    !json ||
    typeof json !== "object" ||
    Array.isArray(json) ||
    Object.values(json).some((v) => typeof v !== "string")
  )
    throw new Error(
      `${file} 꼴이 틀렸습니다 — {"qNN-cK.png": "<briefSha256>"} 여야 합니다.`,
    );
  return json as ImageManifest;
}

/** 붙이기 · 목록이 보는 짝 — 지금 원고의 설명 지문과 manifest. */
export interface ImagePairing {
  briefs: Map<string, string>;
  manifest: ImageManifest;
}

/** PNG 머리(IHDR)의 너비 · 높이. PNG 가 아니면 null. */
export function pngSize(
  bytes: Uint8Array,
): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24 || signature.some((b, i) => bytes[i] !== b))
    return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (String.fromCharCode(...bytes.subarray(12, 16)) !== "IHDR") return null;
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

interface SlotRef {
  number: number;
  slot: ImageSlot;
  image: { key: string; width: number; height: number; alt?: string };
}

function slotsOf(set: ListeningPracticeSet): SlotRef[] {
  return set.items.flatMap((item) => [
    ...(item.stemImage
      ? [
          {
            number: item.number,
            slot: "stem" as ImageSlot,
            image: item.stemImage,
          },
        ]
      : []),
    ...item.choices.flatMap((choice, index) =>
      choice.kind === "image"
        ? [
            {
              number: item.number,
              slot: `c${index + 1}` as ImageSlot,
              image: choice.image,
            },
          ]
        : [],
    ),
  ]);
}

/**
 * 세트의 그림 열쇠를 정식으로(순수). `file(이름)` 이 그 그림의 실제 크기(없으면 null)를 준다.
 * 하나라도 없으면 세트를 그대로 돌려주고 `missing` 에 이름을 담는다.
 */
export function attachImages(
  set: ListeningPracticeSet,
  ref: RoundRef,
  level: VariantLevel,
  file: (fileName: string) => { width: number; height: number } | null,
  pairing: ImagePairing,
): {
  set: ListeningPracticeSet;
  slots: number;
  missing: string[];
  /** 파일은 있으나 manifest 에 없거나 지금 설명 지문과 다른 그림 — «그림이 원고와 어긋남». */
  mismatched: string[];
  changed: number;
  resized: { fileName: string; from: string; to: string }[];
} {
  const slots = slotsOf(set);
  const found = new Map<string, { width: number; height: number }>();
  const missing: string[] = [];
  const mismatched: string[] = [];
  for (const { number, slot } of slots) {
    const fileName = variantImageFileName(number, slot);
    const size = file(fileName);
    if (!size) missing.push(fileName);
    else if (
      pairing.briefs.get(fileName) === undefined ||
      pairing.manifest[fileName] !== pairing.briefs.get(fileName)
    )
      mismatched.push(fileName);
    else found.set(fileName, size);
  }
  if (missing.length || mismatched.length)
    return {
      set,
      slots: slots.length,
      missing,
      mismatched,
      changed: 0,
      resized: [],
    };
  let changed = 0;
  const resized: { fileName: string; from: string; to: string }[] = [];
  const next = structuredClone(set);
  for (const { number, slot, image } of slotsOf(next)) {
    const fileName = variantImageFileName(number, slot);
    const size = found.get(fileName)!;
    const key = variantImageKey(ref, level, number, slot);
    if (
      image.key === key &&
      image.width === size.width &&
      image.height === size.height
    )
      continue;
    if (image.width !== size.width || image.height !== size.height)
      resized.push({
        fileName,
        from: `${image.width}×${image.height}`,
        to: `${size.width}×${size.height}`,
      });
    image.key = key;
    image.width = size.width;
    image.height = size.height;
    changed++;
  }
  return {
    set: next,
    slots: slots.length,
    missing: [],
    mismatched: [],
    changed,
    resized,
  };
}

/** Codex 에 넘길 그림 목록 한 줄. 원본 글은 싣지 않는다(우리 원고의 발문 · 그림 설명만). */
export interface PendingImage {
  set: string;
  item: number;
  slot: ImageSlot;
  key: string;
  pendingKey: string;
  file: string;
  width: number;
  height: number;
  alt: string;
  brief: string;
  /** 그릴 설명(`draw` · `alt`)의 지문 — 그림을 받은 쪽이 `record-image.ts` 로 manifest 에 적는다. */
  briefSha256: string;
  /** missing = 파일 없음 · unrecorded = 파일은 있으나 manifest 에 없음 · brief_changed = 그린 뒤 설명이 바뀜. */
  status: "missing" | "unrecorded" | "brief_changed";
  context: string;
  contrast: string | null;
}

/**
 * 원고에서 그릴 그림 칸 목록(순수). `imagesDir` 는 그 세트의 `images/` 경로. 파일이 있고(`exists`) manifest 의 지문이
 * 지금 설명과 같은 칸만 거른다 — 어긋난 칸은 다시 낸다.
 */
export function pendingImages(
  source: VariantSource,
  ref: RoundRef,
  level: VariantLevel,
  imagesDir: string,
  exists: (fileName: string) => boolean,
  manifest: ImageManifest,
): PendingImage[] {
  return source.items.flatMap((item) => {
    const slots: {
      slot: ImageSlot;
      image: NonNullable<typeof item.stemImage>;
    }[] = [
      ...(item.stemImage
        ? [{ slot: "stem" as ImageSlot, image: item.stemImage }]
        : []),
      ...item.choices.flatMap((choice, index) =>
        choice.kind === "image"
          ? [{ slot: `c${index + 1}` as ImageSlot, image: choice.image }]
          : [],
      ),
    ];
    return slots
      .map(({ slot, image }) => {
        const fileName = variantImageFileName(item.number, slot);
        const brief = briefSha256(image);
        const status: PendingImage["status"] | null = !exists(fileName)
          ? "missing"
          : manifest[fileName] === undefined
            ? "unrecorded"
            : manifest[fileName] !== brief
              ? "brief_changed"
              : null;
        return { slot, image, brief, status };
      })
      .filter(
        (entry): entry is typeof entry & { status: PendingImage["status"] } =>
          entry.status !== null,
      )
      .map(({ slot, image, brief, status }) => ({
        set: `${ref.grade} ${roundName(ref)} ${level}`,
        item: item.number,
        slot,
        key: variantImageKey(ref, level, item.number, slot),
        pendingKey: image.key,
        file: `${imagesDir}/${variantImageFileName(item.number, slot)}`,
        width: image.width,
        height: image.height,
        alt: image.alt,
        brief: image.draw,
        briefSha256: brief,
        status,
        context: `${item.number}번 ${slot === "stem" ? "발문 그림" : `보기 ${slot.slice(1)}`} — ${item.stemKo}`,
        contrast: item.imageContrast ?? null,
      }));
  });
}
