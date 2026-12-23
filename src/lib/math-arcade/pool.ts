import {
  splitBlankSentence,
  type ConceptBlankBank,
  type ConceptEntry,
} from "@/contracts/conceptBlank.contract";
import {
  BLANK_TREE,
  CONCEPT_BLANK_GRADES,
  getBlankSection,
  sectionTitleTex,
} from "@/lib/concept-blank/sections";
import { EXAMPLE_CONCEPTS } from "./exampleConcepts";
import type {
  ArcadeClozeItem,
  ArcadeConcept,
  ArcadePool,
  ArcadeTruthItem,
} from "./types";

/**
 * 수학 학습실의 재료 뽑기 — 개념 백지 은행의 ○× 와 빈칸 문장을 «대단원 하나치의 재료»(`ArcadePool`)로 바꾼다.
 *
 * 은행은 읽기만 한다. A(참·거짓)는 ○× 줄을 그대로, B(초성 빈칸)는 빈칸 문항(`clozeQuestion`)에서 **한글 낱말 빈칸 하나**를
 * 과녁으로 골라 나머지 빈칸을 답으로 채운 문장을 낸다.
 * 🔴 빈칸을 채우는 화면에는 답을 품은 글을 그리지 않는다(`AGENTS.md` «Student SRS redesign» 의 같은 규칙) — 그래서
 *    답이 문장에 이미 보이는 빈칸은 과녁으로 삼지 않고, 답을 품은 소단원 · 대단원 이름은 딱지로 쓰지 않는다.
 *
 * 순수 함수다 — 은행 파일을 부르지 않고 받은 은행으로만 일한다(서버가 그 학년의 은행을 읽어 넘긴다).
 */

export type ArcadeChapter = {
  /** `학년::대단원` — 예: `초5::1-2 약수와 배수`. */
  key: string;
  grade: string;
  /** 번호 뗀 이름 — 예: `약수와 배수`. 한 학년 안에서 겹칠 수 있다(초3 «곱셈» 이 1학기 · 2학기에 하나씩). */
  title: string;
  /** 교육과정에 적힌 이름 그대로 — 예: `1-2 약수와 배수`. */
  raw: string;
};

/**
 * 이름 앞의 번호 — 초등 «1-2 » · «1-2-1 », 중등 «1. ».
 * 번호 꼴(붙임표로 이은 수 · 점 찍은 수)만 뗀다: «1-5-1 1cm보다 작은 단위» 의 `1cm`, 번호 없는 «1000이 10개인 수» 는 이름이다.
 */
const NUMBERING = /^(?:\d+(?:-\d+)+|\d+\.)\s+/;

/** 이름 앞의 번호를 뗀다 — 번호가 없으면 그대로. */
export function stripNumbering(title: string): string {
  return title.replace(NUMBERING, "");
}

/** 고를 수 있는 대단원 — 개념 백지 은행이 채우는 학년(초3 ~ 중3)만, 교육과정 차례로. 부를 때마다 새 목록이다. */
export function arcadeChapters(): {
  grade: string;
  chapters: ArcadeChapter[];
}[] {
  const grades: readonly string[] = CONCEPT_BLANK_GRADES;
  return BLANK_TREE.filter((node) => grades.includes(node.grade)).map(
    (node) => ({
      grade: node.grade,
      chapters: node.chapters.map((chapter) => ({
        key: chapter.key,
        grade: chapter.grade,
        title: stripNumbering(chapter.title),
        raw: chapter.title,
      })),
    }),
  );
}

/** 처음 여는 대단원 — 시안이 이 대단원의 문장으로 그려져 있다. */
export const DEFAULT_ARCADE_CHAPTER = "초5::1-2 약수와 배수";

const CHAPTER_KEYS: ReadonlySet<string> = new Set(
  arcadeChapters().flatMap((grade) =>
    grade.chapters.map((chapter) => chapter.key),
  ),
);

/** 고를 수 있는 대단원의 열쇠인가 — 주소 · 요청으로 들어온 열쇠를 은행에 대기 전에 거른다. */
export function isArcadeChapter(key: string): boolean {
  return CHAPTER_KEYS.has(key);
}

/**
 * 한 대단원이 화면으로 보내는 재료의 기본 한도. 한 판은 10개라 이만큼이면 여러 판을 서로 다르게 낸다.
 * 재서 정한 값이 아니다 — 가장 큰 대단원(중1 «방정식» ○× 383개)을 통째로 보내지 않으려는 어림이다.
 */
export const ARCADE_TRUTH_LIMIT = 80;
export const ARCADE_CLOZE_LIMIT = 60;

/** 한도 — 안 주면 기본값, 0 이하는 0, 소수는 내림(`Infinity` 는 «전부»). */
const limitOf = (given: number | undefined, fallback: number) =>
  given === undefined || Number.isNaN(given)
    ? fallback
    : Math.max(0, Math.floor(given));

