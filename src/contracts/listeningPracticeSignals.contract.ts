/**
 * 듣기평가 연습 — 학생 신호(D-166 · listen-signals · 2026-12-11). 학생이 한 판을 푸는 동안 잴 수 있는 것을 다 잰다
 * (원장님 2026-12-11 «체크할 수 있는 모든 팩터를 체크해서 분석»). 보고서 `docs/planning/tracks/reports/
 * listening-practice-20261210/signals.md` 에 잴 것 표 · 크기 실측 · 계산 정의가 있다.
 *
 * 꼴
 *  - 사건(event) — `type` · `t`(이 화면을 연 때부터의 ms — `performance.now()` 기준, 시계를 고쳐도 안 흔들린다) · 값.
 *    문장 `s` · 칸 `slot` · 글자 자리 `pos` 는 사건마다 필요한 것만.
 *  - 꾸러미(packet) — 한 판(문항 판 또는 실전)의 **한 걸음**에서 모은 사건. 학생 화면이 걸음이 끝날 때(답 확인 · 다시 듣기
 *    라운드 끝 · 받아쓰기 한 문장 · 실전 한 걸음) 한 번 보낸다. 키 하나마다 보내지 않는다.
 *  - 시각은 둘 다 둔다 — 사건의 상대 ms(`t` · 꾸러미의 `sentT`)와 학생 기기의 벽시계(`sentAt`), 서버가 받은 시각(표 칸
 *    `received_at`). 기기 시계가 어긋나도 한 화면 안의 간격은 `t` 로 잰다.
 *  - 화면 한 번(`session`) — 판을 연 화면 하나. 새로 고치거나 다시 열면 새 값 · 새 `t` 원점이다.
 *
 * 🔴 꾸러미 상한 `PRACTICE_SIGNAL_PACKET_MAX_BYTES` 는 받는 라우트의 본문 상한과 **같은 상수**다(교훈 2026-10-21 «계약에
 *    칸을 더했는데 그 요청을 읽는 문의 본문 상한은 그대로») — 라우트는 이 이름을 읽는다. 페이지를 떠날 때의
 *    `navigator.sendBeacon` 은 브라우저가 64 KiB 까지만 싣는다 — 그래서 상한을 그 아래(60 KiB)에 두고, 화면 쪽 기록기는
 *    `PRACTICE_SIGNAL_PACKET_SOFT_BYTES` 에 닿으면 걸음이 안 끝났어도 먼저 보낸다.
 * 🔴 이 꾸러미는 «무엇을 했나»의 기록이지 판정이 아니다 — 맞음 · 점수는 서버가 판 상태와 세트의 정답으로 정한다.
 *    키의 `ok` · `want` 는 화면이 본 것(받아쓰기 칸의 «맞는 글자만 들어간다»)이고, 서버 계산은 세트가 있으면 세트로 다시 본다.
 * 🔴 학생 이름 · 친 글 전체 같은 개인 정보를 따로 싣지 않는다 — 친 글자는 받아쓰기 칸의 글자 하나씩뿐이다.
 * 🔴 이 파일은 학생 화면(`src/components/learn/**`)이 부른다 — 영어 울타리(`englishFence.test.ts`) 때문에 `@/lib/english/**` 를
 *    import 하지 않는다(zod 와 계약만).
 */
import { z } from "zod";

/** 꾸러미 한 개의 상한(바이트, UTF-8) — 받는 라우트의 본문 상한도 이 값 하나다 */
export const PRACTICE_SIGNAL_PACKET_MAX_BYTES = 60 * 1024;
/** 화면 기록기가 걸음 끝을 기다리지 않고 먼저 보내는 크기 — 상한까지 사건 하나(≤ 200 B)보다 훨씬 넉넉하다 */
export const PRACTICE_SIGNAL_PACKET_SOFT_BYTES = 48 * 1024;
/** 꾸러미 한 개의 사건 수 상한 — 가장 작은 사건(약 25 B)으로도 바이트 상한을 넘기 전에 닿는 값 */
export const PRACTICE_SIGNAL_MAX_EVENTS = 2_000;
/** 끝난 판도 이만큼은 받는다(마지막 꾸러미 · 떠날 때의 beacon) */
export const PRACTICE_SIGNAL_LATE_MS = 5 * 60_000;
/** 한 판(문항 판 · 실전)에 받는 꾸러미 수 상한 — 정상 판은 수십 개(보고서 §3) */
export const PRACTICE_SIGNAL_MAX_PACKETS = 1_000;
/**
 * 한 판(문항 판 · 실전)에 받는 꾸러미 바이트 합 상한 — 보통 판(8 KB)의 100배 남짓. 수만으로는 1,000 × 60 KiB = 58.6 MiB 까지
 * 찼다(검토 F7) — 원 기록은 지우지 않으므로(원장님 2026-12-11) 기록기 고장 하나가 판 하나를 그만큼 남기고 그 학생의 읽기마다
 * 다시 편다. 넘는 꾸러미는 409 `SIGNAL_FULL`.
 */
