import "server-only";
import { randomInt } from "node:crypto";
import type { MathStudyDay } from "@/contracts/mathStudyHomework.contract";
import { getConceptBlankGradeBank } from "@/lib/concept-blank/bank/runtime";
import { buildArcadeBankPool } from "@/lib/math-arcade/bankDrillPool";
import { arcadeBoardDeck } from "@/lib/math-arcade/boardCards";
import { buildArcadeCalcPool } from "@/lib/math-arcade/calcStandard";
import { buildArcadeDrillPool } from "@/lib/math-arcade/drillStandard";
import { buildArcadePool } from "@/lib/math-arcade/pool";
import { loadStudentArcade } from "@/lib/math-arcade/studentArcade";

/**
 * 과제 모드의 학습실 재료 — 그날 과제의 단원으로 고정한다(`/learn/arcade?homework=&date=`).
 *
 * 학생이 고를 수 있는 단원(중1 ~ 제 학년)이면 자유 연습과 같은 길(`loadStudentArcade` — 다시 볼 유형 · 길잡이까지)을 탄다.
 * 아니면(교사가 초등 · 윗학년 단원을 냈다) 그 단원의 재료를 여기서 바로 짓는다 — 개발 화면 `/dev/math-arcade` 와 같은 재료다.
 * 읽기뿐이다.
 */
export async function loadHomeworkArcade(
  studentId: string,
  now: Date,
  day: MathStudyDay,
) {
  const chapterKey = day.chapterKey;
  const own = await loadStudentArcade(studentId, now, chapterKey).catch(
    () => null,
  );
  if (own?.pool.chapterKey === chapterKey) return own;
  const grade = chapterKey.split("::")[0]!;
  const seed = randomInt(0x7fff_ffff);
  const board = arcadeBoardDeck(chapterKey);
  // «유형 계산»은 중등부터 — 초등 답 꼴(대분수 · 나머지)은 아직 판정하지 않는다(개발 화면과 같은 규칙)
  const bankPool = grade.startsWith("중")
    ? await buildArcadeBankPool(chapterKey).catch(() => [])
    : [];
  return {
    chapters: [],
    // 길잡이는 학습 기록(`student_srs_state`)에서 읽는데, 이 길은 그 기록에 닿지 않는다 — 길잡이 없이 선다
    guide: null,
    pool: buildArcadePool(getConceptBlankGradeBank(grade), chapterKey),
    calcPool: buildArcadeCalcPool(chapterKey),
    drillPool: grade.startsWith("중")
      ? [...buildArcadeDrillPool(chapterKey, seed), ...bankPool]
      : [],
    boardCards: board.cards,
    boardLead: board.lead,
    weakKinds: {},
    seed,
  };
}
