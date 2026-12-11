/**
 * 합성 음원을 다시 받아 적은 글과 원고를 견준다 — 결정적인 부분만 여기에 둔다.
 *
 *   · `lineErrors` — 문항 대화 전체를 한 번에 받아 적은 글을 원고의 문장들과 정렬해,
 *     틀린 곳(바뀜 · 빠짐 · 더함)을 **어느 문장에서 났는지**까지 가린다(다시 살 문장을 고르려고).
 *   · `longestInnerSilenceMs` — 조각 안의 긴 쉼(앞뒤를 자른 뒤). 낱말 오류율이 못 보는 «말 사이 멈춤».
 *   · `koreanCer` — 한국어 발문의 글자 오류율(띄어쓰기 · 문장 부호는 안 센다 · 숫자는 한자어 읽기로).
 */
import {
  alignWords,
  werSegments,
  werTokens,
  type WerResult,
  type WordList,
} from "./textMetrics";
import { sinoKorean } from "./korean";
import { nameTokens } from "./metrics";

export interface LineErrors {
  index: number;
  errors: number;
  substitutions: { ref: string; hyp: string }[];
  deletions: string[];
  insertions: string[];
}

/**
 * 원고의 이름 자리를 전사기가 다르게 적은 곳(«Ann» → «Anne» · «Yujin» → «Eugene» · «Ms.» → «Miss» · «Ha» → «huh»)
 * — 흠이 아니라 따로 센다(사람이 듣는다). `heard` 가 «∅» 면 이름을 알려 준 조각 전사로 풀린 빠짐(⑤).
 */
export interface SpellingVariant {
  name: string;
  heard: string;
  /** 이름 · 호칭(Ms. · Mr. · Mrs.) · 감탄사. 옛 결과 파일에는 없다(이름). */
  kind?: "name" | "title" | "interjection";
}

export interface ItemTranscriptCheck extends WerResult {
  lines: LineErrors[];
  /** 이름 표기 차이 — 다시 녹음을 부르지 않는다(사람이 듣는다). */
  spellingVariants: SpellingVariant[];
}

/** 대문자로 시작해도 이름이 아닌 말 — 이음말(«Hmm» 이 빠지면 «이름 놓침»으로 다시 녹음했다). */
const INTERJECTIONS = new Set([
  "hmm",
  "hm",
  "um",
  "umm",
  "uh",
  "uhh",
  "oh",
  "ah",
  "aha",
  "ahh",
  "wow",
  "oops",
  "huh",
  "hey",
  "whoa",
  "yay",
  "ouch",
  "ugh",
  "er",
  "erm",
  "mm",
  "mmm",
]);

/** 호칭 — «Ms.» 는 «Miss» 로 들린다. */
const TITLES = new Set(["ms", "mrs", "mr"]);
/**
 * 호칭의 한 무리 — 같은 무리 안의 다른 적기만 표기 차이다(«Ms.» ≈ «Miss» · «Mr.» ≈ «Mister»).
 * 무리가 다르면(Mr ↔ Mrs · Ms ↔ Mrs) 뜻이 다르다 — 흠(3차 검토 3F1).
 */
const TITLE_FAMILY: Record<string, string> = {
  ms: "ms",
  miss: "ms",
  mz: "ms",
  mrs: "mrs",
  missus: "mrs",
  missis: "mrs",
  mr: "mr",
  mister: "mr",
};
/**
 * 이름 자리(대문자 · NGSL 밖)에 들지만 이름이 아닌 낱말 — 요일 · 달 · 수 낱말. 듣기 문항은 이것이 답이 되는 일이 많다.
 * 이 자리를 다른 낱말로 들으면 표기 차이가 아니라 흠이다(Friday → Sunday · July → June — 3차 검토 3F1).
 * 이름 목록(`criticalNames`)에서 빼지는 않는다 — 빼면 이름 알려 주기의 요청문이 바뀌어 받아 둔 전사를 못 쓰고,
 * 목록에 남아야 «반드시 맞아야 할 낱말»(`criticalMisses`)로 센다. 수 낱말은 `werTokens` 가 숫자로 바꿔 이미 수로 센다
 * («Three» → 3) — 숫자로 안 바뀌는 것만 여기에 둔다. 이름 자리 밖(NGSL 낱말인 May · March · dozen …)에서도 뜻을 가르는
 * 낱말로 본다(`meaningFlags` — 4차 검토 4F1).
 */
const FIXED_WORDS = new Set([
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
  "hundred",
  "thousand",
  "million",
  "billion",
  "dozen",
]);
/**
 * NGSL 에 있어 이름 자리(`nameTokens`)에 들지 않는 요일 · 달 · 호칭 — 조동사 «may» · 동사 «march» · «miss» 와 글자가 같다.
 * 원고 글자가 대문자일 때만 본다 — 달은 앞뒤 낱말로(`meaningFlags` · 5S1), Miss 는 문장 첫 자리면 뒤에 이름이 올 때만.
 */
