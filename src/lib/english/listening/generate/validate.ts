/**
 * AI 가 낸 듣기 대본 · 문항의 검증기 — 여기서 걸리면 저장까지 가지 않는다. 음성은 문장마다 돈이 들어, 읽힐 글의 흠(화자 이름표 ·
 * 괄호 지문 · 한글)도 여기서 막는다. 거절되면 사유를 되먹여 한 번 고쳐 쓰게 한다(`script.ts` — 지문 생성과 같은 방식).
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { EnglishDraftIssue } from "@/contracts/english.contract";
import {
  LISTENING_CHOICE_COUNT,
  listeningScriptDraftSchema,
  type ListeningGenerateRequest,
  type ListeningScriptDraft,
} from "@/contracts/englishListeningGenerate.contract";
import { normalizeEnglishText } from "../../validate";
import { arithmeticIssues, missingEvidence } from "./arithmetic";
import { listeningWordRange } from "./levels";
import type { ListeningItemPlan } from "./prompt";

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
const CHOICE_NUMBER = /^\s*(?:[①-⑤]|[1-5][.)]\s)\s*/;
const SPEAKER_WORDS: Record<string, string> = {
  man: "M",
  woman: "W",
  boy: "B",
  girl: "G",
};
/** 두 사람이 있어야 물음이 서는 유형 */
const DIALOGUE_ONLY = new Set(["relationship", "reply"]);
const MAX_LINES = 24;
const MAX_WORDS_PER_LINE = 45;

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const clean = (value: unknown) =>
  typeof value === "string" ? normalizeEnglishText(value) : "";
const key = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}$€£%]+/gu, " ")
    .trim();
export const countWords = (text: string) =>
  text.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word)).length;