/** 교육과정에서의 소단원 차례 — 나무에 없는 소단원은 맨 뒤(안정 정렬이라 그 안에서는 은행에 처음 나온 차례). */
const sectionOrder = (section: string) =>
  getBlankSection(section)?.order ?? Number.MAX_SAFE_INTEGER;

/**
 * 소단원마다 돌아가며 하나씩 뽑는다 — 한도에 걸려도 모든 소단원이 들어가게.
 * 은행 차례대로 앞에서 자르면 앞 소단원의 문장만 남는다(소단원마다 ○× 가 14 ~ 22개씩 이어서 적혀 있다).
 * 소단원 안에서는 은행 차례 그대로다. 한도에 안 걸려도 같은 차례로 낸다 — 어디서 잘라도 소단원이 고르다.
 */
function takeAcrossSections<T>(
  rows: readonly { section: string; item: T }[],
  limit: number,
): T[] {
  const bySection = new Map<string, T[]>();
  for (const row of rows) {
    const group = bySection.get(row.section);
    if (group) group.push(row.item);
    else bySection.set(row.section, [row.item]);
  }
  const groups = [...bySection.entries()]
    .sort(([a], [b]) => sectionOrder(a) - sectionOrder(b))
    .map(([, group]) => group);
  const longest = Math.max(0, ...groups.map((group) => group.length));
  const taken: T[] = [];
  for (let turn = 0; turn < longest; turn++) {
    for (const group of groups) {
      if (taken.length >= limit) return taken;
      if (turn < group.length) taken.push(group[turn]!);
    }
  }
  return taken;
}

const tight = (text: string) => text.replace(/\s+/g, "");

/** 과녁이 되는 답 — 한글 2 ~ 7자, 띄어쓰기 없음. 한 글자는 초성이 곧 답에 가깝고, 여덟 자부터는 낱말이 아니라 구절이다. */
const TARGET_ANSWER = /^[가-힣]{2,7}$/;
/** 이 게임이 받는 답 — 한글 낱말을 공백으로 이은 것(수식 · 숫자 · 기호가 섞인 답은 자판으로 견줄 수 없다). */
const HANGUL_PHRASE = /^[가-힣]+(?:\s+[가-힣]+)*$/;

/** 인정 답 가운데 한글 · 공백만으로 된 것 — 견줄 때 공백을 지우므로 띄어쓰기만 다른 것은 하나로 친다. */
function hangulAnswers(answers: readonly string[]): string[] {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const answer of answers) {
    if (!HANGUL_PHRASE.test(answer) || seen.has(tight(answer))) continue;
    seen.add(tight(answer));
    kept.push(answer);
  }
  return kept;
}

/**
 * 조각을 한 글로 잇는다. 수식이 맞닿은 자리(`…$` + `$…`)는 한 수식으로 붙인다.
 * 은행 문장은 `$35=7\times${$5$}` · `{$6$}$\,\mathrm{cm}$` 처럼 수식 바로 옆에 수식 빈칸을 두는데, 답을 채워 그대로
 * 이으면 `$…$$…$` 가 된다. `$$` 는 읽는 쪽마다 뜻이 갈린다(2026-12-11 에 재 봄) — remark-math 만 거치면 닫는 표시로
 * 보지 않아 뒤 수식까지 한 덩이로 삼키고, 화면의 `MathText` 는 전처리가 두 수식으로 갈라 주지만 `7\times` 와 `5` 가
 * 따로 조판돼 간격이 어긋난다. 한 수식으로 붙이면 빈칸이 없던 문장 그대로다.
 * 수식 안의 공백은 조판에 영향이 없으므로 한 칸을 두고 잇는다(`\cdot` 뒤에 `b` 가 바로 붙으면 `\cdotb` 라는 없는 명령이 된다).
 */
function joinPieces(texts: readonly string[]): string {
  let joined = "";
  for (const text of texts)
    joined =
      joined.endsWith("$") && text.startsWith("$")
        ? `${joined.slice(0, -1)} ${text.slice(1)}`
        : joined + text;
  return joined;
}

/**
 * 개념 하나의 빈칸 문항에서 B 의 재료 하나 — 과녁은 **대표 답이 한글 2 ~ 7자인 첫 빈칸**이다.
 * 대표 답은 그 빈칸의 인정 답 첫째다(은행에서 문장에 적힌 낱말과 거의 언제나 같다). 다른 빈칸은 대표 답으로 채운다.
 * 답이 빈칸 밖의 글에 이미 보이면(공백을 지우고 견준다) 그 빈칸은 버리고 다음 한글 빈칸을 본다 — 맞는 빈칸이 없으면 null.
 */
