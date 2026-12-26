/**
 * 지문 엔진의 기계 검사 — 배정과 원고가 맞는지, 규칙으로 가를 수 있는 것은 모두 여기서 막는다. 돌려주는 글은 쓰는 이에게
 * 그대로 간다. 뜻을 읽어야 하는 것(정답이 둘인가 · 영어가 어색한가)은 다음 걸음인 «답을 안 보고 풀기»가 본다.
 */
import { askedTooEarly } from "../item-engine/middlePoints";
import { CURRICULUM_ELEMENTARY } from "../text/basicWords";
import { lemmaCandidates } from "../text/vocabulary";
import {
  readingGrade,
  textShape,
  vocabularyOf,
  wordCount,
  wordOverlap,
} from "../text/measure";
import { englishTokens } from "../text/words";
import {
  answerOf,
  chartToDraw,
  choicesOf,
  marksOf,
  marksWanted,
  oddMark,
  originalsOf,
  partOrder,
  piecesOf,
  tidy,
  type UnitDraft,
} from "./item";
import { HARD_GRAMMAR, hardGrammarIn } from "./beyondGrammar";
import {
  BEYOND_GRADE_MAX,
  HARD_GRAMMAR_MAX,
  knownWords,
  middleWordList,
} from "./middle";
import {
  HIGH_WORDS,
  highWordsFor,
  READING_GRADES,
  WORD_HEIGHTS,
  type UnitSlot,
} from "./plan";
import {
  isMiddle,
  isOpen,
  LEVEL_KO,
  LEVEL_STEPS,
  typeSpec,
  type MiddleGrade,
} from "./types";

/** 교육과정이 권한 «기본 어휘 90% 이상» */
export const BEYOND_BASIC_MAX = 0.1;
/** 길이는 배정한 폭에서 이만큼까지 벗어나도 된다 */
const LENGTH_SLACK = 0.05;
/** 익힐 낱말의 바닥 [고등학교, 중학교] — 중학교 글은 짧다 */
const MIN_TARGET_WORDS = [4, 3] as const;
/**
 * 도표 글에는 바닥을 두지 않는다 — 다섯 문장이 다 수치라 넷을 채우려면 첫 문장에 꾸미는 말이 붙고(고2 묶음 7: whose products would melt
 * should a package …), 둘로 낮춰도 빼 달라고 연 글에 새 꾸밈말이 들어왔다(중3-8-31: which 30 percent of teenagers click on).
 */
export const MIN_CHART_WORDS = 0;
/** 이보다 짧은 글은 읽기 학년이 크게 흔들려 재지 않는다 [고등학교, 중학교] */
const SHAPE_WORDS = [100, 50] as const;
const HANGUL = /[가-힣]/;
/** 정답이 글의 낱말을 빌리는지가 뜻을 갖지 않는 유형 */
const NOT_REWORDED: readonly string[] = [
  "mood",
  "dialogue_blank",
  "definition",
  "unanswerable",
];
/** 해설에 쓰지 않는 말 — 번호와 글 속 이름은 지면에서 바뀐다. 만드는 사정도 적지 않는다. */
const SYMBOLS = /[①-⑤㉠-㉤]|\([a-e]\)|(?:^|[^\d])[1-5]번/;
const BACKSTAGE =
  /정답 자리|배정(?:표|(?:한|된|받은) (?:낱말|숙어|문법|유형|자리|이름|길이))|쓰는 이(?=[가는를의도에\s.,]|$)|출제자|오답으로 만들|칸 조건|표시 [1-5]/;

