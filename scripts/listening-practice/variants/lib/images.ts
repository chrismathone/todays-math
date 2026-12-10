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
 */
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
): {
  set: ListeningPracticeSet;
  slots: number;
  missing: string[];
  changed: number;
  resized: { fileName: string; from: string; to: string }[];
} {
  const slots = slotsOf(set);
  const found = new Map<string, { width: number; height: number }>();
  const missing: string[] = [];
  for (const { number, slot } of slots) {
    const fileName = variantImageFileName(number, slot);
    const size = file(fileName);
    if (size) found.set(fileName, size);
    else missing.push(fileName);
  }
  if (missing.length)
    return { set, slots: slots.length, missing, changed: 0, resized: [] };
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
  return { set: next, slots: slots.length, missing: [], changed, resized };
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
  context: string;
  contrast: string | null;
}

/** 원고에서 그림 칸 목록(순수). `imagesDir` 는 그 세트의 `images/` 경로, `exists` 로 이미 있는 것을 거른다. */
export function pendingImages(
  source: VariantSource,
  ref: RoundRef,
  level: VariantLevel,
  imagesDir: string,
  exists: (fileName: string) => boolean,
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
      .filter(({ slot }) => !exists(variantImageFileName(item.number, slot)))
      .map(({ slot, image }) => ({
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
        context: `${item.number}번 ${slot === "stem" ? "발문 그림" : `보기 ${slot.slice(1)}`} — ${item.stemKo}`,
        contrast: item.imageContrast ?? null,
      }));
  });
}
