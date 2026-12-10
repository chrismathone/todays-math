/**
 * 듣기평가 변형본 시범(D-166) — 저장소 밖 경로와 키 읽기.
 *
 * 🔴 원본은 읽기만 한다. 만든 것(세트 JSON · MP3 · 전사 결과)은 저장소 밖에 둔다.
 * 🔴 키는 파일 경로로 읽어 메모리에만 둔다 — 화면에 찍지 않고 워크트리에 복사하지 않는다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ListeningPracticeGrade } from "../../../../src/contracts/listeningPractice.contract";

export const DATA_ROOT = "/Users/bagsoseon/todays-math-data";

/** 학년 표기(폴더 이름 · `--grade` 값) → 계약의 학년 값. */
export const GRADE_CODES = {
  중1: "middle1",
  중2: "middle2",
  중3: "middle3",
  고1: "high1",
  고2: "high2",
  고3: "high3",
} as const satisfies Record<string, ListeningPracticeGrade>;
export type GradeKo = keyof typeof GRADE_CODES;
export const GRADES = Object.keys(GRADE_CODES) as GradeKo[];

/** 회차 하나 — `--grade 고1 --round 2025-1`. 계약이 받는 해(2025 · 2026) · 회(1 · 2)만. */
export interface RoundRef {
  grade: GradeKo;
  year: 2025 | 2026;
  round: 1 | 2;
}

const ROUND_PATTERN = /^(2025|2026)-([12])$/;
const ROUND_USAGE =
  "--grade 중1|중2|중3|고1|고2|고3 --round 2025-1|2025-2|2026-1|2026-2";

/** 학년 · 회차 글을 읽는다 — 기본값은 없다. 빠지거나 틀리면 거절한다. */
export function parseRoundRef(
  grade: string | null | undefined,
  round: string | null | undefined,
): RoundRef {
  if (!grade || !round) throw new Error(`학년 · 회차를 주세요: ${ROUND_USAGE}`);
  if (!(grade in GRADE_CODES))
    throw new Error(`모르는 학년 «${grade}» — ${ROUND_USAGE}`);
  const match = ROUND_PATTERN.exec(round);
  if (!match) throw new Error(`모르는 회차 «${round}» — ${ROUND_USAGE}`);
  return {
    grade: grade as GradeKo,
    year: Number(match[1]) as RoundRef["year"],
    round: Number(match[2]) as RoundRef["round"],
  };
}

/** 명령줄의 `--grade` · `--round` — 모든 명령이 같은 인자를 받는다. */
export const roundFromArgs = (argv = process.argv): RoundRef =>
  parseRoundRef(argValue("--grade", argv), argValue("--round", argv));

/** 폴더 이름 «2025-1». */
export const roundName = (ref: RoundRef) => `${ref.year}-${ref.round}`;
/** 화면 · 보고용 «고1 2025-1». */
export const roundLabel = (ref: RoundRef) => `${ref.grade} ${roundName(ref)}`;
export const gradeCode = (ref: RoundRef): ListeningPracticeGrade =>
  GRADE_CODES[ref.grade];

/** 원본(읽기만): `listening-originals/{학년}/{해-회}/`. */
export const originalDir = (ref: RoundRef) =>
  path.join(DATA_ROOT, "listening-originals", ref.grade, roundName(ref));
/** 만든 것: `listening-variants/{학년}/{해-회}/`. */
export const variantRoot = (ref: RoundRef) =>
  path.join(DATA_ROOT, "listening-variants", ref.grade, roundName(ref));

export const LEVELS = ["low", "mid", "high"] as const;
export type VariantLevel = (typeof LEVELS)[number];
export const LEVEL_LABELS: Record<VariantLevel, string> = {
  low: "하",
  mid: "중",
  high: "상",
};
export const levelDir = (ref: RoundRef, level: VariantLevel) =>
  path.join(variantRoot(ref), level);
/** 합성 조각 캐시 — 같은 글 · 목소리 · 설정이면 다시 사지 않는다. */
export const clipCacheDir = (ref: RoundRef) =>
  path.join(variantRoot(ref), "_clip-cache");
export const originalStructureDir = (ref: RoundRef) =>
  path.join(variantRoot(ref), "_original-structure");
/** 회차와 무관한 것(시작 신호음 파일). */
export const SHARED_DIR = path.join(DATA_ROOT, "listening-variants", "_shared");

/** `--level low|mid|high` — 빠지거나 틀리면 거절. */
export function levelFromArgs(argv = process.argv): VariantLevel {
  const level = argValue("--level", argv) as VariantLevel | null;
  if (!level || !LEVELS.includes(level))
    throw new Error("--level low|mid|high 를 주세요.");
  return level;
}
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
