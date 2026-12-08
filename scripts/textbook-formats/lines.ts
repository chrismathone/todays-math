/**
 * 줄 원고 → `draftSchema` 원고(JSON).
 *
 *   npx tsx scripts/textbook-formats/lines.ts <줄 원고.txt> <draft.json>
 *
 * JSON 을 손으로 쓰면 `\\frac` 이스케이프와 `lessonTitle` · `covers` 되풀이에서 실수가 난다.
 * 한 줄에 블록 하나를 쓰고 이 도구로 바꾼다. 결과는 `draftSchema`로 거른다. 틀린 줄이 하나라도
 * 있으면 «줄 N: 까닭»을 모두 내고 파일을 쓰지 않는다(끝 코드 1).
 *
 * ── 줄 꼴 ──────────────────────────────────────────────────────────────
 * 빈 줄과 `#`로 시작하는 줄은 건너뛴다.
 *
 *   @section m3 05-03            소단원. 짧은 id(`c1` · `xo4`)에 `m3-05-03-`를 붙인다. 맨 위에 둔다.
 *   @figure f1 medium | 그릴 것 | 한 문장 alt
 *                                그림 칸(`figures[]`). 크기는 small · medium · wide. 첫 `|`과
 *                                마지막 `|` 사이가 request 다(request 안의 `$|x|$`는 그대로 된다).
 *   @dialogue · @lecture · @book 아래 줄의 형식. 형식을 바꾸면 `==`를 다시 쓴다.
 *   == 수업 묶음 제목            아래 블록의 `lessonTitle`.
 *   @uncovered c2 | 까닭          `uncovered[]`.
 *
 * 블록 줄은 `머리 | covers | 본문`이다. 첫 두 `|`로 가르므로 본문에는 `|`를 써도 된다.
 * covers 는 빈칸으로 나눈 id 다(짧은 id 또는 `m1-01-01-a1` 같은 온 id). 없으면 비워 둔다.
 *
 * 본문 표지: `¶` 문단 나눔(빈 줄) · `↵` 줄 바꿈 · `¦` 줄 · 항목 나눔(math · steps · box)
 *           · `⇥` 예제의 문제와 풀이 나눔.
 *
 * 대화 (@dialogue) 머리: `<turnId> <역할> [표정] [목적] [그림]`
 *   역할 T(선생님) · S1 · S2 · B(판서 — 선생님). 표정 n · q · t · a(neutral · question
 *   · thinking · aha, 없으면 n). 목적 opening · explanation · example · misconception
 *   · correction · check-question · check-answer(없으면 explanation). 표정 · 목적 · 그림은
 *   차례가 없다. 그림 `f1`은 판서(B) 줄에만 건다.
 *     3 T a explanation | c1 o1 | 맞아. 첫 문단¶둘째 문단
 *     16 B f1 | | **일반 삼각형의 변의 길이 구하기**¶수선을 긋는다
 *
 * 강의 (@lecture) 머리: `<blockId> <꼴> …`
 *     l1 say T n | c1 | 선생님 문단              (say <역할> [표정] [목적])
 *     l2 say S2 q | | 학생 물음
 *     l9 say T q check-question | | 확인 질문
 *     l3 math | | $a=b$¦$b=c$                    (줄마다 수식 한 줄)
 *     l6 steps | xc21 | 첫 걸음¦둘째 걸음
 *     l11 board f1 | | **판서 첫 줄**¶둘째 줄       (그림은 board 에만)
 *
 * 개념서 (@book) 머리: `<blockId> <꼴> …`
 *     b1 head 1 | | 머리 제목                      (head <번호>)
 *     b2 text | c1 | 설명 · note · see 도 같은 꼴
 *     b3 box | c1 | 첫 줄¦둘째 줄
 *     b4 steps | | 첫 걸음¦둘째 걸음
 *     b5 example 예제 1 | c6 | 문제⇥풀이            (example <꼬리표…>)
 *     b6 sieve 30 | |                              (에라토스테네스의 체, n)
 *     b8 figure f1 | | 캡션                        (캡션은 없어도 된다)
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runCli, writeJson } from "./io";
import { draftSchema, sectionKeySchema, type Draft } from "./schema";

export type LineError = { line: number; message: string };
type Format = "dialogue" | "lecture" | "book";
type Block = Record<string, unknown>;

const turnShape = draftSchema.shape.dialogue.element.shape;
const expressions: readonly string[] = turnShape.expression.options;
const purposes: readonly string[] = turnShape.purpose.options;
const shortExpressions: Record<string, string> = {
  n: "neutral",
  q: "question",
  t: "thinking",
  a: "aha",
};
const roles: Record<string, string> = {
  T: "teacher",
  S1: "student1",
  S2: "student2",
};
const figureToken = /^f\d+$/;

const md = (text: string) =>
  text.trim().replaceAll("¶", "\n\n").replaceAll("↵", "\n");
const split = (text: string) => text.split("¦").map(md);

/** 줄 원고를 읽는다. 틀린 줄이 있으면 `draft` 없이 `errors`만 낸다. */
export function parseDraftLines(text: string): {
  draft?: Draft;
  errors: LineError[];
} {
  const errors: LineError[] = [];
  const blocks: Record<Format, Block[]> = {
    dialogue: [],
    lecture: [],
    book: [],
  };
  const figures: Block[] = [];
  const uncovered: Block[] = [];
  const origin: Record<string, number[]> = {
    dialogue: [],
    lecture: [],
    book: [],
    figures: [],
    uncovered: [],
  };
  let prefix: string | undefined;
  let format: Format | undefined;
  let lesson: string | undefined;

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1;
    const before = errors.length;
    const fail = (message: string): void => {
      errors.push({ line, message });
    };
    const id = (token: string) => {
      if (token.includes("-")) return token;
      if (!prefix)
        fail(
          `짧은 id ${token}을 쓰려면 @section <grade> <sectionKey>가 먼저 와야 합니다.`,
        );
      return `${prefix ?? ""}${token}`;
    };
    const text = raw.trimEnd();
    if (!text.trim() || text.startsWith("#")) return;

    if (text.startsWith("@")) {
      const [word = "", ...rest] = text.trim().split(/\s+/);
      const tail = text.trim().slice(word.length);
      if (word === "@section") {
        const [grade = "", key = ""] = rest;
        if (
          rest.length !== 2 ||
          !/^(?:e[3-6]|m[1-3])$/.test(grade) ||
          !sectionKeySchema.safeParse(key).success
        )
          return fail(
            "@section <grade> <sectionKey> 꼴이 아닙니다(예: @section m3 05-03).",
          );
        prefix = `${grade}-${key}-`;
      } else if (
        word === "@dialogue" ||
        word === "@lecture" ||
        word === "@book"
      ) {
        format = word.slice(1) as Format;
        lesson = undefined;
      } else if (word === "@figure") {
        const first = tail.indexOf("|");
        const last = tail.lastIndexOf("|");
        if (first < 0 || last === first)
          return fail("@figure <id> <크기> | 그릴 것 | alt 꼴이 아닙니다.");
        const [figureId, size, ...extra] = tail
          .slice(0, first)
          .trim()
          .split(/\s+/);
        if (extra.length)
          return fail(`@figure 머리에 남는 말 ${extra.join(" ")}`);
        figures.push({
          id: figureId,
          size,
          request: md(tail.slice(first + 1, last)),
          alt: md(tail.slice(last + 1)),
        });
        origin.figures.push(line);
      } else if (word === "@uncovered") {
        const bar = tail.indexOf("|");
        if (bar < 0) return fail("@uncovered <id> | 까닭 꼴이 아닙니다.");
        uncovered.push({
          id: id(tail.slice(0, bar).trim()),
          reason: md(tail.slice(bar + 1)),
        });
        origin.uncovered.push(line);
      } else
        fail(
          `모르는 지시 ${word}(@section · @figure · @dialogue · @lecture · @book · @uncovered).`,
        );
      return;
    }
    if (text.startsWith("==")) {
      lesson = text.slice(2).trim();
      if (!lesson) fail("== 뒤에 수업 묶음 제목이 없습니다.");
      return;
    }

    if (!format)
      return fail(
        "@dialogue · @lecture · @book 가운데 하나가 먼저 와야 합니다.",
      );
    if (!lesson)
      return fail(
        "== 수업 묶음 제목이 먼저 와야 합니다(형식을 바꾸면 다시 씁니다).",
      );
    const first = text.indexOf("|");
    const second = text.indexOf("|", first + 1);
    if (first < 0 || second < 0)
      return fail(
        "`머리 | covers | 본문` 꼴이 아닙니다 — `|`가 둘 있어야 합니다.",
      );
    const tokens = text.slice(0, first).trim().split(/\s+/);
    const covers = text
      .slice(first + 1, second)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(id);
    const body = text.slice(second + 1);
    const common = { lessonTitle: lesson, covers };

    const figure = tokens.filter((token) => figureToken.test(token));
    const words = tokens.filter((token) => !figureToken.test(token));
    if (figure.length > 1) fail(`그림이 둘입니다: ${figure.join(" ")}`);
    const figureOnly = (allowed: boolean) => {
      if (figure.length && !allowed)
        fail(
          `그림 ${figure[0]}은 대화 판서(B) · 강의 board · 개념서 figure 줄에만 겁니다.`,
        );
      return allowed && figure[0] ? { figure: figure[0] } : {};
    };
    /** 표정 · 목적을 차례 없이 가른다. */
    const marks = (rest: string[]) => {
      let expression: string | undefined;
      let purpose: string | undefined;
      for (const token of rest) {
        const asExpression = shortExpressions[token] ?? token;
        if (expressions.includes(asExpression)) {
          if (expression) fail(`표정이 둘입니다: ${token}`);
          expression = asExpression;
        } else if (purposes.includes(token)) {
          if (purpose) fail(`목적이 둘입니다: ${token}`);
          purpose = token;
        } else
          fail(
            `모르는 표지 ${token}(표정 n · q · t · a, 목적 ${purposes.join(" · ")}).`,
          );
      }
      return { expression: expression ?? "neutral", purpose };
    };
    const role = (token: string | undefined) => {
      const value = token ? roles[token] : undefined;
      if (!value) fail(`모르는 역할 ${token ?? "(없음)"}(T · S1 · S2 · B).`);
      return value;
    };

    let block: Block | undefined;
    if (format === "dialogue") {
      const [turnId = "", who, ...rest] = words;
      if (!/^\d+$/.test(turnId))
        fail(`turnId ${turnId}는 양의 정수여야 합니다.`);
      const board = who === "B";
      const speaker = board ? "teacher" : role(who);
      const { expression, purpose } = marks(rest);
      block = {
        turnId: Number(turnId),
        kind: board ? "board" : "speech",
        role: speaker,
        expression,
        purpose: purpose ?? "explanation",
        ...common,
        markdown: md(body),
        ...figureOnly(board),
      };
    } else {
      const [blockId, kind, ...rest] = words;
      const head = { kind, blockId, ...common };
      const noMore = () => {
        if (rest.length) fail(`${kind} 머리에 남는 말 ${rest.join(" ")}`);
      };
      if (format === "lecture") {
        if (kind === "say") {
          const [who, ...more] = rest;
          const speaker = role(who);
          const { expression, purpose } = marks(more);
          block = {
            ...head,
            role: speaker,
            expression,
            ...(purpose ? { purpose } : {}),
            markdown: md(body),
          };
          figureOnly(false);
        } else if (kind === "math" || kind === "steps") {
          noMore();
          figureOnly(false);
          block = {
            ...head,
            [kind === "math" ? "lines" : "items"]: split(body),
          };
        } else if (kind === "board") {
          noMore();
          block = { ...head, markdown: md(body), ...figureOnly(true) };
        } else
          fail(
            `모르는 강의 블록 ${kind ?? "(없음)"}(say · math · steps · board).`,
          );
      } else if (kind === "figure") {
        noMore();
        if (!figure[0]) fail("figure 줄에는 그림 id(f1)가 있어야 합니다.");
        const caption = md(body);
        block = { ...head, ref: figure[0], ...(caption ? { caption } : {}) };
      } else {
        figureOnly(false);
        if (kind === "head" || kind === "sieve") {
          const [n, ...more] = rest;
          if (more.length) fail(`${kind} 머리에 남는 말 ${more.join(" ")}`);
          block =
            kind === "head"
              ? { ...head, n: Number(n), title: md(body) }
              : { ...head, n: Number(n) };
        } else if (kind === "text" || kind === "note" || kind === "see") {
          noMore();
          block = { ...head, markdown: md(body) };
        } else if (kind === "box" || kind === "steps") {
          noMore();
          block = {
            ...head,
            [kind === "box" ? "lines" : "items"]: split(body),
          };
        } else if (kind === "example") {
          const parts = body.split("⇥");
          if (parts.length !== 2)
            fail("예제는 `문제⇥풀이` 꼴로 ⇥가 하나 있어야 합니다.");
          block = {
            ...head,
            label: rest.join(" "),
            problem: md(parts[0] ?? ""),
            solution: md(parts[1] ?? ""),
          };
        } else
          fail(
            `모르는 개념서 블록 ${kind ?? "(없음)"}(head · text · note · see · box · steps · example · sieve · figure).`,
          );
      }
    }
    if (block && errors.length === before) {
      blocks[format].push(block);
      origin[format]!.push(line);
    }
  });

  const result = draftSchema.safeParse({
    ...(figures.length ? { figures } : {}),
    ...blocks,
    ...(uncovered.length ? { uncovered } : {}),
  });
  if (!result.success)
    for (const { path, message } of result.error.issues) {
      const [key, index, ...field] = path;
      const line =
        typeof key === "string" && typeof index === "number"
          ? origin[key]?.[index]
          : undefined;
      errors.push(
        line
          ? {
              line,
              message: `${field.map(String).join(".") || String(key)} ${message}`,
            }
          : {
              line: 0,
              message: `${path.map(String).join(".") || "원고"} ${message}`,
            },
      );
    }
  if (errors.length || !result.success)
    return { errors: errors.sort((a, b) => a.line - b.line) };
  const { figures: drawn, uncovered: left, ...formats } = result.data;
  return {
    draft: {
      ...(drawn ? { figures: drawn } : {}),
      ...formats,
      ...(left ? { uncovered: left } : {}),
    },
    errors: [],
  };
}

