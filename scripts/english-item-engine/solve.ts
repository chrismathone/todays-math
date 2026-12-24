/**
 * 엔진이 만든 문항을 답을 가리고 풀게 한다 — 정답과 맞는지, 다른 답도 되는지. 문항을 만드는 데 쓰는 것이 아니라 엔진을 재는 데 쓴다.
 * 결과는 같은 폴더의 `solved.json`.
 *
 *   npx tsx scripts/english-item-engine/solve.ts --dir <make.ts 의 --out 폴더> [--types order,insertion] [--size 8]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  openMatches,
  plainSheet,
  showUnit,
} from "../../src/lib/english/passage-engine/item";
import { typeSpec } from "../../src/lib/english/passage-engine/types";
import { CliPool } from "../listening-practice/variants/lib/cliPool";
import type { EngineRecord } from "./make";

const LANES = 5;
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "answer", "written", "also", "why", "flaw"],
        properties: {
          id: { type: "string" },
          answer: { type: "integer" },
          written: { type: "array", items: { type: "string" } },
          also: { type: "array", items: { type: "string" } },
          why: { type: "string" },
          flaw: { type: "string" },
        },
      },
    },
  },
};
const solvedSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      answer: z.number(),
      written: z.array(z.string()),
      also: z.array(z.string()),
      why: z.string(),
      flaw: z.string(),
    }),
  ),
});
export interface Solved {
  id: string;
  type: string;
  level: number;
  score: number;
  key: string;
  given: string;
  right: boolean;
  also: string[];
  why: string;
  flaw: string;
  by: string;
}

const ASK = `한국 고등학교 영어 시험 문항입니다. 문항마다 따로 풀어 주세요. 정답은 주어지지 않습니다.

- answer: 고르는 문항이면 정답 번호 1 ~ 5. 쓰는 문항이면 0.
- written: 쓰는 문항이면 답을 차례로. 고르는 문항이면 빈 배열. 단어 배열은 밑줄에 들어갈 말 전체를 한 칸에.
- also: 정답으로 고른 것 말고도 **원어민이 맞다고 할 다른 답**이 있으면 적습니다(고르는 문항은 번호, 쓰는 문항은 그 답). 없으면 빈 배열.
  어법 · 어휘 문항에서는 밑줄 친 다섯을 하나하나 따져, 고른 것 말고 또 틀렸다고 할 만한 것이 있으면 그 번호를 적습니다. 또 고른 것이 사실은 그대로 두어도 맞는 말이면 "정답 없음"을 적습니다.
  순서 · 삽입은 다른 차례나 자리도 똑같이 자연스러우면 그 번호를 적습니다.
- why: 고른 까닭 한 문장.
- flaw: 문항의 흠(말이 안 되는 문장, 발문과 다른 것, 조건이 모자란 것). 없으면 빈 글.`;

async function main() {
  const value = (flag: string) => {
    const at = process.argv.indexOf(flag);
    return at < 0 ? null : process.argv[at + 1];
  };
  const dir = value("--dir");
  if (!dir || !existsSync(path.join(dir, "items.json")))
    throw new Error("--dir 에 make.ts 가 만든 폴더를 적으세요.");
  const types = value("--types")?.split(",");
  const items = (
    JSON.parse(
      readFileSync(path.join(dir, "items.json"), "utf8"),
    ) as EngineRecord[]
  ).filter(({ type }) => !types || types.includes(type));
  const size = Number(value("--size") ?? 8);
  // 같은 유형끼리 묶는다 — 한 글에서 만든 다른 문항이 답을 알려 주지 않도록
  const packs = [...new Set(items.map(({ type }) => type))].flatMap((type) => {
    const own = items.filter((one) => one.type === type);
    return Array.from({ length: Math.ceil(own.length / size) }, (_, i) =>
      own.slice(i * size, (i + 1) * size),
    );
  });
  const pool = new CliPool(LANES);
  const out: Solved[] = [];
  const lost: string[] = [];
  await Promise.all(
    packs.map(async (pack) => {
      const sheet = pack
        .map(
          ({ slot, draft }) =>
            `━━━ id: ${slot.id}\n${plainSheet(showUnit(slot, draft))}`,
        )
        .join("\n\n");
      try {
        const { text, by } = await pool.judge(`${ASK}\n\n${sheet}`, SCHEMA);
        const got = solvedSchema.parse(JSON.parse(text)).items;
        for (const { slot, draft, type, level, score } of pack) {
          const one = got.find(({ id }) => id === slot.id);
          if (!one) {
            lost.push(slot.id);
            continue;
          }
          const open = draft.questions[0].open;
          const right = open
            ? openMatches(draft.questions[0], one.written)
            : one.answer === slot.questions[0].answer;
          out.push({
            id: slot.id,
            type,
            level,
            score,
            key: open
              ? open.answers.join(" / ")
              : `${slot.questions[0].answer}`,
            given: open ? one.written.join(" / ") : `${one.answer}`,
            right,
            also: one.also,
            why: one.why,
            flaw: one.flaw,
            by,
          });
        }
      } catch (error) {
        lost.push(...pack.map(({ slot }) => slot.id));
        console.log(error instanceof Error ? error.message : error);
      }
    }),
  );
  out.sort((a, b) => a.id.localeCompare(b.id, "ko", { numeric: true }));
  writeFileSync(path.join(dir, "solved.json"), JSON.stringify(out, null, 1));
  for (const type of new Set(items.map((one) => one.type))) {
    const own = out.filter((one) => one.type === type);
    console.log(
      `${typeSpec(type).ko}: 맞음 ${own.filter(({ right }) => right).length}/${own.length} · 다른 답도 된다 ${own.filter(({ also }) => also.length).length} · 흠 ${own.filter(({ flaw }) => flaw.trim()).length}`,
    );
  }
  for (const one of out.filter(
    ({ right, also, flaw }) => !right || also.length || flaw.trim(),
  ))
    console.log(
      `${one.right ? "○" : "✕"} ${one.id} 세기 ${one.score.toFixed(1)} 정답 ${one.key} / 푼 답 ${one.given}${one.also.length ? ` · 다른 답 ${one.also.join(" | ")}` : ""}${one.flaw.trim() ? ` · 흠 ${one.flaw}` : ""}\n    ${one.why}`,
    );
  if (lost.length)
    console.log(`답을 못 받은 것 ${lost.length}: ${lost.join(" ")}`);
  console.log(pool.summary());
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
