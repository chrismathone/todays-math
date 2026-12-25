/**
 * 문항 엔진 — 검수된 글에서 AI 없이 문항을 만든다(2026-12-24 원장님 «엔진 만들어» · «수학의 문제 엔진을 참고할 부분은 참고»).
 *
 * 수학 엔진과 같은 약속:
 * - 씨앗이 같으면 결과가 같다.
 * - 정답은 원문이다. 틀린 꼴 · 섞인 차례만 엔진이 만든다.
 * - 등록된 유형만 만든다. 모르는 유형은 던진다(조용히 다른 유형을 내지 않는다).
 * - 근거가 모자라면 `null` 이다. 억지로 만들지 않는다.
 *
 * 만든 것은 지문 엔진의 원고(`passage-engine/item.ts`)와 같은 꼴이라 지면 · 검사 · 채점을 그대로 쓴다.
 */
import type { QuestionDraft, UnitDraft } from "../passage-engine/item";
import {
  seeded,
  shuffled,
  type QuestionSlot,
  type UnitSlot,
} from "../passage-engine/plan";
import {
  isMiddle,
  typeSpec,
  type PassageGrade,
  type PassageLevel,
  type PassageType,
} from "../passage-engine/types";
import { broken, linksOf, strain, type Link } from "./cohesion";
import {
  grammarHits,
  hitsBy,
  RULES,
  TAKES_THAT,
  type GrammarHit,
} from "./grammar";
import { EVERY_RULE } from "./grammarMiddle";
import { middlePoint } from "./middlePoints";
import {
  adjectiveOf,
  formsOf,
  gradedOf,
  MASS,
  otherSpellings,
  verbReadings,
} from "./lexicon";
import { basesOf, isOpen, isVague, oppositeAt, polesOf } from "./opposites";
import {
  insideQuote,
  josa,
  preparePassage,
  withMarks,
  type Insert,
  type Passage,
  type Sentence,
  type Source,
} from "./passage";

export interface Made {
  type: PassageType;
  /** 1 ~ 5 */
  level: number;
  /** 정답 자리. 서술형은 0 */
  answer: number;
  marked: string;
  question: QuestionDraft;
  /** 근거의 세기 — 클수록 답이 하나로 또렷하다. 유형 안에서만 견준다 */
  score: number;
}
export interface Ask {
  seed: number;
  /** 정답 자리를 정해 부를 때 — 묶음의 정답이 고르게 놓이도록 */
  answer?: number;
  /** 요즘 낸 정답의 문법 — 한 묶음에서 같은 것만 묻지 않도록 뒤로 미룬다 */
  avoid?: readonly string[];
  /** 근거의 문턱을 바꿔 본다 — 문턱이 알맞은지 잴 때만 쓴다 */
  min?: number;
  /** 중학교면 그 학년까지 배운 문법만 묻는다 */
  grade?: PassageGrade;
}
type Random = () => number;
type Generator = (passage: Passage, ask: Ask, random: Random) => Made | null;

