/**
 * 순서 · 삽입의 해설을 받아 둔 초안으로 바꾼다. 문항과 정답은 코드가 만든 그대로다 — 코드는 «무엇이 무엇을 받는가»까지만 말할 수
 * 있어, 내용이 어떻게 이어지는지는 사람이나 AI 가 쓴 초안을 쓴다. 초안을 쓴 쪽이 아닌 모델이 글과 어긋나는지 보고, 걸린 것은
 * 코드가 쓴 해설로 남긴다.
 *
 * 🔴 «다른 답도 맞다»고 우길 길을 AI 에게 찾게 해 걸린 문항을 빼는 검사는 넣지 않는다 — 평가원 24문항에 네 번씩 대어 보니 46% 가
 * 걸려, 애매하다고 아는 문항(55%)과 갈리지 않았다(2026-12-25). 이의는 사람이 글에 대어 읽고 만드는 규칙을 고치는 데만 쓴다.
 *
 *   npx tsx scripts/english-item-engine/explain.ts --dir <make.ts 의 --out> --sheet <파일.md>      초안을 쓸 묶음
 *   npx tsx scripts/english-item-engine/explain.ts --dir <make.ts 의 --out> --drafts <초안.json> --out <폴더>
 *
 * 초안: [{ "id": "고1-1-13-order", "print": "묶음에 적힌 지문", "explanation": "…", "distractors": [{ "n": 1, "why": "…" }] }]
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { checkUnit } from "../../src/lib/english/passage-engine/check";
import {
  answerOf,
  originalsOf,
  plainSheet,
  showUnit,
} from "../../src/lib/english/passage-engine/item";
import {
  EXPLAIN_SCHEMA,
  explainIssues,
  explainPrompt,
} from "../../src/lib/english/passage-engine/prompt";
import { typeSpec } from "../../src/lib/english/passage-engine/types";
import { CliPool } from "../listening-practice/variants/lib/cliPool";
import type { EngineRecord } from "./make";

const PACK = 5;
const LANES = 4;
const draftsSchema = z.array(
  z.object({
    id: z.string(),
    print: z.string(),
    explanation: z.string().min(1),
    distractors: z.array(z.object({ n: z.number(), why: z.string().min(1) })),
  }),
);
const readSchema = z.object({
  items: z.array(
    z.object({
      unit: z.string(),
      q: z.number(),
      says: z.number(),
      whyWrong: z.boolean(),
      factWrong: z.boolean(),
      note: z.string(),
    }),
  ),
});
type Draft = z.infer<typeof draftsSchema>[number];

/** 문항의 지문 — 자른 곳이나 넣을 자리가 바뀌면 달라진다. 보기의 차례만 바뀐 순서 문항은 그대로다(해설이 기호를 쓰지 않는다) */
export const printOf = ({ draft }: Pick<EngineRecord, "draft">) =>
  createHash("sha256").update(draft.texts[0].marked).digest("hex").slice(0, 10);

/** 해설을 쓸 이에게 주는 묶음 */
const sheetOf = (record: EngineRecord) => {
  const { slot, draft, type } = record;
  const shown = showUnit(slot, draft);
  const [own] = draft.questions;
  return [
    `## ${slot.id}`,
    `지문: ${printOf(record)}\n유형: ${typeSpec(type).ko}\n${plainSheet(shown)}`,
    `[정답] ${shown.questions[0].answer}번\n[바른 차례의 원문] ${originalsOf(draft)[0]}\n[코드가 찾은 단서] ${own.explanation}\n[까닭을 쓸 오답] ${own.distractors.map(({ n }) => n).join(", ") || "없음"}`,
  ].join("\n\n");
};

