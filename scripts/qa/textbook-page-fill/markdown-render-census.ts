/**
 * 교재 조판 전수(10차) — 출제에 쓰는 은행 문항의 글이 교재 마크다운(`renderTextbookMarkdown`)에서 멈추는지 센다.
 *
 * 은행 문항의 발문 · 정답 · 풀이는 교재 지면에서 이 함수로 그대로 조판된다(`renderProblemHtml` 의 `prose` — 그림
 * 자리 `[그림:n]` 이 있으면 자리 줄만 떼고 나머지 조각을 같은 함수로). 빠른 만들기에는 조판 사전 거름이 없으므로,
 * 이 함수가 던지는 글이 고른 문항에 있으면 그 쪽의 조판(채움 실측 · 발행)이 멈춘다. 세는 것 셋:
 *   ① thrown — 지금 판에서 던지는 글(사유 · 문항 · 칸)
 *   ② reread — 붙은 두 수식 `$A$$B$` 를 remark-math 가 수식 하나 «A$$B» 로 읽어, 10차 고침이 두 수식으로 다시
 *      읽은 글(10차 전에는 전부 «Can't use function '$' in math mode» 로 멈췄다)
 *   ③ boxInMath — 수식 속 □(U+25A1)로 KaTeX 경고 `No character metrics for '□' …` 를 낸 글(멈추지 않는다 — 기록)
 *   ④ leftRight — 수식 묶음 `{…}` 안에서 짝 없이 열린 `\left` · 닫힌 `\right` 가 있는 글(`\mathrm{\left\{ }` 꼴).
 *      10차부터 KaTeX 가 거절한 수식만 은행 전처리처럼 껍질을 벗기거나 평범한 괄호로 둔다 — 던지지 않아도 센다.
 * 모집단: 승인 · 바로 쓰기 · 공용 · 강의 확인 제외(교재가 고르는 행). SELECT 만, READ ONLY 거래:
 *   node --env-file=<.env> --conditions=react-server --import tsx scripts/qa/textbook-page-fill/markdown-render-census.ts
 * 결과는 output/qa/textbook-markdown-census/db.json 에 남고 화면에는 개수만 찍는다.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { NON_LECTURE_ROW_SQL } from "@/lib/problem/lectureCheck";
import { separateAdjacentMathSpans } from "@/lib/math/segments";
import {
  parseTextbookMarkdown,
  renderTextbookMarkdown,
} from "@/lib/textbook/render/markdown";
import { readOnly, safeCode } from "../../db/problem-actual-format";

const FIELDS = ["content", "answer", "solution"] as const;
type Field = (typeof FIELDS)[number];
type Row = Record<Field, string | null> & { code: string };
type Node = { type: string; value?: string; children?: Node[] };

const mathHoldsDollar = (node: Node): boolean =>
  node.type === "inlineMath" || node.type === "math"
    ? (node.value ?? "").includes("$")
    : (node.children ?? []).some(mathHoldsDollar);

const mathValues = (node: Node): string[] =>
  node.type === "inlineMath" || node.type === "math"
    ? [node.value ?? ""]
    : (node.children ?? []).flatMap(mathValues);

/** `\left` · `\right` 가 같은 `{…}` 묶음 안에서 짝을 못 찾는가(`\leftarrow` 같은 명령은 세지 않는다). */
function unpairedLeftRight(tex: string): boolean {
  const open: number[] = [0];
  for (let i = 0; i < tex.length; i++) {
    const command = /^\\(left|right)(?![a-zA-Z])/.exec(tex.slice(i, i + 7));
    if (command) {
      if (command[1] === "left") open[open.length - 1]++;
      else if (open[open.length - 1]-- === 0) return true;
      i += command[0].length - 1;
    } else if (tex[i] === "\\") i++;
    else if (tex[i] === "{") open.push(0);
    else if (tex[i] === "}" && open.length > 1 && open.pop() !== 0) return true;
  }
  return open.some((count) => count !== 0);
}