export const PRACTICE_SIGNAL_MAX_TARGET_BYTES = 1024 * 1024;
/** 상대 ms 의 위 끝 — 한 화면을 7일 넘게 열어 두지 않는다 */
export const PRACTICE_SIGNAL_MAX_T = 7 * 24 * 3_600_000;

/**
 * 걸음 — 꾸러미가 어느 걸음의 것인가. `round` 와 함께 쓴다.
 *  - `page` — 화면 자체(열기 · 기기 · 이탈 · 떠남). round 0
 *  - `listen` — 문항 듣기. round 1
 *  - `question` — 문제 풀기 n 번째(1 = 처음 · 2 = 다시 듣기 뒤 둘째 답 …). 서버 판 상태의 몇 번째 답과 같다 — 실전에서 틀린
 *    문항을 이은 판은 실전의 답이 1 이라 2 부터(= 판 상태의 `wrongCount + 1`). 새로 고쳐도 같은 풀기는 같은 n.
 *  - `practice` — 틀린 뒤 문장별 다시 듣기 n 번째 라운드(1부터 · 판 상태의 `practice.round`)
 *  - `dictation` — 받아쓰기 n 번째(1 = 처음 · 2 = 합격선 미달로 다시 …)
 *  - `exam` — 실전 걸음 번호(0부터 — 서버 실전 상태의 `current` 와 같다. 19 · 20 묶음은 한 걸음)
 */
export const PRACTICE_SIGNAL_STEPS = [
  "page",
  "listen",
  "question",
  "practice",
  "dictation",
  "exam",
] as const;
export const practiceSignalStepSchema = z.enum(PRACTICE_SIGNAL_STEPS);
export type PracticeSignalStep = z.infer<typeof practiceSignalStepSchema>;

const t = z.number().int().min(0).max(PRACTICE_SIGNAL_MAX_T);
const sentence = z.number().int().min(0).max(199);
const slot = z.number().int().min(0).max(79);
const pos = z.number().int().min(0).max(999);
/** 키 한 번의 글자 — 글자 하나(겹글자 · 조합 글자는 4 까지) */
const letter = z.string().min(1).max(4);
const ms = z.number().int().min(0).max(PRACTICE_SIGNAL_MAX_T);
/** 구간 안의 재생 자리(ms) */
const at = z.number().int().min(0).max(3_600_000);
const code = z.string().trim().min(1).max(40);

/**
 * 사건. 짧은 이름은 일부러다(꾸러미 크기 — 보고서 §3). 소리 사건의 `s` 가 없으면 문항(실전은 걸음) 음원 전체다.
 */
