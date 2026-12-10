/**
 * 듣기평가 변형본 시범(D-166) — 저장소 밖 경로와 키 읽기.
 *
 * 🔴 원본은 읽기만 한다. 만든 것(세트 JSON · MP3 · 전사 결과)은 저장소 밖에 둔다.
 * 🔴 키는 파일 경로로 읽어 메모리에만 둔다 — 화면에 찍지 않고 워크트리에 복사하지 않는다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export const DATA_ROOT = "/Users/bagsoseon/todays-math-data";
export const ORIGINAL_DIR = path.join(
  DATA_ROOT,
  "listening-originals",
  "중2",
  "2026-2",
);
export const VARIANT_ROOT = path.join(
  DATA_ROOT,
  "listening-variants",
  "중2",
  "2026-2",
);
export const LEVELS = ["low", "mid", "high"] as const;
export type VariantLevel = (typeof LEVELS)[number];
export const LEVEL_LABELS: Record<VariantLevel, string> = {
  low: "하",
  mid: "중",
  high: "상",
};
export const levelDir = (level: VariantLevel) => path.join(VARIANT_ROOT, level);
/** 합성 조각 캐시 — 같은 글 · 목소리 · 설정이면 다시 사지 않는다. */
export const CLIP_CACHE_DIR = path.join(VARIANT_ROOT, "_clip-cache");
export const ORIGINAL_STRUCTURE_DIR = path.join(
  VARIANT_ROOT,
  "_original-structure",
);
export const NGSL_FORMS_CSV = path.join(
  DATA_ROOT,
  "wordlists",
  "ngsl-1.2-lemmatized-research.csv",
);
export const NGSL_STATS_CSV = path.join(
  DATA_ROOT,
  "wordlists",
  "ngsl-1.2-stats.csv",
);

/** 2022 개정 영어과 교육과정 [별표 3] 기본 어휘 목록이 실린 PDF(경기도교육청 검정 자료). */
export const KR_VOCAB_PDF = path.join(
  DATA_ROOT,
  "wordlists",
  "source",
  "2022-english-curriculum-basic-vocab-goe.pdf",
);

/** OpenAI 키는 main 의 .env, ElevenLabs 키는 at-lec 의 .env.local — 경로로 읽기만. */
export const OPENAI_ENV_FILE = "/Users/bagsoseon/orca/todays-math/.env";
export const ELEVENLABS_ENV_FILE =
  "/Users/bagsoseon/orca/workspaces/todays-math/at-lec/.env.local";

/** dotenv 꼴 글에서 이름 하나의 값을 꺼낸다(따옴표 벗김). 없으면 null. */
export function readEnvValue(text: string, name: string): string | null {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
      line,
    );
    if (!match || match[1] !== name) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    )
      value = value.slice(1, -1);
    return value.length ? value : null;
  }
  return null;
}

export function readKeyFromFile(file: string, name: string): string {
  const value = readEnvValue(readFileSync(file, "utf8"), name);
  if (!value) throw new Error(`${name} 이(가) ${file} 에 없습니다.`);
  return value;
}

/** `--yes` 없이는 값이 드는 호출을 하지 않는다. */
export const hasYes = (argv = process.argv) => argv.includes("--yes");
export function argValue(flag: string, argv = process.argv): string | null {
  const index = argv.indexOf(flag);
  return index >= 0 && index + 1 < argv.length ? argv[index + 1] : null;
}
