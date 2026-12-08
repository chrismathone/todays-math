import { parseTextbookMarkdown } from "../render/markdown";

// Keep the place of math and name slots for boundary and sentence tests.
const placeholder = "\uFFFC";
const nameSlot = /\{s[12](?:\|(?:이\/가|은\/는|을\/를|과\/와|아\/야))?\}/g;
interface MarkdownNode {
  type: string;
  children?: MarkdownNode[];
  position?: { start: { offset: number }; end: { offset: number } };
}
type Replacement = { start: number; end: number; text: string };

function applyReplacements(
  source: string,
  replacements: Replacement[],
): string {
  let result = "";
  let cursor = 0;
  for (const { start, end, text } of replacements.sort(
    (a, b) => a.start - b.start,
  )) {
    result += source.slice(cursor, start) + text;
    cursor = end;
  }
  return result + source.slice(cursor);
}

export function inspectSpeech(markdown: string) {
  const tree = parseTextbookMarkdown(markdown) as MarkdownNode;
  const math: string[] = [];
  const bold: string[] = [];
  const mathRanges: Replacement[] = [];
  const boldDelimiters: Replacement[] = [];
  let unsupportedMarkup = markdown.includes(placeholder);

  function visit(node: MarkdownNode) {
    const range = node.position;
    if (node.type === "inlineMath" && range) {
      const token = markdown.slice(range.start.offset, range.end.offset);
      // The dialogue contract admits inline $…$ only.
      if (token.startsWith("$$") || token.endsWith("$$"))
        unsupportedMarkup = true;
      math.push(token);
      mathRanges.push({
        start: range.start.offset,
        end: range.end.offset,
        text: placeholder,
      });
    } else if (node.type === "strong" && range) {
      const token = markdown.slice(range.start.offset, range.end.offset);
      if (!token.startsWith("**") || !token.endsWith("**"))
        unsupportedMarkup = true;
      else
        boldDelimiters.push(
          { start: range.start.offset, end: range.start.offset + 2, text: "" },
          { start: range.end.offset - 2, end: range.end.offset, text: "" },
        );
      bold.push(token);
    } else if (!["root", "paragraph", "text"].includes(node.type)) {
      unsupportedMarkup = true;
    }
    node.children?.forEach(visit);
  }
  visit(tree);

  const outsideMath = applyReplacements(markdown, mathRanges);
  const slots = outsideMath.match(nameSlot) ?? [];
  const visible = applyReplacements(markdown, [
    ...mathRanges,
    ...boldDelimiters,
  ])
    .replace(nameSlot, placeholder)
    .normalize("NFC");

  return {
    outsideMath,
    math,
    bold: bold.sort(),
    slots,
    visible,
    prose: visible.replaceAll(placeholder, ""),
    numbers: (
      visible.match(
        /[+＋−－-]?[0-9０-９]+(?:[,，][0-9０-９]{3}(?![0-9０-９]))*(?:[.．][0-9０-９]+)?/g,
      ) ?? []
    ).sort(),
    unsupportedMarkup: unsupportedMarkup || /[*`]|<[a-z/]/i.test(visible),
    unpairedMath: outsideMath.includes("$"),
  };
}

const wordCharacter = /[\p{L}\p{M}\p{N}]/u;
export function phrasePositions(body: string, phrase: string): number[] {
  const result: number[] = [];
  const startsWithWord = wordCharacter.test(phrase[0]);
  const endsWithWord = wordCharacter.test(phrase.at(-1) ?? "");
  for (
    let start = body.indexOf(phrase);
    start >= 0;
    start = body.indexOf(phrase, start + phrase.length)
  ) {
    const end = start + phrase.length;
    if (startsWithWord && wordCharacter.test(body[start - 1] ?? "")) continue;
    if (endsWithWord && wordCharacter.test(body[end] ?? "")) continue;
    result.push(start);
  }
  return result;
}

const quotedText =
  /“[^”]*”|‘[^’]*’|「[^」]*」|『[^』]*』|«[^»]*»|"[^"]*"|'[^']*'/g;
const sentenceBreak =
  /(?<![0-9０-９])[.．]|[.．](?![0-9０-９])|[?？!！。]|\r?\n/g;

/** Match sentence boundaries in the speaker's own words, including adjacent sentences. */
export function speechEndings(visible: string) {
  const speaking = visible.replace(quotedText, placeholder);
  const result: { body: string; sentenceType: "question" | "statement" }[] = [];
  let cursor = 0;
  for (const punctuation of speaking.matchAll(sentenceBreak)) {
    const body = speaking.slice(cursor, punctuation.index).trim();
    if (body)
      result.push({
        body,
        sentenceType: /[?？]/.test(punctuation[0]) ? "question" : "statement",
      });
    cursor = punctuation.index + punctuation[0].length;
  }
  const final = speaking
    .slice(cursor)
    .trim()
    .replace(/[…,，:;]+$/u, "")
    .trimEnd();
  if (final) result.push({ body: final, sentenceType: "statement" });
  return result;
}

export function classifyEnding(
  body: string,
): "formal" | "haeyo" | "banmal" | "ambiguous" {
  if (body.endsWith(placeholder)) return "ambiguous";
  if (/[습읍](?:니다|니까)$/.test(body)) return "formal";
  const formalStem = /([가-힣])(?:니다|니까)$/.exec(body)?.[1];
  // Consonant ㅂ can be attached to the stem's last syllable (합니다, 입니까).
  if (formalStem && (formalStem.charCodeAt(0) - 0xac00) % 28 === 17)
    return "formal";
  if (
    /(?:죠|요)$/.test(body) &&
    !/(?:필요|개요|주요|중요|수요|동요|민요)$/.test(body)
  )
    return "haeyo";
  const questionStem = /([가-힣])까$/.exec(body)?.[1];
  if (questionStem && (questionStem.charCodeAt(0) - 0xac00) % 28 === 8)
    return "banmal";
  if (body.endsWith("야") && !/(?:분야|광야|시야|심야)$/.test(body))
    return "banmal";
  if (
    /(?:단다|란다|구나|거든|더라|잖아|볼래|갈게|볼게|줄게|할게|겠니|[았었됐봤왔했겠있없썼눴혔졌]어|보자|쓰자|하자|봐|해|돼|줘|써|같아|맞아|쉬워|지워|달라|불러|읽어|적어|가자|이니|[없했있이하괜찮그렇차례되많같치수]지|[가나되렸쳤졌왔렇같혔쉽었]네)$/.test(
      body,
    )
  )
    return "banmal";
  return "ambiguous";
}
