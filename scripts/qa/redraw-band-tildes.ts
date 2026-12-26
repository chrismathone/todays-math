/**
 * **실린 도수분포표 그림의 계급에 물결표를 넣는다** — «10~20» 의 `~` 는 수식에서 띄어쓰기라 «10 20» 으로 찍혔다.
 *
 *   npx tsx --conditions=react-server scripts/qa/redraw-band-tildes.ts                    # 드라이런(기본)
 *   ALLOW_SHARED_IMPORT=1 npx tsx --conditions=react-server scripts/qa/redraw-band-tildes.ts --apply --ledger <새 파일.json.gz>
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/redraw-table-dividers.ts --revert <원장.json.gz>   # 되돌리기(원장 꼴이 같다)
 *
 * 원장님 승인 2026-12-26(그림만 · 글과 정답은 그대로). 고친 생성기(`src/lib/middle/m1StatFig.ts`)로 같은 문항을 되만들어
 * 발문이 같고 그림의 칸 글이 물결표 말고 모두 같을 때만 바꾼다.
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { renderFigureSpec } from "../../src/lib/figure/renderFigureSpec";
import { generateMiddleProblem } from "../../src/lib/middle/generate";
import {
  allowWrite,
  db,
  writeFigures,
  type Row,
} from "./redraw-table-dividers";

/** 그림의 칸 글을 차례대로 — 물결표의 꼴과 둘레의 띄어쓰기는 가리지 않는다. */
export const cellTexts = (svg: string) =>
  [...svg.matchAll(/data-(?:label|mj)="([^"]*)"/g)].map((m) =>
    m[1]!.replace(/ ?[~∼] ?/g, "~"),
  );

async function rebuild(row: {
  id: string;
  externalId: string;
  content: string;
  svg: string;
}): Promise<Row> {
  const key = /^engine-mid:(.+)\|s(-?\d+)\|v(\d+)\|(?:단답형|객관식)$/.exec(
    row.externalId,
  );
  if (!key) throw new Error(`모르는 식별자: ${row.externalId}`);
  const made = generateMiddleProblem(key[1]!, Number(key[2]), Number(key[3]));
  if (!row.content.startsWith(made.content.trimEnd()))
    throw new Error(`발문이 다르다: ${row.externalId}`);
  const drawn = await renderFigureSpec(made.figureSpec, { strict: true });
  if (!drawn.ok) throw new Error(`못 그렸다: ${row.externalId}`);
  if (
    JSON.stringify(cellTexts(drawn.svg)) !== JSON.stringify(cellTexts(row.svg))
  )
    throw new Error(`칸 글이 다르다: ${row.externalId}`);
  if (/data-label="\d+ ?~ ?\d+"/.test(drawn.svg))
    throw new Error(`물결표가 아직 띄어쓰기다: ${row.externalId}`);
  return {
    id: row.id,
    externalId: row.externalId,
    before: row.svg,
    after: drawn.svg,
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const found = await db.$queryRawUnsafe<Parameters<typeof rebuild>[0][]>(
    `SELECT id::text AS id, external_id AS "externalId", content, figure_svg AS svg FROM public.problem
     WHERE figure_svg ~ 'data-label="[0-9]+ ?~ ?[0-9]+"' AND figure_svg LIKE '%rx="0" fill="#d7e0e8"%' ORDER BY id`,
  );
  const rows: Row[] = [];
  for (let i = 0; i < found.length; i += 4)
    rows.push(...(await Promise.all(found.slice(i, i + 4).map(rebuild))));
  console.log(`물결표가 빠진 표 ${found.length} · 바꿀 것 ${rows.length}`);
  if (!args.includes("--apply") || rows.length === 0) return;
  allowWrite();
  const at = args.indexOf("--ledger");
  const ledger = at < 0 ? undefined : args[at + 1];
  if (!ledger || existsSync(ledger))
    throw new Error("--ledger <새 파일> 이 필요하다");
  writeFileSync(ledger, gzipSync(JSON.stringify(rows)), { flag: "wx" });
  await writeFigures(rows);
}

if (process.argv[1]?.endsWith("redraw-band-tildes.ts"))
  main()
    .catch((error) => {
      console.error(
        String(error?.message ?? error).replace(/postgres\S+/g, "<url>"),
      );
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