const NONE = {
  fill: null,
  correct: null,
  refers: null,
  summary: null,
  open: null,
} as const;
const clip = (text: string, max: number) =>
  text.length > max
    ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`
    : text;
const wordCount = (text: string) => text.trim().split(/\s+/).length;
const answersFrom = (ask: Ask, random: Random) =>
  ask.answer ? [ask.answer] : shuffled([1, 2, 3, 4, 5], random);

/**
 * 문턱을 넘은 후보들. 늘 으뜸만 내면 씨앗을 바꿔도 같은 것을 묻게 되므로, 으뜸에서 `slack` 안에 드는 것
 * 가운데 씨앗이 하나를 고른다. 같은 것을 묻는 후보(`key`)는 가장 나은 하나만 남긴다.
 */
class Candidates<T extends { score: number }> {
  private readonly kept = new Map<string, T>();
  add(key: string | number, one: T) {
    const before = this.kept.get(`${key}`);
    if (!before || one.score > before.score) this.kept.set(`${key}`, one);
  }
  draw(slack: number, random: Random): T | null {
    const all = [...this.kept.values()];
    const top = Math.max(...all.map(({ score }) => score));
    const near = all.filter(({ score }) => score >= top - slack);
    return near[Math.floor(random() * near.length)] ?? null;
  }
}

/* ───────────── 어법 ───────────── */

/** 같은 것을 묻는 규칙 — 다섯 밑줄은 서로 다른 갈래에서 고른다 */
const FAMILY: Record<string, string> = {
  "agree-relative": "agree",
  "agree-gerund": "agree",
  "agree-what": "agree",
  "agree-one-of": "agree",
  "agree-each": "agree",
  "agree-there": "agree",
  "relative-subject": "relative",
  "relative-object": "relative",
  what: "what",
  "that-clause": "what",
  cleft: "relative",
  "adverb-verb": "adverb",
  "adverb-modifier": "adverb",
  "linking-adjective": "adjective",
  "object-adjective": "adjective",
  because: "conjunction",
  despite: "conjunction",
  "participle-start": "participle",
  "participle-end": "participle",
  "object-to": "complement",
  causative: "complement",
  perceive: "complement",
  "to-object": "verbal",
  "gerund-object": "verbal",
  "prep-gerund": "gerund",
  "to-gerund": "gerund",
  "pronoun-verb": "agree",
  "do-base": "helper",
  "did-base": "helper",
  "progressive-past": "progressive",
  "to-base": "verbal",
  than: "compare",
  degree: "compare",
  superlative: "compare",
  "who-which": "relative",
};
const familyOf = (rule: string) => FAMILY[rule] ?? rule;
/** 정답 자리로 쓰지 않는 규칙 — 너무 쉬워 밑줄의 하나로만 쓴다 */
const FILLER = new Set([
  "than",
  "many-much",
  "other-another",
  "correlative",
  "a-an",
]);

interface Placed extends GrammarHit {
  sentence: number;
  from: number;
  to: number;
  family: string;
}
/** 현재완료를 배우기 전에는 과거형을 현재형과 견준다 — have visited 는 아직 모르는 꼴이다 */
function pastBefore(grade: PassageGrade, hit: GrammarHit): GrammarHit | null {
  if (grade === "중3") return hit;
  const base = verbReadings(hit.right.toLowerCase()).find(({ forms }) =>
    forms.has("past"),
  )?.base;
  if (!base) return null;
  const wrong = hit.wrong.startsWith("has ") ? formsOf(base).s : base;
  return wrong === hit.right
    ? null
    : {
        ...hit,
        wrong,
        why: hit.why.replace(
          "현재완료가 아니라 과거 시제를",
          "동사의 과거형을",
        ),
      };
}
/**
 * 한 문장에서 물을 만한 자리. 중학교는 쉬운 규칙(`grammarMiddle.ts`)을 더하고 그 학년까지 배운 것만 남긴다. 난이도는 막 배운
 * 문법이면 한 칸 올리고, 아래 학년의 복습은 중을 넘기지 않는다.
 */
const hitsIn = (text: string, grade?: PassageGrade): GrammarHit[] => {
  if (!grade || !isMiddle(grade)) return grammarHits(text);
  return hitsBy(EVERY_RULE, text).flatMap((hit) => {
    const learned = middlePoint(grade, hit.point);
    if (!learned) return [];
    const level =
      learned[0] === grade
        ? Math.min(5, hit.level + 1)
        : Math.min(3, hit.level);
    const asked = hit.rule === "past-time" ? pastBefore(grade, hit) : hit;
    return asked ? [{ ...asked, level, own: learned[0] === grade }] : [];
  });
};
const placedHits = (passage: Passage, grade?: PassageGrade): Placed[] =>
  passage.sentences.flatMap((sentence) =>
    hitsIn(sentence.text, grade)
      .filter(({ right }) => wordCount(right) <= 2)
      .map((hit) => ({
        ...hit,
        sentence: sentence.index,
        from: sentence.start + hit.start,
        to: sentence.start + hit.end,
        family: familyOf(hit.rule),
      })),
  );
const apart = (a: Placed, b: Placed, gap: number) =>
  a.to + gap <= b.from || b.to + gap <= a.from;

/**
 * 제 학년 문법에 얹는 점수 — 어법은 후보를 6점 안에서 뽑으므로, 물을 자리가 있으면 아래 학년의 복습은 밀린다. 이 점수가 없을 때 중2 어법
 * 91 가운데 66, 중3 81 가운데 49 가 중1 문법을 물었다(2026-12-25).
 */
const OWN_GRAMMAR = 8;
const OWN_ORDER = 3;

/** lets → let · puts → put — 과거형이 원형과 같은 동사는 틀리게 낸 꼴이 과거로 읽혀 맞는 문장이 된다 */
const readsAsPast = ({ right, wrong }: GrammarHit) =>
  verbReadings(wrong.toLowerCase()).some(
    ({ base, forms }) =>
      base === wrong.toLowerCase() &&
      forms.has("past") &&
      formsOf(base).s === right.toLowerCase(),
  );

const fixes = (wrong: string, right: string) =>
  `따라서 ${josa(wrong, "을/를")} ${josa(right, "으로/로")} 고쳐야 한다.`;

const grammar: Generator = (passage, ask, random) => {
  const hits = placedHits(passage, ask.grade);
  const found = new Candidates<{
    odd: Placed;
    five: Placed[];
    answer: number;
    score: number;
  }>();
  const odds = hits.filter(
    (hit) => !FILLER.has(hit.rule) && !hit.loose && !readsAsPast(hit),
  );
  // despite the change is … 은 is 를 being 으로 고쳐도 되므로, 접속사가 답이면 그 절에는 다른 밑줄을 두지 않는다
  const inItsClause = (odd: Placed, hit: Placed) =>
    odd.rule === "because" &&
    hit.sentence === odd.sentence &&
    !passage.text.slice(odd.to, hit.from).includes(",");
  // «situations where people are finding out that they like» 는 where 를 which 로 고쳐도 빈 목적어가 채워진다 — what 이 답이면 앞의
  // 관계부사 · 전치사 + which 에는 밑줄을 두지 않는다
  const takesTheGap = (odd: Placed, hit: Placed) =>
    odd.rule === "what" &&
    hit.sentence === odd.sentence &&
    /^(?:relative-adverb|prep-which)$/.test(hit.rule);
  for (const answer of answersFrom(ask, random)) {
    for (const odd of shuffled(odds, random)) {
      const pick = (pool: Placed[], count: number, taken: Placed[]) => {
        const out: Placed[] = [];
        for (const hit of pool) {
          if (out.length === count) break;
          const all = [...taken, ...out];
          if (
            all.every((one) => one.family !== hit.family && apart(one, hit, 12))
          )
            out.push(hit);
        }
        return out.length === count ? out : null;
      };
      for (let turn = 0; turn < 6; turn++) {
        const pool = shuffled(hits, random);
        const before = pick(
          pool.filter((hit) => hit.to < odd.from && !takesTheGap(odd, hit)),
          answer - 1,
          [odd],
        );
        const after =
          before &&
          pick(
            pool.filter((hit) => hit.from > odd.to && !inItsClause(odd, hit)),
            5 - answer,
            [odd, ...before],
          );
        if (!before || !after) continue;
        const five = [...before, odd, ...after].sort((a, b) => a.from - b.from);
        const score =
          odd.level * 2 +
          (odd.own ? OWN_GRAMMAR : 0) +
          five.reduce((sum, { level }) => sum + level, 0) +
          new Set(five.map(({ sentence }) => sentence)).size * 1.5 -
          five.filter(({ rule }) => FILLER.has(rule)).length * 2 -
          (ask.avoid?.filter((point) => point === odd.point).length ?? 0) * 6;
        found.add(odd.from, { odd, five, answer, score });
      }
    }
  }
  const drawn = found.draw(6, random);
  if (!drawn) return null;
  const { odd, five, answer, score } = drawn;
  return {
    type: "grammar",
    level: odd.level,
    answer,
    score,
    marked: withMarks(
      passage.text,
      five.map((hit, i) => ({
        start: hit.from,
        end: hit.to,
        mark: `[[1.${i + 1}|${hit === odd ? hit.wrong : hit.right}|${hit.right}]]`,
      })),
    ),
    question: {
      q: 1,
      ...NONE,
      distractors: five.flatMap((hit, i) =>
        hit === odd
          ? []
          : [{ n: i + 1, text: null, kind: "rule" as const, why: hit.why }],
      ),
      evidence: [passage.sentences[odd.sentence].text],
      explanation: `${odd.why} ${fixes(odd.wrong, odd.right)}`,
      level: odd.level,
      levelReason: `${josa(odd.point, "을/를")} 문장 구조에 대어 본다.`,
      skills: [odd.point],
    },
  };
};

/* ───────────── 어휘 ───────────── */

/** 그 낱말이어야 하는 까닭이 되는 다른 낱말 */
interface Anchor {
  /** 같은 말을 다시 함 · 같은 쪽의 뜻 · 맞서는 뜻 */
  kind: "again" | "same" | "contrast";
  sentence: number;
  word: string;
  weight: number;
}
interface Word {
  sentence: number;
  from: number;
  to: number;
  right: string;
  wrong: string;
  /** 센 것부터 */
  anchors: Anchor[];
  strength: number;
}
const CONTRAST =
  /\b(?:but|than|although|though|while|whereas|not|yet|however|instead|rather|unlike|never|no|without|cannot)\b|n't\b/i;
/** 뒤집어도 말이 되는 자리 — 묻는 문장 · ~인지 아닌지 */
const EITHER_WAY = /\?["”’]?\s*$|\bwhether\b/;
/** 전치사가 뒤따르면 반대말과 틀이 달라지지 않는 자동사만 뒤집는다 — «lost to you» 는 뒤집지 못한다 */
const ALONE = new Set(
  "appear disappear rise fall grow shrink succeed fail increase decrease expand improve arrive".split(
    " ",
  ),
);
/** 굳은 말 · 뜻이 너무 넓은 말 — 밑줄로는 써도 정답으로는 쓰지 않는다 */
function canBeOdd(
  { index, tokens }: Sentence,
  at: number,
  wrong: string,
): boolean {
  // specific expressions 는 «특정한 표현»으로도 읽혀 general 자리에 넣어도 말이 된다
  if (/^(?:specific|particular|certain)$/i.test(wrong)) return false;
  const { low, tag, base } = tokens[at];
  const before = tokens[at - 1]?.low;
  const next = tokens[at + 1];
  if (!index || /^(?:more|less|better|worse)$/.test(low)) return false;
  if (
    /^(?:long|longer|sooner|far)$/.test(low) &&
    (/^(?:so|as|no|any)$/.test(before ?? "") || next?.low === "as")
  )
    return false;
  // not for full spaces · Neither … consider this usual — 부정하는 자리는 뒤집어도 말이 된다
  if (
    /^(?:neither|nor)$/i.test(tokens[0].low) ||
    tokens
      .slice(Math.max(0, at - 4), at)
      .some(({ low: word }) =>
        /^(?:not|never|nor|neither|no|cannot|hardly|nothing)$|n['’]t$/.test(
          word,
        ),
      )
  )
    return false;
  // lost to the locals 의 to 는 전치사다 — forget to call 처럼 동사가 오면 틀이 같다
  const framed =
    next?.tag === "prep" ||
    (next?.tag === "to" && tokens[at + 2]?.tag !== "verb");
  return !(tag === "verb" && framed && !ALONE.has(base ?? ""));
}

function anchorsOf(
  passage: Passage,
  s: number,
  at: number,
  wrong: string,
): Anchor[] {
  const { sentences } = passage;
  const { tokens, text } = sentences[s];
  const target = tokens[at];
  const own = new Set(basesOf(target));
  const poles = polesOf(target);
  const flipped = polesOf({
    ...target,
    text: wrong,
    low: wrong.toLowerCase(),
    base: undefined,
  });
  const other = wrong.toLowerCase();
  const loose = isVague(target);
  return sentences
    .flatMap((sentence, k) =>
      sentence.tokens.flatMap((token, i): Anchor[] => {
        if (!isOpen(token) || (k === s && i === at)) return [];
        const away = Math.abs(k - s);
        const word = (kind: Anchor["kind"], weight: number): Anchor[] => [
          { kind, sentence: k, word: token.text, weight },
        ];
        const [a, b] = [
          Math.min(token.start, target.start),
          Math.max(token.start, target.start),
        ];
        const against =
          k === s
            ? CONTRAST.test(text.slice(a, b))
            : away === 1 &&
              CONTRAST.test(sentences[Math.max(k, s)].text.slice(0, 40));
        const lemmas = basesOf(token);
        if (lemmas.some((one) => own.has(one))) {
          // 크다 · 길다는 같은 것을 두고 말했을 때만 같은 말이다
          const same =
            !loose ||
            (!!tokens[at + 1] &&
              tokens[at + 1].low === sentence.tokens[i + 1]?.low &&
              isOpen(tokens[at + 1]));
          return against || !same ? [] : word("again", away <= 1 ? 3.5 : 1.5);
        }
        if (lemmas.includes(other))
          return against
            ? word("contrast", 4)
            : away <= 1
              ? word("contrast", -1.5)
              : [];
        // 크다 · 길다처럼 뜻이 넓은 말은 같은 말이나 바로 그 반대말로만 확인한다
        if (loose || isVague(token)) return [];
        const mine = polesOf(token);
        const shared = [...mine].filter(
          ([field]) => poles.has(field) || flipped.has(field),
        );
        if (!shared.length) return [];
        const agrees = shared.some(
          ([field, pole]) => poles.get(field) === pole,
        );
        if (agrees) return word("same", against ? 0.5 : away <= 1 ? 2.5 : 0.8);
        return against
          ? word("contrast", 2.5)
          : away <= 1
            ? word("contrast", -1)
            : [];
      }),
    )
    .sort((a, b) => b.weight - a.weight);
}
function wordsOf(passage: Passage): Word[] {
  return passage.sentences.flatMap((sentence) =>
    sentence.tokens.flatMap((token, at): Word[] => {
      const wrong = oppositeAt(sentence.tokens, at);
      if (!wrong) return [];
      const anchors = anchorsOf(passage, sentence.index, at, wrong);
      const best = anchors.filter(({ weight }) => weight > 0);
      const against = anchors
        .filter(({ weight }) => weight < 0)
        .reduce((sum, { weight }) => sum + weight, 0);
      return [
        {
          sentence: sentence.index,
          from: sentence.start + token.start,
          to: sentence.start + token.end,
          right: token.text,
          wrong,
          anchors: best,
          strength:
            EITHER_WAY.test(sentence.text) || !canBeOdd(sentence, at, wrong)
              ? 0
              : (best[0]?.weight ?? 0) +
                (best[1]?.weight ?? 0) * 0.5 +
                (best[2]?.weight ?? 0) * 0.25 +
                against,
        },
      ];
    }),
  );
}
/** 정답으로 삼을 만한 근거의 세기 — 가까운 문장에 근거가 하나는 있어야 한다 */
const VOCABULARY_MIN = 2.5;
/**
 * 까닭으로 댈 수 있는 것은 같은 말이 다시 나오거나 바로 그 반대말이 맞서는 것뿐이다. «hurry 와 뜻이 같은 쪽이므로
 * quick» 은 왜 그래야 하는지를 말하지 못한다 — 문맥으로 미루는 어휘는 이 엔진의 일이 아니다.
 */
const plainClue = ({ kind, weight }: Anchor) =>
  (kind === "again" && weight >= 2.5) || (kind === "contrast" && weight >= 4);

/** 바르게 쓴 밑줄은 문장의 뜻으로만 말한다 — 반대말이 왜 안 되는지는 코드가 증명하지 못한다 */
const fitsHere = ({ ko, text }: Sentence, right: string) =>
  ko
    ? `«${clip(ko, 90)}»라는 뜻이므로 ${josa(right, "이/가")} 알맞다.`
    : `${quote(clip(text, 60))}에서 ${josa(right, "은/는")} 글의 흐름에 맞게 쓰였다.`;

const vocabulary: Generator = (passage, ask, random) => {
  const words = wordsOf(passage);
  const found = new Candidates<{
    odd: Word;
    five: Word[];
    answer: number;
    score: number;
  }>();
  for (const answer of answersFrom(ask, random))
    for (const odd of words.filter(
      ({ strength, anchors }) =>
        strength >= (ask.min ?? VOCABULARY_MIN) && anchors.some(plainClue),
    )) {
      for (let turn = 0; turn < 6; turn++) {
        const taken = [odd];
        const pick = (pool: Word[], count: number) => {
          const out: Word[] = [];
          for (const word of shuffled(pool, random)) {
            if (out.length === count) break;
            if (
              taken.every(
                (one) =>
                  one.sentence !== word.sentence &&
                  one.right.toLowerCase() !== word.right.toLowerCase(),
              )
            ) {
              out.push(word);
              taken.push(word);
            }
          }
          return out.length === count;
        };
        if (
          !pick(
            words.filter(({ to }) => to < odd.from),
            answer - 1,
          ) ||
          !pick(
            words.filter(({ from }) => from > odd.to),
            5 - answer,
          )
        )
          continue;
        const score =
          odd.strength * 2 +
          taken.reduce((sum, { strength }) => sum + strength, 0) / 5;
        found.add(odd.from, {
          odd,
          five: [...taken].sort((a, b) => a.from - b.from),
          answer,
          score,
        });
      }
    }
  const drawn = found.draw(8, random);
  if (!drawn) return null;
  const { odd, five, answer, score } = drawn;
  const own = passage.sentences[odd.sentence];
  const clue = odd.anchors.find(plainClue)!;
  const away = clue.sentence - odd.sentence;
  const where = ["바로 앞 문장", "같은 문장", "바로 뒤 문장"][away + 1] ?? "글";
  const because =
    clue.kind === "again" ? "같은 내용을 말하므로" : "맞서는 내용이므로";
  const level = 2;
  return {
    type: "vocabulary",
    level,
    answer,
    score,
    marked: withMarks(
      passage.text,
      five.map((word, i) => ({
        start: word.from,
        end: word.to,
        mark: `[[1.${i + 1}|${word === odd ? word.wrong : word.right}|${word.right}]]`,
      })),
    ),
    question: {
      q: 1,
      ...NONE,
      distractors: five.flatMap((word, i) =>
        word === odd
          ? []
          : [
              {
                n: i + 1,
                text: null,
                kind: "fits" as const,
                why: fitsHere(passage.sentences[word.sentence], word.right),
              },
            ],
      ),
      evidence: [...new Set([own.text, passage.sentences[clue.sentence].text])],
      explanation: `${own.ko ? `이 문장은 «${clip(own.ko, 120)}»라는 뜻이다. ` : ""}${where}의 ${josa(`‘${clue.word}’`, "과/와")} ${because} ${josa(odd.right, "이/가")} 알맞고, 반대되는 ${josa(odd.wrong, "은/는")} 올 수 없다. ${fixes(odd.wrong, odd.right)}`,
      level,
      levelReason: "가까이에 다시 나오는 말과 견주면 뒤집힌 낱말이 보인다.",
      skills: ["문맥에 맞는 낱말"],
    },
  };
};

/* ───────────── 순서 · 삽입 ───────────── */

const quote = (text: string) => `‘${text.replace(/[‘’]/g, "'")}’`;
/** 이음말이 하는 일 */
const JOINER_SENSES: [RegExp, string][] = [
  [
    /^(?:on the other hand|by contrast|in contrast)$/i,
    "견주는 다른 쪽을 말한다",
  ],
  [/^on the contrary$/i, "그것을 정면으로 반박한다"],
  [/^instead$/i, "그것이 아닌 다른 것을 말한다"],
  [
    /^(?:therefore|thus|as a result|that is why)$/i,
    "거기서 나온 결과를 말한다",
  ],
  [/^(?:for example|for instance)$/i, "그것을 뒷받침하는 예를 든다"],
  [/^(?:in other words|in short)$/i, "그것을 다시 풀어 말한다"],
  [/^(?:then|after that|finally|in turn)$/i, "그다음에 일어난 일을 말한다"],
  [/^otherwise$/i, "그렇지 않은 경우를 말한다"],
  [
    /^(?:however|but|yet|still|nevertheless|though|even so)$/i,
    "맞서는 말을 꺼낸다",
  ],
];
const joinerSense = (says: string) =>
  JOINER_SENSES.find(([words]) => words.test(says))?.[1] ??
  "같은 쪽의 말을 더한다";
/**
 * 이음 하나를 해설의 말로. `front` 는 받히는 쪽을 가리키는 말이고 `said` 는 거기서 한 말의 뜻(«…»)이다 — 무엇을
 * 가리키는지 보이지 않고 «앞을 가리킨다»고만 하면 학생이 배울 것이 없다.
 */
function linkWords(link: Link, front: string, said = ""): string {
  const says = josa(quote(link.says), "은/는");
  const about = link.about ? quote(link.about) : "";
  const shown = said && `(${said})`;
  switch (link.kind) {
    case "again":
      return `${says} ${front}의 ${josa(about, "을/를")} 받는다`;
    case "sums":
      return `${says} ${front}에서 말한 것${shown}을 가리킨다`;
    case "definite":
      return `${says} ${front}에 처음 나온 ${josa(about, "을/를")} 다시 부른다`;
    case "series":
      return /^two\b/i.test(link.about ?? "")
        ? `${says} ${front}의 ${about} 가운데 하나를 가리킨다`
        : `${says} ${front}의 ${about} 다음에 올 말이다`;
    case "pronoun":
      return about
        ? `${says} ${front}의 ${josa(about, "을/를")} 가리킨다`
        : /^(?:this|that|these|those)\b/i.test(link.says)
          ? `${says} ${front}의 내용${shown}을 가리킨다`
          : `${says} ${front}에 나온 말을 가리킨다`;
    default:
      // however 는 앞의 한 문장이 아니라 이야기 전체에 맞서기도 한다 — «무엇에 이어 나오는가»까지만 말한다
      return `${says} ${front}의 ${said ? `끝말(${said})` : "내용"}에 이어 ${joinerSense(link.says)}`;
  }
}
/**
 * 낱말로 확인되는 이음인가 — 받는 말이 앞 문장에 정말 있다. this argument 처럼 앞에 그 이름이 없는 말(sums)과 이음말은
 * 무엇을 받는지 뜻으로만 정해져, 다른 토막이나 자리에서도 받을 것이 생긴다(순서 · 삽입의 «다른 답도 된다»가 모두 여기서 나왔다).
 */
const sure = ({ kind, weight }: Link) =>
  kind !== "sums" && kind !== "joiner" && weight >= 1.5;
const strongest = (links: Link[]) =>
  [...links].sort((a, b) => b.weight - a.weight);

/** 그것 하나만 찾으면 앞뒤가 정해지는 이음 — the first … the second */
const GIVEAWAY = new Set<Link["kind"]>(["series"]);
/** 틀린 차례를 모두 지우는 데 드는 이음의 가장 작은 묶음. 넷으로도 못 지우면 null */
function fewest(links: Link[], wrong: number[][]): Link[] | null {
  const kills = links.map((link) =>
    wrong.reduce(
      (mask, order, i) =>
        broken([link], order).length ? mask | (1 << i) : mask,
      0,
    ),
  );
  const all = (1 << wrong.length) - 1;
  const search = (left: number, from: number, mask: number): Link[] | null => {
    if (mask === all) return [];
    if (!left) return null;
    for (let i = from; i < links.length; i++) {
      if ((mask | kills[i]) === mask) continue;
      const rest = search(left - 1, i + 1, mask | kills[i]);
      if (rest) return [links[i], ...rest];
    }
    return null;
  };
  for (let count = 1; count <= 4; count++) {
    const found = search(count, 0, 0);
    if (found) return found;
  }
  return null;
}
/**
 * 순서 · 삽입의 난이도 — 풀이에 꼭 드는 단서로 매긴다. 서수 한 쌍이 끼면 2, 가리키는 말만으로 다 지워지면 3,
 * 이음말의 뜻까지 따져야 하면 4. 근거가 약하다고 어려운 것이 아니라서 이음의 무게로 매기지 않는다.
 */
function flowLevel(links: Link[], wrong: number[][]): number {
  const firm = fewest(
    links.filter(({ weight }) => weight >= 2.5),
    wrong,
  );
  if (!firm) return 4;
  return firm.some(({ kind }) => GIVEAWAY.has(kind)) ? 2 : 3;
}
const FLOW_REASON: Record<number, string> = {
  2: "차례를 세는 말 한 쌍을 찾으면 자리가 거의 정해진다.",
  3: "가리키는 말이 무엇을 받는지 찾아 차례를 정한다.",
  4: "가리키는 말만으로는 모자라 이음말의 뜻까지 따져 차례를 정한다.",
};
/** 우리말 뜻을 해설에 넣을 때 — 번역이 없거나 넣을 자리가 없으면 빈 글 */
const meaning = ({ ko }: Sentence, max: number) =>
  ko && max ? `«${clip(ko, max)}»` : "";
/** 해설은 짧게 — 번역을 덜 보여서라도 이 길이 안에 든다 */
const EXPLANATION_MAX = 300;
const fitted = (write: (max: number) => string) => {
  const tries = [50, 40, 30, 24, 18, 0].map(write);
  return tries.find(({ length }) => length <= EXPLANATION_MAX) ?? tries.at(-1)!;
};

const PERMUTATIONS = [
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
] as const;
/** 다른 차례가 깨뜨려야 하는 이음의 무게 */
const ORDER_MIN = 2.5;
const ORDER_PART_WORDS = 22;
/** 한 토막의 낱말 수와, 가장 긴 토막이 가장 짧은 토막의 몇 배까지인가 */
const ORDER_PART_MAX = 85;
const ORDER_SPREAD = 3;
/** 덧붙이는 이음말 — 이 말로 시작하는 토막끼리는 서로 바꾸어도 이어진다. However · Therefore 는 방향이 있다 */
const ADDING =
  /^(?:for example|for instance|in other words|also|moreover|furthermore|in addition|similarly|likewise|indeed|in short|still)$/i;
/** 맞서는 말 — 무엇에 맞서는지는 뜻으로만 정해진다 */
const AGAINST =
  /^(?:however|but|yet|though|still|instead|nevertheless|even so|in contrast|by contrast|on the other hand|on the contrary)$/i;
/** 앞을 받는 말로 시작하는 문장의 첫 낱말 — 두 토막이 같은 말로 시작하면 서로 바꾸어도 이어진다 */
const LEAD =
  /^(?:however|but|yet|still|instead|therefore|thus|also|then|moreover|for|in|this|these|that|those|it|such)$/;
const leadOf = ({ tokens }: Sentence) => {
  const [first, second] = tokens;
  if (!LEAD.test(first.low)) return null;
  // This special relationship 처럼 이름을 대면 가리키는 것이 정해진다
  if (
    /^(?:th[ei]se?|th[ao]se|that|such)$/.test(first.low) &&
    ["noun", "adj", "num"].includes(second?.tag ?? "")
  )
    return null;
  // For example · In other words 는 두 낱말까지 같아야 같은 말이다
  return /^(?:for|in)$/.test(first.low)
    ? `${first.low} ${second?.low}`
    : first.low;
};

/**
 * 두 토막이 모두 앞의 것을 가리키며 시작하는데(Such pictures … / these images …) 뒤 토막의 이름이 앞에 그대로 나온 적이 없으면, 둘이 같은 것을
 * 가리켜 서로 바꾸어도 이어질 수 있다.
 */
function sameThing(links: Link[], firsts: number[]): boolean {
  const pointing = firsts.map((first) =>
    links
      .filter(
        ({ to, kind }) => to === first && (kind === "sums" || kind === "again"),
      )
      .map(({ kind, says }) => ({
        vague: kind === "sums",
        many: /^(?:these|those)\b|^such\b.*s$/i.test(says),
      })),
  );
  return pointing.some((later, i) =>
    later.some(
      ({ vague, many }) =>
        vague &&
        pointing
          .slice(0, i)
          .flat()
          .some((earlier) => earlier.many === many),
    ),
  );
}

const order: Generator = (passage, ask, random) => {
  const { sentences, text } = passage;
  const n = sentences.length;
  if (n < 5) return null;
  const links = linksOf(passage);
  const size = (from: number, to: number) =>
    sentences
      .slice(from, to)
      .reduce((sum, one) => sum + wordCount(one.text), 0);
  const found = new Candidates<{ cuts: number[]; score: number }>();
  for (let a = 1; a <= Math.min(3, n - 3); a++)
    for (let b = a + 1; b <= n - 2; b++)
      for (let c = b + 1; c <= n - 1; c++) {
        const sizes = [size(0, a), size(a, b), size(b, c), size(c, n)];
        if (
          sizes[0] < 15 ||
          sizes
            .slice(1)
            .some((one) => one < ORDER_PART_WORDS || one > ORDER_PART_MAX)
        )
          continue;
        const spread =
          Math.max(...sizes.slice(1)) / Math.min(...sizes.slice(1));
        if (
          spread > ORDER_SPREAD ||
          [a, b, c].some((first) => insideQuote(text, sentences[first].start))
        )
          continue;
        const range = (from: number, to: number) =>
          Array.from({ length: to - from }, (_, i) => from + i);
        const parts = [range(0, a), range(a, b), range(b, c), range(c, n)];
        const weakest = Math.min(
          ...PERMUTATIONS.map((turn) =>
            strain(links, [
              ...parts[0],
              ...turn.flatMap((part) => parts[part]),
            ]),
          ),
        );
        // 두 토막이 다 맞서는 말로 시작하면 어느 쪽이 먼저 와도 앞말에 맞설 수 있다
        const against = links.filter(
          ({ kind, says, to }) =>
            kind === "joiner" && AGAINST.test(says) && [a, b, c].includes(to),
        );
        if (against.length > 1) continue;
        // For example · In other words 는 서로 바꾸어도 이어진다 — 이음말 말고도 차례를 정하는 것이 있어야 한다
        const firm = links.filter(
          ({ kind, says }) => kind !== "joiner" || !ADDING.test(says),
        );
        const fixed = PERMUTATIONS.every(
          (turn) =>
            strain(firm, [
              ...parts[0],
              ...turn.flatMap((part) => parts[part]),
            ]) >= 1.5,
        );
        // 틀린 차례의 반 넘게가 낱말로 확인되는 이음 없이 막혀 있으면 «이 차례뿐»이라 할 수 없다
        const certain = links.filter(sure);
        const loose = PERMUTATIONS.filter(
          (turn) =>
            !broken(certain, [
              ...parts[0],
              ...turn.flatMap((part) => parts[part]),
            ]).length,
        );
        if (loose.length > PERMUTATIONS.length / 2) continue;
        // 토막의 첫 문장마다 앞을 받는 말이 있어야 한다
        const led = [a, b, c].every((first) =>
          links.some(
            ({ to, from, weight }) =>
              to === first && from < first && weight >= 1.5,
          ),
        );
        if (!led || !fixed || weakest < (ask.min ?? ORDER_MIN)) continue;
        const leads = [a, b, c]
          .map((first) => leadOf(sentences[first]))
          .filter(Boolean);
        if (new Set(leads).size < leads.length) continue;
        if (sameThing(links, [a, b, c])) continue;
        const score = weakest - Math.max(0, spread - 2);
        found.add(`${a}-${b}-${c}`, { cuts: [a, b, c], score });
      }
  const drawn = found.draw(2, random);
  if (!drawn) return null;
  const { cuts, score } = drawn;
  const answer = answersFrom(ask, random)[0];
  const starts = [0, ...cuts];
  const partOf = (sentence: number) =>
    starts.findLastIndex((first) => sentence >= first);
  const reasons = cuts.map((first, i) => {
    const own = links.filter(({ to }) => to === first);
    const link =
      strongest(own.filter(({ from }) => partOf(from) === i))[0] ??
      strongest(own)[0];
    return { link, first };
  });
  const range = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, i) => from + i);
  const parts = [...starts.keys()].map((i) =>
    range(starts[i], starts[i + 1] ?? n),
  );
  const level = flowLevel(
    links,
    PERMUTATIONS.map((turn) => [
      ...parts[0],
      ...turn.flatMap((part) => parts[part]),
    ]),
  );
  const opening = (first: number) =>
    quote(
      `${sentences[first].text.split(/\s+/).slice(0, 4).join(" ").replace(/[,.]$/, "")} …`,
    );
  return {
    type: "order",
    level,
    answer,
    score,
    marked: withMarks(
      text,
      cuts.map((first) => ({
        start: sentences[first].start,
        end: sentences[first].start,
        mark: "[[1.cut]]",
      })),
    ),
    question: {
      q: 1,
      ...NONE,
      distractors: [],
      evidence: cuts.map((first) => sentences[first].text),
      explanation: fitted((max) =>
        reasons
          .map(({ link, first }, i) => {
            // 앞의 «내용»을 받으면 그 내용을, 낱말을 받으면 이 토막이 하는 말을 보인다 — 둘 다 적으면 길다
            const said =
              !link.about && link.from === first - 1
                ? meaning(sentences[link.from], max)
                : "";
            const own = said ? "" : ` ${meaning(sentences[first], max)}`;
            return `${["먼저", "다음은", "마지막은"][i]} ${opening(first)}${own.trimEnd()}. ${linkWords(link, partOf(link.from) === 0 ? "주어진 글" : "앞 글", said)}.`;
          })
          .join(" "),
      ),
      level,
      levelReason: FLOW_REASON[level],
      skills: ["글의 짜임", "가리키는 말"],
    },
  };
};

const INSERTION_MIN = 2.5;
/** `out` 문장을 빼내 `gap` 번째 문장 뒤에 끼운 차례 — 원래 자리는 out - 1 뒤 */
const placedAfter = (n: number, out: number, gap: number) => {
  const rest = Array.from({ length: n }, (_, i) => i).filter(
    (one) => one !== out,
  );
  const at = rest.indexOf(gap) + 1;
  return [...rest.slice(0, at), out, ...rest.slice(at)];
};
/**
 * 그 자리에 넣으면 안 되는 까닭 — 거기 넣을 때 실제로 깨지는 이음에서만 말한다. 받는 말이 앞에 이미 나온 자리에
 * «아직 나오지 않았다»고 하면 틀린 해설이 된다. 글에서 바로 확인되는 것부터 고른다.
 */
function whyNotHere(
  links: Link[],
  order: number[],
  out: number,
  sentences: readonly Sentence[],
): string {
  const cut = strongest(broken(links, order));
  const place = (sentence: number) => order.indexOf(sentence);
  /** 그 차례에서 바로 앞에 오는 문장 */
  const ahead = (sentence: number) => {
    const one = sentences[order[place(sentence) - 1]];
    return (
      meaning(one, 40) ||
      quote(`${one.text.split(/\s+/).slice(0, 5).join(" ")} …`)
    );
  };
  const later = cut.find(({ to, next, about }) => to === out && !next && about);
  if (later)
    return `주어진 문장의 ${josa(quote(later.says), "이/가")} 받는 ${josa(quote(later.about), "이/가")} 이 자리보다 뒤에 나온다.`;
  const taken = cut.find(({ from }) => from === out);
  if (taken)
    return place(taken.to) < place(out)
      ? `${josa(quote(taken.says), "이/가")} 받을 말이 주어진 문장에 있는데, 이 자리에 넣으면 그 말보다 늦게 나온다.`
      : `이 자리에 넣으면 뒤에 나오는 ${quote(taken.says)}의 바로 앞이 ${ahead(taken.to)}라는 문장이 되어 가리키는 것이 달라진다.`;
  const parted = cut.find(({ to }) => to !== out);
  if (parted)
    return `바로 뒤의 ${josa(quote(parted.says), "이/가")} 앞 문장을 받고 있어, 그 사이에 넣으면 이음이 끊긴다.`;
  return `이 자리에 넣으면 주어진 문장의 바로 앞이 ${ahead(out)}라는 문장이 되어 ${josa(quote(cut[0].says), "이/가")} 가리키는 것이 달라진다.`;
}

const NAMING =
  /^(?:This|That) (?:is|was) (?:called )?(?:an?|the) (?:\w+ )?\w+\.$/;
const insertion: Generator = (passage, ask, random) => {
  const { sentences, text } = passage;
  const n = sentences.length;
  if (n < 6) return null;
  const links = linksOf(passage);
  const firm = links.filter(
    ({ kind, weight }) => kind !== "joiner" && weight >= 2.5,
  );
  const all = Array.from({ length: n }, (_, i) => i);
  const found = new Candidates<{
    out: number;
    gaps: number[];
    answer: number;
    score: number;
  }>();
  for (const answer of answersFrom(ask, random))
    for (let out = 2; out < n - 1; out++) {
      const words = wordCount(sentences[out].text);
      if (words < 8 || words > 34 || sentences[out].spoken) continue;
      const rest = all.filter((one) => one !== out);
      const spots = rest.filter(
        (one) =>
          (one >= 1 || out <= 2) && !insideQuote(text, sentences[one].end),
      );
      const own = spots.indexOf(out - 1);
      const from = own - (answer - 1);
      const gaps = spots.slice(from, from + 5);
      if (own < 0 || from < 0 || gaps.length < 5) continue;
      // 평가원 문항은 마지막 자리 뒤에도 늘 문장이 있다 — 글의 맨 끝은 읽지 않고도 지워진다
      if (gaps[4] === n - 1) continue;
      // «That is why …» 는 그 앞 문장도 까닭이 되기 쉬워, 주어진 문장을 그 뒤에 두어도 읽힌다
      if (
        gaps.includes(out + 1) &&
        /^(?:That|This) is (?:why|the reason)\b/.test(sentences[out + 1].text)
      )
        continue;
      const wrong = gaps.filter((gap) => gap !== out - 1);
      const weakest = Math.min(
        ...wrong.map((gap) => strain(links, placedAfter(n, out, gap))),
      );
      // 앞을 받는 말이 주어진 문장에 있어야 하고, 뺀 자리에도 틈이 남아야 한다
      const back = links.some(({ to, weight }) => to === out && weight >= 2.5);
      const gap = links.some(
        ({ to, from: source, weight }) =>
          source === out && to > out && to <= out + 2 && weight >= 1.5,
      );
      // 주어진 문장이 지닌 This 는 어느 자리에 넣어도 바로 앞 문장을 받는다 — 그것만으로는 막지 못한다.
      // 뒤 문장의 This 도 «This is a pulley.»처럼 이름만 붙이면 앞 문장이 바뀌어도 받는다
      // «This machine … It shows …» — 주어진 문장이 이미 앞의 것을 가리키며 시작하면 뒤의 It 도 그 앞의 것을 바로 받을 수 있다
      const passed = (pronoun: string) =>
        links.some(
          ({ to, kind, says }) =>
            to === out &&
            ["sums", "again", "pronoun"].includes(kind) &&
            sentences[out].text.toLowerCase().startsWith(says.toLowerCase()) &&
            // This is the work that vague words do. They … — They 는 This 가 아니라 새로 나온 vague words 를 받는다
            /^the/i.test(says) === /^the/i.test(pronoun),
        );
      const held = (link: Link) =>
        sure(link) &&
        !(
          link.kind === "pronoun" &&
          link.from === out &&
          /^(?:it|its|they|their|he|she|his|her)$/i.test(link.says) &&
          passed(link.says)
        ) &&
        !(
          /^(?:this|that)$/i.test(link.says) &&
          (link.to === out || NAMING.test(sentences[link.to].text))
        );
      // 이음말로만 막히는 자리는 «왜 안 되는가»를 증명할 수 없다 — however 는 더 앞의 말에 맞서기도 한다
      const proved = wrong.every((gap) => {
        const cut = broken(links, placedAfter(n, out, gap));
        return cut.some((link) => firm.includes(link)) && cut.some(held);
      });
      if (!back || !gap || !proved) continue;
      if (weakest < (ask.min ?? INSERTION_MIN)) continue;
      found.add(`${out}|${answer}`, { out, gaps, answer, score: weakest });
    }
  const drawn = found.draw(2, random);
  if (!drawn) return null;
  const { out, gaps, answer, score } = drawn;
  // 바로 앞 · 바로 뒤 문장과 이어지는 말을 먼저 댄다
  const backs = strongest(links.filter(({ to }) => to === out));
  const back = backs.find(({ from }) => from === out - 1) ?? backs[0];
  const aheads = strongest(
    links.filter(({ from, to }) => from === out && to <= out + 2),
  );
  const ahead = aheads.find(({ to }) => to === out + 1) ?? aheads[0];
  const wrongs = gaps
    .filter((gap) => gap !== out - 1)
    .map((gap) => placedAfter(n, out, gap));
  const level = flowLevel(links, wrongs);
  const target = sentences[out];
  const [before, own, after] = [
    sentences[out - 1],
    target,
    sentences[out + 1],
  ].map((one) => meaning(one, 50));
  const story =
    before && own && after
      ? `앞은 ${before}, 주어진 문장은 ${own}, 뒤는 ${after}라는 뜻이다. `
      : "";
  const inserts: Insert[] = gaps.map((gap, i) =>
    gap === out - 1
      ? {
          start: target.start,
          end: target.end,
          mark: `[[1.${i + 1}||${target.text}]]`,
        }
      : {
          start: sentences[gap].end,
          end: sentences[gap].end,
          mark: ` [[1.${i + 1}||]]`,
        },
  );
  return {
    type: "insertion",
    level,
    answer,
    score,
    marked: withMarks(text, inserts),
    question: {
      q: 1,
      ...NONE,
      distractors: gaps.flatMap((gap, i) =>
        gap === out - 1
          ? []
          : [
              {
                n: i + 1,
                text: null,
                kind: "misplaced" as const,
                why: whyNotHere(firm, placedAfter(n, out, gap), out, sentences),
              },
            ],
      ),
      evidence: [
        ...new Set([
          sentences[back.from].text,
          target.text,
          sentences[ahead.to].text,
        ]),
      ],
      explanation: `${story}주어진 문장의 ${linkWords(back, back.from === out - 1 && back.about ? "앞 문장" : "앞")}. 뒤에 나오는 ${linkWords(ahead, "주어진 문장")}.`,
      level,
      levelReason: FLOW_REASON[level],
      skills: ["글의 짜임", "가리키는 말"],
    },
  };
};

/* ───────────── 단어 배열 ───────────── */

/** 배열할 만한 구조가 든 규칙과, 그 구조를 부르는 말 */
const STRUCTURES: Record<string, number> = {
  "relative-subject": 3,
  "relative-object": 4,
  what: 4,
  "relative-adverb": 4,
  "prep-which": 5,
  whose: 4,
  "that-clause": 3,
  cleft: 4,
  "participle-after-noun": 4,
  "object-to": 3,
  causative: 3,
  perceive: 3,
  "dummy-it": 3,
  "so-such": 4,
  whether: 4,
  inversion: 5,
  subjunctive: 4,
  "one-of-superlative": 3,
  "agree-one-of": 3,
  "agree-gerund": 3,
  // 중학교
  indirect: 4,
  "if-present": 3,
  "who-which": 3,
  dative: 3,
  "too-to": 3,
  enough: 3,
  degree: 3,
  superlative: 3,
  "did-base": 2,
  "do-base": 2,
  "to-base": 2,
  exclaim: 2,
  "modal-base": 1,
  progressive: 1,
  "progressive-past": 1,
};
type Word1 = Sentence["tokens"][number];
/** 자리를 옮겨도 되는 부사 — 뒤의 형용사에 매인 so · too · very 만 남긴다 */
const FREE_ADVERB = (token: Word1, next?: Word1) =>
  (token.tag === "adv" &&
    !(
      /^(?:so|too|very|quite|how)$/.test(token.low) &&
      (next?.tag === "adj" || next?.tag === "adv")
    )) ||
  token.low === "never";
/** 때를 나타내는 구절(every year · last night) — 동사 앞에도 뒤에도 온다. 앞에 전치사가 있거나 문장의 주어면 아니다 */
const FREE_TIME = (span: Word1[], i: number) =>
  /^(?:every|each|last|next|this|that|one|all)$/.test(span[i].low) &&
  /^(?:day|night|morning|evening|afternoon|week|weekend|month|year|time|season|summer|winter|spring|fall|autumn|hour|minute)$/.test(
    span[i + 1]?.low ?? "",
  ) &&
  (i > 0
    ? span[i - 1].tag !== "prep"
    : ["subj", "it", "det", "poss", "noun", "name"].includes(
        span[i + 2]?.tag ?? "",
      ));
/** had stopped carrying water years earlier ↔ had years earlier stopped … — 때를 말하는 두 낱말도 자리를 옮긴다 */
const FREE_SPAN = (span: Word1[], i: number) =>
  /^(?:minute|hour|day|week|month|year|decade|century|centurie|moment)s?$/.test(
    span[i].low,
  ) && /^(?:earlier|later|before|ago|afterward)$/.test(span[i + 1]?.low ?? "");
/** they wait longest ↔ the longest — 관사가 있으면 동사 뒤의 최상급에도 붙일 수 있다 */
const FREE_MOST = (span: Word1[], i: number) =>
  /^(?:longest|most|least|best|fastest|hardest|earliest|latest|closest|farthest)$/.test(
    span[i].low,
  ) &&
  span[i - 1]?.tag === "verb" &&
  // absorb most of the sunlight · make best use 는 명사구의 앞자리다
  !["prep", "adj", "noun", "det", "poss"].includes(span[i + 1]?.tag ?? "") &&
  span.some(({ low }) => low === "the");
/** a critic shows that one claim … ↔ one critic … a claim · a screening would be a choice ↔ a choice would be a screening */
const swaps = (span: Word1[]) => {
  // 첫 글자가 대문자면 그 낱말이 문장의 첫말로 정해져 있다
  if (/^(?:An?|One)$/.test(span[0].text)) return false;
  // a line can become one 의 one 은 홀로 선 말이라 a 와 맞바꾸지 못한다
  if (
    span.some(({ low }) => /^an?$/.test(low)) &&
    span.some(
      ({ low }, i) =>
        low === "one" && ["adj", "noun"].includes(span[i + 1]?.tag ?? ""),
    )
  )
    return true;
  const be = span.findIndex(({ tag }) => tag === "be");
  const named = (part: Word1[]) =>
    /^an?$/.test(part[0]?.low ?? "") &&
    (part[part.length - 1].tag === "noun" ||
      part[part.length - 1].form === "ing") &&
    part.every(({ tag }) => ["det", "adj", "noun", "verb"].includes(tag));
  return (
    be > 1 &&
    named(span.slice(0, span[be - 1].tag === "modal" ? be - 1 : be)) &&
    named(span.slice(be + 1))
  );
};
/** serves you better ↔ better serves you — 목적어 뒤에서 동사를 꾸미는 말. make the soup better 의 보어는 아니다 */
const FREE_BETTER = (span: Word1[], i: number) =>
  /^(?:better|best|more|less|most)$/.test(span[i].low) &&
  ["obj", "it", "self", "noun", "name"].includes(span[i - 1]?.tag ?? "") &&
  !["adj", "adv", "noun"].includes(span[i + 1]?.tag ?? "") &&
  !complementOf(span.slice(0, i + 1));
/**
 * the 를 다른 명사로 옮겨도 말이 되는가 — the faces that reveal doubt ↔ faces that reveal the doubt. the 가 붙은 명사가 홀로 못 서는
 * 하나짜리면 그대로지만, 전치사 + which 앞에서는 which 가 그 자리를 채운다(which order the improvements are made in).
 */
function freeThe(span: Word1[], hit: GrammarHit): boolean {
  const heads = span.flatMap((token, i) => {
    if (token.tag !== "noun" || span[i + 1]?.tag === "noun") return [];
    let from = i;
    while (["adj", "noun", "num"].includes(span[from - 1]?.tag)) from--;
    const opener = span[from - 1];
    // «it was based remains open» · «they were cast» — be 나 수동태 바로 뒤의 말은 명사로 읽혀도 동사다
    if (
      (opener?.tag === "be" && token.number === "sg") ||
      (opener?.form === "pp" && span[from - 2]?.tag === "be")
    )
      return [];
    const own =
      ["det", "poss"].includes(opener?.tag) ||
      span.slice(from, i).some(({ tag }) => tag === "num");
    return [{ token, the: opener?.low === "the", bare: !own }];
  });
  const alone = ({ token }: (typeof heads)[number]) =>
    token.number === "pl" || MASS.has(token.low);
  return (
    heads.some(({ bare }) => bare) &&
    heads.some((one) => one.the && (alone(one) || hit.rule === "prep-which"))
  );
}
/** 동사에 붙어 다니는 말 — mixed up · leave out. 옮길 수 있는 전치사구가 아니다 */
const PARTICLE = /^(?:up|out|off|down|away|back|over)$/;
/** 이 구절의 낱말로 다른 문장이 되는가 — 답이 둘이면 묻지 않는다 */
function twoWays(span: Word1[], hit: GrammarHit, ko: string): boolean {
  const lows = span.map(({ low }) => low);
  // a part of the street ↔ the part of a street · a teammate tells me her name ↔ her teammate tells me a name —
  // 관사와 소유격은 우리말 뜻으로 갈리지 않는다
  if (
    new Set(
      span
        .filter(({ low, tag }) => tag === "poss" || /^(?:the|an?)$/.test(low))
        .map(({ low }) => (low === "an" ? "a" : low)),
    ).size > 1
  )
    return true;
  if (freeThe(span, hit) || span.some((_, i) => FREE_BETTER(span, i)))
    return true;
  // 같은 낱말이 둘이면 차례가 둘로 갈릴 수 있다
  if (
    lows.some(
      (low, i) => lows.indexOf(low) !== i && !/^(?:the|that|to)$/.test(low),
    )
  )
    return true;
  // the dress says that it … ↔ it says that the dress …
  if (
    /^(?:it|he|she|they)$/.test(lows[0]) &&
    lows.slice(1).some((low) => /^(?:the|this|that|her|his|their)$/.test(low))
  )
    return true;
  // pick out a book ↔ pick a book out
  if (
    span.some(
      (token, i) =>
        PARTICLE.test(token.low) &&
        span[i - 1]?.tag === "verb" &&
        ["det", "poss", "noun", "adj"].includes(span[i + 1]?.tag ?? ""),
    )
  )
    return true;
  // asked what had given him ↔ asked him what had given
  if (
    span[0].tag === "verb" &&
    /^(?:ask|tell|show|teach)$/.test(span[0].base ?? "") &&
    span.some(({ tag }) => tag === "obj")
  )
    return true;
  // 주어와 목적어를 바꾸어도 되는 동사 — a blue that will match his coat ↔ a blue that his coat will match
  if (
    span.some(({ base }) =>
      /^(?:match|resemble|meet|equal|join|marry|touch|face)$/.test(base ?? ""),
    )
  )
    return true;
  // on which every step adds ↔ which adds … on every step
  if (
    hit.rule === "prep-which" &&
    lows.some((low) => /^(?:every|each)$/.test(low))
  )
    return true;
  // how similar they look to plants ↔ how similar to plants they look
  if (lows[0] === "how" && span[1]?.tag === "adj" && lows.includes("to"))
    return true;
  // the roots will all end up pointing down ↔ will end up all pointing down
  if (
    span.some(
      ({ low }, i) =>
        /^(?:all|both|each)$/.test(low) &&
        ["modal", "be", "have", "subj", "it", "noun"].includes(
          span[i - 1]?.tag ?? "",
        ),
    )
  )
    return true;
  // want everything to stop ↔ want to stop everything
  const last = span.at(-1)!;
  const asks = span.findIndex(({ base }) =>
    /^(?:want|need|expect|like|ask|help|wish|love)$/.test(base ?? ""),
  );
  if (
    asks >= 0 &&
    last.tag === "verb" &&
    span.at(-2)?.low === "to" &&
    span.length - asks > 3 &&
    !/^(?:go|come|sleep|arrive|happen|stay|smile|laugh|live|die|rise|fall|sit|stand|lie|appear|disappear|wait|look|work|rest|cry|agree)$/.test(
      last.base ?? "",
    )
  )
    return true;
  // the caller is getting upset due to the silence ↔ due to the silence the caller is getting upset
  if (
    span.some(
      ({ low }, i) =>
        (/^(?:despite|during)$/.test(low) ||
          (/^(?:due|because|thanks|instead)$/.test(low) &&
            /^(?:to|of)$/.test(span[i + 1]?.low ?? ""))) &&
        span
          .slice(0, i)
          .some(({ tag }) =>
            ["modal", "be", "have", "do", "verb"].includes(tag),
          ),
    )
  )
    return true;
  // the last place where people saw them ↔ the place where people last saw them
  if (
    span.some(
      ({ low }, i) =>
        /^(?:first|last|only)$/.test(low) &&
        span.slice(i + 1).some(({ tag }) => tag === "wh" || tag === "that"),
    )
  )
    return true;
  // we can learn its age without hurting it ↔ without hurting it we can learn its age
  if (
    span.some(
      ({ low }, i) =>
        /^(?:without|by|after|before)$/.test(low) &&
        span[i + 1]?.form === "ing" &&
        span
          .slice(0, i)
          .some(
            ({ tag }, j) =>
              ["subj", "it", "noun", "name"].includes(tag) &&
              ["modal", "be", "have", "do", "verb"].includes(
                span[j + 1]?.tag ?? "",
              ),
          ),
    )
  )
    return true;
  // the tongue alone cannot give … ↔ the tongue cannot give … alone · if I claim it alone ↔ if I alone claim it
  if (lows.includes("alone")) return true;
  // the owner gave him two papers first ↔ the owner first gave him two papers
  if (lows.length > 2 && lows.at(-1) === "first") return true;
  // we can make safe decisions ourselves ↔ we ourselves can make safe decisions
  if (span.at(-1)!.tag === "self" && span.at(-2)?.tag === "noun") return true;
  // the remaining time ↔ the time remaining
  if (lows.includes("remaining")) return true;
  // an arrangement that fails costs little to give up ↔ to give up an arrangement that fails costs little
  const costs = lows.findIndex((low) => /^(?:costs?|takes?|took)$/.test(low));
  if (
    costs > 0 &&
    lows[0] !== "it" &&
    span.slice(costs).some(({ tag }) => tag === "to")
  )
    return true;
  // I do not know a single sign ↔ not a single sign do I know
  if (
    span.some(({ low }, i) => low === "not" && span[i - 1]?.tag === "do") &&
    // does not mean that all anger … ↔ does mean that not all anger …
    lows.some((low) => /^(?:an?|any|one|all|every|both|always)$/.test(low))
  )
    return true;
  // that its body may not fit ↔ its body may not fit that
  if (lows[0] === "that" && span.at(-1)!.tag === "verb") return true;
  // the speech he would give as the winner ↔ the speech he as the winner would give
  if (
    span.some(
      ({ low }, i) =>
        low === "as" &&
        ["det", "poss"].includes(span[i + 1]?.tag ?? "") &&
        !span.slice(i).some(({ tag }) => ["verb", "be", "modal"].includes(tag)),
    )
  )
    return true;
  // I am sending you a photo as evidence ↔ as evidence I am sending you a photo
  const role = lows.lastIndexOf("as");
  if (
    role > 2 &&
    lows.indexOf("as") === role &&
    span.slice(role + 1).every(({ tag }) => ["adj", "noun"].includes(tag))
  )
    return true;
  // the old cat can sleep when it is tired ↔ it can sleep when the old cat is tired
  const joint = span.findIndex(({ tag }) => tag === "sub");
  if (joint > 0) {
    const says = (part: Word1[]) => part.some(({ tag }) => tag === "noun");
    const refers = (part: Word1[]) =>
      part.some(({ low }) => /^(?:it|they|them|he|she|him)$/.test(low));
    const [main, rest] = [span.slice(0, joint), span.slice(joint)];
    if ((says(main) && refers(rest)) || (says(rest) && refers(main)))
      return true;
    // …, and I was thankful when you asked ↔ and when you asked I was thankful — 문장의 첫머리면 대문자가 차례를 알려 준다
    if (
      /^(?:when|if|because|although|though|while|as|since|before|after|until)$/.test(
        span[joint].low,
      ) &&
      (/^[a-z]/.test(span[0].text) || span[0].text === "I")
    )
      return true;
  }
  // «어느 단계에서 ~인지» — at which stage 로도 쓸 수 있다
  if (hit.rule === "prep-which" && /어느|어떤|무슨/.test(ko)) return true;
  // 뒤로도 앞으로도 가는 전치사구 — the phone that buzzed in his pocket
  return span.some(
    (token, i) =>
      token.tag === "prep" &&
      !/^(?:of|than)$/.test(token.low) &&
      !(
        PARTICLE.test(token.low) &&
        ["verb", "obj", "it"].includes(span[i - 1]?.tag ?? "")
      ) &&
      span[i + 1]?.low !== "which" &&
      span[i + 1]?.form !== "ing",
  );
}
/** 차례가 달라도 맞는 답 — 전치사를 관계대명사절의 끝에 둔 것 */
/** keep the tradition alive — 목적어 뒤에 형용사 보어를 두는 동사 */
const COMPLEMENT =
  /^(?:keep|make|leave|find|consider|hold|render|set|turn|think|believe)$/;
/** 구절 끝이 «동사 + 목적어 + 형용사»이면 그 셋의 자리 */
function complementOf(span: Word1[]) {
  const end = span.length - 1;
  if (span[end]?.tag !== "adj") return null;
  let from = end;
  while (["det", "poss", "num", "adj", "noun"].includes(span[from - 1]?.tag))
    from--;
  const verb = span[from - 1];
  return from < end &&
    span[end - 1].tag === "noun" &&
    verb?.tag === "verb" &&
    COMPLEMENT.test(verb.base ?? "")
    ? { from, end }
    : null;
}
/** 앞의 동사에 붙는 말 — mixed up · keeps on swinging */
const clings = (token: Word1, prev: Word1, next?: Word1) =>
  prev.tag === "verb" &&
  (PARTICLE.test(token.low)
    ? !["det", "poss", "noun"].includes(next?.tag ?? "")
    : token.low === "on" && prev.base === "keep");
/** 구절을 뜻의 마디로 끊는다 — the annual labor / that / keeps / the tradition / alive */
const COLOR =
  /^(?:gray|grey|red|blue|green|white|black|orange|brown|yellow|pink|purple|gold|silver)$/;
function chunksOf(span: Word1[]): string[] {
  const out: Word1[][] = [];
  const PHRASE = ["det", "poss", "num", "adj", "noun"];
  const ACTION = ["modal", "have", "be", "do", "not", "to", "verb"];
  span.forEach((token, i) => {
    const last = out.at(-1);
    const prev = span[i - 1];
    // each other · one another 는 한 마디고, 그 뒷말은 따로다 — know / each other / well
    const mutual = (at: number) =>
      (span[at]?.low === "other" && span[at - 1]?.low === "each") ||
      (span[at]?.low === "another" && span[at - 1]?.low === "one");
    const joins =
      last &&
      !mutual(i - 1) &&
      (mutual(i) ||
        (PHRASE.includes(token.tag) &&
          !["det", "poss"].includes(token.tag) &&
          PHRASE.includes(prev.tag) &&
          prev.tag !== "noun" &&
          // absent / two rooms earlier — 형용사 뒤에서 수가 새 마디를 연다
          !(token.tag === "num" && prev.tag === "adj")) ||
        (token.tag === "noun" && prev.tag === "noun") ||
        // one side · one long night — one 은 혼자서도 서는 말이라 갈래가 «num»이 아니다
        (["noun", "adj"].includes(token.tag) && prev.low === "one") ||
        (ACTION.includes(token.tag) &&
          token.tag !== "to" &&
          ACTION.includes(prev.tag) &&
          prev.tag !== "verb") ||
        clings(token, prev, span[i + 1]) ||
        // about saving water — keeps on swinging 의 on 은 동사에 붙은 말이다
        (prev.form === "ing" &&
          span[i - 2]?.tag === "prep" &&
          !(i > 2 && clings(span[i - 2], span[i - 3], prev)) &&
          [...PHRASE, "obj", "it", "self"].includes(token.tag)) ||
        // pushing them can hurt … — 첫머리의 동명사와 그 목적어
        (i === 1 &&
          prev.form === "ing" &&
          ["obj", "it", "self"].includes(token.tag)) ||
        // that one exception · to no one
        (token.low === "one" &&
          /^(?:that|this|each|every|no|any|which)$/.test(prev.low)) ||
        // the gray one · the later ones — 빛깔 이름은 품사표가 명사로 읽는다
        (/^ones?$/.test(token.low) &&
          ["det", "poss"].includes(last[0].tag) &&
          (["adj", "adv"].includes(prev.tag) || COLOR.test(prev.low))) ||
        // has to ask
        (token.tag === "to" &&
          prev.tag === "have" &&
          span[i + 1]?.tag === "verb") ||
        // than I expected
        (span[i - 2]?.low === "than" &&
          prev.tag === "subj" &&
          ACTION.includes(token.tag)) ||
        // to the old store · because of
        (prev.low === "to" &&
          [
            "det",
            "poss",
            "obj",
            "it",
            "self",
            "num",
            "adj",
            "noun",
            "name",
          ].includes(token.tag)) ||
        (token.low === "of" && /^(?:because|instead|out)$/.test(prev.low)) ||
        // all the way home
        (["det", "poss"].includes(token.tag) &&
          /^(?:all|both|half)$/.test(prev.low)) ||
        // similar enough
        (token.low === "enough" && ["adj", "adv"].includes(prev.tag)) ||
        // too obvious · long gone
        (prev.tag === "adv" && ["adj", "adv"].includes(token.tag)) ||
        // in which · of water 처럼 전치사는 뒷말과 한 마디다
        (prev.tag === "prep" && !(i > 1 && clings(prev, span[i - 2], token))));
    if (joins) last.push(token);
    else out.push([token]);
  });
  return out.map((group) => group.map(({ text }) => text).join(" "));
}
/** 우리말 뜻을 보고도 어느 쪽을 쓸지 정하지 못하는 명사들 */
const SAME_THING = [
  "dish course food meal",
  "job work task",
  "place spot site location",
  "way method",
  "picture photo photograph image",
  "road street path",
  "town city village",
  "child kid",
  "house home",
  "sound noise",
  "trip journey tour travel",
  "goal aim purpose",
  "shop store",
  "film movie",
  "mistake error",
  "price cost",
  "gift present",
  "rock stone",
  "part piece",
  "reason cause",
  "person human",
].map((names) => names.split(" "));
function otherOrders(phrase: string, hit: GrammarHit, span: Word1[]): string[] {
  const placed = complementOf(span);
  if (placed) {
    // keep alive the tradition 은 굳은 말이고, make higher the sea 는 목적어가 길 때만 쓴다
    if (
      !/^(?:alive|possible|clear|open|available|visible|necessary)$/.test(
        span[placed.end].low,
      ) &&
      placed.end - placed.from < 4
    )
      return [];
    const say = (tokens: Word1[]) => tokens.map(({ text }) => text).join(" ");
    return [
      [
        say(span.slice(0, placed.from)),
        span[placed.end].text,
        say(span.slice(placed.from, placed.end)),
      ].join(" "),
    ];
  }
  // my throat was so sore that … ↔ so sore was my throat that …
  const so = span.findIndex(
    ({ low }, i) =>
      low === "so" &&
      i > 1 &&
      span[i - 1].tag === "be" &&
      span[i + 1]?.tag === "adj" &&
      span[i + 2]?.low === "that",
  );
  if (
    so > 0 &&
    span
      .slice(0, so - 1)
      .every(({ tag }) =>
        ["det", "poss", "num", "adj", "noun", "name", "subj", "it"].includes(
          tag,
        ),
      )
  )
    return [
      [
        ...span.slice(so, so + 2),
        span[so - 1],
        ...span.slice(0, so - 1),
        ...span.slice(so + 2),
      ]
        .map(({ text }) => text)
        .join(" "),
    ];
  // complete involvement is what you want ↔ what you want is complete involvement
  const what = span.findIndex(
    ({ low }, i) => low === "what" && i > 1 && span[i - 1].tag === "be",
  );
  if (hit.rule === "what" && what > 0) {
    const from = ["sub", "that"].includes(span[0].tag) ? 1 : 0;
    const subject = span.slice(from, what - 1);
    if (
      subject.length &&
      subject.every(({ tag }) =>
        ["det", "poss", "num", "adj", "noun", "name"].includes(tag),
      )
    )
      return [
        [
          ...span.slice(0, from),
          ...span.slice(what),
          span[what - 1],
          ...subject,
        ]
          .map(({ text }) => text)
          .join(" "),
      ];
  }
  if (hit.rule !== "prep-which") return [];
  const [prep, which] = hit.right.split(" ");
  const at = phrase.indexOf(hit.right);
  const end = relativeEnd(span, hit.start + hit.right.length);
  if (at < 0 || which === "whom" || end === null) return [];
  const cut = end - span[0].start;
  return [
    `${phrase.slice(0, at)}${which}${phrase.slice(at + hit.right.length, cut)} ${prep}${phrase.slice(cut)}`,
  ];
}
/** which 뒤 관계절이 끝나는 자리 — 거기에 전치사를 보낼 수 있을 때만. to부정사가 오거나 부사구가 끼면 null */
function relativeEnd(span: Word1[], after: number): number | null {
  const first = span.findIndex(({ start }) => start >= after);
  if (first < 0 || span[first].tag === "to") return null;
  const NAMES = ["det", "poss", "num", "adj", "noun", "name", "obj", "it"];
  const ACTION = ["modal", "have", "be", "do", "not", "verb"];
  let at = first;
  while ([...NAMES, "subj"].includes(span[at]?.tag)) at++;
  if (at === first || !ACTION.includes(span[at]?.tag)) return null;
  // 동사 무리 — was based · had taken. 과거분사까지만 한 무리다
  while (
    ACTION.includes(span[at + 1]?.tag) &&
    span[at].tag !== "verb" &&
    !(span[at].tag === "be" && span[at + 1].tag !== "verb")
  )
    at++;
  // «was based remains» — 바로 뒤에 바깥 문장의 동사
  if (ACTION.includes(span[at + 1]?.tag)) return span[at].end;
  // 수동태 뒤에는 목적어가 없다 — remains 처럼 명사로도 읽히는 말은 바깥 문장의 동사다
  if (span[at].form === "pp" && span[at - 1]?.tag === "be" && span[at + 1])
    return verbReadings(span[at + 1].low).length ? span[at].end : null;
  // planned to deliver
  while (span[at + 1]?.tag === "to" && span[at + 2]?.form === "base") at += 2;
  while (NAMES.includes(span[at + 1]?.tag)) at++;
  return at === span.length - 1 ? span[at].end : null;
}
const wordOrder: Generator = (passage, ask, random) => {
  const found = new Candidates<{
    from: number;
    to: number;
    hit: GrammarHit;
    sentence: Sentence;
    score: number;
  }>();
  for (const sentence of passage.sentences) {
    if (!sentence.ko || sentence.quoted) continue;
    const { tokens, text } = sentence;
    const hits = hitsIn(text, ask.grade).filter(({ rule }) => STRUCTURES[rule]);
    if (!hits.length) continue;
    // 중학교 문장은 일곱 낱말 안팎이라 다섯 낱말부터 묻는다
    const least = ask.grade && isMiddle(ask.grade) ? 5 : 7;
    for (let end = least - 1; end < tokens.length; end++) {
      if (tokens[end].tag !== "p" || !/^[,.;:!?]$/.test(tokens[end].text))
        continue;
      for (let size = least; size <= 12; size++) {
        const start = end - size;
        if (start < 0) break;
        const span = tokens.slice(start, end);
        if (span.some(({ tag }) => tag === "p")) break;
        const opens =
          start === 0 ||
          ["p", "verb", "prep", "be", "conj"].includes(tokens[start - 1].tag);
        // 구절은 새 말에서 시작한다 — 앞말에 매인 낱말의 가운데를 자르지 않는다
        if (
          !opens ||
          ![
            "det",
            "poss",
            "wh",
            "that",
            "sub",
            "to",
            "noun",
            "subj",
            "it",
            "verb",
            "num",
          ].includes(span[0].tag)
        )
          continue;
        if (tokens[start - 1]?.tag === "be" && span[0].tag === "verb") continue;
        // a balloon in | the sketch may be gone · two dots and | a line can become one — 주어의 뒤쪽만 떼면 딴말이 된다
        const verbAt = span.findIndex(
          ({ tag }) => !["det", "poss", "num", "adj", "noun"].includes(tag),
        );
        if (
          verbAt > 0 &&
          ["modal", "be", "have", "do", "verb"].includes(span[verbAt].tag) &&
          (tokens[start - 1]?.tag === "prep" ||
            (tokens[start - 1]?.tag === "conj" &&
              tokens[start - 2]?.tag === "noun"))
        )
          continue;
        // a child building | a block tower may not know … — 앞 동사의 목적어를 주어처럼 떼면 딴말이 된다
        const lead = tokens[start - 1];
        if (
          verbAt > 0 &&
          lead?.tag === "verb" &&
          !TAKES_THAT.test(lead.base ?? "") &&
          (["modal", "be", "have", "do"].includes(span[verbAt].tag) ||
            ["s", "past"].includes(span[verbAt].form ?? ""))
        )
          continue;
        // Giving | more stalls to the line is fair · without | help it may not survive — 앞말의 목적어에서 끊으면 뒤의 동사는 다른 주어의 것이다
        if (
          verbAt > 0 &&
          (lead?.form === "ing" || lead?.tag === "prep") &&
          ["det", "poss", "num", "adj", "noun"].includes(span[0].tag)
        ) {
          const main = span.findIndex(({ tag, form }) =>
            ["modal", "be", "have", "do"].includes(tag)
              ? true
              : tag === "verb" && (form === "s" || form === "past"),
          );
          if (
            main > 0 &&
            !span.slice(0, main).some(
              ({ tag, low }, i) =>
                ["that", "wh", "sub"].includes(tag) ||
                // spending | more than it changes the amount — than 뒤의 동사는 제 주어를 데리고 있다
                low === "than" ||
                (tag === "to" && span[i + 1]?.form === "base"),
            )
          )
            continue;
        }
        // an animal or | plant that can expect a long life — 관사를 앞말과 나눠 써 a 가 plant 앞에도 온다
        if (
          tokens[start - 1]?.tag === "conj" &&
          tokens[start - 2]?.tag === "noun" &&
          span[0].tag === "noun" &&
          span.some(({ low }) => /^(?:the|an?)$/.test(low))
        )
          continue;
        const from = tokens[start].start;
        const to = tokens[end - 1].end;
        const inside = hits.filter((hit) => hit.start >= from && hit.end <= to);
        if (!inside.length) continue;
        if (
          span.some(
            (token, i) =>
              token.tag === "conj" ||
              token.tag === "?" ||
              token.tag === "name" ||
              /['’-]/.test(token.text) ||
              FREE_ADVERB(token, span[i + 1]) ||
              FREE_TIME(span, i) ||
              FREE_SPAN(span, i) ||
              // please let me know ↔ let me know please
              span[i].low === "please" ||
              // stays the same no matter who is watching ↔ no matter who is watching, …
              (i > 0 &&
                span[i].low === "no" &&
                span[i + 1]?.low === "matter") ||
              // a higher stage of development ↔ a stage of higher development
              (span[i].tag === "adj" &&
                /er$/.test(span[i].low) &&
                span[i + 1]?.tag === "noun" &&
                span[i + 2]?.low === "of" &&
                span[i + 3]?.tag === "noun") ||
              // which file is the newest ↔ which is the newest file
              (span[i].low === "which" &&
                span[i + 1]?.tag === "noun" &&
                span[i + 2]?.tag === "be" &&
                span[i + 3]?.low === "the") ||
              FREE_MOST(span, i),
          ) ||
          swaps(span)
        )
          continue;
        // What … is ~ 는 앞뒤를 바꾸어도 말이 된다
        if (
          span[0].low === "what" &&
          (start === 0 || tokens[start - 1].tag === "p") &&
          span.some(({ tag }) => tag === "be")
        )
          continue;
        // the dish that comes prior to the main course — 두 명사를 맞바꿔도 같은 뜻이 된다
        if (
          SAME_THING.some(
            (names) =>
              new Set(
                span
                  .map(({ low }) => low.replace(/s$/, ""))
                  .filter((low) => names.includes(low)),
              ).size > 1,
          )
        )
          continue;
        // understands their emotional state without requiring them to change it — 목적어와 그것을 받는 it 을 맞바꿔도 같은 뜻이 된다
        const again = span.findIndex(
          ({ low }, i) =>
            i > verbAt &&
            low === (span[verbAt - 1]?.number === "pl" ? "them" : "it") &&
            span[i - 1].tag === "verb",
        );
        if (
          verbAt > 0 &&
          again > 0 &&
          tokens[start - 1]?.tag === "verb" &&
          !span
            .slice(verbAt, again)
            .some(({ tag }) => tag === "that" || tag === "wh")
        )
          continue;
        const adjectives = span.filter(({ tag }) => tag === "adj").length;
        if (adjectives > 2) continue;
        const worth = ({ rule, own }: GrammarHit) =>
          STRUCTURES[rule] * 2 + (own ? OWN_ORDER : 0);
        const hit = [...inside].sort((a, b) => worth(b) - worth(a))[0];
        if (twoWays(span, hit, sentence.ko)) continue;
        // by which speakers create, at the moment …, a duty — 목적어를 두고 잘리지 않는다
        if (
          hit.rule === "prep-which" &&
          tokens[end].text === "," &&
          span[span.length - 1].tag === "verb" &&
          span[span.length - 2].tag !== "be"
        )
          continue;
        const score =
          worth(hit) - adjectives * 0.5 - Math.abs(size - 9) * 0.5 + random();
        found.add(`${sentence.index}|${hit.start}`, {
          from,
          to,
          hit,
          sentence,
          score,
        });
      }
    }
  }
  const drawn = found.draw(4, random);
  if (!drawn) return null;
  const { sentence, hit, score, from: opens, to: closes } = drawn;
  const phrase = sentence.text.slice(opens, closes);
  const words = wordCount(phrase);
  const span = sentence.tokens.filter(
    ({ start, end }) => start >= opens && end <= closes,
  );
  // 우리말 뜻과 낱말을 다 주므로 기본은 2 — 절이 하나 더 들거나 길면 하나씩 올린다
  const level = Math.min(
    4,
    2 +
      (span.slice(1).some(({ tag }) => ["wh", "that", "sub"].includes(tag))
        ? 1
        : 0) +
      (words >= 10 ? 1 : 0) +
      (hit.rule === "prep-which" ? 1 : 0),
  );
  const complement = complementOf(span);
  const tail = complement
    ? ` 목적어(${span
        .slice(complement.from, complement.end)
        .map(({ text }) => text)
        .join(
          " ",
        )}) 뒤에 그 상태를 말하는 ${josa(span[complement.end].text, "을/를")} 놓는다.`
    : "";
  return {
    type: "word_order",
    level,
    answer: 0,
    score,
    marked: withMarks(passage.text, [
      {
        start: sentence.start + opens,
        end: sentence.start + closes,
        mark: `[[1.o||${phrase}]]`,
      },
    ]),
    question: {
      q: 1,
      ...NONE,
      distractors: [],
      open: {
        conditions: [
          { kind: "no_extra", text: "꼴을 바꾸거나 낱말을 더하지 말 것" },
          { kind: "meaning", text: `문장의 뜻: ${sentence.ko}` },
        ],
        answers: [phrase],
        accepted: [otherOrders(phrase, hit, span)],
        criteria: [
          { what: `${josa(hit.point, "을/를")} 바르게 썼다`, share: 50 },
          { what: "나머지 낱말의 차례가 바르다", share: 50 },
        ],
      },
      evidence: [phrase],
      explanation: `${hit.why.replace(/ 선행사를 품은 what은 올 수 없다\.$/, "")}${tail} 마디로 끊으면 ${chunksOf(span).join(" / ")}이다.`,
      level,
      levelReason: `${words}낱말이고 ${josa(hit.point, "을/를")} 알아야 차례가 정해진다.`,
      skills: [hit.point, "어순"],
    },
  };
};

/* ───────────── 어형 바꾸기 ───────────── */

/** 바른 꼴이 하나로 정해지는 규칙만 — 시제나 수로 갈릴 수 있는 것은 쓰지 않는다 */
const FORMS: Record<string, number> = {
  passive: 3,
  perfect: 2,
  "prep-gerund": 2,
  "to-gerund": 4,
  "to-object": 2,
  "gerund-object": 3,
  "participle-end": 4,
  "participle-start": 4,
  "participle-after-noun": 4,
  "object-to": 3,
  "dummy-it": 2,
  "adverb-verb": 2,
  "adverb-modifier": 3,
};
/** 중학교에서만 묻는 어형 — 견주는 말 · 수 · 때가 문장에 드러나 꼴이 하나로 정해지는 것 */
const MIDDLE_FORMS: Record<string, number> = {
  "past-time": 2,
  degree: 2,
  superlative: 2,
  plural: 2,
  progressive: 2,
  "progressive-past": 2,
};
const formLevel = (rule: string, grade?: PassageGrade) =>
  FORMS[rule] ?? (grade && isMiddle(grade) ? MIDDLE_FORMS[rule] : undefined);
function plainForm(hit: GrammarHit): string | null {
  const word = hit.right.toLowerCase().split(" ").at(-1)!;
  // 틀린 꼴이 곧 바탕 꼴이다. more · most 는 바탕 꼴이 many · much 로 갈려 묻지 않는다
  if (/^(?:degree|plural)$/.test(hit.rule) && word !== "more") return hit.wrong;
  if (hit.rule === "superlative")
    return word === "most" ? null : (gradedOf(word)?.base ?? null);
  if (/^adverb/.test(hit.rule)) return adjectiveOf(word);
  if (gradedOf(word) && !verbReadings(word).length) return null;
  return verbReadings(word)[0]?.base ?? null;
}
/**
 * 조동사 뒤의 수동태 — «may still be justified» 에 justifiable 을 쓴 답은 틀렸다고 할 수 없다(«할 만하다»). 어형으로는 묻지 않는다.
 */
function ableFits(passage: Passage, { rule, sentence, from }: Placed) {
  if (rule !== "passive") return false;
  const { tokens, start } = passage.sentences[sentence];
  let at = tokens.findIndex((token) => start + token.start === from) - 1;
  while (["be", "adv", "not"].includes(tokens[at]?.tag ?? "")) at--;
  return tokens[at]?.tag === "modal";
}
/** 진행형 자리에 과거분사도 되는가 — «The cake is (bake)». 뒤에 목적어가 있어야 -ing 하나로 정해진다 */
function passiveFits(passage: Passage, { rule, sentence, from }: Placed) {
  if (!/^progressive/.test(rule)) return false;
  const { tokens, start } = passage.sentences[sentence];
  const at = tokens.findIndex((token) => start + token.start === from);
  return !["det", "poss", "obj", "it", "num"].includes(
    tokens[at + 1]?.tag ?? "",
  );
}
/** «expects a lower volume (help)» — that 을 뺀 절로 읽어 will help 라고 쓴 답도 맞다 */
function clauseFits(passage: Passage, { rule, sentence, from }: Placed) {
  if (rule !== "object-to") return false;
  const { tokens, start } = passage.sentences[sentence];
  const before = tokens.filter((token) => start + token.start < from);
  // me · him 은 주어가 될 수 없어 to 하나로 정해진다
  return (
    before.at(-1)?.tag !== "obj" &&
    before.findLast(({ tag }) => tag === "verb")?.base === "expect"
  );
}
/** planned to deliver 자리에 planned on delivering 을 쓴 답도 두 낱말로 맞다 */
const onForm = ({ rule, why, wrong }: Placed): string[] =>
  rule === "to-object" && /^동사 (?:plan|decide) /.test(why)
    ? [`on ${wrong}`]
    : [];
/** forces us to notice 자리에 forces us into noticing 을 쓴 답도 두 낱말로 맞다 */
const intoForm = ({ rule, why, right }: Placed): string[] =>
  rule === "object-to" &&
  /^동사 (?:force|lead|persuade)의 /.test(why) &&
  /^to \w+$/.test(right)
    ? [`into ${formsOf(right.slice(3)).ing}`]
    : [];
/** the burden of proving that … 자리에 of proof that … 을 쓴 답도 한 낱말로 맞다 */
const THAT_NOUN: Record<string, string> = {
  announcing: "announcement",
  arguing: "argument",
  assuming: "assumption",
  believing: "belief",
  concluding: "conclusion",
  discovering: "discovery",
  knowing: "knowledge",
  proving: "proof",
  realizing: "realization",
  suggesting: "suggestion",
};
const nounForm = ({ why, right }: Placed): string[] =>
  /^전치사 .*\(that …\)/.test(why) && THAT_NOUN[right]
    ? [THAT_NOUN[right]]
    : [];
/** «are (use) for different things» 에 useful 을, «are (build) on this idea» 에 building 을 쓴 답도 한 낱말로 맞다 */
const PASSIVE_TOO: Record<string, string> = {
  "used for": "useful",
  "built on": "building",
};
function besidePassive(
  passage: Passage,
  { rule, sentence, to, right }: Placed,
): string[] {
  if (rule !== "passive") return [];
  const { text, start } = passage.sentences[sentence];
  const [next = ""] = /^ \w+/.exec(text.slice(to - start)) ?? [];
  // familiar enough to be (recognize) by the second — recognizable 도 맞다
  if (right === "recognized" && next === " by")
    return ["recognizable", "recognisable"];
  const other = PASSIVE_TOO[`${right}${next}`];
  return other ? [other] : [];
}
const wordForm: Generator = (passage, ask, random) => {
  const pool = placedHits(passage, ask.grade).flatMap((hit) => {
    const base = formLevel(hit.rule, ask.grade) ? plainForm(hit) : null;
    return base &&
      base !== hit.right.toLowerCase() &&
      base !== "person" &&
      !ableFits(passage, hit) &&
      !passiveFits(passage, hit) &&
      !clauseFits(passage, hit)
      ? [{ ...hit, base }]
      : [];
  });
  const found = new Candidates<{ three: typeof pool; score: number }>();
  for (let turn = 0; turn < 30; turn++) {
    const three: typeof pool = [];
    for (const hit of shuffled(pool, random))
      if (
        three.length < 3 &&
        three.every(
          (one) =>
            one.family !== hit.family &&
            one.base !== hit.base &&
            apart(one, hit, 20),
        )
      )
        three.push(hit);
    if (three.length < 3) continue;
    const score =
      three.reduce((sum, { rule }) => sum + formLevel(rule, ask.grade)!, 0) +
      new Set(three.map(({ sentence }) => sentence)).size;
    three.sort((a, b) => a.from - b.from);
    found.add(three.map(({ from }) => from).join("-"), { three, score });
  }
  const drawn = found.draw(3, random);
  if (!drawn) return null;
  const { three, score } = drawn;
  // 한 칸만 어려운 것을 어려운 문항이라 하지 않는다
  const [, middle, top] = three
    .map(({ rule }) => formLevel(rule, ask.grade)!)
    .sort((a, b) => a - b);
  const level = top >= middle + 2 ? middle + 1 : middle;
  const lengths = three.map(({ right }) =>
    wordCount(right) === 1 ? "한 낱말" : "두 낱말",
  );
  return {
    type: "word_form",
    level,
    answer: 0,
    score,
    marked: withMarks(
      passage.text,
      three.map((hit, i) => ({
        start: hit.from,
        end: hit.to,
        mark: `[[1.w${i + 1}|(${hit.base})|${hit.right}]]`,
      })),
    ),
    question: {
      q: 1,
      ...NONE,
      distractors: [],
      open: {
        conditions: [
          {
            kind: "words",
            text:
              new Set(lengths).size === 1
                ? `각각 ${lengths[0]}로 쓸 것`
                : `차례로 ${lengths.join(", ")}로 쓸 것`,
          },
        ],
        answers: three.map(({ right }) => right),
        accepted: three.map((hit) => [
          ...otherSpellings(hit.right),
          ...onForm(hit),
          ...intoForm(hit),
          ...nounForm(hit),
          ...besidePassive(passage, hit),
        ]),
        criteria: three.map(({ right, point }, i) => ({
          what: `${right} — ${point}`,
          share: i === 2 ? 34 : 33,
        })),
      },
      evidence: [
        ...new Set(
          three.map(({ sentence }) => passage.sentences[sentence].text),
        ),
      ],
      explanation: three
        .map(({ right, why }) => `${right}: ${shortWhy(why)}`)
        .join(" "),
      level,
      levelReason: "자리마다 문장 구조를 보고 알맞은 꼴을 정한다.",
      skills: [...new Set(three.map(({ point }) => point))].slice(0, 4),
    },
  };
};
/** 세 자리를 한 해설에 담도록 줄인 까닭 */
const shortWhy = (why: string) =>
  why
    .replace(
      /「be동사 \+ 과거분사」의 수동태로 써야 한다/,
      "수동태로 써야 한다",
    )
    .replace(
      /주어가 그 동작을 하는 것이 아니라 당하는 대상이고/,
      "주어가 그 동작을 당하고",
    )
    .replace(
      /쉼표 앞에 이미 완전한 절이 있고 이어 주는 접속사가 없으므로 동사를 또 쓰지 못하고, /,
      "앞에 완전한 절이 있고 접속사가 없으므로 ",
    )
    .replace(/뒤에서 그 목적어가 하는 동작을 나타내므로/, "뒤이므로");

/* ───────────── 등록표 ───────────── */

const GENERATORS = {
  order,
  insertion,
  grammar,
  vocabulary,
  word_order: wordOrder,
  word_form: wordForm,
} as const satisfies Partial<Record<PassageType, Generator>>;
export type EngineType = keyof typeof GENERATORS;
export const ENGINE_TYPES = Object.keys(GENERATORS) as EngineType[];
export const isEngineType = (type: string): type is EngineType =>
  Object.hasOwn(GENERATORS, type);
export { RULES as GRAMMAR_RULES };

/** 글 하나에서 그 유형의 문항 하나. 근거가 모자라면 null, 모르는 유형이면 던진다. */
export function makeItem(
  type: string,
  source: Source | Passage,
  ask: Ask,
): Made | null {
  if (!isEngineType(type))
    throw new Error(
      `엔진이 만들지 못하는 유형입니다: ${type} (만드는 유형: ${ENGINE_TYPES.join(", ")})`,
    );
  const passage = "sentences" in source ? source : preparePassage(source);
  if (/[|[\]]/.test(passage.text))
    throw new Error("글에 | [ ] 가 있으면 표시를 심을 수 없습니다.");
  const made = GENERATORS[type](passage, ask, seeded(ask.seed));
  // 어떤 길로 만들었든 원문으로 되돌아가야 한다
  if (made) made.question.explanation = made.question.explanation.trim();
  return made;
}

/**
 * 여러 글에서 이어 낼 때 — 정답 자리를 돌려 가며 부르고, 그 자리로 안 되면 되는 자리로. `used` 는 이 유형에서 지금까지 쓴 자리의 수(다섯).
 * 중학교 어법은 덜 쓴 자리 가운데 제 학년 문법을 물을 수 있는 자리를 먼저 찾는다. 한 자리가 다른 자리보다 둘 넘게 앞서지 않는 안에서만이다.
 */
export function makeInTurn(
  type: EngineType,
  source: Source | Passage,
  ask: Omit<Ask, "answer">,
  used: readonly number[],
): Made | null {
  const passage = "sentences" in source ? source : preparePassage(source);
  const { grade } = ask;
  if (type === "grammar" && grade && isMiddle(grade)) {
    const least = Math.min(...used);
    const seats = used
      .map((count, i) => ({ count, answer: i + 1 }))
      .filter(({ count }) => count < least + 2)
      .sort((a, b) => a.count - b.count);
    let review: Made | null = null;
    for (const { answer } of seats) {
      const made = makeItem(type, passage, { ...ask, answer });
      if (made && middlePoint(grade, made.question.skills[0])?.[0] === grade)
        return made;
      review ??= made;
    }
    if (review) return review;
  }
  const turn = used.reduce((sum, count) => sum + count, 0);
  const seat =
    typeSpec(type).shape === "open"
      ? null
      : makeItem(type, passage, { ...ask, answer: (turn % 5) + 1 });
  return seat ?? makeItem(type, passage, ask);
}

/** 그 문항이 묻는 것 — 어법 · 어휘는 틀린 자리, 나머지는 표시한 글. 같으면 같은 문항이다 */
export function askedOf({ type, marked }: Made): string {
  if (type !== "grammar" && type !== "vocabulary") return marked;
  let grown = 0;
  for (const found of marked.matchAll(/\[\[1\.\d\|([^|\]]*)\|([^\]]*)\]\]/g)) {
    const [whole, shown, right] = found;
    // 앞의 표시들이 늘린 만큼 빼야 원문의 자리다 — 안 그러면 밑줄만 다른 같은 문항을 둘로 센다
    if (shown !== right) return `${found.index - grown}|${right}`;
    grown += whole.length - right.length;
  }
  return marked;
}
/** 바꿔 놓은 자리 — 원문에서 몇 번째 낱말 뒤의 어느 말인가 */
function changedSpots(marked: string): string[] {
  const out: string[] = [];
  let before = "";
  let from = 0;
  for (const found of marked.matchAll(/\[\[([^\]]*)\]\]/g)) {
    const [, shown = "", right = ""] = found[1].split("|");
    before += marked.slice(from, found.index);
    from = found.index + found[0].length;
    // 순서 — 끊은 자리가 묻는 자리다
    if (found[1].endsWith(".cut")) out.push(`${wordCount(before)}|`);
    if (shown !== right)
      out.push(`${wordCount(before)}|${right.trim().toLowerCase()}`);
    before += right;
  }
  return out;
}
/** 통째로 쓰게 하는 토막(영작 · 배열)의 낱말 자리 — [처음, 끝) */
function writtenSpans(marked: string): [number, number][] {
  const out: [number, number][] = [];
  let before = "";
  let from = 0;
  for (const found of marked.matchAll(/\[\[([^\]]*)\]\]/g)) {
    const [name, , right = ""] = found[1].split("|");
    before += marked.slice(from, found.index);
    from = found.index + found[0].length;
    if (/\.[ko]$/.test(name)) {
      const start = wordCount(before);
      out.push([start, start + wordCount(right)]);
    }
    before += right;
  }
  return out;
}
/** 그 글에 이미 딸린 문항이 묻는 자리인가 — 묻는 자리의 절반이 넘게 같으면 되풀이다. `texts` 는 원래 문항의 표시된 글 */
export function alreadyAsked(made: Made, texts: readonly string[]): boolean {
  const written = texts.flatMap(writtenSpans);
  if (
    writtenSpans(made.marked).some(([a, b]) =>
      written.some(([c, d]) => (Math.min(b, d) - Math.max(a, c)) * 2 > b - a),
    )
  )
    return true;
  const own = changedSpots(made.marked);
  const taken = new Set(texts.flatMap(changedSpots));
  return own.filter((spot) => taken.has(spot)).length * 2 > own.length;
}
/** 글 하나에서 묻는 것이 서로 다른 문항을 `count` 개까지. 글이 품은 만큼만 나온다 */
export function makeMany(
  type: string,
  source: Source | Passage,
  count: number,
  ask: Ask,
): Made[] {
  const passage = "sentences" in source ? source : preparePassage(source);
  const out = new Map<string, Made>();
  for (let turn = 0; turn < count * 8 && out.size < count; turn++) {
    const made = makeItem(type, passage, {
      ...ask,
      seed: ask.seed + turn * 7919,
    });
    if (!made) {
      // 정답 자리를 정해 부른 것이 아니면 다른 씨앗도 마찬가지다
      if (!ask.answer) break;
      continue;
    }
    const key = askedOf(made);
    if (!out.has(key)) out.set(key, made);
  }
  return [...out.values()];
}

const levelKey = (level: number): PassageLevel =>
  level <= 2 ? "low" : level === 3 ? "mid" : "high";
/** 만든 문항을 글의 원고에 얹는다 — 지문 엔진의 지면 · 검사 · 채점이 그대로 읽는다. */
export function asUnit(
  made: Made,
  slot: UnitSlot,
  draft: UnitDraft,
  id = `${slot.id}-${made.type}`,
): { slot: UnitSlot; draft: UnitDraft } {
  const question: QuestionSlot = {
    q: 1,
    type: made.type,
    level: levelKey(made.level),
    answer: made.answer,
  };
  return {
    slot: {
      ...slot,
      // 중학교 단원은 문법마다 갈려 있다 — 글이 익히려던 단원이 아니라 이 문항이 묻는 단원
      grammarTopic:
        (isMiddle(slot.grade) &&
          middlePoint(slot.grade, made.question.skills[0])?.[1]) ||
        slot.grammarTopic,
      id,
      grouping: "single",
      textCount: 1,
      questions: [question],
    },
    draft: {
      ...draft,
      id,
      texts: [{ label: null, marked: made.marked }],
      questions: [made.question],
    },
  };
}
