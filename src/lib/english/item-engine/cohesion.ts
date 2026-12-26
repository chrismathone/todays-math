/**
 * 문장과 문장을 잇는 말 — 순서와 삽입의 근거. «뒤 문장의 어느 말이 앞 문장의 어느 말을 받는가»를 하나씩 적고,
 * 차례를 바꾸면 깨지는 이음의 무게를 더해 «답이 하나뿐인가»를 잰다.
 */
import { nounReading, verbIn, VERBS } from "./lexicon";
import type { Passage, Sentence } from "./passage";
import type { Token } from "./tagger";

export type LinkKind =
  "again" | "sums" | "definite" | "series" | "pronoun" | "joiner";
export interface Link {
  kind: LinkKind;
  /** 받는 문장 */
  to: number;
  /** 받히는 문장 — 이 문장이 앞에 있어야 한다 */
  from: number;
  weight: number;
  /** 바로 앞 문장이어야 하는가 */
  next: boolean;
  /** 받는 말과 받히는 말 */
  says: string;
  about: string;
}

const INDEFINITE =
  /^(?:an?|some|any|many|several|few|two|three|four|five|each|every|one|another|no|most|certain|various)$/;
const POINTING = /^(?:this|these|that|those|such|both)$/;
const JOINERS =
  /^(?:However|But|Yet|Instead|Therefore|Thus|Still|Nevertheless|Similarly|Likewise|Otherwise|Moreover|Furthermore|Also|Then|Finally|Indeed|As a result|For example|For instance|In contrast|On the other hand|On the contrary|In other words|In addition|By contrast|In short|After that|That is why|Even so)\b/;

/** 문장 안에 쉼표로 끼어드는 이음말 */
const INSIDE =
  /, (however|though|therefore|on the other hand|by contrast|in contrast|for example|for instance|instead|in turn),/;
/** 앞에 나오지 않았어도 the · this 를 붙이는 말 — 이음의 근거가 못 된다 */
const KNOWN = new Set(
  "nose brain eye hand skin face mouth heart body mind head foot ear stomach sun sky earth ground air world weather way reason fact end time day email letter message note year month week morning afternoon evening night spring summer autumn fall winter season weekend decade century hour minute article passage kind sort type point".split(
    " ",
  ),
);
/** the new ones — 앞의 ones 가 아니라 그 앞의 이름(new bubbles)을 받는 말이라, 같은 낱말로 잇지 않는다 */
const STAND_IN = /^ones?$/;
/** «This part feels short» — 앞에 같은 낱말이 없으면 어느 문장이든 가리킬 수 있어 자리를 정해 주지 못한다 */
const VAGUE = /^(?:part|step|stage|moment|thing|case)$/;
/** the first cut · the largest room — 차례와 정도로 정해진 말이라 앞에 나온 것을 다시 부르는 the 가 아니다 */
const RANKED =
  /^the (?:first|second|third|last|final|next|only|most|least|best|worst|[a-z]+est)\b/i;
/** 뜻 없는 it — «It is easy to …» · «It was you who …» · «It takes …» */
const DUMMY =
  /^It (?:(?:is|was|would be|may be|can be|might be) .*\b(?:to|that|who|whether)\b|takes?|took|seems?|seemed|turns? out|turned out)\b/;

interface Noun {
  base: string;
  word: string;
  /** 관사 · 지시어 — 없으면 null */
  lead: string | null;
  phrase: string;
  at: number;
  plural: boolean;
}
/** «This turns out …»처럼 명사로도 쓰이는 동사가 목적어나 부사구를 거느리는 자리. */
function pointingVerb(tokens: Token[], at: number) {
  const subject = tokens[at - 1]?.low;
  if (subject !== "this" && subject !== "that") return false;
  // None of this makes … 에서 this는 전치사의 목적어다.
  if (tokens[at - 2]?.tag === "prep") return false;
  const word = tokens[at].low;
  const next = tokens[at + 1];
  // This means of transport … 에서 means는 뒤의 of구가 꾸미는 명사다.
  if (word === "means" && next?.low === "of") return false;
  return (
    !!verbIn(word, "s") &&
    ([
      "det",
      "poss",
      "obj",
      "prep",
      "adv",
      "to",
      "that",
      "p",
      "noun",
      "sub",
    ].includes(next?.tag ?? "") ||
      // takes place · takes time — 자리나 시간도 동사로 읽힐 수 있다.
      (next?.form === "base" && !!nounReading(next.low)))
  );
}

