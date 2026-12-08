import katex from "katex";
import { findExplicitTextbookName } from "../../src/lib/textbook/scripts/voiceCheck";
import { inspectSpeech } from "../../src/lib/textbook/scripts/voiceText";
import {
  DEFAULT_TEXTBOOK_LEAK_CORPUS,
  loadTextbookLeakIndex,
  type TextbookLeakIndex,
} from "../qa/concept-blank/textbookLeak";
import { readJson, runCli } from "./io";
import { findSection, type ManifestSection } from "./manifest";
import { draftSchema, formats, type Draft, type Format } from "./schema";

export type Finding = {
  code: string;
  message: string;
  format?: Format;
  id?: string;
  characterId?: string;
};
type Findings = { issues: Finding[]; signals: Finding[] };
const forbidden =
  /[!！~～〜]|\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;
const numericTokens =
  /[+＋−－-]?[0-9０-９]+(?:[,，][0-9０-９]{3}(?![0-9０-９]))*(?:[.．][0-9０-９]+)?/g;
const normalizeNumber = (value: string) =>
  value.normalize("NFKC").replaceAll(",", "").replace("−", "-");

export function loadSectionLeakIndex(
  directory = process.env.TEXTBOOK_LEAK_CORPUS ?? DEFAULT_TEXTBOOK_LEAK_CORPUS,
) {
  try {
    return loadTextbookLeakIndex(directory);
  } catch (error) {
    throw new Error(
      `교재 원문 누출 검사에 원문 JSON 폴더가 필요합니다. TEXTBOOK_LEAK_CORPUS를 지정하세요. ${String(error)}`,
    );
  }
}

function checkStructure(
  section: ManifestSection,
  draft: Draft,
  issues: Finding[],
) {
  const { dialogue, lecture } = draft;
  const { min, max } = section.dialogue;
  if (dialogue.length < min || dialogue.length > max) {
    issues.push({
      format: "dialogue",
      code: "dialogue-length",
      message: `대화 ${dialogue.length}차례 · 허용 ${min}~${max}차례`,
    });
  }
  const boards = dialogue.filter(({ kind }) => kind === "board");
  if (
    boards.length > 2 ||
    new Set(boards.map(({ lessonTitle }) => lessonTitle)).size !==
      boards.length ||
    boards.some(({ role }) => role !== "teacher")
  ) {
    issues.push({
      format: "dialogue",
      code: "board-count",
      message:
        "판서는 선생님만 쓰고 수업 묶음마다 하나, 소단원에 두 개까지 둡니다.",
    });
  }
  const checks = dialogue.filter(
    ({ purpose }) => purpose === "check-question" || purpose === "check-answer",
  );
  const [question, answer] = dialogue.slice(-2);
  if (
    checks.length !== 2 ||
    question?.purpose !== "check-question" ||
    question.role !== "teacher" ||
    question.kind !== "speech" ||
    answer?.purpose !== "check-answer" ||
    answer.role === "teacher" ||
    answer.kind !== "speech"
  ) {
    issues.push({
      format: "dialogue",
      code: "dialogue-check",
      message:
        "마지막 두 차례에 선생님의 확인 질문과 학생의 답을 한 번만 둡니다.",
    });
  }
  const studentCount = lecture.filter(
    (block) => block.kind === "say" && block.role !== "teacher",
  ).length;
  if (studentCount < 3 || studentCount > 6) {
    issues.push({
      format: "lecture",
      code: "lecture-student-count",
      message: `학생 발화 ${studentCount}번 · 허용 3~6번`,
    });
  }
  const lectureQuestions = lecture.filter(
    (block) => block.kind === "say" && block.purpose === "check-question",
  );
  const lectureAnswers = lecture.filter(
    (block) => block.kind === "say" && block.purpose === "check-answer",
  );
  const last = lecture.at(-1);
  const lectureQuestion = lectureQuestions[0];
  const endsWithCheck =
    last === lectureQuestion ||
    (lectureQuestion === lecture.at(-2) &&
      last?.kind === "say" &&
      last.role !== "teacher");
  if (
    lectureQuestions.length !== 1 ||
    lectureQuestion.kind !== "say" ||
    lectureQuestion.role !== "teacher" ||
    !endsWithCheck ||
    lectureAnswers.some((block) => block !== last || block === lectureQuestion)
  ) {
    issues.push({
      format: "lecture",
      code: "lecture-check",
      message:
        "강의 끝에 선생님 확인 질문을 한 번 둡니다. 답을 붙이면 마지막은 학생 발화입니다.",
    });
  }
}

/**
 * 그림 칸: 세 형식이 같은 그림을 `id`로 함께 쓴다. 스펙은 Codex가 도형 엔진으로 채우므로
 * 스펙이 없는 것은 막지 않고 «그릴 차례» 신호로 낸다. 저장은 스펙과 렌더가 있어야 한다.
 */
