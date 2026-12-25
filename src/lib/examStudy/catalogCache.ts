import "server-only";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import type { ExamStudyCourse } from "@/contracts/examStudy.contract";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { loadStudyCatalog, loadStudyFamilies } from "./runtime";
import { attachStudyConcepts } from "./textbookConcepts";

async function build(course?: ExamStudyCourse) {
  return attachStudyConcepts(
    await loadStudyCatalog(course),
    (grade) => getConceptBlankCoreGradeBank(grade).concepts,
  );
}

/**
 * 유형 목록은 코드가 정한다 — 같은 배포에서는 늘 같다. 그런데 만들려면 추론 문항의 글을 전부 다시 검사해,
 * 서버가 새로 켜질 때마다 첫 화면이 11초 넘게 비어 있었다(2026-12-26). 배포 · 과목마다 한 번만 만들어 둔다.
 * 과목 없이 부르는 전체 목록은 저장 한 칸의 상한(2MB)을 넘어 그때그때 만든다.
 */
export async function examStudyCatalogFor(
  course?: ExamStudyCourse,
): ReturnType<typeof build> {
  const release = process.env.VERCEL_GIT_COMMIT_SHA;
  if (!course || !release) return build(course);
  let built = false;
  const catalog = await unstable_cache(() => {
    built = true;
    return build(course);
  }, ["exam-study-catalog", release, course])();
  // 저장된 목록으로 답했으면 이 서버에는 엔진이 아직 없다. 응답 뒤에 켜 두어 «문제 만들기»가 기다리지 않게 한다.
  if (!built) after(() => loadStudyFamilies().then(() => undefined));
  return catalog;
}
