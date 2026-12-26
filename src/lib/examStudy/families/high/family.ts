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
import { courseOfLesson, HIGH_COURSE_TABLE } from "../reasoning/high/courses";
import {
  assertPrintableReasoning,
  prepareReasoningText,
} from "../reasoning/proofread";
import type { MethodMark, ReasoningFamily } from "../reasoning/types";
import { pointsAtFigure } from "@/lib/middle/figureReference";
import { FIGURE_MARKER } from "@/lib/problem/figureMarker";
import { answerKey, matches, pieceOf } from "./check";
import { choiceFigureKey, figureKey, stemWithFigure } from "./figureKey";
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
import PUBLISHED from "./published.json";

/**
 * 공개한 유형의 얼린 판 번호와 문항별 글 지문(`published.json`, `adoption/pin.ts`가 쓴다).
 *
 * 공개한 문항은 운영에 행으로 남아 있고, 그 행의 지문(`rowDigest`)에는 유형의 판 번호와 그 차시 묶음 전체의
 * 명부 판(`manifestVersion`)이 들어 있다. 유형 하나의 글을 고쳐 판 번호가 바뀌면 같은 묶음의 고치지 않은 문항까지
 * 지문이 바뀌어 운영의 행과 맞지 않는다. 그래서 공개한 유형은 판 번호를 얼리고, 글 지문이 얼린 것과 다른 문항만
 * «고친 문항»(`revisions`)으로 보아 새 외부 ID를 준다(`adoptHigh.ts`). 고치지 않은 문항은 글 · 외부 ID · 지문이
 * 모두 그대로다.
 */
export type Pin = { version: string; cases: readonly string[] };
const PINS = PUBLISHED.families as Readonly<Record<string, Pin>>;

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
  /** 조건(`args`)의 차례대로 문항마다의 글 지문. 저장되는 글과 그 근거가 바뀌면 바뀐다. */
  caseDigests: readonly string[];
  /**
   * 공개한 유형에서 글이 얼린 지문과 달라진 문항. 열쇠는 조건값(`stableStringify(parameters)`), 값은 새 글 지문이다.
   * 이 문항은 외부 ID에 이 값을 더해 옛 행과 다른 새 행이 된다.
   */
  revisions?: ReadonlyMap<string, string>;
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

/**
 * `HC10102` → `h1-short-0102-<키>` · `reasoning-h1-0102-<키>`. 머리(`h1` · `h2` …)는 과목의 표(`courses.ts`)에서 온다 —
 * 차시 코드 뒤 네 자리는 과목마다 겹치기 때문이다(HC10103 · HC20103). 공통수학1 의 ID 는 표가 생기기 전과 같다.
 */
export const highFamilyId = (
  lesson: string,
  s: Pick<HighSpec, "format" | "key">,
) => {
  const h = courseOfLesson(lesson).id;
  return s.format === "서술형"
    ? `reasoning-${h}-${lesson.slice(3)}-${s.key}`
    : `${h}-${TAG[s.format]}-${lesson.slice(3)}-${s.key}`;
};
/** 유형 ID 의 과목. ID 의 머리로 찾는다(`highFamilyId`). */
const courseOfId = (id: string) => {
  const c = HIGH_COURSE_TABLE.find(
    (c) => id.startsWith(`${c.id}-`) || id.startsWith(`reasoning-${c.id}-`),
  );
  if (!c) throw Error(`고등 유형 ID 가 아닙니다. ${id}`);
  return c.course;
};
export function highFamilyKey(id: string, format: ExamStudyFormat): string {
  return format === "서술형"
    ? `reasoning:${id}`
    : `${TAG[format]}:${courseOfId(id)}:${id}`;
}
export const conceptId = (lesson: string, i: number) =>
  `${courseOfLesson(lesson).id}-${lesson.slice(3, 5)}-${lesson.slice(5)}-c${i}`;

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
  const out = [...wrong];
  out.splice(answerAt(id, index), 0, all[0]);
  return out;
}
/** 수로 줄 세우지 않는 보기에서 정답이 서는 자리(유형 ID 와 조건의 차례로 정한다) */
const answerAt = (id: string, index: number) =>
  (Number.parseInt(sha256(id).slice(0, 6), 16) + index) % 5;

