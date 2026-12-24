/**
 * 한 판으로 만드는 과목(공통수학2 부터)의 저작 폴더를 만든다. DB 를 부르지 않는다.
 *
 *   npx tsx scripts/qa/high-items/scaffold-course.ts 공통수학2          없는 차시 폴더를 만들고 모음 파일을 다시 쓴다
 *   npx tsx scripts/qa/high-items/scaffold-course.ts 공통수학2 --check  모음 파일이 차시 표와 같은지만 본다
 *
 * 차시마다 `src/lib/examStudy/families/high/<폴더>/<차시 코드>/` 에 `index.ts`(유형 목록)와 `terms.ts`(핵심 개념)를
 * 둔다. 모음 파일(`<폴더>/index.ts` · `<폴더>/terms.ts` · `courseLessons.ts` · `courseTerms.ts`)은 차시 표에서 이
 * 도구가 만든다 — 작업자는 제 차시 폴더 밖의 줄을 고치지 않는다. 이미 있는 차시 파일은 건드리지 않는다.
 * 정규 출제에서 빼는 차시(`closed`)는 폴더를 만들지 않는다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  HIGH_COURSE_TABLE,
  highCourse,
} from "@/lib/examStudy/families/reasoning/high/courses";
import { COURSE_ROWS } from "@/lib/examStudy/families/reasoning/high/courses/rows";

export const HIGH_DIR = "src/lib/examStudy/families/high";
const pad = (n: number) => String(n).padStart(2, "0");

export type ScaffoldLesson = {
  code: string;
  section: string;
  standards: string;
  review?: string;
  extension?: string;
};
/** 폴더를 두는 차시(정규 출제에서 빼는 차시는 없다). 차례는 차시 표 그대로다. */
export function scaffoldLessons(course: string): ScaffoldLesson[] {
  const info = highCourse(course);
  const rows = COURSE_ROWS[course];
  if (!rows || !info.folder)
    throw Error(`한 판으로 만드는 과목이 아니다: ${course}`);
  return rows.flatMap(([, list], c) =>
    list.flatMap(([section, standards, scope], i) =>
      scope && "closed" in scope
        ? []
        : [
            {
              code: `${info.code}${pad(c + 1)}${pad(i + 1)}`,
              section,
              standards,
              ...(scope && "review" in scope && { review: scope.review }),
              ...(scope &&
                "extension" in scope && { extension: scope.extension }),
            },
          ],
    ),
  );
}
const HEAD =
  "// 이 파일은 scripts/qa/high-items/scaffold-course.ts 가 차시 표에서 만든다. 손으로 고치지 않는다.\n";
const name = (code: string) => `l${code.slice(3)}`;
const termName = (code: string) => `t${code.slice(3)}`;

