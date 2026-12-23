/**
 * 지문 과제 — 판정 제안을 여닫고 값을 정하는 서버 환경 변수. **이 함수 하나만** 읽는다.
 *
 * `ENGLISH_READING_SUGGESTION`                    글자 그대로 `on` 일 때만 켜짐
 * `ENGLISH_READING_SUGGESTION_TOKEN_USD`          단가 «모델:입력:출력»(백만 토큰에 달러). 없으면 꺼짐
 * `ENGLISH_READING_SUGGESTION_MONTHLY_USD_CAP`    월 상한(달러) — 없으면 30, 0 이면 부르지 않는다
 * `ENGLISH_READING_SUGGESTION_MAX_CONCURRENT`     서비스 전체의 동시 수 — 없으면 4
 * `ANTHROPIC_API_KEY`                             없으면 꺼짐
 *
 * 🔴 못 읽는 값이 하나라도 있으면 꺼진다. 기본값으로 돌아가지 않는다 — 상한을 낮추려다 낸 오타가 30달러로 읽히면 안 된다.
 * 🔴 단가에 모델 이름을 같이 적는다. 코드의 모델이 바뀌면 옛 단가로 상한을 세지 않고 꺼진다.
 */
import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";

export interface SuggestionSettings {
  model: string;
  /** 생각 강도 — 답이 달라지므로 예약의 모델 이름에 같이 적는다(`suggestionModelName`) */
  effort: "low";
  maxOutputTokens: number;
  /** 토큰 하나 값(나노달러) */
  tokenNanoUsd: { input: number; output: number };
  capNanoUsd: number;
  maxConcurrent: number;
}

/** 생각 토큰까지 담는 출력 한도 — 재는 도구(`scripts/qa/english-bench/reading-judge/`)가 쓴 수와 같다 */
const MAX_OUTPUT_TOKENS = 4_000;
const DEFAULT_CAP_USD = "30";
const DEFAULT_CONCURRENT = "4";

/** 십진수 하나 — 소수점 아래 `digits` 자리까지. 지수 · 부호 · 쉼표 · 공백은 받지 않는다 */
const decimal = (value = "", digits: number): number | null =>
  new RegExp(`^\\d{1,6}(?:\\.\\d{1,${digits}})?$`).test(value)
    ? Number(value)
    : null;

/** 백만 토큰에 1달러 = 토큰 하나에 1,000 나노달러 — 소수 셋째 자리까지면 정수로 떨어진다 */
function tokenPrice(value: string | undefined) {
  const [model, input, output, ...rest] = (value ?? "").split(":");
  if (model !== CLAUDE_DEFAULT_MODEL || rest.length) return null;
  const [inputUsd, outputUsd] = [decimal(input, 3), decimal(output, 3)];
  return inputUsd && outputUsd
    ? {
        input: Math.round(inputUsd * 1_000),
        output: Math.round(outputUsd * 1_000),
      }
    : null;
}

/** 켜져 있으면 설정, 아니면 null */
export function suggestionSettings(
  env: Readonly<Record<string, string | undefined>> = process.env,
): SuggestionSettings | null {
  if (env.ENGLISH_READING_SUGGESTION !== "on") return null;
  if (!env.ANTHROPIC_API_KEY?.trim()) return null;
  // 개발 서버에서 유료 API 를 부르는 스위치 — 영어 문항 생성과 같은 규칙(`generate.ts` 의 `englishDevApi`)
  if (env.NODE_ENV === "development" && env.ENGLISH_DEV_AI !== "api")
    return null;
  const tokenNanoUsd = tokenPrice(env.ENGLISH_READING_SUGGESTION_TOKEN_USD);
  const capUsd = decimal(
    env.ENGLISH_READING_SUGGESTION_MONTHLY_USD_CAP ?? DEFAULT_CAP_USD,
    2,
  );
  const concurrent =
    env.ENGLISH_READING_SUGGESTION_MAX_CONCURRENT ?? DEFAULT_CONCURRENT;
  if (!tokenNanoUsd || capUsd === null || !/^[1-9]\d?$/.test(concurrent))
    return null;
  return {
    model: CLAUDE_DEFAULT_MODEL,
    effort: "low",
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    tokenNanoUsd,
    capNanoUsd: Math.round(capUsd * 1_000_000_000),
    maxConcurrent: Number(concurrent),
  };
}

/** 예약과 물음의 지문에 적는 이름 — 강도가 다르면 다른 물음이다 */
export const suggestionModelName = ({ model, effort }: SuggestionSettings) =>
  `${model}:${effort}`;