const flat = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 사이가 벌어지는 자리 — 낱말 하나에서 열 */
const GAP = "(?:[\\w'-]+,? ){1,10}?";
/** 글자 그대로는 못 찾는 숙어 — 목록에 적힌 이름 → 글에서 찾는 꼴 */
const LOOSE: Record<string, string> = {
  "not only A but (also) B": `not only ${GAP}but`,
  "help A (to)": "help(?:s|ed|ing)? (?:[\\w'-]+ ){1,4}(?:to )?[a-z]+",
  "allow / enable A to": `(?:allow|enabl)\\w* ${GAP}to`,
  "prevent / keep A from": `(?:prevent|keep|kept|stop|protect)\\w* ${GAP}from`,
  "regard / view / see A as B": `(?:regard|view|see|saw)\\w* ${GAP}as`,
  "so + 형용사 + that": "so [a-z]+ (?:[a-z]+ ){0,3}that",
  "too + 형용사 + to": "too [a-z]+ (?:for \\w+ )?to",
  "It ~ that 강조 · 가주어": `it (?:is|was) ${GAP}that`,
  "spend 시간 -ing": `sp(?:end|ent)\\w* ${GAP}[a-z]+ing`,
  "the 비교급, the 비교급": `the (?:more|less|\\w+er) ${GAP}the (?:more|less|\\w+er)`,
  "no matter what/how": "no matter (?:what|how|where|who|when|which)",
  "to some extent": "to some (?:extent|degree)",
};
/** 글에 그 숙어가 있는가. A 는 낱말 몇 개를 건너뛰고, one's 는 소유격 어느 것이나, 첫 낱말은 굴절한 꼴도 본다. */
export function hasPhrase(text: string, phrase: string): boolean {
  const whole = flat(text);
  if (LOOSE[phrase])
    return new RegExp(`\\b${LOOSE[phrase]}\\b`, "i").test(whole);
  const [head, ...rest] = phrase.split(" ");
  const tail = rest
    .filter((word, i) => word !== "B" || i < rest.length - 1)
    .map((word) =>
      word === "A"
        ? GAP
        : word === "one's"
          ? "(?:my|your|his|her|its|our|their|one's) "
          : `${escape(word)} `,
    )
    .join("")
    .trimEnd();
  const after = new RegExp(`^ ${tail}\\b`, "i");
  return [...whole.matchAll(/[a-z']+/gi)].some(
    ({ 0: word, index }) =>
      lemmaCandidates(word).includes(head.toLowerCase()) &&
      after.test(whole.slice(index + word.length)),
  );
}
/** 글에 실제로 든 익힐 낱말 · 숙어 */
export function targetsIn(slot: UnitSlot, texts: readonly string[]) {
  const lemmas = new Set(
    texts.flatMap(englishTokens).flatMap((token) => lemmaCandidates(token)),
  );
  return {
    words: [
      ...new Set([
        ...slot.targetWords,
        ...(highWordsFor(slot).length ? HIGH_WORDS : []),
      ]),
    ].filter((word) => lemmas.has(word.toLowerCase())),
    phrases: slot.targetPhrases.filter((phrase) =>
      texts.some((text) => hasPhrase(text, phrase)),
    ),
  };
}

/** 문항 표에 실을 잰 값 */
/** 중학교 글 하나의 뜻풀이 수 — 넘으면 학생 지면이 낱말장이 된다 */
const GLOSSARY_MAX = 16;
/**
 * 뜻풀이가 많으면 초등 낱말부터, 그다음 이미 배운 말을 뒤에서부터 뺀다. 익힐 낱말 · 숙어 · 그 학년까지의 낱말 밖은 남긴다. 많지
 * 않으면 그대로 둔다 — 아는 낱말을 다른 뜻으로 쓴 것(lower 낮추다)이 있다.
 */
export function trimGlossary(slot: UnitSlot, draft: UnitDraft): UnitDraft {
  if (!isMiddle(slot.grade) || draft.glossary.length <= GLOSSARY_MAX)
    return draft;
  const targets = new Set(targetsIn(slot, originalsOf(draft)).words);
  const known = knownWords(slot.grade);
  const elementary = new Set(CURRICULUM_ELEMENTARY.split(" "));
  const own = new Set(middleWordList(slot.grade));
  /** 0 남긴다 · 1 먼저 뺀다 · 2 다음에 뺀다 */
  const rank = ({ word }: UnitDraft["glossary"][number]) => {
    const lemmas = lemmaCandidates(word.toLowerCase());
    const among = (list: { has(one: string): boolean }) =>
      lemmas.some((one) => list.has(one));
    if (/\s/.test(word) || among(targets) || !among(known)) return 0;
    return among(elementary) ? 1 : among(own) ? 0 : 2;
  };
  const kept = new Set(draft.glossary);
  for (const turn of [1, 2])
    for (const entry of [...draft.glossary].reverse())
      if (kept.size > GLOSSARY_MAX && rank(entry) === turn) kept.delete(entry);
  return { ...draft, glossary: [...kept] };
}
/**
 * 해설이 글에서 따온 말의 따옴표를 ‘ ’ 하나로 — 쓰는 이가 글마다 다섯 꼴(« » · “ ” · " " · ' ' · ‘ ’)을 섞어 냈다. 바깥 것만 바꾸고
 * 줄임표(Don't)와 소유격은 둔다. 짝이 안 맞는 ' 가 남으면 어디까지 따온 말인지 모르므로 그대로 둔다. 영어 뒤에 띄운 조사도 붙인다
 * (points 와 → points와) — 관형사와 헷갈리는 «이 · 그»는 두고 조사로만 읽히는 것만.
 */
export function tidyQuotes(text: string): string {
  const next = text.replace(
    /«([^«»]*)»|“([^“”]*)”|"([^"]*)"|‘([^‘’]*)’|(?<![A-Za-z0-9])'(?=\S)(.+?)(?<=\S)'(?![A-Za-z])/g,
    (_, ...found: (string | undefined)[]) =>
      `‘${found.slice(0, 5).find((one) => one !== undefined)}’`,
  );
  const stray =
    next !== text && /'(?![A-Za-z])/.test(next.replace(/‘[^’]*’/g, ""));
  return (stray ? text : next).replace(
    /(?<=[A-Za-z’]) (?=(?:은|는|을|를|와|과|의|로|으로|이?라는|이?라고|가|에|에서|에게|처럼|보다|이고|이며|이므로|이다)(?:[ ,.]|$))/g,
    "",
  );
}
/**
 * 해석 뒤에 붙은 작업 메모 — 도표의 틀린 문장을 바로잡아 옮기고는 «(도표에 맞게 바로잡은 문장이다 …)»라고 적은 글이 넷 있었다(12-25).
 * 학생이 읽는 칸이라 뗀다.
 */
const MEMO =
  /\s*\((?:도표|문제|지문|글)(?:에|와|의)[^()]*(?:바로잡|고친 문장|다름|잘못)[^()]*\)\s*$/;
/** 받은 원고에서 기계가 고칠 수 있는 것 — 많은 뜻풀이 · 해설의 따옴표 · 해석에 붙은 메모 */
export const tidyDraft = (slot: UnitSlot, draft: UnitDraft): UnitDraft => ({
  ...trimGlossary(slot, draft),
  translation: draft.translation.map(({ en, ko }) => ({
    en,
    ko: ko.replace(MEMO, ""),
  })),
  questions: draft.questions.map((one) => ({
    ...one,
    explanation: tidyQuotes(one.explanation),
    distractors: one.distractors.map((other) => ({
      ...other,
      why: tidyQuotes(other.why),
    })),
  })),
});
export function measureUnit(slot: UnitSlot, draft: UnitDraft) {
  const texts = originalsOf(draft);
  const essay = texts.join("\n");
  return {
    shape: textShape(texts),
    readingGrade: readingGrade(texts),
    vocabulary: vocabularyOf(texts),
    targets: targetsIn(slot, texts),
    questions: slot.questions.map(({ q }) => {
      const choices = choicesOf(slot, draft, q);
      const answer = answerOf(slot, draft, q);
      const english = choices.length > 0 && !HANGUL.test(choices.join(""));
      const evidence = draft.questions.find((one) => one.q === q)?.evidence[0];
      const at = evidence ? flat(essay).indexOf(flat(evidence)) : -1;
      return {
        q,
        answer,
        evidenceAt:
          at < 0 ? null : Number((at / flat(essay).length).toFixed(2)),
        answerOverlap: english ? wordOverlap(choices[answer - 1], texts) : null,
        distractorOverlap: english
          ? Math.max(
              0,
              ...choices
                .filter((_, i) => i !== answer - 1)
                .map((choice) => wordOverlap(choice, texts) ?? 0),
            )
          : null,
      };
    }),
  };
}

