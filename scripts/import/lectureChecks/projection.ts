import { z } from "zod";
import { difficultySchema } from "../../../src/contracts/common.contract";
import { problemTypeSchema } from "../../../src/contracts/problem.contract";
import { BODY_CHOICE_MARKS } from "../../../src/lib/math/circledNumber";
import { hasRealAnswer } from "../../../src/lib/missingAnswer";
import { checkChoiceFigureIndex } from "../../../src/lib/problem/choiceFigureIndex";
import { LECTURE_CHECK_PREFIX } from "../../../src/lib/problem/lectureCheck";
import { FIGURE_MARKER } from "../../../src/lib/problem/figureMarker";
import { unsafeSvgReason } from "../../../src/lib/textbook/unsafeSvgReason";
import { createHash } from "node:crypto";

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

/** CLI에는 여기서 직접 만든 진단만 보낸다. SQL, 연결 문자열과 원문은 출력하지 않는다. */
export class LoadError extends Error {}

export function requireValid(value: unknown, message: string): asserts value {
  if (!value) throw new LoadError(message);
}

const text = z.string().refine((s) => s.trim().length > 0);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const ordinal = z.number().int().positive();
const asset = z
  .object({ sha256: digest, svg: text })
  .refine(
    (a) => a.sha256 === sha256(a.svg) && !unsafeSvgReason(a.svg),
    "안전한 SVG와 일치하는 그림 지문이 필요합니다.",
  );
const figure = asset.safeExtend({
  id: text,
  choiceIndex: z.number().int().min(0).max(10),
  widthPx: ordinal,
  heightPx: ordinal,
  sourceWidthMm: z.number().positive(),
  altText: text,
});
const studentFigure = figure.safeExtend({
  role: z.literal("prompt"),
  teacherOverlay: z.never().optional(),
});
const answerFigure = figure.safeExtend({
  role: z.literal("answer"),
  teacherOverlay: asset.optional(),
});
const shared = z.object({
  id: text,
  problemNumbers: z.array(ordinal).nonempty(),
  caption: z
    .object({ markdown: text, problemNumbers: z.array(ordinal) })
    .optional(),
});
const material = z.discriminatedUnion("kind", [
  shared.extend({ kind: z.enum(["instruction", "data"]), markdown: text }),
  shared.extend({ kind: z.literal("figure"), figure: studentFigure }),
  shared.extend({
    kind: z.literal("table"),
    rows: z
      .array(
        z
          .array(
            z.object({
              markdown: z.string(),
              rowSpan: ordinal.optional(),
              colSpan: ordinal.optional(),
              heading: z.boolean().optional(),
            }),
          )
          .nonempty(),
      )
      .nonempty(),
  }),
]);
const position = z.object({
  kind: z.literal("position"),
  ordinal,
  token: text,
  target: text,
  alternatives: z.object({ before: text.optional(), next: text }),
});
export const approval = z.strictObject({
  status: z.literal("approved"),
  reviewedBy: text,
  reviewedEditionRevision: digest,
});
/** 별첨은 원천 파일을 손대지 않고도 실제 검수자의 판별 승인을 받을 수 있게 한다. */
export function parseReviews(value: unknown) {
  const records = z
    .array(approval.extend({ lectureId: z.string() }))
    .parse(value);
  const entries = records.map(
    ({ lectureId, ...review }) => [lectureId, review] as const,
  );
  requireValid(
    new Set(entries.map(([id]) => id)).size === entries.length,
    "중복된 강의 승인이 있습니다.",
  );
  return Object.fromEntries(entries);
}

const pending = z.strictObject({
  status: z.literal("needs-independent-review"),
  reviewedBy: z.null(),
  reviewedEditionRevision: z.null(),
});

// 정본 대조 후 필요한 칸만 읽는다. 후보 답과 판서·검산·그림 작도 입력은 여기서 빠진다.
export const sourceSchema = z.object({
  lecture: z.object({
    id: z.string().regex(/^m[123]-[a-z0-9-]+$/),
    unitCode: z.string().regex(/^J[123]\d{4}$/),
    grade: text,
    chapter: text,
    section: text,
  }),
  editionRevision: digest,
  video: z.object({ registrationJobId: text }),
  review: z.union([approval, pending]),
  sharedMaterials: z.array(material),
  textbookSupplements: z
    .array(
      z.union([
        position,
        z.object({
          kind: z.enum(["choices", "prompt", "material", "material-reference"]),
        }),
      ]),
    )
    .optional(),
  problems: z
    .array(
      z.object({
        ordinal,
        displayNumber: text.nullable(),
        id: text,
        externalId: text,
        prompt: text,
        sharedMaterialIds: z.array(text),
        choices: z.array(
          z.object({
            label: text.nullable(),
            markdown: z.string(),
            figureId: text.optional(),
          }),
        ),
        choiceSourceOrdinal: ordinal.optional(),
        choicePresentation: z.literal("inline").optional(),
        presentation: z
          .discriminatedUnion("kind", [
            z.strictObject({
              kind: z.literal("numbered"),
              prompt: text.optional(),
              answer: z.strictObject({
                shortMarkdown: text,
              }),
              solution: z.strictObject({ markdown: text }),
            }),
            z.strictObject({ kind: z.literal("box") }),
          ])
          .optional(),
        questionType: z.enum(["단답형", "객관식", "서술형"]),
        problemType: problemTypeSchema,
        difficulty: difficultySchema,
        figures: z.array(studentFigure),
        answerFigures: z.array(answerFigure),
        answer: z.object({
          kind: z.enum(["figure", "text"]),
          shortMarkdown: text.refine(hasRealAnswer),
        }),
        solution: z.object({
          markdown: text,
          layout: z.enum(["two-column", "full-width"]),
        }),
      }),
    )
    .nonempty(),
});
export type Lecture = z.infer<typeof sourceSchema>;
type Question = Lecture["problems"][number];
type Material = Lecture["sharedMaterials"][number];

