/**
 * 진도별 고정 일일테스트를 만든다 — 차시마다 회차 넷 × 다섯 자리(원장님 2026-12-26).
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/daily-sets/build.ts            # 드라이런(읽기만) — 차시마다 되는지 · 까닭
 *   npx tsx --conditions=react-server --env-file=.env scripts/daily-sets/build.ts --apply    # 쓰기
 *   … --grade 중1                                                                          # 학년 하나만
 *
 * 문항 풀: 출제 자격(`problemEligibleWhere`) · 우리가 만든 유형 문항(숫자만 바꾼 회차를 내려면 같은 유형이 넷 이상이어야 한다)
 * · 서술형 제외(일일테스트는 짧게). 고르는 규칙은 `src/lib/dailySets/pickSets.ts`.
 * 쓰기는 차시마다 한 거래 — 그 차시의 옛 회차를 지우고 새로 넣는다. 결과는 `.qa-artifacts/daily-sets/` 에 남긴다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { problemEligibleWhere } from "../../src/lib/problemEligibility";
import {
  DAILY_SET_BUILDER,
  pickUnitSets,
  type SetCandidate,
} from "../../src/lib/dailySets/pickSets";

const db = new PrismaClient();
/** 운영 연결이 가끔 끊긴다(P1017) — 읽기는 세 번까지 다시 한다 */
async function retry<T>(read: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await read();
    } catch (error) {
      if (i >= 2) throw error;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}
const apply = process.argv.includes("--apply");
const gradeArg = process.argv.indexOf("--grade");
const onlyGrade = gradeArg > 0 ? process.argv[gradeArg + 1] : null;

async function main() {
  const units = await db.unit.findMany({
    where: onlyGrade ? { grade: onlyGrade } : {},
    select: {
      id: true,
      grade: true,
      chapter: true,
      section: true,
      orderIndex: true,
    },
    orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
  });
  const report: {
    grade: string;
    section: string;
    ok: boolean;
    reason?: string;
  }[] = [];
  let written = 0;
  for (const unit of units) {
    const rows = await retry(() =>
      db.problem.findMany({
        where: {
          AND: [
            problemEligibleWhere(),
            // 우리가 만든 유형 문항 — 같은 유형이 숫자만 바꾼 문항으로 이어진다(교과서 · 문제집 이관본 · 홀로 문항은 뺀다)
            {
              source: "manual",
              sourceMaterialId: null,
              familyKey: { not: null },
              NOT: { familyKey: { startsWith: "solo:" } },
            },
            { unitId: unit.id, problemType: { not: "서술형" } },
          ],
        },
        select: {
          id: true,
          familyKey: true,
          difficulty: true,
          questionGroupKey: true,
          questionType: true,
        },
      }),
    );
    const candidates: SetCandidate[] = rows
      .filter((r) => r.familyKey)
      .map((r) => ({ ...r, familyKey: r.familyKey! }));
    const picked = pickUnitSets(unit.id, candidates);
    report.push({
      grade: unit.grade,
      section: unit.section,
      ok: picked.ok,
      ...(picked.ok ? {} : { reason: picked.reason }),
    });
    if (!picked.ok || !apply) continue;
    await db.$transaction(async (tx) => {
      await tx.dailyTestSet.deleteMany({ where: { unitId: unit.id } });
      for (let r = 0; r < picked.rounds.length; r++) {
        await tx.dailyTestSet.create({
          data: {
            unitId: unit.id,
            round: r + 1,
            builder: DAILY_SET_BUILDER,
            items: {
              create: picked.rounds[r].map((problemId, p) => ({
                position: p + 1,
                problemId,
              })),
            },
          },
        });
      }
    });
    written++;
  }
  const byGrade = new Map<string, { units: number; ok: number }>();
  for (const r of report) {
    const g = byGrade.get(r.grade) ?? { units: 0, ok: 0 };
    g.units++;
    if (r.ok) g.ok++;
    byGrade.set(r.grade, g);
  }
  mkdirSync(".qa-artifacts/daily-sets", { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  writeFileSync(
    `.qa-artifacts/daily-sets/${apply ? "apply" : "dry"}-${stamp}.json`,
    JSON.stringify(report, null, 2),
  );
  for (const [grade, g] of byGrade) console.log(`${grade}\t${g.ok}/${g.units}`);
  console.log(
    apply ? `차시 ${written}개에 회차 넷씩 썼다` : "드라이런 — 쓰지 않았다",
  );
}
main().finally(() => db.$disconnect());
