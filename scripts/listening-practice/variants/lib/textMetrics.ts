/**
 * 결정적 글 수치 — 영어 낱말 · 4-gram 겹침 · 낱말 오류율(WER) · 어휘 등급.
 * 같은 입력이면 늘 같은 값이다(무작위 · 날짜 · 네트워크 없음).
 */

/** 낱말 꼴을 맞춘다 — 소문자 · 굽은 따옴표 → 곧은 따옴표 · 수의 쉼표 제거 · «p.m.» → «pm». */
export function normalizeEnglish(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\b([ap])\.\s?m\./g, "$1m")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .replace(/\$(\d+(?:\.\d+)?)/g, "$1 dollars")
      // 전사기는 «25 percent» 를 «25%» 로 적는다(갈래 셋이 겪음) — 같은 낱말로.
      .replace(/(\d)\s*%/g, "$1 percent")
      .replace(/\bper\s+cent\b/g, "percent")
  );
}

/** 영어 낱말(수 포함). 아포스트로피 축약은 한 낱말(«don't»). 시각 «1:40» 은 «1 40». */
export function englishTokens(text: string): string[] {
  const normalized = normalizeEnglish(text).replace(/(\d):(\d)/g, "$1 $2");
  return (
    normalized.match(/\d+(?:\.\d+)?(?:st|nd|rd|th)?|[a-z]+(?:'[a-z]+)*/g) ?? []
  );
}

export function ngrams(tokens: string[], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i + n <= tokens.length; i++)
    out.push(tokens.slice(i, i + n).join(" "));
  return out;
}

/**
 * 후보 글의 n-gram 가운데 기준 글에도 있는 것의 비율(0~1).
 * 분모는 후보의 n-gram 수(겹치는 것은 셀 때마다 센다). 후보가 n 낱말보다 짧으면 0.
 */
export function ngramOverlap(candidate: string, reference: string, n = 4) {
  const grams = ngrams(englishTokens(candidate), n);
  const referenceSet = new Set(ngrams(englishTokens(reference), n));
  const shared = grams.filter((gram) => referenceSet.has(gram));
  return {
    total: grams.length,
    shared: shared.length,
    ratio: grams.length ? shared.length / grams.length : 0,
    sharedGrams: [...new Set(shared)],
  };
}

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  sixty: "60",
  seventy: "70",
  eighty: "80",
  ninety: "90",
};
/** 서수 낱말 → 기수 낱말(«twenty-first» 는 «twenty one» 으로 읽혀 21 이 된다). */
const ORDINALS: Record<string, string> = {
  first: "one",
  second: "two",
  third: "three",
  fourth: "four",
  fifth: "five",
  sixth: "six",
  seventh: "seven",
  eighth: "eight",
  ninth: "nine",
  tenth: "ten",
  eleventh: "eleven",
  twelfth: "twelve",
  thirteenth: "thirteen",
  fourteenth: "fourteen",
  fifteenth: "fifteen",
  sixteenth: "sixteen",
  seventeenth: "seventeen",
  eighteenth: "eighteen",
  nineteenth: "nineteen",
  twentieth: "twenty",
  thirtieth: "thirty",
};

const MULTIPLIERS: Record<string, number> = { hundred: 100, thousand: 1000 };
const wordValue = (token: string | undefined): number | null =>
  token !== undefined && NUMBER_WORDS[token] !== undefined
    ? Number(NUMBER_WORDS[token])
    : null;

/** `raw[i]` 부터 100 밑의 수 하나(«twenty five» · «seven» · «a» + 곱하는 말). 못 읽으면 null. */
function readUnder100(
  raw: string[],
  i: number,
): { value: number; next: number } | null {
  if (raw[i] === "a" && MULTIPLIERS[raw[i + 1] ?? ""] !== undefined)
    return { value: 1, next: i + 1 };
  const value = wordValue(raw[i]);
  if (value === null) return null;
  const unit = wordValue(raw[i + 1]);
  if (value >= 20 && value % 10 === 0 && unit !== null && unit > 0 && unit < 10)
    return { value: value + unit, next: i + 2 };
  return { value, next: i + 1 };
}

/**
 * `raw[i]` 부터 수 낱말 한 덩이 — «three hundred (and) twenty» → 320 · «a thousand» → 1000.
 * 곱하는 말(hundred · thousand) 없이 이어진 수(«two twenty» = 2:20)는 합치지 않는다.
 */