export const practiceSignalEventSchema = z.discriminatedUnion("type", [
  // ── 화면(판 전체) ──────────────────────────────────────────────
  /** 판 화면을 열었다 — `nav` 는 브라우저가 본 길(새로 고침 = reload) · `resume` 은 이미 시작한 판을 이어 연 것 */
  z.strictObject({
    type: z.literal("open"),
    t,
    nav: z.enum(["navigate", "reload", "back_forward", "other"]),
    resume: z.boolean(),
  }),
  /** 기기 — 화면 폭 · 높이(CSS px) · 손가락 화면인가(`pointer: coarse`) · 분류(`deviceKindOf`) */
  z.strictObject({
    type: z.literal("device"),
    t,
    w: z.number().int().min(0).max(20_000),
    h: z.number().int().min(0).max(20_000),
    touch: z.boolean(),
    kind: z.enum(["phone", "tablet", "pc"]),
  }),
  /** 입력 수단을 처음 본 때 — 종류마다 한 번(터치 · 마우스 · 펜 · 실제 자판 · 화면 자판) */
  z.strictObject({
    type: z.literal("input"),
    t,
    via: z.enum(["touch", "mouse", "pen", "keyboard", "softkeyboard"]),
  }),
  /** 화면 이탈(`visibilitychange` hidden) · 돌아옴 */
  z.strictObject({ type: z.literal("hidden"), t }),
  z.strictObject({ type: z.literal("visible"), t }),
  /** 창 초점 잃음 · 되찾음(보이는 채로 다른 창으로) */
  z.strictObject({ type: z.literal("blur"), t }),
  z.strictObject({ type: z.literal("focus"), t }),
  /** 판을 떠났다 — 나가기 단추(`exit`) · 페이지를 닫거나 옮김(`pagehide`) */
  z.strictObject({
    type: z.literal("leave"),
    t,
    via: z.enum(["exit", "pagehide"]),
  }),
  /** 요청 실패 — 연습 사건(`event`) · 신호(`signal`) · 음원(`media`) · 상태 코드(망이 끊겼으면 0) */
  z.strictObject({
    type: z.literal("netFail"),
    t,
    what: z.enum(["event", "signal", "media"]),
    status: z.number().int().min(0).max(599),
  }),

  // ── 소리 ──────────────────────────────────────────────────────
  /**
   * 재생 시작 — `t` = 소리가 실제로 난 때 · `delay` = 누름(또는 자동 재생 요청)에서 그때까지 ms(늦게 시작) ·
   * `auto` = 화면이 저절로 틀었다. 시각은 늘 «적는 때»다(기록기는 사건을 일어난 차례로만 적는다).
   */
  z.strictObject({
    type: z.literal("play"),
    t,
    s: sentence.optional(),
    delay: ms.optional(),
    auto: z.boolean().optional(),
  }),
  /** 멈춤 · 이어 듣기 — `at` 은 구간 안의 자리 */
  z.strictObject({
    type: z.literal("pause"),
    t,
    s: sentence.optional(),
    at,
  }),
  z.strictObject({
    type: z.literal("resume"),
    t,
    s: sentence.optional(),
    at,
  }),
  /** 구간을 끝까지 들었다 */
  z.strictObject({ type: z.literal("end"), t, s: sentence.optional() }),
  /** 끊음 — 재생 중에 넘기거나 다른 구간을 틀었다(`at` = 끊긴 자리) */
  z.strictObject({
    type: z.literal("stop"),
    t,
    s: sentence.optional(),
    at,
  }),
  /** 재생 실패(브라우저 오류 이름 · 짧게) */
  z.strictObject({
    type: z.literal("audioFail"),
    t,
    s: sentence.optional(),
    code: code.optional(),
  }),
  /** 버퍼링 — 소리가 멈춰 기다린 ms(`t` = 소리가 다시 난 때) */
  z.strictObject({
    type: z.literal("stall"),
    t,
    s: sentence.optional(),
    ms,
  }),

  // ── 답 ────────────────────────────────────────────────────────
  /** 보기를 골랐다(누를 때마다) — 실전 묶음(19 · 20)은 어느 물음인지 `item` */
  z.strictObject({
    type: z.literal("choose"),
    t,
    choice: z.number().int().min(1).max(5),
    item: z.uuid().optional(),
  }),
  /** 답 확인(혼자 연습 · 숙제) — `ok` 는 서버 응답이 알려 준 맞음(세트가 있으면 서버 계산은 세트의 정답을 본다) */
  z.strictObject({
    type: z.literal("confirm"),
    t,
    choice: z.number().int().min(1).max(5),
    ok: z.boolean().optional(),
  }),

  // ── 틀린 뒤 다시 듣기 ─────────────────────────────────────────
  z.strictObject({ type: z.literal("translation"), t, on: z.boolean() }),
  /** 지금 문장이 바뀌었다(누름 · 이전 · 다음 · 저절로) — 문장별 머문 시간의 경계 */
  z.strictObject({ type: z.literal("sentence"), t, s: sentence }),
  /** 문제로 돌아가기 */
  z.strictObject({ type: z.literal("back"), t }),

  // ── 받아쓰기 ──────────────────────────────────────────────────
  /** 문장 칸이 지금이 됐다 */
  z.strictObject({
    type: z.literal("dictStart"),
    t,
    s: sentence,
    form: z.enum(["basic", "advanced"]),
  }),
  /** 글자 키 하나 — 칸 · 칸 안의 자리 · 친 글자 · 맞음 · (틀렸으면) 그 자리의 바른 글자 */
  z.strictObject({
    type: z.literal("key"),
    t,
    s: sentence,
    slot,
    pos,
    ch: letter,
    ok: z.boolean(),
    want: letter.optional(),
  }),
  /** 지움(Backspace) = 수정 */
  z.strictObject({
    type: z.literal("erase"),
    t,
    s: sentence,
    slot,
    pos,
  }),
  /** 첫 Enter(«한 번 더 누르면 넘깁니다») */
  z.strictObject({ type: z.literal("enter"), t, s: sentence }),
  /**
   * 넘김 — 두 번째 Enter · [넘기기] 단추. `slot` · `pos` = 넘긴 때의 커서(칸 · 그 칸에 들어간 글자 수 `filled[slot]`) — 둘을
   * 함께 싣는다(검토 2차 2F1 · 리드 2026-12-11). 서버는 그 칸의 낱말을 «멈춘 낱말»로 본다 — 화면이 둘인 문장(새로 고침 · 뒤로
   * 가기 캐시)에서 키만으로는 커서를 못 짚는다. 없는 꾸러미는 끝낸 화면의 키로 어림한다.
   */
  z.strictObject({
    type: z.literal("skip"),
    t,
    s: sentence,
    via: z.enum(["enter", "button"]),
    slot: slot.optional(),
    pos: pos.optional(),
  }),
  /** 문장의 빈칸을 다 채웠다 */
  z.strictObject({ type: z.literal("done"), t, s: sentence }),

  // ── 실전 ──────────────────────────────────────────────────────
  /** 걸음이 보였다 */
  z.strictObject({ type: z.literal("shown"), t }),
  /** 다음 걸음으로 — 학생이 눌렀다 · 시간이 넘겼다 */
  z.strictObject({
    type: z.literal("next"),
    t,
    by: z.enum(["student", "auto"]),
  }),
  /** 잠긴 «다음»을 눌렀다(안 고름 · 서버 NOT_YET) — 그때 남은 ms */
  z.strictObject({ type: z.literal("locked"), t, left: ms }),
  /** 실전이 끝났다 — 시간으로 닫혔으면 `timeUp` */
  z.strictObject({ type: z.literal("finish"), t, timeUp: z.boolean() }),
]);
export type PracticeSignalEvent = z.output<typeof practiceSignalEventSchema>;
export type PracticeSignalEventInput = z.input<
  typeof practiceSignalEventSchema
