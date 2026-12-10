/**
 * 변형 세트의 «쓴 원고» 꼴 — 일꾼(Claude)이 직접 쓴 대본 · 발문 · 보기 · 정답 · 근거.
 * 이것에 합성 시각을 더하면 계약(`listeningPracticeSetSchema`)의 세트가 된다.
 *
 * 원고는 저장소 밖(`listening-variants/중2/2026-2/{level}/source.json`)에 둔다 — 만든 것이다.
 * 정답 근거(`evidence`) · 오답 까닭(`distractorNotes`)은 검토용이라 계약 세트에는 싣지 않는다.
 */
import { z } from "zod";
import { listeningQuestionTypeSchema } from "../../../../src/contracts/englishListeningMetadata.contract";

/** 목소리 설정 — 같은 인물은 세트 안에서 늘 같은 것을 쓴다. */
export const castMemberSchema = z.strictObject({
  /** 화자 표지(대본의 M · W). */
  speaker: z.enum(["M", "W"]),
  /** 무엇으로 들리나: 성인 남 · 성인 여 · 남학생 · 여학생. */
  role: z.enum(["man", "woman", "boy", "girl"]),
  label: z.string().min(1).max(60),
});

export const pendingImageSchema = z.strictObject({
  /** `pending/` 로 시작하는 열쇠 — 그림은 Codex 로 나중에 만든다(SVG · CSS · 이모지 금지). */
  key: z
    .string()
    .regex(
      /^pending\/[A-Za-z0-9/_.-]+\.png$/,
      "그림 자리는 pending/…png 열쇠만",
    ),
  width: z.number().int().min(1).max(4000),
  height: z.number().int().min(1).max(4000),
  alt: z.string().trim().min(1).max(200),
  /** Codex 에 그대로 줄 영어 한두 문장. */
  draw: z.string().trim().min(10).max(600),
});

const textChoice = z.strictObject({
  kind: z.literal("text"),
  text: z.string().trim().min(1).max(500),
});
const imageChoice = z.strictObject({
  kind: z.literal("image"),
  image: pendingImageSchema,
});

export const sourceLineSchema = z.strictObject({
  /** `cast` 의 열쇠. */
  who: z.string().min(1),
  en: z.string().trim().min(1).max(1000),
  ko: z.string().trim().min(1).max(1000),
});

export const sourceItemSchema = z
  .strictObject({
    number: z.number().int().min(1).max(30),
    type: listeningQuestionTypeSchema,
    /** 원본 같은 번호의 기능(보고서 대조표용 · 한국어 한 줄). */
    function: z.string().trim().min(1).max(120),
    stemKo: z.string().trim().min(1).max(1000),
    /** 안내 목소리가 읽을 발문(지면과 읽는 꼴이 다를 때만 — «(A), (B)» → «A와 B»). */
    stemSpokenKo: z.string().trim().min(1).max(1000).optional(),
    /** 묶음 안내(19 · 20 처럼 두 문항이 발문 하나를 나눠 쓸 때 첫 문항에만). */
    groupIntroKo: z.string().trim().min(1).max(300).optional(),
    stemImage: pendingImageSchema.optional(),
    choices: z.array(z.union([textChoice, imageChoice])).length(5),
    answer: z.number().int().min(1).max(5),
    lines: z.array(sourceLineSchema).min(1).max(40),
    /** 정답 근거 — 대본의 몇째 말에 무엇이 있어 답이 하나인가. */
    evidence: z.string().trim().min(1).max(600),
    /** 오답 보기마다 왜 아닌가(정답 자리는 «정답»). */
    distractorNotes: z.array(z.string().trim().min(1).max(300)).length(5),
    /** 그림 보기 문항: 정답 그림과 오답 그림이 무엇으로 갈리나(한국어). */
    imageContrast: z.string().trim().min(1).max(600).optional(),
  })
  .superRefine((item, ctx) => {
    const hasImage =
      item.choices.some((choice) => choice.kind === "image") || item.stemImage;
    if (hasImage && !item.imageContrast)
      ctx.addIssue({
        code: "custom",
        message: "그림 문항에는 imageContrast 가 있어야 합니다.",
      });
  });

export const variantSourceSchema = z
  .strictObject({
    level: z.enum(["low", "mid", "high"]),
    /** 대화 합성 속도(OpenAI `speed`). 안내 · 발문은 늘 1.0. */
    speechSpeed: z.number().min(0.7).max(1.3),
    /** 말 차례 사이 쉼(ms). */
    turnPauseMs: z.number().int().min(100).max(2000),
    cast: z.record(z.string(), castMemberSchema),
    items: z.array(sourceItemSchema).length(20),
  })
  .superRefine((source, ctx) => {
    source.items.forEach((item, position) => {
      if (item.number !== position + 1)
        ctx.addIssue({
          code: "custom",
          path: ["items", position, "number"],
          message: "번호는 1부터 차례로",
        });
      item.lines.forEach((line, index) => {
        if (!source.cast[line.who])
          ctx.addIssue({
            code: "custom",
            path: ["items", position, "lines", index, "who"],
            message: `cast 에 없는 인물: ${line.who}`,
          });
      });
    });
  });

export type VariantSource = z.infer<typeof variantSourceSchema>;
export type SourceItem = z.infer<typeof sourceItemSchema>;
export type CastMember = z.infer<typeof castMemberSchema>;