const AMBIGUOUS_FIXED = new Set(["may", "march", "miss"]);
/** 달 이름 앞에 오면 그 낱말을 달로 보는 말(«in May» · «since March» · «next May»). */
const MONTH_PREPOSITIONS = new Set([
  "in",
  "on",
  "by",
  "since",
  "until",
  "of",
  "last",
  "next",
  "this",
]);
/**
 * 원고 문장 하나의 낱말(`werSegments` 꼴)마다 «뜻을 가르는 낱말»인가 — 요일 · 달 · 호칭 · 수 낱말(4차 검토 4F1).
 * NGSL 여부와 상관없다: 이름 목록(`criticalNames`)은 NGSL 밖 대문자 낱말만 담아 May · March · Miss · dozen 이 빠진다.
 * 이 자리는 다르게 들리면 흠이다(호칭은 같은 무리면 표기 차이 — `spellingKind`).
 */
export function meaningFlags(line: string, tokens: string[]): boolean[] {
  const contexts = new Map<string, boolean[]>();
  for (const word of AMBIGUOUS_FIXED) {
    const flags: boolean[] = [];
    for (const match of line.matchAll(
      new RegExp(`\\b${word}\\b(?![’'])`, "gi"),
    )) {
      const at = match.index ?? 0;
      const raw = match[0];
      const before = line.slice(0, at).trimEnd();
      const after = line.slice(at + raw.length);
      const initial = before === "" || /[.?!:"“]$/.test(before);
      const capital = /^[A-Z]/.test(raw);
      if (word === "miss") {
        // «Miss Kim» · «Excuse me, Miss.» — 문장 첫 자리면 뒤에 이름(대문자)이 와야 호칭.
        flags.push(capital && (!initial || /^\.?\s+[A-Z]/.test(after)));
        continue;
      }
      // 달 May · March(5차 검토 5S1) — 앞에 전치사(«in May I think») · 뒤에 be 동사(«May is …») · 뒤에 수(«May 3rd»)면
      // 자리와 상관없이 달. 조동사 May 는 «May + 대명사»(May I · May we …)이고 앞에 전치사가 없을 때만.
      const previous = /([A-Za-z]+)$/.exec(before)?.[1].toLowerCase();
      const month =
        (previous !== undefined && MONTH_PREPOSITIONS.has(previous)) ||
        /^\s+(is|was)\b/i.test(after) ||
        /^\s+\d/.test(after);
      const modal =
        word === "may" && /^\s+(i|we|you|he|she|they|it)\b/i.test(after);
      flags.push(capital && (month || (!modal && !initial)));
    }
    contexts.set(word, flags);
  }
  const seen = new Map<string, number>();
  return tokens.map((token) => {
    if (AMBIGUOUS_FIXED.has(token)) {
      const k = seen.get(token) ?? 0;
      seen.set(token, k + 1);
      return contexts.get(token)?.[k] ?? false;
    }
    return isFixedWord(token);
  });
}
/** 표기 차이로 받지 않는 낱말인가 — 요일 · 달 · 수 낱말 · 호칭. 이름 자리에서 이 낱말로 들어도 흠이다. */
const isFixedWord = (word: string) =>
  FIXED_WORDS.has(word) || TITLE_FAMILY[word] !== undefined;
/** 이름 목록에 남아 있지만 감탄사인 소리(«Ha,» — 목록에서 빼면 이름 알려 주기의 요청문이 바뀌어 받아 둔 전사를 못 쓴다). */
const INTERJECTION_SOUNDS = new Set([
  ...INTERJECTIONS,
  "ha",
  "hah",
  "haha",
  "heh",
]);

/** 원고 낱말(이름 목록의 낱말)의 갈래 — 호칭 · 감탄사 · 이름. 표기 차이 줄의 `kind` 와 사람 청취 묶음이 같이 쓴다. */
export const spellingKindOfWord = (
  ref: string,
): NonNullable<SpellingVariant["kind"]> =>
  TITLES.has(ref) || TITLE_FAMILY[ref] !== undefined
    ? "title"
    : INTERJECTION_SOUNDS.has(ref)
      ? "interjection"
      : "name";

/**
 * 원고의 이름 자리(`ref`)를 전사기가 `heard` 로 적은 것이 표기 차이인가 — 그러면 그 갈래, 아니면 null.
 * 이름 자리의 **그 낱말 하나**만 본다(옆 낱말의 바뀜 · 빠짐 · 더함은 그대로 센다). 표기 차이로 보지 않는 것:
 * 수(원고가 숫자) · 숫자나 다른 글자로 들림 · 원고의 **다른 이름**으로 들림(다른 사람이다 — 철자 차이면 표기 차이)
 * · 원고 자리가 요일 · 달 · 수 낱말(`FIXED_WORDS`) · 호칭이 다른 무리로 들림(Mr ↔ Mrs) · 이름을 요일 · 달 · 호칭으로 들음
 * (3차 검토 3F1 — 이 셋은 이름을 알려 준 전사로 풀린 문장에서도 흠이다: 알려 준 낱말 쪽으로 적힐 수 있다).
 * `resolvedLine` — 같은 녹음을 이름을 알려 주고 받아 적었더니 맞았던 문장(⑤): 소리는 그 이름이다.
 */
function spellingKind(
  ref: string,
  heard: string | null,
  critical: ReadonlySet<string>,
  resolvedLine: boolean,
): SpellingVariant["kind"] | null {
  if (!/^[a-z]+$/.test(ref)) return null;
  if (FIXED_WORDS.has(ref)) return null;
  const kind = spellingKindOfWord(ref);
  if (kind === "title")
    return heard !== null && TITLE_FAMILY[heard] === TITLE_FAMILY[ref]
      ? kind
      : null;
  if (heard !== null && isFixedWord(heard) && !isNameSpelling(ref, heard))
    return null;
  // 이름을 숫자로 들음 — 이름을 알려 주고 풀린 문장이어도 흠(3F1 · 3S4).
  if (heard !== null && !/^[a-z']+$/.test(heard)) return null;
  if (resolvedLine) return kind;
  if (heard === null) return null;
  if (isNameSpelling(ref, heard)) return kind;
  if (critical.has(heard)) return null;
  return kind;
}

/** 견줄 때 «반드시 맞아야 할» 이름 낱말(`werTokens` 꼴) — 원고의 이름 목록에서 이음말을 뺀다. */
export function criticalNames(lines: string[], list: WordList): string[] {
  return [...nameTokens(lines, list)]
    .flatMap((name) => werTokens(name))
    .filter((token) => !INTERJECTIONS.has(token));
}

const VOWEL_GROUPS: [RegExp, string][] = [
  [/^(oo|ou|eu|u)/, "u"],
  [/^(ee|ea|ie|i|y)/, "i"],
  [/^(ae|ai|ay|ei|ey|e)/, "e"],
  [/^(oa|o)/, "o"],
  [/^a/, "a"],
];

/**
 * 이름의 첫 홀소리 무리(«Soomi» → u · «Tim» → i). 끝 e 로 길어진 a · i · o(«Jake» · «Mike» · «Rose»)는 따로 —
 * «Jake» 와 «Jack» 은 다른 이름이다. u 는 길어져도 같은 소리로 둔다(«Jun» · «June»).
 */
function firstVowel(word: string): string | null {
  const at = word.search(/[aeiouy]/);
  if (at < 0) return null;
  const rest = word.slice(at);
  const long = /^([aio])[^aeiouy]e$/.exec(rest);
  if (long) return `${long[1]}:`;
  for (const [pattern, group] of VOWEL_GROUPS)
    if (pattern.test(rest)) return group;
  return null;
}

/**
 * 이름의 닿소리 뼈대 — 한국 이름 로마자의 흔한 갈래(b/p · d/t · g/k · r/l · 연음 g → j)와 홀소리 · h · w · y 를 덮는다.
 * «Yujin» · «Eugene» → JN, «Jina» · «Gina» → JN, «Gangneung» → KNKNK.
 * `softG` 가 거짓이면 e · i · y 앞의 g 도 K 로 읽는다(«Gengnong» → KNKNK — 영어 철자의 g 는 둘 다 된다).
 */
export function nameSkeleton(word: string, softG = true): string {
  const letters = word
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/dg/g, "j")
    .replace(/g(?=[eiy])/g, softG ? "j" : "g")
    .replace(/z/g, "s")
    .replace(/v/g, "b");
  const classes: Record<string, string> = {
    b: "B",
    p: "B",
    d: "T",
    t: "T",
    k: "K",
    g: "K",
    j: "J",
    s: "S",
    l: "L",
    r: "L",
    m: "M",
    n: "N",
    f: "F",
  };
  let out = "";
  for (const letter of letters) {
    const mark = classes[letter];
    if (mark && !out.endsWith(mark)) out += mark;
  }
  return out;
}

/**
 * 받아 적은 낱말이 원고 이름의 다른 철자인가 — 닿소리 뼈대가 같고, 짧은 이름(4글자 이하)은 첫 홀소리도 같아야 한다
 * («Tom» · «Tim» 은 다른 이름). 수 · 다른 낱말로 바뀐 것은 아니다.
 */
export function isNameSpelling(name: string, heard: string): boolean {
  if (!/^[a-z]+$/.test(name) || !/^[a-z]+$/.test(heard)) return false;
  if (name === heard) return true;
  const skeletons = new Set([nameSkeleton(name), nameSkeleton(name, false)]);
  if (
    !nameSkeleton(name) ||
    ![nameSkeleton(heard), nameSkeleton(heard, false)].some((k) =>
      skeletons.has(k),
    )
  )
    return false;
  if (name.length <= 4 && firstVowel(name) !== firstVowel(heard)) return false;
  return true;
}

/**
 * 전사기가 한 이름을 둘로 나눠 적은 것(«Minsu» → «Min su» · «Ji-su»)을 이름 하나로 붙인다.
 * 이름 글자 사이에 띄어쓰기 · 붙임표가 한 번씩 끼는 것만 받는다(다른 낱말로 바뀐 것은 그대로 틀림).
 */
export function joinSplitNames(
  hypothesis: string,
  names: Iterable<string>,
): string {
  let out = hypothesis;
  for (const name of names) {
    if (!/^[a-z]{4,}$/.test(name)) continue;
    const pattern = new RegExp(`\\b${name.split("").join("[\\s-]?")}\\b`, "gi");
    out = out.replace(pattern, (match) => (/[\s-]/.test(match) ? name : match));
  }
  return out;
}

/**
 * 한국 이름의 로마자 표기 차이를 하나로 — «Jisu» · «Jisoo», «Eunji» · «Unji» 는 같은 소리다.
 * 전사기가 표기만 다르게 적은 것을 «이름이 틀리게 들림»으로 세지 않으려고 쓴다.
 */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/oo|ou/g, "u")
    .replace(/eu/g, "u")
    .replace(/ee/g, "i")
    .replace(/ai/g, "a")
    .replace(/y/g, "i");
}

