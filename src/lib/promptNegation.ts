/**
 * 발문의 부정어 — 굵은 밑줄 자리(원장님 2026-12-08 «수학이든, 영어든, 어떤 문제라도 부정적인, «않는» 같은 경우 볼드 밑줄을
 * 같이 적용»). **수학 · 영어가 이 함수 하나로 가른다** — 수학 본문은 `remarkNegationEmphasis`(`components/math`),
 * 영어 발문은 `EnglishUnderlineText` 의 `emphasizeNegation`(`components/english`)이 부른다.
 *
 * 규칙: 부정어가 **«… 것» 바로 앞**에 올 때만이다(«옳지 않은 것은?» · «아닌 것의 개수는?»). 수학은 본문 한 덩어리에 발문 ·
 * 조건 · 서술이 섞여 있어(«0이 아닌 실수» · «사용하지 않고») «것» 앞으로 좁혀야 발문만 남는다. 그래도 «것» 앞인 조건 · 서술
 * 꼴(«…않는 것으로 한다» · «…아닌 것이다»)은 뺀다. 상자(〈보기〉 · 〈조건〉) · 보기 줄 · 해설 · 정답 · 지문은 부르는 쪽이
 * 이 함수를 아예 안 부른다(이 함수는 글 한 토막만 본다).
 *
 * 🔴 과목 공용 자리다 — 수학 뿌리(`src/lib/problem*` · `src/lib/print/` …)가 부르므로 영어 모듈을 import 하지 않는다
 *    (영어 울타리 `englishFence.test.ts`). 영어가 이 파일을 가져다 쓴다.
 * 🔴 낱말은 셋 — 원장님 2026-12-08 «옳지 않은 이런 것만 하면 됨. 아닌 것은의 아닌 같음»: «않은 · 않는»(옳지 않은 · 일치하지
 *    않는)과 «아닌»(아닌 것은)뿐이다. 9월부터 쓰던 «틀린»과 같은 날 더했던 «없는»은 그 말씀으로 뺐다.
 * 🔴 낱말을 더할 때는 `promptNegation.test.ts` 에 «굵게»와 «그대로»를 짝으로 더한다. «다른 것» · «관계 없는 문장» ·
 *    «거리가 먼 것» · «못한 것» · 영어 발문의 «NOT» 은 원장님 결정 전이라 넣지 않았다(시험이 «그대로»로 잡아 둔다).
 *
 * 순수 함수다(서버 · 클라이언트 같이).
 */

/** 굵은 밑줄을 다는 부정어 — 차례는 정규식의 차례 */
export const NEGATION_WORDS = ["않은", "않는", "아닌"] as const;

/**
 * «것» 바로 앞(띄어 쓰든 붙여 쓰든)의 부정어. 뒤가 조건 · 서술 꼴(«것으로 한다/본다/…» · «것이다/것입니다»)이면 뺀다 —
 * «것으로만 짝지은 것은?» 같은 발문의 «것으로»는 그대로 둔다.
 */
const NEGATION = new RegExp(
  `(?:${NEGATION_WORDS.join("|")})(?=\\s*것)(?!\\s*것(?:으로\\s*(?:한다|본다|하자|가정|간주|생각)|이다|입니다))`,
  "g",
);

export interface NegationSpan {
  /** UTF-16 자리 `[start, end)` */
  start: number;
  end: number;
}

/** 글 한 토막에서 굵은 밑줄을 달 부정어의 자리 — 앞에서부터 차례로 */
export function negationSpans(text: string): NegationSpan[] {
  return [...text.matchAll(NEGATION)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
}
