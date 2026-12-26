/**
 * rebakeFigures.ts 로 판이 바뀐 강의의 적재 행을 그 자리에서 새 판으로 옮긴다. 넣거나 지우지 않는다.
 *
 *   npx tsx --env-file=<환경 파일> scripts/import/lectureChecks/replaceEdition.ts           드라이런(기본)
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<환경 파일> … --apply                          적용
 *
 * 바꾸는 칸은 external_id · family_key · figure_svg 와 문항류 표의 열쇠뿐이다. 문항 번호와 문항 코드는 그대로다.
 * 그림은 모서리 이음만 다를 때, 문항은 어느 표도 가리키지 않을 때만 옮긴다. 하나라도 어긋나면 전부 되돌린다.
 */
import { fillMissingActualFormats } from "../../../src/lib/problem/writeActualFormat";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { LECTURE_CHECK_PREFIX } from "../../../src/lib/problem/lectureCheck";
import {
  SQL_NOW,
  type TextbookDb,
  type TextbookSql,
} from "../../../src/lib/textbook/server/sql";
import { prismaTextbookDb } from "../../../src/lib/textbook/server/sqlAdapter";
import { classifyRebake } from "../../qa/scan-redraw/rebake";
import { isDirectScript } from "../isDirectScript";
import {
  requireApproval,
  requirePermission,
  verifiedFigureReader,
} from "./figures";
import { bankProjection, loadLectureChecks, matchUnits } from "./load";
import {
  bankColumns,
  LoadError,
  parseReviews,
  requireValid,
  type BankRow,
} from "./projection";
import { buildLectureBatch, repo, type LectureBatch } from "./source";

type Stored = BankRow & { id: string };
type Move = { id: string; old: Stored; next: BankRow };

/** `allowed` 는 «표.칸» — 글을 따로 얼려 두어 문항을 고쳐도 달라지지 않는 참조만 적는다. */
export async function requireUnreferenced(
  tx: TextbookSql,
  ids: string[],
  allowed: readonly string[] = [],
) {
  const links = await tx.query<{ tab: string; col: string }>(
    `SELECT c.conrelid::regclass::text AS tab, a.attname::text AS col
       FROM pg_constraint c
       JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
      WHERE c.contype = 'f' AND c.confrelid = 'problem'::regclass
      ORDER BY 1, 2`,
  );
  requireValid(links.length, "문항을 가리키는 표를 찾지 못했습니다.");
  const counts = await tx.query<{ link: string; count: number }>(
    links
      .map(
        ({
          tab,
          col,
        }) => `SELECT '${tab}.${col}' AS link, count(*)::int AS count FROM ${tab}
          WHERE "${col}" IN (SELECT value::uuid FROM jsonb_array_elements_text($1::jsonb))`,
      )
      .join(" UNION ALL "),
    [JSON.stringify(ids)],
  );
  const used = counts
    .filter((r) => r.count && !allowed.includes(r.link))
    .map((r) => `${r.link} ${r.count}`);
  requireValid(
    !used.length,
    `이미 쓰이는 문항이라 옮기지 않습니다. ${used.join(" · ")}`,
  );
}

/** 한 강의의 적재 행이 모두 같은 옛 판이고 그림의 이음 말고는 새 판과 같은지 본다. */
function planLecture(id: string, stored: Stored[], expected: BankRow[]) {
  const editions = new Set(stored.map((r) => r.external_id.split(":")[3]));
  requireValid(
    stored.length === expected.length && editions.size === 1,
    `${id} 은행 문항이 빠졌거나 판이 섞였습니다.`,
  );
  return expected.map((next, index): Move => {
    const old = stored[index];
    const label = `${id} ${next.question_number}번`;
    const prefix = `${LECTURE_CHECK_PREFIX}${id}:${next.question_number}:`;
    requireValid(
      old.external_id.startsWith(prefix) &&
        old.family_key.startsWith(old.external_id),
      `${label} · 적재 키가 예상과 다릅니다.`,
    );
    const moved = new Set<string>(["external_id", "family_key", "figure_svg"]);
    const field = bankColumns.find(
      (name) => !moved.has(name) && !isDeepStrictEqual(old[name], next[name]),
    );
    requireValid(!field, `${label} · ${field} 칸이 달라 옮기지 않습니다.`);
    requireValid(
      old.figure_svg === next.figure_svg ||
        (old.figure_svg !== null &&
          next.figure_svg !== null &&
          classifyRebake(old.figure_svg, next.figure_svg) === "joinOnly"),
      `${label} · 그림이 모서리 이음 말고도 다릅니다.`,
    );
    return { id: old.id, old, next };
  });
}

