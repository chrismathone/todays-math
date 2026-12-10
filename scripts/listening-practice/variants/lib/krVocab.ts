/**
 * 2022 개정 영어과 교육과정 [별표 3] 기본 어휘 목록(3,000) — 학교급 어휘 등급.
 *   `*`  800  초등학교 권장(E)
 *   `**` 1,200 중학교 · 고등학교 공통과목 권장(M)
 *   표 없음 1,000 그 외 과목(H)
 * 출처: 교육부(2022). 영어과 교육과정. 교육부 고시 제2022-33호 [별책 14]. pp. 254-290
 * (경기도교육청 검정 자료 PDF 에 실린 목록을 `pdftotext -layout` 으로 읽는다 — 고시 본문이라 저작권 제약 없음).
 *
 * 목록은 «단어군의 대표형»이다 — 굴절형(-s · -ed · -ing …)은 대표형으로 되돌려 찾는다.
 * 괄호 속 파생어(«able** (disabled)»)는 앞 대표형의 등급을 따른다.
 */
export type KrLevel = "E" | "M" | "H";

const HEAD = /([a-z][a-z'-]*)(\*{0,2})/g;

/** 목록 구간의 글(머리 «기본 어휘 목록» ~ «II. 기본 어휘 관련 지침 개정 내용») → 낱말 → 등급. */
export function parseKrVocabList(text: string): Map<string, KrLevel> {
  const start = text.indexOf("기본 어휘 목록\n");
  const end = text.indexOf("II. 기본 어휘 관련 지침 개정 내용");
  const body = text.slice(
    start >= 0 ? start : 0,
    end > start ? end : text.length,
  );
  const levels = new Map<string, KrLevel>();
  const levelOf = (marks: string): KrLevel =>
    marks === "**" ? "M" : marks === "*" ? "E" : "H";
  for (const line of body.split(/\r?\n/)) {
    if (/[가-힣]/.test(line) || /^\s*-\s*\d+\s*-\s*$/.test(line)) continue;
    // 칸(두 칸 이상 빈칸)마다 «대표형[표] (파생어, …)» 하나.
    for (const cell of line.split(/\s{2,}/)) {
      const trimmed = cell.trim();
      if (!trimmed || /^[A-Z]$/.test(trimmed)) continue;
      const derived = /\(([^)]*)\)/.exec(trimmed);
      // «I*» 처럼 대문자로 실린 대표형도 있다 — 소문자로 읽는다(한 글자 머리 «A» 는 위에서 걸렀다).
      const head = trimmed
        .replace(/\([^)]*\)?/g, " ")
        .replace(/\)/g, " ")
        .toLowerCase();
      let headLevel: KrLevel | null = null;
      for (const match of head.matchAll(HEAD)) {
        const level = levelOf(match[2]);
        headLevel ??= level;
        if (!levels.has(match[1])) levels.set(match[1], level);
      }
      if (derived)
        for (const word of derived[1]
          .split(/[,/]/)
          .map((w) => w.trim().toLowerCase()))
          if (/^[a-z][a-z'-]*$/.test(word) && !levels.has(word))
            levels.set(word, headLevel ?? "H");
    }
  }
  return levels;
}

const IRREGULAR: Record<string, string> = {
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

/** 이름 · 수를 뺀 낱말의 학교급 분포. `beyondElementary` = 초등 800 밖 비율. */
export function krProfile(
  tokens: string[],
  list: Map<string, KrLevel>,
  exclude: Set<string>,
) {
  const counts: Record<KrBand, number> = { E: 0, M: 0, H: 0, off: 0 };
  let counted = 0;
  for (const token of tokens) {
    if (/^\d/.test(token) || exclude.has(token) || KR_NOT_COUNTED.has(token))
      continue;
    counts[krBand(token, list)]++;
    counted++;
  }
  const share = (n: number) => (counted ? n / counted : 0);
  return {
    counted,
    counts,
    beyondElementary: share(counts.M + counts.H + counts.off),
    beyondMiddle: share(counts.H + counts.off),
  };
}
