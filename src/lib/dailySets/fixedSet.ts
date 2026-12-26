/**
 * 반의 일일테스트를 미리 만든 시험지(진도별 고정 세트)로 — 어느 회차를 낼지 정한다(원장님 2026-12-26
 * «진도에 맞춰 자동으로 미리 생성된 일일테스트(확인테스트)시험지를 배정»).
 *
 * - 회차는 **반마다** 고른다: 그 반이 **오늘 전에** 낸 시험지에 이미 쓴 회차를 빼고 가장 앞 회차.
 *   오늘 낸 것은 세지 않는다 — 그래야 한 아침에 같은 반 학생 모두가 같은 회차(같은 시험지)를 받는다.
 * - 넷을 다 썼으면 가장 적게 쓴 회차(같으면 앞 회차)로 돌아간다.
 * - 그 차시에 세트가 없으면 null — 부르는 쪽이 예전처럼 뽑는다.
 */
import type { Prisma, PrismaClient } from "@prisma/client";

type Reader = PrismaClient | Prisma.TransactionClient;

export interface FixedSetChoice {
  setId: string;
  round: number;
  /** 자리 차례(난이도 1~5) */
  problemIds: string[];
}

export function chooseRound(
  rounds: readonly number[],
  usedCount: ReadonlyMap<number, number>,
): number | null {
  if (!rounds.length) return null;
  const sorted = [...rounds].sort((a, b) => a - b);
  const fresh = sorted.find((r) => !usedCount.get(r));
  if (fresh !== undefined) return fresh;
  return sorted.reduce((best, r) =>
    (usedCount.get(r) ?? 0) < (usedCount.get(best) ?? 0) ? r : best,
  );
}

export async function loadFixedSet(
  db: Reader,
  args: { classId: string; unitId: string; testDate: string },
): Promise<FixedSetChoice | null> {
  const sets = await db.dailyTestSet.findMany({
    where: { unitId: args.unitId },
    select: {
      id: true,
      round: true,
      items: { select: { position: true, problemId: true } },
    },
  });
  const complete = sets.filter((s) => s.items.length === 5);
  if (!complete.length) return null;
  const roundOfProblem = new Map<string, number>();
  for (const s of complete)
    for (const item of s.items) roundOfProblem.set(item.problemId, s.round);
  // 이 반이 오늘 전에 낸 시험지에 든 세트 문항 — 시험지 하나가 한 회차를 «썼다»
  const used = await db.testProblem.findMany({
    where: {
      problemId: { in: [...roundOfProblem.keys()] },
      test: {
        classId: args.classId,
        testDate: { lt: new Date(`${args.testDate}T00:00:00.000Z`) },
      },
    },
    select: { testId: true, problemId: true },
  });
  const roundsByTest = new Map<string, Set<number>>();
  for (const u of used) {
    const r = roundOfProblem.get(u.problemId)!;
    const set = roundsByTest.get(u.testId) ?? new Set<number>();
    set.add(r);
    roundsByTest.set(u.testId, set);
  }
  const usedCount = new Map<number, number>();
  for (const rounds of roundsByTest.values())
    for (const r of rounds) usedCount.set(r, (usedCount.get(r) ?? 0) + 1);
  const round = chooseRound(
    complete.map((s) => s.round),
    usedCount,
  );
  const chosen = complete.find((s) => s.round === round)!;
  return {
    setId: chosen.id,
    round: chosen.round,
    problemIds: [...chosen.items]
      .sort((a, b) => a.position - b.position)
      .map((i) => i.problemId),
  };
}
