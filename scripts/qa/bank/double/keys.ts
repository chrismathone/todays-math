/** 같은 문항인가를 가르는 열쇠와, 문항 하나를 싣기 전에 보는 검사. DB 도 엔진도 부르지 않는다. */
import { createHash } from "node:crypto";
import katex from "katex";
import { figurelessPointer } from "../../../../src/lib/engine/figurelessRow";
import { hasRealAnswer } from "../../../../src/lib/missingAnswer";
import { normalizeTaskText } from "../../../../src/lib/examStudy/identity";
import { hasBareTex } from "../../../../src/lib/problem/bareTex";
import { CHOICE_MARKS } from "../../../../src/lib/problem/choiceCountRule";
import { deadBackslashHits } from "../../../../src/lib/problem/latexIntegrity";
import { parseProblemContent } from "../../../../src/lib/problem/parseProblemContent";
import { classifyFormat } from "../../../../src/lib/problem/provenance";
import { solutionEquationErrors } from "./equations";

export const sha = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const norm = (s: string) => s.replace(/\s+/g, " ").trim();

/** 글자까지 같은 문항 — 본문 · 정답 · 그림. */
export const strictKey = (content: string, answer: string, figure: string) =>
  sha(`${norm(content)}||${norm(answer)}||${figure}`);

/**
 * 사실상 같은 문항 — 한 유형 안에서 **쓰인 수의 모음과 답과 그림이 같으면** 같다고 본다.
 * 수의 차례만 바꾼 것(3+5 와 5+3), 사람 · 물건 이름만 바꾼 것이 여기서 하나로 접힌다.
 * 수가 없는 개념 문항은 글자로 가른다. 다른 문항을 같다고 볼 수는 있어도(버릴 뿐이다) 그 반대는 줄인다.
 */
export function semanticKey(
  family: string,
  content: string,
  answer: string,
  figure: string,
) {
  const numbers = (content.match(/\d+(?:\.\d+)?/g) ?? []).sort().join(",");
  return sha(
    `${family}||${numbers || norm(content)}||${norm(answer)}||${figure}`,
  );
}

/** 수를 지운 발문의 뼈대 — 유형 안에서 조건 · 물음의 갈래가 몇인지 셀 때 쓴다. */
export const skeleton = (content: string) =>
  norm(content.split("①")[0]!).replace(/-?\d+(?:\.\d+)?/g, "#");

const mathOk = new Map<string, boolean>();
function rendersMath(math: string) {
  let ok = mathOk.get(math);
  if (ok === undefined) {
    try {
      katex.renderToString(math, { throwOnError: true, strict: "ignore" });
      ok = true;
    } catch {
      ok = false;
    }
    if (mathOk.size > 200_000) mathOk.clear();
    mathOk.set(math, ok);
  }
  return ok;
}

/** «은» · «을» 앞에 받침이 없어도 맞는 말 — 활용형(이은 · 그은 · 부을), 이름(다은), 낱말(가을 · 마을). */
const OPEN_STEMS = new Set(
  "이 연이 그 모 지 짝지 부 나 다 가 마 노 고 늦가".split(" "),
);
/**
 * 받침 없는 말 뒤의 «은» · «을»(증가은, 카드을). 거꾸로(받침 있는 말 뒤의 «는»)는
 * «있는» 같은 활용과 못 갈라서 보지 않는다.
 */
export function wrongParticles(text: string): string[] {
  return [...text.matchAll(/([가-힣]+)[은을](?=[\s,.]|$)/g)]
    .filter(
      ([, word]) =>
        (word!.charCodeAt(word!.length - 1) - 0xac00) % 28 === 0 &&
        !OPEN_STEMS.has(word!) &&
        !word!.endsWith("마"), // 솔마을 · 별마을
    )
    .map((m) => m[0]);
}

