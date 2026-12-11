/**
 * 변형 세트의 «쓴 원고» 꼴 — 일꾼(Claude)이 직접 쓴 대본 · 발문 · 보기 · 정답 · 근거.
 * 이것에 합성 시각을 더하면 계약(`listeningPracticeSetSchema`)의 세트가 된다.
 *
 * 원고는 저장소 밖(`listening-variants/{학년}/{해-회}/{level}/source.json`)에 둔다 — 만든 것이다.
 * 정답 근거(`evidence`) · 오답 까닭(`distractorNotes`)은 검토용이라 계약 세트에는 싣지 않는다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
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
    /**
     * 묶음의 문항 수(묶음 안내가 있는 첫 문항에만 · 기본 2 — 원본 24회차의 묶음은 모두 두 문항). 묶음의 나머지는
     * 발문 없이 번호만 읽힌다 — 발문 글이 우연히 같은 다음 문항까지 번호만 읽히지 않게 수로 정한다(검토 S6).
     */
    groupSize: z.number().int().min(2).max(3).optional(),
    /**
     * 한 담화 두 문항(고2 · 고3 의 【19-20】): 뒤 문항이 앞 문항의 담화를 같이 쓴다 — 앞 문항 번호.
     * 이 문항은 `lines` 가 비고, 담화는 앞 문항(`groupIntroKo` 가 있는 문항)에 한 번만 쓴다.
     */
    sharedWith: z.number().int().min(1).max(30).optional(),
    stemImage: pendingImageSchema.optional(),
    choices: z.array(z.union([textChoice, imageChoice])).length(5),
    answer: z.number().int().min(1).max(5),
    /** 말 차례. `sharedWith` 문항만 비어 있다. */
    lines: z.array(sourceLineSchema).max(40),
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
    const byNumber = new Map(source.items.map((item) => [item.number, item]));
    const passages = new Set(
      source.items.flatMap((item) =>
        item.sharedWith === undefined ? [] : [item.sharedWith],
      ),
    );
    source.items.forEach((item, position) => {
      const path = ["items", position];
      // 발문을 나눠 쓰는 묶음 — 뒤 문항들은 묶음 안내 없이 같은 발문이어야 한다(번호만 읽힌다).
      if (item.groupSize !== undefined && !item.groupIntroKo)
        ctx.addIssue({
          code: "custom",
          path: [...path, "groupSize"],
          message:
            "groupSize 는 묶음 안내(groupIntroKo)가 있는 첫 문항에만 둡니다.",
        });
      if (item.groupIntroKo && !passages.has(item.number)) {
        const rest = source.items.slice(
          position + 1,
          position + (item.groupSize ?? 2),
        );
        if (
          rest.length !== (item.groupSize ?? 2) - 1 ||
          rest.some(
            (next) =>
              next.groupIntroKo ||
              next.sharedWith !== undefined ||
              next.stemKo !== item.stemKo,
          )
        )
          ctx.addIssue({
            code: "custom",
            path: [...path, "groupIntroKo"],
            message: `묶음(${item.groupSize ?? 2}문항)의 뒤 문항은 묶음 안내 없이 같은 발문(stemKo)이어야 합니다.`,
          });
      }
      if (item.sharedWith === undefined) {
        if (!item.lines.length)
          ctx.addIssue({
            code: "custom",
            path: [...path, "lines"],
            message:
              "말 차례가 없습니다(한 담화 두 문항이면 sharedWith 를 주세요).",
          });
      } else {
        const passage = byNumber.get(item.sharedWith);
        const previous = source.items[position - 1];
        if (item.lines.length)
          ctx.addIssue({
            code: "custom",
            path: [...path, "lines"],
            message:
              "sharedWith 문항은 lines 가 비어야 합니다(담화는 앞 문항에 한 번).",
          });
        if (
          !passage ||
          passage.number >= item.number ||
          passage.sharedWith !== undefined ||
          !passage.lines.length ||
          !passage.groupIntroKo
        )
          ctx.addIssue({
            code: "custom",
            path: [...path, "sharedWith"],
            message:
              "sharedWith 는 앞에 있는, 담화와 묶음 안내(groupIntroKo)를 가진 문항이어야 합니다.",
          });
        if (
          !previous ||
          (previous.number !== item.sharedWith &&
            previous.sharedWith !== item.sharedWith)
        )
          ctx.addIssue({
            code: "custom",
            path: [...path, "sharedWith"],
            message: "한 담화의 문항은 이어진 번호여야 합니다.",
          });
      }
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

/** 뒤 문항 번호 → 담화를 가진 앞 문항 번호. */
export function sharedWithMap(source: VariantSource): Map<number, number> {
  return new Map(
    source.items.flatMap((item) =>
      item.sharedWith === undefined ? [] : [[item.number, item.sharedWith]],
    ),
  );
}

/** 말이 있는 문항만(한 담화 두 문항은 담화를 한 번) — 겹침 · 길이 · 어휘를 잴 때. */
export function spokenItemTexts(
  source: VariantSource,
): { number: number; lines: string[] }[] {
  return source.items
    .filter((item) => item.sharedWith === undefined)
    .map((item) => ({
      number: item.number,
      lines: item.lines.map((line) => line.en),
    }));
}

/**
 * 원고 파일(`source.json`)의 지문 — 바이트 그대로의 소문자 hex sha256. 합성이 `synthesis.json` 에 남기고
 * 표지 · 그림 붙이기가 «원고가 세트보다 새것»을 시각이 아니라 이것으로 가린다(3차 검토 3F2). 그림 목록에도 싣는다(3F3).
 */
export const sourceFileSha256 = (file: string): string =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
