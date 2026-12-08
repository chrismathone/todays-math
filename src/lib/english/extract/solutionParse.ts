/**
 * 오늘 영어 «문제 추출» ③ 해설 — 모델 답(글) → 계약의 칸(`englishExtractSolutionResponseSchema`).
 *
 * 차례는 읽기(`readParse.ts`)와 같다: 코드 울타리만 걷고 `JSON.parse`(`modelJson.ts` — 🔴 수학 JSON 복구 금지) → 빠진 칸은
 * 기본값 → 계약 스키마로 확인. 쓸 것이 없는 답(문항: 정답 · 해설이 다 빔 / 머리: 해석이 빔)도 «못 읽음»이다.
 * 근거 인용만 읽은 글과 같은 표기로 맞춘다(`normalize.ts` — 지문이 그렇게 맞춰져 있어 글자 그대로 찾을 수 있다).
 * 해설 · 해석 글은 맞추지 않는다(원문자 뒤 띄어쓰기를 지우는 규칙은 보기 글의 것이다).
 */
import {
  englishExtractSolutionResponseSchema,
  type EnglishExtractSolutionResponse,
} from "@/contracts/englishExtract.contract";

import {
  EnglishExtractUnreadableError,
  isJsonRecord,
  parseEnglishModelJson,
} from "./modelJson";
import { normalizeEnglishExtractText } from "./normalize";

const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩";

const text = (value: unknown) =>
  typeof value === "string"
    ? value.trim()
    : typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : "";

const texts = (value: unknown, max: number, chars: number): string[] =>
  (Array.isArray(value) ? value : typeof value === "string" ? [value] : [])
    .map((item) => text(item).slice(0, chars))
    .filter(Boolean)
    .slice(0, max);

const warningsOf = (value: unknown) => texts(value, 20, 300);

/** «1» · «(2)» · «③번» · «④» → 원문자. 못 읽으면 글자 그대로(검사가 경고한다). */
export function englishChoiceMark(value: string): string {
  const trimmed = value.trim();
  const circled = /^[(（]?([①-⑩])[)）]?\s*번?$/.exec(trimmed);
  if (circled) return circled[1]!;
  const digit = /^[(（]?(10|[1-9])[)）]?\s*번?$/.exec(trimmed);
  return digit ? CIRCLED[Number(digit[1]) - 1]! : trimmed;
}

const pairs = <K extends string, V extends string>(
  value: unknown,
  key: K,
  other: V,
  max: number,
  limits: [number, number],
) =>
  (Array.isArray(value) ? value : [])
    .flatMap((item) =>
      isJsonRecord(item) && text(item[key])
        ? [
            {
              [key]: text(item[key]).slice(0, limits[0]),
              [other]: text(item[other]).slice(0, limits[1]),
            } as Record<K | V, string>,
          ]
        : [],
    )
    .slice(0, max);

export function parseEnglishExtractSolution(
  kind: "group" | "question",
  answer: string,
): EnglishExtractSolutionResponse {
  const raw = parseEnglishModelJson(answer);
  if (!isJsonRecord(raw)) throw new EnglishExtractUnreadableError();
  const vocabulary = pairs(raw.vocabulary, "term", "meaning", 40, [120, 200]);
  const result =
    kind === "group"
      ? {
          kind,
          solution: {
            translation: text(raw.translation),
            vocabulary,
            warnings: warningsOf(raw.warnings),
          },
        }
      : {
          kind,
          solution: {
            answer: text(raw.answer),
            kind: text(raw.kind).slice(0, 40),
            translation: text(raw.translation),
            explanation: text(raw.explanation),
            evidence: texts(raw.evidence, 3, 2_000).map(
              normalizeEnglishExtractText,
            ),
            distractors: pairs(
              raw.distractors,
              "mark",
              "reason",
              10,
              [4, 500],
            ).map((item) => ({ ...item, mark: englishChoiceMark(item.mark) })),
            vocabulary,
            warnings: warningsOf(raw.warnings),
          },
        };
  const empty =
    result.kind === "group"
      ? !result.solution.translation
      : !result.solution.answer && !result.solution.explanation;
  if (empty) throw new EnglishExtractUnreadableError();
  const checked = englishExtractSolutionResponseSchema.safeParse(result);
  if (!checked.success) throw new EnglishExtractUnreadableError();
  return checked.data;
}
