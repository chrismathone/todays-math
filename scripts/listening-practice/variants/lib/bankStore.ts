/** 은행의 파일 — 배정표(`_shared/plan/{학년}.json`)와 문항 원고(`_shared/items/{학년}/{칸}.json`). 모두 저장소 밖. */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
} from "node:fs";
import path from "node:path";
import {
  assetSchema,
  assetSortOf,
  pictureId,
  type Asset,
  type AssetTable,
} from "./bankAssets";
import {
  functionOf,
  gradeSlots,
  type BankScenario,
  type BankSlot,
} from "./bankPlan";
import {
  GramIndex,
  rehomeItem,
  withPictureIds,
  type BankItem,
  type OverlapIndexes,
} from "./bankItem";
import { writeFileAtomic } from "./openai";
import { readOriginalScriptPdf } from "./originalScript";
import {
  BANK_SHARED_DIR,
  GRADES,
  LEVELS,
  levelDir,
  originalDir,
  parseRoundRef,
  type GradeKo,
} from "./paths";
import { spokenItemTexts, variantSourceSchema } from "./source";

export const readJson = <T>(file: string): T | null =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;
export const writeJson = (file: string, value: unknown) =>
  writeFileAtomic(file, `${JSON.stringify(value, null, 2)}\n`);

const planFile = (grade: GradeKo) =>
  path.join(BANK_SHARED_DIR, "plan", `${grade}.json`);
/** 칸은 늘 코드에서 다시 짓는다 — 파일에는 상황만 믿는다. */
export function loadPlan(grade: GradeKo): {
  slots: BankSlot[];
  scenarios: Map<string, BankScenario>;
} {
  const saved = readJson<{ scenarios: BankScenario[] }>(planFile(grade));
  return {
    slots: gradeSlots(grade),
    scenarios: new Map((saved?.scenarios ?? []).map((s) => [s.id, s])),
  };
}
export function savePlan(
  grade: GradeKo,
  slots: BankSlot[],
  scenarios: Map<string, BankScenario>,
) {
  writeJson(planFile(grade), {
    grade,
    slots,
    scenarios: slots.flatMap((s) => scenarios.get(s.id) ?? []),
  });
}

/** 바뀐 줄만 지금 파일에 얹는다 — 상황을 짜는 일과 원고를 쓰는 일이 같이 돌아도 서로의 줄을 지우지 않게. */
export function mergeScenarios(changed: BankScenario[]) {
  for (const grade of new Set(changed.map((s) => gradeOf(s.id)))) {
    const { slots, scenarios } = loadPlan(grade);
    for (const s of changed)
      if (gradeOf(s.id) === grade) scenarios.set(s.id, s);
    savePlan(grade, slots, scenarios);
  }
}
const gradeOf = (id: string) => id.split("-")[0] as GradeKo;

export interface SolveRound {
  at: string;
  answer: number;
  right: boolean;
  reason: string;
  /** 표시가 선 까닭 — 비면 통과. */
  flags: string[];
  /** 누가 풀었나 — 없으면 codex(이 칸이 생기기 전). */
  by?: "codex" | "claude";
}
export interface BankRecord {
  slot: BankSlot;
  scenario: BankScenario;
  draft: BankItem | null;
  /** 고칠 것 — 비어 있고 풀이를 지났으면 `passed`. */
  issues: string[];
  state: "open" | "passed" | "stuck";
  /** 이 상황에서 기계 검사에 걸린 횟수 · 풀이에 걸려 고친 횟수 · 상황을 바꾼 횟수. */
  machineTries: number;
  fixes: number;
  replaced: number;
  rounds: SolveRound[];
  promptVersion: string;
  /** 소리 때문에 말을 바꾼 줄 — «조각@그때 음성 기록의 시각». */
  relined?: string[];
}
const itemsDir = (grade: GradeKo) => path.join(BANK_SHARED_DIR, "items", grade);
export const recordFile = (slot: BankSlot) =>
  path.join(itemsDir(slot.grade), `${slot.id}.json`);
