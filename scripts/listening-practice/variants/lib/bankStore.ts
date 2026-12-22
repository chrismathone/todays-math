/** 은행의 파일 — 배정표(`_shared/plan/{학년}.json`)와 문항 원고(`_shared/items/{학년}/{칸}.json`). 모두 저장소 밖. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { gradeSlots, type BankScenario, type BankSlot } from "./bankPlan";
import { GramIndex, type BankItem, type OverlapIndexes } from "./bankItem";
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

export interface SolveRound {
  at: string;
  answer: number;
  right: boolean;
  reason: string;
  /** 표시가 선 까닭 — 비면 통과. */
  flags: string[];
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