/** 문장 속의 명사구 */
function nounsOf({ tokens, text }: Sentence): Noun[] {
  return tokens.flatMap((word, index): Noun[] => {
    if (word.tag !== "noun" || tokens[index + 1]?.tag === "noun") return [];
    if (pointingVerb(tokens, index)) return [];
    // the minutes workers owed — 뒤 절의 주어까지 한 이름으로 부르지 않는다.
    const at =
      tokens[index - 1]?.number === "pl" &&
      word.number === "pl" &&
      tokens[index + 1]?.tag === "verb"
        ? index - 1
        : index;
    const token = tokens[at];
    let from = at;
    while (
      from > 0 &&
      !pointingVerb(tokens, from - 1) &&
      ["det", "adj", "num", "noun", "poss", "name"].includes(
        tokens[from - 1].tag,
      )
    ) {
      from--;
      if (["det", "poss"].includes(tokens[from].tag)) break;
    }
    const first = tokens[from];
    return [
      {
        base: nounReading(token.low)?.base ?? token.low,
        word: token.low,
        lead: ["det", "poss", "num"].includes(first.tag) ? first.low : null,
        phrase: text.slice(first.start, token.end),
        at,
        plural: token.number === "pl",
      },
    ];
  });
}
/** 같은 말을 품사만 바꿔 다시 부르는가 — explain ↔ explanation · grow ↔ growth */
const stem = (word: string) =>
  word.replace(
    /(?:ation|ition|tion|sion|ment|ness|ance|ence|ing|ity|al|th|ed|s|e|y)$/,
    "",
  );
const kin = (noun: Noun, token: Token) => {
  const base = token.base ?? nounReading(token.low)?.base ?? token.low;
  if (base === noun.base)
    return token.tag !== "verb" || token.low !== noun.word;
  if (!["verb", "noun", "adj"].includes(token.tag)) return false;
  const a = stem(noun.base);
  const b = stem(base);
  return (
    a.length >= 4 &&
    (a === b || (VERBS.has(base) && noun.base.startsWith(b) && b.length >= 4))
  );
};

/** «A company that has closed fixes nothing» — 어느 것이든 그렇다는 말이라 새로 나온 것이 아니다. 지난 일이면 새로 나온 것이다 */
const anySuch = ({ tokens }: Sentence, { at, lead }: Noun) =>
  /^an?$/.test(lead ?? "") &&
  at <= 3 &&
  ["wh", "that"].includes(tokens[at + 1]?.tag ?? "") &&
  !tokens.some(
    ({ low, tag, form }) =>
      (tag === "verb" && form === "past") || /^(?:was|were|had|did)$/.test(low),
  );

/** «the position being filled» · «the painting designed by …» — 뒤의 분사가 꾸며 정해진 말이라 앞을 받지 않는다 */
const narrowed = (tokens: Sentence["tokens"], at: number) => {
  const [next, after] = [tokens[at + 1], tokens[at + 2]];
  return (
    next?.low === "being" ||
    (next?.tag === "verb" &&
      (next.form === "ing" ||
        next.form === "pp" ||
        (next.form === "past" && after?.low === "by")))
  );
};

/** 같은 이름에 서로 다른 꾸밈이 몇 가지나 붙었나 — 꾸밈이 없는 것은 세지 않는다 */
const kinds = (all: Noun[], { base, word }: Noun) =>
  new Set(
    all
      .filter((noun) => noun.base === base)
      .map(({ phrase, lead }) =>
        phrase
          .toLowerCase()
          .replace(new RegExp(`\\s*\\b(?:${word}|${base})$`), "")
          .replace(
            lead && !/^\d/.test(lead) ? new RegExp(`^${lead}\\b\\s*`) : "",
            "",
          ),
      )
      .filter(Boolean),
  ).size;
/** 문장의 주어가 같은 갈래의 대명사인가 — 뒤 문장의 It · They 는 그 주어를 이어 받을 때가 많아, 목적어의 이름을 대면 틀린다 */
const leadsWith = ({ tokens }: Sentence, plural: boolean) => {
  const at = tokens.findIndex(({ tag }) =>
    ["subj", "it", "noun", "name", "verb"].includes(tag),
  );
  return (plural ? /^(?:they|these|those)$/ : /^(?:it|this|that)$/).test(
    tokens[at]?.low ?? "",
  );
};
/** 사람이나 짐승이라야 하는 일 — The walls … They covered the ice 의 They 는 벽이 아니다 */
const DOERS =
  /^(?:cover|pull|push|carry|say|tell|ask|build|cut|wash|clean|dig|pick|choose|decide|want|know|think|like|love|hope|try|use|buy|sell|pay|write|read|draw|paint|cook|eat|drink|wear|visit|learn|teach|study|agree|answer|bring|send|put|take|store|collect|believe|remember|forget)$/;
