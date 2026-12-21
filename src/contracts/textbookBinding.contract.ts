/**
 * 교재 «제본소 파일» — 표지 펼침(뒷표지 | 책등 | 앞표지) 설정과 판 정보의 계약.
 *
 * 원장님 결정(2026-12-21 · Wire E · Hi-fi H1 확정판): 발행 뒤 «제본소 파일» 창 · 세 판이 같은 설정 · 판마다는 책등 켜고 끄기만.
 * 설정은 1차로 **서버에 남기지 않는다** — 교재 설정(`textbook_edition.config`)의 계약이 `strictObject` 라 키를 더하면
 * 옛 배포판이 그 교재를 거절한다(`docs/planning/tracks/reports/textbook-spine-impl-20261221.md` §3).
 * 화면은 이 브라우저에 기억하고(`readStoredBindingSettings`), 내려받기 요청은 주소에 실어 보낸다(`encodeBindingSettings`).
 */
import { z } from "zod";
import { BINDING_PAPERS, BINDING_SPEC } from "@/lib/textbook/binding/spec";

export const BINDING_EDITIONS = ["student", "teacher", "solutions"] as const;
export const bindingEditionSchema = z.enum(BINDING_EDITIONS);
export type BindingEdition = z.infer<typeof bindingEditionSchema>;

/** 책등 꼴 — 판 색 띠(기본) · 제목 중심 · 학원 이름 위 · 권 번호 띠 */
export const BINDING_SPINE_STYLES = [
  "band",
  "title",
  "academy",
  "volume",
] as const;
export const bindingSpineStyleSchema = z.enum(BINDING_SPINE_STYLES);
export type BindingSpineStyle = z.infer<typeof bindingSpineStyleSchema>;

/** 눕힌 글(기본 · 고개를 오른쪽으로 기울여 위 → 아래로 읽음) / 세운 글 */
export const bindingTextDirectionSchema = z.enum(["sideways", "upright"]);
export type BindingTextDirection = z.infer<typeof bindingTextDirectionSchema>;

export const bindingPaperSchema = z.union(
  BINDING_PAPERS.map((gsm) => z.literal(gsm)) as [
    z.ZodLiteral<80>,
    z.ZodLiteral<90>,
    z.ZodLiteral<100>,
  ],
);

/** 뒷표지 항목 — 차례가 화면의 차례다 */
export const BINDING_BACK_ITEMS = [
  "academy",
  "title",
  "code",
  "gradeTerm",
  "edition",
  "contact",
  "intro",
  "barcode",
] as const;
export type BindingBackItem = (typeof BINDING_BACK_ITEMS)[number];
export const BINDING_BACK_TEXT_MAX = { contact: 40, intro: 80 } as const;

/** 한 줄 글 — 줄바꿈 · 제어 글자 없음 */
const oneLine = (max: number) =>
  z
    .string()
    .max(max)

    .refine(
      (value) => !/[\u0000-\u001f\u007f]/.test(value),
      "한 줄로 적어 주세요.",
    )
    .refine((value) => [...value].length <= max);

export const textbookBindingSettingsSchema = z.strictObject({
  paper: bindingPaperSchema,
  style: bindingSpineStyleSchema,
  direction: bindingTextDirectionSchema,
  /** 판마다 책등 켜고 끄기 — 끈 판은 표지 펼침을 만들지 않는다 */
  spine: z.strictObject({
    student: z.boolean(),
    teacher: z.boolean(),
    solutions: z.boolean(),
  }),
  back: z.strictObject({
    items: z.strictObject(
      Object.fromEntries(
        BINDING_BACK_ITEMS.map((item) => [item, z.boolean()]),
      ) as Record<BindingBackItem, z.ZodBoolean>,
    ),
    contact: oneLine(BINDING_BACK_TEXT_MAX.contact),
    intro: oneLine(BINDING_BACK_TEXT_MAX.intro),
  }),
});
export type TextbookBindingSettings = z.infer<
  typeof textbookBindingSettingsSchema
>;

/** 처음 연 모습 — 80g · 판 색 띠 · 눕힌 글 · 정답과 해설 책등 꺼짐 · 뒷표지 앞 다섯 항목만 */
export function defaultBindingSettings(): TextbookBindingSettings {
  return {
    paper: BINDING_SPEC.defaultPaperGsm,
    style: "band",
    direction: "sideways",
    spine: { student: true, teacher: true, solutions: false },
    back: {
      items: {
        academy: true,
        title: true,
        code: true,
        gradeTerm: true,
        edition: true,
        contact: false,
        intro: false,
        barcode: false,
      },
      contact: "",
      intro: "",
    },
  };
}

/** 이 브라우저에 기억한 설정 — 없거나 깨졌거나 계약 밖이면 기본값 */
export function readStoredBindingSettings(
  raw: string | null,
): TextbookBindingSettings {
  if (!raw) return defaultBindingSettings();
  try {
    const parsed = textbookBindingSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : defaultBindingSettings();
  } catch {
    return defaultBindingSettings();
  }
}

export const bindingStorageKey = (editionId: string) =>
  `textbook-binding:v1:${editionId}`;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
function fromBase64Url(token: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(token))
    throw new Error("설정 값이 올바르지 않습니다.");
  const binary = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

/** 내려받기 주소에 싣는 설정(base64url JSON) */
export function encodeBindingSettings(
  settings: TextbookBindingSettings,
): string {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(settings)));
}

/** 주소의 설정 — 계약 밖이면 던진다 */
export function decodeBindingSettings(token: string): TextbookBindingSettings {
  if (token.length > 4096) throw new Error("설정 값이 너무 깁니다.");
  const json = new TextDecoder("utf-8", { fatal: true }).decode(
    fromBase64Url(token),
  );
  return textbookBindingSettingsSchema.parse(JSON.parse(json));
}

/** GET /api/textbook/editions/{id}/binding — 판마다 발행 PDF 의 실제 쪽 수와 첫 쪽이 표지인지 */
export const textbookBindingInfoSchema = z.strictObject({
  /** 운영 스위치 `TEXTBOOK_SPINE` — 꺼져 있으면 화면은 «제본소 파일» 단추를 그리지 않는다 */
  enabled: z.boolean(),
  editions: z
    .array(
      z.strictObject({
        edition: bindingEditionSchema,
        pageCount: z.number().int().min(1).max(5000),
        coverIsFirstPage: z.boolean(),
      }),
    )
    .max(3),
});
export type TextbookBindingInfo = z.infer<typeof textbookBindingInfoSchema>;
