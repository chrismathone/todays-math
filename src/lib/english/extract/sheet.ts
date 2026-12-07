/**
 * 오늘 영어 «문제 추출» ④ 양식 구성 · 출력의 지면 규칙(2026-12-08 원장님 «수학과 동일한 프로그래스»).
 *
 * 화면 · 인쇄 · PDF · HWPX 는 수학 ④(`WorksheetEditor`)를 그대로 쓴다. 영어에서 다른 것은 «지면에 영어 문항을 그리는 것»
 * 하나이고, 그 규칙의 순수한 부분이 여기 있다(그리는 부품은 `src/components/english/print/EnglishExtractQuestion.tsx`).
 *  ⑴ 같이 쓰는 머리([3~4] 발문 줄 · 공통 지문 · 각주)는 지면에서 같은 머리가 **잇달아** 붙은 문항 묶음마다 한 번,
 *     그 첫 문항 앞에 그린다. 발문 줄의 범위는 **지면의 새 번호**로 고쳐 쓴다. 떨어진 묶음은 묶음마다 다시 그린다.
 *  ⑵ 그림 모드 문항은 머리 조각까지 이어 붙인 한 장이다 — 머리를 따로 그리지 않고, 글 묶음을 끊는다.
 *  ⑶ 글 표기 — `<u>…</u>` 밑줄은 그리는 부품이 ③ 과 같은 `EnglishUnderlineText` 로 그린다. 다른 꺾쇠는 글자로 남는다.
 *     빈칸 `_____` · `(   )` · `[x/y]` 는 손대지 않는다. 배점은 데이터에만 있고 지면에 찍지 않는다(D-148 «배점 없음»).
 *
 * 순수 함수다 — 수학 쪽 뿌리는 이 파일을 부르지 않는다(영어 울타리).
 */
import type {
  EnglishExtractGroupFields,
  EnglishExtractQuestionFields,
} from "@/contracts/englishExtract.contract";

/** 지면에 그릴 같이 쓰는 머리 — 열쇠는 묶기의 머리 열쇠(`group.key`). */
export interface EnglishExtractSheetHead {
  key: string;
  fields: EnglishExtractGroupFields;
}

/** 지면 차례의 문항 하나 — 머리를 정하는 데 필요한 것만. */
export interface EnglishExtractSheetItem {
  mode: "text" | "image";
  /** 이 문항에 붙는 머리(차례대로). */
  heads: readonly EnglishExtractSheetHead[];
}

/** 지면 번호 범위 — «[5~6]», 하나면 «[5]». */
export const englishExtractRange = (from: number, to: number) =>
  from === to ? `[${from}]` : `[${from}~${to}]`;

/** 인쇄된 범위 «[3~4]» · «[ 20 ∼ 21 ]» · «[서술형 1~2]» · «[3-4]» — 발문 줄의 첫 범위 하나. */
const PRINTED_RANGE =
  /\[\s*(?:서술형\s*)?\d+\s*번?\s*[~∼～〜\-–—]\s*(?:서술형\s*)?\d+\s*번?\s*\]/;

/**
 * 발문 줄의 첫 범위를 지면 번호로 바꾼다. 범위가 인쇄되지 않은 줄(※ 안내)은 그대로 둔다 — 없는 번호를 지어 넣지 않는다.
 */
export function renumberEnglishExtractInstruction(
  instruction: string,
  from: number,
  to: number,
): string {
  return instruction.replace(PRINTED_RANGE, englishExtractRange(from, to));
}

/**
 * 지면 차례대로 — 문항마다 그 앞에 그릴 머리(범위는 지면 번호, 지면 번호는 차례 + 1).
 * 글 모드 문항이 앞 문항(글 모드)과 같은 머리를 쓰면 그 머리는 앞에서 이미 그렸다. 그림 모드 문항은 아무것도 그리지 않고
 * 묶음을 끊는다 — 그 한 장에 머리가 들어 있어, 뒤 글 문항이 머리를 다시 그린다.
 */
export function planEnglishExtractHeads(
  items: readonly EnglishExtractSheetItem[],
): EnglishExtractSheetHead[][] {
  const has = (index: number, key: string) => {
    const item = items[index];
    return item?.mode === "text" && item.heads.some((head) => head.key === key);
  };
  return items.map((item, index) => {
    if (item.mode !== "text") return [];
    return item.heads
      .filter((head) => !has(index - 1, head.key))
      .map((head) => {
        let last = index;
        while (has(last + 1, head.key)) last += 1;
        return {
          key: head.key,
          fields: {
            ...head.fields,
            instruction: renumberEnglishExtractInstruction(
              head.fields.instruction,
              index + 1,
              last + 1,
            ),
          },
        };
      });
  });
}

/** 표 보기의 칸 구분 — 계약: 표 보기는 칸을 « … » 로 잇는다. */
const CELL = /\s+(?:…|\.\.\.)\s+/;

/** 표 보기 — 머리줄과 칸. 머리줄이 없거나 칸 수가 머리줄과 안 맞는 보기가 있으면 null(보기 줄로 그린다). */
export function englishExtractOptionTable(
  question: Pick<EnglishExtractQuestionFields, "optionHeader" | "options">,
): { header: string[]; rows: string[][] } | null {
  const header = question.optionHeader;
  if (!header?.length || !question.options.length) return null;
  const rows = question.options.map((option) =>
    option.split(CELL).map((cell) => cell.trim()),
  );
  return rows.every((row) => row.length === header.length)
    ? { header: [...header], rows }
    : null;
}

/** 요약문 상자는 지문 뒤에 — 주어진 문장(삽입) · 주어진 글(순서)은 지문 앞이다. */
export const englishExtractGivenAfterPassage = (prompt: string) =>
  /요약/.test(prompt);
