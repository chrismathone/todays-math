/**
 * 채점 기준의 부분 점수 칸 하나에 «점수를 주지 않는다»가 함께 든 곳을 찾는다(첫 검토 HC20111 fix-111a 2).
 * 부분 점수 칸은 점수를 일부 주는 조건이라, 같은 칸에 «주지 않는다»가 있으면 채점자가 둘 중 무엇을 따를지 모른다.
 * 0점인 경우는 실수(errors) 칸에 따로 적는다.
 *
 * 쓰기: npx tsx --conditions=react-server scripts/qa/high-items/rubricMixed.ts <과목> [차시…]
 */
import { highLessonFamilies } from "@/lib/examStudy/families/high/course";
import { authoredLessons, made } from "./courseChecks";

const NONE = /점수를 주지 않는다/;

/** 한 차시의 문항에서 부분 점수 칸에 «주지 않는다»가 든 곳 — `문항 ID: 칸의 글`. */
export function mixedPartials(course: string, lesson: string): string[] {
  const out: string[] = [];
  for (const { f, items } of made(highLessonFamilies(course, lesson)))
    for (const [i, d] of items.entries()) {
      const rubric = d.rubric as
        | { criteria?: { scoring?: { partial?: { condition: string }[] } }[] }
        | undefined;
      for (const c of rubric?.criteria ?? [])
        for (const p of c.scoring?.partial ?? [])
          if (NONE.test(p.condition))
            out.push(`${f.id}#${i + 1}: ${p.condition}`);
    }
  return out;
}

if (process.argv[1]?.endsWith("rubricMixed.ts")) {
  const [course, ...lessons] = process.argv.slice(2);
  for (const lesson of lessons.length ? lessons : authoredLessons(course!)) {
    const hits = mixedPartials(course!, lesson);
    console.log(`${lesson} ${hits.length}`);
    for (const h of hits) console.log(`  ${h}`);
  }
}