/** 한 줄의 문장 수 — 호칭 · 오전 오후의 점은 문장 끝이 아니다. */
const countSentences = (text: string) =>
  text
    .replace(/\b(?:Mr|Mrs|Ms|Dr|St|a\.m|p\.m)\./gi, "")
    .split(/[.!?]+["”’']?(?=\s|$)/)
    .filter((part) => /[A-Za-z0-9]/.test(part)).length;

/** 모델이 흔히 내는 꼴 차이만 받아 준다 — «③» · "3" → 3, 보기 앞 번호, «Man» → M. 뜻은 바꾸지 않는다. */
export function coerceListeningScript(value: unknown): unknown {
  const draft = record(value);
  return {
    title: clean(draft.title).slice(0, 80),
    items: list(draft.items).map((raw) => {
      const item = record(raw);
      const answer =
        typeof item.answer === "string"
          ? "①②③④⑤".indexOf(item.answer.trim()) + 1 || Number(item.answer)
          : item.answer;
      return {
        type: item.type,
        prompt: clean(item.prompt),
        lines: list(item.lines).map((rawLine) => {
          const line = record(rawLine);
          const speaker = String(line.speaker ?? "").trim();
          return {
            speaker: SPEAKER_WORDS[speaker.toLowerCase()] ?? speaker,
            text: clean(line.text),
            translation: clean(line.translation),
          };
        }),
        choices: list(item.choices).map((choice) =>
          clean(choice).replace(CHOICE_NUMBER, ""),
        ),
        answer,
        explanation:
          typeof item.explanation === "string" ? item.explanation.trim() : "",
        evidence: (typeof item.evidence === "string"
          ? [item.evidence]
          : list(item.evidence)
        ).map(clean),
      };
    }),
  };
}
type Coerced = {
  title: string;
  items: {
    type: unknown;
    prompt: string;
    lines: { speaker: string; text: string; translation: string }[];
    choices: string[];
    answer: unknown;
    explanation: string;
    evidence: string[];
  }[];
};

export type ListeningScriptVerdict =
  | { ok: true; draft: ListeningScriptDraft }
  | { ok: false; issues: EnglishDraftIssue[] };

export function validateListeningScript(
  value: unknown,
  request: Pick<ListeningGenerateRequest, "grade" | "difficulty">,
  plan: readonly ListeningItemPlan[],
): ListeningScriptVerdict {
  const { title, items } = coerceListeningScript(value) as Coerced;
  const issues: EnglishDraftIssue[] = [];
  const words = listeningWordRange(request.grade, request.difficulty);
  if (!title)
    issues.push({ question: null, message: "자료 이름(title)이 없습니다." });
  if (items.length !== plan.length)
    issues.push({
      question: null,
      message: `문항이 ${plan.length}개여야 하는데 ${items.length}개입니다.`,
    });
  const scripts = new Set<string>();
  const built = items.map((item, index) => {
    const add = (message: string) => issues.push({ question: index, message });
    const { lines } = item;
    if (plan[index] && item.type !== plan[index].type)
      add(`유형이 "${plan[index].type}" 이어야 합니다.`);
    if (!HANGUL.test(item.prompt)) add("발문(prompt)이 한국어가 아닙니다.");
    if (!HANGUL.test(item.explanation))
      add("해설(explanation)이 비었거나 한국어가 아닙니다.");

    // ── 대본
    if (!lines.length) add("대본(lines)이 비었습니다.");
    if (lines.length > MAX_LINES)
      add(`대본이 ${lines.length}줄입니다 — ${MAX_LINES}줄까지입니다.`);
    lines.forEach((line, at) => {
      const where = `대본 ${at + 1}째 줄`;
      if (!["M", "W", "B", "G"].includes(line.speaker))
        add(
          `${where}의 speaker 가 M · W · B · G 가 아닙니다(«${line.speaker.slice(0, 20)}»).`,
        );
      if (!/[A-Za-z0-9]/.test(line.text)) add(`${where}의 text 가 비었습니다.`);
      if (HANGUL.test(line.text)) add(`${where}의 text 에 한글이 있습니다.`);
      if (/[[\]()<>{}*_#]/.test(line.text))
        add(
          `${where}의 text 에 괄호 지문이나 표시가 있습니다 — 읽을 글만 씁니다.`,
        );
      if (/^(?:[MWBG]|man|woman|boy|girl)\s*:/i.test(line.text))
        add(`${where}의 text 가 화자 이름표로 시작합니다.`);
      if (countWords(line.text) > MAX_WORDS_PER_LINE)
        add(
          `${where}이 ${MAX_WORDS_PER_LINE}단어를 넘습니다 — 문장을 나눕니다.`,
        );
      if (countSentences(line.text) > 2)
        add(`${where}에 문장이 셋 이상입니다 — 한 줄에 한 문장씩 나눕니다.`);
      if (!HANGUL.test(line.translation))
        add(`${where}의 translation 이 비었거나 한국어가 아닙니다.`);
    });
    const total = lines.reduce((sum, line) => sum + countWords(line.text), 0);
    if (lines.length && (total < words.min || total > words.max))
      add(
        `대본이 ${total}단어입니다 — ${words.min} ~ ${words.max}단어여야 합니다.`,
      );
    const speakers = new Set(lines.map((line) => line.speaker));
    if (speakers.size > 2) add("말하는 사람이 셋 이상입니다 — 둘까지입니다.");
    if (speakers.size < 2 && DIALOGUE_ONLY.has(String(item.type)))
      add("이 유형은 두 사람의 대화여야 합니다.");
    const script = key(lines.map((line) => line.text).join(" "));
    if (script && scripts.has(script)) add("다른 문항과 대본이 같습니다.");
    scripts.add(script);

    // ── 보기 · 정답
    if (item.choices.length !== LISTENING_CHOICE_COUNT)
      add(
        `보기가 ${LISTENING_CHOICE_COUNT}개여야 하는데 ${item.choices.length}개입니다.`,
      );
    if (item.choices.some((choice) => !choice)) add("빈 보기가 있습니다.");
    const seen = new Map<string, number>();
    item.choices.forEach((choice, at) => {
      const same = seen.get(key(choice));
      if (choice && same !== undefined)
        add(`보기 ${same + 1}번과 ${at + 1}번이 같습니다.`);
      else seen.set(key(choice), at);
    });
    const answer = item.answer;
    const answerOk =
      typeof answer === "number" &&
      Number.isInteger(answer) &&
      answer >= 1 &&
      answer <= LISTENING_CHOICE_COUNT;
    if (!answerOk) add("정답(answer)이 1 ~ 5 의 숫자가 아닙니다.");
    if (item.type === "reply") {
      if (item.choices.some((choice) => HANGUL.test(choice)))
        add("응답 유형의 보기는 모두 영어여야 합니다.");
      const right = answerOk ? key(item.choices[answer - 1] ?? "") : "";
      if (right && ` ${script} `.includes(` ${right} `))
        add("정답 보기의 문장이 대본에 그대로 나옵니다.");
    }

    if (item.type === "number" && answerOk)
      arithmeticIssues({ ...item, answer }).forEach(add);

    // ── 근거 — 대본의 이어진 글이어야 하고, 그 글이 걸친 문장들로 바꾼다
    const withIds = lines.map((line) => ({ ...line, id: randomUUID() }));
    const evidence = new Set<string>();
    if (!item.evidence.some(Boolean)) add("근거(evidence)가 없습니다.");
    for (const quote of item.evidence.filter(Boolean)) {
      const found = linesOfQuote(withIds, quote);
      if (!found.length)
        add(
          `근거 «${quote.slice(0, 60)}» 가 대본에 없습니다 — lines 의 text 를 그대로 복사합니다.`,
        );
      found.forEach((id) => evidence.add(id));
    }
    if (item.type === "number" && answerOk)
      missingEvidence({
        lines,
        explanation: item.explanation,
        answerText: item.choices[answer - 1] ?? "",
        evidence: new Set(
          withIds.flatMap(({ id }, at) => (evidence.has(id) ? [at] : [])),
        ),
      }).forEach((at) => evidence.add(withIds[at].id));
    return {
      type: item.type,
      prompt: item.prompt,
      lines: withIds,
      choices: item.choices,
      answer,
      explanation: item.explanation,
      evidenceLineIds: withIds
        .filter((line) => evidence.has(line.id))
        .map((line) => line.id),
    };
  });
  if (issues.length) return { ok: false, issues };
  // 자료 이름은 학생에게도 보인다 — «수영장» 이 장소 문항의 정답인데 이름에 들어간 초안이 나왔다(l2 시범)
  const leaks = items.some(({ choices, answer }) =>
    key(title).includes(key(choices[Number(answer) - 1])),
  );
  const parsed = listeningScriptDraftSchema.safeParse({
    title: leaks ? `${request.grade} 듣기 ${items.length}문항` : title,
    items: built,
  });
  if (parsed.success) return { ok: true, draft: parsed.data };
  return { ok: false, issues: contractIssues(parsed.error) };
}

/** 인용이 걸친 문장들 — 한 문장 안이거나, 이어진 문장들을 한 칸으로 이은 글 안이어야 한다. */
function linesOfQuote(
  lines: readonly { id: string; text: string }[],
  quote: string,
): string[] {
  const single = lines.find((line) => line.text.includes(quote));
  if (single) return [single.id];
  const joined = lines.map((line) => line.text).join(" ");
  const start = joined.indexOf(quote);
  if (start < 0) return [];
  const end = start + quote.length;
  let at = 0;
  return lines.flatMap((line) => {
    const from = at;
    const to = from + line.text.length;
    at = to + 1;
    return from < end && to > start ? [line.id] : [];
  });
}
/** 위에서 못 본 꼴의 흠(길이 상한 따위) — 문항 번호와 칸 이름만 낸다. */
function contractIssues(error: z.ZodError): EnglishDraftIssue[] {
  return error.issues.map(({ path }) => ({
    question: path[0] === "items" ? Number(path[1]) : null,
    message: `${path.slice(path[0] === "items" ? 2 : 0).join(".")} 칸이 형식에 맞지 않습니다.`,
  }));
}
