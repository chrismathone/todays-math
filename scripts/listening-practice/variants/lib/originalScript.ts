/**
 * 원본 대본 PDF(`pdftotext -layout` 글)를 문항별 영어 말 차례로 나눈다 — 겹침 · 길이를 재는 데만 쓴다.
 *
 * 🔴 이 모듈은 원본 글을 **읽기만** 한다. 원본 글을 파일로 쓰거나 보고서에 옮기지 않는다
 *    (보고서에는 번호 · 유형 · 수치만).
 *
 * 대본 꼴: «N번 …발문…» 머리 → `M:` · `W:` 말 차례(들여 쓴 다음 줄은 이어지는 글) →
 * 쪽 바닥 «- N -   ⓒ…» 줄. `[Pause]` · `[Cellphone rings.]` 같은 무대 지시는 말이 아니어서 뺀다.
 *
 * 묶음 머리 «【19-20】 …»(2026-12-11 · 원본 24회차 전수): 머리 바로 뒤에 말 차례가 오면 한 담화 두 문항이다
 * (고2 · 고3 — 담화 → «19번 발문» → «20번 발문»). 그 담화는 앞 번호(19)의 것이고 뒤 번호(20)는 말이 없다.
 * 머리 뒤에 «16번»이 바로 오면(고1 · 중1 · 중2 · 중3) 문항마다 제 대화가 있다.
 * 묶음 머리를 갈라 읽지 않으면 담화가 앞 문항(18번 상황 설명)에 붙는다 — 같은 번호 겹침 · 길이가 틀어진다.
 */
import { execFileSync } from "node:child_process";

export interface ScriptLine {
  speaker: string;
  en: string;
}
export interface ScriptItem {
  number: number;
  lines: ScriptLine[];
}

const ITEM_HEAD = /^\s*(\d{1,2})번(?:\s|$)/;
const GROUP_HEAD = /^\s*【\s*(\d{1,2})\s*[-~∼]\s*(\d{1,2})\s*】/;
const TURN = /^\s*([MWBG]):\s?(.*)$/;
const FOOTER = /^\s*-\s*\d+\s*-\s/;
const HANGUL = /[가-힣]/;
const BLANK_ANSWER = /^_{5,}$/;

/** 무대 지시 `[…]` 를 지우고 빈칸을 다듬는다. */
export function stripStageDirections(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseOriginalScript(text: string): ScriptItem[] {
  const items: ScriptItem[] = [];
  let current: ScriptItem | null = null;
  let currentLine: ScriptLine | null = null;
  for (const raw of text.split(/\r?\n/)) {
    if (FOOTER.test(raw)) {
      currentLine = null;
      continue;
    }
    const group = GROUP_HEAD.exec(raw);
    if (group) {
      // 묶음의 첫 번호로 미리 연다 — 담화가 머리 바로 뒤에 오면 이 문항의 것이다.
      current = { number: Number(group[1]), lines: [] };
      items.push(current);
      currentLine = null;
      continue;
    }
    const head = ITEM_HEAD.exec(raw);
    if (head) {
      const number = Number(head[1]);
      // 묶음 머리로 미리 연 같은 번호면 그대로 잇는다(담화가 이미 있거나, 이제 대화가 온다).
      if (current?.number !== number) {
        current = { number, lines: [] };
        items.push(current);
      }
      currentLine = null;
      continue;
    }
    if (!current) continue;
    const turn = TURN.exec(raw);
    if (turn) {
      const en = stripStageDirections(turn[2]);
      // 답 칸(«M: ______» · 빈 «M:»)은 말이 아니다.
      if (!en || BLANK_ANSWER.test(en.replace(/\s/g, ""))) {
        currentLine = null;
        continue;
      }
      currentLine = { speaker: turn[1], en };
      current.lines.push(currentLine);
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      currentLine = null;
      continue;
    }
    // 들여 쓴 이어지는 줄 — 한글(발문 · 안내 · 머리)이 없는 영어 글만 앞 말 차례에 붙인다.
    if (currentLine && !HANGUL.test(trimmed) && /^\s{2,}/.test(raw)) {
      currentLine.en = stripStageDirections(`${currentLine.en} ${trimmed}`);
    }
  }
  return items.filter((item) => item.lines.length > 0);
}

/** 원본 대본 PDF 를 그 자리에서 글로 읽는다(파일로 남기지 않는다). */
export function readOriginalScriptPdf(pdfPath: string): ScriptItem[] {
  const text = execFileSync("pdftotext", ["-layout", pdfPath, "-"], {
    maxBuffer: 16 * 1024 * 1024,
  }).toString("utf8");
  return parseOriginalScript(text);
}
