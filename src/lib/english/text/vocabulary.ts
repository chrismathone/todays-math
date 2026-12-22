/**
 * 낱말의 학교급 — 2022 개정 영어과 교육과정 [별표 3] 기본 어휘 목록의 대표형으로 되돌려 찾는다. 목록은 «단어군의 대표형»이라 굴절형
 * (-s · -ed · -ing …)과 흔한 파생 접사는 대표형의 등급을 따른다. 목록 자체는 부르는 쪽이 준다(`basicWords.ts` · 변형본 도구의 PDF).
 */
/** 초등 권장(E) · 중고 공통 권장(M) · 그 밖(H) */
export type KrLevel = "E" | "M" | "H";

const IRREGULAR: Record<string, string> = {
  born: "bear",
  drew: "draw",
  drawn: "draw",
  grew: "grow",
  grown: "grow",
  threw: "throw",
  thrown: "throw",
  flew: "fly",
  flown: "fly",
  blew: "blow",
  blown: "blow",
  shown: "show",
  wore: "wear",
  worn: "wear",
  tore: "tear",
  torn: "tear",
  swore: "swear",
  sworn: "swear",
  stole: "steal",
  stolen: "steal",
  spoke: "speak",
  spoken: "speak",
  froze: "freeze",
  frozen: "freeze",
  swam: "swim",
  swum: "swim",
  sang: "sing",
  sung: "sing",
  rang: "ring",
  rung: "ring",
  drank: "drink",
  drunk: "drink",
  sank: "sink",
  sunk: "sink",
  shrank: "shrink",
  shrunk: "shrink",
  sprang: "spring",
  sprung: "spring",
  shook: "shake",
  shaken: "shake",
  hid: "hide",
  hidden: "hide",
  bit: "bite",
  bitten: "bite",
  beaten: "beat",
  became: "become",
  overcame: "overcome",
  laid: "lay",
  lain: "lie",
  led: "lead",
  lent: "lend",
  meant: "mean",
  rose: "rise",
  risen: "rise",
  arose: "arise",
  arisen: "arise",
  shot: "shoot",
  struck: "strike",
  swept: "sweep",
  wept: "weep",
  crept: "creep",
  swung: "swing",
  won: "win",
  bent: "bend",
  bound: "bind",
  dealt: "deal",
  dug: "dig",
  fed: "feed",
  fought: "fight",
  fled: "flee",
  lit: "light",
  sought: "seek",
  shone: "shine",
  slid: "slide",
  spun: "spin",
  stuck: "stick",
  stung: "sting",
  knelt: "kneel",
  leapt: "leap",
  burnt: "burn",
  learnt: "learn",
  dreamt: "dream",
  spelt: "spell",
  spilt: "spill",
  smelt: "smell",
  proven: "prove",
  sewn: "sew",
  sown: "sow",
  mistook: "mistake",
  mistaken: "mistake",
  lives: "life",
  wives: "wife",
  knives: "knife",
  leaves: "leaf",
  loaves: "loaf",
  shelves: "shelf",
  halves: "half",
  thieves: "thief",
  wolves: "wolf",
  geese: "goose",
  oxen: "ox",
  dice: "die",
  farther: "far",
  further: "far",
  farthest: "far",
  furthest: "far",
  elder: "old",
  eldest: "old",
  dying: "die",
  lying: "lie",
  tying: "tie",
  was: "be",
  were: "be",
  is: "be",
  are: "be",
  am: "be",
  been: "be",
  being: "be",
  went: "go",
  gone: "go",
  did: "do",
  done: "do",
  does: "do",
  had: "have",
  has: "have",
  made: "make",
  took: "take",
  taken: "take",
  came: "come",
  saw: "see",
  seen: "see",
  got: "get",
  gotten: "get",
  gave: "give",
  given: "give",
  found: "find",
  left: "leave",
  held: "hold",
  felt: "feel",
  kept: "keep",
  told: "tell",
  said: "say",
  thought: "think",
  bought: "buy",
  brought: "bring",
  ate: "eat",
  eaten: "eat",
  wrote: "write",
  written: "write",
  ran: "run",
  sat: "sit",
  stood: "stand",
  heard: "hear",
  knew: "know",
  known: "know",
  met: "meet",
  paid: "pay",
  sold: "sell",
  sent: "send",
  spent: "spend",
  lost: "lose",
  forgot: "forget",
  forgotten: "forget",
  broke: "break",
  broken: "break",
  chose: "choose",
  chosen: "choose",
  began: "begin",
  begun: "begin",
  fell: "fall",
  fallen: "fall",
  drove: "drive",
  driven: "drive",
  rode: "ride",
  ridden: "ride",
  woke: "wake",
  slept: "sleep",
  built: "build",
  caught: "catch",
  taught: "teach",
  hung: "hang",
  understood: "understand",
  children: "child",
  men: "man",
  women: "woman",
  feet: "foot",
  teeth: "tooth",
  mice: "mouse",
  people: "person",
  better: "good",
  best: "good",
  worse: "bad",
  worst: "bad",
  i: "i",
  me: "i",
  my: "i",
  mine: "i",
  us: "we",
  our: "we",
  him: "he",
  his: "he",
  her: "she",
  them: "they",
  their: "they",
  myself: "i",
  your: "you",
  yours: "you",
  yourself: "you",
  yourselves: "you",
  these: "this",
  those: "that",
  more: "many",
  most: "many",
  less: "little",
  ourselves: "we",
  themselves: "they",
  herself: "she",
  himself: "he",
  itself: "it",
  hers: "she",
  theirs: "they",
  ours: "we",
};

