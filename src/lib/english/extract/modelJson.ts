/**
 * 모델 답(글) → JSON 값. 코드 울타리(```)만 걷고 `JSON.parse` 한다.
 *
 * 🔴 수학의 JSON 복구(`recoverJson` · `jsonRepair`)를 타지 않는다 — 수학 규칙이 영어 줄바꿈 `\n` 뒤의 영문자를
 *    LaTeX 명령(`\neq` …)으로 읽어 문단마다 깨뜨렸다(20번 교훈 2026-09-30). 못 읽으면 고치지 않고 «못 읽음»이다.
 */

/** 모델이 낸 답을 JSON 으로 읽지 못했거나, 읽었는데 약속한 꼴이 아니다 — 502(다시 시도는 화면의 몫) */
export class EnglishExtractUnreadableError extends Error {
  constructor(message = "AI 응답을 읽지 못했습니다.") {
    super(message);
    this.name = "EnglishExtractUnreadableError";
  }
}

const FENCED = /```[A-Za-z]*[ \t]*\r?\n?([\s\S]*?)```/;

export function parseEnglishModelJson(text: string): unknown {
  const whole = text.trim();
  try {
    return JSON.parse(whole);
  } catch {
    // 코드 울타리 안의 첫 덩어리 — 울타리 앞뒤의 말은 버린다
  }
  const fenced = FENCED.exec(whole);
  if (fenced)
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      // 아래에서 «못 읽음»
    }
  throw new EnglishExtractUnreadableError();
}

/** 이름 있는 칸을 가진 JSON 객체인가(배열 · null 아님) */
export function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
