/**
 * 공통수학1의 기존 자체 엔진 유형을 표본 생성하여 새 범위 규칙과 지면 정책에 대어 본다.
 * 걸린 것이 없다는 말이 승인은 아니다. DB 와 네트워크를 쓰지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-reasoning/scan-legacy.ts <나갈 파일>
 */
import { writeFileSync } from "node:fs";
import { generateHighProblem, registeredHighTypes } from "@/lib/high/generate";
import { highReasoningAuthors } from "@/lib/examStudy/families/reasoning/high";
import { HIGH_LESSONS } from "@/lib/examStudy/families/reasoning/high/curriculum";
import { checkReasoningScope } from "@/lib/examStudy/families/reasoning/gradeScope";

const base = highReasoningAuthors[0];
const lessons = new Map(HIGH_LESSONS.map((l) => [l.section, l]));
const shape = (text: string) =>
  text.replace(/\$[^$]*\$/g, "□").replace(/\s+/g, " ");

const report = registeredHighTypes()
  .filter((e) => e.key.startsWith("공통수학1|"))
  .map((entry) => {
    const found = new Map<string, string>();
    const note = (kind: string, sample: string) => {
      if (!found.has(kind)) found.set(kind, sample.slice(0, 160));
    };
    const shapes = new Set<string>();
    const prompts = new Set<string>();
    const answers = new Set<string>();
    const sections = new Set<string>();
    let shortSolutions = 0;
    const total = 40;
    for (let i = 0; i < total; i++) {
      const p = generateHighProblem(entry.key, i < 20 ? 20261222 : 1, i % 20);
      const text = [p.content, p.answer, p.solution].join("\n");
      sections.add(p.unitSection);
      prompts.add(p.content);
      shapes.add(shape(p.content));
      answers.add(p.answer);
      if (p.solution.split("\n").filter((s) => s.trim()).length < 3)
        shortSolutions++;
      try {
        checkReasoningScope(
          { ...base, title: "" },
          {
            ...base.cases[0],
            content: text,
            answer: "",
            steps: [],
            methods: [] as never,
          },
          "",
        );
      } catch (e) {
        note((e as Error).message.split("· ").slice(1).join("· "), p.content);
      }
      for (const [, body] of text.matchAll(
        /\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g,
      )) {
        const rows = body.split("\\\\");
        if (rows.length > 2 || rows.some((r) => r.split("&").length > 2))
          note("행이나 열이 3 이상인 행렬", p.content);
      }
      if (/\[\s*x\s*\]|가우스/.test(text)) note("가우스 기호", p.content);
    }
    const [section] = sections;
    return {
      key: entry.key,
      lesson: lessons.get(section)?.code ?? null,
      section,
      scope: lessons.get(section)?.scope ?? null,
      prompts: prompts.size,
      promptShapes: shapes.size,
      answers: answers.size,
      shortSolutions,
      findings: Object.fromEntries(found),
    };
  });
writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + "\n");
const flagged = report.filter((r) => Object.keys(r.findings).length);
console.log(
  `유형 ${report.length}, 차시를 못 찾은 유형 ${report.filter((r) => !r.lesson).length}, 걸린 유형 ${flagged.length}, 정밀검토 차시 유형 ${report.filter((r) => r.scope === "review").length}`,
);
console.log(
  `발문 뼈대가 하나뿐인 유형 ${report.filter((r) => r.promptShapes === 1).length}, 40회 가운데 서로 다른 발문 20개 미만 ${report.filter((r) => r.prompts < 20).length}`,
);
for (const r of flagged) console.log(r.key, r.lesson, r.findings);
