/**
 * 고등 원작의 모든 조건을 검토용으로 내보낸다. DB 와 네트워크를 쓰지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-reasoning/export.ts <나갈 폴더>
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  HIGH_REASONING_STUDY_FAMILIES,
  highReasoningAuthors,
} from "@/lib/examStudy/families/reasoning/high";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { highReasoningTargets } from "@/lib/examStudy/families/reasoning/high/targets";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { sha256, stableStringify } from "@/lib/examStudy/identity";

const out = process.argv[2];
if (!out) throw Error("나갈 폴더를 주세요.");
const middle = (["중1", "중2", "중3"] as const).flatMap(
  (g) => getConceptBlankCoreGradeBank(g).concepts,
);
const conceptName = (id: string) => {
  const term = [...HIGH_CONCEPTS, ...middle].find((c) => c.id === id)?.term;
  return term ? `${term}(${id})` : id;
};

/** 해설은 번호 없는 문단 글이다. 저장된 줄 하나를 문단 하나로 그대로 싣는다. */
function solutionParagraphs(solution: string, where: string) {
  const lines = solution.split("\n");
  for (const line of lines)
    if (
      !line.trim() ||
      /[?？]/.test(line) ||
      /^\s*(?:\(?\d+[.)]|[①-⑳]|[-*]\s|\[?\d+\s*단계|단계\s*\d)/.test(line)
    )
      throw Error(`${where} 해설에 빈 문단, 번호나 물음표가 있습니다: ${line}`);
  return lines.join("\n\n");
}

const all: object[] = [];
const pages: string[] = [
  "# 공통수학1 시범 유형 원작",
  "",
  "유형마다 풀이 갈래별로 한 문항씩 실었다. 모든 조건은 `examples.json`에 있다.",
  "수식은 `$…$` 표기이며 채점 기준은 방법마다 2점(부분 1점), 답 1점이다.",
];
for (const family of HIGH_REASONING_STUDY_FAMILIES) {
  const author = highReasoningAuthors.find((a) => a.id === family.id)!;
  const target = highReasoningTargets[family.id];
  const lesson = highLesson(target.lesson);
  if (family.paramDomain.kind !== "finite")
    throw Error("유한 조건이 아닙니다.");
  const branchOf = new Map(
    author.cases.map((c) => [stableStringify(c.parameters), c.branch]),
  );
  const items = family.paramDomain.enumerate().map((_, variant) => {
    const item = family.generate(0, variant);
    const verdict = family.verify(item);
    if (!verdict.valid) throw Error(`${family.id} ${verdict.errors}`);
    solutionParagraphs(item.solution, `${family.id} ${variant}`);
    return {
      variant,
      branch: branchOf.get(stableStringify(item.parameters))!,
      externalId: `reasoning:${sha256([family.id, item.parameters])}`,
      checks: verdict.checks,
      item,
    };
  });
  all.push({
    id: family.id,
    version: family.version,
    title: family.title,
    difficulty: author.difficulty,
    lesson: { ...lesson },
    standards: target.standards,
    concepts: target.concepts.map(conceptName),
    prerequisites: author.prerequisites!.map(conceptName),
    insight: author.insight,
    source: `src/lib/examStudy/families/reasoning/high/common1`,
    items: items.map(({ item, ...rest }) => ({
      ...rest,
      parameters: item.parameters,
      content: item.content,
      answer: item.answer,
      solution: item.solution,
      rubric: item.rubric,
    })),
  });
  pages.push(
    "",
    `## ${lesson.chapter} · ${author.difficulty} · ${family.title}`,
    "",
    `- 유형 \`${family.id}\` 판 \`${family.version}\``,
    `- 차시 ${lesson.code} ${lesson.section} · 성취기준 ${target.standards.join(", ")}`,
    `- 핵심 개념 ${target.concepts.map(conceptName).join(", ")}`,
    `- 선수 개념 ${author.prerequisites!.map(conceptName).join(", ")}`,
    `- 난이도 근거 ${author.insight}`,
    `- 조건 ${items.length}개, 갈래 ${[...Map.groupBy(items, (i) => i.branch)].map(([b, l]) => `${b} ${l.length}`).join(" · ")}`,
  );
  for (const [branch, [first]] of Map.groupBy(items, (i) => i.branch)) {
    const { item, variant } = first;
    const { rubric } = item;
    if (rubric?.revision !== 2) throw Error("채점 기준 판 오류");
    pages.push(
      "",
      `### ${branch} (조건 번호 ${variant})`,
      "",
      `**발문** ${item.content}`,
      "",
      `**정답** ${item.answer}`,
      "",
      "**해설**",
      "",
      solutionParagraphs(item.solution, `${family.id} ${variant}`),
      "",
      `**채점 기준** 총 ${rubric.totalPoints}점`,
      "",
      ...rubric.criteria.flatMap((c) =>
        c.role === "answer"
          ? [`- 답 ${c.points}점 ${c.expected}`]
          : [
              `- ${c.points}점 ${c.scoring.full}`,
              ...c.scoring.partial.map(
                (p) => `  - 부분 ${p.points}점 ${p.condition}`,
              ),
              `  - 다른 풀이 ${c.alternatives.join(" ")}`,
              `  - 잦은 오류 ${c.errors.join(" ")}`,
            ],
      ),
    );
  }
}
writeFileSync(join(out, "examples.json"), JSON.stringify(all, null, 2) + "\n");
writeFileSync(join(out, "원작-발문-해설-루브릭.md"), pages.join("\n") + "\n");
console.log(
  `유형 ${all.length}, 조건 ${all.flatMap((f) => (f as { items: unknown[] }).items).length}`,
);