/** 도표를 실제로 그려 본다 — 꼴이 맞아도 엔진이 거절하면 지면에 도표가 없다(9묶음의 첫 꺾은선이 그대로 검수를 지났다). */
export async function drawIssues(
  draft: UnitDraft,
  draw: (
    spec: Record<string, unknown>,
  ) => Promise<{ ok: true } | { ok: false; error: string }>,
): Promise<string[]> {
  if (!draft.chart) return [];
  const drawn = await draw(chartToDraw(draft.chart));
  return drawn.ok
    ? []
    : [
        `도표가 그려지지 않습니다(${drawn.error}). valueLabels 는 켜 둔 채 값 · 항목 수 · 이름의 길이를 바꾸고 글 · 해석 · 해설의 수도 맞추세요. 꺾은선은 같은 항목에서 두 선의 값이 눈금 한 칸 넘게 떨어져야 합니다.`,
      ];
}

/** 풀이 검사의 말 — 글을 가리고도 답이 보인다 */
export const GUESS_ISSUE = "글을 읽지 않고도 답을 짐작합니다";
const GUESSED = new RegExp(`^문항 (\\d+)\\([^)]*\\): ${GUESS_ISSUE}`);
const guessOf = (issue: string) => Number(GUESSED.exec(issue)?.[1] ?? 0);
/** «짐작» 지적을 받은 문항들 */
export const guessedIn = (issues: readonly string[]): number[] =>
  issues.map(guessOf).filter(Boolean);
/** 남은 지적이 «짐작»뿐이면 그 문항들 — 하나라도 다른 지적이 섞이면 null */
export function onlyGuess(issues: readonly string[]): number[] | null {
  const asked = guessedIn(issues);
  return asked.length && asked.length === issues.length ? asked : null;
}
/** 약한 풀이자가 글 없이 찍어 맞힌 수 */
export interface WeakPicks {
  q: number;
  hits: number;
  of: number;
}
/** 반을 넘겨 맞혔는가 */
export const overGuessed = ({ hits, of }: WeakPicks) => hits * 2 > of;
/**
 * 마지막으로 쟀을 때 반을 넘겼는데 보기가 그대로인 문항들. 검수자가 이번에 말하지 않아도 다시 잰다 —
 * 막힌 글을 다시 열기만 했는데 검수자가 잠자코 있어 지난 글이 있었다(중3-9-25 · 고2-12-12).
 * 보기를 고친 문항은 넣지 않는다. 평가원 문항도 반은 글 없이 찍히므로 지적 없이 비율만으로 되돌리지 않는다.
 */
export function guessedBefore(
  rounds: readonly {
    weak?: readonly WeakPicks[];
    returned?: Pick<UnitDraft, "questions">;
  }[],
  draft: Pick<UnitDraft, "questions">,
): number[] {
  const choicesOf = (from: Pick<UnitDraft, "questions">, q: number) => {
    const one = from.questions.find((question) => question.q === q);
    return JSON.stringify([
      one?.correct,
      one?.distractors.map(({ text }) => text),
    ]);
  };
  const last = new Map<number, { over: boolean; choices: string }>();
  for (const { weak, returned } of rounds)
    for (const picks of weak ?? [])
      last.set(picks.q, {
        over: overGuessed(picks) && !!returned,
        choices: returned ? choicesOf(returned, picks.q) : "",
      });
  return [...last]
    .filter(([q, { over, choices }]) => over && choices === choicesOf(draft, q))
    .map(([q]) => q)
    .sort((x, y) => x - y);
}
/** 재 보니 반을 넘지 않은 «짐작»은 지적에서 뺀다 */
export const withoutWeakGuess = (
  issues: readonly string[],
  weak: readonly WeakPicks[],
): string[] =>
  issues.filter((issue) => {
    const picks = weak.find(({ q }) => q === guessOf(issue));
    return !picks || overGuessed(picks);
  });

/** 남은 지적이 마지막 판정에서 나온 것인가 — 아니면 기계 검사의 것이라 지금의 검사로 다시 센다 */
export const fromJudge = (
  issues: readonly string[],
  judged: readonly string[],
): boolean =>
  issues.length > 0 && issues.every((issue) => judged.includes(issue));
/** 막힌 글을 다시 열 때 들고 갈 지적 — 버리고 다시 판정하면 같은 흠을 못 보고 지나갈 수 있다 */
export const carriedIssues = (
  issues: readonly string[],
  judged: readonly string[],
): string[] =>
  fromJudge(issues, judged) && !onlyGuess(issues) ? [...issues] : [];

export interface CheckContext {
  /** 기출 시험지에 나온 낱말 묶음인가 */
  inExam?: (words: string[]) => boolean;
  /** 은행에 이미 있는 글 — [이름, 글] */
  others?: readonly (readonly [string, string])[];
}
export const GRAM = 8;
export function grams(text: string, size = GRAM): string[][] {
  const tokens = englishTokens(text);
  return Array.from({ length: Math.max(0, tokens.length - size + 1) }, (_, i) =>
    tokens.slice(i, i + size),
  );
}

/** 편지의 끝인사와 이름 — 누구나 같게 쓰는 말이라 겹침에서 뺀다 */
const SIGN_OFF =
  /(?:[^.?!\n]*\blook(?:ing)? forward to [^.?!\n]*[.?!]\s*)?\n\s*(?:Sincerely|Respectfully|Regards|(?:Warm|Best|Kind) (?:regards|wishes)|Yours \w+),[\s\S]*$/;
/** 다른 글과 여덟 낱말이 이어지는 첫 자리, 없으면 null */
export function sharedRun(
  texts: readonly string[],
  other: string,
): string | null {
  const runs = (text: string) =>
    grams(text.replace(SIGN_OFF, "")).map((words) => words.join(" "));
  const mine = new Set(texts.flatMap(runs));
  return runs(other).find((run) => mine.has(run)) ?? null;
}

