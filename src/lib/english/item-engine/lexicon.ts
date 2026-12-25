/**
 * 문항 엔진의 사전 — 낱말의 품사 · 동사의 다섯 꼴 · 명사의 수 · 형용사와 부사의 짝.
 * 품사표는 `data/lexicon.json`(The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies ·
 * `scripts/english-item-engine/build-lexicon.ts`), 굴절은 규칙과 여기 적은 불규칙표로 만든다.
 */
import lists from "./data/lexicon.json";

export type VerbForm = "base" | "s" | "ing" | "past" | "pp";
export type Forms = Record<VerbForm, string>;

const split = (text: string) => text.trim().split(/\s+/);
/** 낱말표에 명사로도 올라 있지만 명사로 쓰지 않는 말 */
const NEVER_NOUN = new Set(
  split("downsize endanger generate offend proclaim shoplift"),
);
export const NOUNS = new Set(
  split(lists.n).filter((word) => !NEVER_NOUN.has(word)),
);
/** 낱말표에 동사로 올라 있지 않지만 글에 동사로 나오는 말 */
const MORE_VERBS = split("favor undermine");
export const VERBS = new Set([...split(lists.v), ...MORE_VERBS]);
export const ADJECTIVES = new Set(split(lists.a));
export const ADVERBS = new Set(split(lists.r));

/** 원형 과거 과거분사 — 규칙으로 안 되는 것만 */
const IRREGULAR = `
arise arose arisen/awake awoke awoken/bear bore borne/beat beat beaten/become became become/begin began begun/bend bent bent
bet bet bet/bind bound bound/bite bit bitten/bleed bled bled/blow blew blown/break broke broken/breed bred bred/bring brought brought
broadcast broadcast broadcast/build built built/burst burst burst/buy bought bought/catch caught caught/choose chose chosen
cling clung clung/come came come/cost cost cost/creep crept crept/cut cut cut/deal dealt dealt/dig dug dug/do did done/draw drew drawn
drink drank drunk/drive drove driven/eat ate eaten/fall fell fallen/feed fed fed/feel felt felt/fight fought fought/find found found
flee fled fled/fling flung flung/fly flew flown/forbid forbade forbidden/forget forgot forgotten/forgive forgave forgiven
freeze froze frozen/get got got/give gave given/go went gone/grind ground ground/grow grew grown/hang hung hung/have had had
hear heard heard/overhear overheard overheard/hide hid hidden/hit hit hit/hold held held/hurt hurt hurt/keep kept kept/kneel knelt knelt/know knew known/lay laid laid
lead led led/leave left left/lend lent lent/let let let/lie lay lain/light lit lit/lose lost lost/make made made/mean meant meant
meet met met/mistake mistook mistaken/pay paid paid/put put put/quit quit quit/read read read/rebuild rebuilt rebuilt/ride rode ridden
ring rang rung/rise rose risen/run ran run/say said said/see saw seen/seek sought sought/sell sold sold/send sent sent/set set set
shake shook shaken/shed shed shed/shine shone shone/shoot shot shot/show showed shown/shrink shrank shrunk/shut shut shut/sing sang sung
sink sank sunk/sit sat sat/sleep slept slept/slide slid slid/speak spoke spoken/spend spent spent/spin spun spun/split split split
spread spread spread/spring sprang sprung/stand stood stood/steal stole stolen/stick stuck stuck/sting stung stung/strike struck struck
swear swore sworn/sweep swept swept/swim swam swum/swing swung swung/take took taken/teach taught taught/tear tore torn/tell told told
think thought thought/throw threw thrown/understand understood understood/undo undid undone/upset upset upset/wake woke woken
wear wore worn/weave wove woven/weep wept wept/win won won/wind wound wound/withdraw withdrew withdrawn/write wrote written
overcome overcame overcome/oversee oversaw overseen/undergo underwent undergone/undertake undertook undertaken/foresee foresaw foreseen
sew sewed sewn/sow sowed sown/swell swelled swollen/prove proved proven`;
const irregular = new Map(
  IRREGULAR.trim()
    .split(/[/\n]/)
    .map((row) => split(row))
    .map(([base, past, pp]) => [base, [past, pp] as const]),
);
/** 끝 소리마디에 힘이 실려 끝 글자를 겹치는 두 마디 이상의 동사 */
const DOUBLED = new Set(
  split(
    "admit begin commit compel control equip excel expel forbid forget occur omit patrol permit prefer propel rebel refer regret submit transfer transmit upset",
  ),
);
const vowelGroups = (word: string) => word.match(/[aeiouy]+/g)?.length ?? 0;
const doubles = (base: string) =>
  DOUBLED.has(base) ||
  (vowelGroups(base) === 1 && /[^aeiou][aeiou][bdgklmnprtvz]$/.test(base)) ||
  /^(?:quit|quiz)$/.test(base);
