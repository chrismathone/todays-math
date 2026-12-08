/**
 * 오늘 영어 «문제 추출» ③ 읽기 — 모델에 거는 출력 꼴(JSON Schema · 구조화 출력 `output_config.format`).
 *
 * 2026-12-08 경명여고 1-1 기말 실물: [16~17] 머리 읽기가 운영에서 여섯 번 내리 «글을 읽지 못했습니다»(502 —
 * `EnglishExtractUnreadableError`)였다. 1.8 ~ 4초의 짧은 답이었고, 같은 그림을 이 기계에서 아홉 번 읽으면 다 맞는 JSON 이었다 —
 * 모델이 가끔 JSON 이 아닌 꼴(경고 문장 속 따옴표를 안 풀거나 앞뒤에 말을 붙이는 것)을 낸 것으로 본다. 원문은 그때 안 남겼다.
 * 그래서 꼴을 모델에 건다(개념 백지 사진 채점과 같은 배관 — `runModelApi` 의 `jsonSchema`). 칸의 뜻과 상한은 여전히
 * `readParse.ts` · 계약이 본다. 그림을 보는 길(Claude · Gemini)만 이 꼴을 받는다 — 다른 길은 걸지 않는다(`run.server.ts`).
 */
const string = { type: "string" } as const;
const strings = { type: "array", items: string } as const;
const object = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const nullable = (schema: Record<string, unknown>) => ({
  anyOf: [schema, { type: "null" }],
});

/** 같이 쓰는 머리 — `buildEnglishReadPrompt("group")` 의 출력 형식과 같은 칸 */
export const ENGLISH_READ_GROUP_SCHEMA = object({
  instruction: string,
  passage: string,
  notes: strings,
  warnings: strings,
});

/** 문항 본문 — `buildEnglishReadPrompt("question")` 의 출력 형식과 같은 칸 */
export const ENGLISH_READ_QUESTION_SCHEMA = object({
  prompt: string,
  points: nullable({ type: "number" }),
  given: string,
  passage: string,
  notes: strings,
  boxes: { type: "array", items: object({ label: string, text: string }) },
  options: strings,
  optionHeader: nullable(strings),
  answerLines: strings,
  figure: nullable(string),
  warnings: strings,
});

export const englishReadSchema = (kind: "group" | "question") =>
  kind === "group" ? ENGLISH_READ_GROUP_SCHEMA : ENGLISH_READ_QUESTION_SCHEMA;