const bump = (record: Record<string, number>, key: string) => {
  record[key] = (record[key] ?? 0) + 1;
};

async function main() {
  const db = new PrismaClient({ log: [] });
  let rows: Row[];
  try {
    rows = await readOnly(db, (tx) =>
      tx.$queryRawUnsafe<Row[]>(
        `SELECT p."problem_code" AS "code", p."content", p."answer", p."solution" FROM "problem" p
          WHERE p."review_status"::text = 'approved' AND p."direct_use_allowed" = true
            AND p."pool"::text = 'shared' AND ${NON_LECTURE_ROW_SQL}
          ORDER BY p."problem_code"`,
      ),
    );
  } finally {
    await db.$disconnect();
  }
  const warn = console.warn;
  let boxWarned = false;
  console.warn = (message: unknown) => {
    if (String(message).startsWith("No character metrics for '□'"))
      boxWarned = true;
  };
  const thrown: { code: string; field: Field; reason: string }[] = [];
  const reread: { code: string; field: Field; renders: boolean }[] = [];
  const box: { code: string; field: Field }[] = [];
  const leftRight: { code: string; field: Field; renders: boolean }[] = [];
  const leftRightByPlace: Record<string, number> = {};
  const thrownByReason: Record<string, number> = {};
  const thrownByPlace: Record<string, number> = {};
  const rereadByPlace: Record<string, number> = {};
  const boxByPlace: Record<string, number> = {};
  let fields = 0;
  try {
    for (const row of rows) {
      for (const field of FIELDS) {
        const text = row[field];
        if (!text?.trim()) continue;
        fields++;
        const place = `${row.code.slice(0, 2)} ${field}`;
        const parsed = parseTextbookMarkdown(text) as Node;
        const glued = mathHoldsDollar(parsed);
        // 렌더러가 읽는 수식 구간 그대로 — 붙은 수식은 띄워 다시 읽은 쪽
        const spans = mathValues(
          glued
            ? (parseTextbookMarkdown(separateAdjacentMathSpans(text)) as Node)
            : parsed,
        );
        boxWarned = false;
        let renders = true;
        try {
          renderTextbookMarkdown(text);
        } catch (error) {
          renders = false;
          const message = error instanceof Error ? error.message : "unknown";
          thrown.push({ code: row.code, field, reason: message.slice(0, 160) });
          bump(
            thrownByReason,
            message.replace(/ at position \d+:[\s\S]*$/, "").slice(0, 80),
          );
          bump(thrownByPlace, place);
        }
        if (glued) {
          reread.push({ code: row.code, field, renders });
          bump(rereadByPlace, place);
        }
        if (spans.some(unpairedLeftRight)) {
          leftRight.push({ code: row.code, field, renders });
          bump(leftRightByPlace, place);
        }
        if (boxWarned) {
          box.push({ code: row.code, field });
          bump(boxByPlace, place);
        }
      }
    }
  } finally {
    console.warn = warn;
  }
  const summary = {
    measuredAt: new Date().toISOString(),
    rows: rows.length,
    fields,
    thrown: thrown.length,
    thrownByReason,
    thrownByPlace,
    reread: reread.length,
    rereadStillThrown: reread.filter(({ renders }) => !renders).length,
    rereadByPlace,
    leftRight: leftRight.length,
    leftRightStillThrown: leftRight.filter(({ renders }) => !renders).length,
    leftRightByPlace,
    boxInMath: box.length,
    boxRows: new Set(box.map(({ code }) => code)).size,
    boxByPlace,
  };
  const output = path.resolve("output/qa/textbook-markdown-census");
  await mkdir(output, { recursive: true });
  await writeFile(
    path.join(output, "db.json"),
    JSON.stringify(
      { ...summary, thrownList: thrown, reread, leftRight, box },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(`CENSUS_FAILED ${safeCode(error)}`);
  process.exitCode = 1;
});