export const loadRecord = (slot: BankSlot) =>
  readJson<BankRecord>(recordFile(slot));
export const saveRecord = (record: BankRecord) =>
  writeJson(recordFile(record.slot), record);
export function gradeRecords(grade: GradeKo): BankRecord[] {
  const dir = itemsDir(grade);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => readJson<BankRecord>(path.join(dir, name))!);
}

const assetFile = path.join(BANK_SHARED_DIR, "assets.json");
export const loadAssets = (): AssetTable =>
  readJson<AssetTable>(assetFile) ?? { assets: [], use: {} };
export const saveAssets = (table: AssetTable) => writeJson(assetFile, table);
export function newAsset(
  table: AssetTable,
  sort: Asset["sort"],
  pictures: Asset["pictures"],
  ideas: string[],
): Asset {
  const kind = sort === "scene" ? "scene" : "set";
  const nth = table.assets.filter((a) => a.kind === kind).length + 1;
  const asset = assetSchema.parse({
    id: `${kind}-${String(nth).padStart(3, "0")}`,
    kind,
    sort,
    pictures,
    ideas: ideas.map((i) => i.slice(0, 200)),
  });
  table.assets.push(asset);
  return asset;
}

/**
 * 처음 배정표로 쓴 문항을 새 칸으로 옮긴다 — 학년마다 한 번. 처음 것은 `first/` 에 그대로 남긴다(지우지 않는다).
 * 옮긴 수를 돌려준다. 이미 옮겼으면 null.
 */
export function adoptFirstPlan(
  grade: GradeKo,
  table: AssetTable,
): number | null {
  const kept = path.join(BANK_SHARED_DIR, "first");
  const oldItems = path.join(kept, "items", grade);
  if (existsSync(oldItems) || !existsSync(itemsDir(grade))) return null;
  mkdirSync(path.join(kept, "items"), { recursive: true });
  mkdirSync(path.join(kept, "plan"), { recursive: true });
  renameSync(itemsDir(grade), oldItems);
  renameSync(planFile(grade), path.join(kept, "plan", `${grade}.json`));
  const slots = gradeSlots(grade);
  const scenarios = new Map<string, BankScenario>();
  for (const slot of slots) {
    if (!slot.from) continue;
    const record = readJson<BankRecord>(
      path.join(oldItems, `${slot.from}.json`),
    );
    if (!record) continue;
    const choice = record.draft?.item.choices[slot.answer - 1];
    const scenario: BankScenario = {
      ...record.scenario,
      id: slot.id,
      key:
        record.draft?.item.stemImage?.alt ??
        (choice?.kind === "image" ? choice.image.alt : choice?.text) ??
        "",
    };
    scenarios.set(slot.id, scenario);
    let draft = record.draft && rehomeItem(record.draft, slot);
    const pictures = draft
      ? [
          draft.item.stemImage,
          ...draft.item.choices.map((c) =>
            c.kind === "image" ? c.image : undefined,
          ),
        ].flatMap((p) => (p ? [{ alt: p.alt, draw: p.draw }] : []))
      : [];
    if (draft && pictures.length) {
      const sort = assetSortOf(slot);
      let ids: string[] = [];
      if (sort) {
        // 이미 쓴 그림도 자산이다 — 다른 문항이 다시 쓴다.
        const asset = newAsset(table, sort, pictures, [
          `${functionOf(slot).stem} — ${scenario.situation}`,
        ]);
        table.use[slot.id] = asset.id;
        scenario.asset = asset.id;
        ids = pictures.map((_, i) => pictureId(asset, i));
      }
      draft = withPictureIds(draft, ids);
    }
    saveRecord({ ...record, slot, scenario, draft });
  }
  savePlan(grade, slots, scenarios);
  return scenarios.size;
}

const linesOf = (item: BankItem) => item.item.lines.map((line) => line.en);
/** 번호를 부르는 말(«Number one.»)은 겹침에 넣지 않는다. */
export const spokenLines = (item: BankItem) =>
  linesOf(item).filter(
    (line) => !/^Number (?:one|two|three|four|five)\.$/.test(line),
  );