function checkFigures(draft: Draft, issues: Finding[], signals: Finding[]) {
  const ids = new Set<string>();
  for (const { id, spec } of draft.figures ?? []) {
    if (ids.has(id))
      issues.push({ code: "figure-id", id, message: "그림 id가 겹칩니다." });
    ids.add(id);
    if (!spec)
      signals.push({
        code: "figure-pending",
        id,
        message: "그림 스펙이 아직 없습니다. Codex가 도형 엔진으로 그립니다.",
      });
  }
  const used = new Set<string>();
  const place = (
    format: Format,
    id: string,
    ref: string | undefined,
    placed: boolean,
  ) => {
    if (!ref) return;
    if (!placed)
      issues.push({
        format,
        id,
        code: "figure-place",
        message:
          "그림은 판서 차례, 강의 판서 블록, 개념서 그림 블록에만 둡니다.",
      });
    if (!ids.has(ref))
      issues.push({
        format,
        id,
        code: "figure-ref",
        message: `없는 그림 ${ref}`,
      });
    used.add(ref);
  };
  for (const turn of draft.dialogue)
    place("dialogue", String(turn.turnId), turn.figure, turn.kind === "board");
  for (const block of draft.lecture)
    if (block.kind === "board")
      place("lecture", block.blockId, block.figure, true);
  for (const block of draft.book)
    if (block.kind === "figure") place("book", block.blockId, block.ref, true);
  for (const id of ids)
    if (!used.has(id))
      signals.push({
        code: "figure-unused",
        id,
        message: "어느 형식에서도 쓰지 않는 그림입니다.",
      });
}

function blockText(block: Draft[Format][number]): string[] {
  switch (block.kind) {
    case "head":
      return [block.title];
    case "sieve":
      return [];
    case "figure":
      return block.caption ? [block.caption] : [];
    case "box":
    case "math":
      return block.lines;
    case "steps":
      return block.items;
    case "example":
      return [block.label, block.problem, block.solution];
    default:
      return [block.markdown];
  }
}

const termText = (value: string) => value.replaceAll("**", "").trim();
const compactTerm = (value: string) =>
  termText(value)
    .normalize("NFC")
    .replace(/[{}\s]/g, "");
const namedLabel = (line: string) =>
  /^((?:\$[^$\n]*\$|[^$:：\n])+?)\s*[:：]/u.exec(line)?.[1] ??
  /^([가-힣\s]{1,40}?)(?:이란|란)\s/u.exec(line)?.[1];

function labelsFor(block: Draft[Format][number]): string[] {
  if (block.kind === "head") return [block.title];
  if (block.kind === "box")
    return block.lines.flatMap((line) => {
      const standalone = termText(line);
      const label =
        namedLabel(line) ??
        (standalone.length <= 30 &&
        !/[.!?。\n:：]/u.test(standalone) &&
        !/다$/u.test(standalone)
          ? standalone
          : undefined);
      return label ? [label] : [];
    });
  if (block.kind === "board" && "turnId" in block) {
    const lines = block.markdown
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    return lines.flatMap((line, i) => {
      const label = namedLabel(line);
      if (label) return [label];
      return i === 0 && !/[.!?。]/u.test(line) ? [line] : [];
    });
  }
  return [];
}

function outsideBankTerms(labels: Iterable<string>, bankTerms: string[]) {
  const includes = (value: string) =>
    bankTerms.some((source) => source.includes(compactTerm(value)));
  return [...new Set([...labels].map(termText))].filter((label) => {
    if (!/\p{L}/u.test(label.replace(/\$[^$]+\$/g, "")) || includes(label))
      return false;
    // A heading can join two known concepts with a conjunction or a bullet.
    const parts = label.split(/(?:[와과]\s+|\s*[·,]\s*)/u).filter(Boolean);
    return !parts.every(includes);
  });
}

export function checkManuscriptText(text: string, leak?: TextbookLeakIndex) {
  const inspected = inspectSpeech(text);
  const issues: Finding[] = [];
  if (inspected.unpairedMath)
    issues.push({
      code: "math-delimiter",
      message: "짝이 맞지 않거나 렌더되지 않는 $",
    });
  for (const token of inspected.math) {
    try {
      if (token.startsWith("$$") || token.endsWith("$$"))
        throw new Error("인라인 수식은 $ 하나로 감쌉니다.");
      katex.renderToString(token.slice(1, -1), { throwOnError: true });
    } catch (error) {
      issues.push({
        code: "math-render",
        message: `${token} · ${String(error)}`,
      });
    }
  }
  if (forbidden.test(inspected.prose))
    issues.push({
      code: "forbidden-character",
      message: "느낌표, 물결표 또는 이모지가 있습니다.",
    });
  const name = findExplicitTextbookName(inspected.visible);
  if (name)
    issues.push({ code: "explicit-name", message: `이름 직접 표기 «${name}»` });
  const hit = leak?.firstHit(text);
  if (hit)
    issues.push({ code: "textbook-leak", message: `교재 원문 창 «${hit}»` });
  return { inspected, issues };
}