/** «앞말 → 뒷말» 보기에서 정답이 겹치는 말만 세어도 홀로 튀는가 */
export function pairLeaks(choices: readonly string[], answer: number): boolean {
  const pairs = choices.map((text) => text.toLowerCase().split(/ (?:→|……) /));
  const score = pairs.map(([front, back]) =>
    Math.min(
      pairs.filter((pair) => pair[0] === front).length,
      pairs.filter((pair) => pair[1] === back).length,
    ),
  );
  const own = score[answer - 1];
  return own > 1 && score.every((s, i) => i === answer - 1 || s < own);
}

/**
 * 목적 문항에서 정답만 두 가지 일을 묶는가 — «A 대신 B» · «A 하고 B» · «A 와 B». 글을 가리고 찍게 했더니 우리 목적 문항은
 * 24번 가운데 24번 맞혔고 까닭의 63%가 «단서를 다 묶은 보기라서»였다(평가원은 13%, 2026-12-24).
 */
const JOINS = /대신 |(?<![효결성])과 |와 |(?:하|되|리|치|기|주|받|내|놓|열)고 /;
export function loneJoiner(
  choices: readonly string[],
  answer: number,
): boolean {
  return choices.every((text, i) => JOINS.test(text) === (i === answer - 1));
}

/**
 * 주제의 정답에만 견주는 말이 있는가 — 두 가지를 견준 글이라는 것만 알면 고른다. 중학교 묶음 1 ~ 5 에서 이런 말이 든 보기 21 가운데 10 이
 * 정답이었다(2026-12-25). 오답 하나에만 더 있어도 둘 가운데 하나로 줄어든다.
 */
const CONTRAST = /\b(?:two|both|differen(?:t|ces?)|similarit(?:y|ies))\b/i;
export const loneContrast = (
  choices: readonly string[],
  answer: number,
): boolean =>
  CONTRAST.test(choices[answer - 1]) &&
  choices.filter((text) => CONTRAST.test(text)).length < 3;

/** 보기의 첫말 — 관사 · 꾸미는 말을 걷고 단수로 */
const headOf = (text: string) =>
  text
    .toLowerCase()
    .replace(
      /^(?:(?:the|an?|two|some|different|main|real|best|common|new|hidden) )+/,
      "",
    )
    .split(/\s+/)[0]
    .replace(/ies$/, "y")
    .replace(/s$/, "");
/**
 * 주제의 정답과 첫말이 같은 오답이 하나도 없는가 — 중학교 묶음 1 ~ 5 의 주제 45 가운데 36 이 그랬다(2026-12-25). benefits · ways 는 정답에,
 * effects · difficulties · use 는 오답에 몰려(정답 1/28 · 0/12 · 0/8) 첫말만 보고 지울 수 있었다.
 */
export const loneHead = (choices: readonly string[], answer: number): boolean =>
  !choices.some(
    (text, i) =>
      i !== answer - 1 && headOf(text) === headOf(choices[answer - 1]),
  );

const MODALS = /\b(?:can|could|will|would|may|might|shall|should|must)\b/gi;

/** 첫말이 겹치면 덩이 전체를 견준다. 어형을 못 짚은 한 곳은 건너뛴다. */
function inAnswerOrder(text: string, answer: string): boolean {
  const list = text.match(/[a-z][a-z'’ -]*(?:\s*[,/·]\s*[a-z][a-z'’ -]*)+/i);
  if (!list) return false;
  const given = list[0].split(/[,/·]/).map(englishTokens);
  if (given.length < 3) return false;
  const stem = (word: string) =>
    word.replace(/(?:ing|ed|es|s|e|d|n|en)$/, "").slice(0, 5);
  const words = englishTokens(answer);
  let cursor = 0;
  let hits = 0;
  for (const part of given) {
    // be가 두 번 나와도 둘 다 한 낱말이면 기존 어형 견주기와 같다(첫 be가 were일 수 있다).
    const repeated = given.some(
      (other) =>
        other[0] === part[0] &&
        (part.length > 1 || other.length > 1) &&
        other !== part,
    );
    const chunk = repeated ? part : part.slice(0, 1);
    const matches = (i: number) =>
      chunk.every((piece, offset) => {
        const word = words[i + offset];
        return (
          word &&
          (word === piece ||
            (repeated
              ? lemmaCandidates(word).includes(piece)
              : stem(word) === stem(piece)))
        );
      });
    const next = words.findIndex((_, i) => i >= cursor && matches(i));
    if (next < 0) {
      if (words.some((_, i) => matches(i))) return false;
      continue;
    }
    cursor = next + chunk.length;
    hits++;
  }
  return hits >= 3 && hits >= given.length - 1;
}

/** 어법 문항이 묻는 자리마다 아직 안 배운 문법인가 — 어법은 정답 표시, 어형은 세 자리 모두 */
function earlyPoints(
  grade: MiddleGrade,
  draft: UnitDraft,
  q: number,
  keys: readonly string[],
) {
  return draft.texts.flatMap(({ marked }) => {
    const pieces = piecesOf(marked).map((piece) =>
      typeof piece === "string"
        ? { text: piece, asked: false }
        : {
            text: piece.original,
            asked: piece.q === q && keys.includes(piece.key),
          },
    );
    const text = pieces.map((piece) => piece.text).join("");
    let at = 0;
    return pieces.flatMap((piece) => {
      const start = at;
      at += piece.text.length;
      const early = piece.asked && askedTooEarly(grade, text, start, at);
      return early ? [{ ...early, text: piece.text }] : [];
    });
  });
}

