/**
 * 저작 형식(`spec.ts`)을 출제 유형으로 바꾼다.
 *
 * 서술형은 초3~중3과 시범 유형이 쓰는 `createReasoningFamily`를 그대로 지난다.
 * 객관식과 단답형은 같은 교정, 학년 범위, 인쇄 검사를 지나되 채점 기준이 없다.
 * 운영 등록부에는 들어가지 않는다.
 */
import type {
  ExamStudyDraft,
  ExamStudyFamily,
  ExamStudyFormat,
} from "@/contracts/examStudy.contract";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { normalizeTaskText, sha256, stableStringify } from "../../identity";
import { createReasoningFamily } from "../reasoning/adapter";
import {
  HIGH_CONCEPTS,
  highLesson,
  highLessonKey,
} from "../reasoning/high/curriculum";
import {
  assertPrintableReasoning,
  prepareReasoningText,
} from "../reasoning/proofread";
import type { MethodMark, ReasoningFamily } from "../reasoning/types";
import { pointsAtFigure } from "@/lib/middle/figureReference";
import { answerKey, matches, pieceOf } from "./check";
import { graphFaults, readGraph, type Graph } from "./graph";
import {
  fitJosa,
  marked,
  plainMath,
  template,
  type Checked,
  type HighCase,
  type HighSpec,
} from "./spec";

/** 채점 기준이 없는 형식이 같은 교정과 인쇄 검사를 지날 때의 빈자리. 문항에는 싣지 않는다. */
const NO_MARK: MethodMark = {
  full: "없음",
  partial: "없음",
  alternative: "없음",
  error: "없음",
};
const TAG: Record<ExamStudyFormat, string> = {
  객관식: "mcq",
  단답형: "short",
  서술형: "written",
};
export type HighItemInfo = {
  lesson: string;
  concepts: readonly string[];
  standards: readonly string[];
  spec: HighSpec;
  /** 확장 판(`<키>~2`)의 유형이면 원래 유형의 ID. 공개한 유형에는 없다. */
  base?: string;
  /** 문항마다 풀이 갈래와, 보기 차례대로 적은 오답의 까닭 */
  notes: ReadonlyMap<
    string,
    { branch: string; distractors: readonly string[] }
  >;
};
export type HighItemFamily = ExamStudyFamily & { high: HighItemInfo };

/** 그림이 없는 유형의 검산에 넘기는 빈 그림 */
const NO_GRAPH: Graph = {
  x: [],
  y: [],
  marks: [],
  hollow: [],
  names: [],
  sides: [],
  bars: 0,
  points: [],
};
/**
 * 발문과 그림을 함께 다시 푼다. 그림이 있는 유형은 그림이 없거나, 다시 구한 곡선 · 점 · 끝점과 그림이
 * 다르면 던진다. 변조 시험도 이 길을 지난다.
 */
export function inspectSpec(
  s: HighSpec,
  slots: readonly string[],
  form: number,
  choices: readonly string[],
  figureSpec: unknown,
): Checked {
  if (!s.figure) return s.check(slots, form, choices, NO_GRAPH);
  const checked = s.check(
    slots,
    form,
    choices,
    readGraph(figureSpec),
    figureSpec,
  );
  const faults = graphFaults(figureSpec, checked.drawn);
  if (faults.length) throw Error(`그림이 조건과 다릅니다. ${faults[0]}`);
  return checked;
}

/** `HC10102` → `h1-p02` */
export const highFamilyId = (
  lesson: string,
  s: Pick<HighSpec, "format" | "key">,
) =>
  s.format === "서술형"
    ? `reasoning-h1-${lesson.slice(3)}-${s.key}`
    : `h1-${TAG[s.format]}-${lesson.slice(3)}-${s.key}`;
export function highFamilyKey(id: string, format: ExamStudyFormat): string {
  return format === "서술형"
    ? `reasoning:${id}`
    : `${TAG[format]}:공통수학1:${id}`;
}
export const conceptId = (lesson: string, i: number) =>
  `h1-${lesson.slice(3, 5)}-${lesson.slice(5)}-c${i}`;

