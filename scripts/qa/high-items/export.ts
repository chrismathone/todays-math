/**
 * 고등 원작을 검토용으로 내보낸다. DB 와 네트워크를 쓰지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/export.ts <나갈 폴더> [차시코드 머리…]
 *
 * coverage.json   차시 × 난이도 × 형식의 유형, 전략, 갈래, 문항 수와 부족 수
 * items.json      모든 문항의 발문, 정답, 해설, 채점 기준, 오답의 까닭, 메타데이터
 * duplicates.json 새 문항끼리와 기존 엔진 문항과의 겹침
 * 샘플/<차시>.md   차시마다 모든 문항
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { HIGH_REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning/high";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { stableStringify } from "@/lib/examStudy/identity";
import { generateHighProblem, registeredHighTypes } from "@/lib/high/generate";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { stemWithFigure } from "@/lib/examStudy/families/high/figureKey";
import { renamed as skeleton, textKey } from "./shape";

const [out, ...heads] = process.argv.slice(2);
if (!out) throw Error("나갈 폴더를 주세요.");
/** 조합마다의 1차 재고 목표와 최종 구조 목표 */
const [ITEM_GOAL, STRUCTURE_GOAL] = [10, 3];
const LEGACY_SAMPLES = 40;

const names = new Map(
  [
    ...HIGH_CONCEPTS,
    ...(["중1", "중2", "중3"] as const).flatMap(
      (g) => getConceptBlankCoreGradeBank(g).concepts,
    ),
  ].map((c) => [c.id, c.term]),
);
const name = (id: string) => {
  const term = names.get(id);
  if (!term) throw Error(`없는 개념 ${id}`);
  return { id, term };
};
const families = highItemFamilies().filter(
  (f) => !heads.length || heads.some((h) => f.high.lesson.startsWith(h)),
);
type Item = {
  lesson: string;
  family: string;
  difficulty: string;
  format: string;
  variant: number;
  branch: string;
  content: string;
  answer: string;
  solution: string;
  rubric: unknown;
  distractors: readonly string[];
};
const items: Item[] = [];
/** 문항의 그림 스펙 — 겹침 셈에만 쓴다(내보내는 칸에는 넣지 않는다 · 출력이 전과 같다). */
const figureOf = new WeakMap<
  Item,
  { figure: unknown; choices?: readonly unknown[] }
>();
const types = families.map((f) => {
  const s = f.high.spec;
  const size = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
  const mine = Array.from({ length: size }, (_, variant) => {
    const d = f.generate(0, variant);
    const verdict = verifyDraft(f, d);
    if (!verdict.valid) throw Error(`${f.id} ${verdict.errors.join(" / ")}`);
    const note = f.high.notes.get(stableStringify(d.parameters))!;
    const item: Item = {
      lesson: f.high.lesson,
      family: f.id,
      difficulty: s.difficulty,
      format: s.format,
      variant,
      branch: note.branch,
      content: d.content,
      answer: d.answer,
      solution: d.solution,
      rubric: d.rubric ?? null,
      distractors: note.distractors,
    };
    if (d.figureSpec || d.choiceFigureSpecs)
      figureOf.set(item, {
        figure: d.figureSpec,
        choices: d.choiceFigureSpecs,
      });
    return item;
  });
  items.push(...mine);
  return {
    id: f.id,
    version: f.version,
    lesson: f.high.lesson,
    title: s.title,
    difficulty: s.difficulty,
    format: s.format,
    ability: s.ability,
    plan: s.plan,
    difficultyBasis: s.why,
    standards: f.high.standards,
    concepts: f.high.concepts.map(name),
    prerequisites: s.pre.map(name),
    branches: [...new Set(mine.map((i) => i.branch))],
    items: mine.length,
    skeletons: new Set(mine.map((i) => skeleton(i.content))).size,
    answers: new Set(
      mine.map((i) =>
        i.format === "객관식"
          ? parseProblemContent(i.content).choices["①②③④⑤".indexOf(i.answer)]
          : i.answer,
      ),
    ).size,
  };
});

