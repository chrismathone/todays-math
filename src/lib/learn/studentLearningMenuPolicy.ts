import type { StudentOptionalMenu } from "@/contracts/studentLearningMenus.contract";
import { ENGLISH_STUDENT_HOME } from "@/lib/englishStudentHome";

/** Optional-module paths only; exploration, authentication and shared assets keep their existing gates. */
export function studentOptionalMenuForPath(
  path: string,
): StudentOptionalMenu | null {
  const under = (base: string) => path === base || path.startsWith(`${base}/`);
  if (
    under("/learn/lectures") ||
    under("/learn/watch") ||
    under("/api/learn/lectures") ||
    under("/api/learn/watch")
  )
    return "lectures";
  if (under("/q") || under("/learn/textbook") || under("/api/learn/textbook"))
    return "textbook";
  if (
    under("/learn/english-listening") ||
    under("/api/english/learn/listening") ||
    // 영어 홈(2026-12-24) — 받은 듣기 · 지문 과제를 한눈에. 같은 메뉴 값이다
    under(ENGLISH_STUDENT_HOME) ||
    // 지문 과제(2026-12-23) — 학생 메뉴 값은 그대로 `english-listening` 이다(저장 꼴이 엄격해 새 값은 옛 배포판이 못 읽는다)
    under("/learn/english-reading") ||
    under("/api/english/learn/reading")
  )
    return "english-listening";
  return null;
}

export function studentOptionalMenuAllowed(
  enabled: readonly StudentOptionalMenu[],
  path: string,
): boolean {
  const menu = studentOptionalMenuForPath(path);
  return menu === null || enabled.includes(menu);
}
