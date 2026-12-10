/**
 * 받아쓰기 빈칸 → 낱말. 화면이 보낸 키는 칸 번호(`slot`) · 칸 안의 자리(`pos`)만 싣는다 — 어느 낱말의 것인지는 서버가
 * 그 판의 문장으로 받아쓰기 지면을 다시 지어(`buildDictation` — 화면이 받은 지면과 같은 함수) 가른다.
 *
 *  - 기본형: 빈칸 하나가 낱말 하나.
 *  - 심화형: 낱말 안의 부호(붙임표 · 아포스트로피 · 시각의 쌍점 · 소수점 · 천 단위 쉼표)로 칸이 나뉜다(`don` + `'` + `t`).
 *    띄어쓰기나 그 밖의 부호가 든 글 조각이 낱말의 경계다.
 */
import {
  buildDictation,
  itemNames,
  type DictationForm,
  type DictationSheet,
} from "../dictation";

export interface DictationWord {
  /** 견줄 꼴 — 소문자 · 굽은 따옴표는 곧게 */
  text: string;
  slots: number[];
}
export interface DictationWordMap {
  words: DictationWord[];
  /** 칸 → 낱말 차례 */
  wordOfSlot: number[];
  /** 칸마다 답(글자 수 · 바른 글자) */
  answers: string[];
}

const CONNECTOR = /^[-'’.,:]+$/;
const fold = (text: string) => text.toLowerCase().replace(/[’‘ʼ`´]/g, "'");

export function wordsOfSheet(sheet: DictationSheet): DictationWordMap {
  const words: DictationWord[] = [];
  const wordOfSlot: number[] = [];
  // 낱말 안 부호는 뒤에 칸이 또 와야 낱말에 든다(문장 끝 «.» 는 낱말이 아니다)
  let current: { text: string; pending: string; slots: number[] } | null = null;
  const close = () => {
    if (current?.slots.length)
      words.push({ text: fold(current.text), slots: current.slots });
    current = null;
  };
  for (const part of sheet.parts) {
    if (part.kind === "blank") {
      current ??= { text: "", pending: "", slots: [] };
      current.text += current.pending + (sheet.answers[part.slot] ?? "");
      current.pending = "";
      current.slots.push(part.slot);
      wordOfSlot[part.slot] = words.length;
    } else if (current && CONNECTOR.test(part.text))
      current.pending += part.text;
    else close();
  }
  close();
  return { words, wordOfSlot, answers: sheet.answers };
}

/** 그 판 · 그 문장의 낱말 지도 — 세트를 못 읽었으면(문장이 없음) null */
export function dictationWordMap(
  sentences: readonly { index: number; speaker: string; en: string }[],
  index: number,
  form: DictationForm,
): DictationWordMap | null {
  const sentence = sentences.find((x) => x.index === index);
  if (!sentence) return null;
  return wordsOfSheet(buildDictation(sentence.en, form, itemNames(sentences)));
}
