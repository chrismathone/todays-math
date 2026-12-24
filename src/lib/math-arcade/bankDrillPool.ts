import "server-only";
import { db } from "@/lib/db";
import { engineProblemWhere } from "@/lib/problem/provenance";
import { bankDrillItem } from "./bankDrill";
import { BANK_DRILL_CODES } from "./bankDrillCodes";
import type { DrillItem } from "./drill";

/**
 * 그 단원의 문제은행 문항 — 미리 고른 코드(`bankDrillCodes.ts`)만 읽는다. 단원 전체를 훑지 않는다.
 * 그 뒤에 잠기거나 검수에서 내려간 문항은 여기서 빠진다. DB 를 못 읽으면 빈 목록 — 연산 유형만으로 한 판이 선다.
 */
export async function buildArcadeBankPool(
  chapterKey: string,
): Promise<DrillItem[]> {
  const codes = BANK_DRILL_CODES[chapterKey]?.split(" ") ?? [];
  if (!codes.length) return [];
  try {
    const rows = await db.problem.findMany({
      where: {
        ...engineProblemWhere,
        problemCode: { in: codes },
        reviewStatus: "approved",
        directUseAllowed: true,
        pool: "shared",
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
    return rows.flatMap((row) => bankDrillItem(row) ?? []);
  } catch (error) {
    console.error("[math-arcade] 문제은행 문항을 읽지 못함", error);
    return [];
  }
}