/** 일을 하는 이름 — learners · farmers · parents · people */
const DOER =
  /(?:er|or|ist|ant|ent)s$|^(?:people|men|women|children|kids|boys|girls|friends|animals|birds|ants|bees|dogs|cats|families|villagers|guests|citizens|musicians|historians|librarians|companies|schools|groups|teams)$/;
/** 이름을 대도 되는가 — «This idea … It was a painting» 처럼 생각을 받는 자리와, 사물이 사람의 일을 하게 되는 자리는 대지 않는다 */
const fits = ({ lead, word }: Noun, after: Token[]) => {
  if (POINTING.test(lead ?? "")) return false;
  const act = after.find(
    ({ tag }) => !["adv", "do", "not", "modal"].includes(tag),
  );
  return !(
    act?.tag === "verb" &&
    DOERS.test(act.base ?? "") &&
    word.endsWith("s") &&
    !DOER.test(word)
  );
};

/** 이름 앞에 «purple and» 처럼 나란한 꾸밈이 더 있는가 */
const cutShort = (tokens: Token[], { phrase, at }: Noun) => {
  const from = at - phrase.split(/\s+/).length + 1;
  return (
    tokens[from - 1]?.tag === "conj" &&
    ["adj", "noun"].includes(tokens[from - 2]?.tag ?? "")
  );
};

