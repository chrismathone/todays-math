/**
 * 묶음 만들기 — 문항 코드 목록(갈래 가르기의 `batches/b0001.codes.txt`) → 묶음 폴더 하나(`batchFormat.ts`).
 *
 *   npx tsx --env-file=<.env> scripts/qa/scan-redraw/make-batch.ts <codes.txt> <묶음 폴더> [--batch-id b0001] [--locked <잠금 목록>]
 *
 * 🔴 넣는 문항은 **리드의 잠금 목록**(`lockList.ts` — 스캔 그림 때문에 잠근 3,560) 안의 것만이다. 다른 까닭으로 잠긴
 *    래스터 문항(해설 없음 · 지면 검토 안 받음 · 기출 …)은 다시 그려도 열지 않으므로 묶음에 넣지 않는다.
 *
 * 운영 DB 를 **읽기만** 한다(`SET TRANSACTION READ ONLY`). 만드는 것:
 *   batch.json                  만들 때의 DB 값 — 싣는 도구(`apply.ts`)가 «그 뒤에 바뀌었나»를 이것과 견준다
 *   items/<코드>/item.md          그리는 쪽이 읽는 문항 한 장: 발문 · 그림 목록(원본 경로 · 원본 mm · 보기 번호) · 할 일
 * 정답은 batch.json 에만 둔다 — 검수 쪽의 «정답 없이 풀어 맞대기»가 item.md 만 보고 풀 수 있게(item.md 에 정답 없음).
 * 이미 있는 묶음 폴더는 덮지 않는다(판정이 묶인 바이트를 지키려고).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { PAST_EXAM_DIRECT_USE_ALLOWED } from "../../../src/lib/import/convertPastExam";
import { hasRasterFigure } from "../../../src/lib/problem/rasterFigure";

import { type Batch, type BatchItem, itemDir, sha256Of } from "./batchFormat";
import { lockListPath, readLockList } from "./lockList";
import { layerOf } from "./triage";

export interface ProblemRow {
  id: string;
  problemCode: string;
  source: string;
  directUseAllowed: boolean;
  figureUrls: string[];
  figureDims: number[];
  figureSourceMm: number[];
  choiceFigureIndex: number[];
  content: string;
  answer: string;
}

/** 묶음에 넣을 수 있나 — 넣을 수 없으면 까닭. `locked` 는 리드의 잠금 목록(스캔 그림 때문에 잠근 문항 id). */
export function batchRefusal(
  row: ProblemRow,
  locked: ReadonlySet<string>,
): string | null {
  if (row.directUseAllowed) return "이미 열려 있다";
  if (!locked.has(row.id))
    return "다른 까닭으로 잠김 — 리드의 스캔 그림 잠금 목록 밖";
  if (row.source === "past_exam" && !PAST_EXAM_DIRECT_USE_ALLOWED)
    return "기출은 출제 금지";
  if (!hasRasterFigure(row.figureUrls)) return "스캔 그림이 없다";
  if (row.figureUrls.some((url) => !hasRasterFigure([url])))
    return "SVG 와 스캔 그림이 섞였다 — 손으로 다룬다";
  if (row.figureSourceMm.length !== row.figureUrls.length)
    return "원본 mm 의 짝이 안 맞는다";
  return null;
}

export function toBatchItem(row: ProblemRow): BatchItem {
  return {
    problemId: row.id,
    problemCode: row.problemCode,
    layer: layerOf(row.problemCode),
    source: row.source,
    figureUrls: row.figureUrls,
    figureDims: row.figureDims,
    figureSourceMm: row.figureSourceMm,
    choiceFigureIndex: row.choiceFigureIndex,
    content: row.content,
    answer: row.answer,
    contentSha256: sha256Of(row.content),
  };
}

/** 그리는 쪽에 주는 문항 한 장 — 정답은 넣지 않는다. */
export function itemSheet(item: BatchItem): string {
  const lines = [
    `# ${item.problemCode} (${item.layer} · ${item.source})`,
    "",
    "## 발문(그대로 — 고치지 않는다)",
    "",
    "```",
    item.content,
    "```",
    "",
    "## 그림",
    "",
    "| n | 원본 | 원본 인쇄 폭 | 보기 번호 |",
    "|---:|---|---:|---:|",
    ...item.figureUrls.map(
      (url, n) =>
        `| ${n} | \`public${url}\` | ${item.figureSourceMm[n] ?? "?"} mm | ${item.choiceFigureIndex.length === item.figureUrls.length ? item.choiceFigureIndex[n] : "?"} |`,
    ),
    "",
    "## 할 일",
    "",
    "- 그림마다 `f<n>.json`(요청문) — 엔진으로 그린다. 글 상자면 `f<n>.text.md`(<보기> 꼴).",
    "- `render.ts` → `gate.ts` → 나란히 PNG 를 보고 `verdict.ts --by draw` 로 판정을 적는다(지시서).",
  ];
  return lines.join("\n") + "\n";
}

async function main() {
  const args = process.argv.slice(2);
  const [codesFile, dir] = args.filter(
    (a, i) =>
      !a.startsWith("--") &&
      !(i > 0 && (args[i - 1] === "--batch-id" || args[i - 1] === "--locked")),
  );
  if (!codesFile || !dir)
    throw new Error(
      "사용: make-batch.ts <codes.txt> <묶음 폴더> [--batch-id b0001]",
    );
  if (existsSync(path.join(dir, "batch.json")))
    throw new Error(`묶음이 이미 있다(덮지 않는다): ${dir}`);
  const at = args.indexOf("--batch-id");
  const batchId = at >= 0 ? args[at + 1]! : path.basename(dir);
  const codes = readFileSync(codesFile, "utf8")
    .split("\n")
    .map((c) => c.trim())
    .filter(Boolean);
  const locked = readLockList(lockListPath(args));
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const rows = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
      return tx.problem.findMany({
        where: { problemCode: { in: codes } },
        select: {
          id: true,
          problemCode: true,
          source: true,
          directUseAllowed: true,
          figureUrls: true,
          figureDims: true,
          figureSourceMm: true,
          choiceFigureIndex: true,
          content: true,
          answer: true,
        },
      });
    });
    const byCode = new Map(
      rows.map((r) => [r.problemCode, { ...r, source: String(r.source) }]),
    );
    const items: BatchItem[] = [];
    const refused: Record<string, string[]> = {};
    for (const code of codes) {
      const row = byCode.get(code);
      const why = row ? batchRefusal(row, locked) : "DB 에 없다";
      if (why) (refused[why] ??= []).push(code);
      else items.push(toBatchItem(row!));
    }
    const batch: Batch = {
      batchId,
      createdAt: new Date().toISOString(),
      from: `${codesFile} · DB(READ ONLY)`,
      items,
    };
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "batch.json"), JSON.stringify(batch, null, 1));
    for (const item of items) {
      mkdirSync(itemDir(dir, item.problemCode), { recursive: true });
      writeFileSync(
        path.join(itemDir(dir, item.problemCode), "item.md"),
        itemSheet(item),
      );
    }
    console.log(
      `묶음 ${batchId} — 넣음 ${items.length} / 목록 ${codes.length}`,
    );
    for (const [why, list] of Object.entries(refused))
      console.log(`  뺌 ${list.length} ${why}: ${list.join(" ")}`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /scan-redraw[\\/]make-batch\.ts$/.test(process.argv[1]))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "Error");
    process.exitCode = 1;
  });
