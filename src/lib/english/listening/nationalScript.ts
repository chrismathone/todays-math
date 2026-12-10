/**
 * 전국 영어듣기능력평가 대본 PDF 의 글(`pdftotext -layout`)을 문항별로 읽는다(D-166 · 듣기평가 연습).
 *
 * 꼴: «N번 + 한국어 발문(줄을 넘기기도 한다)» 뒤에 화자 줄(`M:` · `W:` · `B:` · `G:`)이 온다.
 * 묶음 «【19-20】 …» 은 두 꼴이다 — 묶음 발문만 있고 문항마다 대화가 따로 오거나(중학 응답 고르기),
 * 묶음 머리 바로 뒤에 지문 하나가 오고 문항에는 발문만 있다(고등 «다음을 듣고, 물음에 답하시오.»). 뒤의 꼴은
 * 묶인 문항마다 같은 문장을 쓰고 `shared` 에 범위를 적는다(맞춤은 한 번만 한다).
 * 무대 지시(`[Pause]`)와 답 줄(`W: ____` · `Dorian: Selin, ____` · 밑줄이 글에 없는 `Dorian: Selin,`)은 소리가 없어 뺀다.
 * 쪽 바닥(쪽 번호 · ⓒ 줄) · 안내(ANN) · 신호 줄은 어느 문항에도 넣지 않는다.
 * 🔴 결정적 · 순수 함수다. 파일을 읽거나 저장하지 않는다(호출은 `scripts/listening-practice/`).
 */
import {
  parseListeningScript,
  type ListeningScriptSentence,
} from "./sentenceAlign";

export interface NationalScriptQuestion {
  number: number;
  promptKo: string;
  sentences: ListeningScriptSentence[];
  /** 묶음 지문 하나를 여러 문항이 같이 쓸 때 그 범위. */
  shared?: { from: number; to: number };
}

const HANGUL = /[가-힣]/;
const QUESTION_HEAD = /^\s*(\d{1,2})번\s*(.*)$/;
const GROUP_HEAD = /^\s*【\s*(\d{1,2})\s*[-~–]\s*(\d{1,2})\s*】\s*(.*)$/;
const SPEAKER_LINE = /^\s*(?:Man|Woman|Boy|Girl|M|W|B|G)\s*:/;
const STAGE = /\[[^\]]*\]/g;
const BLANK_LINE = /_{3,}/;
/**
 * 상황 설명 문항의 답 줄 «이름: 상대 이름,» · «호칭. 이름: 상대 이름,» — 밑줄이 선으로 그려진 대본에서는 글에 밑줄이
 * 없어 `BLANK_LINE` 이 못 거른다(고1 네 회차 20번, 검토 R2). 화자 표지(`M:` …)가 아닌 이름 표지 뒤에 이름 하나와
 * 쉼표만 있는 줄이다 — 음원에는 이 말이 없다.
 */
const ANSWER_LINE =
  /^\s*(?:(?:Mr|Mrs|Ms|Miss|Dr)\.\s*)?[A-Z][A-Za-z'-]*(?:\s+[A-Z][A-Za-z'-]*)?\s*:\s*(?:[A-Z][A-Za-z'-]*(?:\s+[A-Z][A-Za-z'-]*)?\s*,?)?\s*$/;
const silentLine = (line: string) =>
  BLANK_LINE.test(line) || (!SPEAKER_LINE.test(line) && ANSWER_LINE.test(line));
const squeeze = (value: string) => value.replace(/\s+/g, " ").trim();
const skipped = (line: string) =>
  line.includes("ⓒ") ||
  /^\s*-\s*\d+\s*-\s*$/.test(line) ||
  /^\s*시그널\b/.test(line) ||
  /^\s*ANN\s*:/.test(line);
const speech = (body: string[]) =>
  parseListeningScript(body.join("\n").replace(STAGE, " "));

export function parseNationalListeningScript(
  text: string,
): NationalScriptQuestion[] {
  type Group = { from: number; to: number; prompt: string[]; body: string[] };
  const out: {
    number: number;
    prompt: string[];
    body: string[];
    group: Group | null;
  }[] = [];
  let group: Group | null = null;
  let mode: "outside" | "group" | "groupBody" | "prompt" | "body" = "outside";
  for (const line of text.split(/\r?\n/)) {
    // 안내(ANN)의 이어진 한국어 줄은 아래 «한글 줄은 본문에 넣지 않는다»가 버린다.
    if (skipped(line) || silentLine(line)) continue;
    const groupHead = line.match(GROUP_HEAD);
    if (groupHead) {
      group = {
        from: Number(groupHead[1]),
        to: Number(groupHead[2]),
        prompt: [groupHead[3]],
        body: [],
      };
      mode = "group";
      continue;
    }
    const head = line.match(QUESTION_HEAD);
    if (head) {
      const number = Number(head[1]);
      const previous = out[out.length - 1];
      if (previous && number <= previous.number)
        throw new Error(
          `문항 번호가 차례를 벗어났습니다(${previous.number}번 뒤에 ${number}번).`,
        );
      const owner =
        group && number >= group.from && number <= group.to ? group : null;
      out.push({
        number,
        prompt: head[2].trim() ? [head[2]] : owner ? [...owner.prompt] : [],
        body: [],
        group: owner,
      });
      mode = "prompt";
      continue;
    }
    if (!line.trim()) continue;
    const speaks = SPEAKER_LINE.test(line) || line.trim().startsWith("[");
    if (mode === "group") {
      if (speaks) mode = "groupBody";
      else {
        if (HANGUL.test(line)) group!.prompt.push(line);
        continue;
      }
    }
    if (mode === "groupBody") {
      if (!HANGUL.test(line)) group!.body.push(line);
      continue;
    }
    if (mode === "prompt") {
      if (!speaks) {
        if (HANGUL.test(line)) out[out.length - 1].prompt.push(line);
        continue;
      }
      mode = "body";
    }
    if (mode === "body" && !HANGUL.test(line))
      out[out.length - 1].body.push(line);
  }
  return out.map(({ number, prompt, body, group: owner }) => {
    const question = { number, promptKo: squeeze(prompt.join(" ")) };
    // 제 대화가 없고 묶음에 지문이 있으면 그 지문을 같이 쓴다.
    return owner && owner.body.length && !body.length
      ? {
          ...question,
          sentences: speech(owner.body),
          shared: { from: owner.from, to: owner.to },
        }
      : { ...question, sentences: speech(body) };
  });
}
