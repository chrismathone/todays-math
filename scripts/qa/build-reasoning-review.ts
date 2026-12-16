/** Offline review. No bank, student, AI service or browser credentials. */
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { resolve } from "node:path";
import katex from "katex";
import { chooseReasoningSet } from "@/components/exam-practice/reasoningSelection";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  reasoningAuthors,
  REASONING_STUDY_FAMILIES,
} from "@/lib/examStudy/families/reasoning";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
import { stableStringify, contentDigest } from "@/lib/examStudy/identity";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";

type Term = { id: string; term: string; section: string };
type Turn = { sectionKey: string; grade: string; conceptIds: string[] };
const read = (path: string) => readFileSync(path, "utf8");
function coreTerms() {
  const terms: Record<
    string,
    { grade: string; chapter: string; section: string; term: string }
  > = {};
  for (const code of ["e3", "e4", "e5", "e6", "m1", "m2", "m3"]) {
    const turns: Turn[] = JSON.parse(
      read(`src/lib/textbook/scripts/${code}.json`),
    );
    const data: Term[] = JSON.parse(
      read(`data/concept-blank/${code}.json`),
    ).concepts;
    const ids = new Map(data.map((c) => [c.id, c]));
    for (const turn of turns)
      for (const id of turn.conceptIds) {
        const entry = ids.get(id);
        if (!entry || entry.section !== turn.sectionKey || terms[id])
          throw Error(`교재 차시 점검 ${id}`);
        terms[id] = {
          grade: turn.grade,
          chapter: entry.section.split("::")[1],
          section: entry.section.split("::")[2],
          term: entry.term,
        };
      }
  }
  return terms;
}

function checkMath(field: unknown) {
  if (typeof field === "object" && field)
    Object.values(field).forEach(checkMath);
  if (typeof field !== "string") return;
  const parts = field.split("$");
  if (parts.length % 2 !== 1 || field.includes("$$")) throw Error(field);
  for (let i = 1; i < parts.length; i += 2)
    katex.renderToString(parts[i], {
      throwOnError: true,
      strict: "error",
      trust: false,
      output: "html",
    });
}

