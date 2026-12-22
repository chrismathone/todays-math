/**
 * 은행 음원의 1차 검사 — 받아 둔 영어 조각을 이 기계 안에서 받아써 대본과 견준다(값 0 · 밖으로 나가지 않음).
 * 문항 전체를 한 번에 받아쓰면 받아쓰기가 짧은 말을 흘려 거짓 경보가 난다(시범 20문항 가운데 2) — 조각마다 한다.
 * 소리가 찌그러진 짧은 말은 여기서 안 잡힌다 — 길이 검사(`bank-audio.ts`)가 잡는다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-listen.ts --grade 중2 --bank 1 --levels mid
 */
import { execFileSync } from "node:child_process";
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
import { wavBytes } from "./lib/chime";
import { dictationBlocks } from "./lib/dictation";
import { speechPcm } from "./lib/openai";
import {
  argValue,
  BANK_SHARED_DIR,
  clipCacheDir,
  LEVELS,
  parseBankRef,
} from "./lib/paths";
import { speechRequests, trimmedSamples } from "./synthesize";

const SOURCE = path.join(__dirname, "lib", "dictate.swift");
const TOOL = path.join(BANK_SHARED_DIR, "bin", "dictate");

function dictateTool(): string {
  if (!existsSync(TOOL) || statSync(TOOL).mtimeMs < statSync(SOURCE).mtimeMs) {
    mkdirSync(path.dirname(TOOL), { recursive: true });
    execFileSync("swiftc", ["-O", "-parse-as-library", SOURCE, "-o", TOOL]);
  }
  return TOOL;
}

async function main() {
  const ref = parseBankRef(argValue("--grade"), argValue("--bank"));
  let flagged = 0;
  const wanted = (argValue("--levels") ?? LEVELS.join(",")).split(",");
  for (const level of LEVELS.filter((l) => wanted.includes(l))) {
    const dir = mkdtempSync(path.join(tmpdir(), "bank-listen-"));
    try {
      const texts = new Map<string, { id: string; text: string }>();
      for (const r of speechRequests(ref, level).requests) {
        if (r.clip.narrator) continue;
        // 열쇠가 없으면 받아 둔 것만 읽는다 — 여기서 사지 않는다.
        const got = await speechPcm(r.request, clipCacheDir(ref), null, r.take);
        if (!got) throw new Error(`${level} ${r.clip.clipId} 조각이 없습니다.`);
        const file = path.join(dir, `${r.clip.clipId}.wav`);
        writeFileSync(file, wavBytes(new Int16Array(trimmedSamples(got.pcm))));
        texts.set(file, { id: r.clip.clipId, text: r.request.input });
      }
      const files = [...texts.keys()];
      const heard = execFileSync(dictateTool(), files, {
        encoding: "utf8",
        maxBuffer: 1 << 26,
        stdio: ["ignore", "pipe", "inherit"],
      })
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line) as { file: string; text?: string });
      if (heard.length !== files.length)
        throw new Error(`받아쓴 조각 ${heard.length} / ${files.length}`);
      for (const { file, text } of heard) {
        const clip = texts.get(file)!;
        const blocks = dictationBlocks(clip.text, text ?? "");
        if (blocks.length) flagged++;
        for (const b of blocks)
          console.log(
            `${ref.grade} ${ref.bank} ${level} ${clip.id} ${b.kind}: 대본 «${b.script}» · 들림 «${b.heard}»`,
          );
      }
      console.log(`[${ref.grade} ${ref.bank} ${level}] 조각 ${files.length}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  console.log(`걸린 조각 ${flagged}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