export function describeDraft(draft: Draft) {
  const boards = draft.dialogue.filter(({ kind }) => kind === "board").length;
  const students = draft.lecture.filter(
    (block) => block.kind === "say" && block.role !== "teacher",
  ).length;
  return `대화 ${draft.dialogue.length}(판서 ${boards}) · 강의 ${draft.lecture.length}(학생 ${students}) · 개념서 ${draft.book.length} · 그림 ${draft.figures?.length ?? 0}`;
}

/** 줄 원고 파일을 원고 JSON 으로 쓴다. 틀린 줄이 있으면 쓰지 않고 «줄 N: 까닭»으로 끝낸다. */
export function convertDraftLines(source: string, output: string) {
  const { draft, errors } = parseDraftLines(readFileSync(source, "utf8"));
  if (!draft)
    throw new Error(
      errors
        .map(({ line, message }) =>
          line ? `줄 ${line}: ${message}` : `원고 전체: ${message}`,
        )
        .join("\n"),
    );
  writeJson(output, draft);
  return describeDraft(draft);
}

runCli(import.meta.url, ([source, output, ...extra]) => {
  if (!source || !output || extra.length)
    throw new Error(
      "사용법  tsx scripts/textbook-formats/lines.ts <줄 원고.txt> <draft.json>",
    );
  console.log(convertDraftLines(resolve(source), resolve(output)));
});
