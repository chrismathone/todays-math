/**
 * 사진 위 빨간 글 — 답 칸 바로 아래(원장님 2026-12-02 «사진 위에 오버레이 첨삭»).
 * 그 전에는 번호와 칸 테두리만 사진에 그리고 글은 목록에만 있었다.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ScanPhotoInk } from "@/components/concept-blank/scan/ScanPhotoInk";
import {
  SCAN_SAY_LEAD_MM,
  wrapScanSay,
} from "@/lib/concept-blank/scan/sayLayout";

// 쪽 비율 좌표: 칸은 x 0.1~0.9, y 0.2~0.3 → A4 mm 로 x 21~189, y 59.4~89.1.
const photo = {
  id: "00000000-0000-4000-8000-000000000004",
  page: 1,
  version: 1,
  width: 1000,
  height: 1400,
  registration: {
    version: 1 as const,
    status: "matched" as const,
    transform: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    qrErrorMm: 0.2,
    slots: [
      {
        slotId: "s1",
        points: [
          { x: 0.1, y: 0.2 },
          { x: 0.9, y: 0.2 },
          { x: 0.9, y: 0.3 },
          { x: 0.1, y: 0.3 },
        ],
      },
    ],
  },
  available: true,
  expiresAt: "2026-12-31T00:00:00.000Z",
};

describe("red notes on the scan photo", () => {
  it("writes each note on the bottom line inside its answer box, numbered, within the box width", () => {
    const say = "수가 아니라 기호 자체를 부르는 이름을 써 보세요.";
    const { container } = render(
      <ScanPhotoInk
        photo={photo}
        grades={[]}
        marks={[{ slotId: "s1", number: 1, draft: false, says: [say] }]}
      />,
    );
    const group = container.querySelector("[data-markup-say]")!;
    const lines = [...group.querySelectorAll("text")].filter(
      (t) => t.textContent !== "1",
    );
    expect(lines.map((t) => t.textContent).join(" ")).toBe(say);
    for (const line of lines) {
      // 칸 안 맨 아래 줄 — 칸 밖(다음 문항의 글)으로 나가지 않는다.
      expect(Number(line.getAttribute("y"))).toBeLessThan(89.1);
      expect(Number(line.getAttribute("y"))).toBeGreaterThan(74);
      expect(Number(line.getAttribute("x"))).toBeGreaterThanOrEqual(21);
    }
    expect(group.querySelector("circle")).not.toBeNull();
  });

  it("draws nothing extra when a box has no note text", () => {
    const { container } = render(
      <ScanPhotoInk
        photo={photo}
        grades={[]}
        marks={[{ slotId: "s1", number: 1, draft: false }]}
      />,
    );
    expect(container.querySelector("[data-markup-say]")).toBeNull();
  });

  it("wraps long Korean notes within the box width without losing words", () => {
    const say =
      "0은 어느 쪽에 속하는지도 꼭 답해 보세요. 양수도 음수도 아닙니다.";
    const lines = wrapScanSay(say, 60, 5.6);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe(say);
    for (const line of lines) expect([...line].length).toBeLessThanOrEqual(14);
  });

  it("draws H1 red pen when the note has a measured place: wavy underline, line-end number, numbered note in the free row", () => {
    const say = "0은 어느 쪽인지 답해 보세요.";
    const { container } = render(
      <ScanPhotoInk
        photo={photo}
        grades={[]}
        marks={[
          {
            slotId: "s1",
            number: 2,
            draft: false,
            says: [say],
            places: [
              {
                underline: [{ x0: 25, y0: 70, x1: 150, y1: 69 }],
                badge: { x: 154, y: 67 },
                say: {
                  x: 23,
                  baseline: 86,
                  width: 160,
                  slope: -0.008,
                  size: 5.6,
                },
              },
            ],
          },
        ]}
      />,
    );
    const pen = container.querySelector("[data-markup-pen]")!;
    const wave = pen.querySelector("path")!.getAttribute("d")!;
    expect(wave.startsWith("M25.00 70.00")).toBe(true);
    expect(wave.endsWith("150.00 69.00")).toBe(true);
    expect((wave.match(/Q/g) ?? []).length).toBeGreaterThan(40);
    expect(pen.textContent).toContain(say);
    expect(
      [...pen.querySelectorAll("text")].filter((t) => t.textContent === "2"),
    ).toHaveLength(2);
    // 자리를 잰 칸은 칸 테두리 · 칸 아래 글로 그리지 않는다
    expect(container.querySelector("polygon")).toBeNull();
    expect(container.querySelector("[data-markup-say]")).toBeNull();
  });

  it("writes 서지원 10번's note below its underlined row, not over it (원장님 2026-12-05)", () => {
    // 운영에 저장된 자리 그대로 — 말이 두 줄로 접히며 윗줄이 위로 올라가 밑줄 친 글줄을 덮었다
    const say =
      "x좌표 0은 양수·음수 중 무엇인지, 점이 어디에 있는지 생각해 보세요.";
    const underlineY = 248.2712260578594;
    const baseline = 255.74115318744055;
    const q10 = {
      ...photo,
      page: 2,
      registration: {
        ...photo.registration,
        slots: [
          {
            slotId: "p2.q10.reason",
            points: [
              { x: 35.45 / 210, y: 240.79 / 297 },
              { x: 196.77 / 210, y: 240.79 / 297 },
              { x: 196.77 / 210, y: 278.48 / 297 },
              { x: 35.45 / 210, y: 278.48 / 297 },
            ],
          },
        ],
      },
    };
    const { container } = render(
      <ScanPhotoInk
        photo={q10}
        grades={[]}
        marks={[
          {
            slotId: "p2.q10.reason",
            number: 2,
            draft: false,
            says: [say],
            places: [
              {
                say: {
                  x: 37.45476021733995,
                  size: 6.4,
                  slope: 0.002,
                  width: 157.31585164186154,
                  baseline,
                },
                badge: { x: 154.6115569871919, y: 245.8712260578594 },
                underline: [
                  {
                    x0: 42.95543316485005,
                    x1: 151.1115569871919,
                    y0: 248.0549138102147,
                    y1: underlineY,
                  },
                ],
              },
            ],
          },
        ]}
      />,
    );
    const lines = [...container.querySelectorAll("[data-markup-pen] tspan")];
    expect(lines.map((t) => t.textContent)).toEqual([say]);
    const size = Number(
      container.querySelector("[data-say-size]")!.getAttribute("data-say-size"),
    );
    expect(size).toBeGreaterThanOrEqual(5);
    for (const line of lines) {
      const y = Number(line.getAttribute("y"));
      // 글자 윗끝(밑선에서 글자 크기의 0.86 위)이 물결 밑줄(높이 0.7 · 획)보다 아래
      expect(y).toBeGreaterThanOrEqual(baseline);
      expect(y - size * 0.86).toBeGreaterThan(underlineY + 1.3);
    }
    for (const rect of container.querySelectorAll("[data-markup-pen] rect"))
      expect(Number(rect.getAttribute("y"))).toBeGreaterThan(underlineY + 1.3);
  });

  it("puts a long note's second line on the next printed rule below — a note never grows upward", () => {
    const say =
      "x좌표가 0인 점은 어느 축 위에 있고 어느 사분면에도 속하지 않는지 그 까닭까지 문장으로 써 보세요.";
    const baseline = 255.74;
    const boxed = {
      ...photo,
      registration: {
        ...photo.registration,
        slots: [
          {
            slotId: "s1",
            points: [
              { x: 35.45 / 210, y: 240.79 / 297 },
              { x: 196.77 / 210, y: 240.79 / 297 },
              { x: 196.77 / 210, y: 278.48 / 297 },
              { x: 35.45 / 210, y: 278.48 / 297 },
            ],
          },
        ],
      },
    };
    const { container } = render(
      <ScanPhotoInk
        photo={boxed}
        grades={[]}
        marks={[
          {
            slotId: "s1",
            number: 1,
            draft: false,
            says: [say],
            places: [
              {
                say: { x: 37.45, size: 6.4, slope: 0, width: 157.3, baseline },
                badge: { x: 154.6, y: 245.9 },
                underline: [{ x0: 43, y0: 248.1, x1: 151, y1: 248.3 }],
              },
            ],
          },
        ]}
      />,
    );
    const lines = [...container.querySelectorAll("[data-markup-pen] tspan")];
    expect(lines).toHaveLength(2);
    expect(lines.map((t) => t.textContent).join(" ")).toBe(say);
    expect(lines.map((t) => Number(t.getAttribute("y")))).toEqual([
      baseline,
      baseline + SCAN_SAY_LEAD_MM,
    ]);
  });
});