export function checkSection(
  section: ManifestSection,
  input: unknown,
  leak?: TextbookLeakIndex,
): Findings & { draft?: Draft } {
  const issues: Finding[] = [];
  const signals: Finding[] = [];
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map(({ path, message }) => ({
        code: "schema",
        message: `${path.join(".")} · ${message}`,
      })),
      signals,
    };
  }
  const draft = parsed.data;
  checkStructure(section, draft, issues);
  checkFigures(draft, issues, signals);
  const required = new Set(
    [...section.concepts, ...section.misconceptions, ...section.written].map(
      ({ id }) => id,
    ),
  );
  const supplement = section.pool;
  const allowed = new Set([
    ...required,
    ...[
      ...supplement.concepts,
      ...supplement.misconceptions,
      ...supplement.written,
    ].map(({ id }) => id),
  ]);
  const bankTerms = [...section.concepts, ...supplement.concepts].flatMap(
    ({ term, statement }) => [compactTerm(term), compactTerm(statement)],
  );
  for (const { id, reason } of draft.uncovered ?? []) {
    signals.push({ code: "uncovered", id, message: reason });
    if (!allowed.has(id))
      issues.push({
        code: "unknown-cover",
        id,
        message: "은행 소단원에 없는 미수록 항목 ID",
      });
  }
  const tokens = new Map<
    Format,
    Record<"outside-number" | "math-number" | "formula", Set<string>>
  >();
  for (const format of formats) {
    const seen = new Set<string>();
    const covered = new Set<string>();
    const values = {
      "outside-number": new Set<string>(),
      "math-number": new Set<string>(),
      formula: new Set<string>(),
    };
    tokens.set(format, values);
    for (const block of draft[format]) {
      const id = String("turnId" in block ? block.turnId : block.blockId);
      if (seen.has(id))
        issues.push({
          format,
          id,
          code: "duplicate-id",
          message: "중복된 고정 ID",
        });
      seen.add(id);
      for (const cover of block.covers) {
        if (!allowed.has(cover))
          issues.push({
            format,
            id,
            code: "unknown-cover",
            message: `은행 소단원에 없는 항목 ${cover}`,
          });
        else covered.add(cover);
      }
      const labels = labelsFor(block);
      for (const text of [block.lessonTitle, ...blockText(block)]) {
        const { inspected, issues: textIssues } = checkManuscriptText(
          text,
          leak,
        );
        issues.push(...textIssues.map((issue) => ({ ...issue, format, id })));
        labels.push(...inspected.bold);
        inspected.numbers.forEach((value) =>
          values["outside-number"].add(normalizeNumber(value)),
        );
        for (const token of inspected.math) {
          values.formula.add(token.replace(/\s+/g, ""));
          for (const number of token.match(numericTokens) ?? [])
            values["math-number"].add(normalizeNumber(number));
        }
      }
      for (const term of outsideBankTerms(labels, bankTerms)) {
        signals.push({
          format,
          id,
          code: "outside-bank-term",
          message: `은행 밖 용어 «${term}»`,
        });
      }
      // A sieve size is instructional; a section heading's ordinal is layout metadata.
      if (block.kind === "sieve") values["math-number"].add(String(block.n));
    }
    for (const id of required) {
      if (!covered.has(id))
        issues.push({
          format,
          id,
          code: "missing-cover",
          message: "은행 항목을 덮는 covers가 없습니다.",
        });
    }
  }
  for (const [format, values] of tokens) {
    for (const kind of ["outside-number", "math-number", "formula"] as const) {
      const otherValues = new Set(
        formats
          .filter((other) => other !== format)
          .flatMap((other) => [...tokens.get(other)![kind]]),
      );
      const unique = [...values[kind]]
        .filter((value) => !otherValues.has(value))
        .sort();
      if (unique.length)
        signals.push({
          format,
          code: `${kind}-difference`,
          message: `이 형식에만 있는 표기 · ${unique.join(" · ")}`,
        });
    }
  }
  return { issues, signals, draft };
}

export function printFindings({ issues, signals }: Findings) {
  for (const [label, findings] of [
    ["막힘", issues],
    ["검토", signals],
  ] as const) {
    for (const { code, message, format, id, characterId } of findings) {
      console.error(
        [label, code, format, characterId, id, message]
          .filter(Boolean)
          .join(" · "),
      );
    }
  }
  console.error(`막힘 ${issues.length}건 · 검토 신호 ${signals.length}건`);
}

runCli(import.meta.url, ([grade, sectionKey, file, ...extra]) => {
  if (!grade || !sectionKey || !file || extra.length)
    throw new Error(
      "사용법  tsx scripts/textbook-formats/checkSection.ts <grade> <sectionKey> <원고.json>",
    );
  const result = checkSection(
    findSection(grade, sectionKey),
    readJson(file),
    loadSectionLeakIndex(),
  );
  printFindings(result);
  if (result.issues.length) process.exitCode = 1;
});