/** 초안을 얹은 문항. 다른 문항에 쓴 초안이거나 까닭을 쓸 보기가 어긋나면 던진다 */
export function withDraft(record: EngineRecord, draft: Draft): EngineRecord {
  if (draft.print !== printOf(record))
    throw new Error(
      "이 문항에 쓴 초안이 아닙니다 — 자른 곳이나 넣을 자리가 바뀌었습니다.",
    );
  const [own] = record.draft.questions;
  const whys = new Map(draft.distractors.map(({ n, why }) => [n, why]));
  const asked = own.distractors.map(({ n }) => n);
  if (whys.size !== asked.length || asked.some((n) => !whys.has(n!)))
    throw new Error(
      `오답의 까닭이 맞지 않습니다 — 쓸 보기 [${asked.join(", ")}] · 받은 보기 [${[...whys.keys()].join(", ")}]`,
    );
  return {
    ...record,
    told: true,
    draft: {
      ...record.draft,
      questions: [
        {
          ...own,
          explanation: draft.explanation.trim(),
          distractors: own.distractors.map((one) => ({
            ...one,
            why: whys.get(one.n!)!.trim(),
          })),
        },
      ],
    },
  };
}

async function main() {
  const value = (flag: string) => {
    const at = process.argv.indexOf(flag);
    if (at < 0) throw new Error(`${flag} 를 적으세요.`);
    return process.argv[at + 1];
  };
  const items = JSON.parse(
    readFileSync(path.join(value("--dir"), "items.json"), "utf8"),
  ) as EngineRecord[];
  if (process.argv.includes("--sheet")) {
    const told = items.filter(
      ({ type }) => type === "order" || type === "insertion",
    );
    writeFileSync(
      value("--sheet"),
      `${told.map(sheetOf).join("\n\n---\n\n")}\n`,
    );
    console.log(`해설을 쓸 문항 ${told.length}`);
    return;
  }
  const drafts = new Map(
    draftsSchema
      .parse(JSON.parse(readFileSync(value("--drafts"), "utf8")))
      .map((one) => [one.id.normalize("NFC"), one]),
  );
  const refused = new Map<string, string[]>();
  const taken = items.flatMap((record): EngineRecord[] => {
    const draft = drafts.get(record.slot.id.normalize("NFC"));
    if (!draft) return [];
    try {
      const next = withDraft(record, draft);
      const issues = checkUnit(next.slot, next.draft).filter(
        (issue) => !record.issues.includes(issue),
      );
      if (!issues.length) return [next];
      refused.set(record.slot.id, issues);
    } catch (error) {
      refused.set(record.slot.id, [(error as Error).message]);
    }
    return [];
  });

  const pool = new CliPool(LANES);
  const packs = Array.from({ length: Math.ceil(taken.length / PACK) }, (_, i) =>
    taken.slice(i * PACK, (i + 1) * PACK),
  );
  await Promise.all(
    packs.map(async (pack) => {
      const { text } = await pool.judge(explainPrompt(pack), EXPLAIN_SCHEMA);
      const read = readSchema.parse(JSON.parse(text)).items;
      for (const { slot, draft } of pack) {
        const one = read.find(({ unit }) => unit === slot.id);
        const issues = one
          ? explainIssues(answerOf(slot, draft, 1), one)
          : ["검사한 답이 오지 않았습니다"];
        if (issues.length) refused.set(slot.id, issues);
      }
    }),
  );

  const passed = new Map(
    taken
      .filter(({ slot }) => !refused.has(slot.id))
      .map((one) => [one.slot.id, one]),
  );
  const out = value("--out");
  mkdirSync(out, { recursive: true });
  writeFileSync(
    path.join(out, "items.json"),
    JSON.stringify(
      items.map((one) => passed.get(one.slot.id) ?? one),
      null,
      1,
    ),
  );
  console.log(
    `초안 ${drafts.size} · 바꾼 해설 ${passed.size} · 거절 ${refused.size}`,
  );
  for (const [id, issues] of refused)
    console.log(`  ${id}: ${issues.join(" / ")}`);
}
if (process.argv[1]?.endsWith("explain.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
