/**
 * 발문 — 밑줄 문항(어법 · 어휘)의 `<u>…</u>` 표기만 밑줄로 그린다(번호 ①~⑤ 는 선 밖 · 줄이 바뀐 구간도 한 밑줄).
 * 짝이 깨졌으면 어디까지가 밑줄인지 알 수 없으니 글자 그대로 둔다. 다른 유형의 표기도 글자 그대로(미리보기가 알린다).
 *
 * **지면(`EnglishPaper`)과 편집 화면(`EnglishQuestionView`)이 같이 쓴다** — 같은 문제는 같은 규칙으로 보인다.
 * 글꼴 · 밑줄의 굵기와 거리는 부르는 쪽의 `underlineClassName` 이 정한다(지면은 지면 글꼴, 화면은 앱 글꼴).
 * `markClassName` 을 주면 원문자(①~⑳)를 그 클래스의 span 으로 감싼다 — 앱 글꼴의 원문자는 글자보다 작게 그려져
 * 화면에서 키운다(원장님 2026-10-01 «발문과 문항번호 폰트 일치»). 지면 명조의 원문자는 글자와 크기가 같아 주지 않는다.
 * 글을 HTML 로 넣지 않는다 — `splitEnglishUnderline` 이 가른 조각을 글자로 그린다.
 *
 * 발문의 부정어(«일치하지 않는 것» · «적절하지 않은 것»)는 **굵은 밑줄**이다(원장님 2026-12-08 «수학이든, 영어든, 어떤 문제라도
 * 부정적인, «않는» 같은 경우 볼드 밑줄»). 어느 낱말인지는 수학과 같은 `lib/promptNegation.ts` 한 함수가 정한다.
 * 발문을 그리는 자리만 `emphasizeNegation` 을 켠다 — 지문 · 보기 · 각주의 글은 그대로다.
 */
import { Fragment, type ReactNode } from "react";

import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  isEnglishUnderlineType,
  splitEnglishUnderline,
  type EnglishUnderlinePart,
} from "@/lib/english/underline";
import { negationSpans, type NegationSpan } from "@/lib/promptNegation";

const CIRCLED = /([①-⑳])/;
/**
 * 굵은 밑줄의 굵기 — 칸에 바로 둔다(HWPX 는 계산된 굵기를 읽는다 · `hwpxLayout.ts`). 지면 머리의 발문 줄(600) 안에서도 더 굵다.
 */
const NEGATION_WEIGHT = { fontWeight: 700 } as const;

/** 원문자를 span 으로 감싼다 — 클래스가 없으면 글 그대로 */
export function EnglishMarkedText({
  text,
  markClassName,
}: {
  text: string;
  markClassName?: string;
}): ReactNode {
  if (!markClassName || !CIRCLED.test(text)) return text;
  return text.split(CIRCLED).map((piece, order) =>
    CIRCLED.test(piece) ? (
      <span className={markClassName} key={order}>
        {piece}
      </span>
    ) : (
      piece
    ),
  );
}

/**
 * 글 하나의 `<u>…</u>` 표기만 밑줄로 그린다 — 유형을 가리지 않는다. 오늘 영어 «문제 추출» ③(2026-12-08)이 읽은 칸에 쓴다:
 * 읽기는 인쇄된 밑줄을 모두 `<u>` 로 옮기므로 유형과 상관없이 밑줄이다. 다른 꺾쇠(`<script>` · `<b>` · 부등호)는 글자 그대로.
 */
export function EnglishUnderlineText({
  text,
  underlineClassName,
  markClassName,
  emphasizeNegation = false,
}: {
  text: string;
  underlineClassName?: string;
  markClassName?: string;
  /**
   * 발문이면 켠다 — 부정어를 굵은 밑줄로(이미 `<u>` 안이면 굵게만 더한다). ③ 검수 카드와 ④ 지면의 발문 칸 · 머리의 발문 줄이
   * 켠다. 지문 · 주어진 문장 · 보기 · 각주는 끈 채다(그 글의 «않는 것»은 발문이 아니다).
   */
  emphasizeNegation?: boolean;
}) {
  return (
    <EnglishUnderlineParts
      text={text}
      parts={splitEnglishUnderline(text)}
      underlineClassName={underlineClassName}
      markClassName={markClassName}
      emphasizeNegation={emphasizeNegation}
    />
  );
}