const sibilant = /(?:s|x|z|ch|sh)$/;
const plus = (base: string, tail: "ed" | "ing") => {
  if (/ie$/.test(base) && tail === "ing") return `${base.slice(0, -2)}ying`;
  if (/(?:ee|oe|ye)$/.test(base))
    return tail === "ing" ? `${base}ing` : `${base}d`;
  if (/e$/.test(base) && base !== "be") return `${base.slice(0, -1)}${tail}`;
  if (tail === "ed" && /[^aeiou]y$/.test(base))
    return `${base.slice(0, -1)}ied`;
  return doubles(base) ? `${base}${base.at(-1)}${tail}` : `${base}${tail}`;
};
export const withS = (base: string) =>
  base === "have"
    ? "has"
    : /[^aeiou]y$/.test(base)
      ? `${base.slice(0, -1)}ies`
      : sibilant.test(base) || /^(?:go|do|undergo|undo|echo)$/.test(base)
        ? `${base}es`
        : `${base}s`;

export function formsOf(base: string): Forms {
  const [past, pp] = irregular.get(base) ?? [
    plus(base, "ed"),
    plus(base, "ed"),
  ];
  return { base, s: withS(base), ing: plus(base, "ing"), past, pp };
}

export interface VerbReading {
  base: string;
  forms: Set<VerbForm>;
}
const verbIndex = new Map<string, VerbReading[]>();
for (const base of new Set([...VERBS, ...irregular.keys()])) {
  if (base === "be") continue;
  const forms = formsOf(base);
  for (const form of Object.keys(forms) as VerbForm[]) {
    const word = forms[form];
    const readings = verbIndex.get(word) ?? [];
    const own = readings.find((one) => one.base === base);
    if (own) own.forms.add(form);
    else readings.push({ base, forms: new Set([form]) });
    verbIndex.set(word, readings);
  }
}
/** 그 꼴로 읽을 수 있는 동사 — 자주 쓰는 원형이 먼저 오게 하지 않는다(부르는 쪽이 꼴로 거른다) */
export const verbReadings = (word: string): VerbReading[] =>
  verbIndex.get(word.toLowerCase()) ?? [];
export const verbIn = (word: string, form: VerbForm): string | null =>
  verbReadings(word).find(({ forms }) => forms.has(form))?.base ?? null;
/** 과거분사로만 쓰는 꼴인가(과거형과 글자가 다르다) */
export const isPurePp = (word: string) =>
  verbReadings(word).some(
    ({ forms }) => forms.has("pp") && !forms.has("past") && !forms.has("base"),
  );

/* ───────────── 명사 ───────────── */

