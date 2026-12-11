// @vitest-environment node
/** 듣기평가 연습 계약(D-166) — 합성 값만. 원본 자료 · 외부 호출 없음. */
import { describe, expect, it } from "vitest";
import {
  listeningPracticeItemSchema,
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const item = (number: number, id = number) => ({
  itemId: uuid(100 + id),
  number,
  type: "reply" as const,
  stemKo:
    "대화를 듣고, 남자의 마지막 말에 이어질 여자의 응답으로 가장 적절한 것을 고르시오.",
  choices: [
    { kind: "text" as const, text: "Sure, I can." },
    { kind: "text" as const, text: "No, thanks." },
    {
      kind: "image" as const,
      image: { key: "2026-2/middle2/q01-choice3.png", width: 320, height: 200 },
    },
  ],
  answer: 2,
  audio: { assetId: uuid(9), startMs: 10_000, endMs: 40_000 },
  sentences: [
    {
      index: 0,
      speaker: "M",
      en: "Hi, Jane.",
      ko: "안녕, 제인.",
      startMs: 12_000,
      endMs: 13_000,
    },
    {
      index: 1,
      speaker: "W",
      en: "Hello.",
      ko: "안녕.",
      startMs: 13_000,
      endMs: 14_500,
    },
  ],
});
const set = (): ListeningPracticeSet => ({
  setId: uuid(1),
  grade: "middle2",
  year: 2026,
  round: 2,
  kind: "original",
  approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
  items: [item(1), item(2)],
});

describe("듣기평가 연습 계약", () => {
  it("승인 기록이 있는 세트를 받는다", () => {
    expect(listeningPracticeSetSchema.parse(set())).toEqual(set());
  });
  it.each([
    [
      "승인 기록 없음",
      (value: Record<string, unknown>) => delete value.approval,
    ],
    [
      "다른 결정",
      (value: Record<string, unknown>) =>
        (value.approval = {
          ...LISTENING_SOURCE_APPROVAL_D166,
          decision: "D-165",
        }),
    ],
    [
      "다른 날",
      (value: Record<string, unknown>) =>
        (value.approval = {
          ...LISTENING_SOURCE_APPROVAL_D166,
          approvedOn: "2026-12-11",
        }),
    ],
    [
      "다른 범위",
      (value: Record<string, unknown>) =>
        (value.approval = {
          ...LISTENING_SOURCE_APPROVAL_D166,
          scope: "national_listening:2024-2026:middle1-high3",
        }),
    ],
    ["범위 밖의 해", (value: Record<string, unknown>) => (value.year = 2024)],
    ["범위 밖의 회차", (value: Record<string, unknown>) => (value.round = 3)],
    [
      "범위 밖의 학년",
      (value: Record<string, unknown>) => (value.grade = "elementary6"),
    ],
    [
      "모르는 종류",
      (value: Record<string, unknown>) => (value.kind = "variant"),
    ],
    ["모르는 칸", (value: Record<string, unknown>) => (value.extra = true)],
    [
      "겹친 문항 ID",
      (value: Record<string, unknown>) =>
        (value.items = [item(1, 1), item(2, 1)]),
    ],
    [
      "번호 차례가 거꾸로",
      (value: Record<string, unknown>) => (value.items = [item(2), item(1)]),
    ],
  ])("%s 는 받지 않는다", (_label, mutate) => {
    const value = set() as unknown as Record<string, unknown>;
    mutate(value);
    expect(listeningPracticeSetSchema.safeParse(value).success).toBe(false);
  });
  it.each([
    [
      "정답 번호가 보기 수보다 크다",
      (value: ReturnType<typeof item>) => (value.answer = 4),
    ],
    [
      "문장 번호가 자리와 다르다",
      (value: ReturnType<typeof item>) => (value.sentences[1].index = 2),
    ],
    [
      "문장이 앞 문장과 겹친다",
      (value: ReturnType<typeof item>) => (value.sentences[1].startMs = 12_500),
    ],
    [
      "문장이 문항 음원 앞에서 시작한다",
      (value: ReturnType<typeof item>) => (value.sentences[0].startMs = 9_000),
    ],
    [
      "문장이 문항 음원 밖에서 끝난다",
      (value: ReturnType<typeof item>) => (value.sentences[1].endMs = 41_000),
    ],
    [
      "문장 구간이 거꾸로",
      (value: ReturnType<typeof item>) => (value.sentences[0].endMs = 11_000),
    ],
    [
      "해석이 비었다",
      (value: ReturnType<typeof item>) => (value.sentences[0].ko = "  "),
    ],
    [
      "음원 구간이 거꾸로",
      (value: ReturnType<typeof item>) => (value.audio.endMs = 5_000),
    ],
    [
      "그림 열쇠가 상위 경로",
      (value: ReturnType<typeof item>) =>
        (value.choices[2] = {
          kind: "image",
          image: { key: "a/../b.png", width: 1, height: 1 },
        }),
    ],
    [
      "그림 열쇠가 데이터 URL",
      (value: ReturnType<typeof item>) =>
        (value.choices[2] = {
          kind: "image",
          image: { key: "data:image/png;base64,AAAA", width: 1, height: 1 },
        }),
    ],
    [
      "모르는 유형",
      (value: ReturnType<typeof item>) =>
        ((value as { type: string }).type = "grammar"),
    ],
  ])("문항: %s 면 받지 않는다", (_label, mutate) => {
    const value = item(1);
    mutate(value);
    expect(listeningPracticeItemSchema.safeParse(value).success).toBe(false);
  });
  it("발문 그림은 뺄 수 있고 넣으면 같은 열쇠 꼴을 따른다", () => {
    const value = {
      ...item(1),
      stemImage: {
        key: "2026-2/middle2/q01.png",
        width: 800,
        height: 400,
        alt: "방 그림",
      },
    };
    expect(listeningPracticeItemSchema.safeParse(value).success).toBe(true);
    for (const stemImage of [
      { key: "../q01.png", width: 800, height: 400 },
      { key: "2026-2/q01.svg", width: 800, height: 400 },
      { key: "data:image/png;base64,AAAA", width: 800, height: 400 },
      { key: "2026-2/q01.png", width: 0, height: 400 },
      { key: "2026-2/q01.png", height: 400 },
      "2026-2/q01.png",
    ])
      expect(
        listeningPracticeItemSchema.safeParse({ ...item(1), stemImage })
          .success,
        JSON.stringify(stemImage),
      ).toBe(false);
  });
  it("그림 자리의 sha256 은 뺄 수 있고 넣으면 소문자 hex 64자(세트 저장소 3차 3F1 — 다시 판정이 그림 바이트를 본다)", () => {
    const hash = "0123456789abcdef".repeat(4);
    const withImage = (sha256: unknown) => ({
      ...item(1),
      stemImage: {
        key: "2026-2/middle2/q01.png",
        width: 800,
        height: 400,
        sha256,
      },
    });
    expect(listeningPracticeItemSchema.safeParse(withImage(hash)).success).toBe(
      true,
    );
    for (const bad of [
      hash.toUpperCase(),
      hash.slice(1),
      `${hash}0`,
      `${hash.slice(1)}g`,
      "",
      1,
    ])
      expect(
        listeningPracticeItemSchema.safeParse(withImage(bad)).success,
        String(bad),
      ).toBe(false);
  });
  it("보기는 둘 이상 다섯 이하다", () => {
    const base = item(1);
    const text = (n: number) => ({ kind: "text" as const, text: `보기 ${n}` });
    const withChoices = (count: number, answer = 1) => ({
      ...base,
      answer,
      choices: Array.from({ length: count }, (_, k) => text(k + 1)),
    });
    expect(listeningPracticeItemSchema.safeParse(withChoices(2)).success).toBe(
      true,
    );
    expect(listeningPracticeItemSchema.safeParse(withChoices(5)).success).toBe(
      true,
    );
    expect(listeningPracticeItemSchema.safeParse(withChoices(1)).success).toBe(
      false,
    );
    expect(listeningPracticeItemSchema.safeParse(withChoices(0)).success).toBe(
      false,
    );
    expect(listeningPracticeItemSchema.safeParse(withChoices(6)).success).toBe(
      false,
    );
  });
});