/** 쓰고 고칠 때만 돌려보낸다. 이미 검수한 글의 싣기 · 재검사는 checkUnit이 맡는다. */
export function newWritingIssues(slot: UnitSlot, draft: UnitDraft): string[] {
  const issues: string[] = [];
  const texts = originalsOf(draft);
  if (slot.grade === "고2") {
    for (const sentence of texts.flatMap((text) =>
      text.split(/(?<=[.!?])\s+/),
    )) {
      // 추상 명사의 흔한 접미사로 후보를 좁힌다. 실제로 주체와 동작이 흐려졌는지는 검수자가 본다.
      const nouns = englishTokens(sentence).filter((word) =>
        /(?:[ts]ions?|ments?|ness|ities|ity|uncertainty)$/.test(word),
      );
      if (nouns.length >= 3)
        issues.push(
          `한 문장에 추상 명사가 겹칩니다(${nouns.join(", ")}). 주체와 동작을 동사로 풀어 쓰세요.`,
        );
    }
  }
  if (!isMiddle(slot.grade)) return issues;
  const text = texts.join("\n");
  if (
    /\b(?:cents?|dimes?|nickels?|pence|shillings?)\b/i.test(text) ||
    (/\bquarters?\b/i.test(text) &&
      /\b(?:cash|bills?|coins?|change|dollars?|pay|price|buy|cost)\b/i.test(
        text,
      ))
  )
    issues.push(
      "외국 돈 단위와 거스름돈 계산을 몰라도 풀 수 있는 상황으로 고치세요.",
    );
  for (const { word } of draft.glossary) {
    // hasPhrase는 from A to B의 A와 B를 빈칸으로 본다. 풀이에는 실제 표현이 필요하다.
    if (/\s/.test(word) && !hasPhrase(text, word.toLowerCase()))
      issues.push(
        `낱말 풀이 «${word}»에 글에 없는 표현이 있습니다. 본문에 나온 표현을 그대로 적으세요.`,
      );
  }
  for (const { q, type, level } of slot.questions) {
    if (type !== "insertion" || level !== "high") continue;
    const places = draft.texts.flatMap(({ marked }) => {
      const pieces = piecesOf(marked);
      return pieces.flatMap((mark, i) => {
        if (typeof mark === "string" || mark.q !== q) return [];
        const after = pieces[i + 1];
        const echo =
          typeof after === "string"
            ? /^\s*(?:That|This|These|Those) ([a-z]+)\b/i
                .exec(after)?.[1]
                .toLowerCase()
            : undefined;
        return [{ given: mark.original, echo }];
      });
    });
    const answer = places.find((one) => one.given);
    if (!answer) continue;
    const { given, echo } = answer;
    // 같은 명사를 받는 지시어가 다른 후보 자리에도 있으면 짝만으로 고를 수 없다.
    const uniqueEcho =
      echo &&
      englishTokens(given).includes(echo) &&
      places.filter((place) => place.echo === echo).length === 1;
    if (
      /^(?:The (?:first|second|third|former|latter|other)|In (?:either case|both cases)|This|That|These|Those|Both|Either|Neither)\b/i.test(
        given,
      ) ||
      /\b(?:this|these|those) [a-z]/i.test(given) ||
      uniqueEcho
    )
      issues.push(
        `문항 ${q}: 지시어 하나로 자리가 드러날 수 있습니다. 앞의 사실과 뒤의 결과를 함께 읽어야 고를 수 있게 고치세요.`,
      );
  }
  return issues;
}

