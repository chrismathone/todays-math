/**
 * 확장 판 한 유형의 후보가 왜 떨어지는지 앞의 몇 개를 보여 준다. DB를 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/expansion-why.ts <차시코드> <유형 key> [개수]
 */
import { HIGH_EXPANSIONS, HIGH_LESSON_SPECS } from "@/lib/examStudy/families/high";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import { machine, realWrong, widen } from "@/lib/examStudy/families/high/more";
import { verifyDraft } from "@/lib/examStudy/evidence";

const [lesson, key, many] = process.argv.slice(2);
const x = HIGH_EXPANSIONS.find((e) => e.lesson === lesson)!;
const base = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)!.specs.find((s) => s.key === key);
const s = base ? widen(base, x.more[key]!) : [...x.extra, ...(x.second ?? [])].find((e) => e.key === key)!;
const more = s.more!;
let shown = 0;
const tally = new Map<string, number>();
for (const args of more.each()) {
  const a = [...(args as unknown[])];
  const t = more.test?.(...(a as never[]));
  let why = t ? `test: ${t}` : "";
  if (!why) {
    try {
      const item = s.make(...(a as never[]));
      if (s.format === "객관식" && !realWrong(item)) why = `realWrong ${JSON.stringify(item.wrong?.map((w) => w[0]))}`;
      const f = createHighItemFamily(lesson, { ...s, args: [a] });
      const d = f.generate(0, 0);
      const v = verifyDraft(f, d);
      if (!why && !v.valid) why = `verify ${JSON.stringify(v).slice(0, 300)}`;
      const m = [...machine([d.content, d.answer].join("\n")), ...machine([d.solution, JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\")].join("\n"), true)];
      if (!why && m.length) why = `machine ${m.join(",")}`;
      if (!why && process.argv.includes("--ok")) console.log("ok", JSON.stringify(a), item.branch, d.answer, JSON.stringify(item.wrong?.map((w) => w[0])));
    } catch (e) {
      why = `throw ${String(e).slice(0, 200)}`;
    }
  }
  const k = why.split(" ")[0] || "ok";
  tally.set(k, (tally.get(k) ?? 0) + 1);
  if (why && shown < Number(many ?? 5)) {
    console.log(JSON.stringify(a), why);
    shown++;
  }
}
console.log(Object.fromEntries(tally));
