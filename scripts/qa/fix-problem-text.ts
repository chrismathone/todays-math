/**
 * 이미 실린 문항의 **글 모양만** 제자리에서 고친다 — 고침 목록(JSON)에 적힌 토막을 글자 그대로 바꾼다.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/qa/fix-problem-text.ts <목록.json>                       # 드라이런(읽기만)
 *   ALLOW_SHARED_IMPORT=1 … fix-problem-text.ts <목록.json> --ledger <원장.json> --apply
 *   ALLOW_SHARED_IMPORT=1 … fix-problem-text.ts --revert <원장.json>
 *
 * 목록: `[{ "externalId": "…", "edits": [{ "field": "content" | "solution" | "answer", "from": "…", "to": "…" }] }]`
 *
 * · 토막은 그 칸에 **딱 한 번** 있어야 한다. 잠금 · 차시 · 난이도는 손대지 않는다.
 * · 정답 칸은 **같은 값의 다른 표기**로만 고친다 — 값이 같은지는 목록을 만드는 쪽이 검산한다.
 * · 고친 글이 제품 렌더러로 그려지고 죽은 역슬래시가 없어야 한다. 형식 판정(객관식 · 단답형)이 달라지면 멈춘다.
 * · 글이 바뀌면 방아쇠가 형식 칸과 부가 정보를 비운다 — 같은 거래에서 되넣는다(`fix-bank-josa.ts` 와 같은 방법).
 * · 원장은 DB 보다 먼저 쓴다(덮어쓰지 않는다). 되돌리기는 지금 값이 우리가 쓴 값일 때만.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { deadBackslashHits } from "../../src/lib/problem/latexIntegrity";
import { renderMathHtml } from "../../src/lib/math/renderMathHtml";
import {
  ACTUAL_FORMAT_VERSION,
  actualFormatDigest,
} from "../../src/lib/problem/actualFormat";
import {
  lockProblemMetadata,
  restoreProblemMetadata,
} from "../../src/lib/problem/metadata/keep";
import { classifyFormat } from "../../src/lib/problem/provenance";

interface Fix {
  externalId: string;
  edits: {
    field: "content" | "solution" | "answer";
    from: string;
    to: string;
  }[];
}
interface Text {
  content: string;
  solution: string | null;
  answer: string;
}
interface Change {
  id: string;
  externalId: string;
  problemCode: string;
  before: Text;
  after: Text;
}

const db = new PrismaClient();
const SELECT = {
  id: true,
  externalId: true,
  problemCode: true,
  content: true,
  answer: true,
  solution: true,
  questionType: true,
  problemType: true,
  familyKey: true,
  questionGroupKey: true,
  actualFormat: true,
} as const;

async function plan(fixes: Fix[]): Promise<Change[]> {
  const rows = await db.problem.findMany({
    where: { externalId: { in: fixes.map((fix) => fix.externalId) } },
    select: SELECT,
  });
  const byId = new Map(rows.map((row) => [row.externalId, row]));
  return fixes.map(({ externalId, edits }) => {
    const row = byId.get(externalId);
    if (!row) throw new Error(`없는 문항: ${externalId}`);
    if (row.questionGroupKey)
      throw new Error(
        `묶음 키가 있는 문항은 이 도구로 못 고친다: ${externalId}`,
      );
    const before: Text = {
      content: row.content,
      solution: row.solution,
      answer: row.answer,
    };
    const after = { ...before };
    for (const { field, from, to } of edits) {
      const parts = (after[field] ?? "").split(from);
      if (parts.length !== 2)
        throw new Error(
          `토막이 ${parts.length - 1}번 있다: ${externalId} ${field} ${JSON.stringify(from)}`,
        );
      after[field] = parts.join(to);
    }
    if (classifyFormat({ ...row, ...after }) !== classifyFormat(row))
      throw new Error(`형식 판정이 달라진다: ${externalId}`);
    for (const text of [after.content, after.solution ?? "", after.answer]) {
      if (deadBackslashHits(text).length)
        throw new Error(`죽은 역슬래시가 있다: ${externalId}`);
      if (/katex-error|color:#cc0000/i.test(renderMathHtml(text)))
        throw new Error(`그려지지 않는 수식이 있다: ${externalId}`);
    }
    return {
      id: row.id,
      externalId,
      problemCode: row.problemCode,
      before,
      after,
    };
  });
}

async function write(changes: Change[]): Promise<void> {
  if (process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("공유 DB 쓰기는 기본 차단이다 — ALLOW_SHARED_IMPORT=1");
  await db.$transaction(
    async (tx) => {
      const kept = await lockProblemMetadata(
        tx,
        changes.map((change) => change.id),
      );
      for (const { id, externalId, before, after } of changes) {
        const row = await tx.problem.findUniqueOrThrow({
          where: { id },
          select: SELECT,
        });
        const text = await tx.problem.updateMany({
          where: { id, ...before },
          data: after,
        });
        if (text.count !== 1)
          throw new Error(`지금 값이 다르다: ${externalId}`);
        // 방아쇠가 형식 칸을 비운 뒤에 새 글의 지문으로 되넣는다. 비어 있던 문항은 빈 채로 둔다.
        if (row.actualFormat !== null)
          await tx.problem.update({
            where: { id },
            data: {
              actualFormat: row.actualFormat,
              actualFormatVersion: ACTUAL_FORMAT_VERSION,
              actualFormatDigest: actualFormatDigest({ ...row, ...after }),
            },
          });
        const metadata = kept.get(id);
        if (metadata)
          await restoreProblemMetadata(tx, id, metadata, externalId);
      }
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
  const now = await db.problem.findMany({
    where: { id: { in: changes.map((change) => change.id) } },
    select: { ...SELECT, actualFormatDigest: true, directUseAllowed: true },
  });
  for (const change of changes) {
    const row = now.find((r) => r.id === change.id)!;
    const same =
      row.content === change.after.content &&
      row.solution === change.after.solution &&
      row.answer === change.after.answer &&
      (row.actualFormat === null ||
        row.actualFormatDigest === actualFormatDigest(row));
    console.log(
      same ? "되읽기 같음" : "되읽기 다름",
      change.problemCode,
      "형식",
      row.actualFormat,
      "출제",
      row.directUseAllowed,
    );
    if (!same) process.exitCode = 1;
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--revert") {
    const ledger = JSON.parse(readFileSync(args[1]!, "utf8")) as Change[];
    await write(
      ledger.map((c) => ({ ...c, before: c.after, after: c.before })),
    );
    return;
  }
  const changes = await plan(JSON.parse(readFileSync(args[0]!, "utf8")));
  for (const { problemCode, externalId, before, after } of changes.slice(
    0,
    10,
  )) {
    console.log(`== ${problemCode} ${externalId}`);
    for (const field of ["content", "solution", "answer"] as const)
      if (before[field] !== after[field])
        console.log(`[${field}]\n${after[field]}`);
  }
  console.log(`고칠 문항 ${changes.length}`);
  if (!args.includes("--apply")) {
    console.log("드라이런이다 — 쓰지 않았다.");
    return;
  }
  const ledger = args[args.indexOf("--ledger") + 1];
  if (!args.includes("--ledger") || !ledger?.endsWith(".json"))
    throw new Error("--ledger <원장.json> 이 필요하다");
  writeFileSync(ledger, JSON.stringify(changes, null, 1), { flag: "wx" });
  await write(changes);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
