/**
 * 낱말 뒤에 조사를 하나로 박아 쓴 문형(«${차 | 합}는» · «$b$원로»)을 바로잡는다.
 *
 * 받침만 보고 모든 어절을 고치면 «사과 · 증가 · 경로 · 식는 데 · 들를» 같은 진짜 낱말이 다친다.
 * 2026-12-23 은행 전수(227,338행)에서 받침과 어긋난 어절 254가지를 문맥으로 읽어, 틀린 것이 나온 낱말만 적었다.
 * 새 낱말을 더할 때는 «낱말 + 조사»가 다른 낱말이 되지 않는지 먼저 본다(차 + 이 → 차이, 원 + 가 → 원가, 통 + 로 → 통로).
 */

/** 받침으로 끝나는 낱말 — 앞에 다른 말이 붙어도(바깥 선분 · 도수의 합) 같다. */
const CLOSED =
  "합|곱|몫|최댓값|최솟값|함숫값|반직선|선분|밑변|간격|직각|예각|둔각|수평|상수항|절반|지출|수건|곤충|아래층|위층|파랑|노랑|초록|빨강";
/** 받침 없이 끝나는 낱말. */
const OPEN = "길이|넓이|높이|둘레|증가|상수|첫째|둘째|셋째|고리|카드";
/** 받침으로 끝나는 단위 — «원가 · 장가»가 낱말이라 식 바로 뒤에서만 본다. */
const UNIT = "원|번|장|칸|통|명|점|층|권|쌍";

const TO_CLOSED: Record<string, string> = {
  는: "은",
  를: "을",
  가: "이",
  와: "과",
  로: "으로",
};
const TO_OPEN: Record<string, string> = {
  은: "는",
  을: "를",
  이: "가",
  과: "와",
  으로: "로",
};

const END = "(?![가-힣])";
const closed = new RegExp(
  `((?:${CLOSED})|(?<=\\$ ?)(?:${UNIT})|(?<![가-힣])[통칸])(?<!통(?=로))(는|를|가|와|로)${END}`,
  "g",
);
const open = new RegExp(
  `((?:${OPEN})|(?<![가-힣])배)(은|을|이|과|으로)${END}`,
  "g",
);

export function fixWordJosa(text: string): string {
  return text
    .replace(closed, (_, word: string, josa: string) => word + TO_CLOSED[josa])
    .replace(open, (_, word: string, josa: string) => word + TO_OPEN[josa]);
}