export function checkUnit(
  slot: UnitSlot,
  draft: UnitDraft,
  context: CheckContext = {},
): string[] {
  const issues: string[] = [];
  const texts = originalsOf(draft);
  const all = texts.join("\n");
  const label = (q: number) =>
    `문항 ${q}(${typeSpec(slot.questions.find((one) => one.q === q)!.type).ko})`;

  if (draft.id !== slot.id) issues.push(`id 는 ${slot.id} 입니다.`);
  if (texts.length !== slot.textCount)
    issues.push(`글은 ${slot.textCount}편입니다.`);
  if (slot.textCount === 2 && draft.texts.map((t) => t.label).join("") !== "AB")
    issues.push("두 글의 label 은 A 와 B 입니다.");
  if (texts.some((text) => /\[\[|\]\]/.test(text)))
    issues.push(
      "글 속 표시의 꼴이 틀렸습니다. [[문항번호.표|보이는 꼴|원문]] 이고 칸 안에 | [ ] 를 쓰지 않습니다.",
    );
  const planned = new Set(slot.questions.map(({ q }) => q));
  for (const { marked } of draft.texts)
    for (const piece of piecesOf(marked))
      if (typeof piece !== "string" && !planned.has(piece.q))
        issues.push(`없는 문항 ${piece.q} 의 표시가 있습니다.`);
  if (
    draft.questions.map(({ q }) => q).join() !==
    slot.questions.map(({ q }) => q).join()
  ) {
    issues.push(
      `questions 는 문항 ${slot.questions.map(({ q }) => q).join(" · ")} 차례로 하나씩입니다.`,
    );
    return issues;
  }

  // 길이 · 어휘 — 기계가 잰다.
  texts.forEach((text, i) => {
    const words = wordCount(text);
    const [min, max] = slot.words;
    if (words < min * (1 - LENGTH_SLACK) || words > max * (1 + LENGTH_SLACK))
      issues.push(
        `글${texts.length > 1 ? ` ${"AB"[i]}` : ""}이 ${words}낱말입니다. ${min} ~ ${max}낱말로 맞추세요(표시를 원문으로 되돌린 글로 셉니다).`,
      );
    if (HANGUL.test(text)) issues.push("원문 칸에 한글이 있습니다.");
  });
  const grade = readingGrade(texts);
  const middle = isMiddle(slot.grade) ? slot.grade : null;
  const school = middle ? 1 : 0;
  const essay = slot.textType === "expository";
  const [easy, aim, hard] = READING_GRADES[slot.grade];
  const { words: total, averageSentenceWords } = textShape(texts);
  if (
    (essay || (middle && /^(?:letter|narrative)$/.test(slot.textType))) &&
    total >= SHAPE_WORDS[school] &&
    grade !== null &&
    ((essay && grade < easy) || grade > hard)
  )
    issues.push(
      grade < easy
        ? `글이 ${slot.grade} 시험 글보다 쉽습니다(읽기 학년 ${grade} — ${aim} 안팎을 겨냥하고 ${easy} 아래는 안 됩니다. 지금 한 문장 평균 ${averageSentenceWords}낱말). 토막 난 짧은 문장을 ${middle ? "and · because · when 같은 접속사" : "관계사 · 분사구문 · 접속사"}로 이으세요.${WORD_HEIGHTS[slot.grade] ? "" : " 목록 밖의 어려운 낱말을 넣지는 않습니다."}`
        : `글이 ${slot.grade} 에게 너무 어렵습니다(읽기 학년 ${grade}, ${hard} 까지). 긴 문장을 나누세요.`,
    );
  if (middle) {
    const { per100, kinds } = HARD_GRAMMAR_MAX[middle];
    const hits = hardGrammarIn(texts);
    const barred = hits.filter(({ kind }) => !kinds.includes(kind));
    const room = Math.floor((total * per100) / 100);
    const told = (list: typeof hits) =>
      list
        .map(({ kind, text }) => `«${text}»(${HARD_GRAMMAR[kind]})`)
        .join(" · ");
    if (barred.length)
      issues.push(
        `${middle} 에서 아직 안 배운 문법이 있습니다: ${told(barred)}. 배운 문법으로 풀어 쓰세요.`,
      );
    else if (hits.length > room)
      issues.push(
        `${middle} 글에 어려운 문법이 ${hits.length}번 나옵니다(이 길이면 ${room}번까지): ${told(hits)}. 몇은 쉬운 문장 둘로 나누세요.`,
      );
  }
  const vocabulary = vocabularyOf(
    texts,
    middle ? knownWords(middle) : undefined,
  );
  const height = essay ? WORD_HEIGHTS[slot.grade] : undefined;
  const hardMax = middle
    ? BEYOND_GRADE_MAX[middle]
    : (height?.[2] ?? BEYOND_BASIC_MAX);
  if (height && (vocabulary.beyondBasicShare ?? 0) < height[0])
    issues.push(
      `낱말이 ${slot.grade} 시험 글보다 쉽습니다(기본 어휘 밖의 낱말 ${Math.round((vocabulary.beyondBasicShare ?? 0) * 100)}% — ${Math.round(height[1] * 100)}% 안팎을 겨냥하고 ${Math.round(height[0] * 100)}% 아래는 안 됩니다). 뭉뚱그린 말 몇을 뜻이 더 정확한 말로 바꾸고, 바꾼 말은 앞뒤에서 짐작되게 두세요. 표시 · 해석 · 근거 · glossary 도 같이 고칩니다.`,
    );
  if (
    (vocabulary.beyondBasicShare ?? 0) > hardMax &&
    !(middle && vocabulary.hardWords.length <= 3)
  )
    issues.push(
      `${middle ? `${middle} 까지의 낱말 밖` : "기본 어휘 밖의 낱말"}이 ${Math.round((vocabulary.beyondBasicShare ?? 0) * 100)}%입니다(${Math.round(hardMax * 100)}%까지): ${vocabulary.hardWords.join(", ")}. 쉬운 말로 바꾸세요.`,
    );
  const explained = new Set(
    [...draft.glossary, ...draft.notes].flatMap(({ word }) =>
      englishTokens(word).flatMap((token) => lemmaCandidates(token)),
    ),
  );
  const silent = vocabulary.hardWords.filter(
    (word) => !lemmaCandidates(word).some((one) => explained.has(one)),
  );
  if (silent.length)
    issues.push(
      `어려운 낱말의 뜻이 glossary 에 없습니다: ${silent.join(", ")}`,
    );
  const targets = targetsIn(slot, texts);
  const least =
    slot.textType === "chart" ? MIN_CHART_WORDS : MIN_TARGET_WORDS[school];
  if (targets.words.length < least)
    issues.push(
      `익힐 낱말이 ${targets.words.length}개뿐입니다(${targets.words.join(", ") || "없음"}). 후보에서 글에 어울리는 것을 ${least}개 이상 쓰세요.`,
    );
  if (!targets.phrases.length && slot.textType !== "chart")
    issues.push("익힐 숙어가 하나도 없습니다. 후보에서 하나 이상 쓰세요.");
  const untold = targets.words.filter(
    (word) => !lemmaCandidates(word).some((one) => explained.has(one)),
  );
  if (untold.length)
    issues.push(
      `글에 쓴 익힐 낱말의 뜻이 glossary 에 없습니다: ${untold.join(", ")}`,
    );

  // 해석 — 문장을 이으면 원문과 같아야 한다.
  const joined = flat(draft.translation.map(({ en }) => en).join(" "));
  const whole = flat(texts.join(" "));
  if (joined !== whole) {
    const at = [...whole].findIndex((c, i) => c !== joined[i]);
    issues.push(
      `translation 의 en 을 이은 글이 원문과 다릅니다. 다른 곳: 원문 «${whole.slice(Math.max(0, at - 30), at + 40)}» / 해석 «${joined.slice(Math.max(0, at - 30), at + 40)}»`,
    );
  }
  if (
    draft.translation.some(
      ({ en, ko }) => wordCount(en) > 3 && !HANGUL.test(ko),
    )
  )
    issues.push("translation 의 ko 에 우리말이 없는 줄이 있습니다.");
  const told = all.match(/\b(?:imaginary|fictional|made-up)\b/i)?.[0];
  if (slot.textType === "chart" && told)
    issues.push(
      `도표 글에 «${told}»이 있습니다. 시험지처럼 이름만 말하고 지어낸 자료라고 밝히지 않습니다.`,
    );
  const leaning = JSON.stringify(draft.chart).match(
    /\b[ap]\.m\.|(?<=[" ])a(?=[" ])/i,
  )?.[0];
  if (leaning)
    issues.push(
      `도표 이름의 «${leaning}»은 수식 글꼴로 기울어 찍힙니다. 도표에는 AM · PM 으로 적고 홀로 선 a 는 빼고 씁니다(Wear a Helmet → Wearing Helmets). 글에는 그대로 써도 됩니다.`,
    );
  if (JSON.stringify(draft.chart).includes("&"))
    issues.push(
      "도표 이름의 «&»이 든 이름만 다른 글꼴로 찍힙니다. and 로 적으세요.",
    );
  const assigned = slot.manner?.find((line) => line.startsWith("도표: "));
  if (
    assigned &&
    draft.chart &&
    (!assigned.includes(String(draft.chart.kind)) ||
      assigned.includes('"horizontal"') !==
        (draft.chart.orient === "horizontal"))
  )
    issues.push(`배정한 도표가 아닙니다. ${assigned}`);
  if ((slot.textType === "chart") !== (draft.chart !== null))
    issues.push(
      slot.textType === "chart"
        ? "도표 문항에 chart 가 없습니다."
        : "도표 문항이 아니면 chart 는 null 입니다.",
    );

  for (const question of slot.questions) {
    const { q, type, level } = question;
    const written = draft.questions.find((one) => one.q === q)!;
    const { shape, stem, inUnit } = typeSpec(type);
    const say = (text: string) => issues.push(`${label(q)}: ${text}`);
    const marks = marksOf(draft, q);
    const wanted = marksWanted(type);
    if (
      [...marks.map(({ key }) => key)].sort().join() !==
      [...wanted].sort().join()
    )
      say(
        `글 속 표시가 ${marks.map(({ key }) => key).join(" · ") || "없음"}입니다. ${wanted.join(" · ") || "표시 없음"}이어야 합니다.`,
      );
    const single = slot.grouping === "single";
    if ((single ? stem : (inUnit ?? stem)).includes("{X}") && !written.fill)
      say("fill 이 비었습니다.");
    const underlined = wanted.includes("u");
    if (underlined && marks[0] && !marks[0].shown)
      say(
        "표시 u 의 앞 칸이 비어 지면에 밑줄만 남습니다. 두 칸에 같은 구절을 적으세요.",
      );
    else if (underlined && written.fill !== marks[0]?.shown)
      say("fill 은 밑줄 친 구절과 글자까지 같아야 합니다.");

    const probed =
      type === "word_form"
        ? wanted
        : type === "grammar"
          ? [oddMark(question, marks, written.refers)?.key ?? ""]
          : [];
    const early = middle ? earlyPoints(middle, draft, q, probed) : [];
    if (early.length)
      say(
        `${early.map(({ at, text, point }) => `${at} 에서 배우는 문법을 묻습니다 — «${text}»(${point})`).join(" · ")}. ${middle} 까지 배운 문법의 자리로 바꾸세요.`,
      );

    if (shape === "mark") {
      const odd = oddMark(question, marks, written.refers);
      if (!odd)
        say(
          type === "reference"
            ? "refers 는 넷이 같은 이름이고 하나만 달라야 합니다."
            : "정답 표시가 하나로 정해지지 않습니다. 다른 넷은 두 칸이 글자까지 같아야 합니다.",
        );
      else if (!partOrder(slot) && Number(odd.key) !== question.answer)
        say(
          `정답은 표시 ${question.answer}이어야 하는데 ${odd.key}에 있습니다.`,
        );
      if (type !== "insertion" && marks.some(({ shown }) => !shown))
        say("보이는 꼴이 빈 표시가 있습니다.");
      const ns = written.distractors.map(({ n }) => n).sort();
      const rest = [1, 2, 3, 4, 5].filter((n) => n !== Number(odd?.key ?? 0));
      if (ns.join() !== rest.join())
        say(
          `distractors 는 정답이 아닌 표시 ${rest.join(" · ")} 의 까닭입니다(n).`,
        );
    } else if (shape !== "open" && shape !== "order") {
      const choices = choicesOf(slot, draft, q);
      if (written.distractors.length !== 4 || choices.some((text) => !text))
        say("정답 보기와 오답 넷의 글이 모두 있어야 합니다.");
      else {
        if (new Set(choices.map((text) => text.toLowerCase())).size < 5)
          say("같은 보기가 있습니다.");
        if (choices.some((text) => HANGUL.test(text) !== (shape === "ko")))
          say(`보기는 모두 ${shape === "ko" ? "한국어" : "영어"}입니다.`);
        if (shape === "pair" && choices.some((text) => !/ …… /.test(text)))
          say("보기는 «낱말 …… 낱말» 꼴입니다.");
        if (
          type === "topic" &&
          choices.some((text) => /^[A-Z]/.test(text) || wordCount(text) > 10)
        )
          say(
            "주제 보기는 소문자로 시작하는 명사구이고 열 낱말을 넘지 않습니다.",
          );
        if (
          (shape === "pair" || type === "mood") &&
          pairLeaks(choices, question.answer)
        )
          say(
            "정답의 앞말과 뒷말이 다른 보기에 가장 많이 겹쳐 나와 글 없이도 드러납니다. 다른 보기의 짝을 바꾸세요.",
          );
        const mood =
          type === "mood" &&
          slot.manner?.find((line) => line.startsWith("마음: "));
        if (
          mood &&
          !mood.includes("마음을 놓는다") &&
          /→ relieved$/i.test(choices[question.answer - 1])
        )
          say(
            `배정한 마음이 아닙니다(${mood}). 정답이 «→ relieved»로 쏠립니다.`,
          );
        if (
          type === "detail" &&
          slot.textType === "narrative" &&
          !choices.some((text) => /[A-Z][a-z]+/.test(text))
        )
          say(
            "보기에 적는 사람 이름은 글의 영어 그대로입니다(«Olive는»). 한글로 옮겨 적지 않습니다.",
          );
        if (type === "topic" && loneContrast(choices, question.answer))
          say(
            "견주는 말(two · both · different …)이 정답에 몰려 글 없이도 드러납니다. 정답에서 그 말을 빼거나 오답 둘에도 넣으세요.",
          );
        if (type === "topic" && loneHead(choices, question.answer))
          say(
            "정답과 첫말(benefits · ways · how …)이 같은 오답이 없어 첫말만 보고 가릴 수 있습니다. 오답 하나나 둘을 정답과 같은 첫말로 시작하게 고치세요. 정답과 나머지 문항은 그대로 둡니다.",
          );
        if (type === "purpose" && loneJoiner(choices, question.answer))
          say(
            "정답만 두 가지 일을 묶어 글 없이도 드러납니다. 정답을 한 가지 일로 짧게 줄이세요.",
          );
        // 정답만 길면 읽지 않고 고른다.
        const size = (text: string) => text.length;
        const right = size(choices[question.answer - 1]);
        const others = choices
          .filter((_, i) => i !== question.answer - 1)
          .map(size)
          .sort((a, b) => a - b);
        if (right > others[3] * 1.2 || right < others[0] * 0.7)
          say(
            "정답 보기의 길이가 다른 보기와 너무 다릅니다. 비슷하게 맞추세요.",
          );
        if (shape === "en" && !NOT_REWORDED.includes(type)) {
          const own = wordOverlap(choices[question.answer - 1], texts) ?? 0;
          const most = Math.max(
            ...choices
              .filter((_, i) => i !== question.answer - 1)
              .map((text) => wordOverlap(text, texts) ?? 0),
          );
          if (level === "high" && type !== "blank" && own > most)
            say(
              "«상»인데 정답 보기가 오답보다 본문 낱말을 더 많이 씁니다. 정답은 바꿔 말하고 오답이 본문 낱말을 빌리게 하세요.",
            );
        }
      }
      const blank = marks.find(({ key }) => key === "b");
      if (blank) {
        if (written.correct !== null)
          say("빈칸 문항의 correct 는 null 입니다.");
        if (
          flat(all).toLowerCase().split(flat(blank.original).toLowerCase())
            .length > 2
        )
          say("빈칸의 답이 글의 다른 자리에 그대로 있습니다.");
      } else if (!written.correct) say("correct 가 비었습니다.");
    } else if (written.distractors.length)
      say("이 유형의 distractors 는 빈 배열입니다.");

    if (
      (type === "summary" || type === "summary_writing") !== !!written.summary
    )
      say("summary 는 요약문 유형에만 적습니다.");
    if (
      written.summary &&
      !/___\(A\)___[\s\S]*___\(B\)___/.test(written.summary)
    )
      say("summary 의 두 빈칸은 ___(A)___ 와 ___(B)___ 차례입니다.");
    if (isOpen(type) !== !!written.open) say("open 은 서술형에만 적습니다.");
    if (written.open) {
      const { answers, accepted, criteria, conditions } = written.open;
      if (accepted.length !== answers.length)
        say("accepted 는 answers 와 같은 수의 목록입니다(없으면 빈 배열).");
      if (
        marks.length &&
        answers.some((a, i) => flat(a) !== flat(marks[i]?.original ?? ""))
      )
        say("answers 는 표시의 원문 칸과 글자까지 같아야 합니다.");
      if (type === "summary_writing" && answers.length !== 2)
        say("answers 는 (A) (B) 둘입니다.");
      if (criteria.reduce((sum, { share }) => sum + share, 0) !== 100)
        say("criteria 의 share 를 더하면 100 이어야 합니다.");
      const given = conditions.map(({ text }) => text).join(" ");
      const modal =
        type === "write_condition"
          ? answers[0]
              ?.match(MODALS)
              ?.find((word) => !new RegExp(`\\b${word}\\b`, "i").test(given))
          : undefined;
      if (modal)
        say(
          `조건에 조동사 ${modal}가 없어 다른 조동사로 써도 맞습니다. 쓸 낱말에 넣으세요.`,
        );
      for (const { kind, text } of conditions) {
        if (type === "write_condition" && inAnswerOrder(text, answers[0]))
          say(
            "쓸 낱말이 답의 차례 그대로입니다. 낱말과 조건은 그대로 두고 차례를 섞으세요.",
          );
        const count = /(\d+)\s*(?:낱말|단어)/.exec(text);
        if (kind === "words" && type === "write_condition" && count) {
          const real = wordCount(answers[0]);
          if (Number(count[1]) !== real)
            say(`조건은 ${count[1]}낱말인데 답은 ${real}낱말입니다.`);
        }
      }
    }
    for (const quote of written.evidence)
      if (!whole.includes(flat(quote)))
        say(`evidence 가 원문에 그대로 없습니다: «${quote.slice(0, 80)}»`);
    if (!LEVEL_STEPS[level].includes(written.level))
      say(
        `난이도 ${LEVEL_KO[level]}의 level 은 ${LEVEL_STEPS[level].join(" 또는 ")}입니다.`,
      );
    const told = [
      written.explanation,
      ...written.distractors.map(({ why }) => why),
    ];
    if (told.some((text) => SYMBOLS.test(text)))
      say(
        "해설과 까닭에 번호나 기호(① · (a) · 3번)를 쓰지 않습니다. 말을 그대로 옮겨 가리키세요.",
      );
    const backstage = told
      .map((text) => text.match(BACKSTAGE)?.[0])
      .find(Boolean);
    if (backstage) say(`해설에 만드는 사정(«${backstage}»)을 적지 않습니다.`);
    if (written.explanation.length > 320)
      say(
        `해설이 ${written.explanation.length}자입니다. 250자 안팎으로 줄이세요.`,
      );
  }

  // 겹침 — 기출이나 은행의 다른 글과 같은 말이 길게 이어지는가.
  const shared = context.inExam
    ? texts.flatMap((text) => grams(text)).filter(context.inExam)
    : [];
  if (shared.length)
    issues.push(
      `기출 시험지와 같은 여덟 낱말이 이어집니다. 새로 쓰세요: ${shared
        .slice(0, 3)
        .map((words) => `«${words.join(" ")}»`)
        .join(" ")}`,
    );
  for (const [name, text] of context.others ?? []) {
    const same = sharedRun(texts, text);
    if (same) issues.push(`${name} 의 글과 같은 말이 이어집니다: «${same}»`);
  }
  if (texts.some((text) => text !== tidy(text)))
    issues.push("원문에 빈칸이 잘못 남습니다.");
  return issues;
}
