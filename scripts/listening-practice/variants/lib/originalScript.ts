/**
 * 원본 대본 PDF(`pdftotext -layout` 글)를 문항별 영어 말 차례로 나눈다 — 겹침 · 길이를 재는 데만 쓴다.
 *
 * 🔴 이 모듈은 원본 글을 **읽기만** 한다. 원본 글을 파일로 쓰거나 보고서에 옮기지 않는다
 *    (보고서에는 번호 · 유형 · 수치만).
 *
 * 대본 꼴: «N번 …발문…» 머리 → `M:` · `W:` 말 차례(들여 쓴 다음 줄은 이어지는 글) →
 * 쪽 바닥 «- N -   ⓒ…» 줄. `[Pause]` · `[Cellphone rings.]` 같은 무대 지시는 말이 아니어서 뺀다.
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
    const head = ITEM_HEAD.exec(raw);
    if (head) {
      current = { number: Number(head[1]), lines: [] };
      items.push(current);
      currentLine = null;
      continue;
    }
    if (!current) continue;
    const turn = TURN.exec(raw);
    if (turn) {
      const en = stripStageDirections(turn[2]);
      if (BLANK_ANSWER.test(en.replace(/\s/g, ""))) {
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
