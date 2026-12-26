/**
 * 기본은 드라이런이다. DATABASE_URL이 없으면 원천만 점검한다.
 * --reviews <JSON> 은 실제 독립 검수 기록이다. --apply는 ALLOW_SHARED_IMPORT=1과 함께 쓴다.
 * --prepare-figures --apply 는 공개용 파일만 준비하고 DB 연결 없이 끝난다.
 */
import { classifyFact } from "../../../src/lib/problem/writeActualFormat";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual, parseArgs } from "node:util";
import {
  SQL_NOW,
  type TextbookDb,
  type TextbookSql,
} from "../../../src/lib/textbook/server/sql";
import { prismaTextbookDb } from "../../../src/lib/textbook/server/sqlAdapter";
import { LECTURE_CHECK_PREFIX } from "../../../src/lib/problem/lectureCheck";
import { isDirectScript } from "../isDirectScript";
import {
  preparePublicFigures,
  requireApproval,
  requirePermission,
  verifiedFigureReader,
  verifyFigures,
  type FigureReader,
} from "./figures";
import {
  bankColumns as columns,
  LoadError,
  requireValid,
  type BankRow,
} from "./projection";
import {
  buildLectureBatch,
  parseReviews,
  repo,
  verifySourceLinks,
  type LectureBatch,
} from "./source";

export function parseOptions(args: string[]) {
  const { values } = parseArgs({
    args,
    options: {
      apply: { type: "boolean", default: false },
      "prepare-figures": { type: "boolean", default: false },
      reviews: { type: "string" },
    },
    strict: true,
    allowPositionals: false,
  });
  if (values.apply) requirePermission();
  requireValid(
    !values["prepare-figures"] || values.apply,
    "그림 준비에는 --apply도 필요합니다.",
  );
  return values;
}

type Unit = {
  id: string;
  problem_code_prefix: string;
  grade: string;
  chapter: string;
  section: string;
};
type Options = { apply: boolean; readFigure: FigureReader };
// 문항 묶음 키는 별도 검증 도구만 쓴다. 기존 행에서는 NULL인지 대조만 한다.
const insertColumns = [
  ...columns.filter((name) => name !== "question_group_key"),
  "actual_format",
  "actual_format_version",
  "actual_format_digest",
];
// Prisma 원시 질의와 PGlite 모두 열거형을 같은 텍스트 값으로 돌려준다.
const enums = new Set([
  "source",
  "pool",
  "review_status",
  "solution_source",
  "difficulty",
]);
export const bankProjection = columns
  .map((name) => (enums.has(name) ? name + "::text AS " + name : name))
  .join(", ");
const list = "(SELECT jsonb_array_elements_text($1::jsonb))";

export async function matchUnits(
  tx: TextbookSql,
  batch: LectureBatch,
  lock: string,
) {
  const units = await tx.query<Unit>(
    `SELECT id, problem_code_prefix, grade, chapter, section FROM "unit"
      WHERE problem_code_prefix IN ${list}${lock}`,
    [JSON.stringify(batch.lectures.map((l) => l.unitCode))],
  );
  return batch.lectures.flatMap((lecture) => {
    const matches = units.filter(
      (u) => u.problem_code_prefix === lecture.unitCode,
    );
    const unit = matches[0];
    requireValid(
      matches.length === 1 &&
        unit.grade === lecture.grade &&
        unit.chapter === lecture.chapter &&
        unit.section === lecture.section,
      lecture.unitCode + " 차시 한 건 대조 실패",
    );
    return lecture.rows.map((row) => ({ ...row, unit_id: unit.id }));
  });
}

