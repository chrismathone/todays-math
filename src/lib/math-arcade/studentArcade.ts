import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { arcadeRoundItemSchema } from "@/contracts/mathArcade.contract";
import { getConceptBlankGradeBank } from "@/lib/concept-blank/bank/runtime";
import { db } from "@/lib/db";
import { fadingConceptMap } from "@/lib/fading/catalog";
import { serverFadingDailyPlan } from "@/lib/fading/explorerDailyServer";
import { fadingQuotaForStudent } from "@/lib/fading/quotaServer";
import { kstDateOf } from "@/lib/kstDate";
import {
  expeditionLearning,
  initialOwnedExplorer,
} from "@/lib/math-explorers/expedition";
import { loadCourseStudent } from "@/lib/math-srs/courseServer";
import { withDefaultCoursePlan } from "@/lib/math-srs/defaultCoursePlan";
import type { StoredSrsState } from "@/lib/math-srs/serverState";
import { readSrsState } from "@/lib/math-srs/serverStore";
import { buildArcadeBankPool } from "./bankDrillPool";
import { arcadeBoardDeck, arcadeChapterOfUnit } from "./boardCards";
import { buildArcadeCalcPool } from "./calcStandard";
import { buildArcadeDrillPool } from "./drillStandard";
import { arcadeChapters, buildArcadePool } from "./pool";
import { arcadeWeakOf } from "./roundRecord";
import { arcadeGradeOf, arcadeTodayOf } from "./today";
import type { WeakKinds } from "./weak";

/** 다시 볼 유형을 세는 데 읽는 그 단원의 최근 판 수. */
const WEAK_ROUNDS = 60;

/** 학생이 고를 수 있는 대단원 — 중1 부터 제 학년까지. 중등이 아니면 빈 목록(오락실을 열지 않는다). */
export function studentArcadeChapters(
  state: StoredSrsState,
  studentId: string,
  classGrade: string | null | undefined,
  now: Date,
) {
  const { profile } = initialOwnedExplorer(state, studentId, now);
  const grade = arcadeGradeOf(
    classGrade,
    profile.definitions?.courseGrade ?? profile.grade,
  );
  if (!grade) return [];
  return arcadeChapters().filter(
    (each) => each.grade.startsWith("중") && Number(each.grade[1]) <= grade,
  );
}

/** 놀 대단원 — 고른 것 → 탐험이 지금 배우는 단원 → 지난번에 논 단원 → 제 학년의 첫 단원. 고를 수 없는 단원은 건너뛴다. */
export function pickStudentChapter(
  chapters: ReturnType<typeof studentArcadeChapters>,
  wanted: readonly (string | null | undefined)[],
): string | null {
  const keys = new Set(
    chapters.flatMap((each) => each.chapters.map((chapter) => chapter.key)),
  );
  return (
    wanted.find((key): key is string => !!key && keys.has(key)) ??
    chapters.at(-1)?.chapters[0]?.key ??
    null
  );
}

/** 지난번에 논 단원 — 한 줄도 없거나 못 읽으면 null. */
async function lastScope(studentId: string): Promise<string | null> {
  const row = await db.mathArcadeRound
    .findFirst({
      where: { studentId, scope: { contains: "::" } },
      orderBy: { playedAt: "desc" },
      select: { scope: true },
    })
    .catch(() => null);
  return row?.scope ?? null;
}

/** 계정에 남은 판에서 센 그 단원의 다시 볼 유형. 못 읽으면 비운다 — 한 판은 그대로 선다. */
async function readWeak(
  studentId: string,
  chapterKey: string,
): Promise<WeakKinds> {
  try {
    const rows = await db.mathArcadeRound.findMany({
      where: {
        studentId,
        scope: chapterKey,
        game: { in: ["drill", "example"] },
      },
      orderBy: { playedAt: "desc" },
      take: WEAK_ROUNDS,
      select: { game: true, scope: true, items: true },
    });
    const rounds = rows.reverse().map(({ game, scope, items }) => ({
      game,
      scope,
      items: z.array(arcadeRoundItemSchema).catch([]).parse(items),
    }));
    return Object.fromEntries(
      arcadeWeakOf(rounds).map(({ kind, level }) => [kind, level]),
    );
  } catch (error) {
    console.error("[math-arcade] 다시 볼 유형을 읽지 못함", error);
    return {};
  }
}

/**
 * 학생의 오락실 화면 하나치 재료 — 읽기뿐이다. 살아 있는 계정이 아니거나 중등 과정이 아니면 null.
 * 열리는 때는 «오늘 할 일» 계획이 정한다(`handleFadingDailyRequest` 와 같은 입력).
 */
export async function loadStudentArcade(
  studentId: string,
  now: Date,
  picked?: string,
) {
  const student = await loadCourseStudent(studentId);
  if (!student?.studentAccount || student.studentAccount.disabledAt)
    return null;
  const [saved, quota, last] = await Promise.all([
    readSrsState(student.id),
    fadingQuotaForStudent(student.id, kstDateOf(now)),
    lastScope(student.id),
  ]);
  const state = withDefaultCoursePlan(saved.state, student.class.grade, now);
  const chapters = studentArcadeChapters(
    state,
    student.id,
    student.class.grade,
    now,
  );
  const chapterKey = pickStudentChapter(chapters, [
    picked,
    arcadeChapterOfUnit(expeditionLearning(state, student.id, now).unitId),
    last,
  ]);
  if (!chapterKey) return null;
  const plan = serverFadingDailyPlan({
    state,
    studentId: student.id,
    now,
    concepts: fadingConceptMap(),
    quota,
  });
  const seed = randomInt(0x7fff_ffff);
  const board = arcadeBoardDeck(chapterKey);
  const [bankPool, weakKinds] = await Promise.all([
    buildArcadeBankPool(chapterKey),
    readWeak(student.id, chapterKey),
  ]);
  return {
    chapters,
    today: arcadeTodayOf(plan.status),
    guide: saved.state.guide?.id ?? null,
    pool: buildArcadePool(
      getConceptBlankGradeBank(chapterKey.split("::")[0]!),
      chapterKey,
    ),
    calcPool: buildArcadeCalcPool(chapterKey),
    drillPool: [...buildArcadeDrillPool(chapterKey, seed), ...bankPool],
    boardCards: board.cards,
    boardLead: board.lead,
    weakKinds,
    seed,
  };
}