/** 모음 파일들: 경로 → 글. */
export function scaffoldIndexes(): Map<string, string> {
  const out = new Map<string, string>();
  const courses = HIGH_COURSE_TABLE.filter(
    (c) => c.folder && COURSE_ROWS[c.course],
  );
  for (const info of courses) {
    const list = scaffoldLessons(info.course);
    const dir = path.join(HIGH_DIR, info.folder!);
    out.set(
      path.join(dir, "index.ts"),
      `${HEAD}/** ${info.course}의 차시별 유형 목록. 차시 폴더(\`./<차시 코드>/index.ts\`)를 모은다. */
import type { HighLessonSpecs } from "../spec";
${list.map((l) => `import { lesson as ${name(l.code)} } from "./${l.code}";`).join("\n")}

export const lessons: readonly HighLessonSpecs[] = [
${list.map((l) => `  ${name(l.code)},`).join("\n")}
];
`,
    );
    out.set(
      path.join(dir, "terms.ts"),
      `${HEAD}/** ${info.course}의 차시별 핵심 개념. 차시 폴더(\`./<차시 코드>/terms.ts\`)를 모은다. 유형 코드를 부르지 않는다. */
${list.map((l) => `import { terms as ${termName(l.code)} } from "./${l.code}/terms";`).join("\n")}

export const terms: Readonly<Record<string, readonly string[]>> = {
${list.map((l) => `  ${l.code}: ${termName(l.code)},`).join("\n")}
};
`,
    );
  }
  out.set(
    path.join(HIGH_DIR, "courseLessons.ts"),
    `${HEAD}/** 한 판으로 만드는 과목(공통수학2 부터)의 유형 목록. 과목 → 차시 목록. */
import type { HighLessonSpecs } from "./spec";
${courses.map((c) => `import { lessons as ${c.folder} } from "./${c.folder}";`).join("\n")}

type Lessons = Readonly<Record<string, readonly HighLessonSpecs[]>>;
export const COURSE_LESSONS: Lessons = {
${courses.map((c) => `  ${c.course}: ${c.folder},`).join("\n")}
};
`,
  );
  out.set(
    path.join(HIGH_DIR, "courseTerms.ts"),
    `${HEAD}/** 한 판으로 만드는 과목의 핵심 개념(\`curriculum.ts\`가 읽는다). 유형 코드를 부르지 않는다. */
${courses.map((c) => `import { terms as ${c.folder} } from "./${c.folder}/terms";`).join("\n")}

type Lesson = Readonly<Record<string, readonly string[]>>;
type Terms = Readonly<Record<string, Lesson>>;
export const COURSE_TERMS: Terms = {
${courses.map((c) => `  ${c.course}: ${c.folder},`).join("\n")}
};
`,
  );
  return out;
}

/** 새 차시 폴더의 두 파일. */
export function lessonStub(
  course: string,
  l: ScaffoldLesson,
): Map<string, string> {
  const info = highCourse(course);
  const dir = path.join(HIGH_DIR, info.folder!, l.code);
  const standards = l.standards
    .split(" ")
    .filter(Boolean)
    .map((s) => `${info.standard}-${s}`)
    .join(" · ");
  const scope = l.review
    ? ` * 🔴 범위 정밀검토 차시다 — 유형을 등록하지 않는다(시험이 막는다). ${l.review}\n`
    : ` * 유형 하나는 이 폴더의 파일 하나(\`<이름>.ts\`)로 두고 아래 \`specs\`에 더한다. 이 폴더 밖은 고치지 않는다.\n${
        l.extension
          ? ` * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):\n *   ${l.extension}\n`
          : ""
      }`;
  return new Map([
    [
      path.join(dir, "index.ts"),
      `/**
 * ${course} ${l.code} «${l.section}» — ${standards}.
${scope} * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

export const lesson: HighLessonSpecs = { lesson: "${l.code}", specs: [] };
`,
    ],
    [
      path.join(dir, "terms.ts"),
      `/**
 * ${l.code} «${l.section}»의 핵심 개념. 차례가 개념 ID(\`${info.id}-${l.code.slice(3, 5)}-${l.code.slice(5)}-c1\` …)이므로 공개한 뒤에는
 * 뒤에만 더한다. 아무것도 부르지 않는다.
 */
export const terms: readonly string[] = [];
`,
    ],
  ]);
}

function main() {
  const course = process.argv[2];
  if (!course) throw Error("과목을 적는다: scaffold-course.ts 공통수학2");
  const check = process.argv.includes("--check");
  const stale: string[] = [];
  let made = 0;
  if (!check)
    for (const l of scaffoldLessons(course))
      for (const [file, text] of lessonStub(course, l))
        if (!existsSync(file)) {
          mkdirSync(path.dirname(file), { recursive: true });
          writeFileSync(file, text);
          made++;
        }
  for (const [file, text] of scaffoldIndexes()) {
    const now = existsSync(file) ? readFileSync(file, "utf8") : "";
    if (now === text) continue;
    stale.push(file);
    if (!check) writeFileSync(file, text);
  }
  console.log(
    JSON.stringify({ course, made, [check ? "stale" : "rewritten"]: stale }),
  );
  if (check && stale.length) process.exitCode = 1;
}
if (process.argv[1]?.endsWith("scaffold-course.ts"))
  try {
    main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  }