/* 차시 × 난이도 × 형식 */
const DIFFICULTIES = ["기본", "응용", "심화하", "심화중", "심화상"];
const FORMATS = ["객관식", "단답형", "서술형"];
const lessons = [...new Set(types.map((t) => t.lesson))];
const cells = lessons.flatMap((lesson) =>
  DIFFICULTIES.flatMap((difficulty) =>
    FORMATS.map((format) => {
      const ts = types.filter(
        (t) =>
          t.lesson === lesson &&
          t.difficulty === difficulty &&
          t.format === format,
      );
      const total = ts.reduce((n, t) => n + t.items, 0);
      return {
        lesson,
        section: highLesson(lesson).section,
        difficulty,
        format,
        structures: ts.length,
        plans: new Set(ts.map((t) => t.plan)).size,
        branches: ts.reduce((n, t) => n + t.branches.length, 0),
        items: total,
        numericVariants: total - ts.length,
        itemShortage: Math.max(0, ITEM_GOAL - total),
        structureShortage: Math.max(0, STRUCTURE_GOAL - ts.length),
        families: ts.map((t) => t.id),
      };
    }),
  ),
);
const count = <T>(list: readonly T[], key: (v: T) => string) =>
  Object.fromEntries(
    [
      ...list.reduce(
        (m, v) => m.set(key(v), (m.get(key(v)) ?? 0) + 1),
        new Map<string, number>(),
      ),
    ].sort(([a], [b]) => (a < b ? -1 : 1)),
  );
const sum = (pick: (c: (typeof cells)[number]) => number) =>
  cells.reduce((n, c) => n + pick(c), 0);
const summary = {
  lessons: lessons.length,
  cells: cells.length,
  structures: types.length,
  plans: new Set(types.map((t) => t.plan)).size,
  branches: sum((c) => c.branches),
  /** 유한한 조건 목록이라 다시 만들어도 이 수를 넘지 않는다. */
  reproducibleItems: items.length,
  numericVariants: items.length - types.length,
  cellsBelowItemGoal: cells.filter((c) => c.itemShortage).length,
  cellsBelowStructureGoal: cells.filter((c) => c.structureShortage).length,
  structuresToFinalGoal: sum((c) => c.structureShortage),
  byDifficulty: count(items, (i) => i.difficulty),
  byFormat: count(items, (i) => i.format),
  structuresByAbility: count(types, (t) => t.ability),
  mcqAnswerPlaces: count(
    items.filter((i) => i.format === "객관식"),
    (i) => i.answer,
  ),
  familiesWithOneAnswer: types.filter((t) => t.answers === 1).map((t) => t.id),
};

/* 겹침 */
const byText = new Map<string, string[]>();
const bySkeleton = new Map<string, Set<string>>();
for (const i of items) {
  // 같은 발문이라도 그림의 내용이 다르면 다른 문항이다(family.ts 의 중복 검사와 같은 열쇠). 뼈대는 그대로 글만 본다.
  const fig = figureOf.get(i);
  const text = stemWithFigure(textKey(i.content), fig?.figure, fig?.choices);
  byText.set(text, [...(byText.get(text) ?? []), `${i.family}#${i.variant}`]);
  const k = skeleton(i.content);
  bySkeleton.set(k, (bySkeleton.get(k) ?? new Set()).add(i.family));
}
const prior: { source: string; content: string; figure?: unknown }[] = [];
for (const t of registeredHighTypes())
  if (t.key.startsWith("공통수학1|"))
    for (let v = 0; v < LEGACY_SAMPLES; v++) {
      const p = generateHighProblem(t.key, v < 20 ? 20261222 : 1, v % 20);
      prior.push({ source: t.key, content: p.content, figure: p.figureSpec });
    }
