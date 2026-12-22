/**
 * 듣기평가 변형본 시범(D-166) — 저장소 밖 경로와 키 읽기.
 *
 * 🔴 원본은 읽기만 한다. 만든 것(세트 JSON · MP3 · 전사 결과)은 저장소 밖에 둔다.
 * 🔴 키는 파일 경로로 읽어 메모리에만 둔다 — 화면에 찍지 않고 워크트리에 복사하지 않는다.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ListeningPracticeGrade } from "../../../../src/contracts/listeningPractice.contract";

/**
 * 시험만 쓰는 자리(2차 검토 2F4) — 값이 있으면 데이터 자리를 그 임시 폴더로 덮고, 키 파일 자리도 그 안으로 옮긴다.
 * 그래서 시험이 명령을 통째로 돌려도 진짜 데이터 · 진짜 키에 닿지 않는다(문이 빠진 변이도 키를 못 읽고 멈춘다).
 * 운영에서는 비워 둔다.
 */
export const TEST_ROOT = process.env.LISTENING_VARIANTS_TEST_ROOT || null;

export const DATA_ROOT = TEST_ROOT ?? "/Users/bagsoseon/todays-math-data";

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
  // Finder 에서 붙여 넣은 글은 NFD(«중1» 이 자모로 갈린다)일 수 있다 — NFC 로 맞춘다.
  // `in` 은 `toString` · `__proto__` 를 받는다 — 제 열쇠만 본다.
  grade = grade.normalize("NFC");
  round = round.normalize("NFC");
  if (!Object.hasOwn(GRADE_CODES, grade))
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

/**
 * 끝난 시범 회차(기준 세트) — 값이 들거나 그 회차의 파일을 덮는 명령은 `--pilot` 을 같이 줄 때만 돈다
 * (예시를 그대로 붙여 시범 음원 · `retakes.json` 을 바꾸는 일을 막는다).
 */
export const PILOT_ROUND: RoundRef = { grade: "중2", year: 2026, round: 2 };
export const isPilotRound = (ref: RoundRef) =>
  ref.grade === PILOT_ROUND.grade &&
  ref.year === PILOT_ROUND.year &&
  ref.round === PILOT_ROUND.round;
export function guardPilotRound(ref: RoundRef, argv = process.argv): void {
  if (isPilotRound(ref) && !argv.includes("--pilot"))
    throw new Error(
      `${roundLabel(ref)} 은 끝난 시범 회차(기준 세트)입니다 — 이 회차에 쓰려면 --pilot 을 같이 주세요.`,
    );
}

/**
 * 듣기 문항 은행의 묶음(2026-12-22) — `--grade 중2 --bank 1`. 회차 대신 묶음 번호(1 ~ 15)를 갖고, 자리 · 예산 · 장부가
 * 변형과 따로다(`listening-bank/`). 은행을 받는 명령은 `refFromArgs` 를 쓰고, 나머지(유료 전사 · 원본 재기)는 회차만 받는다.
 */
export const BANK_BUNDLES = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
] as const;
export interface BankRef {
  grade: GradeKo;
  bank: (typeof BANK_BUNDLES)[number];
}
export type SetRef = RoundRef | BankRef;
export const isBank = (ref: SetRef): ref is BankRef => "bank" in ref;

export function parseBankRef(
  grade: string | null | undefined,
  bank: string | null | undefined,
): BankRef {
  const usage = "--grade 중1|중2|중3|고1|고2|고3 --bank 1 ~ 15";
  if (!grade || !bank) throw new Error(`학년 · 묶음을 주세요: ${usage}`);
  grade = grade.normalize("NFC");
  if (!Object.hasOwn(GRADE_CODES, grade))
    throw new Error(`모르는 학년 «${grade}» — ${usage}`);
  if (!BANK_BUNDLES.some((n) => String(n) === bank))
    throw new Error(`모르는 묶음 «${bank}» — ${usage}`);
  return { grade: grade as GradeKo, bank: Number(bank) as BankRef["bank"] };
}

/** `--round` 나 `--bank` 가운데 하나만. */
export function refFromArgs(argv = process.argv): SetRef {
  const bank = argValue("--bank", argv);
  if (bank === null) return roundFromArgs(argv);
  if (argValue("--round", argv) !== null)
    throw new Error("--round 와 --bank 는 하나만 주세요.");
  return parseBankRef(argValue("--grade", argv), bank);
}

/** 폴더 이름 «2025-1» · 은행은 묶음 번호 «1». */
export const roundName = (ref: SetRef) =>
  isBank(ref) ? String(ref.bank) : `${ref.year}-${ref.round}`;
/** 화면 · 보고용 «고1 2025-1» · «중2 은행 1». */
export const roundLabel = (ref: SetRef) =>
  `${ref.grade} ${isBank(ref) ? "은행 " : ""}${roundName(ref)}`;
export const gradeCode = (ref: SetRef): ListeningPracticeGrade =>
  GRADE_CODES[ref.grade];

