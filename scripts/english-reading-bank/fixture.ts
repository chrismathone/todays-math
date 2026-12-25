/**
 * 시연 화면과 시험이 같이 쓰는 은행 지문 표본(`src/app/dev/english-reading/bankFixture.json`)을 다시 만든다 — 실제 은행의 글이다.
 * 문항 표의 줄(`bankItemFixture.json`)도 같이 굽는다 — 브라우저에서는 셈하지 못한다(`node:crypto`).
 * 고른 까닭: 골라 내는 지문 둘(글 하나 · 글 둘) · 늘 같이 내는 지문 · 도표 · 자리 넣기 · 보기 고르기, 그리고 같은 글로 코드가 만든 문항 넷 · 안내문.
 *
 *   npx tsx --conditions=react-server scripts/english-reading-bank/fixture.ts --items <items.json> [--root <은행 뿌리>]
 */
import { writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { readingUnitItemDrafts } from "../../src/lib/english/reading-bank/itemDrafts";
import type { ReadingBankUnit } from "../../src/lib/english/reading-bank/unit";
import { itemUnits, passageUnits } from "./units";

const PICKED = [
  "고1-5-37",
  "고1-5-38",
  "고1-5-36",
  "고1-5-15",
  "고1-5-26",
  "고1-5-07",
  "고1-5-26-grammar",
  "고1-5-26-order",
  "고1-5-37-word_order",
  "고1-5-07-grammar",
  "고1-5-14",
];
const DIR = path.resolve("src/app/dev/english-reading");

/** 줄마다 화면이 읽는 칸만 — 번호와 때는 시연이 붙인다 */
const itemRows = (unit: ReadingBankUnit) =>
  readingUnitItemDrafts({
    id: "00000000-0000-4000-8000-000000000000",
    version: 1,
    unit,
    updatedAt: "2026-12-25T00:00:00.000Z",
  }).items.map(
    ({ itemId, number, type, difficulty, theme, prompt, metadata }) => ({
      itemId,
      number,
      type,
      difficulty,
      theme,
      prompt,
      metadata,
    }),
  );

async function main() {
  const { values } = parseArgs({
    options: {
      items: { type: "string" },
      root: {
        type: "string",
        default: path.join(homedir(), "todays-math-data/reading-bank"),
      },
    },
  });
  if (!values.items) throw new Error("--items 로 문항 엔진의 결과를 주세요.");
  const all = [
    ...(await passageUnits(values.root, "고1", 5)).units,
    ...(await itemUnits(values.items, values.root)).units,
  ];
  const units = PICKED.map((name) => {
    const unit = all.find(({ slot }) => slot.id === name);
    if (!unit) throw new Error(`${name} 이(가) 없습니다.`);
    return unit;
  });
  const write = (name: string, value: unknown) =>
    writeFileSync(path.join(DIR, name), `${JSON.stringify(value, null, 1)}\n`);
  write("bankFixture.json", units);
  write("bankItemFixture.json", units.map(itemRows));
  console.log(`${units.length}지문 → ${DIR}`);
}
void main();