const UNUSUAL: [name: string, anywhere: boolean, pattern: RegExp][] = [
  ["unit-coefficient", true, /(?<![\d.\\a-zA-Z{,])[01](?:[a-z](?![a-z])|\\pi)/],
  ["unit-coefficient", false, /(?<![\d.])1\\sqrt/],
  ["unit-exponent", false, /\^\{?1\}?(?![\d.,{])/],
  ["unit-denominator", false, /\\d?frac\{[^{}]*\}\{1\}/],
  ["italic-unit", true, /\d ?(?:kg|cm|km|mL|mm)(?![a-z])/],
];
/**
 * 값은 맞아도 교재에 안 쓰는 표기 — «0x+40» · «1\sqrt{10}» 같은 오답 보기, 기울어진 단위 «$54 kg$»,
 * 한 보기 안에서 되풀이된 수 «18, 18». `anywhere` 가 아니면 보기만 본다(서술형은 일부러 묻기도 한다).
 */
export function unusualNotation(content: string, answer: string): string[] {
  const at = content.indexOf("①");
  const choices = at < 0 ? "" : content.slice(at);
  const math = (text: string) =>
    (text.match(/\$[^$]*\$/g) ?? []).map((m) =>
      m.replace(/\\(?:mathrm|text)\{[^}]*\}/g, ""),
    );
  const out = UNUSUAL.filter(([, anywhere, pattern]) =>
    math(anywhere ? `${content}\n${answer}` : choices).some((m) =>
      pattern.test(m),
    ),
  ).map(([name]) => name);
  if (
    choices.split(/[①②③④⑤]/).some((choice) => {
      const parts = choice
        .replace(/\$/g, "")
        .trim()
        .split(/,\\? /)
        .map((part) => part.trim());
      return (
        parts.every((part) => /^[\d.]+$/.test(part)) &&
        new Set(parts).size < parts.length
      );
    })
  )
    out.push("repeated-in-choice");
  return out;
}

/** 한글 없는 라벨은 TeX 로 조판된다. 거기서 «~» 는 빈칸이라 «10 ~ 20» 이 «10 20» 으로 찍힌다. */
export const lostTilde = (svg: string | null) =>
  /data-label="[^"]*~/.test(svg ?? "");

export type Printed = {
  externalId: string;
  familyKey: string;
  questionType: string;
  problemType: string;
  content: string;
  answer: string;
  solution: string;
  hasFigure: boolean;
  /** 객관식이면 번호가 가리켜야 하는 값. 엔진이 처음부터 객관식으로 낸 것은 null. */
  choiceValue: string | null;
};

const FORMAT = {
  객관식: "multiple_choice",
  단답형: "short_answer",
  서술형: "descriptive",
} as Record<string, string>;

/** 비어 있으면 통과. 규칙은 앱이 쓰는 함수를 그대로 부르고 여기서 옮겨 적지 않는다. */
export function printedErrors(q: Printed): string[] {
  const errors: string[] = [];
  const texts = [q.content, q.answer, q.solution];
  if (q.externalId.length > 120) errors.push("external-id-length");
  if (!hasRealAnswer(q.answer) || !q.content.trim() || !q.solution.trim())
    errors.push("empty-field");
  if (
    texts.some((t) => /\b(?:NaN|undefined|null|Infinity)\b|\[object|\0/.test(t))
  )
    errors.push("broken-value");
  if (texts.some((t) => deadBackslashHits(t).length))
    errors.push("dead-backslash");
  if (texts.some(hasBareTex)) errors.push("bare-tex");
  if (texts.some((t) => (t.match(/(?<!\\)\$/g)?.length ?? 0) % 2))
    errors.push("math-delimiter");
  else if (
    texts.some((t) =>
      [...t.matchAll(/\$\$([^$]+)\$\$|\$([^$]+)\$/g)].some(
        (m) => !rendersMath(m[1] ?? m[2]!),
      ),
    )
  )
    errors.push("katex");
  if (figurelessPointer(q.hasFigure, q.content)) errors.push("figure-missing");
  if (classifyFormat(q) !== FORMAT[q.questionType]) errors.push("format");
  if (q.questionType === "객관식") {
    const { choices } = parseProblemContent(q.content);
    const clean = choices.map(normalizeTaskText);
    // «모두 고르시오»는 번호가 둘 이상이다(③, ④).
    const marks = q.answer.split(",").map((m) => m.trim());
    const at = CHOICE_MARKS.findIndex((mark) => mark === marks[0]);
    if (
      clean.length !== 5 ||
      new Set(clean).size !== 5 ||
      new Set(marks).size !== marks.length ||
      marks.some((m) => !CHOICE_MARKS.some((mark) => mark === m))
    )
      errors.push("choices");
    else if (
      q.choiceValue !== null &&
      clean[at] !== normalizeTaskText(q.choiceValue)
    )
      errors.push("choice-answer");
  }
  errors.push(...unusualNotation(q.content, q.answer));
  if (texts.some((t) => wrongParticles(t).length)) errors.push("particle");
  if (solutionEquationErrors(q.solution).length)
    errors.push("solution-equation");
  return errors;
}

export const payloadSha256 = (row: {
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
}) =>
  sha(JSON.stringify([row.content, row.answer, row.solution, row.figureSvg]));

/** 같은 문항은 몇 번을 준비해도 같은 id — 끊긴 적재를 다시 돌려도 두 벌이 안 생긴다. */
export function stableId(externalId: string) {
  const h = sha(`bank-double:${externalId}`);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