function readNumber(
  raw: string[],
  i: number,
): { value: number; next: number } | null {
  const first = readUnder100(raw, i);
  if (!first) return null;
  let total = 0;
  let current = first.value;
  let at = first.next;
  for (;;) {
    const multiplier = MULTIPLIERS[raw[at] ?? ""];
    if (multiplier === undefined) break;
    if (multiplier === 100 && current >= 100) break;
    current *= multiplier;
    at++;
    if (multiplier === 1000) {
      total += current;
      current = 0;
    }
    const andAt = raw[at] === "and" ? at + 1 : at;
    const rest = readUnder100(raw, andAt);
    if (!rest || raw[andAt] === "a") break;
    // «three hundred and five hundred» — «and» 뒤의 수가 곱하는 말을 달고 오면 수 둘이다(305 가 아니다).
    if (andAt > at && MULTIPLIERS[raw[rest.next] ?? ""] !== undefined) break;
    current += rest.value;
    at = rest.next;
  }
  return { value: total + current, next: at };
}

/**
 * 전사 견줌용 낱말 — 수 낱말을 숫자로(«twenty five» → «25» · «three hundred» → «300»), «o'clock» 은 지운다,
 * 서수(«17th» · «twenty-first»)는 숫자만, «ok/okay» 같은 철자 차이는 하나로, «%» 는 «percent».
 *
 * 수의 표기 차이(표기 정규화 — 2026-12-11 · 갈래 1 ~ 4 의 «표지 끝»을 막던 것):
 *   · 쉼표 · 마침표 · 물음표에서 끊어 읽는다 — «two thirty, three» 를 «2 33» 으로 읽지 않는다.
 *   · «three hundred and five hundred» 는 300 · and · 500(305 가 아니다 — `readNumber`).
 *   · 수 뒤의 «dollar(s)» · 수 앞의 «number» 는 지운다 — 전사기는 «$18» · «#1» · «1.» 로 적는다.
 *   · 점으로 적은 시각(«12.30»)은 «12 30». 한 자리 소수(«2.5»)는 그대로.
 *   · 낱자리 수가 둘 이상 이어지면(«4-7-2-1» · «four seven two one») 한 수 «4721».
 *   · 외따로 선 «한 자리-한 자리»(«7-0» · «3-5»)는 «7 to 0» — 전사기는 점수 · 범위를 붙임표로 적는다(낱자리 잇기가
 *     «70» 으로 읽지 않게 — 3차 검토 3S2 를 고치며 · 72판 원고에는 이 꼴이 없다).
 * 원고와 전사에 똑같이 적용한다 — 한쪽만 바꾸지 않는다.
 */
export function werTokens(text: string): string[] {
  return werSegments(text).flat();
}

/** `werTokens` 를 문장 부호(쉼표 · 마침표 · 물음표 …) 토막으로 나눈 채로 — 수 둘이 한 토막에 붙어 있었는지 볼 때 쓴다. */
export function werSegments(text: string): string[][] {
  const prepared = normalizeEnglish(
    text
      .replace(/(\d+)(st|nd|rd|th)\b/gi, "$1")
      .replace(/(?<![\d-])(\d)-(\d)(?![\d-])/g, "$1 to $2")
      .replace(/-/g, " ")
      .replace(/\balright\b/gi, "all right"),
  ).replace(/\b(\d{1,2})\.(\d{2})(?!\d)/g, "$1 $2");
  return prepared.split(/[,;!?]+|\.(?=\s|$)/).map(segmentTokens);
}

/** 문장 부호 사이 한 토막의 견줌용 낱말 — 수는 토막 안에서만 읽는다. */
function segmentTokens(segment: string): string[] {
  const raw = englishTokens(segment)
    .filter((token) => token !== "o'clock")
    .map((token) => (token === "ok" ? "okay" : token))
    .map((token) => (/^h+m+$/.test(token) ? "hmm" : token))
    .map((token) => ORDINALS[token] ?? token)
    .map((token) => token.replace(/(\d+)(st|nd|rd|th)$/, "$1"));
  const read: string[] = [];
  for (let i = 0; i < raw.length;) {
    const number = readNumber(raw, i);
    if (number) {
      read.push(String(number.value));
      i = number.next;
      continue;
    }
    read.push(raw[i]);
    i++;
  }
  const out: string[] = [];
  for (let i = 0; i < read.length;) {
    let end = i;
    while (end < read.length && /^\d$/.test(read[end])) end++;
    if (end - i >= 2) {
      out.push(read.slice(i, end).join(""));
      i = end;
      continue;
    }
    out.push(read[i]);
    i++;
  }
  const isNumber = (token: string | undefined) =>
    token !== undefined && /^\d/.test(token);
  return out.filter(
    (token, i) =>
      !(token === "number" && isNumber(out[i + 1])) &&
      !((token === "dollar" || token === "dollars") && isNumber(out[i - 1])),
  );
}

