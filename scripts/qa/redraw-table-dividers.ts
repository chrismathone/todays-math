/**
 * **실린 표 그림의 세로줄을 보이게 한다** — 머리 칸을 칠한 표에서 세로줄이 아래 흰 칸에 덮여 머리 줄에만 보였다.
 *
 *   npx tsx scripts/qa/redraw-table-dividers.ts                              # 드라이런(기본)
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/redraw-table-dividers.ts --apply --ledger <새 파일.json.gz> [--limit 100]
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/redraw-table-dividers.ts --revert <원장.json.gz>
 *
 * 원장님 승인 2026-12-26(그림만 · 글과 정답은 그대로). 엔진(`scripts/figure/elementary.py`)은 이제 칸을 다 그린 뒤
 * 세로줄을 긋는다. 여기서는 저장된 SVG 의 세로줄 조각을 같은 자리(맨 뒤)로 **옮기기만** 한다 — 조각을 더하거나 빼지 않는다.
 *
 * 그림 칸이 바뀌면 DB 트리거가 묶음 열쇠 · 형식 칸 · 부가 정보를 비운다. 셋 다 그림에 기대지 않는 값이라
 * 같은 거래에서 바꾸기 전 값을 되넣고, 그림과 고친 때 말고는 행이 그대로인지 되읽어 본다.
 * 엔진 승인이 있는 행은 고치지 않고 멈춘다(승인은 되넣지 않는다).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

import { PrismaClient, type Prisma } from "@prisma/client";

import { keepProblemMetadata } from "../../src/lib/problem/metadata/keep";

const HEADER =
  /<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" rx="0" fill="#d7e0e8" stroke="#111111" stroke-width="1\.2" \/>/g;
const CELL =
  /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="0" fill="#ffffff" stroke="#111111" stroke-width="1\.2" \/>/g;
const DIVIDER =
  /<line x1="([\d.]+)" y1="([\d.]+)" x2="\1" y2="([\d.]+)" stroke="#111111" stroke-width="1" \/>/g;
const END = "</svg>";

/** 덮인 세로줄을 맨 뒤로 옮긴 SVG. 이미 보이면 null. 모르는 짜임이면 던진다. */
export function liftDividers(svg: string): string | null {
  const headers = svg.match(HEADER)?.length ?? 0;
  const cells = [...svg.matchAll(CELL)];
  const dividers = [...svg.matchAll(DIVIDER)];
  const count = (tag: string) => svg.split(`<${tag} `).length - 1;
  if (
    headers !== 1 ||
    cells.length === 0 ||
    dividers.length === 0 ||
    count("rect") !== headers + cells.length ||
    count("line") !== dividers.length ||
    count("svg") !== 1 ||
    !svg.endsWith(END)
  )
    throw new Error("모르는 표 짜임");
  const last = Math.max(...cells.map((cell) => cell.index));
  const hidden = dividers.filter((line) => line.index < last);
  if (hidden.length === 0) return null;
  if (hidden.length !== dividers.length)
    throw new Error("세로줄이 갈라져 있다");
  const body = svg.slice(0, -END.length).replace(DIVIDER, "");
  return body + dividers.map((line) => line[0]).join("") + END;
}

export interface Row {
  id: string;
  externalId: string | null;
  before: string;
  after: string;
}

const CHUNK = 100;
export const db = new PrismaClient({ log: [] });

/** 그림과 고친 때를 뺀 행 통째 */
const REST = `(to_jsonb(p) - 'figure_svg' - 'updated_at')::text`;