const PLURALS: Record<string, string> = {
  man: "men",
  woman: "women",
  child: "children",
  person: "people",
  foot: "feet",
  tooth: "teeth",
  mouse: "mice",
  goose: "geese",
  life: "lives",
  wife: "wives",
  knife: "knives",
  leaf: "leaves",
  loaf: "loaves",
  shelf: "shelves",
  half: "halves",
  thief: "thieves",
  wolf: "wolves",
  self: "selves",
  hero: "heroes",
  potato: "potatoes",
  tomato: "tomatoes",
  echo: "echoes",
  crisis: "crises",
  analysis: "analyses",
  basis: "bases",
  phenomenon: "phenomena",
  criterion: "criteria",
  medium: "media",
  stimulus: "stimuli",
};
/** 단수와 복수가 같은 꼴 — 수를 묻는 문항에 쓰지 않는다 */
export const SAME_NUMBER = new Set(
  split(
    "species series means sheep deer fish aircraft headquarters staff police cattle data crew team company club committee council government firm band union family audience group class crowd majority minority rest half percent percentage public media couple variety range lot number pair",
  ),
);
/** 사람의 무리 — 무리가 하는 일을 말할 때 영국 영어는 복수 동사를 쓴다(The town were choosing …) */
export const GROUPS = new Set(
  split(
    "corporation town village city school army navy choir orchestra jury panel board squad herd flock gang party household neighborhood",
  ),
);
/** 앞의 -ing 와 한 이름이 되는 말 — voting day · washing machine */
export const ING_HEADS = new Set(
  split(
    "day time hour season room pool class lesson machine trip game contest club place area center card list bag board process system method style speed habit plan schedule record pan gown suit shoe boot stick ground spot station line",
  ),
);
/** 셀 수 없는 명사 — many · few 와 견주는 데 쓴다 */
export const MASS = new Set(
  split(
    "advice air anger art attention behavior bread care coffee courage damage dirt effort electricity energy equipment evidence experience freedom fun furniture garbage happiness health heat help homework information ice interest knowledge labor light luck machinery mail meat milk money music news noise paper patience peace pollution power pressure progress rain research respect rice salt sand skill sleep snow soil space strength stress sugar support tea time traffic training trash trust truth violence water wealth weather wisdom wood work",
  ),
);
export const pluralOf = (noun: string) =>
  PLURALS[noun] ??
  (/[^aeiou]y$/.test(noun)
    ? `${noun.slice(0, -1)}ies`
    : sibilant.test(noun)
      ? `${noun}es`
      : `${noun}s`);
/** 단수형은 수를 묻지 않아도 복수형은 분명한 복수인 무리 — into groups · some families */
const PLURAL_GROUPS = split(
  "team company club committee council government firm band union family audience group class crowd couple pair",
);
const pluralIndex = new Map<string, string>();
for (const noun of NOUNS)
  if (!SAME_NUMBER.has(noun)) pluralIndex.set(pluralOf(noun), noun);
for (const noun of PLURAL_GROUPS) pluralIndex.set(pluralOf(noun), noun);
export type Number_ = "sg" | "pl";
export interface NounReading {
  base: string;
  number: Number_ | "same";
}
export function nounReading(word: string): NounReading | null {
  const lower = word.toLowerCase();
  if (SAME_NUMBER.has(lower)) return { base: lower, number: "same" };
  const base = pluralIndex.get(lower);
  if (base) return { base, number: "pl" };
  if (NOUNS.has(lower)) return { base: lower, number: "sg" };
  // man+ages · gene+rates — 아는 동사의 꼴은 겹낱말로 짐작하지 않는다
  if (verbIndex.has(lower) && !/ing$/.test(lower)) return null;
  // «classmates» · «caregivers» 처럼 목록에 없는 낱말은 뒤쪽이 아는 명사일 때만
  for (let at = 3; at <= lower.length - 3; at++) {
    const tail = lower.slice(at);
    const head = lower.slice(0, at);
    if (!NOUNS.has(head) && !ADJECTIVES.has(head)) continue;
    if (SAME_NUMBER.has(tail)) return null;
    if (pluralIndex.has(tail)) return { base: lower, number: "pl" };
    if (NOUNS.has(tail)) return { base: lower, number: "sg" };
  }
  return null;
}

/* ───────────── 형용사 · 부사 ───────────── */