export type AlignmentOp =
  | { op: "equal"; ref: string; hyp: string }
  | { op: "sub"; ref: string; hyp: string }
  | { op: "del"; ref: string }
  | { op: "ins"; hyp: string };

/** 레벤시테인 정렬 — 같은 비용이면 «같음 → 바꿈 → 빠짐 → 더함» 차례로 고른다(결정적). */
export function alignWords(ref: string[], hyp: string[]): AlignmentOp[] {
  const rows = ref.length + 1;
  const cols = hyp.length + 1;
  const dist: number[][] = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0),
  );
  for (let i = 0; i < rows; i++) dist[i][0] = i;
  for (let j = 0; j < cols; j++) dist[0][j] = j;
  for (let i = 1; i < rows; i++)
    for (let j = 1; j < cols; j++)
      dist[i][j] = Math.min(
        dist[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1),
        dist[i - 1][j] + 1,
        dist[i][j - 1] + 1,
      );
  const ops: AlignmentOp[] = [];
  let i = ref.length;
  let j = hyp.length;
  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      ref[i - 1] === hyp[j - 1] &&
      dist[i][j] === dist[i - 1][j - 1]
    ) {
      ops.push({ op: "equal", ref: ref[i - 1], hyp: hyp[j - 1] });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dist[i][j] === dist[i - 1][j - 1] + 1) {
      ops.push({ op: "sub", ref: ref[i - 1], hyp: hyp[j - 1] });
      i--;
      j--;
    } else if (i > 0 && dist[i][j] === dist[i - 1][j] + 1) {
      ops.push({ op: "del", ref: ref[i - 1] });
      i--;
    } else {
      ops.push({ op: "ins", hyp: hyp[j - 1] });
      j--;
    }
  }
  return ops.reverse();
}

export interface WerResult {
  refWords: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  wer: number;
  /** 대본의 수 · 고유 이름이 틀리게(바뀌거나 빠지게) 들린 곳 — 사람이 들어 볼 곳. */
  criticalMisses: { ref: string; hyp: string | null }[];
}

/**
 * 낱말 오류율. `criticalWords` 는 대본에서 반드시 맞아야 할 낱말(수 · 이름 — `werTokens` 꼴).
 */
export function wordErrorRate(
  reference: string,
  hypothesis: string,
  criticalWords: Iterable<string> = [],
): WerResult {
  const ref = werTokens(reference);
  const hyp = werTokens(hypothesis);
  const ops = alignWords(ref, hyp);
  const critical = new Set(criticalWords);
  let substitutions = 0;
  let deletions = 0;
  let insertions = 0;
  const criticalMisses: WerResult["criticalMisses"] = [];
  for (const op of ops) {
    if (op.op === "sub") {
      substitutions++;
      if (critical.has(op.ref) || /^\d/.test(op.ref))
        criticalMisses.push({ ref: op.ref, hyp: op.hyp });
    } else if (op.op === "del") {
      deletions++;
      if (critical.has(op.ref) || /^\d/.test(op.ref))
        criticalMisses.push({ ref: op.ref, hyp: null });
    } else if (op.op === "ins") insertions++;
  }
  return {
    refWords: ref.length,
    substitutions,
    deletions,
    insertions,
    wer: ref.length ? (substitutions + deletions + insertions) / ref.length : 0,
    criticalMisses,
  };
}