/**
 * 보기마다 그림인 문항의 보기(`HighCase.choiceFigures`). 보기 글은 모두 «[그림]»이고, 그림은 정답이 선 자리에 맞추어
 * 함께 놓는다 — 0번 그림(정답)이 `answerAt` 자리에, 나머지는 오답의 차례대로. 오답의 이름은 지면에 찍히지 않는다.
 */
function arrangeFigures(
  id: string,
  index: number,
  item: HighCase,
  wrong: readonly (readonly [string, string])[],
) {
  const figures = item.choiceFigures!;
  if (figures.length !== 5 || wrong.length !== 4 || item.wrong?.length !== 4)
    throw Error(`${id} 보기 그림은 다섯(정답 하나 · 오답 넷)이어야 합니다.`);
  const order = [1, 2, 3, 4];
  order.splice(answerAt(id, index), 0, 0);
  return {
    list: order.map((k) => [FIGURE_MARKER, k ? wrong[k - 1]![1] : ""] as const),
    figures: order.map((k) => figures[k]!),
  };
}

/**
 * 보기 그림 다섯을 인쇄되는 스펙에서 다시 읽어 판정한다(저작한 이름 · 정답 번호는 보지 않는다). 그림마다 그림 검사를
 * 지나야 하고, 다섯이 서로 달라야 하며, 조건을 만족하는 그림이 하나뿐이고 그것이 정답 번호여야 한다.
 */
