/**
 * 한 차시에서 유형마다 고른 조건(args)을 차례대로 보인다 — 검토를 지난 조건으로 유형을 닫을 때(`each`를 그 목록으로) 쓴다.
 * 쓰기: npx tsx --conditions=react-server scripts/qa/high-items/picked-args.ts <과목> <차시> [유형 키 조각] [keys]
 * `keys` 를 주면 조건 대신 고른 문항의 «같은 수» 열쇠를 보인다(바꿀 조건이 차시의 다른 문항과 겹치는지 미리 본다).
 */
import { courseLessonSpecs } from "@/lib/examStudy/families/high/course";
import { passes } from "@/lib/examStudy/families/high/index";
import { pickMore, sameKeys, Taken } from "@/lib/examStudy/families/high/more";

const [course, lesson, only, mode] = process.argv.slice(2);
const own = courseLessonSpecs(course!).find((l) => l.lesson === lesson);
if (!own) throw Error(`없는 차시: ${lesson}`);
const taken = new Taken();
const places = new Map<string, number>();
const lessonSame = new Set<string>();
for (const s of own.specs) {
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
  if (only && !s.key.includes(only)) continue;
  console.log(`# ${s.key}`);
  for (const a of args)
    console.log(
      mode === "keys" ? sameKeys(s, a).join(" ") : `  ${JSON.stringify(a)},`,
    );
}