/** 원본(읽기만): `listening-originals/{학년}/{해-회}/`. */
export const originalDir = (ref: RoundRef) =>
  path.join(DATA_ROOT, "listening-originals", ref.grade, roundName(ref));
export const BANK_ROOT = path.join(DATA_ROOT, "listening-bank");
/** 만든 것: `listening-variants/{학년}/{해-회}/` · 은행은 `listening-bank/{학년}/{묶음}/`. */
export const variantRoot = (ref: SetRef) =>
  path.join(
    isBank(ref) ? BANK_ROOT : path.join(DATA_ROOT, "listening-variants"),
    ref.grade,
    roundName(ref),
  );

export const LEVELS = ["low", "mid", "high"] as const;
export type VariantLevel = (typeof LEVELS)[number];
export const LEVEL_LABELS: Record<VariantLevel, string> = {
  low: "하",
  mid: "중",
  high: "상",
};
export const levelDir = (ref: SetRef, level: VariantLevel) =>
  path.join(variantRoot(ref), level);
/** 합성 조각 캐시 — 같은 글 · 목소리 · 설정이면 다시 사지 않는다. */
export const clipCacheDir = (ref: SetRef) =>
  path.join(variantRoot(ref), "_clip-cache");
export const originalStructureDir = (ref: RoundRef) =>
  path.join(variantRoot(ref), "_original-structure");
/** 은행의 안내 목소리(«N번.» · 발문 · 시작 · 끝) 조각 — 글과 목소리가 같으면 모든 묶음이 한 번 산 것을 같이 쓴다. */
export const BANK_NARRATOR_CACHE = path.join(
  BANK_ROOT,
  "_shared",
  "_narrator-cache",
);
/** 회차와 무관한 것(시작 신호음 파일). */
export const SHARED_DIR = path.join(DATA_ROOT, "listening-variants", "_shared");
/** 은행의 것 — 예산 · 장부 · 배정표 · 문항 원고. 변형의 `_shared` 와 섞지 않는다. */
export const BANK_SHARED_DIR = path.join(BANK_ROOT, "_shared");
export const sharedDirFor = (ref: SetRef) =>
  isBank(ref) ? BANK_SHARED_DIR : SHARED_DIR;
/**
 * 이 파일이 있으면 은행 합성도 메인 `.env` 의 첫 열쇠를 읽는다 — 은행 열쇠가 막히거나 상한에 닿았을 때 사람이 둔다
 * (2026-12-23 원장님 «혹시 모자르면 1번 키로 마저 채워»). 글: `{"at", "why", "spentUsd"}`(넘어갈 때까지 든 값).
 */
export const FIRST_KEY_SWITCH = path.join(
  BANK_SHARED_DIR,
  "voice-by-first-key.json",
);
export const onFirstKey = () => existsSync(FIRST_KEY_SWITCH);
/** 은행의 합성은 제 열쇠를 읽는다(2026-12-22 원장님 — 은행 합성에만 쓰는 열쇠 · 기간 한도가 걸려 있다). */
export const openAiKeyName = (ref: SetRef, first = onFirstKey()) =>
  isBank(ref) && !first ? "LISTENING_BANK_OPENAI_API_KEY" : "OPENAI_API_KEY";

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
export const OPENAI_ENV_FILE = TEST_ROOT
  ? path.join(TEST_ROOT, "keys", "openai.env")
  : "/Users/bagsoseon/orca/todays-math/.env";
/** 은행의 열쇠가 있는 파일 — 변형과 다르다. */
export const openAiEnvFile = (ref: SetRef, first = onFirstKey()) =>
  !isBank(ref) || first || TEST_ROOT
    ? OPENAI_ENV_FILE
    : "/Users/bagsoseon/orca/todays-math/.env.development.local";
export const ELEVENLABS_ENV_FILE = TEST_ROOT
  ? path.join(TEST_ROOT, "keys", "elevenlabs.env")
  : "/Users/bagsoseon/orca/workspaces/todays-math/at-lec/.env.local";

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

/**
 * 값을 받는 인자. 없으면 null. 🔴 같은 인자가 두 번 오면 거절한다 — `R="--grade 고1 …"` 뒤에 `--grade 고2` 를
 * 덧붙이면 앞의 것(R 의 회차)에서 돌아 그 회차의 파일을 덮었다(검토 F5).
 * 인자 뒤에 값이 없거나 다음 인자(`--…`)가 오면 거절한다(«`--cap`» 처럼 값을 빠뜨린 오타).
 */
export function argValue(flag: string, argv = process.argv): string | null {
  const positions = argv.flatMap((value, index) =>
    value === flag ? [index] : [],
  );
  if (!positions.length) return null;
  if (positions.length > 1)
    throw new Error(`${flag} 를 두 번 주었습니다 — 하나만 주세요.`);
  const value = argv[positions[0] + 1];
  if (value === undefined || value.startsWith("--"))
    throw new Error(`${flag} 뒤에 값이 없습니다.`);
  return value;
}
