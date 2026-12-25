/**
 * 은행의 글에서 문항을 AI 없이 만든다 — 유형마다 몇 개가 나오는지 세고, 검사를 지난 것을 파일로 남긴다.
 *
 *   npx tsx scripts/english-item-engine/make.ts --out <폴더> [--grade 고1] [--batches 1,5] [--types grammar,order] [--seed 1] [--min 2(근거의 문턱 — 잴 때만)]
 *   npx tsx scripts/english-item-engine/make.ts --list
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  alreadyAsked,
  asUnit,
  ENGINE_TYPES,
  GRAMMAR_RULES,
  makeInTurn,
  type EngineType,
  type Made,
} from "../../src/lib/english/item-engine/generate";
import { preparePassage } from "../../src/lib/english/item-engine/passage";
import { checkUnit } from "../../src/lib/english/passage-engine/check";
import {
  answerOf,
  originalsOf,
  type UnitDraft,
} from "../../src/lib/english/passage-engine/item";
import type { UnitSlot } from "../../src/lib/english/passage-engine/plan";
import { typeSpec } from "../../src/lib/english/passage-engine/types";

export const BANK_ROOT = "/Users/bagsoseon/todays-math-data/reading-bank";
/** 표 · 목록이 아닌, 이어지는 글 */
const PROSE = new Set(["expository", "narrative", "letter"]);
export interface EngineRecord {
  slot: UnitSlot;
  draft: UnitDraft;
  type: EngineType;
  level: number;
  score: number;
  issues: string[];
  /** 해설이 코드가 쓴 것이 아니라 받아 둔 초안이다(explain.ts) */
  told?: boolean;
}
const hash = (text: string) =>
  [...text].reduce((n, c) => (n * 131 + c.charCodeAt(0)) >>> 0, 7);

export function bankTexts(grade: string, batches: string[] | null) {
  const root = path.join(BANK_ROOT, grade);
  return readdirSync(root)
    .filter(
      (name) => /^\d+$/.test(name) && (!batches || batches.includes(name)),
    )
    .sort((a, b) => Number(a) - Number(b))
    .flatMap((batch) =>
      readdirSync(path.join(root, batch))
        .filter((name) => /-\d+-\d+\.json$/.test(name))
        .sort()
        .map((name) =>
          JSON.parse(readFileSync(path.join(root, batch, name), "utf8")),
        ),
    )
    .filter(
      ({ slot, state }) =>
        state === "passed" && slot.textCount === 1 && PROSE.has(slot.textType),
    ) as { slot: UnitSlot; draft: UnitDraft }[];
}

export function makeAll(
  grade: string,
  batches: string[] | null,
  types: EngineType[],
  seed: number,
  min?: number,
) {
  const units = bankTexts(grade, batches);
  const out: EngineRecord[] = [];
  /** 유형마다 지금까지 쓴 정답 자리 — 서술형은 첫 칸에만 센다 */
  const seats = new Map<string, number[]>();
  /** 가까이 낸 어법의 문법 — 같은 것만 잇달아 묻지 않는다 */
  const lately: string[] = [];
  for (const { slot, draft } of units) {
    const { grade: at } = slot;
    const passage = preparePassage({
      id: slot.id,
      text: originalsOf(draft)[0],
      translation: draft.translation,
    });
    for (const type of types) {
      const own = hash(`${slot.id}|${type}|${seed}`);
      const open = typeSpec(type).shape === "open";
      const used = seats.get(type) ?? [0, 0, 0, 0, 0];
      const texts = draft.texts.map(({ marked }) => marked);
      // 그 글에 딸린 문항이 이미 묻는 자리면 씨앗을 바꿔 다른 자리를 찾고, 없으면 내지 않는다
      let made: Made | null = null;
      for (let turn = 0; turn < 6; turn++) {
        made = makeInTurn(
          type,
          passage,
          { seed: own + turn * 7919, avoid: lately, min, grade: at },
          used,
        );
        if (!made || !alreadyAsked(made, texts)) break;
        made = null;
      }
      if (!made) continue;
      used[open ? 0 : made.answer - 1]++;
      seats.set(type, used);
      if (type === "grammar") {
        lately.push(made.question.skills[0]);
        if (lately.length > 8) lately.shift();
      }
      const unit = asUnit(made, slot, draft);
      const issues = checkUnit(unit.slot, unit.draft);
      if (!open && answerOf(unit.slot, unit.draft, 1) !== made.answer)
        issues.push("정답 자리가 어긋납니다.");
      if (originalsOf(unit.draft)[0] !== passage.text.trim())
        issues.push("표시를 지우면 원문으로 되돌아가지 않습니다.");
      out.push({ ...unit, type, level: made.level, score: made.score, issues });
    }
  }
  return { units, out };
}

function main() {
  const value = (flag: string) => {
    const at = process.argv.indexOf(flag);
    return at < 0 ? null : process.argv[at + 1].normalize("NFC");
  };
  if (process.argv.includes("--list")) {
    console.log(
      ENGINE_TYPES.map((type) => `${type} ${typeSpec(type).ko}`).join("\n"),
    );
    console.log(
      `어법 규칙 ${GRAMMAR_RULES.length}: ${GRAMMAR_RULES.map(
        ({ point }) => point,
      )
        .filter((p, i, all) => all.indexOf(p) === i)
        .join(" · ")}`,
    );
    return;
  }
  // 어휘는 부를 때만 만든다 — 두 번 읽혀 14문항 가운데 그대로 낼 수 있는 것이 없었다(설계 문서 §7)
  const types = (value("--types")?.split(",") ??
    ENGINE_TYPES.filter((type) => type !== "vocabulary")) as EngineType[];
  const { units, out } = makeAll(
    value("--grade") ?? "고1",
    value("--batches")?.split(",") ?? null,
    types,
    Number(value("--seed") ?? 1),
    value("--min") ? Number(value("--min")) : undefined,
  );
  const dir = value("--out");
  if (dir) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "items.json"), JSON.stringify(out, null, 1));
  }
  console.log(`글 ${units.length}편`);
  for (const type of types) {
    const own = out.filter((one) => one.type === type);
    const levels = [1, 2, 3, 4, 5].map(
      (n) => own.filter(({ level }) => level === n).length,
    );
    const answers = [1, 2, 3, 4, 5].map(
      (n) => own.filter(({ slot }) => slot.questions[0].answer === n).length,
    );
    console.log(
      `${typeSpec(type).ko}: ${own.length} · 난이도 ${levels.join("/")} · 정답 자리 ${answers.join("/")} · 검사에 걸린 것 ${own.filter(({ issues }) => issues.length).length}`,
    );
  }
  const seen = new Map<string, number>();
  for (const { issues } of out)
    for (const issue of issues) {
      const key = issue.replace(/«.*?»/g, "«…»").replace(/\d+/g, "N");
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
  for (const [issue, n] of [...seen].sort((a, b) => b[1] - a[1]))
    console.log(`  ${n} ${issue}`);
}
if (process.argv[1]?.endsWith("make.ts")) main();
