/**
 * 오늘 영어 «문제 추출» — 쪽 인식 뒤 수학과 같은 두 확인(2026-12-08 원장님 «수학 «문제 추출»에만 있는 두 기능을 영어에도
 * 넣는다»). 판단은 여기 순수 함수에 두고, 작업실(`StudioView`)은 배선만 한다. 대기열 · 재시도는 수학 것(`useStudioAi`)을 탄다.
 *
 *  ⑴ 거꾸로 스캔된 쪽 — 쪽 인식 응답이 `upsideDown` 이면 수학처럼 그 결과를 넣지 않고 쪽을 한 번만 180° 돌려 그 쪽만 다시
 *     인식한다(AI 한 번 더). 영어는 쪽 나누기(②)가 번호표를 찍은 쪽 그림 위에서 일어나 뒤집힌 쪽은 ② 부터 쓸모가 없다 — 그래서
 *     수학처럼 문항 읽기의 과반이 아니라 쪽 인식 응답에서 받는다. 그 쪽에 이미 영역 · 문항이 있으면 돌리지 않고 경고한다
 *     (`studioEnglishPageHasWork` — 수학도 그 쪽에 이번 인식이 만들지 않은 문항이 있으면 돌리지 않는다).
 *  ⑵ PDF 글자층 대조 — 글자층이 있는 쪽이면, 그 쪽 문항 · 머리 읽기가 다 끝난 뒤 읽은 글을 모아(`studioEnglishPageReadText`)
 *     수학 검사기(`validateOcrAgainstTextLayer`)로 견준다(`studioEnglishTextLayerWarning`). 추가 AI 호출은 없다. 영어 시험지의
 *     글자층은 거의 영어 낱말이라 영어 낱말도 센다(`latinWords` — 한글 낱말만 세면 지문이 통째로 빠져도 경고가 안 선다).
 *     문턱(60%) · 신호 부족(낱말 10개) · 경고 문구는 수학 그대로다.
 * 수학 쪽 뿌리(`mathgen` · `useStudioAi`)는 이 파일을 부르지 않는다(영어 울타리 — 영어가 수학 함수를 부르는 방향만).
 */
import type {
  EnglishExtractGroupFields,
  EnglishExtractQuestionFields,
} from "@/contracts/englishExtract.contract";
import {
  validateOcrAgainstTextLayer,
  type TextLayerWarning,
} from "@/lib/mathgen/textLayerValidator";
import type {
  StudioEnglishHeadRead,
  StudioEnglishRegion,
} from "./studioEnglishExtract";
import type { StudioCrop } from "./studioHelpers";
import { studioPageKey } from "./studioPageOrder";

/**
 * 그 쪽에 이미 영역 · 문항이 있나 — 있으면 뒤집힌 쪽을 돌리지 않는다. 고친 영역 · 손으로 그린 문항만이 아니라 고치지 않은
 * 영역도 센다: 돌리면 좌표가 뒤집혀 옛 영역이 새 영역과 짝을 못 짓고, 그 문항의 읽은 칸(손으로 고친 칸 포함) · 검수 표시가
 * 사라진다. 처음 인식하는 쪽(빈 쪽으로 끝났던 쪽 포함)은 돌린다.
 */
export function studioEnglishPageHasWork(
  pages: Readonly<Record<string, readonly StudioEnglishRegion[]>>,
  crops: readonly StudioCrop[],
  pageKey: string,
): boolean {
  return (
    Boolean(pages[pageKey]?.length) ||
    crops.some(
      (crop) =>
        studioPageKey(crop) === pageKey ||
        Boolean(
          crop.english?.parts.some((part) => studioPageKey(part) === pageKey),
        ),
    )
  );
}

/** 밑줄 표기(`<u>…</u>`)를 걷는다 — 글자층에는 없다. */
const plain = (text: string) => text.replace(/<\/?u>/g, "");

/** 문항 칸의 보이는 글 — 발문 · 주어진 문장 · 도표 설명 · 지문 · 각주 · 상자 · 보기 · 답 줄 */
function questionText(fields: EnglishExtractQuestionFields): string[] {
  return [
    fields.prompt,
    fields.given,
    fields.figure ?? "",
    fields.passage,
    ...fields.notes,
    ...(fields.boxes ?? []).flatMap((box) => [box.label, box.text]),
    ...fields.options,
    ...(fields.answerLines ?? []),
  ];
}
/** 머리 칸의 보이는 글 — 발문 줄 · 공통 지문 · 각주 */
const headText = (fields: EnglishExtractGroupFields) => [
  fields.instruction,
  fields.passage,
  ...fields.notes,
];

/**
 * 그 쪽의 읽은 글 — 그 쪽에 본문 조각이 있는 문항의 칸과, 그 쪽에 조각이 있는 머리의 칸(머리마다 한 번). 다 끝났을 때만 낸다:
 * 그 쪽 문항 하나라도 읽는 중(`busy`)이거나, 본문 · 머리를 아직 안 읽었으면 null. 그 쪽에 문항이 없어도 null.
 * 읽기에 실패한 문항은 안 읽은 문항과 같다 — 다시 시도해 읽힐 때까지 견주지 않는다(카드가 실패를 이미 알린다).
 */
export function studioEnglishPageReadText(
  crops: readonly StudioCrop[],
  heads: Readonly<Record<string, StudioEnglishHeadRead>> | undefined,
  pageKey: string,
  busy: (cropId: string) => boolean,
): string | null {
  const texts: string[] = [];
  const seenHeads = new Set<string>();
  let found = false;
  for (const crop of crops) {
    const english = crop.english;
    if (!english) continue;
    const here = english.parts.filter(
      (part) => studioPageKey(part) === pageKey,
    );
    if (!here.length) continue;
    found = true;
    if (busy(crop.id)) return null;
    if (here.some((part) => part.role === "own")) {
      if (!english.read) return null;
      texts.push(...questionText(english.read.fields));
    }
    for (const part of here) {
      if (part.role !== "group" || !part.group || seenHeads.has(part.group))
        continue;
      seenHeads.add(part.group);
      const head = heads?.[part.group];
      if (!head) return null;
      texts.push(...headText(head.fields));
    }
  }
  return found ? plain(texts.filter(Boolean).join("\n")) : null;
}

/** 읽은 글을 쪽의 PDF 글자층과 견준다 — 수학 검사기 그대로, 영어 낱말도 센다. 글자층이 없으면(스캔) null. */
export const studioEnglishTextLayerWarning = (
  text: string,
  referenceText: string,
): TextLayerWarning | null =>
  validateOcrAgainstTextLayer(text, referenceText, { latinWords: true });
