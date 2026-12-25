/**
 * 중학교 어법 규칙. 고등학교 규칙(`grammar.ts`)은 관계사 · 분사 · 도치라 쉬운 글에서는 물을 자리가 거의 없다(중1 글 18편에서 0문항).
 * 약속은 같다 — 바른 꼴은 원문이고, 틀린 꼴이 다르게 읽혀 맞는 말이 될 수 있으면 내지 않는다. 어느 학년에 묻는가는
 * `middlePoints.ts` 가 정한다.
 */
import { caseLike, LINKING, RULES, type Found, type Rule } from "./grammar";
import {
  ADJECTIVES,
  adjectiveOf,
  formsOf,
  gradedOf,
  isAdverb,
  nounReading,
  verbIn,
  withS,
} from "./lexicon";
import { josa } from "./passage";
import type { Token } from "./tagger";

const set = (words: string) => new Set(words.split(" "));
const isVerb = (t: Token | undefined, form: Token["form"]) =>
  t?.tag === "verb" && t.form === form && !!t.base;
const isPronoun = (t?: Token) =>
  t?.tag === "subj" || t?.low === "it" || t?.low === "you";
/** 절의 첫머리 — 이 자리 앞에서 새 절이 시작한다 */
const opensClause = (t: Token[], i: number) =>
  i === 0 || ["p", "sub", "conj", "that", "wh"].includes(t[i - 1].tag);
const skipAdverbs = (t: Token[], i: number) => {
  let at = i;
  while (t[at]?.tag === "adv" || t[at]?.tag === "not") at++;
  return at;
};
/** 물음의 주어를 건너뛴다 — Does *your sister* play … . 주어가 아니면 제자리 */
function skipSubject(t: Token[], i: number): number {
  if (isPronoun(t[i]) || t[i]?.tag === "name") return i + 1;
  let at = i;
  while (["det", "poss", "adj", "num"].includes(t[at]?.tag ?? "")) at++;
  return at > i && t[at]?.tag === "noun" ? at + 1 : i;
}
/**
 * 동사원형이 와야 하는 자리의 원형 — play · wash 처럼 명사로도 쓰는 말은 품사 표가 명사로 읽으므로, 자리가 동사를 부르는 곳에서만
 * 이것을 쓴다. be 는 따로 본다.
 */
const baseHere = (t?: Token): string | null =>
  t && ["verb", "noun", "adj", "?"].includes(t.tag)
    ? isVerb(t, "base")
      ? t.base!
      : t.form
        ? null
        : verbIn(t.low, "base")
    : null;