/** 대본에서 대문자로 시작하는 고유 이름 후보(문장 첫 낱말 · 흔한 말 제외)를 `werTokens` 꼴로. */
export function properNameTokens(
  texts: string[],
  common: Set<string>,
): Set<string> {
  const names = new Set<string>();
  for (const text of texts) {
    const words = text.replace(/[’]/g, "'").split(/\s+/);
    words.forEach((word, index) => {
      const clean = word.replace(/[^A-Za-z']/g, "");
      if (!/^[A-Z][a-z]+/.test(clean)) return;
      const previous = index > 0 ? words[index - 1] : "";
      const sentenceStart = index === 0 || /[.?!:]["']?$/.test(previous);
      const lower = clean.toLowerCase().replace(/'s$/, "");
      if (sentenceStart && common.has(lower)) return;
      if (common.has(lower)) return;
      names.add(lower);
    });
  }
  return names;
}

/* ───────────── 어휘 등급(NGSL 1.2 순위) ───────────── */

export interface WordList {
  /** 낱말 꼴 → 표제어. */
  formToLemma: Map<string, string>;
  /** 표제어 → 순위(1부터). */
  lemmaRank: Map<string, number>;
}

/** NGSL 1.2 «lemmatized for research» CSV(`표제어,꼴,꼴…`) + «stats» CSV(`Lemma,SFI Rank,…`). */
export function parseNgsl(formsCsv: string, statsCsv: string): WordList {
  const formToLemma = new Map<string, string>();
  for (const line of formsCsv.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("#")) continue;
    const forms = line
      .split(",")
      .map((form) => form.trim().toLowerCase())
      .filter(Boolean);
    if (!forms.length || !/^[a-z]/.test(forms[0])) continue;
    const lemma = forms[0];
    for (const form of forms)
      if (!formToLemma.has(form)) formToLemma.set(form, lemma);
  }
  const lemmaRank = new Map<string, number>();
  for (const line of statsCsv.split(/\r?\n/).slice(1)) {
    const [lemma, rank] = line.split(",");
    if (!lemma || !rank) continue;
    const value = Number(rank);
    if (Number.isFinite(value))
      lemmaRank.set(lemma.trim().toLowerCase(), value);
  }
  return { formToLemma, lemmaRank };
}

export const VOCAB_BANDS = [
  "1-500",
  "501-1000",
  "1001-2000",
  "2001+",
  "off",
] as const;
export type VocabBand = (typeof VOCAB_BANDS)[number];

/** 축약을 풀어 표제어를 찾는다 — «can't» → can · «won't» → will · «don't» → do · «it's» → it. */
export function stripContraction(token: string): string {
  if (token === "can't") return "can";
  if (token === "won't") return "will";
  if (token === "shan't") return "shall";
  return token.replace(/n't$/, "").replace(/'(s|re|ve|ll|d|m)$/, "");
}

export function vocabBand(token: string, list: WordList): VocabBand {
  const lemma =
    list.formToLemma.get(token) ??
    list.formToLemma.get(stripContraction(token));
  const rank = lemma ? list.lemmaRank.get(lemma) : undefined;
  if (rank === undefined) return "off";
  if (rank <= 500) return "1-500";
  if (rank <= 1000) return "501-1000";
  if (rank <= 2000) return "1001-2000";
  return "2001+";
}

/**
 * 낱말들의 어휘 띠 분포. 수와 `exclude`(고유 이름 등)는 세지 않는다.
 * `beyond1000` = 1001 순위 밖 + 목록 밖의 비율 — 학년 사다리의 한 축.
 */
export function vocabProfile(
  tokens: string[],
  list: WordList,
  exclude: Set<string>,
) {
  const counts: Record<VocabBand, number> = {
    "1-500": 0,
    "501-1000": 0,
    "1001-2000": 0,
    "2001+": 0,
    off: 0,
  };
  let counted = 0;
  for (const token of tokens) {
    if (/^\d/.test(token) || exclude.has(token)) continue;
    counts[vocabBand(token, list)]++;
    counted++;
  }
  const share = (n: number) => (counted ? n / counted : 0);
  return {
    counted,
    counts,
    beyond1000: share(counts["1001-2000"] + counts["2001+"] + counts.off),
    beyond2000: share(counts["2001+"] + counts.off),
  };
}

/** 마침표 · 물음표 · 느낌표로 문장을 나눈다(«p.m.» · «Mr.» 같은 줄임은 끊지 않는다). */
export function sentenceCount(text: string): number {
  const cleaned = text
    .replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, "$1")
    .replace(/\b([ap])\.m\./gi, "$1m")
    .trim();
  const parts = cleaned
    .split(/[.?!]+(?:["'’”])?(?:\s+|$)/)
    .filter((p) => /[A-Za-z0-9]/.test(p));
  return Math.max(parts.length, 1);
}
