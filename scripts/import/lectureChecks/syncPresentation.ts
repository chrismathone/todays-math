/**
 * 원천에 붙인 보기 표기(`presentation` — ① 번호 · 〈보기〉 상자)를 적재 행의 글에 옮긴다. 넣거나 지우지 않는다.
 *
 *   npx tsx --env-file=<환경 파일> scripts/import/lectureChecks/syncPresentation.ts           드라이런(기본)
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<환경 파일> … --apply                             적용
 *
 * 화면과 교재는 갱신 전에도 원천의 새 표기를 보인다(`lectureCheckPresentation`). 이 도구는 은행의 글을 원천과 같게
 * 해서 `load.ts` 의 전체 대조가 끝까지 돌게 한다. 바꾸는 칸은 content · answer · solution 뿐이고, 저장된 행이
 * 표기를 붙이기 전의 글과 정확히 같을 때만 고친다. 교재 확정본 말고 다른 표가 가리키면 멈춘다 — 확정본은 글을 따로
 * 얼려 두고, 발행 대조도 옛 글과 새 글을 모두 받는다(`captureLectures`). 하나라도 어긋나면 전부 되돌린다.
 */
import { fillMissingActualFormats } from "../../../src/lib/problem/writeActualFormat";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { SQL_NOW, type TextbookDb } from "../../../src/lib/textbook/server/sql";
import { prismaTextbookDb } from "../../../src/lib/textbook/server/sqlAdapter";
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
  projectQuestion,
  requireValid,
  sourceSchema,
  type BankRow,
} from "./projection";
import { requireUnreferenced } from "./replaceEdition";
import { buildLectureBatch, repo, type LectureBatch } from "./source";

const TEXT = ["content", "answer", "solution"] as const;
const FROZEN = ["textbook_problem_snapshot.problem_id"];
type Stored = BankRow & { id: string };

/** 표기를 붙인 문항의 «붙이기 전» 행. 글 세 칸 말고 달라지는 것이 있으면 멈춘다. */
function legacyRows(id: string) {
  const file = sourceSchema.parse(
    JSON.parse(
      readFileSync(
        new URL(`../../lecture-pilot/checks/${id}.json`, import.meta.url),
        "utf8",
      ),
    ),
  );
  return file.problems
    .filter((q) => q.presentation)
    .map((q) => {
      const legacy = projectQuestion(file, q, true).row;
      const current = projectQuestion(file, q).row;
      requireValid(
        isDeepStrictEqual(
          {
            ...legacy,
            ...Object.fromEntries(TEXT.map((k) => [k, current[k]])),
          },
          current,
        ),
        `${id} ${q.ordinal}번 · 글 말고 다른 칸도 달라집니다.`,
      );
      return legacy;
    });
}

export async function syncLecturePresentation(
  db: TextbookDb,
  batch: LectureBatch,
  { apply }: { apply: boolean },
) {
  if (apply) {
    requirePermission();
    requireApproval(batch);
  }
  const lectures = batch.lectures.filter((l) => l.presentation);
  const legacy = new Map(
    lectures.flatMap(({ id }) =>
      legacyRows(id).map((row) => [row.external_id, row] as const),
    ),
  );
  const changed: string[] = [];
  const outcome = await db.transaction(async (tx) => {
    const units = await matchUnits(
      tx,
      { ...batch, lectures },
      apply ? " ORDER BY id FOR NO KEY UPDATE" : "",
    );
    const expected = new Map(
      units
        .filter((r) => legacy.has(r.external_id))
        .map((r) => [r.external_id, r]),
    );
    const keys = JSON.stringify([...expected.keys()]);
    const where = `WHERE external_id IN (SELECT jsonb_array_elements_text($1::jsonb)) ORDER BY id`;
    const read = () =>
      tx.query<Stored>(
        `SELECT id::text AS id, ${bankProjection} FROM "problem" ${where}${apply ? " FOR UPDATE" : ""}`,
        [keys],
      );
    /** 우리가 쓰는 칸 밖(코드 · 형식 · 표시 칸 …)이 트리거로도 안 바뀌었는지 볼 때 쓴다. */
    const rest = () =>
      tx.query<{ rest: unknown }>(
        `SELECT to_jsonb(p) - ARRAY['content','answer','solution','updated_at'] AS rest FROM "problem" p ${where}`,
        [keys],
      );
    const stored = await read();
    requireValid(
      stored.length === expected.size,
      `은행 문항이 빠졌거나 겹쳤습니다. 원천 ${expected.size} · 은행 ${stored.length}`,
    );
    const moves = stored.filter(({ id: _id, ...row }) => {
      const next = expected.get(row.external_id)!;
      if (isDeepStrictEqual(row, next)) return false;
      const old = { ...legacy.get(row.external_id)!, unit_id: next.unit_id };
      const field = bankColumns.find(
        (name) => !isDeepStrictEqual(row[name], old[name]),
      );
      requireValid(
        !field,
        `${row.external_id} · ${field} 칸이 옛 글과도 새 글과도 달라 고치지 않습니다.`,
      );
      return true;
    });
    const result = { listed: expected.size, rows: moves.length, updated: 0 };
    if (!moves.length) return result;
    await requireUnreferenced(
      tx,
      moves.map((m) => m.id),
      FROZEN,
    );
    if (!apply) return result;

    const before = await rest();
    result.updated = await tx.execute(
      `UPDATE "problem" p SET content = t.content, answer = t.answer, solution = t.solution,
              updated_at = ${SQL_NOW}
         FROM jsonb_to_recordset($1::jsonb) AS t(id uuid, content text, answer text, solution text)
        WHERE p.id = t.id`,
      [
        JSON.stringify(
          moves.map(({ id, external_id }) => {
            const { content, answer, solution } = expected.get(external_id)!;
            return { id, content, answer, solution };
          }),
        ),
      ],
    );
    const after = await read();
    requireValid(
      result.updated === moves.length &&
        after.length === expected.size &&
        after.every(({ id: _id, ...row }) =>
          isDeepStrictEqual(row, expected.get(row.external_id)),
        ) &&
        isDeepStrictEqual(await rest(), before),
      "고친 뒤 되읽은 문항이 원천과 다르거나 다른 칸이 바뀌었습니다.",
    );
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
    const r = await syncLecturePresentation(db, batch, values);
    console.log(
      `${values.apply ? "적용" : "드라이런"} · 표기를 붙인 문항 ${r.listed} · 옛 글 ${r.rows} · 고침 ${r.updated}`,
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