for (const f of HIGH_REASONING_STUDY_FAMILIES)
  if (f.paramDomain.kind === "finite")
    for (let v = 0; v < f.paramDomain.size; v++) {
      const d = f.generate(0, v);
      prior.push({ source: f.id, content: d.content, figure: d.figureSpec });
    }
const priorText = new Map<string, Set<string>>();
const priorSkeleton = new Map<string, Set<string>>();
for (const p of prior) {
  const text = stemWithFigure(textKey(p.content), p.figure);
  priorText.set(text, (priorText.get(text) ?? new Set()).add(p.source));
  const k = skeleton(p.content);
  priorSkeleton.set(k, (priorSkeleton.get(k) ?? new Set()).add(p.source));
}
const duplicates = {
  priorSources: new Set(prior.map((p) => p.source)).size,
  priorSamples: prior.length,
  sameTextWithin: [...byText].filter(([, v]) => v.length > 1),
  sameTextAsPrior: [...byText]
    .filter(([k]) => priorText.has(k))
    .map(([k, v]) => ({ text: k, items: v, prior: [...priorText.get(k)!] })),
  sameSkeletonAcrossFamilies: [...bySkeleton]
    .filter(([, v]) => v.size > 1)
    .map(([k, v]) => ({ skeleton: k, families: [...v] })),
  sameSkeletonAsPrior: [...bySkeleton]
    .filter(([k]) => priorSkeleton.has(k))
    .map(([k, v]) => ({
      skeleton: k,
      families: [...v],
      prior: [...priorSkeleton.get(k)!],
    })),
};

/* 샘플 */
mkdirSync(join(out, "샘플"), { recursive: true });
for (const lesson of lessons) {
  const page = [`# ${lesson} ${highLesson(lesson).section}`, ""];
  for (const t of types.filter((v) => v.lesson === lesson)) {
    page.push(
      `## [${t.difficulty} · ${t.format}] ${t.title}`,
      "",
      `- 유형: \`${t.id}\` · 능력 영역: ${t.ability}`,
      `- 전략: ${t.plan}`,
      `- 난도 근거: ${t.difficultyBasis}`,
      `- 개념: ${t.concepts.map((c) => `${c.term}(${c.id})`).join(", ")}`,
      `- 선수 개념: ${t.prerequisites.map((c) => `${c.term}(${c.id})`).join(", ")}`,
      "",
    );
    for (const i of items.filter((v) => v.family === t.id)) {
      page.push(
        `### ${i.variant + 1}번째 조건 — ${i.branch}`,
        "",
        i.content.replace(/\n/g, "  \n"),
        "",
        `**정답** ${i.answer}`,
        "",
        i.solution.replace(/\n/g, "\n\n"),
        "",
      );
      if (i.distractors.length)
        page.push("오답의 까닭", "", ...i.distractors.map((d) => `- ${d}`), "");
      if (i.rubric)
        page.push(
          "채점 기준",
          "",
          "```json",
          JSON.stringify(i.rubric, null, 1),
          "```",
          "",
        );
    }
  }
  writeFileSync(
    join(out, "샘플", `${lesson}-${highLesson(lesson).section}.md`),
    page.join("\n"),
  );
}
const save = (file: string, value: unknown) =>
  writeFileSync(join(out, file), JSON.stringify(value, null, 1) + "\n");
save("coverage.json", { summary, cells, types });
save("items.json", items);
save("duplicates.json", duplicates);
console.log(JSON.stringify(summary, null, 1));
console.log(
  `기존 ${duplicates.priorSources}유형 ${prior.length}표본 | 새 문항끼리 같은 발문 ${duplicates.sameTextWithin.length}, 기존과 같은 발문 ${duplicates.sameTextAsPrior.length}, 유형 사이 같은 뼈대 ${duplicates.sameSkeletonAcrossFamilies.length}, 기존과 같은 뼈대 ${duplicates.sameSkeletonAsPrior.length}`,
);
