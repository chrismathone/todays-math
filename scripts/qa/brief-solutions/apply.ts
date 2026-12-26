/**
 * 검토를 지난 «짧은 풀이»를 문제은행의 서술형 행에 제자리로 싣는다 — 바꾸는 칸은 `solution` 하나다.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/qa/brief-solutions/apply.ts <원본.json> <검토 끝.json>            # 드라이런(읽기만)
 *   ALLOW_SHARED_IMPORT=1 … apply.ts <원본.json> <검토 끝.json> --label <이름> --apply
 *   ALLOW_SHARED_IMPORT=1 … apply.ts --revert <원장.json>
 *
 * 원본은 `[{ key, id, externalId, content, answer, body }]`(쓰기 시작할 때의 DB 값), 검토 끝은 `[{ key, text }]`.
 *
 * · 채점 기준 꼬리(`\n\n채점 기준 (총 …`)는 지금 행의 것을 바이트 그대로 붙인다.
 * · 본문 · 정답 · 풀이가 원본을 뜬 때와 하나라도 다르면 그 행은 싣지 않고 멈춘다.
 * · 부가 정보(`problem_metadata`)는 트리거가 지운다. 채점 기준 · 유형 · 생성 씨앗은 풀이 글을 줄여도 그대로라
 *   같은 거래에서 바꾸기 전 행을 되넣고, 되읽어 같은지 본다.
 * · 원장은 DB 보다 먼저 쓴다(회차마다 새 파일 · 덮어쓰지 않는다). 되돌리기는 지금 값이 우리가 쓴 값일 때만.
 */
import { fillMissingActualFormats } from "../../../src/lib/problem/writeActualFormat";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import {
  lockProblemMetadata,
  readProblemMetadata,
  restoreProblemMetadata,
} from "../../../src/lib/problem/metadata/keep";
import { briefFaults } from "./gate";

const RUBRIC = "\n\n채점 기준 (총 ";
const LEDGERS = "scripts/import/ledgers";
const CHUNK = 100;

interface Source {
  key: string;
  id: string;
  externalId: string;
  content: string;
  answer: string;
  body: string;
}
interface Change {
  id: string;
  externalId: string;
  before: string;
  after: string;
}

const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8"));
const allowWrite = () => {
  if (process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("공유 DB 쓰기는 기본 차단이다 — ALLOW_SHARED_IMPORT=1");
};

const db = new PrismaClient();

async function plan(sourceFile: string, textFile: string): Promise<Change[]> {
  const sources = new Map(
    read<Source[]>(sourceFile).map((row) => [row.key, row]),
  );
  const texts = read<{ key: string; text: string }[]>(textFile);
  if (new Set(texts.map((t) => t.key)).size !== texts.length)
    throw new Error("열쇠가 겹친다");
  const wanted = texts.map(({ key, text }) => {
    const source = sources.get(key);
    if (!source) throw new Error(`원본에 없다: ${key}`);
    const faults = briefFaults(text);
    if (faults.length) throw new Error(`${key} | ${faults.join(" | ")}`);
    return { source, text };
  });
  const changes: Change[] = [];
  for (let i = 0; i < wanted.length; i += CHUNK) {
    const part = wanted.slice(i, i + CHUNK);
    const rows = await db.problem.findMany({
      where: { id: { in: part.map((p) => p.source.id) } },
      select: {
        id: true,
        externalId: true,
        content: true,
        answer: true,
        solution: true,
      },
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const { source, text } of part) {
      const row = byId.get(source.id);
      const at = row?.solution?.indexOf(RUBRIC) ?? -1;
      if (!row?.solution || at < 0 || row.externalId !== source.externalId)
        throw new Error(`행이 다르다: ${source.key}`);
      const after = text + row.solution.slice(at);
      if (row.solution === after) continue;
      if (
        row.content !== source.content ||
        row.answer !== source.answer ||
        row.solution.slice(0, at).trim() !== source.body.trim()
      )
        throw new Error(`원본을 뜬 뒤 바뀌었다: ${source.key}`);
      changes.push({
        id: row.id,
        externalId: source.externalId,
        before: row.solution,
        after,
      });
    }
  }
  return changes;
}

async function write(changes: Change[]): Promise<void> {
  for (let i = 0; i < changes.length; i += CHUNK) {
    const part = changes.slice(i, i + CHUNK);
    const ids = part.map((c) => c.id);
    await db.$transaction(
      async (tx) => {
        const kept = await lockProblemMetadata(tx, ids);
        for (const change of part) {
          const { count } = await tx.problem.updateMany({
            where: { id: change.id, solution: change.before },
            data: { solution: change.after },
          });
          if (count !== 1)
            throw new Error(`지금 값이 다르다: ${change.externalId}`);
          const snapshot = kept.get(change.id);
          if (snapshot) await restoreProblemMetadata(tx, change.id, snapshot);
        }
        const now = await readProblemMetadata(tx, ids);
        for (const [id, snapshot] of kept)
          if (now.get(id) !== snapshot)
            throw new Error(`부가 정보가 달라졌다: ${id}`);
      },
      { timeout: 60_000, maxWait: 10_000 },
    );
    await fillMissingActualFormats(db, ids);
    console.log(`${Math.min(i + CHUNK, changes.length)}/${changes.length}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--revert") {
    allowWrite();
    const changes = read<Change[]>(args[1]!).map((c) => ({
      ...c,
      before: c.after,
      after: c.before,
    }));
    await write(changes);
    return;
  }
  const changes = await plan(args[0]!, args[1]!);
  console.log(`바꿀 행 ${changes.length}`);
  if (!args.includes("--apply")) {
    console.log("드라이런이다 — 쓰지 않았다.");
    return;
  }
  allowWrite();
  const label = args[args.indexOf("--label") + 1];
  if (!args.includes("--label") || !/^[a-z0-9-]+$/.test(label ?? ""))
    throw new Error("--label <영문 소문자 · 숫자 · 줄표> 가 필요하다");
  mkdirSync(LEDGERS, { recursive: true });
  writeFileSync(
    `${LEDGERS}/brief-solutions-${label}.json`,
    JSON.stringify(changes, null, 1),
    { flag: "wx" },
  );
  await write(changes);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
