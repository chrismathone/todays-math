/**
 * 수학 학습실 한 판의 기록 — 저장(`POST /api/learn/math-arcade/rounds`)과 교사 읽기(`GET /api/students/{id}/math-srs/arcade`).
 *
 * 필요한 것만 남긴다(원장님 2026-12-23): 게임 · 단원 · 난이도 · 점수 · 걸린 시간 · 유형마다의 맞음/틀림.
 * 🔴 학생이 쓴 답의 글자 · 누른 과정은 칸이 없다(`strictObject` — 보내면 거절한다).
 * 점수는 화면이 센 값이다 — 연습의 참고 자료이지 성적이 아니다. 장기 복습 일정 · 별과 이어지지 않는다.
 */
import { z } from "zod";
import { ARCADE_GAME_IDS } from "@/lib/math-arcade/types";
import { isoDateSchema, uuidSchema } from "./common.contract";
import { arcadeRoundHomeworkSchema } from "./mathStudyHomework.contract";

export const ARCADE_ROUND_ITEMS_MAX = 40;
export const ARCADE_ROUND_LABEL_MAX = 160;

/** 유형 하나의 첫 답. `kind` 는 연산대장 유형 id · 문제은행 유형 · 개념 백지 은행의 문장 id. */
export const arcadeRoundItemSchema = z.strictObject({
  kind: z.string().min(1).max(120),
  label: z.string().min(1).max(ARCADE_ROUND_LABEL_MAX),
  right: z.boolean(),
});

const count = z.number().int().min(0).max(1_000_000);

export const arcadeRoundInputSchema = z
  .strictObject({
    /** 판마다 화면이 한 번 짓는다 — 다시 보내도 한 줄이다. */
    roundId: uuidSchema,
    game: z.enum(ARCADE_GAME_IDS),
    /** 그 판의 재료 — `학년::대단원`, 학년 재료로 논 판은 `학년`. */
    scope: z
      .string()
      .max(120)
      .regex(/^(초[3-6]|중[1-3])(::.+)?$/u),
    level: z
      .enum(["veryEasy", "easy", "normal", "hard", "veryHard"])
      .nullable(),
    score: count,
    /** 문항 수. 점수제 게임(계산 블록 깨기)은 null. */
    total: count.nullable(),
    elapsedMs: z.number().int().min(0).max(86_400_000).nullable(),
    items: z.array(arcadeRoundItemSchema).max(ARCADE_ROUND_ITEMS_MAX),
    /**
     * 과제의 몫으로 논 판이면 그 과제와 그 날(2026-12-23 학습실 과제). 없거나 null 이면 자유 연습이다.
     * 서버가 그 학생의 살아 있는 과제 날인지 · 게임과 단원이 맞는지 보고, 아니면 판째 거절한다(자유 연습으로 몰래 남기지 않는다).
     */
    homework: arcadeRoundHomeworkSchema.nullable().optional(),
  })
  .refine((round) => round.total === null || round.score <= round.total, {
    message: "점수가 문항 수보다 큽니다.",
    path: ["score"],
  });
export type ArcadeRoundInput = z.infer<typeof arcadeRoundInputSchema>;

export const arcadeRoundSavedResponseSchema = z.strictObject({
  data: z.strictObject({ roundId: uuidSchema }),
});

export const arcadeTeacherResponseSchema = z.strictObject({
  data: z.strictObject({
    student: z.strictObject({ id: uuidSchema, name: z.string() }),
    /** 다시 볼 유형 — 약한 것부터. 최근 판들의 첫 답에서 센다. */
    weak: z.array(
      z.strictObject({
        scope: z.string(),
        kind: z.string(),
        label: z.string(),
        level: z.number().int().min(1),
      }),
    ),
    /** 판 — 새것부터. 달(`month`)을 물으면 그 달 것, 아니면 최근 것. */
    rounds: z.array(
      z.strictObject({
        id: uuidSchema,
        game: z.string(),
        scope: z.string(),
        level: z.string().nullable(),
        score: count,
        total: count.nullable(),
        elapsedMs: z.number().int().nullable(),
        playedAt: z.iso.datetime(),
        items: z.array(arcadeRoundItemSchema),
      }),
    ),
  }),
});
export type ArcadeTeacherData = z.infer<
  typeof arcadeTeacherResponseSchema
>["data"];

/** 검사표가 보는 달 — `YYYY-MM` */
export const arcadeMonthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);

/** 학습실 검사표(`GET /api/math-srs/arcade`) — 반 하나의 한 달. 날마다의 판 수와 맞힌 수만 싣는다. */
export const arcadeCheckResponseSchema = z.strictObject({
  data: z.strictObject({
    today: isoDateSchema,
    month: arcadeMonthSchema,
    /** 학습실을 여는 반(중1 ~ 중3) */
    classes: z.array(z.strictObject({ id: uuidSchema, name: z.string() })),
    /** 고른 반 — 볼 수 있는 반이 없으면 null */
    classId: uuidSchema.nullable(),
    students: z.array(
      z.strictObject({
        id: uuidSchema,
        name: z.string(),
        days: z.array(
          z.strictObject({
            date: isoDateSchema,
            rounds: count,
            /** 문항이 있는 판의 맞힌 수 / 문항 수. 점수제 게임은 세지 않는다. */
            right: count,
            asked: count,
          }),
        ),
      }),
    ),
  }),
});
export type ArcadeCheckData = z.infer<typeof arcadeCheckResponseSchema>["data"];
