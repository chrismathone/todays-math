import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  PaperStrip,
  type PaperStripPage,
} from "@/components/paper-strip/PaperStrip";
import { stripColumns, stripSpans } from "@/components/paper-strip/stripLayout";

/**
 * 지면 띠 편집 격자의 묶음 · 카드 폭 · 마지막 줄 채우기 · 흐름 배치(교재 만들기 «구성 확인», 원장님 확정 2026-12-08 E안
 * «카드 크기만 스마트하게 여백 안 생기게»). 줄 끝 여백은 Chromium 측정(`scripts/qa/check-quick-create-review.mjs` — 1280 · 1440 · 1024)이 잰다.
 */
describe("strip columns", () => {
  const fit = { longest: 7, minWidth: 96, maxWidth: 150 };
  it("lets the longest group fill one row when its cards stay within the width bounds", () => {
    // 7 cards of (900 - 6×12) / 7 ≈ 118px.
    expect(stripColumns(900, 12, fit)).toBe(7);
  });
  it("adds columns when the cards would grow past the widest, and drops them when they would shrink past the narrowest", () => {
    expect(stripColumns(1400, 12, fit)).toBe(9);
    expect(stripColumns(600, 12, fit)).toBe(5);
    expect(stripColumns(60, 12, fit)).toBe(1);
  });
});

describe("strip spans", () => {
  it("widens notice cards so the last row ends at the edge, never past a row end", () => {
    const keys = ["a", "b", "c", "note", "d", "e", "f"];
    // 7 items in rows of 4: one short. The note (column 3) can only widen inside its row — it is at the end.
    expect([...stripSpans(keys, 4, new Set(["note"])).spans]).toEqual([]);
    const fillers = new Set(["note", "more"]);
    const layout = stripSpans(["a", "note", "b", "c", "more", "d"], 4, fillers);
    // 6 items: two short; the first notice takes both.
    expect(layout.spans.get("note")).toBe(3);
    expect(layout.columnOf.get("b")).toBe(0);
    expect(layout.columnOf.get("d")).toBe(3);
    const full = stripSpans(["a", "b", "c", "d"], 4, fillers);
    expect(full.spans.size).toBe(0);
  });
  it("shares the shortfall when one notice cannot take all of it", () => {
    const layout = stripSpans(
      ["a", "b", "note", "c", "d", "more", "e"],
      4,
      new Set(["note", "more"]),
    );
    // 7 items: one short. «note» sits in column 2 and can widen by one.
    expect(layout.spans.get("note")).toBe(2);
    expect(layout.spans.has("more")).toBe(false);
    expect(layout.cells % 4).toBe(0);
  });
});

const page = (key: string, movable = true): PaperStripPage => ({
  key,
  node: <span>{key} 그림</span>,
  caption: <span>{key}</span>,
  ...(movable ? { enlargeLabel: `${key} 크게 보기` } : {}),
});

describe("grouped, flowing strip", () => {
  it("names each group, heads its first card and leaves fixed cards without a button", () => {
    render(
      <PaperStrip
        pages={[
          page("표지", false),
          page("학습 안내"),
          page("개념 설명"),
          page("유형 문제"),
        ]}
        hint={null}
        label="구성 미리보기"
        editable={{
          selectedKey: "개념 설명",
          onSelect: vi.fn(),
          aside: <p>크게 보기</p>,
          after: <p>색</p>,
          layout: "flow",
          fit: { longest: 2, minWidth: 96, maxWidth: 150 },
          groupOf: (p) =>
            p.key === "표지" || p.key === "학습 안내"
              ? { key: "front", label: "책 앞" }
              : { key: "u1", label: "1단원 · 소인수분해" },
        }}
      />,
    );
    const grid = screen.getByRole("region", { name: "구성 미리보기" });
    const front = within(grid).getByRole("group", { name: "책 앞" });
    const unit = within(grid).getByRole("group", {
      name: "1단원 · 소인수분해",
    });
    expect(within(front).getAllByRole("figure")).toHaveLength(2);
    expect(within(unit).getAllByRole("figure")).toHaveLength(2);
    // One small head per group, on its first card.
    expect(within(front).getAllByText("책 앞")).toHaveLength(1);
    expect(
      within(front)
        .getAllByRole("figure")[0]!
        .querySelector("[data-strip-head]"),
    ).toHaveTextContent("책 앞");
    // D-30: a fixed card is not a control.
    expect(
      within(front).queryByRole("button", { name: "표지 크게 보기" }),
    ).toBeNull();
    expect(
      within(front).getByRole("button", { name: "학습 안내 크게 보기" }),
    ).toBeVisible();
    expect(screen.getByText("색")).toBeVisible();
    expect(grid.closest("[data-layout]")).toHaveAttribute(
      "data-layout",
      "flow",
    );
    expect(
      screen.getByRole("complementary", { name: "선택한 쪽" }),
    ).toHaveTextContent("크게 보기");
  });

  it("runs a head over its group's row, but not again over a widened first card", () => {
    // jsdom has no layout: the strip keeps `longest` columns, here 4. Rows: [a b c d] [more(×4)].
    render(
      <PaperStrip
        pages={[
          page("a"),
          page("b"),
          page("c"),
          page("d"),
          page("more", false),
        ]}
        hint={null}
        label="구성 미리보기"
        editable={{
          selectedKey: null,
          onSelect: vi.fn(),
          aside: null,
          layout: "flow",
          fit: { longest: 4, minWidth: 96, maxWidth: 150 },
          fillers: new Set(["more"]),
          groupOf: (p) =>
            p.key === "more"
              ? { key: "rest", label: "…" }
              : { key: "u1", label: "1단원" },
        }}
      />,
    );
    const head = (name: string) =>
      within(screen.getByRole("group", { name })).getAllByRole("figure")[0]!;
    expect(head("1단원").style.getPropertyValue("--strip-head-span")).toBe("4");
    const wide = head("…");
    expect(wide.style.gridColumn).toBe("span 4");
    // `100%` of the head is the widened card itself: a span of 4 would make it 4 × that.
    expect(wide.style.getPropertyValue("--strip-head-span")).toBe("1");
  });

  it("keeps the old split strip as it was without the new options", () => {
    render(
      <PaperStrip
        pages={[page("p1"), page("p2")]}
        hint={null}
        editable={{ selectedKey: null, onSelect: vi.fn(), aside: <p>상세</p> }}
      />,
    );
    const grid = screen.getByRole("region", { name: "지면 미리보기" });
    expect(within(grid).queryByRole("group")).toBeNull();
    expect(grid.closest("[data-layout]")).toHaveAttribute(
      "data-layout",
      "split",
    );
    expect(grid.querySelector("[data-strip-head]")).toBeNull();
  });
});