/** 앞말(조동사 · do)이 거느리는 동사의 자리 — 평서문과 물음 둘 다. 없으면 -1 */
function governed(t: Token[], i: number, s: string): number {
  const plain = skipAdverbs(t, i + 1);
  if (isVerb(t[plain], "base") || t[plain]?.low === "be") return plain;
  const asks = /\?\s*["”’]?$/.test(s) && opensClause(t, i);
  const after = asks ? skipAdverbs(t, skipSubject(t, i + 1)) : i + 1;
  return after > i + 1 && (baseHere(t[after]) || t[after]?.low === "be")
    ? after
    : -1;
}
const flips: Record<string, string> = {
  am: "are",
  is: "are",
  are: "is",
  was: "were",
  were: "was",
};
const isSingular = (low: string) => /^(?:he|she|it)$/.test(low);
const MONTH =
  /^(?:January|February|March|April|May|June|July|August|September|October|November|December)$/;
const WEEKDAY = /^(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?$/;
const HOURS = set("one two three four five six seven eight nine ten twelve");
const PERSON = set(
  "people person man men woman women boy boys girl girls child children student students friend friends teacher teachers " +
    "doctor doctors artist artists scientist scientists farmer farmers player players singer singers cook cooks writer writers " +
    "neighbor neighbors sister brother uncle aunt grandmother grandfather classmate classmates worker workers",
);
const GIVE_TO = set("give send show teach tell bring lend");
const GIVE_FOR = set("buy make");
const TAKES_TO = set(
  "want hope decide plan like love start begin need learn try wish choose promise agree",
);
const DURATION = /^(?:years|months|weeks|days|hours|minutes)$/;
const ASKING = set("know wonder tell ask remember understand learn guess");
/** 뒤의 -ing 가 진행형이 아니라 «~하는 것»인 주어 — My hobby is collecting stamps */
const IS_WHAT = set(
  "hobby job dream plan goal problem thing part way secret trick point idea habit work step key",
);
const comparativeOf = (word: string) => {
  const irregular: Record<string, string> = { best: "better", worst: "worse" };
  return irregular[word] ?? word.replace(/est$/, "er");
};

export const MIDDLE_RULES: readonly Rule[] = [
  /* ───── 수 일치 ───── */
  {
    id: "pronoun-be",
    point: "대명사 주어와 be동사",
    topic: null,
    level: 1,
    find: (t) =>
      t.flatMap((be, i): Found[] => {
        const subject = t[i - 1];
        if (be.tag !== "be" || !flips[be.low] || !isPronoun(subject)) return [];
        if (!opensClause(t, i - 1)) return [];
        // If I were you — 사실과 다른 일을 말하는 were
        if (/^(?:if|as|wish|though)$/.test(t[i - 2]?.low ?? "")) return [];
        if (be.low === "were" && isSingular(subject.low)) return [];
        return [
          {
            at: i,
            wrong: flips[be.low],
            why: `주어가 ${subject.text}이므로 be동사는 ${josa(be.text, "을/를")} 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "pronoun-verb",
    point: "대명사 주어와 일반동사의 수 일치",
    topic: null,
    level: 1,
    find: (t) =>
      t.flatMap((verb, i): Found[] => {
        const subject = t[i - 1];
        if (!isPronoun(subject) || !opensClause(t, i - 1)) return [];
        // 앞에 조동사 · do 가 있으면 물음이고, 접속사 앞의 조동사가 뒤 동사까지 거느리기도 한다
        if (t.slice(0, i).some(({ tag }) => tag === "do" || tag === "modal"))
          return [];
        const one = isSingular(subject.low);
        if (!isVerb(verb, one ? "s" : "base")) return [];
        // put · read 처럼 과거형과 글자가 같으면 어느 시제인지 모른다
        if (formsOf(verb.base!).past === verb.base) return [];
        return [
          {
            at: i,
            wrong: one ? verb.base! : withS(verb.base!),
            why: one
              ? `주어 ${josa(subject.text, "이/가")} 3인칭 단수이고 현재의 일을 말하므로 동사에 -s나 -es를 붙여야 한다.`
              : `주어가 ${subject.text}이므로 동사에 -s를 붙이지 않는다.`,
          },
        ];
      }),
  },

  /* ───── 동사원형 ───── */
  {
    id: "modal-base",
    point: "조동사 뒤의 동사원형",
    topic: null,
    level: 1,
    find: (t, s) =>
      t.flatMap((modal, i): Found[] => {
        if (modal.tag !== "modal") return [];
        const at = governed(t, i, s);
        if (at < 0) return [];
        const be = t[at].low === "be";
        return [
          {
            at,
            wrong: be ? "is" : withS(baseHere(t[at])!),
            why: `조동사 ${modal.text} 뒤이므로 주어가 무엇이든 동사원형을 써야 한다.`,
          },
        ];
      }),
  },
  ...(["do", "did"] as const).map((kind): Rule => ({
    id: `${kind}-base`,
    point: kind === "do" ? "do · does 뒤의 동사원형" : "did 뒤의 동사원형",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((helper, i): Found[] => {
        if (helper.tag !== "do" || /^did/.test(helper.low) !== (kind === "did"))
          return [];
        // 명령문의 Don’t 는 따로 묻는다
        if (i === 0 && helper.low === "don't") return [];
        const at = governed(t, i, s);
        if (at < 0 || t[at].low === "be") return [];
        const base = baseHere(t[at])!;
        const wrong = kind === "did" ? formsOf(base).past : withS(base);
        if (wrong === base) return [];
        return [
          {
            at,
            wrong,
            why: `앞의 ${josa(helper.text, "이/가")} 이미 ${kind === "did" ? "과거" : "수와 시제"}를 나타내므로 뒤에는 동사원형을 써야 한다.`,
          },
        ];
      }),
  })),
  {
    id: "imperative",
    point: "명령문의 동사원형",
    topic: null,
    level: 1,
    find: (t) => {
      const [first] = t;
      const opens = /^(?:let's|please|don't|never)$/.test(first?.low ?? "");
      const base = baseHere(t[1]);
      if (!opens || !base) return [];
      return [
        {
          at: 1,
          wrong: formsOf(base).ing,
          why: `${first.text}로 시작해 시키거나 권하는 말이므로 동사원형을 써야 한다.`,
        },
      ];
    },
  },
  {
    id: "to-base",
    point: "to부정사의 동사원형",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((to, i): Found[] => {
        const before = t[i - 1];
        const verb = t[i + 1];
        if (to.low !== "to" || !isVerb(verb, "base")) return [];
        if (before?.tag !== "verb" || !TAKES_TO.has(before.base ?? ""))
          return [];
        const { past } = formsOf(verb.base!);
        const wrong = before.form === "past" ? past : withS(verb.base!);
        return wrong === verb.base
          ? []
          : [
              {
                at: i + 1,
                wrong,
                why: `동사 ${before.base}의 목적어인 to부정사는 「to + 동사원형」으로 써야 한다.`,
              },
            ];
      }),
  },

  /* ───── 진행형 ───── */
  ...(["progressive", "progressive-past"] as const).map((id): Rule => ({
    id,
    point: id === "progressive" ? "현재진행형의 꼴" : "과거진행형의 꼴",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((be, i): Found[] => {
        const now = /^(?:am|is|are|isn't|aren't)$/.test(be.low);
        const past = /^(?:was|were|wasn't|weren't)$/.test(be.low);
        if (!(id === "progressive" ? now : past)) return [];
        const asks = /\?\s*["”’]?$/.test(s) && opensClause(t, i);
        const at = skipAdverbs(t, asks ? skipSubject(t, i + 1) : i + 1);
        if (!isVerb(t[at], "ing") || ADJECTIVES.has(t[at].low)) return [];
        if (!asks && (IS_WHAT.has(t[i - 1]?.low ?? "") || i === 0)) return [];
        // Making cakes is … · All she did was running — 명사로 쓴 -ing 와 헷갈리는 주어는 빼 둔다
        if (t.slice(0, i).some(({ form }) => form === "ing")) return [];
        return [
          {
            at,
            wrong: t[at].base!,
            why: `be동사 ${josa(be.text, "과/와")} 함께 ${now ? "지금" : "그때"} 하고 있는 일을 나타내므로 「be동사 + 동사-ing」로 써야 한다.`,
          },
        ];
      }),
  })),

  /* ───── 명사 앞뒤 ───── */
  {
    id: "a-an",
    point: "a와 an의 구별",
    topic: null,
    level: 1,
    find: (t) =>
      t.flatMap((article, i): Found[] => {
        const next = t[i + 1]?.text.toLowerCase() ?? "";
        // hour · university · one 처럼 소리와 철자가 어긋나는 첫 글자는 묻지 않는다
        if (!/^[a-z]{2,}/.test(next) || /^(?:h|u|eu|on|x)/.test(next))
          return [];
        const vowel = /^[aeio]/.test(next);
        if (article.low !== (vowel ? "an" : "a")) return [];
        return [
          {
            at: i,
            wrong: caseLike(article.text, vowel ? "a" : "an"),
            why: `바로 뒤의 낱말 ${josa(t[i + 1].text, "이/가")} ${vowel ? "모음" : "자음"} 소리로 시작하므로 ${josa(article.low, "을/를")} 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "plural",
    point: "셀 수 있는 명사의 복수형",
    topic: null,
    level: 1,
    find: (t) =>
      t.flatMap((count, i): Found[] => {
        const many =
          /^(?:two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|forty|fifty|hundred|thousand|many|several|few)$/.test(
            count.low,
          ) || /^(?:[2-9]|[1-9]\d{1,2})$/.test(count.text);
        if (!many) return [];
        let at = i + 1;
        while (t[at]?.tag === "adj") at++;
        const noun = t[at];
        const reading = noun?.tag === "noun" ? nounReading(noun.low) : null;
        if (reading?.number !== "pl" || reading.base === noun.low) return [];
        // two duck — 사냥감 · 물고기는 단수 꼴을 복수로도 쓴다
        if (/^(?:duck|salmon|trout|shrimp|squid|buffalo)$/.test(reading.base))
          return [];
        return [
          {
            at,
            wrong: reading.base,
            why: `앞에 둘 이상을 나타내는 말(${count.text})이 있으므로 명사의 복수형을 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "prep-object",
    point: "전치사 뒤의 목적격",
    topic: null,
    level: 1,
    find: (t) =>
      t.flatMap((object, i): Found[] => {
        const subject: Record<string, string> = {
          me: "I",
          him: "he",
          us: "we",
          them: "they",
        };
        const prep = t[i - 1];
        if (!subject[object.low]) return [];
        if (
          !(prep?.tag === "prep" || prep?.tag === "to") ||
          prep.low === "than"
        )
          return [];
        const next = t[i + 1];
        if (next && !["p", "prep", "adv", "sub", "to"].includes(next.tag))
          return [];
        return [
          {
            at: i,
            wrong: subject[object.low],
            why: `전치사 ${prep.text}의 목적어이므로 목적격을 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "time-prep",
    point: "때를 나타내는 전치사",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((prep, i): Found[] => {
        const [a, b, c] = [t[i + 1], t[i + 2], t[i + 3]];
        const ends = (one?: Token) =>
          !one || ["p", "prep", "conj", "sub", "to", "adv"].includes(one.tag);
        const say = (wrong: string, kind: string, shown: string): Found[] => [
          {
            at: i,
            wrong: caseLike(prep.text, wrong),
            why: `${kind}(${shown}) 앞에는 전치사 ${josa(prep.low, "을/를")} 써야 한다.`,
          },
        ];
        if (!a) return [];
        if (prep.low === "on") {
          if (WEEKDAY.test(a.text)) return say("in", "요일", a.text);
          if (MONTH.test(a.text) && b && /^\d/.test(b.text))
            return say("in", "날짜", `${a.text} ${b.text}`);
        }
        if (prep.low === "in") {
          if (MONTH.test(a.text) && !(b && /^\d{1,2}$/.test(b.text)))
            return say("on", "달", a.text);
          if (/^(?:1\d{3}|20\d\d)$/.test(a.text) && ends(b))
            return say("on", "연도", a.text);
          if (
            a.low === "the" &&
            /^(?:morning|afternoon|evening)$/.test(b?.low ?? "") &&
            ends(c)
          )
            return say("at", "하루의 때", `the ${b.text}`);
        }
        if (prep.low === "at") {
          if (/^(?:night|noon|midnight)$/.test(a.low) && ends(b))
            return say("on", "때", a.text);
          if (
            (HOURS.has(a.low) || /^\d{1,2}(?::\d\d)?$/.test(a.text)) &&
            // At four, I had one finger up — 첫머리의 맨 수는 시각인지 알 수 없다
            (i > 0 || b?.text !== ",") &&
            (ends(b) || /^(?:o'clock|a\.?m|p\.?m)$/.test(b?.low ?? ""))
          )
            return say(
              "on",
              "시각",
              b?.text === ":" && c?.tag === "num"
                ? `${a.text}:${c.text}`
                : a.text,
            );
        }
        return [];
      }),
  },

  /* ───── 문장의 틀 ───── */
  {
    id: "dative",
    point: "수여동사의 어순",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((person, i): Found[] => {
        const verb = t[i - 1];
        const thing = t[i + 1];
        const to = GIVE_TO.has(verb?.base ?? "");
        if (verb?.tag !== "verb" || !(to || GIVE_FOR.has(verb.base ?? "")))
          return [];
        if (person.tag !== "obj" && person.low !== "you") return [];
        // told me the story — 사람 뒤에 물건이 바로 온다. made him a star 는 «그를 스타로»라 make 는 관사 a 를 피한다
        const noun =
          ["det", "poss", "num"].includes(thing?.tag ?? "") &&
          !/^(?:that|this|all|enough)$/.test(thing!.low);
        if (!noun || (verb.base === "make" && /^an?$/.test(thing!.low)))
          return [];
        // 물건에 꾸미는 말이 더 붙으면 showed to her the grass inside 처럼 물건을 뒤로 보낸 말도 맞는다
        let end = i + 1;
        while (["det", "poss", "num", "adj", "noun"].includes(t[end]?.tag))
          end++;
        if (t[end] && t[end].tag !== "p") return [];
        return [
          {
            at: i,
            // give to them a peaceful home — 물건이 길면 뒤로 보낸 말도 쓰인다
            loose: end - i - 1 > 2,
            wrong: `${to ? "to" : "for"} ${person.text}`,
            why: `동사 ${josa(verb.text, "은/는")} 「사람 + 물건」의 차례로 목적어 둘을 받으므로 사람 앞에 전치사를 쓰지 않는다.`,
          },
        ];
      }),
  },
  {
    id: "exclaim",
    point: "감탄문의 What과 How",
    topic: null,
    level: 2,
    find: (t, s) => {
      if (!/!\s*["”’]?$/.test(s)) return [];
      const [first, second, third] = t;
      const what =
        first?.low === "what" &&
        (/^an?$/.test(second?.low ?? "") ||
          (second?.tag === "adj" && third?.number === "pl"));
      const how =
        first?.low === "how" &&
        (ADJECTIVES.has(second?.low ?? "") || isAdverb(second?.low ?? "")) &&
        (third?.tag === "p" || isPronoun(third) || third?.tag === "name");
      if (!what && !how) return [];
      return [
        {
          at: 0,
          wrong: what ? "How" : "What",
          why: what
            ? "감탄하는 말 안에 명사가 있으므로 What으로 시작해야 한다."
            : `감탄하는 말이 명사 없이 ${second.text}뿐이므로 How로 시작해야 한다.`,
        },
      ];
    },
  },
  {
    id: "too-to",
    point: "too ~ to 구문",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((too, i): Found[] => {
        const word = t[i + 1];
        if (too.low !== "too" || t[i + 2]?.low !== "to") return [];
        if (!ADJECTIVES.has(word?.low ?? "") && !isAdverb(word?.low ?? ""))
          return [];
        if (!isVerb(t[i + 3], "base")) return [];
        return [
          {
            // too 를 so · very 로 바꾸면 «무척 ~하다»로도 읽힌다(so heavy to raise) — to부정사 쪽을 묻는다
            at: i + 2,
            to: i + 3,
            wrong: t[i + 3].text,
            why: `앞의 too ${josa(word!.text, "과/와")} 이어져 «너무 ~해서 …할 수 없다»는 뜻이므로 to부정사를 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "enough",
    point: "enough의 자리",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((enough, i): Found[] => {
        const word = t[i - 1];
        if (enough.low !== "enough" || !ADJECTIVES.has(word?.low ?? ""))
          return [];
        const be = t[skipBack(t, i - 2)];
        if (!(be?.tag === "be" || LINKING.has(be?.base ?? ""))) return [];
        return [
          {
            at: i - 1,
            to: i,
            wrong: `enough ${word.text}`,
            why: `enough가 형용사를 꾸밀 때는 형용사(${word.text}) 뒤에 와야 한다.`,
          },
        ];
      }),
  },
  {
    id: "if-present",
    point: "조건 · 때의 절에서 현재 시제",
    topic: null,
    level: 3,
    find: (t, s) => {
      const [first, subject] = t;
      if (!/^(?:if|when)$/.test(first?.low ?? "")) return [];
      const comma = t.findIndex(({ text: mark }) => mark === ",");
      if (
        comma < 0 ||
        !/\b(?:will|won['’]t|can)\b/i.test(s.slice(t[comma].end))
      )
        return [];
      const verb = t[2];
      const one = isSingular(subject?.low ?? "");
      if (!isPronoun(subject) || !isVerb(verb, one ? "s" : "base")) return [];
      if (verb.text === formsOf(verb.base!).past) return [];
      // if you will refer to … 는 «~해 주시겠다면»이라는 권유로도 읽힌다
      if (
        first.low === "if" &&
        subject.low === "you" &&
        !/^(?:want|need|like|love|know|have|see|hear|feel|understand|remember|forget|agree|lose|miss)$/.test(
          verb.base!,
        )
      )
        return [];
      return [
        {
          at: 2,
          wrong: `will ${verb.base}`,
          why: `${josa(first.text, "으로/로")} 시작해 ${first.low === "if" ? "조건을" : "때를"} 나타내는 절에서는 앞일도 현재 시제로 써야 한다.`,
        },
      ];
    },
  },

  /* ───── 비교 ───── */
  {
    id: "degree",
    point: "비교급의 꼴",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((word, i): Found[] => {
        const more = word.low === "more";
        const than = t
          .slice(i + 1, i + (more ? 4 : 2))
          .some(({ low }) => low === "than");
        if (!than) return [];
        if (more) {
          if (
            !ADJECTIVES.has(t[i + 1]?.low ?? "") &&
            !adjectiveOf(t[i + 1]?.low)
          )
            return [];
          return [
            {
              at: i,
              wrong: caseLike(word.text, "most"),
              why: "뒤에 than이 있어 둘을 견주므로 비교급을 써야 한다.",
            },
          ];
        }
        const irregular: Record<string, string> = {
          better: "good",
          worse: "bad",
        };
        const graded = gradedOf(word.low);
        const base =
          irregular[word.low] ?? (graded?.degree === "er" ? graded.base : null);
        const link = t[skipBack(t, i - 1)];
        // runs faster than 은 부사라 fast 로 되돌려도 뜻이 갈리지 않지만, better → good 은 자리가 달라진다
        if (!base || !(link?.tag === "be" || LINKING.has(link?.base ?? "")))
          return [];
        return [
          {
            at: i,
            wrong: base,
            why: "뒤에 than이 있어 둘을 견주므로 비교급을 써야 한다.",
          },
        ];
      }),
  },
  {
    id: "superlative",
    point: "최상급의 꼴",
    topic: null,
    level: 2,
    find: (t, s) =>
      t.flatMap((word, i): Found[] => {
        if (t[i - 1]?.low !== "the") return [];
        const rest = s.slice(word.end);
        // 견주는 무리가 드러나야 비교급이 분명히 틀린다. 둘 가운데 하나면 비교급도 맞다
        const group =
          /^[^,.;]*?\b(?:in (?:the|our|my|his|her|their|[A-Z]\w*)|of (?:all|the|our)|ever)\b/.exec(
            rest,
          );
        if (!group || /\b(?:two|both|twins)\b/i.test(rest)) return [];
        const most = word.low === "most" && ADJECTIVES.has(t[i + 1]?.low ?? "");
        const est =
          gradedOf(word.low)?.degree === "est" ||
          /^(?:best|worst)$/.test(word.low);
        if (!most && !est) return [];
        return [
          {
            at: i,
            wrong: most ? "more" : comparativeOf(word.low),
            why: "여럿 가운데 으뜸을 말하므로 the와 함께 최상급을 써야 한다.",
          },
        ];
      }),
  },

  /* ───── 중3 ───── */
  {
    id: "who-which",
    point: "관계대명사 who와 which의 구별",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((wh, i): Found[] => {
        const head = t[i - 1];
        const verb = t[skipAdverbs(t, i + 1)];
        if (!/^(?:who|which)$/.test(wh.low) || head?.tag !== "noun") return [];
        if (!verb || !["verb", "be", "have", "modal", "do"].includes(verb.tag))
          return [];
        const person = PERSON.has(head.low);
        if (person !== (wh.low === "who")) return [];
        return [
          {
            at: i,
            wrong: person ? "which" : "who",
            why: `꾸밈을 받는 말(${head.text})이 ${person ? "사람이므로" : "사람이 아니므로"} 관계대명사는 ${josa(wh.low, "을/를")} 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "indirect",
    point: "간접의문문의 어순",
    topic: null,
    level: 3,
    find: (t) =>
      t.flatMap((wh, i): Found[] => {
        if (!/^(?:where|what|why|how|who)$/.test(wh.low) || i === 0) return [];
        const asks =
          ASKING.has(t[i - 1]?.base ?? "") ||
          (t[i - 1]?.tag === "obj" && ASKING.has(t[i - 2]?.base ?? ""));
        const [subject, verb] = [t[i + 1], t[i + 2]];
        if (!asks || !isPronoun(subject) || !verb) return [];
        const be = verb.tag === "be" && !!flips[verb.low];
        const one = isSingular(subject.low);
        const past = isVerb(verb, "past");
        if (!be && !past && !isVerb(verb, one ? "s" : "base")) return [];
        const helper = past ? "did" : one ? "does" : "do";
        return [
          {
            at: i + 1,
            to: i + 2,
            wrong: be
              ? `${verb.text} ${subject.text}`
              : `${helper} ${subject.text} ${verb.base}`,
            why: `${josa(wh.text, "이/가")} 이끄는 절이 다른 동사(${ASKING.has(t[i - 1]?.base ?? "") ? t[i - 1].text : t[i - 2].text})의 목적어이므로 「의문사 + 주어 + 동사」의 차례로 써야 한다.`,
          },
        ];
      }),
  },
  {
    id: "since-for",
    point: "완료형의 since와 for",
    topic: null,
    level: 2,
    find: (t) =>
      t.flatMap((word, i): Found[] => {
        const perfect = t
          .slice(0, i)
          .some(
            (have, at) =>
              have.tag === "have" &&
              t.slice(at + 1, at + 4).some(({ form }) => form === "pp"),
          );
        if (!perfect) return [];
        if (
          word.low === "for" &&
          DURATION.test(t[i + 2]?.low ?? "") &&
          (t[i + 1].tag === "num" || /^(?:many|several)$/.test(t[i + 1].low))
        )
          return [
            {
              at: i,
              wrong: "since",
              why: `이어진 기간(${t[i + 1].text} ${t[i + 2].text})을 나타내므로 since가 아니라 for를 써야 한다.`,
            },
          ];
        if (
          word.low === "since" &&
          (/^(?:1\d{3}|20\d\d)$/.test(t[i + 1]?.text ?? "") ||
            /^(?:last|yesterday)$/.test(t[i + 1]?.low ?? "") ||
            MONTH.test(t[i + 1]?.text ?? ""))
        )
          return [
            {
              at: i,
              wrong: "for",
              why: `시작한 때(${t[i + 1].text})를 나타내므로 for가 아니라 since를 써야 한다.`,
            },
          ];
        return [];
      }),
  },
];

/** 중학교 글에 대어 보는 규칙 모두 */
export const EVERY_RULE: readonly Rule[] = [...RULES, ...MIDDLE_RULES];

/** 부사 · not 을 왼쪽으로 건너뛴 자리 */
function skipBack(t: Token[], i: number): number {
  let at = i;
  while (t[at]?.tag === "adv" || t[at]?.tag === "not") at--;
  return at;
}