/** 검수한 판서와 은행 키를 보존하고, 보기 표기만 새 화면과 지면에 적용한다. */
export function presentedQuestion(q: Question) {
  const display = q.presentation;
  if (!display) return q;
  requireValid(
    q.questionType === "객관식" &&
      !q.choiceSourceOrdinal &&
      q.choices.length > 0,
    "객관식 보기의 표시 방식을 확인하세요.",
  );
  if (display.kind === "box") {
    requireValid(
      q.choices.every((c) => /^[ㄱ-ㅎ]\.?$/u.test(c.label ?? "")) &&
        !q.choicePresentation,
      "〈보기〉 항목의 자모를 확인하세요.",
    );
    return {
      ...q,
      choicePresentation: "box" as const,
      choices: q.choices.map((c) => ({
        ...c,
        label: c.label!.replace(/\.?$/u, "."),
      })),
    };
  }
  const labels = BODY_CHOICE_MARKS.slice(0, q.choices.length);
  const answer = display.answer.shortMarkdown.split(", ");
  requireValid(
    q.answer.kind === "text" &&
      q.choices.length === labels.length &&
      q.choices.every((c) => c.label === null && !c.figureId) &&
      (q.choicePresentation === "inline") === Boolean(display.prompt) &&
      new Set(answer).size === answer.length &&
      answer.every((label) => labels.includes(label)),
    "붙인 보기 번호와 정답의 짝을 확인하세요.",
  );
  return {
    ...q,
    prompt: display.prompt ?? q.prompt,
    choicePresentation: undefined,
    choices: q.choices.map((c, i) => ({ ...c, label: labels[i] })),
    answer: { ...q.answer, ...display.answer },
    solution: { ...q.solution, ...display.solution },
  };
}

function materialText(item: Material, number: number): string {
  if (item.kind === "figure")
    return item.caption?.problemNumbers.includes(number)
      ? item.caption.markdown
      : "";
  if (item.kind !== "table") return item.markdown;
  const [head, ...rest] = item.rows;
  const line = (cells: string[]) => "| " + cells.join(" | ") + " |";
  const rows = [head, ...rest].map((row) => {
    requireValid(
      row.length === head.length &&
        row.every((c) => (c.rowSpan ?? 1) === 1 && (c.colSpan ?? 1) === 1),
      "병합된 표는 은행 본문에서 손실 없이 표시할 수 없습니다.",
    );
    return line(row.map((cell) => cell.markdown.replaceAll("|", "\\|")));
  });
  rows.splice(1, 0, line(head.map(() => "---")));
  if (item.caption?.problemNumbers.includes(number))
    rows.unshift(item.caption.markdown, "");
  return rows.join("\n");
}

export function questionPrompt(
  file: Lecture,
  q: ReturnType<typeof presentedQuestion>,
): string {
  let prompt = q.prompt;
  for (const part of file.textbookSupplements ?? []) {
    if (part.kind !== "position" || part.ordinal !== q.ordinal) continue;
    const word =
      part.target === "figure"
        ? part.alternatives.next
        : part.alternatives.before;
    requireValid(
      word && prompt.includes(part.token),
      "은행 본문의 위치 표현을 결정할 수 없습니다.",
    );
    prompt = prompt.replace(part.token, word);
  }
  requireValid(!/[⟦⟧]/u.test(prompt), "은행 본문에 위치 표시가 남았습니다.");
  return prompt;
}