const numeric = (choice: string) => {
  const m = /^\$(-?)(?:(\d+)|\\dfrac\{(\d+)\}\{(\d+)\})\$$/.exec(choice);
  if (!m) return null;
  return (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : Number(m[3]) / Number(m[4]));
};
/** `numeric`에 더해 `\sqrt{n}`, `a\sqrt{n}`(부호 포함)의 값도 읽는다. `HighCase.roots`인 문항만. */
export const rootValue = (choice: string): number | null => {
  const m = /^\$(-?)(\d*)\\sqrt\{(\d+)\}\$$/.exec(choice);
  if (!m) return numeric(choice);
  return (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * Math.sqrt(Number(m[3]));
};
/** 수는 작은 것부터, `ㄱ, ㄴ`은 짧은 것부터 놓는다. 그 밖에는 정답의 자리를 고르게 돌린다. */
function arrange(
  id: string,
  index: number,
  right: string,
  wrong: readonly (readonly [string, string])[],
  roots?: boolean,
) {
  const all = [[right, ""] as const, ...wrong];
  const value = roots ? rootValue : numeric;
  const values = all.map(([c]) => value(c));
  // 수가 넷 이상이면 작은 것부터 놓고, 수가 아닌 보기는 맨 뒤에 둔다.
  if (values.filter((v) => v !== null).length >= 4)
    return [...all].sort(
      (a, b) => (value(a[0]) ?? Infinity) - (value(b[0]) ?? Infinity),
    );
  if (all.every(([c]) => /^[ㄱ-ㅎ](?:, [ㄱ-ㅎ])*$/.test(c)))
    return [...all].sort(
      (a, b) => a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1),
    );
  const at = (Number.parseInt(sha256(id).slice(0, 6), 16) + index) % 5;
  const out = [...wrong];
  out.splice(at, 0, all[0]);
  return out;
}

function pickWrong(id: string, right: string, item: HighCase) {
  const seen = new Set([answerKey(right)]);
  const out: [string, string][] = [];
  for (const [value, because] of item.wrong ?? []) {
    const text = fitJosa(
      typeof value === "number" || !/[$가-힣ㄱ-ㅎ]/.test(value)
        ? `$${value}$`
        : value,
    );
    const k = answerKey(text);
    if (seen.has(k) || out.length === 4) continue;
    seen.add(k);
    out.push([text, plainMath(because)]);
  }
  if (out.length !== 4) throw Error(`${id} 서로 다른 오답이 넷이 아닙니다.`);
  return out;
}

