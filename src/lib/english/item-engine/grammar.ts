/**
 * 어법 규칙의 등록표 — 맞는 글에서 «물을 만한 자리»를 찾고, 그 자리의 분명히 틀린 꼴과 까닭을 함께 낸다.
 *
 * 수학 엔진과 같은 약속: 정답(바른 꼴)은 원문이라 어긋날 수 없고, 조금이라도 다르게 읽힐 자리는 내지 않는다.
 * 규칙을 더할 때는 `RULES` 에 하나를 보태고, 은행의 글에 돌려 나온 자리를 다 읽은 뒤에 남긴다
 * (`scripts/english-item-engine/look.ts`).
 */
import {
  ADJECTIVES,
  adjectiveOf,
  adverbOf,
  formsOf,
  gradedOf,
  GROUPS,
  ING_HEADS,
  isPurePp,
  MASS,
  nounReading,
  verbIn,
  verbReadings,
  withS,
} from "./lexicon";
import { josa } from "./passage";
import { tag, type Token } from "./tagger";

export interface GrammarHit {
  rule: string;
  /** 문법 이름 — 해설과 메타데이터에 쓴다 */
  point: string;
  /** 기출분석 단원표의 문법 단원. 표에 없는 기초 문법이면 null */
  topic: string | null;
  /** 이 자리를 틀리게 냈을 때의 난이도 1 ~ 5 */
  level: number;
  /** 문장 안의 자리 */
  start: number;
  end: number;
  right: string;
  wrong: string;
  /** 바른 꼴이 바른 까닭 — 정답 해설의 앞부분이고, 다른 표시의 «맞는 까닭»이다. «…한다» 로 끝난다 */
  why: string;
  /** 중학교 — 아래 학년의 복습이 아니라 그 학년에서 배우는 문법인가 */
  own?: boolean;
  loose?: boolean;
}
export interface Found {
  at: number;
  /** 끝 낱말(포함). 없으면 한 낱말 */
  to?: number;
  wrong: string;
  why: string;
  level?: number;
  /** 같은 규칙이라도 문법 이름이 다를 때 */
  point?: string;
  /** 틀리게 낸 꼴도 드물게 쓰인다 — 밑줄 · 배열로는 쓰되 어법의 정답으로는 쓰지 않는다 */
  loose?: boolean;
}
export interface Rule {
  id: string;
  point: string;
  topic: string | null;
  level: number;
  find: (t: Token[], s: string) => Found[];
}

const CLAUSE = "명사절";
const RELATIVE = "형용사절 (관계대명사 심화)";
const PARTICIPLE = "분사구문";
const TENSE = "시제 일치·완료시제 심화";

const set = (words: string) => new Set(words.trim().split(/\s+/));
const nominal = (t?: Token) => t?.tag === "noun" || t?.tag === "name";
const finite = (t?: Token) =>
  !!t &&
  (t.tag === "be" || t.tag === "have" || t.tag === "modal" || t.tag === "do"
    ? !/^(?:be|been|being|having)$/.test(t.low)
    : t.tag === "verb" &&
      (t.form === "s" || t.form === "past" || t.form === "base"));
export const caseLike = (like: string, word: string) =>
  /^[A-Z]/.test(like) ? word[0].toUpperCase() + word.slice(1) : word;
const text = (s: string, t: Token[], from: number, to: number) =>
  s.slice(t[from].start, t[to].end);
/** 동사 바로 앞에서 그 동사를 꾸미는 말 */
const BEFORE_VERB = new Set(
  "also often usually always sometimes never rarely seldom still then thus therefore only just even generally typically actually really probably certainly".split(
    " ",
  ),
);
/** 문장 첫머리에서 뒤의 형용사가 아니라 문장 전체를 꾸미는 말 — Then clear water runs … */
const OPENERS = new Set(
  "then now here there today soon still later also again often usually sometimes first next instead however thus therefore maybe perhaps finally suddenly meanwhile".split(
    " ",
  ),
);
/** «through stock records, which …» — 명사 뒤의 -s 꼴 바로 뒤에 쉼표가 오면 동사가 아니라 복수 명사일 수 있다 */
const maybePlural = (t: Token[], i: number) =>
  t[i].form === "s" &&
  !!nounReading(t[i].low) &&
  nominal(t[i - 1]) &&
  t[i + 1]?.text === ",";
/** 명사구의 앞 끝 — 관사 · 소유격 · 형용사를 따라 왼쪽으로 */
function phraseStart(t: Token[], noun: number): number {
  let at = noun;
  while (
    at > 0 &&
    // «rubbing releases tiny threads» — 형용사 앞의 명사는 같은 명사구가 아니다
    (["det", "poss", "adj", "num"].includes(t[at - 1].tag) ||
      (nominal(t[at - 1]) && nominal(t[at])) ||
      (t[at - 1].tag === "adv" && t[at].tag === "adj") ||
      (t[at - 1].tag === "verb" &&
        (t[at - 1].form === "pp" || t[at - 1].form === "ing") &&
        ["det", "poss"].includes(t[at - 2]?.tag)))
  ) {
    at--;
    if (t[at].tag === "det" || t[at].tag === "poss") break;
  }
  return at;
}
const nounPhrase = (s: string, t: Token[], noun: number) =>
  text(s, t, phraseStart(t, noun), noun);

/** 양 · 종류 · 부분을 재는 말 — of 뒤의 말까지가 한 이름이다 */
const MEASURE = set(
  "sheet sheets piece pieces slice slices cup cups glass bottle bottles kind kinds sort sorts type types form forms part parts pair pairs dozens hundreds thousands millions",
);
/**
 * 해설에서 선행사를 짚는 말 — «a sheet of paper» 는 of 로 이어진 말까지. 두 명사 가운데 어느 쪽인지 글자로는 가를 수 없는 자리
 * («the account of a firm that would have stayed safe» · «the card on the cage that explained …» · «lions and tigers, whose …»)에서는
 * 짚지 않는다(빈 글).
 */
function antecedent(s: string, t: Token[], noun: number): string {
  let from = phraseStart(t, noun);
  while (t[from - 1]?.tag === "prep" && nominal(t[from - 2])) {
    if (t[from - 1].low !== "of" || !MEASURE.has(t[from - 2].low)) return "";
    from = phraseStart(t, from - 2);
  }
  if (/^(?:and|or|nor)$/.test(t[from - 1]?.low ?? "") && nominal(t[from - 2]))
    return "";
  return text(s, t, from, noun);
}
const inBrackets = (said: string) => said && `(${said})`;
/** that 을 빼고 절을 바로 받기도 하는 동사 — know (that) that was wrong */
export const TAKES_THAT =
  /^(?:know|think|say|see|hear|guess|understand|realize|notice|remember|forget|learn|find|figure|believe|feel|hope|assume|suppose|discover|show|prove|mean|tell|decide|imagine|admit|claim|suggest|recall|recognize|explain)$/;

/** 동사의 수 — 단수 · 복수가 꼴로 드러나는 것만 */
function verbNumber(t: Token): "sg" | "pl" | null {
  if (/^(?:is|was|has|does)$/.test(t.low)) return "sg";
  if (/^(?:are|were|have|do)$/.test(t.low)) return "pl";
  if (t.tag !== "verb") return null;
  // put · read — 과거형과 글자가 같으면 수를 나타낸 꼴인지 모른다
  if (t.form === "base" && formsOf(t.base!).past === t.low) return null;
  return t.form === "s" ? "sg" : t.form === "base" ? "pl" : null;
}
const FLIP: Record<string, string> = {
  is: "are",
  are: "is",
  was: "were",
  were: "was",
  has: "have",
  have: "has",
  does: "do",
  do: "does",
};
const flipNumber = (t: Token) =>
  FLIP[t.low] ?? (t.form === "s" ? t.base! : withS(t.base!));
const KO_NUMBER = { sg: "단수", pl: "복수" } as const;
const numberWhy = (kind: string, subject: string, number: "sg" | "pl") =>
  `${kind}${inBrackets(subject)}이므로 ${KO_NUMBER[number]} 동사를 써야 한다.`;