>;
export type PracticeSignalEventType = PracticeSignalEvent["type"];

export const practiceSignalPacketSchema = z
  .strictObject({
    v: z.literal(1),
    /** 멱등 열쇠 — 다시 보내도(재시도 · 떠날 때 beacon) 같은 값. 두 번째는 저장하지 않는다 */
    packetId: z.uuid(),
    /** 판 화면 한 번 — `t` 의 원점 */
    session: z.uuid(),
    /** 이 화면에서 보낸 차례(0부터) */
    seq: z
      .number()
      .int()
      .min(0)
      .max(PRACTICE_SIGNAL_MAX_PACKETS * 4),
    step: practiceSignalStepSchema,
    round: z.number().int().min(0).max(999),
    /** 보낸 때 — 상대 ms 와 기기 벽시계(ms) */
    sentT: t,
    sentAt: z
      .number()
      .int()
      .min(Date.UTC(2026, 0, 1))
      .max(Date.UTC(2100, 0, 1)),
    events: z
      .array(practiceSignalEventSchema)
      .min(1)
      .max(PRACTICE_SIGNAL_MAX_EVENTS),
  })
  .superRefine((packet, ctx) => {
    let last = 0;
    packet.events.forEach((event, i) => {
      if (
        event.type === "skip" &&
        (event.slot === undefined) !== (event.pos === undefined)
      )
        ctx.addIssue({
          code: "custom",
          path: ["events", i],
          message: "넘김의 커서는 칸과 자리를 함께 싣습니다.",
        });
      if (event.t < last)
        ctx.addIssue({
          code: "custom",
          path: ["events", i, "t"],
          message: "사건은 일어난 차례대로 싣습니다.",
        });
      last = Math.max(last, event.t);
    });
    if (packet.sentT < last)
      ctx.addIssue({
        code: "custom",
        path: ["sentT"],
        message: "보낸 때가 마지막 사건보다 앞입니다.",
      });
  });
export type PracticeSignalPacket = z.output<typeof practiceSignalPacketSchema>;
export type PracticeSignalPacketInput = z.input<
  typeof practiceSignalPacketSchema
>;

/** UTF-8 바이트 — 화면 기록기 · 라우트 · 시험이 같은 자로 잰다 */
export function practiceSignalBytes(body: string): number {
  return new TextEncoder().encode(body).byteLength;
}

/**
 * 기기 분류 — 손가락 화면이고 짧은 변이 600 px 미만이면 폰, 손가락 화면이면 태블릿, 아니면 PC.
 * 화면 기록기가 `device` 사건에 싣는다(보고서 §1 — 문턱 600 은 흔한 폰 · 태블릿의 CSS 폭 경계).
 */
export function deviceKindOf(
  width: number,
  height: number,
  coarse: boolean,
): "phone" | "tablet" | "pc" {
  if (!coarse) return "pc";
  return Math.min(width, height) < 600 ? "phone" : "tablet";
}

/** 받는 라우트의 응답 — 처음 받았으면 stored, 같은 꾸러미를 다시 받았으면 duplicate */
export interface PracticeSignalReceipt {
  stored: boolean;
  duplicate: boolean;
}
