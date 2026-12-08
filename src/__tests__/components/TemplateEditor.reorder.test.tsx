/**
 * 총평 템플릿 편집기의 블록 순서 — 순서 바꾸기 공용 끌기(`useReorder`)로 옮겼다(원장님 2026-12-08 «끌어 옮기기
 * 방식이 두 가지 남았다 — 하나로 합쳐»). 같은 날 «손잡이 없어도 드래그드랍가능하게» · «점 여섯개도 넣지마» —
 * 손잡이(메뉴 아이콘)를 걷고 블록 줄 전체가 끄는 판이다. 놓을 자리는 블록의 반으로 앞 · 뒤, 키보드는 줄 안
 * 어디에서든 Alt+↑ ↓. 고정 블록(헤더 · 푸터)은 끌리지 않고 그 자리로도 옮기지 않는다.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TemplateEditor } from "@/components/exam-analysis/commentary/v3/blocks/TemplateEditor";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import type {
  BlockAvailabilityInput,
  CommentaryTemplateConfig,
} from "@/lib/exam-analysis/blocks/types";
import { box, drag, dropMark, pointer } from "../helpers/reorderPointer";

const input = {
  commentary: {},
  questions: [],
  meta: { examTitle: "시험" },
} as unknown as BlockAvailabilityInput;

const LOCKED_TITLE = "고정 블록이라 옮길 수 없습니다";

function setup() {
  const onChange = vi.fn<(next: CommentaryTemplateConfig) => void>();
  render(
    <TemplateEditor
      value={DEFAULT_TEMPLATE}
      onChange={onChange}
      input={input}
    />,
  );
  /** 블록 줄 — 줄 전체가 끄는 판이다. */
  const row = (label: string) =>
    screen.getByRole("checkbox", { name: `${label} 표시` }).closest("li")!;
  /** 블록 줄의 이름 글자 — 줄의 글자에서 끈다. */
  const rowText = (label: string) => within(row(label)).getByText(label);
  const ids = () => onChange.mock.lastCall?.[0].blocks.map((block) => block.id);
  return { onChange, row, rowText, ids };
}

/** 블록 목록 0~400 × 0~800, 블록은 40px 마다 36px 높이(차례대로). */
function layout(anyRow: HTMLElement) {
  const list = anyRow.closest("ul")!;
  box(list, 0, 0, 400, 800);
  [...list.children].forEach((item, index) =>
    box(item, 0, index * 40, 400, index * 40 + 36),
  );
}

describe("총평 블록 순서 — 공용 끌기(줄째)", () => {
  it("손잡이가 없다 — 끌 수 있는 블록은 줄이 판이고, 고정 블록(헤더 · 푸터)에는 옮길 수 없다는 title 만", () => {
    const { row } = setup();
    expect(screen.queryByRole("button", { name: /끌어서 옮기기/ })).toBeNull();
    expect(document.querySelector("[data-locked]")).toBeNull();
    expect(row("핵심 지표 4종")).toHaveAttribute("data-reorder-handle");
    expect(row("핵심 지표 4종")).not.toHaveAttribute("title");
    for (const label of ["헤더", "푸터"]) {
      expect(row(label)).not.toHaveAttribute("data-reorder-handle");
      expect(row(label)).toHaveAttribute("title", LOCKED_TITLE);
    }
  });

  it("Alt+↓ 로 한 칸 — 줄 안 단추에서 눌러도 · 헤더 자리로는 Alt+↑ 도 못 간다", () => {
    const { onChange, row, ids } = setup();
    fireEvent.keyDown(row("핵심 지표 4종"), { key: "ArrowUp", altKey: true });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(
      screen.getByRole("button", { name: "핵심 지표 4종 아래로" }),
      { key: "ArrowDown", altKey: true },
    );
    expect(ids()?.slice(0, 3)).toEqual(["header", "feature", "kpi"]);
    expect(
      screen.getByRole("button", { name: "핵심 지표 4종 위로" }),
    ).toHaveAttribute("aria-keyshortcuts", "Alt+ArrowUp");
    expect(
      screen.getByRole("button", { name: "핵심 지표 4종 아래로" }),
    ).toHaveAttribute("aria-keyshortcuts", "Alt+ArrowDown");
  });

  it("줄을 끌어 다른 블록의 아래쪽 반에 놓으면 그 뒤로 — 헤더 앞 · 푸터 뒤로는 못 놓는다", () => {
    const { onChange, row, rowText, ids } = setup();
    layout(row("핵심 지표 4종"));
    // 핵심 지표(1번 자리, 40~76) → 인포그래픽(3번 자리, 120~156)의 아래쪽 반
    drag(rowText("핵심 지표 4종"), [10, 50], [10, 150]);
    expect(ids()?.slice(0, 4)).toEqual([
      "header",
      "feature",
      "infographic",
      "kpi",
    ]);
    // 헤더의 위쪽 반 · 푸터의 아래쪽 반 — 고정 블록이 밀리므로 막는다
    const rows = [...row("핵심 지표 4종").closest("ul")!.children];
    const footer = rows.findIndex((item) => item.textContent?.includes("푸터"));
    expect(footer).toBeGreaterThan(1);
    onChange.mockClear();
    for (const y of [5, footer * 40 + 30]) {
      pointer("pointerDown", rowText("핵심 지표 4종"), 10, 50);
      pointer("pointerMove", rowText("핵심 지표 4종"), 10, y);
      expect(dropMark()).toBeNull();
      pointer("pointerUp", rowText("핵심 지표 4종"), 10, y);
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  it("고정 블록은 줄을 끌어도 잡히지 않는다", () => {
    const { onChange, row, rowText } = setup();
    layout(row("헤더"));
    drag(rowText("헤더"), [10, 10], [10, 150]);
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("줄 안의 표시 칸 · 위아래 단추를 누르면 끌지 않고, 단추는 제 일을 한다", () => {
    const { onChange, row, ids } = setup();
    layout(row("핵심 지표 4종"));
    const checkbox = screen.getByRole("checkbox", {
      name: "핵심 지표 4종 표시",
    });
    const down = screen.getByRole("button", { name: "핵심 지표 4종 아래로" });
    for (const target of [checkbox, down]) {
      // 기본 동작(초점 · 체크)을 막지 않는다
      expect(pointer("pointerDown", target, 380, 50)).toBe(true);
      pointer("pointerMove", target, 380, 150);
      expect(dropMark()).toBeNull();
      expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
      pointer("pointerUp", target, 380, 150);
    }
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(down, { detail: 1 });
    expect(ids()?.slice(0, 3)).toEqual(["header", "feature", "kpi"]);
  });
});