/** 굴절 · 파생 규칙 한 번(낱말 하나 → 후보들). */
function stems(word: string): string[] {
  const out: string[] = [];
  const push = (value: string) => {
    if (value.length >= 2 && !out.includes(value)) out.push(value);
  };
  if (IRREGULAR[word]) push(IRREGULAR[word]);
  if (word.endsWith("ies")) push(`${word.slice(0, -3)}y`);
  if (word.endsWith("es")) push(word.slice(0, -2));
  if (word.endsWith("s") && !word.endsWith("ss")) push(word.slice(0, -1));
  if (word.endsWith("ied")) push(`${word.slice(0, -3)}y`);
  if (word.endsWith("ed")) {
    push(word.slice(0, -2));
    push(word.slice(0, -1));
    if (/(.)\1ed$/.test(word)) push(word.slice(0, -3));
  }
  if (word.endsWith("ing")) {
    push(word.slice(0, -3));
    push(`${word.slice(0, -3)}e`);
    if (/(.)\1ing$/.test(word)) push(word.slice(0, -4));
  }
  if (word.endsWith("er")) {
    push(word.slice(0, -2));
    push(word.slice(0, -1));
    if (/(.)\1er$/.test(word)) push(word.slice(0, -3));
  }
  if (word.endsWith("ier")) push(`${word.slice(0, -3)}y`);
  if (word.endsWith("iest")) push(`${word.slice(0, -4)}y`);
  if (word.endsWith("est")) {
    push(word.slice(0, -3));
    push(word.slice(0, -2));
    if (/(.)\1est$/.test(word)) push(word.slice(0, -4));
  }
  if (word.endsWith("ily")) push(`${word.slice(0, -3)}y`);
  if (word.endsWith("ly")) push(word.slice(0, -2));
  // 파생 접사(목록 지침 4 — 36개 가운데 자주 나오는 것): -y · -ful · -less · -ness · -ment · -ion …
  if (word.endsWith("y") && word.length > 3) {
    push(word.slice(0, -1));
    if (/(.)\1y$/.test(word)) push(word.slice(0, -2));
  }
  for (const suffix of [
    "ful",
    "less",
    "ness",
    "ment",
    "ation",
    "ion",
    "ist",
    "or",
    "ous",
    "able",
    "al",
    "ish",
    "ship",
    "ive",
  ])
    if (word.endsWith(suffix) && word.length > suffix.length + 2) {
      push(word.slice(0, -suffix.length));
      push(`${word.slice(0, -suffix.length)}e`);
    }
  for (const prefix of ["un", "re", "dis", "mis"])
    if (word.startsWith(prefix) && word.length > prefix.length + 3)
      push(word.slice(prefix.length));
  return out;
}