export function createHighItemFamily(
  lessonCode: string,
  s: HighSpec,
  /** 확장 판의 유형이면 원래 유형의 ID. 출제의 묶음 열쇠(familyKey)를 원래 유형과 같게 한다. */
  base?: string,
): HighItemFamily {
  const lesson = highLesson(lessonCode);
  const id = highFamilyId(lessonCode, s);
  if (lesson.scope !== "linked") throw Error(`${id} 범위를 정하지 않은 차시`);
  const concepts = s.concepts.map((i) => conceptId(lessonCode, i));
  for (const c of concepts)
    if (
      HIGH_CONCEPTS.find((h) => h.id === c)?.section !== highLessonKey(lesson)
    )
      throw Error(`${id} 핵심 개념 ${c}`);
  const written = s.format === "서술형";
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    template,
  );
  const notes = new Map<
    string,
    { branch: string; distractors: readonly string[] }
  >();

  const cases = s.args.map((args, index) => {
    const item = s.make(...args);
    const form = item.form ?? 0;
    const answer = fitJosa(item.answer);
    const parameters = { form, slots: item.slots.map(String) };
    const methods = item.steps.flatMap((line) =>
      typeof line === "string"
        ? []
        : [
            marked(
              [
                ...line.slice(0, 4).map((t) => fitJosa(t as string)),
                ...line.slice(4),
              ] as unknown as Parameters<typeof marked>[0],
            ),
          ],
    );
    const steps = item.steps.map((line) =>
      fitJosa(typeof line === "string" ? line : line[0]),
    );
    let content = forms[form].print(item.slots);
    let right = answer;
    let distractors: string[] = [];
    if (s.format === "객관식") {
      const list = arrange(id, index, answer, pickWrong(id, answer, item), item.roots);
      content += `\n\n${list.map(([c], i) => `${CHOICE_MARKS[i]} ${c}`).join("\n")}`;
      const at = list.findIndex(([, because]) => !because);
      right = CHOICE_MARKS[at];
      distractors = list.flatMap(([, because], i) =>
        because ? [`${CHOICE_MARKS[i]} ${because}`] : [],
      );
    }
    if (!!item.figure !== !!s.figure || (s.figure && !pointsAtFigure(content)))
      throw Error(
        `${id} 그림이 있는 유형은 문항마다 그림과 그것을 가리키는 말이 있어야 합니다.`,
      );
    notes.set(stableStringify(parameters), {
      branch: item.branch,
      distractors,
    });
    return {
      parameters,
      branch: item.branch,
      content,
      answer: right,
      steps,
      methods: methods as unknown as readonly [
        MethodMark,
        MethodMark,
        ...MethodMark[],
      ],
      value: answer,
      ...(item.figure && { figureSpec: item.figure }),
      ...(item.why && { why: item.why }),
    };
  });

  /** 인쇄된 발문을 틀에 맞추어 읽고 따로 푼다. 저작한 값은 쓰지 않는다. */
  function inspect(
    content: string,
    figureSpec: unknown,
  ): Checked & { choices: string[] } {
    let stem = content;
    let choices: string[] = [];
    if (s.format === "객관식") {
      const parsed = parseProblemContent(content);
      choices = parsed.choices.map((c) => c.trim());
      const at = content.indexOf(`\n\n${CHOICE_MARKS[0]} `);
      if (
        choices.length !== 5 ||
        at < 0 ||
        content.slice(at + 2) !==
          choices.map((c, i) => `${CHOICE_MARKS[i]} ${c}`).join("\n")
      )
        throw Error("보기 다섯 개를 읽을 수 없습니다.");
      stem = content.slice(0, at);
    }
    for (const [i, f] of forms.entries()) {
      const slots = f.read(stem);
      if (slots)
        return { ...inspectSpec(s, slots, i, choices, figureSpec), choices };
    }
    throw Error("발문의 조건을 읽을 수 없습니다.");
  }

  const author: ReasoningFamily = {
    id,
    grade: lesson.course,
    section: lesson.section,
    directSelectionOnly: true,
    prerequisites: s.pre,
    title: s.title,
    difficulty: s.difficulty,
    insight: plainMath(s.why),
    cases,
    solve(content, figureSpec) {
      const { answer } = inspect(content, figureSpec);
      const task = cases.find((c) => c.content === content);
      // 같은 값의 다른 표기만 저작한 표기로 돌려준다. 값이 다르면 그대로 어긋난다.
      if (task && matches(task.value, answer)) return task.value;
      return typeof answer === "string" ? answer : "$0=1$";
    },
    methodEvidence(content, figureSpec) {
      const task = cases.find((c) => c.content === content);
      return inspect(content, figureSpec).facts.map((row, i) =>
        row.map((fact) => {
          const piece = task?.methods[i] && pieceOf(task.methods[i].full, fact);
          if (!piece) throw Error(`채점 줄 ${i + 1}의 중간값이 다릅니다.`);
          return piece;
        }),
      );
    },
  };
  const links = [
    ...concepts.map((c) => ({ id: c, role: "target" as const })),
    ...s.pre.map((c) => ({ id: c, role: "prerequisite" as const })),
  ];
  const shared = {
    instructional: {
      abilityDomain: s.ability,
      abilityEvidence: plainMath(s.plan),
      typeKey: id,
      conceptLinks: links,
    },
    high: {
      lesson: lessonCode,
      concepts,
      standards: [...new Set([...lesson.standards, ...(s.standards ?? [])])],
      spec: s,
      notes,
      ...(base && { base }),
    } satisfies HighItemInfo,
  };
  if (written) {
    if (cases.some((c) => c.why))
      throw Error(`${id} 서술형은 문항마다 난도 근거를 달리 쓸 수 없습니다.`);
    return { ...createReasoningFamily(author), ...shared };
  }

  /* 객관식 · 단답형 */
  const tasks = cases.map(({ why, ...c }) => {
    const own = why ? { ...author, insight: plainMath(why) } : author;
    const { corrected, insight } = prepareReasoningText(own, {
      ...c,
      methods: [NO_MARK, NO_MARK],
    });
    if (corrected.content !== c.content || corrected.answer !== c.answer)
      throw Error(`${id} 교정이 발문이나 답을 바꾸었습니다. ${c.content}`);
    return { ...corrected, insight, value: c.value };
  });
  const byParameters = new Map(
    tasks.map((t) => [stableStringify(t.parameters), t]),
  );
  if (
    byParameters.size !== tasks.length ||
    new Set(tasks.map((t) => normalizeTaskText(t.content))).size !==
      tasks.length
  )
    throw Error(`${id} 조건 또는 발문 중복`);
  const printable = new WeakSet<object>();
  const draft = (t: (typeof tasks)[number]): ExamStudyDraft => {
    if (!printable.has(t)) {
      assertPrintableReasoning(t, t.insight);
      printable.add(t);
    }
    return {
      questionType: s.format,
      difficulty: s.difficulty,
      difficultyBasis: [t.insight],
      content: t.content,
      answer: t.answer,
      solution: t.steps.join("\n"),
      parameters: structuredClone(t.parameters),
      figureSpec: t.figureSpec ? structuredClone(t.figureSpec) : null,
    };
  };
  return {
    id,
    practiceGroup: "reasoning",
    directSelectionOnly: true,
    recipeScopedVersion: true,
    version: `1-${sha256({ id, section: lesson.section, title: s.title, difficulty: s.difficulty, tasks: tasks.map((t) => [t.parameters, t.content, t.answer, t.steps, t.insight, ...(t.figureSpec ? [t.figureSpec] : [])]), pre: s.pre }).slice(0, 12)}`,
    title: s.title,
    course: lesson.course,
    unitIds: [`${lesson.course}|${lesson.section}`],
    unitSections: [lesson.section],
    source: "authored",
    fulfills: [],
    formats: [s.format],
    difficulties: [s.difficulty],
    representation: s.figure ? "figure-required" : "text",
    figureKinds: [
      ...new Set(
        tasks.flatMap((t) =>
          t.figureSpec ? [String(t.figureSpec.version)] : [],
        ),
      ),
    ],
    paramDomain: {
      kind: "finite",
      size: tasks.length,
      enumerate: () => tasks.map((t) => structuredClone(t.parameters)),
    },
    generate: (seed, variant) => {
      if (
        !Number.isSafeInteger(seed) ||
        !Number.isSafeInteger(variant) ||
        variant < 0
      )
        throw Error("생성 번호 범위 오류");
      const size = tasks.length;
      return draft(tasks[((seed % size) + size + (variant % size)) % size]);
    },
    canonicalParams: (item) => structuredClone(item.parameters),
    verify(item) {
      try {
        const task = byParameters.get(stableStringify(item.parameters));
        const { answer, facts, choices } = inspect(
          item.content,
          item.figureSpec,
        );
        let printed = item.answer;
        if (s.format === "객관식") {
          const keys = choices.map(answerKey);
          if (new Set(keys).size !== 5)
            throw Error("값이 같은 보기가 있습니다.");
          const right = choices.filter((c) => matches(c, answer));
          if (right.length !== 1)
            throw Error(`정답인 보기가 ${right.length}개입니다.`);
          printed =
            choices[(CHOICE_MARKS as readonly string[]).indexOf(item.answer)] ??
            "";
        }
        if (!matches(printed, answer))
          throw Error("발문에서 다시 구한 정답과 일치하지 않습니다.");
        for (const fact of facts.flat())
          if (!pieceOf(item.solution, fact))
            throw Error("발문에서 다시 구한 중간값이 해설에 없습니다.");
        const expected = task && draft(task);
        if (
          !expected ||
          (Object.keys(expected) as (keyof ExamStudyDraft)[]).some(
            (k) => stableStringify(item[k]) !== stableStringify(expected[k]),
          ) ||
          item.rubric !== undefined
        )
          throw Error("등록한 문항과 발문, 해설, 난이도 또는 형식이 다릅니다.");
        return { valid: true, checks: ["independent-solution"], errors: [] };
      } catch (cause) {
        return {
          valid: false,
          checks: [],
          errors: [cause instanceof Error ? cause.message : "검산 오류"],
        };
      }
    },
    ...shared,
  };
}