/**
 * 문장들(`lines`)과 받아 적은 글(`hypothesis`)을 낱말로 정렬한다. 더해진 낱말은 바로 앞 원고 낱말의
 * 문장에 단다(맨 앞이면 첫 문장). `criticalWords` 와 수는 `criticalMisses` 로 따로 모은다.
 * 이름 자리의 표기 차이는 `spellingVariants` 로(`spellingKind`). `resolvedLines` — 조각 검사가 같은 녹음을
 * 이름을 알려 주고 받아 적어 풀었던 문장 번호(⑤): 그 문장의 이름 놓침은 빠짐까지 표기 차이로 센다.
 */
export function lineErrors(
  lines: string[],
  hypothesis: string,
  criticalWords: Iterable<string> = [],
  options: { resolvedLines?: ReadonlySet<number> } = {},
): ItemTranscriptCheck {
  const critical = new Set(criticalWords);
  const refTokens: string[] = [];
  const refLine: number[] = [];
  /** 원고 낱말마다 문장 부호 토막 번호 — 수 둘을 한 수로 붙여 들은 것을 받을지 가른다(3S2). */
  const refSegment: number[] = [];
  /** 원고 낱말마다 «뜻을 가르는 낱말»(요일 · 달 · 호칭 · 수 낱말)인가 — 다르게 들리면 흠(4F1). */
  const refMeaning: boolean[] = [];
  let segmentNo = 0;
  lines.forEach((line, index) => {
    const segments = werSegments(line);
    refMeaning.push(...meaningFlags(line, segments.flat()));
    for (const segment of segments) {
      for (const token of segment) {
        refTokens.push(token);
        refLine.push(index);
        refSegment.push(segmentNo);
      }
      segmentNo++;
    }
  });
  // 들은 낱말을 표기 열쇠로 이름에 붙이는 것은 이름만 — 요일 · 달 · 호칭은 글자 그대로 맞아야 한다(3F1).
  const nameByKey = new Map(
    [...critical]
      .filter((word) => /^[a-z]{3,}$/.test(word) && !isFixedWord(word))
      .map((word) => [nameKey(word), word]),
  );
  // 원고에 그대로 있는 낱말 · 낱말 짝은 이름으로 붙이지 않는다 — «free day» 를 원고의 다른 이름 «Friday» 로,
  // «am I» 를 «Amy» 로 붙여 «빠짐»을 지어냈다(2026-12-11 · 고3 2025-2 상 q7-l0 · 중1 2025-1 하 q1-l5).
  const refWords = new Set(refTokens);
  const refPairs = new Set(
    refTokens.slice(1).map((token, i) => `${refTokens[i]} ${token}`),
  );
  const resolvedLines = options.resolvedLines ?? new Set<number>();
  const spellingVariants: SpellingVariant[] = [];
  const hypSegments = werSegments(joinSplitNames(hypothesis, critical));
  const rawHyp = hypSegments.flat();
  const rawHypSegment = hypSegments.flatMap((segment, n) =>
    segment.map(() => n),
  );
  const hyp: string[] = [];
  /** 전사 낱말마다 문장 부호 토막 번호 — 원고의 수 하나를 두 수로 적은 것을 받을지 가른다(4S1). */
  const hypSegment: number[] = [];
  for (let i = 0; i < rawHyp.length; i++) {
    const token = rawHyp[i];
    hypSegment.push(rawHypSegment[i]);
    if (critical.has(token)) {
      hyp.push(token);
      continue;
    }
    // «Ji hoon» 처럼 둘로 나뉘고 표기도 다른 이름 — 붙인 것이 이름과 같은 소리면 하나로.
    const next = rawHyp[i + 1];
    const joined =
      next !== undefined && /^[a-z]+$/.test(token) && /^[a-z]+$/.test(next)
        ? nameByKey.get(nameKey(token + next))
        : undefined;
    if (
      joined &&
      !nameByKey.has(nameKey(token)) &&
      !refPairs.has(`${token} ${next}`)
    ) {
      hyp.push(joined);
      spellingVariants.push({
        name: joined,
        heard: `${token} ${next}`,
        kind: "name",
      });
      i++;
      continue;
    }
    const mapped =
      /^[a-z]+$/.test(token) && !refWords.has(token)
        ? nameByKey.get(nameKey(token))
        : undefined;
    if (mapped && mapped !== token)
      spellingVariants.push({ name: mapped, heard: token, kind: "name" });
    hyp.push(mapped ?? token);
  }
  const ops = alignWords(refTokens, hyp);
  const perLine: LineErrors[] = lines.map((_, index) => ({
    index,
    errors: 0,
    substitutions: [],
    deletions: [],
    insertions: [],
  }));
  const result: ItemTranscriptCheck = {
    refWords: refTokens.length,
    substitutions: 0,
    deletions: 0,
    insertions: 0,
    wer: 0,
    criticalMisses: [],
    lines: perLine,
    spellingVariants,
  };
  let refPos = 0;
  let hypPos = 0;
  /** 문장마다 바뀜 · 빠짐 · 더함의 자리(원고 · 전사 낱말 번호) — 목록과 같은 차례. 수를 붙여 쓴 것을 가를 때만 쓴다. */
  const at = perLine.map(() => ({
    sub: [] as { ref: number; hyp: number }[],
    del: [] as number[],
    ins: [] as number[],
  }));
  const isCritical = (token: string, at: number) =>
    critical.has(token) || /^\d/.test(token) || refMeaning[at];
  // 바뀜 하나가 옆의 빠짐 · 더함과 한 낱말을 이루는가(«Ha ha» ↔ «Haha») — 그러면 아래 붙여 쓴 합성어 규칙이 지운다.
  const joinsNeighbour = (k: number) => {
    const op = ops[k];
    if (op.op !== "sub") return false;
    return [ops[k - 1], ops[k + 1]].some(
      (side) =>
        (side?.op === "del" &&
          (op.hyp === side.ref + op.ref || op.hyp === op.ref + side.ref)) ||
        (side?.op === "ins" &&
          (op.ref === op.hyp + side.hyp || op.ref === side.hyp + op.hyp)),
    );
  };
  for (const [k, op] of ops.entries()) {
    if (op.op === "equal") {
      refPos++;
      hypPos++;
      continue;
    }
    // 원고 이름 자리를 다르게 적은 것 — 틀림으로 세지 않고 표기 차이로 따로 둔다(사람이 듣는다).
    if (
      op.op !== "ins" &&
      (critical.has(op.ref) || refMeaning[refPos]) &&
      !joinsNeighbour(k)
    ) {
      const kind = spellingKind(
        op.ref,
        op.op === "sub" ? op.hyp : null,
        critical,
        resolvedLines.has(refLine[refPos]),
      );
      if (kind) {
        spellingVariants.push({
          name: op.ref,
          heard: op.op === "sub" ? op.hyp : "∅",
          kind,
        });
        refPos++;
        if (op.op === "sub") hypPos++;
        continue;
      }
    }
    if (op.op === "ins") {
      const index = refLine[Math.max(refPos - 1, 0)] ?? 0;
      const line = perLine[index];
      if (line) {
        line.insertions.push(op.hyp);
        at[index].ins.push(hypPos);
        line.errors++;
      }
      result.insertions++;
      hypPos++;
      continue;
    }
    const line = perLine[refLine[refPos]];
    if (op.op === "sub") {
      line.substitutions.push({ ref: op.ref, hyp: op.hyp });
      at[refLine[refPos]].sub.push({ ref: refPos, hyp: hypPos });
      hypPos++;
      result.substitutions++;
      if (isCritical(op.ref, refPos))
        result.criticalMisses.push({ ref: op.ref, hyp: op.hyp });
    } else {
      line.deletions.push(op.ref);
      at[refLine[refPos]].del.push(refPos);
      result.deletions++;
      if (isCritical(op.ref, refPos))
        result.criticalMisses.push({ ref: op.ref, hyp: null });
    }
    line.errors++;
    refPos++;
  }
  // 붙여 쓴 합성어(«light bulb» ↔ «lightbulb»)는 표기 차이 — 바뀜 하나와 빠짐(또는 더함) 하나가 한 낱말을 이루면 지운다.
  // 수는 바로 붙어 있을 때만(3차 검토 3S2): 원고의 수 둘을 한 수로 들은 것은 원고에서 사이에 낱말 · 문장 부호가 없을 때만
  // («2 20» ↔ «220» 은 받고 «4 or 5» ↔ «45» · «2, 3» ↔ «23» 은 흠), 원고의 수 하나를 둘로 적은 것은 전사에서 붙어 있고
  // 같은 토막일 때만(«4721» ↔ «47 21» 은 같은 숫자 차례 · «45» ↔ «4, 5» 는 흠 — 4차 검토 4S1).
  perLine.forEach((line, li) => {
    const pos = at[li];
    for (let k = line.substitutions.length - 1; k >= 0; k--) {
      const { ref, hyp: heard } = line.substitutions[k];
      const numeric = /^\d/.test(ref) || /^\d/.test(heard);
      const self = pos.sub[k];
      const del = line.deletions.findIndex((d, j) => {
        const before = heard === d + ref;
        const after = heard === ref + d;
        if (!numeric) return before || after;
        const p = pos.del[j];
        return (
          ((before && p === self.ref - 1) || (after && p === self.ref + 1)) &&
          refSegment[p] === refSegment[self.ref]
        );
      });
      const ins = line.insertions.findIndex((i, j) => {
        const before = ref === i + heard;
        const after = ref === heard + i;
        if (!numeric) return before || after;
        const p = pos.ins[j];
        return (
          ((before && p === self.hyp - 1) || (after && p === self.hyp + 1)) &&
          hypSegment[p] === hypSegment[self.hyp]
        );
      });
      if (del < 0 && ins < 0) continue;
      line.substitutions.splice(k, 1);
      pos.sub.splice(k, 1);
      result.substitutions--;
      line.errors -= 2;
      if (del >= 0) {
        const [dropped] = line.deletions.splice(del, 1);
        pos.del.splice(del, 1);
        result.deletions--;
        const miss = result.criticalMisses.findIndex(
          (m) => m.ref === dropped && m.hyp === null,
        );
        if (miss >= 0) result.criticalMisses.splice(miss, 1);
      } else {
        line.insertions.splice(ins, 1);
        pos.ins.splice(ins, 1);
        result.insertions--;
      }
      const miss = result.criticalMisses.findIndex(
        (m) => m.ref === ref && m.hyp === heard,
      );
      if (miss >= 0) result.criticalMisses.splice(miss, 1);
    }
  });
  result.wer = refTokens.length
    ? (result.substitutions + result.deletions + result.insertions) /
      refTokens.length
    : 0;
  return result;
}