/** 굴절형 → 대표형 후보(차례대로 찾아본다). 규칙을 두 번까지 겹쳐 쓴다(«teachers» → teacher → teach). */
/**
 * 인칭 대명사의 격 · 소유 꼴 → 목록의 표제어(I · you · he …). 목록은 주격만 싣는다 —
 * 이 표가 없으면 «my» · «me» 가 «목록 밖»으로 세져 한 문항(50~80낱말)의 비율이 몇 %p 씩 흔들린다(2026-12-10).
 */
const PRONOUN_BASE: Record<string, string> = {
  me: "i",
  my: "i",
  mine: "i",
  myself: "i",
  your: "you",
  yours: "you",
  yourself: "you",
  yourselves: "you",
  him: "he",
  his: "he",
  himself: "he",
  her: "she",
  hers: "she",
  herself: "she",
  us: "we",
  our: "we",
  ours: "we",
  ourselves: "we",
  them: "they",
  their: "they",
  theirs: "they",
  themselves: "they",
  its: "it",
  itself: "it",
};

export function lemmaCandidates(token: string): string[] {
  const pronoun = PRONOUN_BASE[token.toLowerCase()];
  if (pronoun) return [token.toLowerCase(), pronoun];
  const lower = token.toLowerCase();
  const word =
    lower === "can't"
      ? "can"
      : lower === "won't"
        ? "will"
        : lower === "shan't"
          ? "shall"
          : lower.replace(/'(s|re|ve|ll|d|m)$/, "").replace(/n't$/, "");
  const out = [word];
  for (const first of stems(word)) {
    if (!out.includes(first)) out.push(first);
    for (const second of stems(first))
      if (!out.includes(second)) out.push(second);
  }
  return out;
}

/**
 * 목록 지침 5 — 세지 않는 낱말: 감탄사 · 호칭 · 단위 · 약어 · 요일 · 달 · 수(기수 · 서수).
 * 고유 이름은 부르는 쪽이 따로 넘긴다(`exclude`).
 */
export const KR_NOT_COUNTED = new Set([
  "oh",
  "ah",
  "aha",
  "wow",
  "hmm",
  "umm",
  "um",
  "uh",
  "oops",
  "ouch",
  "hey",
  "yay",
  "ugh",
  "shh",
  "whoa",
  "mr",
  "ms",
  "mrs",
  "sir",
  "madam",
  "ma'am",
  "dr",
  "dollar",
  "dollars",
  "cent",
  "cents",
  "won",
  "euro",
  "euros",
  "meter",
  "meters",
  "kilometer",
  "kilometers",
  "km",
  "gram",
  "grams",
  "kilogram",
  "kilograms",
  "liter",
  "liters",
  "mile",
  "miles",
  "percent",
  "pound",
  "pounds",
  "minute",
  "minutes",
  "pm",
  "tv",
  "cd",
  "dvd",
  "ai",
  "sns",
  "ok",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
  "hundred",
  "thousand",
  "million",
  "billion",
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "half",
]);

export type KrBand = KrLevel | "off";

const RANK: Record<KrBand, number> = { E: 0, M: 1, H: 2, off: 3 };

function directBand(token: string, list: Map<string, KrLevel>): KrBand {
  for (const candidate of lemmaCandidates(token)) {
    const level = list.get(candidate);
    if (level) return level;
  }
  return "off";
}

/**
 * 낱말의 학교급. 목록에 없으면 붙은 합성어(«classroom» = class + room)로 나눠
 * 두 쪽이 다 목록에 있을 때 둘 가운데 높은 등급을 준다.
 */
export function krBand(token: string, list: Map<string, KrLevel>): KrBand {
  const direct = directBand(token, list);
  if (direct !== "off") return direct;
  const word = token.toLowerCase();
  let best: KrBand = "off";
  for (let i = 3; i <= word.length - 3; i++) {
    const left = directBand(word.slice(0, i), list);
    const right = directBand(word.slice(i), list);
    if (left === "off" || right === "off") continue;
    const band = RANK[left] >= RANK[right] ? left : right;
    if (best === "off" || RANK[band] < RANK[best]) best = band;
  }
  return best;
}