function clozeItemOf(
  entry: ConceptEntry,
  sectionTitle: string,
  chapterTitle: string,
): ArcadeClozeItem | null {
  const question = entry.clozeQuestion;
  if (!question) return null;
  // 문장의 `{ }` 차례와 `acceptedAnswers` 의 차례가 같다(계약이 잠근다).
  let blank = 0;
  const parts = splitBlankSentence(question.sentence).map((piece) => {
    if (piece.kind === "text") return { text: piece.text, answers: null };
    // 인정 답은 앞뒤 공백을 걷고 본다 — 문장의 핵심어(`{ 약수 }`)를 계약이 그렇게 읽는다.
    const given = (question.acceptedAnswers[blank++] ?? []).map((each) =>
      each.trim(),
    );
    // 대표 답은 인정 답의 첫째다. 비어 있으면 문장의 핵심어로 묻는다 — 어느 쪽이든 그 낱말이 인정 답의 맨 앞이다.
    const text = given[0] || piece.text;
    return { text, answers: [text, ...given] };
  });
  for (let at = 0; at < parts.length; at++) {
    const { text: answer, answers } = parts[at]!;
    if (!answers || !TARGET_ANSWER.test(answer)) continue;
    const before = joinPieces(parts.slice(0, at).map((part) => part.text));
    const after = joinPieces(parts.slice(at + 1).map((part) => part.text));
    if (tight(before + after).includes(answer)) continue;
    // 딱지는 답을 품지 않는 이름까지 내려앉는다 — 소단원 → 대단원 → 없음.
    // 이 게임이 받지 않는 인정 답(«cm» 같은 것)도 본다: 받는 답이 아니어도 딱지에 적히면 귀띔이다.
    const holds = (name: string) =>
      answers.some((each) => {
        const needle = tight(each);
        return needle !== "" && tight(name).includes(needle);
      });
    const label =
      [sectionTitle, chapterTitle].find((name) => !holds(name)) ?? "";
    return {
      id: entry.id,
      label,
      before,
      after,
      answer,
      accepted: hangulAnswers(answers),
    };
  }
  return null;
}

/** 예·반례 문항이 묻는 개념의 뜻 문장 — 은행에서 빠진 개념은 null(문항은 그대로 나온다). */
function exampleConceptsOf(
  bank: ConceptBlankBank,
  chapterKey: string,
): (ArcadeConcept | null)[] {
  return (EXAMPLE_CONCEPTS[chapterKey]?.split(" ") ?? []).map((id) => {
    const entry = bank.concepts.find((each) => each.id === id);
    return entry
      ? {
          term: entry.term,
          text: joinPieces(
            splitBlankSentence(entry.definition).map((piece) => piece.text),
          ),
        }
      : null;
  });
}

/**
 * 대단원 하나치의 재료. `bank` 는 그 학년의 은행(기본 + 보강을 이은 것)이고, 소단원 열쇠가 `chapterKey + "::"` 로
 * 시작하는 줄만 쓴다. 한도(기본 ○× 80 · 빈칸 60)에 걸리면 소단원마다 돌아가며 뽑는다.
 * 재료가 없는 열쇠는 빈 재료를 돌려준다(던지지 않는다) — 열쇠를 거르는 일은 `isArcadeChapter` 가 한다.
 */
export function buildArcadePool(
  bank: ConceptBlankBank,
  chapterKey: string,
  limits?: { truth?: number; cloze?: number },
): ArcadePool {
  const prefix = `${chapterKey}::`;
  const cut = chapterKey.indexOf("::");
  const grade = cut < 0 ? "" : chapterKey.slice(0, cut);
  const chapterTitle = cut < 0 ? "" : stripNumbering(chapterKey.slice(cut + 2));
  // 딱지는 화면에 수식으로 그린다 — 이름의 날 수식(`y=ax^2+bx+c`)은 개념 백지와 같은 표로 수식 표시를 입힌다
  const sectionTitle = (section: string) =>
    stripNumbering(sectionTitleTex(section.slice(prefix.length)));

  const truth = bank.ox
    .filter((row) => row.section.startsWith(prefix))
    .map((row): { section: string; item: ArcadeTruthItem } => ({
      section: row.section,
      item: {
        id: row.id,
        label: sectionTitle(row.section),
        statement: row.statement,
        answer: row.answer,
        why: row.why,
      },
    }));
  const cloze = bank.concepts
    .filter((entry) => entry.section.startsWith(prefix))
    .flatMap((entry) => {
      const item = clozeItemOf(
        entry,
        sectionTitle(entry.section),
        chapterTitle,
      );
      return item ? [{ section: entry.section, item }] : [];
    });

  const exampleConcepts = exampleConceptsOf(bank, chapterKey);
  return {
    chapterKey,
    grade,
    chapterTitle,
    ...(exampleConcepts.some(Boolean) ? { exampleConcepts } : {}),
    truth: takeAcrossSections(
      truth,
      limitOf(limits?.truth, ARCADE_TRUTH_LIMIT),
    ),
    cloze: takeAcrossSections(
      cloze,
      limitOf(limits?.cloze, ARCADE_CLOZE_LIMIT),
    ),
  };
}