/**
 * 조각 안에서 가장 긴 조용한 구간(ms). `frameMs` 마다 최대 진폭을 보고 `threshold` 아래가 이어진 길이.
 * 조각의 앞뒤 쉼은 세지 않는다(이미 잘라 낸 조각을 넣는다고 보고, 첫 · 끝 소리 사이만 잰다).
 */
export function longestInnerSilenceMs(
  samples: Int16Array,
  sampleRate: number,
  frameMs = 20,
  threshold = 300,
): number {
  const frame = Math.max(1, Math.round((sampleRate * frameMs) / 1000));
  const loud: boolean[] = [];
  for (let start = 0; start < samples.length; start += frame) {
    let peak = 0;
    const end = Math.min(start + frame, samples.length);
    for (let i = start; i < end; i++) {
      const value = Math.abs(samples[i]);
      if (value > peak) peak = value;
    }
    loud.push(peak >= threshold);
  }
  const first = loud.indexOf(true);
  const last = loud.lastIndexOf(true);
  if (first < 0) return 0;
  let longest = 0;
  let run = 0;
  for (let i = first; i <= last; i++) {
    if (loud[i]) run = 0;
    else {
      run++;
      if (run > longest) longest = run;
    }
  }
  return longest * frameMs;
}

/** 한자 수(전사기가 «십구 번»을 «十九번» · «20番» 으로 적는다) → 한자어 읽기. */
const HANJA_NUMERALS: Record<string, string> = {
  零: "영",
  〇: "영",
  一: "일",
  二: "이",
  三: "삼",
  四: "사",
  五: "오",
  六: "육",
  七: "칠",
  八: "팔",
  九: "구",
  十: "십",
  百: "백",
  千: "천",
};
const HANJA_NUMBER = /[零〇一二三四五六七八九十百千]+/g;

