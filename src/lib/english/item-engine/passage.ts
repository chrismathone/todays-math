/** 문항 엔진의 입력 — 글을 문장으로 나누고 품사를 달아 둔다. 자리는 모두 글 전체의 글자 자리다. */
import { tag, type Token } from "./tagger";

export interface Source {
  id: string;
  /** 원문. 문단은 줄바꿈으로 나눈다 */
  text: string;
  /** 문장마다의 해석 — 있으면 단어 배열과 해설에 쓴다 */
  translation?: readonly { readonly [key: string]: string }[];
}
export interface Sentence {
  index: number;
  start: number;
  end: number;
  text: string;
  tokens: Token[];
  /** 따옴표 안의 말이 섞였는가 */
  quoted: boolean;
  /** 말 속의 문장인가 — 말이 여러 문장이면 가운데 문장에는 따옴표가 없다 */
  spoken: boolean;
  ko: string | null;
}
export interface Passage extends Source {
  sentences: Sentence[];
}

const SHORT = /\b(?:Mr|Mrs|Ms|Dr|St|a\.m|p\.m|vs|No|e\.g|i\.e|[A-Z])\.$/;
/** 그 자리가 열린 따옴표 안인가 — 문단마다 새로 센다 */
const inSpeech = (text: string, at: number) => {
  const marks =
    text.slice(text.lastIndexOf("\n\n", at) + 1, at).match(/["“”]/g) ?? [];
  return marks.at(-1) === "“" || (marks.at(-1) === '"' && marks.length % 2 > 0);
};
const flat = (text: string) =>
  text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

/** 문장의 처음과 끝. 줄임말의 점에서는 끊지 않는다. */
export function sentenceSpans(text: string): [number, number][] {
  const out: [number, number][] = [];
  let start = 0;
  const push = (end: number) => {
    const body = text.slice(start, end);
    const lead = body.length - body.trimStart().length;
    if (/[A-Za-z]/.test(body))
      out.push([start + lead, start + body.trimEnd().length]);
    start = end;
  };
  for (const match of text.matchAll(/[.!?]+["”’)]*(?=\s|$)|\n+/g)) {
    const end = match.index + match[0].length;
    if (!/^\n/.test(match[0])) {
      const upto = text.slice(start, match.index + 1);
      const rest = text.slice(end).trimStart();
      if (SHORT.test(upto) && /^[a-z]/i.test(rest) && !/m\.$/.test(upto))
        continue;
      if (/m\.$/.test(upto) && SHORT.test(upto) && !/^[A-Z]/.test(rest))
        continue;
      // “…?” she asked — 따옴표가 닫히고 소문자로 이어지면 한 문장이다
      if (/^[a-z]/.test(rest)) continue;
    }
    push(end);
  }
  push(text.length);
  return out;
}

export function preparePassage(source: Source): Passage {
  const lines = (source.translation ?? []).map(({ en, ko }) => ({
    en: flat(en),
    ko,
  }));
  return {
    ...source,
    sentences: sentenceSpans(source.text).map(([start, end], index) => {
      const text = source.text.slice(start, end);
      const same = flat(text);
      return {
        index,
        start,
        end,
        text,
        tokens: tag(text),
        quoted: /["“”]/.test(text),
        spoken: /["“”]/.test(text) || inSpeech(source.text, start),
        ko: lines.find(({ en }) => en === same)?.ko ?? null,
      };
    }),
  };
}

/** 그 자리가 따옴표로 묶인 말의 가운데인가 — 말을 옮기다 말고 자르지 않는다 */
export function insideQuote(text: string, at: number): boolean {
  const before = text.slice(0, at);
  const count = (mark: string) => before.split(mark).length - 1;
  return count("“") > count("”") || count('"') % 2 === 1;
}

/** 글에 표시를 심는다 — 겹치지 않는 자리를 앞에서부터 */
export interface Insert {
  start: number;
  end: number;
  mark: string;
}
export function withMarks(text: string, inserts: readonly Insert[]): string {
  let out = "";
  let at = 0;
  for (const { start, end, mark } of [...inserts].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  )) {
    if (start < at) throw new Error("표시가 겹칩니다.");
    out += text.slice(at, start) + mark;
    at = end;
  }
  return out + text.slice(at);
}

/** 영어 낱말 뒤의 우리말 조사 — 소리로 읽었을 때 받침이 있는가 */
const FINAL =
  /(?:[lmn]|ng|le|ne|me|[aeiou][pktb]|ic|big|bag|ick|ack|ock|uck|eck|ome|ould|that|out|good|type)$/i;
const OPEN_ENDS =
  /(?:ate|ite|ute|ote|ake|ike|oke|ape|ope|iet|(?:ea|oa|ai|ee|ui)[tk])$/i;
export function josa(word: string, pair: `${string}/${string}`): string {
  const [closed, open] = pair.split("/");
  const last =
    word
      .replace(/[^A-Za-z가-힣]+$/, "")
      .split(/\s+/)
      .at(-1) ?? "";
  const hangul = /[가-힣]$/.exec(last)?.[0];
  if (hangul) {
    const code = (hangul.charCodeAt(0) - 0xac00) % 28;
    // «로» 는 ㄹ 받침 뒤에도 쓴다
    return `${word}${code && !(open === "로" && code === 8) ? closed : open}`;
  }
  const has = FINAL.test(last) && !OPEN_ENDS.test(last);
  const liquid = /(?:l|le)$/i.test(last);
  return `${word}${has && !(open === "로" && liquid) ? closed : open}`;
}
