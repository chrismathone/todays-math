/**
 * 글을 가리고 풀리는가 — 발문과 보기만 주고 세 번 따로 찍게 한다. 세 번 다 맞힌 문항은 보기가 답을 말하고 있을 수 있으니
 * 사람이 다시 본다(우연이면 1/125). 결과는 묶음 폴더의 `blind.json`.
 *
 *   npx tsx scripts/english-passage-engine/blind.ts --grade 고1 --batch 1
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  answerOf,
  choicesOf,
  type UnitDraft,
} from "../../src/lib/english/passage-engine/item";
import {
  BLIND_SCHEMA,
  blindPrompt,
} from "../../src/lib/english/passage-engine/prompt";
import { typeSpec } from "../../src/lib/english/passage-engine/types";
import { CliPool } from "../listening-practice/variants/lib/cliPool";
import { READING_BANK_ROOT, type UnitRecord } from "./run";

const TURNS = 3;
const pickedSchema = z.object({
  items: z.array(
    z.object({ unit: z.string(), q: z.number(), answer: z.number() }),
  ),
});
async function main() {
  const value = (flag: string) =>
    process.argv[process.argv.indexOf(flag) + 1]?.normalize("NFC") ?? "";
  const dir = path.join(READING_BANK_ROOT, value("--grade"), value("--batch"));
  if (!existsSync(dir)) throw new Error(`묶음이 없습니다: ${dir}`);
  const units = readdirSync(dir)
    .filter((name) => /-\d+-\d+\.json$/.test(name))
    .sort()
    .map(
      (name) =>
        JSON.parse(readFileSync(path.join(dir, name), "utf8")) as UnitRecord,
    )
    .flatMap(({ slot, draft }) =>
      draft ? [{ slot, draft: draft as UnitDraft }] : [],
    );
  const asked = units.flatMap(({ slot, draft }) =>
    slot.questions
      .filter(
        ({ q, type }) =>
          typeSpec(type).shape !== "order" && choicesOf(slot, draft, q).length,
      )
      .map(({ q, type, level }) => ({
        unit: slot.id,
        q,
        type,
        level,
        answer: answerOf(slot, draft, q),
      })),
  );
  const pool = new CliPool(TURNS);
  const turns = await Promise.all(
    Array.from({ length: TURNS }, async () => {
      const { text } = await pool.judge(blindPrompt(units), BLIND_SCHEMA);
      return pickedSchema.parse(JSON.parse(text)).items;
    }),
  );
  const rows = asked.map((one) => ({
    ...one,
    picks: turns.map(
      (items) =>
        items.find(({ unit, q }) => unit === one.unit && q === one.q)?.answer ??
        0,
    ),
  }));
  const hits = turns.map(
    (_, t) => rows.filter(({ picks, answer }) => picks[t] === answer).length,
  );
  writeFileSync(
    path.join(dir, "blind.json"),
    `${JSON.stringify(rows, null, 1)}\n`,
  );
  console.log(
    `보기만 보고 맞힌 수 ${hits.join(" · ")} / ${rows.length}(우연이면 ${(rows.length / 5).toFixed(1)})`,
  );
  for (const { unit, q, type, level, picks, answer } of rows)
    if (picks.every((pick) => pick === answer))
      console.log(
        `  세 번 다 맞힘: ${unit} 문항 ${q} ${typeSpec(type).ko} ${level}`,
      );
  console.log(pool.summary());
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