/** 동사 바로 앞에서 끝나는 주어 — 머리 명사와, 사이에 낀 마지막 명사 */
function subjectBefore(
  t: Token[],
  verb: number,
): { head: number; near: number; from: number } | null {
  let from = verb;
  while (
    from > 0 &&
    (["noun", "name", "adj", "det", "poss", "num", "prep", "obj"].includes(
      t[from - 1].tag,
    ) ||
      (t[from - 1].tag === "adv" && t[from].tag === "adj") ||
      (t[from - 1].tag === "verb" &&
        t[from - 1].form === "ing" &&
        t[from - 2]?.tag === "prep"))
  )
    from--;
  if (from === verb) return null;
  // 앞이 문장 첫머리 · 쉼표 · 접속사여야 주어의 앞 끝이 분명하다
  const edge = t[from - 1];
  if (edge && !(edge.tag === "sub" || edge.tag === "that" || edge.tag === "p"))
    return null;
  if (edge?.tag === "p" && /^[)”"’]$/.test(edge.text)) return null;
  const body = t.slice(from, verb);
  if (body[0].tag === "prep" || !nominal(t[verb - 1])) return null;
  // «suggested that he take» — 동사원형을 쓰는 절
  if (edge?.tag === "that" && WISHES.has(t[from - 2]?.base ?? "")) return null;
  // «waiting until spring is …» — 주어는 spring 이 아니라 waiting 이다
  if (/^(?:until|till|before|after|since)$/.test(edge?.low ?? "")) {
    const open = t
      .slice(0, from)
      .findLastIndex(({ tag: kind }) => kind === "p");
    // before a debate begins is sensible — 뒤에 동사가 하나 더 있으면 이 동사는 before 절의 것이다
    const rest = t.slice(verb + 1);
    const stop = rest.findIndex(({ tag: kind }) => kind === "p");
    if (
      t[open + 1]?.form === "ing" &&
      !finite((stop < 0 ? rest : rest.slice(0, stop))[0])
    )
      return null;
  }
  const cut = body.findIndex(({ tag: kind }) => kind === "prep");
  const front = cut < 0 ? body : body.slice(0, cut);
  const last = front.length - 1;
  if (!nominal(front[last])) return null;
  return { head: from + last, near: verb - 1, from };
}

const EMOTION = set(
  "surprise excite bore interest disappoint confuse embarrass frighten satisfy please relieve exhaust amaze tire annoy shock thrill fascinate worry",
);
const GERUND_VERBS = set(
  "enjoy avoid finish mind consider practice suggest quit deny delay postpone recommend resist",
);
const TO_VERBS = set(
  "decide want hope plan refuse manage promise agree fail expect afford wish offer tend pretend hesitate seek aim",
);
const OBJECT_TO = set(
  "allow enable encourage cause force ask persuade require advise permit invite urge lead teach remind expect",
);
const PERCEIVE = set("see watch hear feel notice observe");
const WISHES = set(
  "suggest recommend insist demand require propose request ask advise",
);
export const LINKING = set(
  "become seem remain stay appear sound grow turn keep prove feel look",
);
const STRICT = set(
  "make need use create see carry choose buy call share find build face receive use produce provide affect prefer own lack collect record admire describe expect",
);
const THAT_VERBS = set(
  "show suggest believe think know say argue mean find realize assume claim explain prove notice discover imagine feel hope insist reveal understand learn conclude",
);
/** 뒤 동사가 이 가운데 하나면 뒤 절을 온전하다고 볼 수 있다 */
const COMPLETE_BE = /^(?:is|are|was|were)$/;
const NEGATIVE_FRONT = set("rarely seldom never hardly scarcely little nor");
const PLACE = set(
  "place room city town house school world area country garden street building home library park region field shop classroom kitchen situation case culture society market museum village office space stage",
);

const relativeKo: Record<string, string> = {
  that: "that을",
  which: "which를",
  who: "who를",
};

/** «a … of + 복수 명사» 가 수를 어림하는 말로도 읽히는 머리말 */
const HEAPS = set(
  "heap pile stack bunch handful load host array mass string swarm wave flood stream collection set series",
);
/** 무리의 사람들이 하는 일인가 — The town was choosing · has decided · decides. «The town was quiet» 는 아니다 */
const groupActs = (noun: Token, verb: Token, next?: Token) =>
  GROUPS.has(noun.low) &&
  (verb.tag === "verb" ||
    (next?.tag === "verb" && (next.form === "ing" || verb.tag === "have")));

/** 목적어를 받지 않는 동사 — 관계절이 이것으로 끝나면 관계대명사만으로는 이어지지 않는다 */
const NEVER_OBJECT = new Set(
  (
    "appear arise arrive behave belong come compete cooperate depend differ disappear emerge excel exist fall go happen interact laugh lie live " +
    "listen look occur react relax rely remain respond rest rise sit sleep smile stand stay vanish wait work"
  ).split(" "),
);
/** 목적어를 받기도 하는 이동 동사 — «the gate which they passed in silence» */
const PASSES = new Set(
  "approach climb cross drive enter explore leave pass ride run swim travel walk".split(
    " ",
  ),
);
/**
 * 관계절의 동사 뒤가 비었는가 — «the gate (through) which they had to pass» 는 pass 가 the gate 를 목적어로 받을 수 있어 전치사가 없어도
 * 틀린 말이 아니다. 그런 자리는 묻지 않는다.
 */
function endsOpen(t: Token[], from: number): boolean {
  let at = from;
  while (t[at] && t[at].tag !== "verb") {
    if (t[at].tag === "p") return false;
    at++;
  }
  if (!t[at]) return false;
  while (t[at + 1]?.tag === "to" && t[at + 2]?.tag === "verb") at += 2;
  let before = at - 1;
  while (["adv", "not"].includes(t[before]?.tag ?? "")) before--;
  if (t[at].form === "pp" && t[before]?.tag === "be") return false;
  let after = at + 1;
  while (t[after]?.tag === "adv") after++;
  const bases = verbReadings(t[at].low).map(({ base }) => base);
  const next = t[after];
  if (!next || next.tag === "p" || finite(next))
    return !bases.some((base) => NEVER_OBJECT.has(base));
  return next.tag === "prep" && bases.some((base) => PASSES.has(base));
}
/**
 * 끼어든 말을 닫는 쉼표인가 — «a low hum, he said, which rose» · «small clues, like a broken rope, which are …». 끼어든 말을 걷어 내면
 * which 가 앞의 명사에 바로 붙어 that 도 맞는다.
 */
function closesAside(t: Token[], comma: number): boolean {
  const open = t
    .slice(0, comma)
    .findLastIndex(({ text: said }) => said === ",");
  const aside = t.slice(open + 1, comma);
  // at Corley Dock, which is far — 고유한 이름은 that 이 받지 않는다
  if (open < 1 || !aside.length || t[comma - 1].tag === "name") return false;
  if (
    ["prep", "adv"].includes(aside[0].tag) ||
    /^(?:such|including|especially|like|however|though|for)$/.test(aside[0].low)
  )
    return !aside.some(finite);
  return (
    aside.length <= 4 &&
    aside.some(({ base }) =>
      /^(?:say|think|add|explain|write|recall|claim|note|believe|suppose|know|tell|guess|insist)$/.test(
        base ?? "",
      ),
    )
  );
}
/** «Colleagues who see the signal hesitate …» — 복수 명사를 받는 관계절의 동사다. 목적어 뒤의 원형은 바깥 문장의 동사일 수 있다 */
const ownClause = (t: Token[], verb: number): boolean =>
  /^(?:who|that|which)$/.test(t[verb - 1]?.low ?? "") &&
  t[verb - 2]?.number === "pl";
/** «…, each tower serving the traveler» — 쉼표 뒤에 따로 선 명사구 + -ing. 뒤에 문장의 동사가 오면(a child building a tower may …) 꾸미는 말이다 */
function stands(t: Token[], from: number, ing: number): boolean {
  if (t[from - 1]?.text !== ",") return false;
  const rest = t.slice(ing + 1);
  const stop = rest.findIndex(({ tag: kind }) =>
    ["p", "sub", "that", "wh"].includes(kind),
  );
  return !(stop < 0 ? rest : rest.slice(0, stop)).some(finite);
}
/** 뒤의 절에 초점을 두는 부사 — precisely because · exactly when */
const FOCUS = set(
  "precisely exactly mainly largely partly simply merely chiefly primarily especially particularly solely entirely probably possibly",
);
/** 부사가 꾸미는 말을 부르는 말 — «perfectly well» 의 well 은 부사고 «slightly faster» 의 faster 는 비교급이다 */
function modified(before: Token | undefined, next: Token): string {
  if (next.tag !== "adj") return `과거분사(${next.text})를`;
  if (
    gradedOf(next.low)?.degree === "er" ||
    /^(?:better|worse|further|less|more)$/.test(next.low)
  )
    return `비교급(${next.text})을`;
  if (
    next.low === "well" &&
    before?.tag !== "be" &&
    !LINKING.has(before?.base ?? "")
  )
    return `부사(${next.text})를`;
  return `형용사(${next.text})를`;
}
/** 물음을 품는 명사 — «a decision about which stroke suits the ball» 의 which 는 관계대명사가 아니라 의문사다 */
const ASKS = new Set(
  "advice agreement argument choice clue conclusion debate decision disagreement discussion doubt guess hint idea information judgment knowledge opinion question rule sense".split(
    " ",
  ),
);

export const RULES: readonly Rule[] = [
  /* ───── 수 일치 ───── */
  {
    id: "agree",
    point: "주어와 동사의 수 일치",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        const number = verbNumber(v);
        if (!number || i === 0 || t[i - 1].tag === "adv") return [];
        const subject = subjectBefore(t, i);
        if (!subject) return [];
        const head = t[subject.head];
        const near = t[subject.near];
        if (head.number !== number || t[subject.from].tag === "num") return [];
        if (groupActs(head, v, t[i + 1])) return [];
        // «a heap of sticks were» — 많은 막대기라고 읽으면 복수도 맞다
        if (
          HEAPS.has(head.low) &&
          t[subject.head + 1]?.low === "of" &&
          /^an?$/.test(t[subject.from].low)
        )
          return [];
        if (/^(?:if|as|whether)$/.test(t[subject.from - 1]?.low ?? ""))
          return []; // 가정법의 were
        if (maybePlural(t, i)) return [];
        const opens = OPENERS.has(t[subject.from].low) ? 1 : 0;
        const whole = text(s, t, subject.from + opens, subject.head);
        if (
          /\b(?:both|each|every|either|neither|many|much|most|some|all|any|no|none|half)\b/i.test(
            whole,
          )
        )
          return [];
        const apart = subject.head !== subject.near;
        if (apart && near.number === number) return [];
        return [
          {
            at: i,
            wrong: flipNumber(v),
            level: apart ? 4 : 1,
            why: apart
              ? `동사 앞의 명사(${near.text})가 아니라 ${numberWhy(`${KO_NUMBER[number]} 명사`, whole, number).replace("이므로", "가 주어이므로")}`
              : `주어가 ${numberWhy(`${KO_NUMBER[number]} 명사`, whole, number)}`,
          },
        ];
      }),
  },
  {
    id: "agree-relative",
    point: "관계절 동사의 수 일치",
    topic: RELATIVE,
    level: 3,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        const number = verbNumber(v);
        const link = t[i - 1];
        const noun = t[i - 2];
        if (!number || !link || !/^(?:that|which|who)$/.test(link.low))
          return [];
        if (noun?.tag !== "noun" || noun.number !== number) return [];
        if (noun.low === "matter" && t[i - 3]?.low === "no") return []; // no matter who owns it — 의문사다
        if (groupActs(noun, v, t[i + 1])) return [];
        const front = phraseStart(t, i - 2);
        if (t[front - 1]?.low === "of" && t[front - 2]?.number !== number)
          return [];
        // «the shops near the road that bends» — bend 로 바꾸면 가게들의 이야기로 읽힌다
        if (
          t[front - 1]?.tag === "prep" &&
          t[front - 2]?.tag === "noun" &&
          t[front - 2].number !== number
        )
          return [];
        if (t.slice(0, i - 2).some(({ low }) => low === "one" || low === "it"))
          return []; // one of the … that · it is … that
        return [
          {
            at: i,
            wrong: flipNumber(v),
            why: `관계대명사의 선행사가 ${numberWhy(`${KO_NUMBER[number]} 명사`, antecedent(s, t, i - 2), number)}`,
          },
        ];
      }),
  },
  {
    id: "agree-gerund",
    point: "동명사 주어의 수 일치",
    topic: null,
    level: 3,
    find: (t, s) => {
      const start = t.findIndex(({ tag: kind }) => kind !== "p");
      if (t[start]?.tag !== "verb" || t[start].form !== "ing") return [];
      for (let i = start + 1; i < t.length; i++) {
        if (["p", "wh", "that", "sub", "conj"].includes(t[i].tag)) return [];
        if (!finite(t[i])) continue;
        // «Voting used to be much louder than it is now» — is 의 주어는 it 이다
        if (["subj", "it"].includes(t[i - 1].tag)) return [];
        const number = verbNumber(t[i]);
        if (number !== "sg" || i - start < 2 || maybePlural(t, i)) return [];
        // «Waiting also prevents» — also 는 동사를 꾸민다
        const end = BEFORE_VERB.has(t[i - 1].low) ? i - 2 : i - 1;
        return [
          {
            at: i,
            wrong: flipNumber(t[i]),
            level: t[i - 1].number === "pl" ? 4 : 3,
            why: `주어가 동명사구(${text(s, t, start, end)})이므로 단수 동사를 써야 한다.`,
          },
        ];
      }
      return [];
    },
  },
  {
    id: "agree-what",
    point: "명사절 주어의 수 일치",
    topic: CLAUSE,
    level: 4,
    find: (t, s) => {
      const start = t.findIndex(({ tag: kind }) => kind !== "p");
      if (t[start]?.low !== "what") return [];
      let verbs = 0;
      for (let i = start + 1; i < t.length; i++) {
        if (["p", "wh", "that", "sub", "conj"].includes(t[i].tag)) return [];
        if (!finite(t[i])) continue;
        if (++verbs === 2 && /^(?:is|was|has)$/.test(t[i].low))
          return [
            {
              at: i,
              wrong: flipNumber(t[i]),
              why: `주어가 명사절(${text(s, t, start, i - 1)})이므로 단수 동사를 써야 한다.`,
            },
          ];
        if (verbs === 2) return [];
      }
      return [];
    },
  },
  {
    id: "agree-one-of",
    point: "one of의 수 일치",
    topic: null,
    level: 3,
    find: (t, s) =>
      t.flatMap((one, i): Found[] => {
        if (one.low !== "one" || t[i + 1]?.low !== "of") return [];
        // «Whoever loses a job at one of those restaurants spends less» — 전치사나 동사의 목적어면 주어가 아니다
        if (i && !["p", "sub", "that", "conj"].includes(t[i - 1].tag))
          return [];
        let at = i + 2;
        while (
          t[at] &&
          ["det", "poss", "adj", "adv", "num"].includes(t[at].tag)
        )
          at++;
        if (t[at]?.number !== "pl") return [];
        const verb = t[at + 1];
        if (!verb || verbNumber(verb) !== "sg") return [];
        return [
          {
            at: at + 1,
            wrong: flipNumber(verb),
            why: `주어의 머리말이 복수 명사(${t[at].text})가 아니라 단수인 one이므로 단수 동사를 써야 한다(${text(s, t, i, at)}).`,
          },
        ];
      }),
  },
  {
    id: "agree-each",
    point: "each · every의 수 일치",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        if (verbNumber(v) !== "sg" || !nominal(t[i - 1])) return [];
        const from = phraseStart(t, i - 1);
        if (!/^(?:each|every)$/.test(t[from].low)) return [];
        // «the effect of each dose disappears» — 앞이 전치사나 동사면 그 목적어다. 주어는 더 앞에 있다
        if (/^(?:prep|verb)$/.test(t[from - 1]?.tag ?? "")) return [];
        return [
          {
            at: i,
            wrong: flipNumber(v),
            why: `주어를 ${josa(t[from].low, "이/가")} 꾸며(${text(s, t, from, i - 1)}) 단수로 다루므로 단수 동사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "agree-there",
    point: "there 구문의 수 일치",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((there, i): Found[] => {
        const be = t[i + 1];
        if (
          there.low !== "there" ||
          !be ||
          !/^(?:is|are|was|were)$/.test(be.low)
        )
          return [];
        let at = i + 2;
        while (
          t[at] &&
          ["det", "poss", "adj", "adv", "num"].includes(t[at].tag)
        )
          at++;
        // «a tea stain» — 이은 명사는 끝말이 주어의 수를 정한다
        const from = at;
        while (
          t[at]?.tag === "noun" &&
          t[at + 1]?.tag === "noun" &&
          !["verb", "be", "have", "do", "modal"].includes(t[at + 2]?.tag ?? "")
        )
          at++;
        const noun = t[at];
        if (noun?.tag !== "noun" || noun.number !== verbNumber(be)) return [];
        return [
          {
            at: i + 1,
            wrong: flipNumber(be),
            why: `there 뒤에 오는 주어가 ${numberWhy(`${KO_NUMBER[noun.number as "sg" | "pl"]} 명사`, text(s, t, from, at), noun.number as "sg" | "pl")}`,
          },
        ];
      }),
  },

  /* ───── 관계사 · 명사절 ───── */
  {
    id: "relative-subject",
    point: "관계대명사와 what의 구별",
    topic: RELATIVE,
    level: 3,
    find: (t, s) =>
      t.flatMap((link, i): Found[] => {
        if (!/^(?:that|which)$/.test(link.low) || t[i - 1]?.tag !== "noun")
          return [];
        let at = i + 1;
        while (t[at]?.tag === "adv" || t[at]?.tag === "not") at++;
        if (!finite(t[at])) return [];
        // it is … that 강조는 따로 있다
        if (/\bit (?:is|was)\b/i.test(s.slice(0, link.start))) return [];
        return [
          {
            at: i,
            wrong: "what",
            why: `앞에 선행사${inBrackets(antecedent(s, t, i - 1))}가 있고 뒤에 주어가 빠진 절이 오므로 관계대명사 ${relativeKo[link.low]} 써야 한다. 선행사를 품은 what은 올 수 없다.`,
          },
        ];
      }),
  },
  {
    id: "relative-object",
    point: "관계대명사와 what의 구별",
    topic: RELATIVE,
    level: 4,
    find: (t, s) =>
      t.flatMap((link, i): Found[] => {
        if (!/^(?:that|which)$/.test(link.low) || t[i - 1]?.tag !== "noun")
          return [];
        let at = i + 1;
        while (
          t[at] &&
          ["det", "poss", "adj", "noun", "name", "subj", "it", "adv"].includes(
            t[at].tag,
          )
        )
          at++;
        const verb = t[at];
        if (
          at === i + 1 ||
          verb?.tag !== "verb" ||
          !STRICT.has(verb.base ?? "")
        )
          return [];
        const after = t[at + 1];
        if (
          after &&
          !(after.tag === "p" || after.tag === "prep" || finite(after))
        )
          return [];
        return [
          {
            at: i,
            wrong: "what",
            why: `앞에 선행사${inBrackets(antecedent(s, t, i - 1))}가 있고 뒤에 목적어가 빠진 절이 오므로 관계대명사 ${relativeKo[link.low]} 써야 한다. 선행사를 품은 what은 올 수 없다.`,
          },
        ];
      }),
  },
  {
    id: "what",
    point: "선행사를 품은 관계대명사 what",
    topic: CLAUSE,
    level: 4,
    find: (t, s) =>
      t.flatMap((what, i): Found[] => {
        if (what.low !== "what") return [];
        const before = t[i - 1];
        const first = i === t.findIndex(({ tag: kind }) => kind !== "p");
        // "What was wrong with it?" Grace asked. — 따옴표로 여는 물음의 What 은 묻는 말이다
        if (first && /^[^.!?]*\?/.test(s.slice(what.end))) return [];
        const next = t[i + 1];
        if (!next || next.tag === "noun" || next.tag === "adj") return [];
        if (next.low === "is" && t[i + 2]?.low === "more") return [];
        const ok =
          first ||
          before?.tag === "prep" ||
          before?.tag === "be" ||
          (before?.tag === "verb" && finite(next));
        if (!ok || /^(?:in|than|like)$/.test(before?.low ?? "")) return [];
        let verb = i + 1;
        while (t[verb]?.tag === "adv") verb++;
        // What trapped her — 바로 뒤가 동사면 과거분사로도 읽히는 꼴이어도 빠진 것은 주어다
        const missing =
          finite(t[verb]) || /^[a-z]+ed$/.test(t[verb]?.low ?? "")
            ? "주어가"
            : "목적어나 보어가";
        // If I knew that was in the picture — that 을 «그것»으로 읽으면 맞는 문장이다
        const verbBefore = before?.low === "out" ? t[i - 2] : before;
        if (
          missing === "주어가" &&
          !first &&
          TAKES_THAT.test(verbBefore?.base ?? "")
        )
          return [];
        // That we know about our listener … — know about 은 목적어 없이도 써서 that 절로도 맞는 문장이다
        if (
          before?.tag !== "prep" &&
          t
            .slice(i + 1, i + 9)
            .some(
              ({ base, tag: kind }, at, all) =>
                kind === "verb" &&
                /^(?:know|think|learn|hear|read|write|ask|care|worry|wonder|dream|speak|talk)$/.test(
                  base ?? "",
                ) &&
                /^(?:about|of)$/.test(all[at + 1]?.low ?? ""),
            )
        )
          return [];
        return [
          {
            at: i,
            wrong: caseLike(
              what.text,
              before?.tag === "prep" ? "that" : "that",
            ),
            // asked what had … · wonder what went … 의 what 은 묻는 말이다
            point:
              next.tag === "to" ||
              /^(?:ask|wonder|inquire)$/.test(before?.base ?? "")
                ? "의문사 what"
                : undefined,
            why:
              next.tag === "to"
                ? `뒤에 to부정사(${text(s, t, i + 1, i + (t[i + 2]?.tag === "verb" ? 2 : 1))})가 와 「무엇을 ~할지」라는 뜻이 되므로 의문사 what을 써야 한다.`
                : /^(?:ask|wonder|inquire)$/.test(before?.base ?? "")
                  ? `동사 ${before.base} 뒤에서 무엇인지를 묻는 절을 이끌고 그 절에 ${missing} 빠져 있으므로 의문사 what을 써야 한다.`
                  : `앞에 선행사가 없고 뒤에 ${missing} 빠진 절이 오므로 선행사를 품은 관계대명사 what을 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "relative-adverb",
    point: "관계부사와 관계대명사의 구별",
    topic: "관계부사",
    level: 4,
    find: (t, s) =>
      t.flatMap((where, i): Found[] => {
        if (where.low !== "where") return [];
        const noun = t[i - 1]?.tag === "p" ? t[i - 2] : t[i - 1];
        if (
          noun?.tag !== "noun" ||
          !PLACE.has(nounReading(noun.low)?.base ?? "")
        )
          return [];
        if (finite(t[i + 1]) || endsOpen(t, i + 1)) return [];
        const comma = t[i - 1].tag === "p";
        return [
          {
            at: i,
            wrong: "which",
            why: `앞에 장소를 나타내는 선행사${inBrackets(antecedent(s, t, comma ? i - 2 : i - 1))}가 있고 뒤에 빠진 것이 없는 완전한 절이 오므로 관계부사 where를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "prep-which",
    point: "전치사 + 관계대명사",
    topic: RELATIVE,
    level: 5,
    find: (t) =>
      t.flatMap((which, i): Found[] => {
        const prep = t[i - 1];
        const noun = t[i - 2]?.tag === "p" ? t[i - 3] : t[i - 2];
        if (!/^(?:which|whom)$/.test(which.low) || prep?.tag !== "prep")
          return [];
        if (noun?.tag !== "noun" || finite(t[i + 1])) return [];
        // 바로 뒤가 관사 없는 명사면 «어느 …»일 수 있다. 하나짜리 명사는 의문사로밖에 읽히지 않는다
        if (
          which.low === "which" &&
          t[i + 1]?.tag === "noun" &&
          (t[i + 1].number === "sg" ||
            ASKS.has(nounReading(noun.low)?.base ?? ""))
        )
          return [];
        if (endsOpen(t, i + 1)) return [];
        return [
          {
            at: i - 1,
            to: i,
            wrong: which.low,
            why: `${
              // «half with which to persuade a judge»
              t[i + 1]?.low === "to" && t[i + 2]?.form === "base"
                ? `뒤에 절이 아니라 to부정사(to ${t[i + 2].low})가 이어지므로`
                : "뒤에 빠진 것이 없는 완전한 절이 오므로"
            } 관계대명사만으로는 이어지지 않고 전치사 ${josa(prep.low, "이/가")} 함께 있어야 한다.`,
          },
        ];
      }),
  },
  {
    id: "whose",
    point: "소유격 관계대명사 whose",
    topic: RELATIVE,
    level: 4,
    find: (t, s) =>
      t.flatMap((whose, i): Found[] => {
        if (whose.low !== "whose") return [];
        const comma = t[i - 1]?.tag === "p";
        const noun = comma ? i - 2 : i - 1;
        if (!nominal(t[noun])) return [];
        let at = i + 1;
        while (t[at]?.tag === "adj") at++;
        if (t[at]?.tag !== "noun") return [];
        const head = at;
        while (
          t[at + 1]?.tag === "noun" ||
          // «whose flat tire you once fixed» — 단수 명사 뒤의 원형은 동사가 아니라 명사다
          (t[at].number === "sg" &&
            t[at + 1]?.form === "base" &&
            ["subj", "it", "name"].includes(t[at + 2]?.tag ?? ""))
        )
          at++;
        // «a mill whose machines can run» — that 로 바꾸면 «기계가 돌리는 공장»으로 읽힌다
        const bare = t[at].number !== "sg";
        let verb = at + 1;
        while (
          ["modal", "adv", "not", "have", "do"].includes(t[verb]?.tag ?? "")
        )
          verb++;
        if (
          bare &&
          t[verb]?.tag === "verb" &&
          !["det", "poss", "obj", "noun", "adj", "num", "it"].includes(
            t[verb + 1]?.tag ?? "",
          )
        )
          return [];
        return [
          {
            at: i,
            wrong: comma ? "which" : "that",
            why: `뒤의 명사(${text(s, t, head, at)})가 선행사${inBrackets(antecedent(s, t, noun))}의 것이라는 뜻이므로 소유격 관계대명사 whose를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "comma-which",
    point: "관계대명사의 계속적 용법",
    topic: RELATIVE,
    level: 3,
    find: (t) =>
      t.flatMap((which, i): Found[] => {
        if (which.low !== "which" || t[i - 1]?.text !== ",") return [];
        // «…, which is to manufacture it again»은 «…, that is to manufacture it again»(즉 …)으로도 읽힌다.
        if (t[i + 1]?.low === "is" && ["to", ","].includes(t[i + 2]?.low ?? ""))
          return [];
        if (closesAside(t, i - 1)) return [];
        let at = i + 1;
        while (t[at]?.tag === "adv") at++;
        if (!finite(t[at])) return [];
        return [
          {
            at: i,
            wrong: "that",
            why: "쉼표 뒤에서 앞말을 덧붙여 설명하는 계속적 용법이므로 which를 써야 한다. 관계대명사 that은 쉼표 뒤에 쓰지 않는다.",
          },
        ];
      }),
  },
  {
    id: "that-clause",
    point: "접속사 that과 what의 구별",
    topic: CLAUSE,
    level: 3,
    find: (t, s) =>
      t.flatMap((that, i): Found[] => {
        const before = t[i - 1];
        if (that.low !== "that" || before?.tag !== "verb") return [];
        if (!THAT_VERBS.has(before.base ?? "") || !finite(before)) return [];
        let at = i + 1;
        while (
          t[at] &&
          ["det", "poss", "adj", "noun", "name", "subj", "it", "num"].includes(
            t[at].tag,
          )
        )
          at++;
        if (at === i + 1 || !COMPLETE_BE.test(t[at]?.low ?? "")) return [];
        const after = t[at + 1];
        if (!after || !["adj", "adv", "verb", "det", "not"].includes(after.tag))
          return [];
        return [
          {
            at: i,
            wrong: "what",
            why: `동사(${before.text})의 목적어인 명사절을 이끌고, 뒤에 빠진 것이 없는 완전한 절(${text(s, t, i + 1, at + 1)} …)이 오므로 접속사 that을 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "cleft",
    point: "It ~ that 강조 구문",
    topic: "강조, 도치",
    level: 4,
    find: (t, s) =>
      t.flatMap((that, i): Found[] => {
        if (
          that.low !== "that" ||
          !(nominal(t[i - 1]) || t[i - 1]?.tag === "obj")
        )
          return [];
        const it = t.findIndex(({ low }) => low === "it");
        if (it < 0 || it > i || !/^(?:is|was)$/.test(t[it + 1]?.low ?? ""))
          return [];
        if (
          !["poss", "prep", "name"].includes(t[it + 2]?.tag ?? "") &&
          !/^(?:the|this|these|such)$/.test(t[it + 2]?.low ?? "")
        )
          return [];
        if (
          t
            .slice(it + 2, i)
            .some(
              (k) =>
                finite(k) ||
                k.tag === "p" ||
                (k.tag === "adj" && t[t.indexOf(k) + 1] === that),
            )
        )
          return [];
        if (
          !finite(t[i + 1]) &&
          !["subj", "it", "det", "poss", "noun"].includes(t[i + 1]?.tag ?? "")
        )
          return [];
        return [
          {
            at: i,
            wrong: "what",
            why: `${josa(`It ${t[it + 1].low}`, "과/와")} that 사이에 강조하는 말(${text(s, t, it + 2, i - 1)})을 넣은 강조 구문이므로 that을 써야 한다.`,
          },
        ];
      }),
  },

  /* ───── 분사 · 태 ───── */
  {
    id: "participle-end",
    point: "분사구문",
    topic: PARTICIPLE,
    level: 4,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        if (v.tag !== "verb" || v.form !== "ing" || t[i - 1]?.text !== ",")
          return [];
        if (t[i - 2]?.tag === "adj" && nominal(t[i + 1])) return [];
        // «from crowding … and, while it stays wet, competing» — and 가 앞의 -ing 와 나란히 잇는다
        const open = t.slice(0, i - 1).findLastIndex((k) => k.text === ",");
        if (t[open - 1]?.tag === "conj") return [];
        // is, in a sense, holding the key — 끼운 말을 걷으면 be + -ing 다
        if (t[open - 1]?.tag === "be") return [];
        // overheard Carlos, who plays the king, practicing … — 지각동사의 목적격 보어다
        if (
          t[open + 1]?.tag === "wh" &&
          t
            .slice(0, open)
            .some(
              ({ base }) =>
                PERCEIVE.has(base ?? "") ||
                /^(?:overhear|find|catch|spot|leave|keep)$/.test(base ?? ""),
            )
        )
          return [];
        const main = t.slice(0, i - 1).filter(finite);
        if (!main.length || t[0].tag === "sub") return [];
        // Where neither exists, waiting … is — 앞의 것이 절 하나뿐이면 -ing 는 주어다
        if (
          /^(?:where|when|wherever|whenever|while)$/.test(t[0].low) &&
          !t
            .slice(t.findIndex(({ text }) => text === ",") + 1, i - 1)
            .some(finite)
        )
          return [];
        // ~, following years of protest — 전치사로 굳은 말이라 동작을 덧붙이는 자리가 아니다
        if (
          /^(?:excluding|regarding|concerning|considering|following|according)$/.test(
            v.low,
          )
        )
          return [];
        // “…,” she says, pushing — 말을 옮기는 글에서는 동사를 쉼표로 늘어놓기도 한다
        if (/["“”]/.test(s)) return [];
        // «A, B, and C» 로 늘어놓은 자리와, 뒤에 또 동사가 와 주어가 되는 자리는 뺀다
        const rest = t.slice(i + 1);
        const stop = rest.findIndex(({ tag: kind }) => kind === "p");
        const own = stop < 0 ? rest : rest.slice(0, stop);
        if (rest[stop]?.text === "," || own.some((k) => k.tag === "conj"))
          return [];
        const cut = own.findIndex((k) => ["that", "wh", "sub"].includes(k.tag));
        if (own.slice(0, cut < 0 ? own.length : cut).some(finite)) return [];
        const past = main.some(
          (k) => k.form === "past" || /^(?:was|were|had)$/.test(k.low),
        );
        const forms = formsOf(v.base!);
        // «they lay stones, worked up from both sides» — 목적어가 없으면 앞 명사를 꾸미는 과거분사로도 읽힌다
        const passive =
          forms.past === forms.pp &&
          !NO_PASSIVE.has(v.base!) &&
          (!own.length || own[0].tag === "prep" || own[0].tag === "adv");
        const wrong = past && !passive ? forms.past : forms.s;
        if (wrong === forms.base) return [];
        // brought a coin, told herself … — 같은 주어의 과거 동사를 나열한 것으로도 읽힌다.
        // 뒤에 절이나 재귀대명사가 이어지면 어형을 직접 쓰게 해도 두 꼴이 다 된다.
        const serial =
          past &&
          wrong === forms.past &&
          main.some((token) => token.form === "past");
        if (serial && ["that", "self"].includes(own[0]?.tag ?? "")) return [];
        return [
          {
            at: i,
            wrong,
            ...(serial ? { loose: true } : {}),
            ...(v.low === "including" ? { point: "전치사 including" } : {}),
            why:
              v.low === "including"
                ? "쉼표 앞에 이미 완전한 절이 있으므로 동사를 또 쓰지 못하고, 「~을 포함하여」라는 뜻으로 앞말에 예를 덧붙이는 전치사 including을 써야 한다."
                : `쉼표 앞에 이미 완전한 절이 있고 이어 주는 접속사가 없으므로 동사를 또 쓰지 못하고, 덧붙이는 동작을 분사구문(${opening(s, t, i)})으로 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "participle-start",
    point: "분사구문",
    topic: PARTICIPLE,
    level: 3,
    find: (t, s) => {
      const i = t.findIndex(({ tag: kind }) => kind !== "p");
      const v = t[i];
      const next = t[i + 1];
      if (v?.tag !== "verb" || v.form !== "ing") return [];
      if (!next || !["det", "poss", "obj", "it", "name"].includes(next.tag))
        return [];
      const comma = t.findIndex((k, at) => at > i && k.text === ",");
      if (comma < 0 || t.slice(i + 1, comma).some(finite)) return [];
      if (
        !["subj", "name", "det", "poss", "noun", "it"].includes(
          t[comma + 1]?.tag ?? "",
        )
      )
        return [];
      const { pp, base } = formsOf(v.base!);
      if (pp === base) return [];
      return [
        {
          at: i,
          wrong: caseLike(v.text, pp),
          why: `뒤에 목적어${inParens(phraseText(s, t, i + 1))}가 있고 주어가 스스로 하는 동작이므로 현재분사로 시작하는 분사구문을 써야 한다.`,
        },
      ];
    },
  },
  {
    id: "participle-after-noun",
    point: "명사를 꾸미는 분사",
    topic: null,
    level: 4,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        if (v.tag !== "verb" || t[i - 1]?.tag !== "noun") return [];
        const next = t[i + 1];
        const others = t.filter((k, at) => at !== i && finite(k)).length;
        if (!others || !next) return [];
        // soon stop noticing the traffic — 명사가 아니라 동명사를 받는 동사다
        if (
          v.form === "ing" &&
          t[i - 2]?.tag === "adv" &&
          (verbIn(t[i - 1].low, "base") || verbIn(t[i - 1].low, "s"))
        )
          return [];
        // «two coworkers mention using …» — 앞말을 꾸미는 관사도 전치사도 없으면 mention 은 동명사를 받는 동사다
        if (
          v.form === "ing" &&
          /^(?:mention|risk|practice|delay|quit|stop|start|love|like|hate|fear|regret)s?$/.test(
            t[i - 1].low,
          ) &&
          !["det", "poss", "adj", "num", "prep"].includes(t[i - 2]?.tag ?? "")
        )
          return [];
        // Try covering a mirror … — 문장 첫머리에서 동사로도 읽히면 시키는 말일 수 있다
        // 쉼표나 접속사 뒤의 «…, try making a chart» 도 그렇다
        if (
          (t.findIndex(({ tag }) => tag !== "p") === i - 1 ||
            ["p", "conj"].includes(t[i - 2]?.tag ?? "")) &&
          verbIn(t[i - 1].low, "base")
        )
          return [];
        // it is no use treating … — 앞말을 꾸미는 분사가 아니라 관용으로 쓰는 동명사다
        if (
          v.form === "ing" &&
          /^(?:use|good|point)$/.test(t[i - 1].low) &&
          t[i - 2]?.low === "no"
        )
          return [];
        const noun = nounPhrase(s, t, i - 1);
        if (
          v.form === "ing" &&
          (/^(?:an?|the|this|these|those)$/.test(next.low) ||
            ["poss", "obj"].includes(next.tag)) &&
          formsOf(v.base!).pp !== v.base
        ) {
          if (
            t.slice(0, i).some(
              (k) =>
                /^(?:have|has|had|having|with|time|trouble|difficulty)$/.test(
                  k.low,
                ) ||
                // 목적어 뒤의 -ing, 또는 that 이 빠진 절(«finds an envelope contained …»)로 읽힌다
                /^(?:spend|keep|see|watch|hear|feel|find|notice|catch|leave|stop|know|think|believe|say|show|suggest|suppose|imagine|realize|learn|discover|mean|hope|guess|feel|tell)$/.test(
                  k.base ?? "",
                ),
            )
          )
            return [];
          return [
            {
              at: i,
              wrong: formsOf(v.base!).pp,
              why: `앞의 명사(${noun})가 스스로 하는 동작이고 뒤에 목적어${inParens(phraseText(s, t, i + 1))}가 있으므로 ${stands(t, phraseStart(t, i - 1), i) ? "과거분사가 아니라 현재분사를 써야 한다" : "현재분사로 꾸며야 한다"}.`,
            },
          ];
        }
        if (isPurePp(v.low) && next.tag === "prep") {
          const ahead =
            t.slice(i + 1).some(finite) || t.slice(0, i - 1).some(finite);
          if (
            !ahead ||
            /^(?:have|has|had|having)$/.test(
              t[phraseStart(t, i - 1) - 1]?.low ?? "",
            )
          )
            return [];
          // fresh beans grown near our house — growing 도 맞는 말이다
          if (BOTH_WAYS.has(verbIn(v.low, "pp")!)) return [];
          return [
            {
              at: i,
              wrong: formsOf(verbIn(v.low, "pp")!).ing,
              why: `앞의 명사(${noun})가 그 동작을 당하는 대상이므로 과거분사로 꾸며야 한다.`,
            },
          ];
        }
        return [];
      }),
  },
  {
    id: "passive",
    point: "수동태",
    topic: null,
    level: 3,
    find: (t) =>
      t.flatMap((v, i): Found[] => {
        if (v.tag !== "verb" || v.form !== "pp") return [];
        let at = i - 1;
        while (t[at]?.tag === "adv" || t[at]?.tag === "not") at--;
        if (t[at]?.tag !== "be" || t[at].low === "being") return [];
        const base = v.base!;
        const next = t[i + 1];
        const by = next?.low === "by";
        if (!by && !STRICT_PASSIVE.has(base)) return [];
        // «is hiding by a curtain» · «is growing by 3%» — 스스로 하는 뜻도 있으면 -ing 도 말이 된다
        if (by && BOTH_WAYS.has(base)) return [];
        // «was choosing to play» — to부정사를 목적어로 받는 동사면 -ing 도 말이 된다
        if (
          next?.low === "to" &&
          (t[i + 2]?.form === "base" ||
            /^(?:do|have|be)$/.test(t[i + 2]?.low ?? "")) &&
          TAKES_TO.has(base)
        )
          return [];
        if (
          EMOTION.has(base) ||
          (next &&
            !by &&
            !["p", "prep", "sub", "to", "adv", "conj"].includes(next.tag))
        )
          return [];
        return [
          {
            at: i,
            wrong: formsOf(base).ing,
            why: `주어가 그 동작을 하는 것이 아니라 당하는 대상${by ? "이고 뒤에 목적어 없이 by가 이어지므로" : "이고 뒤에 목적어가 없으므로"} 「be동사 + 과거분사」의 수동태로 써야 한다.`,
            // «that closeness has not been building yet» — 스스로 쌓인다는 뜻으로도 쓰므로 틀린 곳으로는 묻지 않는다
            ...(base === "build" && !by ? { loose: true } : {}),
          },
        ];
      }),
  },
  {
    id: "emotion",
    point: "감정을 나타내는 분사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((v, i): Found[] => {
        const readings = verbReadings(v.low);
        const own = readings.find(({ base }) => EMOTION.has(base));
        if (!own) return [];
        let at = i - 1;
        while (t[at]?.tag === "adv") at--;
        const link = t[at];
        const who = t[at - 1];
        if (
          !link ||
          !(link.tag === "be" || LINKING.has(link.base ?? "")) ||
          !who
        )
          return [];
        const person = who.tag === "subj" || who.tag === "name";
        // he is tiring of noodles · he was worrying about it — 스스로 그런다는 뜻으로도 쓴다
        if (
          own.forms.has("pp") &&
          person &&
          !["tire", "worry"].includes(own.base)
        )
          return [
            {
              at: i,
              wrong: formsOf(own.base).ing,
              why: "주어인 사람이 그런 감정을 느끼게 된 것이므로 과거분사로 써야 한다.",
            },
          ];
        return [];
      }),
  },
  {
    id: "perfect",
    point: "완료형의 과거분사",
    topic: TENSE,
    level: 2,
    find: (t) =>
      t.flatMap((v, i): Found[] => {
        // showed · proved 는 과거분사로도 쓴다. had hid · have beat 도 사전이 인정한다
        if (
          v.tag !== "verb" ||
          !isPurePp(v.low) ||
          /^(?:shown|proven|sewn|sown|swollen|forgotten|hidden|beaten|bitten|drunk|woken|trodden)$/.test(
            v.low,
          )
        )
          return [];
        let at = i - 1;
        while (t[at]?.tag === "adv" || t[at]?.tag === "not") at--;
        if (t[at]?.tag !== "have") return [];
        return [
          {
            at: i,
            wrong: formsOf(verbIn(v.low, "pp")!).past,
            why: `앞의 ${josa(t[at].low, "과/와")} 함께 완료형을 이루므로 과거형이 아니라 과거분사를 써야 한다.`,
          },
        ];
      }),
  },

  /* ───── 준동사 ───── */
  {
    id: "gerund-object",
    point: "동명사를 목적어로 받는 동사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((v, i): Found[] => {
        const before = t[i - 1];
        if (v.tag !== "verb" || v.form !== "ing" || before?.tag !== "verb")
          return [];
        if (!GERUND_VERBS.has(before.base ?? "")) return [];
        // a finished painting — 앞말이 꾸미는 말이면 목적어 자리가 아니다
        if (["det", "poss", "adj", "num", "prep"].includes(t[i - 2]?.tag ?? ""))
          return [];
        return [
          {
            at: i,
            wrong: `to ${v.base}`,
            why: `동사 ${before.base}의 목적어 자리이고, 이 동사는 to부정사가 아니라 동명사를 목적어로 받는다.`,
          },
        ];
      }),
  },
  {
    id: "to-object",
    point: "to부정사를 목적어로 받는 동사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((to, i): Found[] => {
        const before = t[i - 1];
        const verb = t[i + 1];
        if (to.low !== "to" || before?.tag !== "verb" || verb?.form !== "base")
          return [];
        if (!TO_VERBS.has(before.base ?? "") || before.form === "pp") return [];
        return [
          {
            at: i,
            to: i + 1,
            wrong: formsOf(verb.base!).ing,
            why: `동사 ${before.base} 뒤에는 동명사가 아니라 to부정사가 온다.`,
          },
        ];
      }),
  },
  {
    id: "prep-gerund",
    point: "전치사 뒤의 동명사",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        const prep = t[i - 1];
        const next = t[i + 1];
        if (v.tag !== "verb" || v.form !== "ing" || prep?.tag !== "prep")
          return [];
        if (
          // than 뒤는 뺀다 — rather than give a lecture 도 맞다
          !/^(?:of|in|for|by|without|from|about|on|at|into|with|despite)$/.test(
            prep.low,
          )
        )
          return [];
        // «the kind of thinking the problem requires» — thinking 은 명사이고 뒤는 that 이 빠진 관계절이다
        if (
          /^(?:kind|type|sort|form|way|style)s?$/.test(t[i - 2]?.low ?? "") &&
          clauseAfter(t, i)
        )
          return [];
        // «a loss of cooling that never took place» — that 뒤에 주어가 없으면 cooling 을 꾸미는 관계대명사다
        if (next?.tag === "that") {
          let at = i + 2;
          while (t[at]?.tag === "adv" || t[at]?.tag === "not") at++;
          // «It is the way of judging that undermines …» — 사전에 없는 말이라도 -s 로 끝나면 동사로 본다
          if (finite(t[at]) || (t[at]?.tag === "?" && /[^s]s$/.test(t[at].low)))
            return [];
        }
        // 뒤에 목적어나 부사가 이어져야 명사가 아니라 동명사다
        if (
          !next ||
          ![
            "det",
            "poss",
            "obj",
            "it",
            "noun",
            "adj",
            "name",
            "self",
            "to",
            "wh",
            "that",
          ].includes(next.tag)
        )
          return [];
        if (next.tag === "noun" && nounReading(v.low)) return [];
        // occupied by feeding lions — 자리를 차지한 사자를 꾸미는 분사일 수 있다.
        if (
          prep.low === "by" &&
          t[i - 2]?.form === "pp" &&
          next.tag === "noun" &&
          next.number === "pl"
        )
          return [];
        // The work of choosing remains … — 품사표가 복수 명사로도 읽는 주절 동사.
        const mainVerb =
          next.tag === "noun" &&
          verbIn(next.low, "s") &&
          t[i - 2]?.number === "sg" &&
          subjectBefore(t, i - 1) &&
          ["prep", "p", "adv", "adj"].includes(t[i + 2]?.tag ?? "");
        // of printing lies in … 에서는 print도 명사로 쓴다.
        if (mainVerb && v.base && nounReading(v.base)) return [];
        // «a standard of counting supplements the word» — 뒤의 말이 목적어가 아니라 문장의 동사다
        if (
          next.tag === "noun" &&
          ["det", "poss", "obj"].includes(t[i + 2]?.tag ?? "") &&
          !/^(?:give|show|teach|send|offer|tell|buy|make|ask|lend|bring|hand|pay|sell|write|read|get|find|leave|save|cost)$/.test(
            v.base ?? "",
          )
        )
          return [];
        if (ING_HEADS.has(nounReading(next.low)?.base ?? "")) return [];
        // breaking waves — 파도가 부서진다. 파도를 부수는 일을 말하지 않는다.
        const pair = `${v.low} ${nounReading(next.low)?.base ?? ""}`;
        if (pair === "breaking wave" || COMPOUND_ING.test(pair)) return [];
        if (MODIFYING_ING.has(v.low) && ["noun", "adj"].includes(next.tag))
          return [];
        // with devastating results · the sound of pouring water — 뒤의 명사를 꾸미는 말로 읽힌다
        if (
          ["noun", "adj"].includes(next.tag) &&
          (prep.low === "with" ||
            /^(?:sound|noise|sight|smell|presence)s?$/.test(
              t[i - 2]?.low ?? "",
            ))
        )
          return [];
        // «waiting on folding chairs» — 접이식 의자다. by folding paper 는 그대로 동명사다
        if (
          /^(?:folding|rocking|sliding|revolving|swinging)$/.test(v.low) &&
          /^(?:chair|table|bed|door|seat|stool|screen|bicycle|bike|ladder|fan)$/.test(
            nounReading(next.low)?.base ?? "",
          )
        )
          return [];
        // «plenty of surviving maps» · «a group of visiting students» — 수를 말하는 of 뒤의 -ing 는 명사를 꾸민다
        if (
          prep.low === "of" &&
          COUNTED.test(t[i - 2]?.low ?? "") &&
          ["noun", "adj"].includes(next.tag)
        )
          return [];
        // «from planting to delivery» — from plant to delivery 도 된다
        if (prep.low === "from" && next.tag === "to") return [];
        if (
          /^(?:in|on|by|about)$/.test(prep.low) &&
          /^(?:walk|come|go|move|keep|rush|run|carry|get)$/.test(
            t[i - 2]?.base ?? "",
          )
        )
          return [];
        return [
          {
            at: i,
            wrong: v.base!,
            level: 2,
            // extend this way of thinking to parties — to 는 extend 에 딸렸고, about bathing itself 의 itself 는 목적어가 아니다
            why:
              mainVerb ||
              (next.tag === "to" &&
                t[i + 2]?.form !== "base" &&
                /^(?:way|line|habit|style|kind|type|sort)s?$/.test(
                  t[i - 2]?.low ?? "",
                )) ||
              (/^(?:itself|themselves)$/.test(next.low) &&
                ALONE_ING.test(v.low))
                ? `전치사 ${prep.low}의 목적어 자리이므로 동명사를 써야 한다.`
                : `전치사 ${prep.low}의 목적어 자리이고 뒤에 이어지는 말${inParens(phraseText(s, t, i + 1))}을 거느리므로 동명사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "to-gerund",
    point: "전치사 to 뒤의 동명사",
    topic: null,
    level: 4,
    find: (t) =>
      t.flatMap((v, i): Found[] => {
        if (v.tag !== "verb" || v.form !== "ing" || t[i - 1]?.low !== "to")
          return [];
        const lead = t
          .slice(Math.max(0, i - 4), i - 1)
          .map(({ low }) => low)
          .join(" ");
        const phrase =
          /(look(?:s|ed|ing)? forward|(?:is|are|was|were|get|got|become|became) used|accustomed|devoted|dedicated|committed|key|opposed|contribut\w+|object\w*|when it comes)$/.exec(
            lead,
          )?.[1];
        if (!phrase) return [];
        return [
          {
            at: i,
            wrong: v.base!,
            why: `앞의 to는 to부정사가 아니라 전치사(${phrase} to)이므로 뒤에 동명사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "causative",
    point: "사역동사의 목적격 보어",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        if (v.tag !== "verb" || v.form !== "base") return [];
        let at = i - 1;
        while (
          ["noun", "adj", "det", "poss", "obj", "it", "name", "self"].includes(
            t[at]?.tag ?? "",
          )
        )
          at--;
        const lead = t[at];
        if (
          at === i - 1 ||
          lead?.tag !== "verb" ||
          !/^(?:make|let)$/.test(lead.base ?? "") ||
          ownClause(t, at)
        )
          return [];
        return [
          {
            at: i,
            wrong: `to ${v.base}`,
            why: `사역동사 ${lead.base}의 목적어(${text(s, t, at + 1, i - 1)}) 뒤에서 그 목적어가 하는 동작을 나타내므로 to 없는 동사원형을 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "object-to",
    point: "목적격 보어로 쓰는 to부정사",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((to, i): Found[] => {
        const verb = t[i + 1];
        if (to.low !== "to" || verb?.form !== "base") return [];
        let at = i - 1;
        while (
          ["noun", "adj", "det", "poss", "obj", "it", "name", "num"].includes(
            t[at]?.tag ?? "",
          )
        )
          at--;
        const lead = t[at];
        if (
          at === i - 1 ||
          lead?.tag !== "verb" ||
          !OBJECT_TO.has(lead.base ?? "")
        )
          return [];
        if (WISHES.has(lead.base ?? "") && t[i - 1].tag !== "obj") return [];
        return [
          {
            at: i,
            to: i + 1,
            wrong: verb.base!,
            why: `동사 ${lead.base}의 목적어(${text(s, t, at + 1, i - 1)}) 뒤에서 그 목적어가 하는 동작을 나타내므로 to부정사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "perceive",
    point: "지각동사의 목적격 보어",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        if (v.tag !== "verb" || (v.form !== "ing" && v.form !== "base"))
          return [];
        if (!(nominal(t[i - 1]) || t[i - 1]?.tag === "obj")) return [];
        let at = i - 1;
        while (
          ["noun", "adj", "det", "poss", "obj", "name"].includes(
            t[at]?.tag ?? "",
          )
        )
          at--;
        const lead = t[at];
        if (
          at === i - 1 ||
          lead?.tag !== "verb" ||
          !PERCEIVE.has(lead.base ?? "") ||
          !finite(lead) ||
          (v.form === "base" && ownClause(t, at))
        )
          return [];
        return [
          {
            at: i,
            wrong: `to ${v.base}`,
            why: `지각동사 ${lead.base}의 목적어(${text(s, t, at + 1, i - 1)}) 뒤에서 그 목적어가 하는 동작을 나타내므로 동사원형이나 현재분사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "dummy-it",
    point: "가주어 it과 진주어 to부정사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((to, i): Found[] => {
        const verb = t[i + 1];
        if (to.low !== "to" || verb?.form !== "base" || t[i - 1]?.tag !== "adj")
          return [];
        let at = i - 2;
        while (t[at]?.tag === "adv" || t[at]?.tag === "not") at--;
        if (!/^(?:is|was|be|becomes|became)$/.test(t[at]?.low ?? "")) return [];
        // it was able to ring · it is too heavy to carry · small enough to hold — it 이 앞에 나온 것이다
        if (
          /^(?:able|unable|ready|likely|unlikely|sure|certain|due|set|about|eager|willing|quick|slow|free|glad|afraid|enough)$/.test(
            t[i - 1].low,
          ) ||
          t.slice(at, i).some(({ low }) => low === "too")
        )
          return [];
        // it is hard to fix — 뒤에 목적어가 없으면 it 이 그 목적어일 수 있다
        if (!t[i + 2] || ["p", "prep", "conj", "sub"].includes(t[i + 2].tag))
          return [];
        if (t[at].low === "be") at--;
        if (t[at - 1]?.low !== "it") return [];
        return [
          {
            at: i,
            to: i + 1,
            wrong: verb.base!,
            why: `${at === 1 ? "문장 앞의 It" : "앞의 it"}은 뜻이 없는 가주어이고 진짜 주어가 뒤로 간 것이므로 to부정사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "parallel",
    point: "병렬 구조",
    topic: null,
    level: 4,
    find: (t, s) =>
      t.flatMap((v, i): Found[] => {
        if (
          v.tag !== "verb" ||
          t[i - 1]?.tag !== "conj" ||
          t[i - 1].low === "but"
        )
          return [];
        if (v.form !== "ing") return [];
        for (let at = i - 2; at >= Math.max(0, i - 9); at--) {
          if (finite(t[at]) || t[at].tag === "p") return [];
          if (t[at].tag === "verb" && t[at].form === "ing") {
            if (t[at - 1]?.tag !== "prep" && t[at - 1]?.tag !== "verb")
              return [];
            // can reach it by dividing the trip and rest — 원형으로 바꾸어도 앞의 원형과 나란하다
            if (
              t
                .slice(0, at)
                .some(({ tag, form }) => tag === "modal" || form === "base")
            )
              return [];
            const next = t[i + 1];
            if (!next || ["p"].includes(next.tag)) return [];
            return [
              {
                at: i,
                wrong: v.base!,
                why: `${josa(t[i - 1].low, "으로/로")} 앞의 ${josa(t[at].text, "과/와")} 나란히 이어지므로 같은 꼴(-ing)로 써야 한다(${text(s, t, at, i)}).`,
              },
            ];
          }
        }
        return [];
      }),
  },

  /* ───── 형용사 · 부사 ───── */
  {
    id: "linking-adjective",
    point: "보어로 쓰는 형용사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((adj, i): Found[] => {
        if (adj.tag !== "adj") return [];
        const adverb = adverbOf(adj.low);
        // I am well · It looks well · They want to be kindly — 형용사로도 쓰는 부사 꼴이다
        if (
          !adverb ||
          /^(?:well|kindly|poorly|sickly|deadly|lively)$/.test(adverb)
        )
          return [];
        let at = i - 1;
        while (t[at]?.tag === "adv" || t[at]?.tag === "not") at--;
        const link = t[at];
        const be = link?.tag === "be";
        if (!be && !(link?.tag === "verb" && LINKING.has(link.base ?? "")))
          return [];
        const next = t[i + 1];
        if (
          next &&
          !["p", "prep", "to", "sub", "that", "conj"].includes(next.tag)
        )
          return [];
        if (
          !be &&
          /^(?:look|feel|turn|grow|prove|appear|keep)$/.test(link.base ?? "") &&
          next?.tag !== "p" &&
          next
        )
          return [];
        return [
          {
            at: i,
            wrong: adverb,
            // was still invisibly within the rock — 자리를 나타내는 말이 보어가 되면 부사도 말이 된다
            // stayed silently, convinced … — 머무는 모습을 말하는 부사로도 읽힌다
            ...((be &&
              /^(?:within|beside|inside|outside|under|beneath|below|above|behind|near)$/.test(
                next?.low ?? "",
              )) ||
            (link.base === "stay" &&
              /^(?:silent|quiet|calm|safe|secure|close|happy|comfortable|patient)$/.test(
                adj.low,
              ))
              ? { loose: true }
              : {}),
            why: `${be ? "be동사" : `동사 ${link.base}`} 뒤에서 주어의 상태를 말하는 보어이므로 부사가 아니라 형용사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "adverb-verb",
    point: "동사를 꾸미는 부사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((adv, i): Found[] => {
        if (adv.tag !== "adv" || i === 0) return [];
        const adjective = adjectiveOf(adv.low);
        if (!adjective) return [];
        const before = t[i - 1];
        const next = t[i + 1];
        if (adv.low === "barely") return [];
        if (["det", "poss", "prep"].includes(before.tag)) return [];
        const plain = (k?: Token, after?: Token) =>
          k?.tag === "verb" &&
          // gradually lost the ability — 뒤에 목적어가 있으면 형용사로 읽힐 일이 없다
          (!ADJECTIVES.has(k.low) ||
            ["det", "poss", "obj"].includes(after?.tag ?? "")) &&
          !LINKING.has(k.base ?? "") &&
          !["see", "keep", "find", "make"].includes(k.base ?? "");
        const verb =
          plain(next, t[i + 2]) && finite(next)
            ? next
            : FLAT.has(adjective)
              ? null
              : plain(before) &&
                  (!next ||
                    ["p", "prep", "to", "conj", "sub"].includes(next.tag))
                ? before
                : null;
        if (!verb) return [];
        if (
          verb === before &&
          next?.tag === "sub" &&
          FOCUS.has(adv.low) &&
          clauseAfter(t, i + 1)
        )
          return [
            {
              at: i,
              wrong: adjective,
              why: `뒤에 이어지는 ${next.low}절을 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.`,
            },
          ];
        return [
          {
            at: i,
            wrong: adjective,
            why: `동사(${verb.text})를 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "adverb-modifier",
    point: "형용사 · 분사를 꾸미는 부사",
    topic: null,
    level: 3,
    find: (t) =>
      t.flatMap((adv, i): Found[] => {
        if (adv.tag !== "adv") return [];
        const adjective = adjectiveOf(adv.low);
        const next = t[i + 1];
        if (!adjective || !next) return [];
        if (!(
          next.tag === "adj" ||
          (next.tag === "verb" && next.form === "pp")
        ))
          return [];
        if (
          adv.low === "barely" ||
          nominal(t[i + 2]) ||
          t[i + 2]?.tag === "adj"
        )
          return [];
        // cut down their hours and finally closed — 명사 뒤의 and 다음에 오는 -ed 는 앞 동사와 나란한 동사다
        // whatever they expected finally appeared · Does the money actually come back — 목적어도 be · have 도 없는 문장의 동사다
        const from = t
          .slice(0, i)
          .findLastIndex(({ tag }) =>
            ["p", "sub", "conj", "that", "wh"].includes(tag),
          );
        const part = t.slice(from + 1, i);
        // was perfectly white — perfect white에서 빛깔 이름은 명사로도 쓴다.
        if (
          next.tag === "adj" &&
          nounReading(next.low) &&
          t[i + 2]?.tag === "p" &&
          part.findLast(({ tag }) => tag !== "adv")?.tag === "be"
        )
          return [];
        const rest = t.slice(i + 2);
        const stop = rest.findIndex(({ tag }) => tag === "p");
        const own =
          next.tag === "verb" &&
          !part.some(({ tag }) => tag === "be" || tag === "have") &&
          (["wh", "that"].includes(t[from]?.tag ?? "") ||
            part.some(
              (k) => nominal(k) || k.tag === "subj" || k.tag === "it",
            )) &&
          (NO_PASSIVE.has(next.base ?? "") ||
            /^(?:come|become)$/.test(next.base ?? "") ||
            // You probably put on … · which gradually spread westward — 원형과 과거분사가 같은 꼴이다
            (formsOf(next.base!).base === next.low &&
              !part.some((k) => k.tag === "verb" && finite(k)) &&
              !rest.slice(0, stop < 0 ? rest.length : stop).some(finite)));
        const second =
          own ||
          (next.tag === "adj" &&
            t[i - 1]?.tag === "conj" &&
            nominal(t[i - 2]) &&
            verbReadings(next.low).some(({ forms }) => forms.has("past")) &&
            t
              .slice(0, i - 1)
              .some(({ form }) => form === "past" || form === "base"));
        return [
          {
            at: i,
            wrong: adjective,
            ...(second ? { point: "동사를 꾸미는 부사", level: 2 } : {}),
            why: second
              ? `동사(${next.text})를 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.`
              : `뒤의 ${modified(t[i - 1], next)} 꾸미는 말이므로 형용사가 아니라 부사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "object-adjective",
    point: "목적격 보어로 쓰는 형용사",
    topic: null,
    level: 3,
    find: (t) =>
      t.flatMap((adj, i): Found[] => {
        if (
          adj.tag !== "adj" ||
          !["obj", "it", "self"].includes(t[i - 1]?.tag ?? "")
        )
          return [];
        const adverb = adverbOf(adj.low);
        const lead = t[i - 2];
        const next = t[i + 1];
        if (!adverb || !/^(?:make|find|keep|consider)$/.test(lead?.base ?? ""))
          return [];
        // keep them safely · found it easily · made it easily 도 맞는 말이다
        if (
          (lead.base === "keep" &&
            /^(?:safe|secret|separate|neat|private|secure)$/.test(adj.low)) ||
          ((lead.base === "find" || t[i - 1].low === "it") &&
            lead.base !== "keep" &&
            next?.low !== "to")
        )
          return [];
        if (next && !["p", "prep", "to", "conj", "sub"].includes(next.tag))
          return [];
        return [
          {
            at: i,
            wrong: adverb,
            why: `동사 ${lead.base}의 목적어(${t[i - 1].text})가 어떤 상태인지 말하는 목적격 보어이므로 부사가 아니라 형용사를 써야 한다.`,
          },
        ];
      }),
  },

  /* ───── 명사 · 대명사 · 비교 ───── */
  {
    id: "one-of-superlative",
    point: "one of the + 최상급 + 복수 명사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((noun, i): Found[] => {
        if (noun.tag !== "noun" || noun.number !== "pl") return [];
        const from = phraseStart(t, i);
        if (t[from - 1]?.low !== "of" || t[from - 2]?.low !== "one") return [];
        const reading = nounReading(noun.low);
        if (!reading) return [];
        return [
          {
            at: i,
            wrong: reading.base,
            why: "「one of + 한정된 여럿」은 여럿 가운데 하나라는 뜻이므로 of 뒤에 복수 명사를 써야 한다.",
          },
        ];
      }),
  },
  {
    id: "many-much",
    point: "수량을 나타내는 말",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((word, i): Found[] => {
        const next = t[i + 1]?.tag === "adj" ? t[i + 2] : t[i + 1];
        if (next?.tag !== "noun") return [];
        const plural = next.number === "pl";
        const mass = next.number === "sg" && MASS.has(next.low);
        const wrong =
          plural && word.low === "many"
            ? "much"
            : plural && word.low === "few"
              ? "little"
              : plural && word.low === "fewer"
                ? "less"
                : mass && word.low === "much"
                  ? "many"
                  : mass && word.low === "little" && t[i - 1]?.tag !== "det"
                    ? "few"
                    : null;
        if (!wrong || word.tag !== "det") return [];
        return [
          {
            at: i,
            wrong: caseLike(word.text, wrong),
            why: plural
              ? `뒤에 셀 수 있는 명사의 복수형(${next.text})이 오므로 수를 나타내는 말을 써야 한다.`
              : `뒤에 셀 수 없는 명사(${next.text})가 오므로 양을 나타내는 말을 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "other-another",
    point: "other와 another의 구별",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((other, i): Found[] => {
        const next = t[i + 1]?.tag === "adj" ? t[i + 2] : t[i + 1];
        if (next?.tag !== "noun") return [];
        const before = t[i - 1]?.tag;
        if (
          other.low === "other" &&
          next.number === "pl" &&
          before !== "det" &&
          before !== "poss"
        )
          return [
            {
              at: i,
              wrong: caseLike(other.text, "another"),
              why: `뒤에 복수 명사(${next.text})가 오므로 other를 써야 한다. another 뒤에는 단수 명사가 온다.`,
            },
          ];
        if (other.low === "another" && next.number === "sg")
          return [
            {
              at: i,
              wrong: caseLike(other.text, "other"),
              why: `앞에 관사가 없고 뒤에 단수 명사(${next.text})가 오므로 another를 써야 한다.`,
            },
          ];
        return [];
      }),
  },
  {
    id: "comparative-much",
    point: "비교급의 강조",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((much, i): Found[] => {
        if (!/^(?:much|far|even)$/.test(much.low)) return [];
        const next = t[i + 1];
        if (
          !next ||
          !(
            gradedOf(next.low)?.degree === "er" ||
            /^(?:better|worse|more)$/.test(next.low)
          )
        )
          return [];
        if (
          next.low === "more" &&
          t[i + 2]?.tag !== "adj" &&
          t[i + 2]?.tag !== "adv"
        )
          return [];
        return [
          {
            at: i,
            wrong: "very",
            why: `뒤의 비교급(${next.low === "more" ? `more ${t[i + 2].text}` : next.text})을 강조하는 말이므로 very가 아니라 ${josa(much.low, "을/를")} 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "than",
    point: "비교 구문",
    topic: null,
    level: 1,
    find: (t, s) =>
      t.flatMap((than, i): Found[] => {
        if (than.low !== "than") return [];
        const at = i - 1;
        const low = t[at]?.low ?? "";
        const link = t[at - 1];
        if (!(
          /^(?:more|less|fewer)$/.test(low) || gradedOf(low)?.degree === "er"
        ))
          return [];
        if (!(link?.tag === "be" || LINKING.has(link?.base ?? ""))) return [];
        if (
          !["det", "poss", "num", "name", "noun"].includes(t[i + 1]?.tag ?? "")
        )
          return [];
        return [
          {
            at: i,
            wrong: "as",
            why: `앞에 비교급(${text(s, t, at, at)})이 있으므로 견주는 대상 앞에 than을 써야 한다.`,
          },
        ];
      }),
  },

  /* ───── 접속사와 전치사 ───── */
  {
    id: "because",
    point: "접속사와 전치사의 구별",
    topic: "부사절",
    level: 2,
    find: (t, s) =>
      t.flatMap((word, i): Found[] => {
        if (word.low === "because" && t[i + 1]?.low === "of")
          return [
            {
              at: i,
              to: i + 1,
              wrong: caseLike(word.text, "because"),
              why: `뒤에 절이 아니라 명사구${inParens(phraseText(s, t, i + 2))}가 오므로 전치사구 because of를 써야 한다.`,
            },
          ];
        const clause = clauseAfter(t, i);
        const map: Record<string, string> = {
          because: "because of",
          although: "despite",
          though: "despite",
          while: "during",
        };
        if (!map[word.low] || !clause) return [];
        if (word.low === "while" && t[i + 1]?.form === "ing") return [];
        return [
          {
            at: i,
            wrong: caseLike(word.text, map[word.low]),
            why:
              word.low === "though" && t[i - 1]?.low === "as"
                ? `as와 함께 「마치 ~인 것처럼」이라는 뜻으로 절(${text(s, t, i + 1, clause)} …)을 이끌므로 전치사가 아니라 접속사 though를 써야 한다.`
                : `뒤에 주어와 동사를 갖춘 절(${text(s, t, i + 1, clause)} …)이 오므로 전치사가 아니라 접속사 ${josa(word.low, "을/를")} 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "despite",
    point: "접속사와 전치사의 구별",
    topic: "부사절",
    level: 2,
    find: (t, s) =>
      t.flatMap((word, i): Found[] => {
        const wrong =
          word.low === "despite"
            ? "although"
            : word.low === "during"
              ? "while"
              : null;
        if (!wrong || clauseAfter(t, i)) return [];
        const end = nounEnd(t, i + 1);
        if (!nominal(t[end])) return [];
        return [
          {
            at: i,
            wrong: caseLike(word.text, wrong),
            why: `뒤에 절이 아니라 명사구(${text(s, t, i + 1, end)})가 오므로 접속사가 아니라 전치사 ${josa(word.low, "을/를")} 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "so-such",
    point: "so와 such의 구별",
    topic: "부사절",
    level: 3,
    find: (t) =>
      t.flatMap((word, i): Found[] => {
        const next = t[i + 1];
        if (
          word.low === "so" &&
          (next?.tag === "adj" || next?.tag === "adv") &&
          !nominal(t[i + 2]) &&
          t.slice(i + 2, i + 8).some(({ low }) => low === "that")
        )
          return [
            {
              at: i,
              wrong: "such",
              why: `뒤에 명사 없이 형용사나 부사(${next.text})만 오고 that절이 이어지므로 「so ~ that」을 써야 한다.`,
            },
          ];
        if (
          word.low === "such" &&
          // So a long schedule is … 는 «그래서»로 읽힌다
          i > 0 &&
          t[i - 1].tag !== "p" &&
          /^an?$/.test(next?.low ?? "") &&
          t[i + 2]?.tag === "adj"
        )
          return [
            {
              at: i,
              wrong: "so",
              why: `뒤에 「관사 + 형용사 + 명사」(${next.text} ${t[i + 2].text} ${t[i + 3]?.text ?? ""})가 오므로 such를 써야 한다.`,
            },
          ];
        return [];
      }),
  },
  {
    id: "whether",
    point: "whether와 if의 구별",
    topic: CLAUSE,
    level: 3,
    find: (t) =>
      t.flatMap((word, i): Found[] => {
        if (word.low !== "whether") return [];
        const before = t[i - 1];
        const first = i === t.findIndex(({ tag: kind }) => kind !== "p");
        const toNext = t[i + 1]?.low === "to";
        if (
          !(before?.tag === "prep" || toNext || first) ||
          before?.low === "than" ||
          // «find out if …» 도 맞다 — out 은 전치사가 아니라 동사에 딸린 말이다
          (!toNext && /^(?:out|up|off|down|away)$/.test(before?.low ?? ""))
        )
          return [];
        if (first && !clauseIsSubject(t, i)) return [];
        return [
          {
            at: i,
            wrong: caseLike(word.text, "if"),
            why: toNext
              ? "뒤에 to부정사가 오므로 whether를 써야 한다. if는 to부정사 앞에 쓰지 않는다."
              : first
                ? "문장의 주어인 명사절을 이끌므로 whether를 써야 한다. if는 주어 자리의 명사절을 이끌지 못한다."
                : `전치사 ${before!.low}의 목적어인 명사절을 이끌므로 whether를 써야 한다. if는 전치사 뒤에 오지 못한다.`,
          },
        ];
      }),
  },
  {
    id: "correlative",
    point: "짝을 이루는 접속사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((word, i): Found[] => {
        const pair = {
          either: ["or", "nor"],
          neither: ["nor", "or"],
          both: ["and", "or"],
        }[word.low];
        if (!pair) return [];
        const at = t.findIndex(
          ({ low }, k) => k > i + 1 && k <= i + 8 && low === pair[0],
        );
        if (word.low === "both" && t[i + 1]?.number === "pl" && at !== i + 2)
          return [];
        // where both are shared and … · They both laughed and … — both 가 홀로 주어이거나 주어에 딸렸다
        if (
          word.low === "both" &&
          (["be", "have", "do", "modal"].includes(t[i + 1]?.tag ?? "") ||
            t[i - 1]?.tag === "subj")
        )
          return [];
        // concentrate on both sides and ask why … — and 는 두 동사를 잇는다
        if (
          word.low === "both" &&
          t[i + 1]?.number === "pl" &&
          t[at + 1]?.tag === "verb"
        )
          return [];
        if (
          at < 0 ||
          t
            .slice(i, at)
            .some(({ tag: kind }) => kind === "p" || kind === "conj")
        )
          return [];
        return [
          {
            at,
            wrong: pair[1],
            why: `앞의 ${josa(word.low, "과/와")} 짝을 이루어 「${word.low} A ${pair[0]} B」로 써야 한다.`,
          },
        ];
      }),
  },

  /* ───── 도치 · 가정법 · 시제 ───── */
  {
    id: "inversion",
    point: "부정어 도치",
    topic: "강조, 도치",
    level: 4,
    find: (t, s) => {
      const i = t.findIndex(({ tag: kind }) => kind !== "p");
      const front = t[i];
      if (!front || !NEGATIVE_FRONT.has(front.low)) return [];
      const aux = t[i + 1];
      if (!aux || !["do", "be", "have", "modal"].includes(aux.tag)) return [];
      const end = nounEnd(t, i + 2);
      if (!["subj", "it", "noun", "name"].includes(t[end]?.tag ?? ""))
        return [];
      return [
        {
          at: i + 1,
          to: end,
          wrong: `${text(s, t, i + 2, end)} ${aux.text}`,
          why: `부정의 뜻을 가진 말(${front.text})이 문장 앞에 왔으므로 주어와 조동사의 차례를 바꾸어 써야 한다.`,
        },
      ];
    },
  },
  {
    id: "subjunctive",
    point: "가정법",
    topic: "가정법 과거, 과거완료",
    level: 3,
    find: (t) => {
      const at = t.findIndex(({ low }) => low === "if");
      if (at < 0 || t[at - 1]?.low === "as" || t[at - 1]?.low === "even")
        return [];
      const end = t.findIndex((k, n) => n > at && k.text === ",");
      const clause = t.slice(at + 1, end < 0 ? t.length : end);
      const verb = clause.find(finite);
      if (
        !verb ||
        !(verb.low === "were" || verb.low === "had" || verb.form === "past")
      )
        return [];
      const bent = ({ low }: Token) => /^(?:would|could|might)$/.test(low);
      // «would do little harm if …, as a second opinion that might …» — 뒤의 might 는 주절의 것이 아니다
      const would =
        t.slice(0, at).find(bent) ??
        (end < 0
          ? undefined
          : t.find(
              (token, n) =>
                n > end &&
                bent(token) &&
                !(
                  ["that", "wh"].includes(t[n - 1]?.tag ?? "") &&
                  nominal(t[n - 2])
                ),
            ));
      if (!would) return [];
      const wrong = { would: "will", could: "can", might: "may" }[would.low]!;
      const past =
        clause.some(({ low }) => low === "had") &&
        clause.some(({ form }) => form === "pp");
      return [
        {
          at: t.indexOf(would),
          wrong,
          why: `if절에 ${past ? "과거완료(had + 과거분사)" : `과거형(${verb.text})`}${past ? "를" : "을"} 써서 사실과 다른 일을 가정하므로 주절에도 조동사의 과거형을 써야 한다.`,
          // «the accounts may be safer if they were allowed …» 는 추측으로 읽으면 틀렸다고 하기 어렵다
          ...(would.low === "might" ? { loose: true } : {}),
        },
      ];
    },
  },
  {
    id: "past-time",
    point: "과거를 나타내는 말과 시제",
    topic: TENSE,
    level: 3,
    find: (t, s) => {
      const time =
        /\b(?:(?:(?:hundreds|thousands|dozens|tens|millions) of|(?:(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|several|many|\d+) )?\w+) (?:years?|months?|weeks?|days?|hours?) ago|yesterday|last (?:night|week|month|year|spring|summer|fall|winter))\b/i.exec(
          s,
        );
      if (!time) return [];
      const verbs = t.filter(finite);
      const verb = verbs[0];
      if (
        /["“”]/.test(s) ||
        verbs.length > 2 ||
        verb?.tag !== "verb" ||
        verb.form !== "past"
      )
        return [];
      const at = t.indexOf(verb);
      const subject = t[at - 1];
      const plural =
        subject?.number === "pl" ||
        /^(?:i|we|they|you)$/.test(subject?.low ?? "");
      if (!subject || !["noun", "name", "subj", "it"].includes(subject.tag))
        return [];
      return [
        {
          at,
          wrong: `${plural ? "have" : "has"} ${formsOf(verb.base!).pp}`,
          why: `분명한 과거의 때를 나타내는 말(${time[0]})이 있으므로 현재완료가 아니라 과거 시제를 써야 한다.`,
        },
      ];
    },
  },
];

/** 스스로 하는 뜻과 당하는 뜻이 다 있는 동사 */
const BOTH_WAYS = new Set(
  "show hide grow move change open close break gather spread stop start begin turn run drive fly ring play dress rest burn melt freeze increase decrease improve develop end finish shake roll slow shrink expand divide separate connect form sell read travel wash follow pass lead".split(
    " ",
  ),
);
/** to부정사를 목적어로 받는 동사 — was chosen to play 와 was choosing to play 가 다 맞다 */
const TAKES_TO = new Set(
  "choose plan ask expect prepare promise decide learn need want hope agree offer refuse".split(
    " ",
  ),
);
/** -ly 없이도 동사 뒤에서 부사로 쓰는 말 — «whistled soft» · «drive slow» */
const FLAT = new Set(
  "independent bad soft loud slow quick clear close deep direct wide tight cheap fair fine high hard late near right wrong sure bright smooth easy clean light short rough steady sharp strong quiet free firm safe real different loose heavy thick thin".split(
    " ",
  ),
);
const STRICT_PASSIVE = set(
  "know make use build call find take write see choose steal bring send consider require expect force design produce create invent discover invite publish record store cover surround base locate justify establish",
);

/** 그 자리에서 시작하는 명사구의 끝 */
function nounEnd(t: Token[], from: number): number {
  let at = from;
  while (
    t[at + 1] &&
    // «acting angry rather than …» — 뒤에 꾸밀 말이 없는 부사는 명사구의 것이 아니다
    !(
      t[at + 1].tag === "adv" &&
      !["det", "poss", "adj", "adv", "num", "noun", "name"].includes(
        t[at + 2]?.tag ?? "",
      )
    ) &&
    ["det", "poss", "adj", "adv", "num"].includes(t[at].tag) &&
    (["det", "poss", "adj", "adv", "num", "noun", "name"].includes(
      t[at + 1].tag,
    ) ||
      // «a new one»
      (t[at].tag === "adj" && /^ones?$/.test(t[at + 1].low)))
  )
    at++;
  while (
    t[at]?.tag === "noun" &&
    (t[at + 1]?.tag === "noun" ||
      // «the school chorus contest» — 목록에 없는 낱말이 명사 사이에 끼었다
      (t[at + 1]?.tag === "?" && t[at + 2]?.tag === "noun"))
  )
    at++;
  if (t[at]?.tag === "?" && t[at + 1]?.tag === "noun") at++;
  return Math.min(at, t.length - 1);
}
const COUNTED =
  /^(?:plenty|lots?|numbers?|variety|majority|handful|groups?|range|couple|dozens|hundreds|thousands|millions)$/;
/** 목적어를 받지 않아 수동의 과거분사로 읽힐 일이 없는 동사 */
const NO_PASSIVE = new Set(
  "laugh smile cry wait linger cling listen look sleep arrive stay remain happen appear sigh nod wander hesitate shiver tremble travel".split(
    " ",
  ),
);
/** 명사 앞에서 그 명사를 꾸미는 -ing — «approaching danger» 는 위험이 다가오는 것이지 위험에 다가가는 것이 아니다 */
const MODIFYING_ING = new Set(
  "laughing failing participating devastating overwhelming collapsing overlapping fluctuating differing varying contrasting diminishing evolving prevailing marching screaming shouting visiting alarming misleading exhausting disappointing frightening surviving arriving departing blooming wandering recurring dwindling thriving struggling flowing vanishing disappearing lingering migrating lasting growing rising falling living sleeping existing remaining missing working running changing moving leading approaching increasing decreasing surrounding aging developing emerging passing competing freezing boiling burning melting shaking trembling crying smiling barking flying floating fading opposing conflicting neighboring dying sinking shrinking declining spreading matching winning striking following coming glowing blinking ringing rolling cooling warming aching roaring rushing drifting".split(
    " ",
  ),
);
/** 두 낱말이 한 이름인 -ing — drinking water 는 «물을 마시는 것»이 아니라 식수다 */
const COMPOUND_ING =
  /^(?:drinking (?:water|fountain|straw)|cooking (?:oil|pot|gas|skill)|washing (?:powder|line)|swimming suit|parking (?:space|ticket|garage)|chewing gum|baking (?:soda|powder|sheet)|reading (?:glass|material|skill|level|list)|teaching (?:material|method|assistant)|learning (?:material|style|goal|environment)|building (?:material|block|site)|cutting (?:board|edge)|hearing aid|fishing (?:boat|net|village|rod|line)|hiking (?:trail|gear|route)|racing (?:car|bike)|shipping (?:cost|fee|container)|heating (?:cost|bill|pipe)|wrapping paper|turning point|writing (?:paper|desk|skill)|cleaning (?:product|supply|staff)|packing (?:material|tape)|packaging (?:material|waste)|voting (?:booth|right)|operating (?:cost|room)|driving (?:force|school|test|license)|opening (?:ceremony|note|line)|closing (?:ceremony|date|line)|serving (?:size|spoon|dish)|sewing kit|walking (?:path|tour|trail)|answering service|living (?:thing|creature|cost|condition|standard|organism))$/;
/** 목적어 없이 홀로 서는 -ing — 뒤의 itself 는 그 일을 힘주어 가리킨다 */
const ALONE_ING =
  /^(?:bathing|sleeping|reading|writing|learning|laughing|thinking|running|walking|swimming|eating|playing|traveling|singing|dancing|speaking|talking|waiting|working|cooking|studying|shopping)$/;
/** 그 자리부터 세 낱말까지 — 구절이 먼저 끝나면 부호 앞에서 멈추고 «…» 를 붙이지 않는다 */
function opening(s: string, t: Token[], from: number): string {
  const stop = t.findIndex((token, i) => i > from && token.tag === "p");
  const end = stop < 0 ? t.length - 1 : stop - 1;
  return end <= from + 2
    ? text(s, t, from, end)
    : `${text(s, t, from, from + 2)} …`;
}
/** 해설에 옮겨 적을 때 — 목록에 없는 낱말 · -ing · 동사로 읽힌 복수 명사까지 이어 명사구를 끝까지 옮긴다. 못 하면 빈 글 */
function phraseText(s: string, t: Token[], from: number): string {
  const first = t[from];
  if (!first) return "";
  if (first.tag === "wh" || first.tag === "that") return `${first.low} …`;
  if (first.low === "one" && t[from + 1]?.low === "another")
    return text(s, t, from, from + 1);
  if (first.tag === "to") {
    const next = t[from + 1];
    if (!next || next.tag === "p") return "to";
    if (next.form === "base") return `to ${next.low} …`;
    const rest = phraseText(s, t, from + 1);
    return rest && `to ${rest}`;
  }
  let at = nounEnd(t, from);
  const verbFollows = (token?: Token) =>
    finite(token) || (token?.tag === "noun" && verbIn(token.low, "s"));
  // «a boom shoppers never created» — 단수 관사가 복수 명사를 거느리지 않는다. 뒤는 that 이 빠진 관계절이다
  if (
    /^an?$/.test(first.low) &&
    t[at].number === "pl" &&
    t[at - 1]?.tag === "noun"
  )
    return text(s, t, from, at - 1);
  for (;;) {
    const here = t[at];
    const next = t[at + 1];
    const after = t[at + 2];
    if (!next || next.tag === "p") break;
    const open = ["det", "poss", "adj", "num", "name", "?"].includes(here.tag);
    const closes = !after || after.tag === "p" || after.tag === "prep";
    if (open && next.tag === "?") at++;
    else if (open && next.tag === "noun") at++;
    // «the parking spaces»
    else if (open && next.form === "ing" && after?.tag === "noun") at += 2;
    // «the class notes for me» · «small groups.»
    else if (
      // «the same task arrives at …» — 명사 뒤의 말이 명사로 읽히지 않으면 문장의 동사다
      (open || (here.tag === "noun" && nounReading(next.low))) &&
      next.tag === "verb" &&
      next.form === "s" &&
      (closes || verbFollows(after))
    )
      at++;
    // «most of your face»
    else if (here.tag === "det" && at === from && next.low === "of" && after)
      at = nounEnd(t, at + 2);
    else break;
  }
  // «letting such a lovely place fall apart» — fall 은 동사다
  if (
    /^(?:apart|away|down|off|over|out|up|together)$/.test(
      t[at + 1]?.low ?? "",
    ) &&
    t[at].tag === "noun" &&
    t[at - 1]?.tag === "noun" &&
    at > from
  )
    at--;
  // «learning its rivals' bids» — 복수의 소유격은 그 뒤의 명사까지가 목적어다
  const owned = t[at + 2];
  if (
    /^['’]$/.test(t[at + 1]?.text ?? "") &&
    /s$/.test(t[at].low) &&
    owned &&
    t[at + 1].end < owned.start &&
    // bids · views 는 동사로도 읽히지만 소유격 뒤에서는 명사다
    (["adj", "noun", "?"].includes(owned.tag) || owned.form === "s")
  )
    at = nounEnd(t, at + 2);
  // maintaining agreement increases with … — increases는 목적어 다음에 온 주절의 동사다.
  if (
    at > from &&
    t[at - 1].number === "sg" &&
    t[at].form === "s" &&
    // losing school books remains … — 뒤에 동사가 따로 있으면 books까지 목적어다.
    !verbFollows(t[at + 1]) &&
    t[from - 1]?.form === "ing" &&
    t[from - 2]?.tag === "prep" &&
    t[from - 3]?.number === "sg"
  )
    at--;
  return ["det", "poss"].includes(t[at].tag) && !PRONOUN_LIKE.has(t[at].low)
    ? ""
    : text(s, t, from, at);
}
/** 홀로 목적어가 되는 한정사 */
const PRONOUN_LIKE = new Set([
  "this",
  "these",
  "those",
  "some",
  "any",
  "all",
  "both",
  "each",
  "much",
  "many",
  "most",
  "another",
  "enough",
]);
const inParens = (words: string) => (words ? `(${words})` : "");
/** 그 낱말 뒤에 주어 + 동사가 이어지면 동사의 자리, 아니면 0 */
function clauseAfter(t: Token[], i: number): number {
  let at = i + 1;
  if (["subj", "it"].includes(t[at]?.tag ?? "")) at++;
  else {
    const end = nounEnd(t, at);
    if (!nominal(t[end])) return 0;
    at = end + 1;
    while (t[at]?.tag === "prep") {
      const more = nounEnd(t, at + 1);
      if (!nominal(t[more])) return 0;
      at = more + 1;
    }
  }
  while (t[at]?.tag === "adv" || t[at]?.tag === "not") at++;
  return finite(t[at]) ? at : 0;
}
/** Whether 절이 주어인가 — 절이 끝난 뒤 쉼표 없이 또 동사가 온다 */
function clauseIsSubject(t: Token[], i: number): boolean {
  const first = clauseAfter(t, i);
  if (!first) return false;
  for (let at = first + 1; at < t.length; at++) {
    if (t[at].tag === "p") return false;
    if (finite(t[at]) && t[at - 1].tag !== "conj" && t[at - 1].tag !== "to")
      return true;
  }
  return false;
}

/** 한 문장에서 물을 만한 자리를 모두 */
export const grammarHits = (sentence: string) => hitsBy(RULES, sentence);
export function hitsBy(rules: readonly Rule[], sentence: string): GrammarHit[] {
  const t = tag(sentence);
  return rules.flatMap((rule) =>
    rule
      .find(t, sentence)
      .flatMap(({ at, to = at, wrong: given, why, level, point, loose }) => {
        const start = t[at].start;
        const end = t[to].end;
        const right = sentence.slice(start, end);
        // 첫 글자만 보고 답을 알지 않게 — 문장 첫말이면 틀린 꼴도 큰 글자로 시작한다
        const wrong = given && at === 0 ? caseLike(right, given) : given;
        return right.toLowerCase() === wrong.toLowerCase()
          ? []
          : [
              {
                rule: rule.id,
                point: point ?? rule.point,
                topic: rule.topic,
                level: level ?? rule.level,
                start,
                end,
                right,
                wrong,
                why,
                ...(loose ? { loose } : {}),
              },
            ];
      }),
  );
}
export { ADJECTIVES };