export function linksOf({ sentences }: Pick<Passage, "sentences">): Link[] {
  const nouns = sentences.map(nounsOf);
  const links: Link[] = [];
  const first = new Map<string, { s: number; noun: Noun }>();
  sentences.forEach((_, s) =>
    nouns[s].forEach((noun) => {
      // «there is no largest number» 는 새로 나온 것이 아니다 — 그 뒤의 a largest number 가 처음이다
      const seen = first.get(noun.base);
      if (!seen || seen.noun.lead === "no") first.set(noun.base, { s, noun });
    }),
  );
  sentences.forEach((sentence, to) => {
    if (!to) return;
    const { tokens, text } = sentence;
    for (const noun of nouns[to]) {
      const lead = noun.lead ?? "";
      if (KNOWN.has(noun.base) || STAND_IN.test(noun.word)) continue;
      if (POINTING.test(lead)) {
        // 관계대명사 · 접속사 that 이 아니라 «that comfort» 인가: 품사표가 det 로 본 것만 온다
        const own = tokens.slice(0, noun.at).some((token) => kin(noun, token));
        if (own) continue;
        let from = -1;
        for (let s = to - 1; s >= 0 && from < 0; s--)
          if (sentences[s].tokens.some((token) => kin(noun, token))) from = s;
        if (from >= 0) {
          const token = sentences[from].tokens.findLast((one) =>
            kin(noun, one),
          )!;
          links.push({
            kind: "again",
            to,
            from,
            // 문장 뒤쪽의 these ~ 는 제 문장 안의 것을 받기도 한다
            weight: noun.at >= 9 ? 1 : from === to - 1 ? 4 : 2.5,
            next: false,
            says: noun.phrase,
            // 꾸밈이 다른 같은 이름이 앞에 여럿이면(purple carrots · orange carrots) those 가 어느 것인지 글자로는 모른다 — 이름만 댄다
            about: ((same) =>
              same &&
              (lead === "both" ||
                (/^those$/i.test(lead) &&
                  kinds(nouns.slice(0, to).flat(), same) > 1))
                ? same.word
                : (same?.phrase ?? token.text))(
              nouns[from].find(({ base }) => base === noun.base),
            ),
          });
          // «both ideas» 는 바로 앞 문장이 아니라 글에서 말한 둘을 묶는다
          // "Help me with this bear" — 말 속의 this 는 눈앞의 것을 가리킨다
        } else if (
          noun.at < 8 &&
          lead !== "both" &&
          !sentence.spoken &&
          !(/^th/.test(lead) && VAGUE.test(noun.base))
        )
          links.push({
            kind: "sums",
            to,
            from: to - 1,
            weight: 3,
            next: true,
            says: noun.phrase,
            about: "",
          });
      } else if (lead === "the") {
        const intro = first.get(noun.base)!;
        const wasNew =
          intro.s < to &&
          !RANKED.test(noun.phrase) &&
          // «late books … the book» · «a young man … the two men» — 수가 다르면 다른 것이다
          intro.noun.plural === noun.plural &&
          // «the people who hear it» — 뒤에서 꾸며 정해진 말이라 앞을 받지 않는다
          !["wh", "that"].includes(tokens[noun.at + 1]?.tag ?? "") &&
          tokens[noun.at + 1]?.low !== "of" &&
          !narrowed(tokens, noun.at) &&
          // «a weak bag can …» — 아무 가방이나 말한 것이지 새로 나온 것이 아니다
          sentences[intro.s].tokens[intro.noun.at + 1]?.tag !== "modal" &&
          !anySuch(sentences[intro.s], intro.noun) &&
          (intro.noun.lead === null
            ? intro.noun.plural
            : INDEFINITE.test(intro.noun.lead));
        if (wasNew)
          links.push({
            kind: "definite",
            to,
            from: intro.s,
            weight: 2.5,
            next: false,
            says: noun.phrase,
            about: intro.noun.phrase,
          });
      }
    }
    // 둘째 · 다른 하나 — 첫째가 앞에 있어야 한다. without a second thought와 상대방(the other person)은 차례가 아니다.
    const series =
      /\b(?:[Tt]he second(?! [a-z]+s\b)|[Aa] second(?! thought\b)|[Tt]he other(?! (?:hand|person)\b)|(?<!after )[Aa]nother (?!of|with|without|in|on|at|to|is|was|and|or|for)[a-z]+|^Finally)\b/.exec(
        text,
      )?.[0];
    // «two apartments, one modest and the other …» — 짝이 제 문장 안에 있다
    const paired =
      /other|second/.test(series ?? "") &&
      /\b(?:one|the first|each)\b/i.test(text.slice(0, text.indexOf(series!)));
    // «two tools. One is a rule; the other is …» — 둘을 나눈 문장이라 One 이 앞의 둘을 받는다
    if (paired && /^One\b/.test(text) && /other/.test(series!)) {
      const both = (s: number) =>
        nouns[s].find(({ phrase }) => /^two\b/i.test(phrase));
      const from = sentences.findLastIndex((_, s) => s < to && both(s));
      if (from >= 0)
        links.push({
          kind: "series",
          to,
          from,
          weight: 3,
          next: false,
          says: "One",
          about: both(from)!.phrase,
        });
    }
    // «it can make the other clothes smell bad» — 나머지 여럿이지 one … the other 의 짝이 아니다
    const others =
      /other$/.test(series ?? "") &&
      tokens.some(({ low }, i) => {
        if (low !== "other" || tokens[i - 1]?.low !== "the") return false;
        let at = i + 1;
        while (["adj", "num"].includes(tokens[at]?.tag ?? "")) at++;
        // clothes 는 사전에 단수로 올라 있다
        return (
          tokens[at]?.tag === "noun" &&
          (tokens[at].number === "pl" || /[^su]s$/.test(tokens[at].low))
        );
      });
    if (series && !paired && !others) {
      // 가까운 «the first» 를 먼저, 없으면 one · two
      const near = (words: RegExp) =>
        sentences.findLastIndex(
          ({ text: before }, s) => s < to && words.test(before),
        );
      // «another problem» 은 앞에 문제가 하나 나왔을 때만 그다음이다
      const more = nouns[to].find(({ lead }) => lead === "another");
      const before = (s: number) =>
        more &&
        new RegExp(
          `\\b(?:one|an?|the first) (?:[a-z-]+ )?${more.word}\\b`,
          "i",
        ).exec(sentences[s].text)?.[0];
      const from = /^another/i.test(series)
        ? sentences.findLastIndex((_, s) => s < to && before(s))
        : // 첫째 단계를 연 문장이라야 한다 — the dirt that the first pool has missed 는 아니다
          series === "Finally"
          ? near(/^(?:The |At )?first\b/i)
          : Math.max(
              near(/\b[Tt]he first\b/),
              // «notices merits first» 의 first 와 «one who …» 의 one 은 첫째 것이 아니다
              near(
                /^First\b|\b(?:an?|his|her|its|their|our|my|your) first\b|\b(?:[Oo]ne(?! (?:who|that|can|must|should|may)\b)|[Tt]wo)\b/,
              ),
            );
      if (from >= 0)
        links.push({
          kind: "series",
          to,
          from,
          weight: /second|other/.test(series) ? 3 : 1.5,
          next: false,
          says: series,
          about:
            (/^another/i.test(series) ? before(from) : undefined) ??
            /\b[Tt]he first\b/.exec(sentences[from].text)?.[0] ??
            nouns[from].find(({ phrase }) =>
              /^(?:one|two|first)\b/i.test(phrase),
            )?.phrase ??
            /\b(?:[Ff]irst|[Oo]ne|two)\b/.exec(sentences[from].text)![0],
        });
    }
    const head = tokens.findIndex(({ tag }) => tag !== "p");
    const opener = tokens[head];
    const joiner =
      JOINERS.exec(text)?.[0] ??
      INSIDE.exec(text)?.[1] ??
      (tokens
        .slice(head, head + 9)
        .some(({ low }, i, all) => low === "however" && all[i + 1]?.tag === "p")
        ? "however"
        : null);
    if (joiner)
      links.push({
        kind: "joiner",
        to,
        from: to - 1,
        weight: 1.5,
        next: true,
        says: joiner,
        about: "",
      });
    // 문장 첫머리의 대명사 — 앞 문장에 받을 말이 하나뿐일 때만 이름을 댄다
    const skip =
      joiner && tokens[head + joiner.split(" ").length]?.tag === "p"
        ? joiner.split(" ").length + 1
        : 0;
    const subject = tokens[head + skip] ?? opener;
    // 따옴표 안의 they 는 앞 문장이 아니라 말하는 사람의 이야기를 받는다
    if (
      !(/^["“]/.test(text) || (sentence.spoken && !sentence.quoted)) &&
      /^(?:they|it|he|she|this|these|that|those|his|her|their|its)$/.test(
        subject.low,
      )
    ) {
      const plural = /^(?:they|these|those|their)$/.test(subject.low);
      const person = /^(?:he|she|his|her)$/.test(subject.low);
      const follows = tokens[head + skip + 1]?.tag;
      const alone = /^(?:this|these|that|those)$/.test(subject.low);
      const verb =
        alone && follows === "noun" && pointingVerb(tokens, head + skip + 1);
      if (alone && ["noun", "adj", "num"].includes(follows ?? "") && !verb)
        return;
      // «This reasoning» · «These growing cities» — 뒤의 -ing 도 This 가 꾸미는 말이다
      if (alone && /ing$/.test(tokens[head + skip + 1]?.low ?? "")) return;
      // This year's calendar — 뒷말을 꾸미는 this 다
      if (alone && /['’]s$/.test(tokens[head + skip + 1]?.text ?? "")) return;
      // «Those who …» · «This is Tessa» · «It is easy to …» 는 앞말을 받는 말이 아니다
      if (
        /^th[eo]se$/.test(subject.low) &&
        ["wh", "that", "prep"].includes(follows ?? "")
      )
        return;
      if (alone && follows === "be" && tokens[head + skip + 2]?.tag === "name")
        return;
      if (subject.low === "it" && DUMMY.test(text.slice(subject.start))) return;
      const options = nouns[to - 1].filter((noun) => noun.plural === plural);
      const previous = sentences[to - 1].tokens;
      const only = options.length === 1 ? options[0] : null;
      links.push({
        kind: "pronoun",
        to,
        from: to - 1,
        weight: alone ? 2.5 : person ? 1 : 1.5,
        next: true,
        says: subject.text,
        about:
          !person &&
          !alone &&
          only &&
          // «Prosecutors and judges»에서 사전이 judges만 읽었거나 «dozens of cicadas»에서 수량만 읽었다.
          previous[only.at - 1]?.low !== "and" &&
          !(
            /^(?:dozens|hundreds|thousands|millions)$/.test(only.word) &&
            previous[only.at + 1]?.low === "of"
          ) &&
          !leadsWith(sentences[to - 1], plural) &&
          fits(only, tokens.slice(head + skip + 1))
            ? // purple and yellow carrots — 앞의 꾸밈이 잘린 이름은 이름만 댄다
              cutShort(previous, only)
              ? only.word
              : only.phrase
            : "",
      });
    }
  });
  // 한 쌍의 문장을 같은 까닭으로 두 번 세지 않는다
  const seen = new Set<string>();
  return links.filter(({ kind, to, from, says }) => {
    const key = `${kind}|${to}|${from}|${says.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** 문장을 그 차례로 늘어놓으면 깨지는 이음 */
export function broken(
  links: readonly Link[],
  order: readonly number[],
): Link[] {
  const at = new Map(order.map((sentence, i) => [sentence, i]));
  return links.filter(({ from, to, next }) => {
    const a = at.get(from);
    const b = at.get(to);
    if (a === undefined || b === undefined) return false;
    return next ? a !== b - 1 : a > b;
  });
}
/** 깨지는 이음의 무게 */
export const strain = (links: readonly Link[], order: readonly number[]) =>
  broken(links, order).reduce((sum, { weight }) => sum + weight, 0);
