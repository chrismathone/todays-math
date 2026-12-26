/**
 * 한 유형의 후보마다 고르지 못한 까닭을 보인다(앞 유형은 차시의 차례대로 먼저 고른다) — 닫은 목록에서 문항이 빠질 때 쓴다.
 * 쓰기: npx tsx --conditions=react-server scripts/qa/high-items/picked-why.ts <과목> <차시> <유형 키>
 */
import { courseLessonSpecs } from "@/lib/examStudy/families/high/course";
import { passes } from "@/lib/examStudy/families/high/index";
import {
  lookAt,
  pickMore,
  sameKeys,
  Taken,
} from "@/lib/examStudy/families/high/more";

const [course, lesson, key] = process.argv.slice(2);
const own = courseLessonSpecs(course!).find((l) => l.lesson === lesson);
if (!own) throw Error(`없는 차시: ${lesson}`);
const taken = new Taken();
const places = new Map<string, number>();
const lessonSame = new Set<string>();
const owner = new Map<string, string>();
for (const s of own.specs) {
  if (s.key === key) {
    for (const args of s.more!.each()) {
      const list = [...(args as readonly unknown[])];
      const why: string[] = [];
      const t = s.more!.test?.(...(list as never[]));
      if (t) why.push(`test: ${t}`);
      const look = lookAt(s, list);
      if (!look) why.push("만들 수 없음");
      else if (taken.has(look)) why.push("겹침(Taken)");
      for (const k of sameKeys(s, list))
        if (lessonSame.has(k)) why.push(`같은 수 ${k} ← ${owner.get(k)}`);
      if (!passes(lesson!, s, list)) why.push("passes 실패");
      console.log(JSON.stringify(list), why.join(" · ") || "통과");
    }
    break;
  }
  const args = pickMore(
    s,
    [],
    taken,
    (a) => passes(lesson!, s, a),
    places,
    undefined,
    lessonSame,
    true,
  );
  for (const a of args)
    for (const k of sameKeys(s, a))
      owner.set(k, `${s.key} ${JSON.stringify(a)}`);
}
