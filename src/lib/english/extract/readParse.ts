/**
 * 오늘 영어 «문제 추출» ③ — 읽기 모델 답(글) → 계약의 칸(`englishExtract.contract.ts`).
 *
 * 차례: 코드 울타리만 걷고 `JSON.parse`(`modelJson.ts` — 🔴 수학 JSON 복구 금지) → 빠진 칸은 기본값("" · [] · null) →
 * 배점은 수나 «2.7» 같은 글자만 수로 → 결정적 표기 맞춤(`normalize.ts`) → 계약 스키마로 확인.
 * 약속한 꼴(JSON 객체)이 아니거나 계약을 못 지나면 «못 읽음»(`EnglishExtractUnreadableError` — 502)이다.
 */
import {
  englishExtractReadResponseSchema,
  type EnglishExtractReadResponse,
} from "@/contracts/englishExtract.contract";

import {
  EnglishExtractUnreadableError,
  isJsonRecord,
  parseEnglishModelJson,
} from "./modelJson";
import { normalizeEnglishExtractValue } from "./normalize";

const text = (value: unknown) =>
  typeof value === "string"
    ? value
    : typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : "";

/** 글자 목록 — 글자 하나만 왔으면 그 하나의 목록, 글자가 아닌 것은 뺀다 */
const texts = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        const one = text(item);
        return typeof item === "string" || one ? [one] : [];
      })
    : typeof value === "string" && value.trim()
      ? [value]
      : [];

const textOrNull = (value: unknown) => text(value).trim() || null;

/** 상자 이름 — 둘레 괄호(<보기> · 〈조건〉 · [조건])를 걷는다 */
const boxLabel = (value: unknown) =>
  text(value)
    .trim()
    .replace(/^[<〈＜[(（]\s*/, "")
    .replace(/\s*[>〉＞\])）]$/, "")
    .trim();

/** 〈보기〉 · 〈조건〉 상자 — {label, text} 만, 글이 빈 상자는 버린다. 계약의 상한(6)까지 */
const boxesOf = (value: unknown) =>
  (Array.isArray(value) ? value : [])
    .flatMap((item) =>
      isJsonRecord(item) && text(item.text).trim()
        ? [{ label: boxLabel(item.label), text: text(item.text) }]
        : [],
    )
    .slice(0, 6);

/** 답 줄 — 줄 끝 배점(«[3점]»)을 걷고 빈 줄은 버린다(지면 배점은 문항 배점 `points` 하나를 발문 끝에 — 2026-12-08). 계약의 상한(20)까지 */
const answerLinesOf = (value: unknown) =>
  texts(value)
    .map((line) => line.replace(/\s*\[\s*\d+(?:\.\d+)?\s*점\s*\]\s*$/, ""))
    .filter((line) => line.trim())
    .slice(0, 20);

/** [2.7점] → 2.7 — 수나 수만 든 글자. 계약의 범위(0~100) 밖은 null */
function pointsOf(value: unknown): number | null {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\s*\d+(?:\.\d+)?\s*$/.test(value)
        ? Number(value)
        : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

const WARNINGS_MAX = 20;
const WARNING_CHARS = 300;
const warningsOf = (value: unknown) =>
  texts(value)
    .map((w) => w.trim().slice(0, WARNING_CHARS))
    .filter(Boolean)
    .slice(0, WARNINGS_MAX);

export function parseEnglishExtractRead(
  kind: "group" | "question",
  answer: string,
): EnglishExtractReadResponse {
  const raw = parseEnglishModelJson(answer);
  if (!isJsonRecord(raw)) throw new EnglishExtractUnreadableError();
  const read =
    kind === "group"
      ? {
          kind,
          fields: normalizeEnglishExtractValue({
            instruction: text(raw.instruction),
            passage: text(raw.passage),
            notes: texts(raw.notes),
            warnings: warningsOf(raw.warnings),
          }),
        }
      : {
          kind,
          fields: normalizeEnglishExtractValue({
            prompt: text(raw.prompt),
            points: pointsOf(raw.points),
            given: text(raw.given),
            passage: text(raw.passage),
            notes: texts(raw.notes),
            boxes: boxesOf(raw.boxes),
            options: texts(raw.options),
            optionHeader: texts(raw.optionHeader).length
              ? texts(raw.optionHeader)
              : null,
            answerLines: answerLinesOf(raw.answerLines),
            figure: textOrNull(raw.figure),
            warnings: warningsOf(raw.warnings),
          }),
        };
  const checked = englishExtractReadResponseSchema.safeParse(read);
  if (!checked.success) throw new EnglishExtractUnreadableError();
  return checked.data;
}