export function checkChoiceFigures(
  s: HighSpec,
  slots: readonly string[],
  form: number,
  choices: readonly string[],
  figures: readonly unknown[],
  mark: string,
) {
  if (!s.choiceFigure) throw Error("보기 그림을 판정하지 않는 유형입니다.");
  if (figures.length !== 5 || choices.some((c) => c !== FIGURE_MARKER))
    throw Error("보기 그림 다섯과 보기 글이 맞지 않습니다.");
  const keys = figures.map(choiceFigureKey);
  if (keys.some((k) => !k) || new Set(keys).size !== 5)
    throw Error("보기 그림 가운데 같은 것이 있습니다.");
  const meets = figures.map((f, i) => {
    const { meets, drawn } = s.choiceFigure!(slots, form, readGraph(f), f);
    const faults = graphFaults(f, drawn);
    if (faults.length)
      throw Error(
        `${CHOICE_MARKS[i]} 보기 그림이 조건과 다릅니다. ${faults[0]}`,
      );
    return meets;
  });
  const right = meets.flatMap((m, i) => (m ? [i] : []));
  if (right.length !== 1)
    throw Error(`조건을 만족하는 보기 그림이 ${right.length}개입니다.`);
  if (CHOICE_MARKS[right[0]!] !== mark)
    throw Error("정답 번호와 조건을 만족하는 보기 그림이 다릅니다.");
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
  /**
   * 공개한 유형 그대로(`highItemFamilies`)이면 얼린 판 번호와 글 지문(`published.json`)을 쓴다. 조건 하나를 떼어
   * 시험해 보는 곳(`passes` 등)은 같은 ID 라도 얼린 것과 견주지 않는다. 확장 판의 얼린 유형은 그 얼린 값을
   * 직접 준다(`highExpansionFamilies` 의 `pins`).
   */
  frozen: boolean | Pin = false,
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
    (p) => template(p, s.signed),
  );
  const notes = new Map<
    string,
    { branch: string; distractors: readonly string[] }
  >();
  /** 문항의 글 지문에 함께 넣는 유형의 칸. 메타데이터(난도 근거 · 풀이 전략 · 개념)에 실린다. */
  const head = {
    format: s.format,
    difficulty: s.difficulty,
    title: s.title,
    ability: s.ability,
    plan: s.plan,
    why: s.why,
    concepts: s.concepts,
    pre: s.pre,
    standards: s.standards ?? [],
  };
  const caseDigests: string[] = [];

  // 발문이 그림만 가리키는 문항은 발문의 자리(slots)가 겹칠 수 있다(벤 · 대응 그림 — 자리는 집합 이름 하나).
  // 그때만, 앞에서 이미 나온 자리를 다시 쓰는 그림 문항의 조건값에 그림 열쇠(`figureKey`)의 지문을 붙인다.
  // 처음 나온 문항과 자리가 겹치지 않는 문항은 조건값이 전과 같다 — 오늘 서는 문항(공개 · 채택한 것)은 하나도
  // 자리가 겹치지 않으므로(겹치면 아래 중복 검사에서 멈췄다) 조건값 · 외부 ID · 행 지문이 그대로다.
  // 뒤에 더한 문항만 지문을 얻도록 «처음 나온 것은 그대로»로 정했다 — 경우를 끝에 더하면 앞의 것은 안 바뀐다.
  const seenSlots = new Set<string>();
  const cases = s.args.map((args, index) => {
    const item = s.make(...args);
    const form = item.form ?? 0;
    const answer = fitJosa(item.answer);
    const slotKey = stableStringify({ form, slots: item.slots.map(String) });
    const repeated = seenSlots.has(slotKey);
    seenSlots.add(slotKey);
    const parameters = {
      form,
      slots: item.slots.map(String),
      ...(repeated &&
        item.figure && {
          figure: sha256(figureKey(item.figure)).slice(0, 16),
        }),
      // 보기마다 그림인 문항은 발문의 자리가 같아도 보기 그림이 다르면 다른 조건이다(없는 문항은 전과 같다).
      ...(item.choiceFigures && {
        figures: sha256(item.choiceFigures.map(choiceFigureKey)).slice(0, 16),
      }),
    };
    const methods = item.steps.flatMap((line) =>
      typeof line === "string"
        ? []
        : [
            marked([
              ...line.slice(0, 4).map((t) => fitJosa(t as string)),
              ...line.slice(4, 5),
              ...(line[5]
                ? [
                    {
                      ...line[5],
                      ...(line[5].evidence !== undefined && {
                        evidence: fitJosa(line[5].evidence),
                      }),
                    },
                  ]
                : []),
            ] as unknown as Parameters<typeof marked>[0]),
          ],
    );
    const steps = item.steps.map((line) =>
      fitJosa(typeof line === "string" ? line : line[0]),
    );
    let content = forms[form].print(item.slots);
    let right = answer;
    let distractors: string[] = [];
    let choiceFigures: readonly Record<string, unknown>[] | undefined;
    if (!!item.choiceFigures !== !!s.choiceFigure)
      throw Error(
        `${id} 보기마다 그림인 유형은 문항마다 보기 그림과 그 판정(choiceFigure)이 있어야 합니다.`,
      );
    if (item.choiceFigures && (s.format !== "객관식" || item.figure))
      throw Error(
        `${id} 보기 그림(choiceFigures)은 발문 그림이 없는 객관식에만 씁니다.`,
      );
    if (s.format === "객관식") {
      const wrong = pickWrong(id, answer, item);
      const figured =
        item.choiceFigures && arrangeFigures(id, index, item, wrong);
      choiceFigures = figured?.figures;
      const list =
        figured?.list ?? arrange(id, index, answer, wrong, item.roots);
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
    const task = {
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
      ...(item.answerError !== undefined && {
        answerError: fitJosa(item.answerError),
      }),
      ...(item.figure && { figureSpec: item.figure }),
      ...(choiceFigures && { choiceFigureSpecs: choiceFigures }),
      ...(item.why && { why: item.why }),
    };
    // 지문은 따로 둔다. 문항 객체에 칸을 더하면 서술형의 판 번호(문항 객체 전체의 지문)가 바뀐다.
    caseDigests.push(
      sha256(stableStringify({ head, task, distractors })).slice(0, 16),
    );
    return task;
  });
  // 얼린 것이 없는 유형은 아직 공개하지 않은 차시다(`pin.ts --add`가 공개할 때 얼린다).
  const pin =
    frozen === true ? (base === undefined ? PINS[id] : undefined) : frozen || undefined;
  if (pin && pin.cases.length !== cases.length)
    throw Error(`${id} 공개한 유형의 조건 수가 얼린 것과 다릅니다.`);
  const revisions = new Map<string, string>();
  if (pin)
    cases.forEach((c, i) => {
      if (caseDigests[i] !== pin.cases[i])
        revisions.set(stableStringify(c.parameters), caseDigests[i]!);
    });
  /** 판 번호를 얼린다. 고친 문항이 없는데 판 번호가 다르면 지문이 보지 않는 무엇이 바뀐 것이라 멈춘다. */
  const pinned = (computed: string) => {
    if (!pin || pin.version === computed) return computed;
    if (!revisions.size)
      throw Error(`${id} 글 지문은 얼린 것과 같은데 판 번호가 다릅니다.`);
    return pin.version;
  };

  /** 인쇄된 발문을 틀에 맞추어 읽고 따로 푼다. 저작한 값은 쓰지 않는다. */
  function inspect(
    content: string,
    figureSpec: unknown,
  ): Checked & { choices: string[]; slots: readonly string[]; form: number } {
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
        return {
          ...inspectSpec(s, slots, i, choices, figureSpec),
          choices,
          slots,
          form: i,
        };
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
      caseDigests,
      ...(revisions.size && { revisions }),
      ...(base && { base }),
    } satisfies HighItemInfo,
  };
  if (written) {
    if (cases.some((c) => c.why))
      throw Error(`${id} 서술형은 문항마다 난도 근거를 달리 쓸 수 없습니다.`);
    const made = createReasoningFamily(author);
    return { ...made, ...shared, version: pinned(made.version) };
  }

  /* 객관식 · 단답형 */
  if (cases.some((c) => "answerError" in c))
    throw Error(`${id} 답 기준의 흔한 오류(answerError)는 서술형에만 씁니다.`);
  const tasks = cases.map(({ why, ...c }) => {
    const own = why ? { ...author, insight: plainMath(why) } : author;
    const { corrected, insight } = prepareReasoningText(own, {
      ...c,
      methods: [NO_MARK, NO_MARK],
    });
    if (corrected.content !== c.content || corrected.answer !== c.answer)
      throw Error(`${id} 교정이 발문이나 답을 바꾸었습니다. ${c.content}`);
    return {
      ...corrected,
      insight,
      value: c.value,
      ...(c.choiceFigureSpecs && { choiceFigureSpecs: c.choiceFigureSpecs }),
    };
  });
  const byParameters = new Map(
    tasks.map((t) => [stableStringify(t.parameters), t]),
  );
  // 그림이 있는 문항은 발문이 같아도 그림의 내용(`figureKey` — `more.ts` 의 같은 문항 열쇠와 같은 것)이 다르면 다른
  // 문항이다. 보기마다 그림인 문항은 보기 글(«[그림]»)이 같아도 보기 그림이 다르면 다른 문항이다. 그림이 없는 문항은
  // 발문만으로 견준다(전과 같다).
  const sameTask = (t: (typeof tasks)[number]) =>
    stemWithFigure(
      normalizeTaskText(t.content),
      t.figureSpec,
      t.choiceFigureSpecs,
    );
  if (
    byParameters.size !== tasks.length ||
    new Set(tasks.map(sameTask)).size !== tasks.length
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
      ...(t.choiceFigureSpecs && {
        choiceFigureSpecs: structuredClone(t.choiceFigureSpecs),
      }),
    };
  };
  return {
    id,
    practiceGroup: "reasoning",
    directSelectionOnly: true,
    recipeScopedVersion: true,
    version: pinned(
      `1-${sha256({ id, section: lesson.section, title: s.title, difficulty: s.difficulty, tasks: tasks.map((t) => [t.parameters, t.content, t.answer, t.steps, t.insight, ...(t.figureSpec ? [t.figureSpec] : []), ...(t.choiceFigureSpecs ? [t.choiceFigureSpecs] : [])]), pre: s.pre }).slice(0, 12)}`,
    ),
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
        const { answer, facts, choices, slots, form } = inspect(
          item.content,
          item.figureSpec,
        );
        let printed = item.answer;
        const figures = item.choiceFigureSpecs;
        if (!!figures !== !!s.choiceFigure)
          throw Error("보기 그림이 유형과 맞지 않습니다.");
        if (figures)
          // 보기가 모두 «[그림]»이라 보기 글로는 가를 수 없다 — 그림에서 다시 판정한다.
          checkChoiceFigures(s, slots, form, choices, figures, item.answer);
        else if (s.format === "객관식") {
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
        if (!figures && !matches(printed, answer))
          throw Error("발문에서 다시 구한 정답과 일치하지 않습니다.");
        for (const fact of facts.flat())
          if (!pieceOf(item.solution, fact))
            throw Error("발문에서 다시 구한 중간값이 해설에 없습니다.");
        const expected = task && draft(task);
        if (
          !expected ||
          stableStringify(item.choiceFigureSpecs ?? null) !==
            stableStringify(expected.choiceFigureSpecs ?? null) ||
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
