import { checkReasoningScope } from "./gradeScope";
import { checkNumericProof } from "./numericProof";
import { figurelessPointer } from "@/lib/engine/figurelessRow";
import {
  reviewGeometryText,
  type GeometryEdit,
} from "@/lib/math/geometryNotation";
import katex from "katex";
import {
  deadBackslashHits,
  repairDeadBackslash,
} from "@/lib/problem/latexIntegrity";
import { fixWordJosa } from "@/lib/problem/wordJosa";
import { reasoningJosa } from "./reasoningJosa";
import { josaFaults } from "@/lib/elementary/rules";
import { typesetCircleMath } from "./circle/typeset";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "./types";

type EditorialChange = Omit<GeometryEdit, "role"> & {
  role: GeometryEdit["role"] | "number" | "particle" | "latex";
};
export interface ReasoningEdit extends EditorialChange {
  field: string;
}

/** Reject unreviewed teaching prompts and step numbers in model answers.
 * Preserve the internally ordered evidence for checks and partial marks. */
export function checkSolutionProse(lines: readonly string[]) {
  for (const line of lines) {
    if (
      /(?:하자|보자|합시다|해 봅시다|놓자|써 보세요|해 보세요|볼까요|을까요|일까요|할까요)(?:[.!。]|$)/u.test(
        line,
      ) ||
      /[?？]|(?:^|\n)\s*(?:[#>*-]+\s*)?(?:\d{1,2}[.)](?!\d)|\(\d+\)|[①-⑳]|(?:제\s*)?\d+\s*단계|단계\s*\d|STEP\b|첫째\s*단계|둘째\s*단계)/iu.test(
        line,
      )
    )
      throw new Error(
        "해설은 물음과 단계 번호를 빼고 문단으로 작성합니다. " +
          line.slice(0, 75),
      );
  }
}

// These established parsers consume literal digits and degree signs.
// Their mathematical input and derivations stay unchanged. New templates
// must supply their own math spans instead of inferring expression boundaries.
const numericSources = new Set([
  "reasoning-m3-cyclic-angle-gaps",
  "reasoning-m3-tower-sightlines",
  "reasoning-m3-bead-pairs",
  "reasoning-m3-parabola",
  "reasoning-m3-spread",
]);
function printedNumbers(source: string) {
  return source.replace(
    /\$[^$\n]*\$|-?\d+(?:\.\d+)?(?:°| m(?![a-zA-Z]))?/g,
    (token) => {
      if (token.startsWith("$")) return token;
      const body = token
        .replace(/°$/, "^{\\circ}")
        .replace(/ m$/, "\\,\\mathrm{m}");
      return `$${body}$`;
    },
  );
}
export function reviewReasoningText(author: ReasoningFamily, value: string) {
  // 후보정을 도형 표기 교정 **앞**에 둔다 — 2026-12-16 에 따옴표 문자열이 먹은 `$mathrm{OPR}$` 의
  // 점 이름을 도형 교정이 다시 감싸 `$mathrm{\mathrm{OPR}}$` 로 실렸다. 되돌린 뒤에 감싸야 한 겹이다.
  const repaired = repairDeadBackslash(value);
  const r: { text: string; issues: string[]; edits: EditorialChange[] } =
    reviewGeometryText(repaired, author.geometryPoints);
  if (repaired !== value)
    r.edits.unshift({ role: "latex", before: value, after: repaired });
  if (
    author.id === "reasoning-m3-circle-perpendicular-feet" ||
    author.id === "reasoning-m3-circle-parallel-chord"
  ) {
    const next = typesetCircleMath(r.text);
    if (next !== r.text)
      r.edits.push({ role: "angle", before: r.text, after: next });
    r.text = next;
  }
  if (numericSources.has(author.id)) {
    const next = printedNumbers(r.text);
    if (next !== r.text)
      r.edits.push({ role: "number", before: r.text, after: next });
    r.text = next;
  }
  const adjusted = fixWordJosa(reasoningJosa(r.text));
  if (adjusted !== r.text)
    r.edits.push({ role: "particle", before: r.text, after: adjusted });
  r.text = adjusted;
  const prose = r.text.replace(/\$[^$\n]*\$/g, " ");
  if (/\d|°/.test(prose)) r.issues.push("수식 바깥의 숫자나 각도");
  if (prose.includes("$") || r.text.includes("$$"))
    r.issues.push("수식 경계 오류");
  if (/이상여야|미만여야/.test(prose))
    r.issues.push("범위 표현 뒤의 잘못된 어미");
  const dead = deadBackslashHits(r.text);
  if (dead.length)
    r.issues.push(
      `역슬래시가 빠진 수식 명령(${[...new Set(dead)].join(", ")})`,
    );
  return r;
}

/** Run on the author input and again after correction. Only presentation
 * can be repaired. Ambiguous labels require author review. */
export function prepareReasoningText(
  author: ReasoningFamily,
  task: ReasoningCase,
) {
  const changes: ReasoningEdit[] = [];
  const print = (field: string, value: string) => {
    const first = reviewReasoningText(author, value);
    const second = reviewReasoningText(author, first.text);
    if (
      first.issues.length ||
      second.issues.length ||
      second.text !== first.text
    ) {
      throw new Error(
        [
          author.id,
          field,
          ...first.issues,
          ...second.issues,
          value,
          first.text,
          second.text,
        ].join("\n"),
      );
    }
    changes.push(...first.edits.map((c) => ({ ...c, field })));
    return first.text;
  };
  checkSolutionProse(task.steps);
  // 선택 칸(배점 · 근거)은 있을 때만 옮긴다 — 없으면 고친 기준이 전과 글자까지 같다. `after` 는 전부터 여기서
  // 빠졌다(공개한 판의 지문이 그 꼴이라 그대로 둔다 · buildRubric 은 «앞의 모든 기준»으로 읽는다).
  const methods = task.methods.map((m, i): MethodMark => ({
    // 앞 기준(`after`)도 있을 때만 옮긴다. 전에는 여기서 빠져 buildRubric 이 «앞의 모든 기준»으로 읽었다
    // (2026-12-24 고침 — 그때 공개한 판에는 after 를 쓴 문항이 없었다).
    ...(m.after !== undefined && { after: m.after }),
    full: print(`채점 ${i + 1}`, m.full),
    partial: print(`부분점수 ${i + 1}`, m.partial),
    alternative: print(`다른 풀이 ${i + 1}`, m.alternative),
    error: print(`오류 ${i + 1}`, m.error),
    ...(m.points !== undefined && { points: m.points }),
    ...(m.evidence !== undefined && {
      evidence: print(`채점 근거 ${i + 1}`, m.evidence),
    }),
  }));
  const corrected: ReasoningCase = {
    ...task,
    content: print("발문", task.content),
    answer: print("정답", task.answer),
    steps: task.steps.map((s, i) => print(`풀이 ${i + 1}`, s)),
    methods: [methods[0], methods[1], ...methods.slice(2)],
    ...(task.answerError !== undefined && {
      answerError: print("답 오류 예시", task.answerError),
    }),
  };
  const insight = print("난도 근거", author.insight);
  checkReasoningScope(author, corrected, insight);
  return { corrected, changes, insight };
}

/**
 * Run the same renderer on the actual student and teacher text at both exits:
 * a generated task and the editorial report. Keep expensive rendering out of
 * a catalog-only request. Never remove a failed equation or substitute a guess.
 */
export function assertPrintableReasoning(task: ReasoningCase, insight: string) {
  const valid = new Set<string>();
  let numericLinks = 0;
  function check(
    field: string,
    line: string,
    verify: "solution" | "criterion" | "display" = "display",
  ) {
    const particles = josaFaults(line);
    if (fixWordJosa(reasoningJosa(line)) !== line)
      throw Error(`${field}의 조사 재확인 필요`);
    if (particles.length)
      throw new Error(`${field}의 수식 뒤 조사 오류 · ${particles[0]}`);
    for (const [, formula] of line.matchAll(/\$([^$\n]+)\$/g)) {
      // A student claim or a listed mistake may intentionally be false.
      // Re-check a repeated expression even if it was typeset in the prompt.
      if (verify !== "display") {
        const links = checkNumericProof(formula);
        if (verify === "solution") numericLinks += links;
      }
      if (valid.has(formula)) continue;
      if (!formula.trim()) throw new Error(`${field}에 빈 수식이 있습니다.`);
      try {
        katex.renderToString(formula, {
          strict: "error",
          throwOnError: true,
          trust: false,
          output: "html",
        });
      } catch {
        throw new Error(
          `${field}에 인쇄할 수 없는 수식이 있습니다. $${formula}$`,
        );
      }
      valid.add(formula);
    }
  }
  const pointer = figurelessPointer(Boolean(task.figureSpec), task.content);
  if (pointer) throw Error(`발문이 없는 그림을 가리킵니다. ${pointer}`);
  check("발문", task.content);
  check("정답", task.answer);
  check("난도 근거", insight);
  task.steps.forEach((s, i) => check(`풀이 ${i + 1}`, s, "solution"));
  task.methods.forEach((m, i) => {
    for (const s of [m.full, m.partial, m.alternative])
      check(`채점 기준 ${i + 1}`, s, "criterion");
    check(`오류 예시 ${i + 1}`, m.error);
    if (m.evidence !== undefined) check(`채점 근거 ${i + 1}`, m.evidence);
  });
  if (task.answerError !== undefined) check("답 오류 예시", task.answerError);
  return numericLinks;
}

export function proofreadReasoningCase(
  author: ReasoningFamily,
  task: ReasoningCase,
) {
  const report = prepareReasoningText(author, task);
  const numericLinks = assertPrintableReasoning(
    report.corrected,
    report.insight,
  );
  return { ...report, numericLinks };
}
