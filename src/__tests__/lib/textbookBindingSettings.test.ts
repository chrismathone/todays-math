import { describe, expect, it } from "vitest";
import {
  BINDING_BACK_ITEMS,
  decodeBindingSettings,
  defaultBindingSettings,
  encodeBindingSettings,
  readStoredBindingSettings,
  textbookBindingInfoSchema,
  textbookBindingSettingsSchema,
} from "@/contracts/textbookBinding.contract";

describe("제본소 파일 설정 — 기본값(원장님 2026-12-21)", () => {
  it("80g · 판 색 띠 · 눕힌 글 · 정답과 해설 책등만 꺼짐", () => {
    const s = defaultBindingSettings();
    expect(s.paper).toBe(80);
    expect(s.style).toBe("band");
    expect(s.direction).toBe("sideways");
    expect(s.spine).toEqual({ student: true, teacher: true, solutions: false });
  });
  it("뒷표지는 학원 이름 · 교재 이름 · 권 코드 · 학년 학기 권 · 판 이름만 켠다", () => {
    const { back } = defaultBindingSettings();
    expect(BINDING_BACK_ITEMS.filter((item) => back.items[item])).toEqual([
      "academy",
      "title",
      "code",
      "gradeTerm",
      "edition",
    ]);
    expect(back.items.contact).toBe(false);
    expect(back.items.intro).toBe(false);
    expect(back.items.barcode).toBe(false);
    expect(back.contact).toBe("");
    expect(back.intro).toBe("");
  });
  it("뒷표지 항목은 여덟 — 연락처 · 소개 글 · 바코드 자리 포함", () => {
    expect(BINDING_BACK_ITEMS).toEqual([
      "academy",
      "title",
      "code",
      "gradeTerm",
      "edition",
      "contact",
      "intro",
      "barcode",
    ]);
  });
});

describe("설정 계약", () => {
  it("연락처 40자 · 소개 글 80자를 넘거나 줄바꿈이 들면 거절한다", () => {
    const base = defaultBindingSettings();
    const ok = {
      ...base,
      back: { ...base.back, contact: "가".repeat(40), intro: "나".repeat(80) },
    };
    expect(textbookBindingSettingsSchema.safeParse(ok).success).toBe(true);
    for (const back of [
      { ...base.back, contact: "가".repeat(41) },
      { ...base.back, intro: "나".repeat(81) },
      { ...base.back, contact: "02\n000" },
    ])
      expect(
        textbookBindingSettingsSchema.safeParse({ ...base, back }).success,
      ).toBe(false);
  });
  it("종이는 80 · 90 · 100g 셋뿐 · 꼴은 넷뿐", () => {
    const base = defaultBindingSettings();
    expect(
      textbookBindingSettingsSchema.safeParse({ ...base, paper: 120 }).success,
    ).toBe(false);
    for (const style of ["band", "title", "academy", "volume"])
      expect(
        textbookBindingSettingsSchema.safeParse({ ...base, style }).success,
      ).toBe(true);
    expect(
      textbookBindingSettingsSchema.safeParse({ ...base, style: "other" })
        .success,
    ).toBe(false);
  });
});

describe("주소에 싣기 — 한글이 든 설정도 그대로 돌아온다", () => {
  it("encode → decode 왕복", () => {
    const base = defaultBindingSettings();
    const s = {
      ...base,
      paper: 100 as const,
      direction: "upright" as const,
      back: {
        ...base.back,
        items: { ...base.back.items, contact: true, intro: true },
        contact: "02-000-0000 · ○○시",
        intro: "개념을 읽고, 풀이를 설명하는 교재",
      },
    };
    const token = encodeBindingSettings(s);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeBindingSettings(token)).toEqual(s);
  });
  it("깨진 값 · 계약 밖 값은 던진다", () => {
    expect(() => decodeBindingSettings("@@@")).toThrow();
    expect(() =>
      decodeBindingSettings(
        encodeBindingSettings({
          ...defaultBindingSettings(),
          paper: 120,
        } as never),
      ),
    ).toThrow();
  });
});

describe("브라우저에 기억한 설정 읽기 — 깨지면 기본값", () => {
  it("없거나 · JSON 이 아니거나 · 계약 밖이면 기본값으로 연다", () => {
    expect(readStoredBindingSettings(null)).toEqual(defaultBindingSettings());
    expect(readStoredBindingSettings("{")).toEqual(defaultBindingSettings());
    expect(readStoredBindingSettings('{"paper":120}')).toEqual(
      defaultBindingSettings(),
    );
  });
  it("맞는 값은 그대로", () => {
    const s = { ...defaultBindingSettings(), style: "volume" as const };
    expect(readStoredBindingSettings(JSON.stringify(s))).toEqual(s);
  });
});

describe("판 정보 응답", () => {
  it("판마다 실제 쪽수와 첫 쪽이 표지인지", () => {
    expect(
      textbookBindingInfoSchema.parse({
        enabled: true,
        editions: [
          { edition: "student", pageCount: 213, coverIsFirstPage: true },
          { edition: "solutions", pageCount: 49, coverIsFirstPage: true },
        ],
      }).editions,
    ).toHaveLength(2);
    expect(
      textbookBindingInfoSchema.safeParse({
        enabled: true,
        editions: [
          { edition: "answers", pageCount: 1, coverIsFirstPage: true },
        ],
      }).success,
    ).toBe(false);
  });
});