const correctionLabel = {
  number: "숫자·단위 수식",
  particle: "조사",
  latex: "수식 역슬래시",
  angle: "각",
  point: "점 이름",
  segment: "선분",
  line: "직선",
  ray: "반직선",
  arc: "호",
  polygon: "다각형",
} as const;
async function build() {
  const destination = process.argv[2];
  if (!destination || !destination.endsWith(".html"))
    throw Error("검토본을 저장할 HTML 경로를 지정하세요.");
  const terms = coreTerms(),
    rows = [];
  checkMath(terms);
  const seen = new Set<string>();
  let numericComparisons = 0,
    withNumericComparisons = 0;
  const csv = [
    [
      "학년",
      "차시",
      "교재 개념 ID",
      "난도",
      "유형",
      "생성 번호",
      "문항 지문값",
      "후보정 위치",
      "교정 항목",
      "교정 전",
      "교정 후",
    ],
  ];
  for (const family of REASONING_STUDY_FAMILIES) {
    const { id, course: grade, title, version, paramDomain } = family;
    const author = reasoningAuthors.find((a) => a.id === id)!;
    const { section, difficulty } = author;
    const ids = conceptsOfStrategy(id);
    if (
      ids.length === 0 ||
      ids.some(
        (i) => terms[i]?.grade !== grade || terms[i]?.section !== section,
      )
    )
      throw Error(`교재 개념 확인 필요 ${id} ${ids.join(", ")}`);
    if (paramDomain.kind !== "finite") throw Error(id);
    const tasks = [];
    for (let index = 0; index < paramDomain.size; index++) {
      const item = family.generate(0, index);
      const check = verifyDraft(family, item);
      if (!check.valid || !item.rubric || item.rubric.revision !== 2)
        throw Error(`${id} ${index} ${check.errors.join(", ")}`);
      const key = contentDigest(item);
      if (seen.has(key)) throw Error(`중복된 문제 ${id} ${index}`);
      seen.add(key);
      const original = author.cases.find(
        (c) =>
          stableStringify(c.parameters) === stableStringify(item.parameters),
      )!;
      const { changes, numericLinks } = proofreadReasoningCase(
        author,
        original,
      );
      numericComparisons += numericLinks;
      if (numericLinks) withNumericComparisons++;
      const { content, solution, answer, difficultyBasis, rubric } = item;
      const problem = {
        index,
        content,
        solution,
        answer,
        basis: difficultyBasis.join(" "),
        marks: rubric.criteria,
        score: rubric.totalPoints,
      };
      checkMath(problem);
      let svg = "";
      if (item.figureSpec) {
        const result = await renderFigureSpec(item.figureSpec, {
          strict: true,
        });
        if (
          !result.ok ||
          result.droppedDimensions?.length ||
          checkStudyGrid(item.figureSpec, result.svg) === false
        )
          throw Error(`${id} ${index} 그림 오류`);
        svg = result.svg;
      }
      tasks.push({ ...problem, svg, corrections: changes.length });
      const tags = [
        grade,
        section,
        ids.join(" "),
        difficulty,
        id,
        index + 1,
        key,
      ];
      if (!changes.length) csv.push([...tags.map(String), "없음", "", "", ""]);
      for (const c of changes)
        csv.push([
          ...tags.map(String),
          c.field,
          correctionLabel[c.role],
          c.before,
          c.after,
        ]);
    }
    const start = tasks.findIndex((q) =>
      q.answer
        .replaceAll("$", "")
        .replaceAll("^{\\circ}", "°")
        .startsWith("64°, 80°, 100°"),
    );
    if (start > 0) tasks.push(...tasks.splice(0, start));
    const chapter = terms[ids[0]].chapter;
    if (ids.some((i) => terms[i].chapter !== chapter)) throw Error(id);
    rows.push({
      id,
      version,
      grade,
      chapter,
      section,
      difficulty,
      title,
      ids,
      tasks,
    });
  }
  rows.sort(
    (a, b) =>
      Number(b.id.endsWith("circle-parallel-chord")) -
        Number(a.id.endsWith("circle-parallel-chord")) ||
      b.difficulty.localeCompare(a.difficulty, "ko"),
  );
  const root = "node_modules/katex/";
  const css = read(root + "dist/katex.min.css").replace(
    /url\((fonts\/[^)]+\.woff2)\) format\("woff2"\)[^;}]*/g,
    (_, path: string) =>
      "url(data:font/woff2;base64," +
      readFileSync(root + "dist/" + path).toString("base64") +
      ") format('woff2')",
  );
  if (css.includes("url(fonts/")) throw Error("외부 글꼴 의존");
  // The offline page follows the workroom's selection order, even when
  // reviewed on a computer with no application server or internet access.
  const sets: Record<string, string[][]> = {};
  const levels = ["전체", ...REASONING_DIFFICULTIES];
  for (const grade of new Set(rows.map((f) => f.grade))) {
    const all = rows.filter((f) => f.grade === grade);
    for (const level of levels) {
      const eligible = all.filter(
        (f) => level === "전체" || level === f.difficulty,
      );
      const scopeKeys = (f: (typeof eligible)[number]) => [
        "",
        ...f.ids,
        `chapter:${f.chapter}`,
        `lesson:${f.chapter}::${f.section}`,
      ];
      for (const scope of new Set(eligible.flatMap(scopeKeys))) {
        const group = eligible
          .filter((f) => scopeKeys(f).includes(scope))
          .map((f) => ({
            id: f.id,
            concepts: f.ids.map((id) => ({ id, ...terms[id] })),
            unitSections: [f.section],
            difficulties: [f.difficulty],
          }));
        for (const cap of [5, 10]) {
          if (group.length <= cap) continue;
          const key = [grade, level, scope, cap].join("|");
          const rounds: string[][] = [];
          const seen = new Set<string>();
          while (seen.size < group.length) {
            const wanted = Math.min(cap, group.length - seen.size);
            const chosen = chooseReasoningSet(
              group,
              wanted,
              [],
              rounds.length,
              seen,
            );
            if (
              chosen.size !== wanted ||
              [...chosen].some((id) => seen.has(id))
            )
              throw Error(
                "검토 묶음의 유형이 중복되거나 누락되었습니다. " + key,
              );
            for (const id of chosen) seen.add(id);
            rounds.push([...chosen]);
          }
          sets[key] = rounds;
        }
      }
    }
  }
  const data = JSON.stringify({ terms, rows, sets, levels }).replaceAll(
    "<",
    "\\u003c",
  );
  const html = read("scripts/qa/reasoning-review.html")
    .replace("/*fonts*/", () => css)
    .replace("/*katex*/", () => read(root + "dist/katex.min.js"))
    .replace("/*data*/", () => data)
    .replace(
      "<!--license-->",
      () => "<!-- " + read(root + "LICENSE").replaceAll("--", "―") + " -->",
    );
  const file = resolve(destination);
  writeFileSync(file + ".tmp", html);
  renameSync(file + ".tmp", file);
  writeFileSync(
    file.replace(/\.html$/, "-proof.csv"),
    "\ufeff" +
      csv
        .map((line) =>
          line
            .map(
              (s) =>
                '"' +
                (/^\s*[=+@-]/.test(s) ? "'" : "") +
                s.replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\r\n"),
  );
  console.table(
    Object.entries(Object.groupBy(rows, (f) => f.grade)).map(([g, a]) => ({
      grade: g,
      strategies: a!.length,
      variants: a!.reduce((s, f) => s + f.tasks.length, 0),
      concepts: new Set(a!.flatMap((f) => f.ids)).size,
    })),
  );
  console.log({
    core: Object.keys(terms).length,
    strategies: rows.length,
    variants: seen.size,
    withNumericComparisons,
    numericComparisons,
    bytes: Buffer.byteLength(html),
  });
}
void build();
