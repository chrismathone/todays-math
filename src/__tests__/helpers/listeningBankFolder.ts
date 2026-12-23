/**
 * 은행 묶음 폴더 — 임시 자리에 `{root}/listening-bank/중2/{묶음}/{난이도}/` 와 규격 그림 폴더를 만든다(지어낸 글 · 시험 소리).
 * 문항 셋: 1번은 발문 그림(`scene`), 2번은 글 보기, 3번은 그림 보기 다섯(`pictures`).
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { ListeningBankSet } from "@/contracts/listeningPracticeBank.contract";
import { shrinkBankPicture } from "@/lib/english/listening/practice/bankImport";
import { practiceStoreUuid } from "@/lib/english/listening/practice/setStore";
import { makeSet, toneAudio } from "./listeningPracticeSetFolder";

const sha256 = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

/** 규격 비율의 원본 PNG — 이름마다 색이 다르다 */
export const rawPicture = (name: string, width = 1464, height = width) => {
  const [r, g, b] = createHash("sha256").update(name).digest();
  return sharp({
    create: { width, height, channels: 3, background: { r, g, b } },
  })
    .png()
    .toBuffer();
};
export async function writePicture(root: string, name: string, shade = name) {
  const pictures = path.join(root, "listening-bank/_shared/images/webp");
  mkdirSync(pictures, { recursive: true });
  const raw = name.startsWith("scene")
    ? rawPicture(shade, 1584, 990)
    : rawPicture(shade);
  const bytes = await shrinkBankPicture(await raw);
  writeFileSync(path.join(pictures, `${name}.webp`), bytes);
  return { pictures, bytes, sha256: sha256(bytes) };
}

const pending = (name: string) => `pending/bank-asset/${name}.png`;

export function writeBankFolder(
  root: string,
  options: {
    bank: number;
    kind?: ListeningBankSet["kind"];
    scene?: string;
    /** 3번 보기 다섯의 그림 묶음 */
    choices?: string;
    audio?: Buffer | null;
    /** 음성을 만든 뒤 원고를 고쳤다 */
    stale?: boolean;
    edit?: (set: ListeningBankSet) => ListeningBankSet;
  },
) {
  const {
    bank,
    kind = "mid",
    scene = "scene-001",
    choices = "set-001",
  } = options;
  const name = `bank:middle2:${bank}:${kind}`;
  const base = makeSet({
    kind,
    placeholder: practiceStoreUuid(`${name}:audio`),
    imagePrefix: "unused",
  });
  let set: ListeningBankSet = {
    setId: practiceStoreUuid(`${name}:set`),
    grade: "middle2",
    bank,
    kind,
    items: base.items.map((item) => ({
      ...item,
      itemId: practiceStoreUuid(`${name}:item:${item.number}`),
      ...(item.stemImage
        ? { stemImage: { key: pending(scene), width: 640, height: 400 } }
        : {}),
      choices: item.choices.map((choice, i) =>
        choice.kind === "image"
          ? {
              kind: "image" as const,
              image: {
                key: pending(`${choices}-${i + 1}`),
                width: 300,
                height: 300,
              },
            }
          : choice,
      ),
    })),
  };
  if (options.edit) set = options.edit(set);
  const folder = path.join(root, "listening-bank", "중2", String(bank), kind);
  mkdirSync(folder, { recursive: true });
  const source = Buffer.from(JSON.stringify({ round: `중2 은행 ${bank}` }));
  writeFileSync(path.join(folder, "source.json"), source);
  writeFileSync(
    path.join(folder, "synthesis.json"),
    JSON.stringify({
      sourceSha256: options.stale ? "0".repeat(64) : sha256(source),
    }),
  );
  writeFileSync(path.join(folder, "set.json"), JSON.stringify(set));
  const audio =
    options.audio === undefined ? toneAudio(28 + bank) : options.audio;
  if (audio) writeFileSync(path.join(folder, "audio.mp3"), audio);
  return { folder, set };
}
