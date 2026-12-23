/**
 * 표에서 한 줄을 고르는 문항(도표 유형) — 원고는 글이다: 발문 끝의 «(표: 동아리 · 요일 · 장소)»가 칸 이름이고, 보기 «Chess · Monday · Library»가
 * 표의 한 줄이다. 화면은 시험지처럼 표로 보인다. 칸 수가 하나라도 다르면 표로 그리지 않고 글 그대로 둔다(null).
 */
import type { ListeningPracticeChoice } from "@/contracts/listeningPractice.contract";

export interface ChoiceTable {
  /** 칸 이름을 뗀 발문 */
  stem: string;
  head: string[];
  /** 보기마다 한 줄 */
  rows: string[][];
}

const HEAD = /\s*\(표: ([^()]+)\)\s*$/;
const cells = (text: string) => text.split(" · ").map((cell) => cell.trim());

export function choiceTable(
  stemKo: string,
  choices: readonly ListeningPracticeChoice[],
): ChoiceTable | null {
  const found = HEAD.exec(stemKo);
  if (!found) return null;
  const head = cells(found[1]!);
  const rows = choices.map((choice) =>
    choice.kind === "text" ? cells(choice.text) : [],
  );
  return head.length > 1 &&
    rows.every((row) => row.length === head.length && row.every(Boolean))
    ? { stem: stemKo.slice(0, found.index), head, rows }
    : null;
}