const ADVERB_OF: Record<string, string> = {
  good: "well",
  true: "truly",
  whole: "wholly",
  due: "duly",
  full: "fully",
  public: "publicly",
};
/** 부사 꼴이 다른 뜻이거나, 형용사 꼴 그대로 부사로도 쓰는 말 — 형용사와 부사를 가르는 문항에 쓰지 않는다 */
const EITHER = new Set(
  split(
    "fast hard late early high low deep near close right wrong straight wide long short free just most pretty daily weekly monthly yearly likely friendly lovely lonely elderly silly ugly lively only cheap loud quick slow direct tight clear fine even still first last next light flat sharp clean sure afraid alive alike alone asleep awake aware ashamed able worth bare due available present",
  ),
);
export function adverbOf(adjective: string): string | null {
  const word = adjective.toLowerCase();
  if (!ADJECTIVES.has(word) || EITHER.has(word)) return null;
  if (ADVERB_OF[word]) return ADVERB_OF[word];
  const made = /[^aeiou]le$/.test(word)
    ? `${word.slice(0, -1)}y`
    : /ic$/.test(word)
      ? `${word}ally`
      : /[^aeiou]y$/.test(word)
        ? `${word.slice(0, -1)}ily`
        : `${word}ly`;
  return ADVERBS.has(made) ||
    /(?:al|ful|ous|ive|able|ible|ent|ant|ic|less|ate|ar|id)$/.test(word)
    ? made
    : null;
}
/** 비교급 · 최상급의 원급 — bigger → big · easiest → easy. 아니면 null */
export function gradedOf(
  word: string,
): { base: string; degree: "er" | "est" } | null {
  const match = /^(.+?)(er|est)$/.exec(word.toLowerCase());
  if (!match) return null;
  const [, stem, degree] = match;
  const base = [
    stem,
    `${stem}e`,
    /i$/.test(stem) ? `${stem.slice(0, -1)}y` : "",
    /(.)\1$/.test(stem) ? stem.slice(0, -1) : "",
  ].find((one) => ADJECTIVES.has(one));
  return base ? { base, degree: degree as "er" | "est" } : null;
}
const adjectiveIndex = new Map<string, string>();
for (const adjective of ADJECTIVES) {
  const adverb = adverbOf(adjective);
  if (adverb) adjectiveIndex.set(adverb, adjective);
}
/** 부사의 형용사 꼴. hardly · nearly 처럼 뜻이 달라지는 것은 null */
export const adjectiveOf = (adverb: string): string | null =>
  adjectiveIndex.get(adverb.toLowerCase()) ?? null;
export const isAdverb = (word: string) =>
  ADVERBS.has(word.toLowerCase()) || adjectiveIndex.has(word.toLowerCase());

/** 뒤 자음을 영국에서는 겹쳐 쓰고 미국에서는 하나만 쓰는 동사 — controlled · compelled 는 두 나라가 같다 */
const ONE_L =
  "cancel|travel|label|model|signal|level|fuel|counsel|marvel|quarrel|channel|total|dial|equal|rival";
/** 같은 낱말의 다른 철자 — organizing ↔ organising · canceled ↔ cancelled. 학생이 그렇게 써도 맞다 */
export function otherSpellings(words: string): string[] {
  const other = words
    .replace(
      /\b([a-z]{3,})iz(e|es|ed|ing)\b/gi,
      (whole, stem: string, end: string) =>
        // size · capsize 는 어느 나라에서나 z 다
        /(?:downs|res|ups|caps|outs)$/i.test(stem) ? whole : `${stem}is${end}`,
    )
    .replace(
      new RegExp(`\\b(${ONE_L})(l?)(ed|ing)\\b`, "gi"),
      (_, stem: string, l: string, end: string) =>
        `${stem}${l ? "" : "l"}${end}`,
    )
    // honor ↔ honour
    .replace(
      /\b(hon|col|fav|lab|behavi|neighb|harb|rum|flav)or(s|ed|ing|ful|able)?\b/gi,
      "$1our$2",
    );
  return other === words ? [] : [other];
}
