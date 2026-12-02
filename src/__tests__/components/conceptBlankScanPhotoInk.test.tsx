/**
 * 사진 위 빨간 글 — 답 칸 바로 아래(원장님 2026-12-02 «사진 위에 오버레이 첨삭»).
 * 그 전에는 번호와 칸 테두리만 사진에 그리고 글은 목록에만 있었다.
 */
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import {
  ScanPhotoInk,
  wrapScanSay,
} from "@/components/concept-blank/scan/ScanPhotoInk";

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
    const lines = wrapScanSay(say, 60);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe(say);
    for (const line of lines) expect([...line].length).toBeLessThanOrEqual(14);
  });
});