/**
 * 견줄 한국어 글자 — 숫자는 한자어 읽기로(아라비아 숫자 · 전각 숫자 · 한자 수 모두), 수 뒤의 «番 · 本 · 號»는 «번»으로,
 * 띄어쓰기 · 문장 부호 · 따옴표는 지운다. 영어 낱말은 소문자로 둔다.
 */
export function koreanCompareChars(text: string): string[] {
  const spelled = text
    .normalize("NFKC")
    .replace(/([\d零〇一二三四五六七八九十百千])\s*[番本號号]/g, "$1번")
    .replace(HANJA_NUMBER, (hanja) =>
      [...hanja].map((c) => HANJA_NUMERALS[c]).join(""),
    )
    .replace(/\d+/g, (digits) => sinoKorean(Number(digits)));
  return [...spelled.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")];
}

/**
 * 한국어 글자 오류율 — 레벤시테인 거리 / 원고 글자 수.
 * 원고에 영어 낱말(«Greenwood Science Camp»)이 섞이면 전사기는 그것을 한글로 받아 적는다(«그린우드…»).
 * 그때는 원고의 영어 글자를 빼고, 더해진 글자(받아 적은 음역)는 세지 않는다 — 한국어 발문을 놓치거나
 * 바꿔 읽은 것만 센다(`latinMixed: true`).
 */
export function koreanCer(
  reference: string,
  hypothesis: string,
): {
  refChars: number;
  distance: number;
  cer: number;
  latinMixed: boolean;
} {
  const latinMixed = /[A-Za-z]/.test(reference);
  const ref = koreanCompareChars(
    latinMixed ? reference.replace(/[A-Za-z][A-Za-z' .-]*/g, " ") : reference,
  );
  const hyp = koreanCompareChars(
    latinMixed ? hypothesis.replace(/[A-Za-z]+/g, " ") : hypothesis,
  );
  const ops = alignWords(ref, hyp);
  const distance = ops.filter(
    (op) => op.op !== "equal" && !(latinMixed && op.op === "ins"),
  ).length;
  return {
    refChars: ref.length,
    distance,
    cer: ref.length ? distance / ref.length : 0,
    latinMixed,
  };
}

export const CLIP_LIMITS = {
  /** 영어 조각 안쪽 멈춤 상한 — 두 문장짜리 말 차례의 쉼(0.4~0.7초)은 넘기지 않는다. */
  enInnerSilenceMs: 900,
  /** 한국어 안내 안쪽 멈춤 상한 — «N번.» 뒤 쉼이 있어 영어보다 넉넉히. */
  koInnerSilenceMs: 1200,
  /** 더함 + 빠짐 낱말이 이만큼이면 흠(짧은 말은 하나만 돼도). */
  enAddDrop: 2,
  shortLineWords: 4,
  koCer: 0.1,
  /**
   * 글 길이에 견준 조각 길이 — 세트 중앙값(초당 글자)의 이 배 밖이면 흠. 짧은 말(12자 미만)은 안 본다.
   * 하 세트 «Yes! I'll take the star cap with the cat.»(중앙값의 0.58배)는 뒤에 같은 말을 한 번 더 붙였는데
   * 조각 전사는 하나로 적었다(2026-12-10) — 길이가 그것을 가른다.
   */
  cpsRatio: [0.6, 1.7] as [number, number],
  cpsMinChars: 12,
} as const;

export type ClipVerdictInput =
  | {
      kind: "en";
      check: ItemTranscriptCheck;
      innerSilenceMs: number;
      speed?: number;
      pace?: ClipPace;
    }
  | {
      kind: "ko";
      cer: { distance: number; cer: number };
      innerSilenceMs: number;
      speed?: number;
      pace?: ClipPace;
    };

/** 조각의 빠르기 — 글자 수 · 초당 글자 · 같은 갈래(영어 말 · 한국어 안내) 중앙값. */
export interface ClipPace {
  chars: number;
  cps: number;
  medianCps: number;
}

/**
 * 조각 하나의 판정 — `defects` 가 비면 통과. `score` 는 다시 녹음한 것 가운데 고를 때 낮을수록 낫다.
 * 바뀜 한 낱말(«all right» → «alright» 같은 철자)은 흠으로 치지 않고 점수에만 넣는다.
 */
export function clipVerdict(input: ClipVerdictInput): {
  defects: string[];
  score: number;
  /** 흠이 «이름이 다르게 들림» 하나뿐인가 — 그러면 이름을 알려 주고 한 번 더 받아 적어 본다(다시 녹음 전에 — 검토 S1). */
  nameOnly: boolean;
  /** 이름 표기 차이(흠 아님 — 따로 센다). */
  spellingVariants: SpellingVariant[];
} {
  const defects: string[] = [];
  let score = 0;
  let nameOnly = false;
  let spellingVariants: SpellingVariant[] = [];
  // 느리게 읽힌 조각은 문장 사이 쉼도 길다 — 멈춤 상한을 빠르기로 나눈다.
  const stretch = 1 / (input.speed ?? 1);
  if (input.kind === "en") {
    const { check } = input;
    const addDrop = check.insertions + check.deletions;
    const short = check.refWords <= CLIP_LIMITS.shortLineWords;
    const droppedContent = check.lines
      .flatMap((line) => line.deletions)
      .filter((t) => t.length >= 4);
    if (
      addDrop >= CLIP_LIMITS.enAddDrop ||
      (short && addDrop >= 1) ||
      droppedContent.length
    )
      defects.push(`더함 ${check.insertions} · 빠짐 ${check.deletions}`);
    if (check.criticalMisses.length)
      defects.push(
        `수 · 이름 ${check.criticalMisses.map((m) => `${m.ref}→${m.hyp ?? "∅"}`).join(", ")}`,
      );
    const silenceLimit = CLIP_LIMITS.enInnerSilenceMs * stretch;
    if (input.innerSilenceMs > silenceLimit)
      defects.push(`멈춤 ${input.innerSilenceMs}ms`);
    score = addDrop * 2 + check.substitutions + check.criticalMisses.length * 3;
    if (input.innerSilenceMs > silenceLimit) score += 5;
    spellingVariants = check.spellingVariants ?? [];
    nameOnly =
      defects.length === 1 &&
      check.criticalMisses.length > 0 &&
      check.criticalMisses.every(
        (m) =>
          /^[a-z]+$/.test(m.ref) && (m.hyp === null || /^[a-z']+$/.test(m.hyp)),
      );
  } else {
    if (input.cer.cer > CLIP_LIMITS.koCer)
      defects.push(`글자 오류 ${(input.cer.cer * 100).toFixed(0)}%`);
    const silenceLimit = CLIP_LIMITS.koInnerSilenceMs * stretch;
    if (input.innerSilenceMs > silenceLimit)
      defects.push(`멈춤 ${input.innerSilenceMs}ms`);
    score = input.cer.distance;
    if (input.innerSilenceMs > silenceLimit) score += 5;
  }
  const pace = input.pace;
  if (pace && pace.chars >= CLIP_LIMITS.cpsMinChars && pace.medianCps > 0) {
    const ratio = pace.cps / pace.medianCps;
    if (ratio < CLIP_LIMITS.cpsRatio[0]) {
      defects.push(`너무 김 ×${ratio.toFixed(2)}`);
      score += 4;
    } else if (ratio > CLIP_LIMITS.cpsRatio[1]) {
      defects.push(`너무 짧음 ×${ratio.toFixed(2)}`);
      score += 4;
    }
  }
  return {
    defects,
    score,
    nameOnly: nameOnly && defects.length === 1,
    spellingVariants,
  };
}

/**
 * 문항 단위 전사(학생이 듣는 이은 소리)에서 드러난 «문장이 되풀이됨 · 내용어가 빠짐»을 조각으로 돌려준다.
 * 조각 단위 전사는 «Hello? … Hello?» 같은 되풀이를 하나로 적어 버리는 일이 있어(2026-12-10 상 12번) 문항
 * 단위에서 다시 본다. 더해진 낱말이 모두 그 문장(또는 바로 다음 문장 — 정렬이 앞 문장에 다는 경우)의
 * 낱말이면 «되풀이», 4글자 이상 낱말이 빠지면 «빠짐». 바뀜(철자 · 표기)은 돌려주지 않는다.
 */
export function itemFeedback(
  lines: string[],
  check: ItemTranscriptCheck,
): { lineIndex: number; reason: string }[] {
  const out = new Map<number, string>();
  const tokensOf = (index: number) =>
    new Set(index < lines.length ? werTokens(lines[index]) : []);
  for (const line of check.lines) {
    if (line.insertions.length) {
      const own = tokensOf(line.index);
      const next = tokensOf(line.index + 1);
      if (line.insertions.every((t) => own.has(t)))
        out.set(line.index, `되풀이 ${line.insertions.join(" ")}`);
      else if (line.insertions.every((t) => next.has(t))) {
        // 다음 문장의 첫말이 한 번 더 들렸다 — 그 문장이 되풀이했는지, 이 문장 끝에 다음 말을 덧붙였는지
        // (상 12번 6 — «…for you? Yes.») 가를 수 없어 둘 다 돌려준다.
        out.set(line.index, `다음 말 덧붙음? ${line.insertions.join(" ")}`);
        out.set(line.index + 1, `되풀이? ${line.insertions.join(" ")}`);
      }
    }
    if (line.insertions.length >= 3 && !out.has(line.index))
      out.set(line.index, `덧붙음 ${line.insertions.length}낱말`);
    const dropped = line.deletions.filter((t) => t.length >= 4);
    if (dropped.length && !out.has(line.index))
      out.set(line.index, `빠짐 ${dropped.join(" ")}`);
  }
  return [...out]
    .map(([lineIndex, reason]) => ({ lineIndex, reason }))
    .sort((a, b) => a.lineIndex - b.lineIndex);
}
