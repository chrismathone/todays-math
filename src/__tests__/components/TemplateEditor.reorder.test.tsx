/**
 * 총평 템플릿 편집기의 블록 순서 — 순서 바꾸기 공용 끌기(`useReorder`)로 옮겼다(원장님 2026-12-08 «끌어 옮기기
 * 방식이 두 가지 남았다 — 하나로 합쳐»). 끄는 것은 블록 앞 손잡이 하나, 놓을 자리는 블록의 반으로 앞 · 뒤,
 * 키보드는 Alt+↑ ↓. 고정 블록(헤더 · 푸터)은 끌지 않고 그 자리로도 옮기지 않는다.
 */
import { fireEvent, render, screen } from "@testing-library/react";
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

function setup() {
  const onChange = vi.fn<(next: CommentaryTemplateConfig) => void>();
  render(
    <TemplateEditor value={DEFAULT_TEMPLATE} onChange={onChange} input={input} />,
  );
  const grip = (label: string) =>
    screen.getByRole("button", { name: `${label} 끌어서 옮기기` });
  const ids = () => onChange.mock.lastCall?.[0].blocks.map((block) => block.id);
  return { onChange, grip, ids };
}

/** 블록 목록 0~400 × 0~800, 블록은 40px 마다 36px 높이(차례대로). */
function layout(anyGrip: HTMLElement) {
  const list = anyGrip.closest("ul")!;
  box(list, 0, 0, 400, 800);
  [...list.children].forEach((row, index) =>
    box(row, 0, index * 40, 400, index * 40 + 36),
  );
}

describe("총평 블록 순서 — 공용 끌기", () => {
  it("고정 블록(헤더 · 푸터)에는 손잡이가 없다", () => {
    setup();
    expect(
      screen.queryByRole("button", { name: "헤더 끌어서 옮기기" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "푸터 끌어서 옮기기" }),
    ).toBeNull();
  });

  it("Alt+↓ 로 한 칸 — 헤더 자리로는 Alt+↑ 도 못 간다", () => {
    const { onChange, grip, ids } = setup();
    fireEvent.keyDown(grip("핵심 지표 4종"), { key: "ArrowUp", altKey: true });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(grip("핵심 지표 4종"), {
      key: "ArrowDown",
      altKey: true,
    });
    expect(ids()?.slice(0, 3)).toEqual(["header", "feature", "kpi"]);
  });

  it("손잡이를 끌어 다른 블록의 아래쪽 반에 놓으면 그 뒤로 — 헤더 앞 · 푸터 뒤로는 못 놓는다", () => {
    const { onChange, grip, ids } = setup();
    layout(grip("핵심 지표 4종"));
    // 핵심 지표(1번 자리, 40~76) → 인포그래픽(3번 자리, 120~156)의 아래쪽 반
    drag(grip("핵심 지표 4종"), [10, 50], [10, 150]);
    expect(ids()?.slice(0, 4)).toEqual([
      "header",
      "feature",
      "infographic",
      "kpi",
    ]);
    // 헤더의 위쪽 반 · 푸터의 아래쪽 반 — 고정 블록이 밀리므로 막는다
    const rows = [...grip("핵심 지표 4종").closest("ul")!.children];
    const footer = rows.findIndex((row) => row.textContent?.includes("푸터"));
    expect(footer).toBeGreaterThan(1);
    onChange.mockClear();
    for (const y of [5, footer * 40 + 30]) {
      pointer("pointerDown", grip("핵심 지표 4종"), 10, 50);
      pointer("pointerMove", grip("핵심 지표 4종"), 10, y);
      expect(dropMark()).toBeNull();
      pointer("pointerUp", grip("핵심 지표 4종"), 10, y);
    }
    expect(onChange).not.toHaveBeenCalled();
  });
});
