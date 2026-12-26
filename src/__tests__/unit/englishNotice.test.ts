// @vitest-environment node
/**
 * 안내문을 글의 꼴로 알아본다(원장님 2026-12-26 «안내문 같은건 좀 그럴싸하게 … 테두리안의 박스라도»).
 * 은행의 글 종류(`slot.textType === "notice"`)와 늘 같은 답이 나와야 한다 — 싣는 길(`pack.ts`)이 그것을 지킨다.
 */
import { describe, expect, it } from "vitest";

import { READING_DEV_UNITS } from "@/app/dev/english-reading/bankUnits";
import { englishNotice, isEnglishNotice } from "@/lib/english/notice";
import { bankUnitView } from "@/lib/english/reading-bank/unit";

const CAMERA = [
  "Lantern Camera Class",
  "Make a camera from an empty box. No battery is needed!",
  "• When: Saturday, May 15, 2:00–4:00 p.m.",
  "• Kite Table (5:30 p.m.): Bring paper.",
  "• Fee: $8 (cash only)",
  "• Notes",
  "• Bring an empty box.",
  "Program",
  "1. Cut the box. 2. Cover it.",
  "- Ink does not wash out.",
  "Questions? Visit the front desk by May 12.",
].join("\n");

describe("안내문의 꼴", () => {
  it("제목 · 소개 · 항목 · 소제목 · 딸린 줄 · 끝 줄로 가른다", () => {
    const notice = englishNotice(CAMERA)!;
    expect(
      notice.lines.map(({ kind, mark, name, text }) => [
        kind,
        mark,
        name,
        text,
      ]),
    ).toEqual([
      ["title", "", "", "Lantern Camera Class"],
      [
        "text",
        "",
        "",
        "Make a camera from an empty box. No battery is needed!",
      ],
      ["item", "•", "When:", "Saturday, May 15, 2:00–4:00 p.m."],
      ["item", "•", "Kite Table (5:30 p.m.):", "Bring paper."],
      ["item", "•", "Fee:", "$8 (cash only)"],
      ["item", "•", "Notes", ""],
      ["item", "•", "", "Bring an empty box."],
      ["heading", "", "", "Program"],
      ["sub", "1.", "", "Cut the box. 2. Cover it."],
      ["sub", "-", "", "Ink does not wash out."],
      ["text", "", "", "Questions? Visit the front desk by May 12."],
    ]);
    expect(notice.after).toBe("");
  });

  it("글자를 하나도 잃지 않는다", () => {
    const notice = englishNotice(CAMERA)!;
    expect(
      notice.lines
        .map(({ mark, name, text }) =>
          [mark, name, text].filter(Boolean).join(" "),
        )
        .join("\n"),
    ).toBe(CAMERA);
  });

  it("빈 줄은 문단으로 세고, 글 끝의 낱말 뜻은 상자 밖에 둔다", () => {
    const notice = englishNotice(
      `${CAMERA.replace("\n• When", "\n\n• When")}\n\n* lantern: 손전등   ** battery: 건전지`,
    )!;
    expect(notice.lines.map(({ paragraph }) => paragraph)).toEqual([
      0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ]);
    expect(notice.after).toBe("* lantern: 손전등   ** battery: 건전지");
  });

  it.each([
    [
      "편지",
      "Dear Mr. Lane,\n\nI would like to visit.\n• Date: May 5\n\nSincerely,\nIvy",
    ],
    ["대화", "Ivy: Are you free?\nTom: Yes.\nIvy: Good.\nTom: Bye."],
    ["설명문", "Lions stay away from fire. A boy set up lights: they worked."],
    [
      "이름 없는 목록",
      "Three habits\n• Read every day.\n• Sleep well.\n• Drink water.",
    ],
    ["제목 없는 목록", "• When: May 5\n• Where: Hall\n• Fee: $5"],
    ["두 글", `[A]\n${CAMERA}`],
    ["짝이 깨진 밑줄", CAMERA.replace("Saturday", "<u>Saturday")],
    ["빈 글", ""],
  ])("%s 은 안내문이 아니다", (_, text) => {
    expect(englishNotice(text)).toBeNull();
    expect(isEnglishNotice(text)).toBe(false);
  });

  it("밑줄이 이름과 내용에 걸치면 이름을 가르지 않는다 — 태그가 글자로 찍히지 않게", () => {
    const row = CAMERA.split("\n").find((line) => line.startsWith("• When"))!;
    const notice = englishNotice(
      CAMERA.replace(row, "• <u>When: Saturday</u>"),
    )!;
    expect(notice.lines.find(({ text }) => text.includes("Saturday"))).toEqual(
      expect.objectContaining({
        kind: "item",
        name: "",
        text: "<u>When: Saturday</u>",
      }),
    );
  });

  it("시연 지문 — 글의 종류와 같은 답", () => {
    for (const { unit } of READING_DEV_UNITS) {
      const picked = unit.slot.questions.map(({ q }) => q);
      expect(isEnglishNotice(bankUnitView(unit, picked).passage)).toBe(
        unit.slot.textType === "notice",
      );
    }
  });
});