/** 겹침의 기준 — 기출 24회차 · 변형 72세트 · 이미 쓴 은행 문항. */
export function loadIndexes(): OverlapIndexes {
  const original = new GramIndex();
  const variants = new GramIndex();
  const bank = new GramIndex();
  for (const grade of GRADES) {
    for (const round of ["2025-1", "2025-2", "2026-1", "2026-2"]) {
      const ref = parseRoundRef(grade, round);
      for (const item of readOriginalScriptPdf(
        path.join(originalDir(ref), "script.pdf"),
      ))
        original.add(
          `${grade} ${round} ${item.number}`,
          item.lines.map((line) => line.en),
        );
      for (const level of LEVELS) {
        const raw = readJson(path.join(levelDir(ref, level), "source.json"));
        if (!raw) continue;
        for (const item of spokenItemTexts(variantSourceSchema.parse(raw)))
          variants.add(`${grade} ${round} ${level} ${item.number}`, item.lines);
      }
    }
    for (const record of gradeRecords(grade))
      if (record.draft && !record.issues.length)
        bank.add(record.slot.id, spokenLines(record.draft));
  }
  return { original, variants, bank };
}

/** 음성을 마친 묶음의 기록 — `bank-voice.ts` 가 한 줄씩 쌓는다. */
export const VOICE_LOG = path.join(BANK_SHARED_DIR, "voice.jsonl");
export interface VoiceLine {
  at: string;
  set: string;
  source: string;
  check?: number;
  seconds: number;
  usd: number;
  /** 어느 열쇠로 샀나 — 이름만(없으면 은행 열쇠). */
  key?: string;
  clips: number;
  /** 걸린 조각 — 까닭 · 다시 녹음한 수 · 잘라 살렸나 · 끝에 남은 까닭. */
  flagged: {
    clip: string;
    why: string[];
    retakes: number;
    cut?: boolean;
    left: string[];
  }[];
}
export const voiceLines = (): VoiceLine[] =>
  existsSync(VOICE_LOG)
    ? readFileSync(VOICE_LOG, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as VoiceLine)
    : [];

/** Astra 가 들은 조각 — `bank-hear.ts` 가 쌓는다. */
export const HEARD_LOG = path.join(BANK_SHARED_DIR, "heard.jsonl");
export interface HeardLine {
  set: string;
  clip: string;
  /** 걸림 — 처음 녹음 · 남음 — 두 번 뒤에 고른 녹음. */
  kind: "걸림" | "안 걸림" | "남음";
  why: string[];
  script: string;
  heard: string;
  odd: string;
  same: boolean;
}
export const heardLines = (): HeardLine[] =>
  existsSync(HEARD_LOG)
    ? readFileSync(HEARD_LOG, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as HeardLine)
    : [];

export const HARD_SOUND = /^(?:멈춤|너무)/;
export const HARD_WORDS = /^(?:더함|빠짐|다름)/;
export interface LeftVerdict {
  clip: string;
  left: string[];
  act: "바꿈" | "듣기";
}
/**
 * 두 번 뒤에도 남은 조각의 처분 — 길이 · 멈춤이면 그 줄을 다른 말로 바꾼다(`bank-reline.ts`). 낱말이 다르게 들린 것은
 * Astra 가 들어 대본과 같으면 그대로 두고, 다르면 바꾼다. 아직 안 들었으면 "듣기".
 */
export function leftVerdicts(
  line: VoiceLine,
  heard: HeardLine[],
): LeftVerdict[] {
  return line.flagged.flatMap(({ clip, left }): LeftVerdict[] => {
    if (left.some((w) => HARD_SOUND.test(w)))
      return [{ clip, left, act: "바꿈" }];
    if (!left.some((w) => HARD_WORDS.test(w))) return [];
    const last = heard
      .filter((h) => h.kind === "남음" && h.set === line.set && h.clip === clip)
      .filter((h) => h.why.join() === left.join())
      .at(-1);
    if (!last) return [{ clip, left, act: "듣기" }];
    return last.same ? [] : [{ clip, left, act: "바꿈" }];
  });
}