/** 그림만 바꾼다. 묶음 열쇠 · 형식 칸 · 부가 정보는 되넣고, 그림 말고 달라지면 되돌린다. */
export async function writeFigures(rows: readonly Row[]): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const part = rows.slice(i, i + CHUNK);
    const ids = part.map((row) => row.id);
    await db.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const read = () =>
          tx.$queryRawUnsafe<{ id: string; rest: string; svg: string }[]>(
            `SELECT p.id::text AS id, ${REST} AS rest, p.figure_svg AS svg FROM public.problem p WHERE p.id = ANY($1::uuid[]) FOR UPDATE`,
            ids,
          );
        const was = new Map((await read()).map((row) => [row.id, row]));
        const approved = await tx.$queryRawUnsafe<{ n: number }[]>(
          "SELECT count(*)::int AS n FROM public.problem_engine_approval WHERE problem_id = ANY($1::uuid[])",
          ids,
        );
        if (approved[0]!.n !== 0) throw new Error("엔진 승인이 있는 행");
        await keepProblemMetadata(
          tx,
          part.map((row) => ({
            id: row.id,
            before: { figureSvg: row.before },
            after: { figureSvg: row.after },
          })),
          async () => {
            const done = await tx.$executeRawUnsafe(
              `UPDATE public.problem p SET figure_svg = v.after, updated_at = now()
               FROM unnest($1::uuid[], $2::text[], $3::text[]) AS v(id, before, after)
               WHERE p.id = v.id AND p.figure_svg = v.before`,
              ids,
              part.map((row) => row.before),
              part.map((row) => row.after),
            );
            if (done !== part.length)
              throw new Error(`그사이 바뀌었다 ${done}/${part.length}`);
            // 묶음 열쇠가 바뀌면 트리거가 형식 칸을 또 비운다 — 열쇠 먼저, 형식 나중.
            const rest = JSON.stringify(
              ids.map((id) => JSON.parse(was.get(id)!.rest)),
            );
            const from = `FROM jsonb_populate_recordset(NULL::public.problem, $1::jsonb) AS o WHERE p.id = o.id`;
            await tx.$executeRawUnsafe(
              `UPDATE public.problem p SET question_group_key = o.question_group_key ${from} AND o.question_group_key IS NOT NULL`,
              rest,
            );
            await tx.$executeRawUnsafe(
              `UPDATE public.problem p SET actual_format = o.actual_format, actual_format_version = o.actual_format_version, actual_format_digest = o.actual_format_digest ${from}`,
              rest,
            );
          },
        );
        const now = await read();
        if (now.length !== part.length) throw new Error("행 수가 다르다");
        const want = new Map(part.map((row) => [row.id, row.after]));
        for (const row of now)
          if (
            row.rest !== was.get(row.id)?.rest ||
            row.svg !== want.get(row.id)
          )
            throw new Error(`그림 말고도 달라졌다: ${row.id}`);
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
    console.log(`${i + part.length}/${rows.length}`);
  }
}

export function allowWrite(): void {
  if (process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("ALLOW_SHARED_IMPORT=1 이 필요하다");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const value = (name: string) => {
    const at = args.indexOf(name);
    return at < 0 ? undefined : args[at + 1];
  };
  const revert = value("--revert");
  if (revert) {
    allowWrite();
    const rows = JSON.parse(
      gunzipSync(readFileSync(revert)).toString("utf8"),
    ) as Row[];
    await writeFigures(
      rows.map((row) => ({ ...row, before: row.after, after: row.before })),
    );
    return;
  }
  const found = await db.$queryRawUnsafe<
    { id: string; externalId: string | null; svg: string; status: string }[]
  >(
    `SELECT id::text AS id, external_id AS "externalId", figure_svg AS svg, review_status::text AS status
     FROM public.problem WHERE figure_svg LIKE '%rx="0" fill="#d7e0e8"%' ORDER BY id`,
  );
  const rows: Row[] = [];
  let shown = 0;
  const unknown: string[] = [];
  for (const row of found) {
    try {
      const after = liftDividers(row.svg);
      if (after === null) shown += 1;
      else
        rows.push({
          id: row.id,
          externalId: row.externalId,
          before: row.svg,
          after,
        });
    } catch {
      unknown.push(row.externalId ?? row.id);
    }
  }
  console.log(
    `표 그림 ${found.length} · 바꿀 것 ${rows.length} · 이미 보임 ${shown} · 모르는 짜임 ${unknown.length}`,
    unknown.slice(0, 10),
  );
  if (!args.includes("--apply")) return;
  const limit = Number(value("--limit") ?? rows.length);
  if (!Number.isInteger(limit) || limit < 1)
    throw new Error("--limit 은 1 이상의 정수다");
  const chosen = rows.slice(0, limit);
  allowWrite();
  const ledger = value("--ledger");
  if (!ledger || existsSync(ledger))
    throw new Error("--ledger <새 파일> 이 필요하다");
  writeFileSync(ledger, gzipSync(JSON.stringify(chosen)), { flag: "wx" });
  await writeFigures(chosen);
}

if (process.argv[1]?.endsWith("redraw-table-dividers.ts"))
  main()
    .catch((error) => {
      console.error(
        String(error?.message ?? error).replace(/postgres\S+/g, "<url>"),
      );
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
