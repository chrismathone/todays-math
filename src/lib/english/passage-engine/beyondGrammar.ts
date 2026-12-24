/**
 * 중학교 글에 든 어려운 문법을 센다 — 관계사절 · 완료 · 수동 · 분사구문 · 가정법. 쓰는 이가 익힐 문법을 살리다 보면 윗학년의 구문이
 * 섞이고, 읽기 학년(문장 길이와 음절)은 그것을 보지 못한다.
 *
 * 낱말 사전(`item-engine/lexicon`)과 규칙만 쓴다. 애매하면 세지 않는다 — 놓치는 쪽이 멀쩡한 글을 돌려보내는 것보다 낫다. 상한은 실제
 * 중1 · 중2 교과서 본문에 대어 정했다(`middle.ts` 의 `HARD_GRAMMAR_MAX`).
 */
import { ADJECTIVES, verbReadings } from "../item-engine/lexicon";
import { splitSentences } from "../text/words";

export const HARD_GRAMMAR = {
  relative: "관계사절",
  perfect: "완료",
  passive: "수동태",
  participial: "분사구문",
  unreal: "가정법",
} as const;
export type HardGrammar = keyof typeof HARD_GRAMMAR;

const isPp = (word: string) =>
  word !== "been" && verbReadings(word).some(({ forms }) => forms.has("pp"));
const isPpOrBeen = (word: string) => word === "been" || isPp(word);
/** 상태를 말하는 말로 먼저 배우는 분사 — be interested in · be made of 는 수동태로 세지 않는다 */
const STATE = new Set(
  (
    "interested excited tired surprised worried bored scared pleased shocked married closed lost born done gone finished broken " +
    "called named made used known covered filled crowded located hurt ready set open left"
  ).split(" "),
);
const ADVERB =
  "(?:(?:not|never|ever|already|just|also|always|often|still|all|both|[a-z]+ly) ){0,2}";
const BE = "(?:am|is|are|was|were|be|been|being|isn't|aren't|wasn't|weren't)";
const HAVE = "(?:have|has|had|haven't|hasn't|hadn't|i've|you've|we've|they've)";
/** 앞말이 되지 못하는 말 — 이 뒤의 who · which · that 은 물음이나 이름 자리다 */
const NOT_HEAD = new Set(
  (
    "know knew see saw wonder think thought say said tell told ask asked believe hope feel felt find found show guess " +
    "remember learn sure glad happy sorry afraid me you him her us them it so is are was were be and but or oh wow hey first on in at of"
  ).split(" "),
);
/** 이 뒤의 낱말은 이름이다 — «a book that has»의 book 을 동사(예약하다)로 읽지 않게 */
const BEFORE_NOUN = new Set(
  "a an the my your his her its our their this that these those some any many few two three four other another every each no".split(
    " ",
  ),
);
const VERBISH =
  /^(?:am|is|are|was|were|can|could|will|would|may|must|should|has|have|had|do|does|did|don't|doesn't|didn't|can't|couldn't)$/;

export interface HardGrammarHit {
  kind: HardGrammar;
  text: string;
}
export function hardGrammarIn(texts: readonly string[]): HardGrammarHit[] {
  const hits: HardGrammarHit[] = [];
  for (const sentence of texts.flatMap(splitSentences)) {
    const line = sentence.replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
    const low = line.toLowerCase();
    const add = (kind: HardGrammar, text: string) => hits.push({ kind, text });

    for (const [text, word] of low.matchAll(
      new RegExp(`\\b${HAVE} ${ADVERB}([a-z]+)\\b`, "g"),
    ))
      // I’ve got a pen 은 «가지고 있다»다
      if (isPpOrBeen(word) && word !== "got") add("perfect", text);
    for (const [text, word] of low.matchAll(
      new RegExp(`\\b${BE} ${ADVERB}([a-z]+)\\b`, "g"),
    ))
      if (isPp(word) && !STATE.has(word) && !ADJECTIVES.has(word))
        add("passive", text);
    for (const [, first, before, comma, pronoun, after] of low.matchAll(
      /(?:\b([a-z']+) )?\b([a-z']+)(,?) (who|which|whose|whom|that) ([a-z']+)/g,
    )) {
      const named = BEFORE_NOUN.has(first) || ADJECTIVES.has(first);
      if (NOT_HEAD.has(before) || (verbReadings(before).length && !named))
        continue;
      // that 은 «앞말 + that + 동사»일 때만 — «told my mom that she …» 는 목적절이다
      if (
        pronoun === "that" &&
        (comma ||
          (!VERBISH.test(after) &&
            !verbReadings(after).some(({ forms }) => forms.has("s"))))
      )
        continue;
      add("relative", `${before}${comma} ${pronoun} ${after}`);
    }
    if (
      /^(?!During|Morning|Evening|Nothing|Something|Everything|Anything|According|Including|Following|Regarding)[A-Z][a-z]+ing\b[^,;:]*, /.test(
        line,
      ) &&
      verbReadings(low.split(" ")[0]).some(({ forms }) => forms.has("ing")) &&
      // Making a game was hard, but … 는 동명사 주어다
      !/\b(?:is|are|was|were|can|will|has|does|did)\b/.test(low.split(",")[0])
    )
      add("participial", line.split(",")[0]);
    if (
      /\bif\b.*\b(?:would|could|might)\b/.test(low) &&
      /\bif\b[^,]*\b(?:were|had|[a-z]+ed|went|knew|saw)\b/.test(low)
    )
      add("unreal", line.slice(0, 60));
  }
  return hits;
}
