/**
 * 엔진 1차(2026-12-09) — 수 모형 자리 맞춤 · 묶어 바꾸기 · 세로셈 받아올림/받아내림이
 * 교재 지면의 저장 단계(`styleConceptFigureSvg`)를 지나도 **색이 살아 있는가**.
 * 강조(고리 · 새 모형 테두리 · 작은 수 · 빗금 · 빈 네모)는 `--tb-figure-emphasis`,
 * 옅은 채움은 `--tb-figure-fill*` 로 바뀌어야 칠판에서도 보인다 — 엔진 색이 남으면 칠판에서 사라진다.
 */
import { describe, expect, it } from "vitest";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { styleConceptFigureSvg } from "@/lib/textbook/conceptFigureSvg";

async function styled(spec: Record<string, unknown>) {
  const result = await renderFigureSpec(
    { version: "elem-1", ...spec },
    { strict: true },
  );
  if (!result.ok) throw new Error(result.error);
  return styleConceptFigureSvg(result.svg);
}

const ENGINE_COLORS =
  /#a4384b|#215e91|#d6d6d0|#f4f4f2|#e8e8e3|#dadad4|#111111/i;

describe("place-value figures on the textbook page", () => {
  it("turns the regroup loop and new-module outlines into the emphasis color", async () => {
    const loop = await styled({
      kind: "base10",
      align: "place",
      heads: true,
      maxWidth: 340,
      rows: [
        { hundreds: 1, tens: 5, ones: 9, label: "159" },
        { hundreds: 2, tens: 1, ones: 6, label: "216" },
      ],
      exchange: {
        from: "ones",
        to: "tens",
        label: "일 모형 10개 → 십 모형 1개",
      },
    });
    expect(loop.match(/stroke="var\(--tb-figure-emphasis\)"/g)).toHaveLength(1);
    expect(loop).not.toMatch(ENGINE_COLORS);
    expect(loop).not.toContain("stroke-dasharray");

    const fresh = await styled({
      kind: "base10",
      align: "place",
      maxWidth: 340,
      title: "처음",
      rows: [{ hundreds: 8, tens: 2, ones: 4 }],
      then: {
        title: "바꾼 뒤",
        rows: [
          { hundreds: 7, tens: 11, ones: 14, new: { tens: 10, ones: 10 } },
        ],
      },
    });
    expect(fresh.match(/stroke="var\(--tb-figure-emphasis\)"/g)).toHaveLength(
      20,
    );
    expect(fresh.match(/fill="var\(--tb-figure-fill\)"/g)).toHaveLength(20);
    expect(fresh).not.toMatch(ENGINE_COLORS);
  });

  it("keeps the thousand cube faces as three textbook fills", async () => {
    const cube = await styled({
      kind: "base10",
      align: "place",
      maxWidth: 240,
      rows: [{ hundreds: 10 }],
      then: { rows: [{ thousands: 1, note: "1000" }] },
    });
    for (const fill of [
      "--tb-figure-fill)",
      "--tb-figure-fill-2)",
      "--tb-figure-fill-3)",
    ])
      expect(cube).toContain(`fill="var(${fill}"`);
    expect(cube).not.toMatch(ENGINE_COLORS);
  });

  it("colors carry digits, borrow strikes and empty boxes", async () => {
    const borrow = await styled({
      kind: "columnOp",
      top: "406",
      op: "−",
      bottom: "178",
      marks: [
        { place: "hundreds", strike: true, text: "3" },
        { place: "tens", strike: true, text: ["10", "9"] },
        { place: "ones", text: "10" },
      ],
    });
    expect(borrow.match(/stroke="var\(--tb-figure-emphasis\)"/g)).toHaveLength(
      3,
    );
    expect(borrow).toMatch(
      /data-figure-emphasis="1"[^>]*color="var\(--tb-figure-emphasis\)"/,
    );
    expect(borrow).not.toMatch(ENGINE_COLORS);

    const gain = await styled({
      kind: "columnOp",
      top: "925",
      op: "−",
      bottom: "372",
      marks: [
        { place: "hundreds", strike: true, text: "8" },
        { place: "tens", text: "+10", tone: "gain" },
      ],
    });
    expect(gain).toMatch(
      /data-figure-emphasis="2"[^>]*color="var\(--tb-figure-emphasis-2\)"/,
    );
    expect(gain).toMatch(
      /data-figure-emphasis="1"[^>]*color="var\(--tb-figure-emphasis\)"/,
    );
    expect(gain).not.toMatch(ENGINE_COLORS);

    const boxes = await styled({
      kind: "columnOp",
      top: "678",
      op: "+",
      bottom: "745",
      heads: 4,
      marks: [
        { place: "tens", box: true },
        { place: "hundreds", box: true },
      ],
    });
    expect(boxes.match(/stroke="var\(--tb-figure-emphasis\)"/g)).toHaveLength(
      2,
    );
    expect(boxes).not.toMatch(ENGINE_COLORS);
  });
});