/** 오늘의 개념은 한 강의의 판이 섞이면 그 강의를 숨긴다. 판 지문이 없는 옛 키도 세어 둔다. */
async function countOtherEditions(tx: TextbookSql, batch: LectureBatch) {
  const targets = batch.lectures.map(({ id, editionRevision }) => ({
    id,
    edition: editionRevision.slice(0, 24),
  }));
  const [result] = await tx.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM problem p
       JOIN jsonb_to_recordset($1::jsonb) AS t(id text, edition text)
         ON split_part(p.external_id, ':', 2) = t.id
      WHERE starts_with(p.external_id, $2::text || t.id || ':')
        AND split_part(p.external_id, ':', 4) <> t.edition`,
    [JSON.stringify(targets), LECTURE_CHECK_PREFIX],
  );
  return result.count;
}

async function compareBank(
  tx: TextbookSql,
  batch: LectureBatch,
  expected: BankRow[],
  lock: string,
  readFigure: FigureReader,
) {
  const remaining = new Map(expected.map((r) => [r.external_id, r]));
  const stored = await tx.query<BankRow>(
    `SELECT ${bankProjection} FROM "problem" WHERE external_id IN ${list}${lock}`,
    [JSON.stringify([...remaining.keys()])],
  );
  const images = new Map<string, string>();
  for (const row of stored) {
    const target = remaining.get(row.external_id);
    requireValid(target, "적재 키 불일치");
    if (!isDeepStrictEqual(row, target)) {
      const field = columns.find(
        (name) => !isDeepStrictEqual(row[name], target[name]),
      );
      const id = batch.sources.get(target.source_file)?.id;
      throw new LoadError(
        `${id} ${target.question_number}번 · 같은 키의 ${field ?? "문항"} 불일치`,
      );
    }
    remaining.delete(row.external_id);
    for (const url of row.figure_urls) {
      const svg = batch.publicFigures.get(url);
      requireValid(svg, "원천의 그림 경로 불일치");
      images.set(url, svg);
    }
  }
  verifySourceLinks(batch, stored);
  await verifyFigures(images, readFigure);
  return [...remaining.values()];
}

/** 한 트랜잭션 안에서 새 행만 넣는다. 발행본이 참조하는 행을 포함해 UPDATE·DELETE를 쓰지 않는다. */
export async function loadLectureChecks(
  db: TextbookDb,
  batch: LectureBatch,
  { apply, readFigure }: Options,
) {
  if (apply) {
    requirePermission();
    requireApproval(batch);
    await verifyFigures(batch.publicFigures, readFigure);
  }
  const lock = apply ? " FOR SHARE" : "";
  return db.transaction(async (tx) => {
    // 같은 차시에 판이 다른 두 적재가 동시에 들어와도 먼저 끝난 판을 확인한 뒤 진행한다.
    const rows = await matchUnits(
      tx,
      batch,
      apply ? " ORDER BY id FOR NO KEY UPDATE" : "",
    );
    const otherEditionRows = await countOtherEditions(tx, batch);
    requireValid(
      !apply || otherEditionRows === 0,
      `같은 강의의 다른 판 ${otherEditionRows}행이 있어 적재를 멈춥니다.`,
    );
    const fresh = await compareBank(tx, batch, rows, lock, readFigure);
    const skipped = rows.length - fresh.length;
    let inserted = 0;
    if (apply && fresh.length) {
      inserted = await tx.execute(
        `INSERT INTO "problem" (id, ${insertColumns.join(", ")}, updated_at)
        SELECT gen_random_uuid(), ${insertColumns.map((c) => "r." + c).join(", ")}, ${SQL_NOW}
        FROM jsonb_populate_recordset(NULL::"problem", $1::jsonb) AS r`,
        [
          JSON.stringify(
            fresh.map((row) => {
              const fact = classifyFact({
                ...row,
                familyKey: row.family_key,
                questionType: row.question_type,
                problemType: row.problem_type,
              });
              return {
                ...row,
                actual_format: fact.actualFormat,
                actual_format_version: fact.actualFormatVersion,
                actual_format_digest: fact.actualFormatDigest,
              };
            }),
          ),
        ],
      );
      requireValid(inserted === fresh.length, "적재 건수 불일치");
      const missing = await compareBank(tx, batch, rows, lock, readFigure);
      requireValid(missing.length === 0, "적재 후 은행 문항 누락");
    }
    return {
      otherEditionRows,
      planned: fresh.length,
      inserted,
      skipped,
      verified: skipped + inserted,
    };
  });
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const reviews = options.reviews
    ? parseReviews(JSON.parse(readFileSync(options.reviews, "utf8")))
    : undefined;
  const batch = buildLectureBatch(reviews);
  const s = batch.stats;
  console.log(
    `원천 ${s.lectures}편 · ${s.problems}문항 · 학생 그림 ${s.studentFigures}장(공개 ${s.publicFigures}장) · 별책 ${s.answerFigures}장 · 교사용 겹침층 ${s.teacherOverlays}장 · 승인 대기 ${s.pending}편`,
  );
  if (options["prepare-figures"]) {
    const created = await preparePublicFigures(repo, batch);
    console.log(
      `그림 준비 ${created}장 · 건너뜀 ${s.publicFigures - created}장 · 운영 목록·영수증 갱신 후 적재하세요.`,
    );
    return;
  }
  if (options.apply) requireApproval(batch);
  const readFigure = verifiedFigureReader(repo);
  if (!process.env.DATABASE_URL) {
    requireValid(!options.apply, "적용할 DB가 지정되지 않았습니다.");
    console.log(
      "원천 드라이런 완료 · DB 미지정으로 차시·기존 행 대조는 생략했습니다.",
    );
    return;
  }
  if (options.apply) await verifyFigures(batch.publicFigures, readFigure);
  const { PrismaClient } = await import("@prisma/client");
  const client = new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL,
    log: [],
  });
  try {
    const result = await loadLectureChecks(prismaTextbookDb(client), batch, {
      apply: options.apply,
      readFigure,
    });
    console.log(
      `${options.apply ? "적용" : "드라이런"} · 같은 강의의 다른 판 ${result.otherEditionRows}행 · 신규 대상 ${result.planned} · 삽입 ${result.inserted} · 건너뜀 ${result.skipped} · 되읽기 ${result.verified} · 멈춤 0`,
    );
  } finally {
    await client.$disconnect();
  }
}

if (isDirectScript(import.meta.url)) {
  main().catch((error) => {
    console.error(
      "멈춤 1 · " +
        (error instanceof LoadError
          ? error.message
          : "인자·승인 기록·그림·DB 대조를 확인하세요."),
    );
    process.exitCode = 1;
  });
}