export async function replaceLectureEditions(
  db: TextbookDb,
  batch: LectureBatch,
  { apply }: { apply: boolean },
) {
  if (apply) {
    requirePermission();
    requireApproval(batch);
  }
  const changed: string[] = [];
  const outcome = await db.transaction(async (tx) => {
    const expected = await matchUnits(
      tx,
      batch,
      apply ? " ORDER BY id FOR NO KEY UPDATE" : "",
    );
    // 원격 DB 에서 강의마다 묻지 않는다. 판이 다른 강의만 골라 그 행만 읽고 잠근다.
    const stale = await tx.query<{ id: string }>(
      `SELECT DISTINCT t.id FROM "problem" p
         JOIN jsonb_to_recordset($1::jsonb) AS t(id text, edition text)
           ON split_part(p.external_id, ':', 2) = t.id
        WHERE starts_with(p.external_id, $2::text)
          AND split_part(p.external_id, ':', 4) <> t.edition`,
      [
        JSON.stringify(
          batch.lectures.map(({ id, editionRevision }) => ({
            id,
            edition: editionRevision.slice(0, 24),
          })),
        ),
        LECTURE_CHECK_PREFIX,
      ],
    );
    const read = (id: string) =>
      tx.query<Stored>(
        `SELECT id::text AS id, ${bankProjection} FROM "problem"
          WHERE starts_with(external_id, $1::text) ORDER BY question_number, id${apply ? " FOR UPDATE" : ""}`,
        [`${LECTURE_CHECK_PREFIX}${id}:`],
      );
    const lectures: string[] = [];
    const moves: Move[] = [];
    for (const { id } of batch.lectures) {
      if (!stale.some((row) => row.id === id)) continue;
      const stored = await read(id);
      const source = `scripts/lecture-pilot/checks/${id}.json`;
      moves.push(
        ...planLecture(
          id,
          stored,
          expected.filter((r) => r.source_file === source),
        ),
      );
      lectures.push(id);
    }
    const result = {
      lectures,
      rows: moves.length,
      figures: moves.filter((m) => m.old.figure_svg !== m.next.figure_svg)
        .length,
      updated: 0,
    };
    if (!moves.length) return result;
    await requireUnreferenced(
      tx,
      moves.map((m) => m.id),
    );
    if (!apply) return result;

    const payload = JSON.stringify(
      moves.map(({ id, old, next }) => ({
        id,
        unit_id: next.unit_id,
        old_external: old.external_id,
        old_family: old.family_key,
        external_id: next.external_id,
        family_key: next.family_key,
        figure_svg: next.figure_svg,
      })),
    );
    const input = `jsonb_to_recordset($1::jsonb) AS t(id uuid, unit_id uuid, old_external text,
      old_family text, external_id text, family_key text, figure_svg text)`;
    // 문항류 열쇠를 같이 옮겨야 같은 문항류가 새 코드를 하나 더 받지 않는다.
    const families = await tx.execute(
      `UPDATE "problem_family" f SET family_key = t.family_key FROM ${input}
        WHERE f.unit_id = t.unit_id AND f.family_key = t.old_family`,
      [payload],
    );
    result.updated = await tx.execute(
      `UPDATE "problem" p SET external_id = t.external_id, family_key = t.family_key,
              figure_svg = t.figure_svg, updated_at = ${SQL_NOW} FROM ${input}
        WHERE p.id = t.id AND p.external_id = t.old_external AND p.family_key = t.old_family`,
      [payload],
    );
    requireValid(
      result.updated === moves.length && families === moves.length,
      `옮긴 수가 다릅니다. 문항 ${result.updated} · 문항류 ${families} · 대상 ${moves.length}`,
    );
    for (const id of lectures) {
      const after = await read(id);
      const wanted = moves.filter((m) =>
        m.next.external_id.startsWith(`${LECTURE_CHECK_PREFIX}${id}:`),
      );
      requireValid(
        after.length === wanted.length &&
          after.every((row, i) =>
            isDeepStrictEqual(row, { id: wanted[i].id, ...wanted[i].next }),
          ),
        `${id} 옮긴 뒤 되읽은 문항이 원천과 다릅니다.`,
      );
    }
    changed.push(...moves.map((m) => m.id));
    return result;
  });
  await fillMissingActualFormats(db, changed);
  return outcome;
}

async function main() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: { apply: { type: "boolean", default: false } },
    strict: true,
    allowPositionals: false,
  });
  if (values.apply) requirePermission();
  requireValid(process.env.DATABASE_URL, "대상 DB가 지정되지 않았습니다.");
  const batch = buildLectureBatch(
    parseReviews(
      JSON.parse(
        readFileSync(
          new URL("./reviews-20261213.json", import.meta.url),
          "utf8",
        ),
      ),
    ),
  );
  const { PrismaClient } = await import("@prisma/client");
  const client = new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL,
    log: [],
  });
  try {
    const db = prismaTextbookDb(client);
    const r = await replaceLectureEditions(db, batch, values);
    console.log(
      `${values.apply ? "적용" : "드라이런"} · 강의 ${r.lectures.join(", ") || "없음"} · 대상 ${r.rows}행 · 그림 ${r.figures}장 · 고침 ${r.updated}행`,
    );
    if (values.apply) {
      const whole = await loadLectureChecks(db, batch, {
        apply: false,
        readFigure: verifiedFigureReader(repo),
      });
      console.log(
        `전체 대조 · 일치 ${whole.verified} · 빠진 것 ${whole.planned} · 다른 판 ${whole.otherEditionRows}`,
      );
    }
  } finally {
    await client.$disconnect();
  }
}

if (isDirectScript(import.meta.url)) {
  main().catch((error) => {
    console.error(
      "멈춤 · " +
        (error instanceof LoadError
          ? error.message
          : `인자·승인 기록·DB 대조를 확인하세요. ${(error as { code?: string })?.code ?? (error as Error)?.name}`),
    );
    process.exitCode = 1;
  });
}
