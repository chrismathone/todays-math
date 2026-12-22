/**
 * 은행 음원의 1차 검사 — 받아 둔 영어 조각을 이 기계 안에서 받아써 대본과 견준다(값 0 · 밖으로 나가지 않음).
 * 문항 전체를 한 번에 받아쓰면 받아쓰기가 짧은 말을 흘려 거짓 경보가 난다(시범 20문항 가운데 2) — 조각마다 한다.
 * 소리가 찌그러진 짧은 말은 여기서 안 잡힌다 — 길이 검사(`bank-audio.ts`)가 잡는다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-listen.ts --grade 중2 --bank 1 --levels mid
 */
import { execFile, execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { wavBytes } from "./lib/chime";
import {
  dictationBlocks,
  slurredWords,
  type DictationBlock,
} from "./lib/dictation";
import {
  argValue,
  BANK_SHARED_DIR,
  clipCacheDir,
  LEVELS,
  parseBankRef,
} from "./lib/paths";
import {
  placeCachedClips,
  speechRequests,
  type SpeechEntry,
} from "./synthesize";

const SOURCE = path.join(__dirname, "lib", "dictate.swift");
const TOOL = path.join(BANK_SHARED_DIR, "bin", "dictate");

function dictateTool(): string {
  if (!existsSync(TOOL) || statSync(TOOL).mtimeMs < statSync(SOURCE).mtimeMs) {
    mkdirSync(path.dirname(TOOL), { recursive: true });
    execFileSync("swiftc", ["-O", "-parse-as-library", SOURCE, "-o", TOOL]);
  }
  return TOOL;
}

/** 소리 여럿을 이 기계에서 받아쓴다 — 이름 → 들린 글. */
export async function hearClips(
  clips: { id: string; pcm: Int16Array }[],
): Promise<Map<string, string>> {
  if (!clips.length) return new Map();
  const dir = mkdtempSync(path.join(tmpdir(), "bank-listen-"));
  try {
    const files = clips.map(({ pcm }, i) => {
      const file = path.join(dir, `${i}.wav`);
      writeFileSync(file, wavBytes(new Int16Array(pcm)));
      return file;
    });
    const { stdout } = await promisify(execFile)(dictateTool(), files, {
      encoding: "utf8",
      maxBuffer: 1 << 26,
    });
    const heard = stdout
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as { file: string; text?: string });
    if (heard.length !== clips.length)
      throw new Error(`받아쓴 조각 ${heard.length} / ${clips.length}`);
    return new Map(
      heard.map(({ file, text }) => [
        clips[files.indexOf(file)].id,
        text ?? "",
      ]),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** 영어 조각을 받아써 대본과 어긋난 것만 돌려준다. `pcmOf` 는 깎은 소리. */
export async function dictateClips(
  requests: SpeechEntry[],
  pcmOf: (clipId: string) => Int16Array,
): Promise<{ clipId: string; blocks: DictationBlock[]; slurred: string[] }[]> {
  const own = requests.filter((r) => !r.clip.narrator);
  const heard = await hearClips(
    own.map((r) => ({ id: r.clip.clipId, pcm: pcmOf(r.clip.clipId) })),
  );
  return own.flatMap((r) => {
    const text = heard.get(r.clip.clipId)!;
    const blocks = dictationBlocks(r.request.input, text);
    const slurred = slurredWords(r.request.input, text);
    return blocks.length || slurred.length
      ? [{ clipId: r.clip.clipId, blocks, slurred }]
      : [];
  });
}
export const blockText = (b: DictationBlock) =>
  `${b.kind}: 대본 «${b.script}» · 들림 «${b.heard}»`;

async function main() {
  const ref = parseBankRef(argValue("--grade"), argValue("--bank"));
  const wanted = (argValue("--levels") ?? LEVELS.join(",")).split(",");
  let flagged = 0;
  for (const level of LEVELS.filter((l) => wanted.includes(l))) {
    const { steps, requests } = speechRequests(ref, level);
    // 열쇠 없이 받아 둔 것만 읽는다 — 여기서 사지 않는다.
    const placed = await placeCachedClips(steps, requests, clipCacheDir(ref));
    const found = await dictateClips(
      requests.filter((r) => placed.pcmById.has(r.clip.clipId)),
      (id) => placed.pcmById.get(id)!,
    );
    flagged += found.length;
    for (const { clipId, blocks, slurred } of found) {
      if (slurred.length)
        console.log(
          `${ref.grade} ${ref.bank} ${level} ${clipId} 낱말: ${slurred.join(", ")}`,
        );
      for (const b of blocks)
        console.log(
          `${ref.grade} ${ref.bank} ${level} ${clipId} ${blockText(b)}`,
        );
    }
    console.log(
      `[${ref.grade} ${ref.bank} ${level}] 받아 둔 조각 ${placed.pcmById.size}/${requests.length}`,
    );
  }
  console.log(`걸린 조각 ${flagged}`);
}

if (process.argv[1]?.endsWith("bank-listen.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