/** 오늘의 영어 문항의 발문 — 늘 발문이라 부정어 굵은 밑줄이 늘 켜져 있다(지면 · 편집 화면 · 학습지 같이) */
export default function EnglishPromptText({
  question,
  underlineClassName,
  markClassName,
}: {
  question: Pick<EnglishQuestion, "type" | "prompt">;
  underlineClassName?: string;
  markClassName?: string;
}) {
  return (
    <EnglishUnderlineParts
      text={question.prompt}
      parts={
        isEnglishUnderlineType(question.type)
          ? splitEnglishUnderline(question.prompt)
          : null
      }
      underlineClassName={underlineClassName}
      markClassName={markClassName}
      emphasizeNegation
    />
  );
}

/** 밑줄 아닌 조각을 부정어 자리에서 가른다 — 조각의 자리 `offset` 부터, 조각 밖으로 넘친 자리는 잘라 낸다 */
function negationPieces(
  text: string,
  offset: number,
  spans: readonly NegationSpan[],
): { text: string; negation: boolean }[] {
  const pieces: { text: string; negation: boolean }[] = [];
  let at = 0;
  for (const span of spans) {
    const start = Math.max(span.start - offset, at);
    const end = Math.min(span.end - offset, text.length);
    if (end <= start) continue;
    if (start > at)
      pieces.push({ text: text.slice(at, start), negation: false });
    pieces.push({ text: text.slice(start, end), negation: true });
    at = end;
  }
  if (at < text.length) pieces.push({ text: text.slice(at), negation: false });
  return pieces;
}

function EnglishUnderlineParts({
  text,
  parts,
  underlineClassName,
  markClassName,
  emphasizeNegation,
}: {
  text: string;
  parts: ReturnType<typeof splitEnglishUnderline>;
  underlineClassName?: string;
  markClassName?: string;
  emphasizeNegation: boolean;
}) {
  const shown: EnglishUnderlinePart[] = parts ?? [{ text, underline: false }];
  // 자리는 표기(`<u>`)를 걷은 글 위에서 잰다 — «일치하지 <u>않는</u> 것은?» 의 «않는» 뒤에 «것»이 온다
  const spans = emphasizeNegation
    ? negationSpans(shown.map((part) => part.text).join(""))
    : [];
  // 부정어가 없으면 마크업이 오늘 그대로다
  if (!parts && !spans.length)
    return <EnglishMarkedText text={text} markClassName={markClassName} />;
  const marked = (value: string) => (
    <EnglishMarkedText text={value} markClassName={markClassName} />
  );
  // 조각마다 표기를 걷은 글 위의 시작 자리
  const starts = shown.map((_, order) =>
    shown
      .slice(0, order)
      .reduce((length, part) => length + part.text.length, 0),
  );
  return (
    <>
      {shown.map((part, order) => {
        const start = starts[order]!;
        const end = start + part.text.length;
        const inside = spans.filter(
          (span) => span.start < end && span.end > start,
        );
        // 이미 밑줄인 조각에 부정어가 들면 그 밑줄 전체를 굵게 — 밑줄을 두 겹으로 그리지 않는다
        if (part.underline)
          return (
            <u className={underlineClassName} key={order}>
              {inside.length ? (
                <strong style={NEGATION_WEIGHT}>{marked(part.text)}</strong>
              ) : (
                marked(part.text)
              )}
            </u>
          );
        const body = inside.length
          ? negationPieces(part.text, start, inside).map((piece, index) =>
              piece.negation ? (
                <u className={underlineClassName} key={index}>
                  <strong style={NEGATION_WEIGHT}>{marked(piece.text)}</strong>
                </u>
              ) : (
                <Fragment key={index}>{marked(piece.text)}</Fragment>
              ),
            )
          : marked(part.text);
        return parts ? (
          <span key={order}>{body}</span>
        ) : (
          <Fragment key={order}>{body}</Fragment>
        );
      })}
    </>
  );
}
