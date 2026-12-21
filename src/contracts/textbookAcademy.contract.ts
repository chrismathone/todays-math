import { z } from "zod";

/**
 * 교재 지면의 학원 이름 — 지점관리 «교재 표지» 탭의 두 칸과 판본 설정의 `academy` 키(2026-12-21 · Wire B · Hi-fi H3).
 *
 * 셈은 코드 포인트다(PostgreSQL `VARCHAR(n)` · `char_length` 와 같다). 상한을 넘은 글은 화면이 자르지 않고
 * 그대로 두고 저장만 막는다(한글 자판 조합 중에 글이 잘리지 않게) — 서버도 같은 규칙으로 거절한다.
 * 기본값 · 지점에서 고르기 · 지면에 그리기는 `src/lib/textbook/academy.ts` 가 안다.
 */
export const TEXTBOOK_ACADEMY_NAME_MAX = 20;
export const TEXTBOOK_ACADEMY_LATIN_MAX = 16;
/** 영문 표지는 대문자 · 숫자 · 낱말 사이 띄어쓰기 하나. */
export const TEXTBOOK_ACADEMY_LATIN_PATTERN = /^[A-Z0-9]+( [A-Z0-9]+)*$/;

export const academyLength = (text: string): number => Array.from(text).length;

/** 한글 이름 — NFC · 앞뒤 공백 없음 · 이어진 공백은 하나. */
export const normalizeAcademyName = (raw: string): string =>
  raw.normalize("NFC").replace(/\s+/gu, " ").trim();

/** 영문 표지 — 전각 글자는 반각으로(NFKC) · 대문자 · 이어진 공백은 하나. 비면 null(영문 줄을 뺀다). */
export function normalizeAcademyLatin(raw: string): string | null {
  const latin = raw
    .normalize("NFKC")
    .toUpperCase()
    .replace(/\s+/gu, " ")
    .trim();
  return latin ? latin : null;
}

const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u;

const tooLong = (max: number, length: number) =>
  `${max}자를 넘었습니다. ${length - max}자를 줄여 주세요.`;

/** 정규화한 한글 이름의 흠 — 없으면 null. */
export function academyNameIssue(name: string): string | null {
  if (!name) return "학원 이름을 적어 주세요.";
  const length = academyLength(name);
  if (length > TEXTBOOK_ACADEMY_NAME_MAX)
    return tooLong(TEXTBOOK_ACADEMY_NAME_MAX, length);
  if (CONTROL.test(name)) return "학원 이름에 쓸 수 없는 글자가 있습니다.";
  return null;
}

/** 정규화한 영문 표지의 흠 — 없으면 null. */
export function academyLatinIssue(latin: string | null): string | null {
  if (latin === null) return null;
  const length = academyLength(latin);
  if (length > TEXTBOOK_ACADEMY_LATIN_MAX)
    return tooLong(TEXTBOOK_ACADEMY_LATIN_MAX, length);
  if (!TEXTBOOK_ACADEMY_LATIN_PATTERN.test(latin))
    return "영문 표지는 영문 · 숫자 · 띄어쓰기만 적습니다.";
  return null;
}

const storedName = z.string().superRefine((name, ctx) => {
  const issue =
    normalizeAcademyName(name) === name
      ? academyNameIssue(name)
      : "학원 이름의 꼴이 맞지 않습니다.";
  if (issue) ctx.addIssue({ code: "custom", message: issue });
});
const storedLatin = z
  .string()
  .nullable()
  .superRefine((latin, ctx) => {
    const issue =
      latin === null || normalizeAcademyLatin(latin) === latin
        ? academyLatinIssue(latin)
        : "영문 표지의 꼴이 맞지 않습니다.";
    if (issue) ctx.addIssue({ code: "custom", message: issue });
  });

/** 판본 설정의 `academy` — 만든 때의 이름을 얼린다. 기본 이름이면 키를 적지 않는다(`academyConfigEntry`). */
export const textbookAcademyConfigSchema = z.strictObject({
  name: storedName,
  latin: storedLatin,
});
export type TextbookAcademyConfig = z.infer<typeof textbookAcademyConfigSchema>;

/** GET /api/textbook/academy — 교재 만들기 첫 단계의 안내 한 줄. */
export const textbookAcademyResponseSchema = textbookAcademyConfigSchema;

/** GET · PATCH /api/branch/textbook-cover 의 답. `saved` 는 지점에 값을 적은 적이 있는가(없으면 지점 이름). */
export const branchTextbookCoverSchema = z.strictObject({
  branchName: z.string(),
  name: storedName,
  latin: storedLatin,
  saved: z.boolean(),
});
export type BranchTextbookCover = z.infer<typeof branchTextbookCoverSchema>;

const rawText = z.string().max(400);
/**
 * PATCH 본문 — 칸 둘(정규화 전 글)과 화면이 받은 값(`expected` — 그사이 다른 사람이 바꿨으면 409).
 * 정규화한 뒤 흠을 본다. 영문은 빈 글이면 «영문 없음».
 */
export const branchTextbookCoverUpdateSchema = z
  .strictObject({
    name: rawText,
    latin: rawText,
    expected: z.strictObject({
      name: rawText,
      latin: rawText.nullable(),
    }),
  })
  .transform((body) => ({
    name: normalizeAcademyName(body.name),
    latin: normalizeAcademyLatin(body.latin),
    expected: body.expected,
  }))
  .superRefine((body, ctx) => {
    const name = academyNameIssue(body.name);
    if (name) ctx.addIssue({ code: "custom", path: ["name"], message: name });
    const latin = academyLatinIssue(body.latin);
    if (latin)
      ctx.addIssue({ code: "custom", path: ["latin"], message: latin });
  });
export type BranchTextbookCoverUpdate = z.output<
  typeof branchTextbookCoverUpdateSchema
>;