function questionText(
  file: Lecture,
  q: ReturnType<typeof presentedQuestion>,
): string {
  let prompt = questionPrompt(file, q);
  if (q.choicePresentation === "inline") return prompt;
  const choices = q.choiceSourceOrdinal
    ? file.problems[q.choiceSourceOrdinal - 1].choices
    : q.choices;
  // 은행의 그림 짝은 숫자 순번을 쓴다. 칠판의 ㄱ·ㄴ·ㄷ을 앞에 적어 원래 답과 연결한다.
  const graphical = choices.some((c) => c.figureId);
  const box = q.choicePresentation === "box";
  if (graphical && !box)
    prompt += "\n그림 순서　" + choices.map((c) => c.label).join(" · ");
  const lines = choices.map((choice, i) => {
    if (!graphical)
      return [choice.label, choice.markdown].filter(Boolean).join(" ");
    requireValid(
      choice.figureId &&
        choice.label &&
        !choice.markdown &&
        q.figures.some(
          (f) => f.choiceIndex === i + 1 && f.id === choice.figureId,
        ),
      "보기 번호와 그림이 다릅니다.",
    );
    if (box) return `${choice.label} [그림${i + 1}]`;
    return String.fromCodePoint(0x2460 + i) + " " + FIGURE_MARKER;
  });
  if (box)
    return [
      prompt,
      "",
      graphical ? "> <보기:cols=2>" : "> <보기>",
      ">",
      ...lines.map((line) => "> " + line),
    ].join("\n");
  return [prompt, ...lines].join("\n");
}

export function projectQuestion(
  file: Lecture,
  question: Question,
  legacy = false,
) {
  const q = legacy ? question : presentedQuestion(question);
  const materials = file.sharedMaterials.filter((m) =>
    m.problemNumbers.includes(q.ordinal),
  );
  requireValid(
    JSON.stringify(materials.map((m) => m.id)) ===
      JSON.stringify(q.sharedMaterialIds),
    "공유 자료와 문항의 참조가 다릅니다.",
  );
  const content = [
    ...materials.map((m) => materialText(m, q.ordinal)),
    questionText(file, q),
  ]
    .filter(Boolean)
    .join("\n\n");
  const students = [
    ...materials.flatMap((m) => (m.kind === "figure" ? [m.figure] : [])),
    ...q.figures,
  ];
  const inline = students.find((f) => f.choiceIndex === 0);
  const extra = students.filter((f) => f !== inline);
  const indices = extra.map((f) => f.choiceIndex);
  requireValid(
    !extra.length || checkChoiceFigureIndex(extra.length, indices).ok,
    "보기 그림의 짝이 잘못됐습니다.",
  );
  for (const f of extra)
    requireValid(
      !f.choiceIndex || q.choices[f.choiceIndex - 1]?.figureId === f.id,
      "발문에 연결되지 않은 보기 그림입니다.",
    );
  const publicAssets = extra.map(
    (f) => [`/figures-svg/lecture-checks/${f.sha256}.svg`, f.svg] as const,
  );
  const row = {
    source_file: `scripts/lecture-pilot/checks/${file.lecture.id}.json`,
    question_number: q.ordinal,
    external_id: q.externalId,
    family_key: q.id + ":" + file.editionRevision,
    source: "manual",
    pool: "private",
    direct_use_allowed: false,
    review_status: "approved",
    solution_source: "original",
    user_id: null,
    origin_problem_id: null,
    source_material_id: null,
    question_group_key: null,
    school: null,
    subject: null,
    exam_id: null,
    score: null,
    difficulty: q.difficulty,
    problem_type: q.problemType,
    question_type: q.questionType,
    content,
    answer: q.answer.shortMarkdown,
    solution: q.solution.markdown,
    figure_source: students.length ? "engine" : null,
    figure_svg: inline?.svg ?? null,
    figure_urls: publicAssets.map(([url]) => url),
    figure_dims: extra.flatMap((f) => [f.widthPx, f.heightPx]),
    figure_source_mm: extra.map((f) => f.sourceWidthMm),
    choice_figure_index: indices,
  };
  const prefix = `${LECTURE_CHECK_PREFIX}${file.lecture.id}:${q.ordinal}:`;
  requireValid(
    row.external_id === prefix + file.editionRevision.slice(0, 24),
    "강의 확인 문제 외부 키가 수록 판과 다릅니다.",
  );
  requireValid(
    row.family_key === prefix + file.editionRevision,
    "강의 확인 문제 문항류가 수록 판과 다릅니다.",
  );
  return { row, publicAssets, students };
}
export type BankRow = ReturnType<typeof projectQuestion>["row"] & {
  unit_id: string;
};

export const bankColumns = [
  "unit_id",
  "source_file",
  "question_number",
  "external_id",
  "family_key",
  "source",
  "pool",
  "direct_use_allowed",
  "review_status",
  "solution_source",
  "user_id",
  "origin_problem_id",
  "source_material_id",
  "question_group_key",
  "school",
  "subject",
  "exam_id",
  "score",
  "difficulty",
  "problem_type",
  "question_type",
  "content",
  "answer",
  "solution",
  "figure_source",
  "figure_svg",
  "figure_urls",
  "figure_dims",
  "figure_source_mm",
  "choice_figure_index",
] as const satisfies readonly (keyof BankRow)[];
