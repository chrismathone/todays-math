/**
 * 수학 오락실 «유형 계산»에 섞을 문제은행 문항의 코드 목록을 만든다 — DB 는 읽기만 한다.
 *   npx tsx scripts/qa/arcade-bank-codes.ts          → src/lib/math-arcade/bankDrillCodes.ts 를 새로 쓴다
 * 화면이 단원마다 수천 줄을 훑지 않게 목록을 미리 고른다. 문항류마다 셋(묻기 · 다시 묻기 · 다음 판), 단원마다 문항류 서른까지.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { bankDrillItem } from "../../src/lib/math-arcade/bankDrill";
import { engineProblemWhere } from "../../src/lib/problem/provenance";

const PER_FAMILY = 3;
const FAMILIES = 30;
const order = (text: string) =>
  createHash("sha256").update(text).digest("hex").slice(0, 12);

async function main() {
  const db = new PrismaClient();
  const units = await db.unit.findMany({
    where: { grade: { in: ["중1", "중2", "중3"] } },
    orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
  });
  const chapters = new Map<string, string[]>();
  for (const unit of units) {
    const key = `${unit.grade}::${unit.chapter}`;
    chapters.set(key, [...(chapters.get(key) ?? []), unit.id]);
  }
  const lines: string[] = [];
  for (const [key, ids] of chapters) {
    const rows = await db.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
        return tx.problem.findMany({
          where: {
            ...engineProblemWhere,
            unitId: { in: ids },
            reviewStatus: "approved",
            directUseAllowed: true,
            pool: "shared",
            actualFormat: "short_answer",
            difficulty: { in: ["연산", "기본", "응용"] },
          },
          select: {
            problemCode: true,
            familyKey: true,
            difficulty: true,
            actualFormat: true,
            content: true,
            answer: true,
            solution: true,
            figureSvg: true,
            figureUrls: true,
          },
        });
      },
      { timeout: 60_000 },
    );
    // 주제 → 문항류 → 문항. 답이 같은 문항은 한 무리에서 하나만 — 다시 물을 때 앞의 답을 베낄 수 없게
    const topics = new Map<string, Map<string, Map<string, string>>>();
    for (const row of rows.sort((a, b) =>
      order(a.problemCode) < order(b.problemCode) ? -1 : 1,
    )) {
      const item = bankDrillItem(row);
      if (!item) continue;
      const families = topics.get(item.label) ?? new Map();
      topics.set(item.label, families);
      const answers = families.get(item.kind) ?? new Map();
      families.set(item.kind, answers);
      if (answers.size < PER_FAMILY && !answers.has(item.correct))
        answers.set(item.correct, row.problemCode);
    }
    const queues = [...topics.values()].map((families) =>
      [...families.values()].filter((answers) => answers.size >= 2),
    );
    const picked: string[][] = [];
    for (let turn = 0; picked.length < FAMILIES; turn++) {
      const layer = queues.flatMap((queue) =>
        queue[turn] ? [queue[turn]] : [],
      );
      if (!layer.length) break;
      for (const answers of layer.slice(0, FAMILIES - picked.length))
        picked.push([...answers.values()]);
    }
    console.log(key, "문항류", picked.length, "문항", picked.flat().length);
    lines.push(
      `  ${JSON.stringify(key)}:\n    ${JSON.stringify(picked.flat().join(" "))},`,
    );
  }
  await db.$disconnect();
  writeFileSync(
    new URL("../../src/lib/math-arcade/bankDrillCodes.ts", import.meta.url),
    `/** \`scripts/qa/arcade-bank-codes.ts\` 가 쓴다 — 손으로 고치지 않는다. 단원마다 문제은행 문항 코드. */
export const BANK_DRILL_CODES: Readonly<Record<string, string>> = {
${lines.join("\n")}
};
`,
  );
}
main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
