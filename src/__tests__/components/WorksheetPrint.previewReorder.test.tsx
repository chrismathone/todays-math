/**
 * 미리보기에서 바로 끌어 옮기기 — 원장님 2026-12-08 «미리보기에서 이동시키는 것도 아주 시안성이 좋은 것».
 *
 * «문제 순서» 탭이 열려 있을 때만(`onMove` 가 올 때만) 미리보기 지면의 문항을 끌어 다른 문항의 앞 · 뒤에 놓는다.
 * 놓으면 왼쪽 목록과 **같은** `move(index, offset)` 를 부른다. 쪽을 누르면 크게 보기는 그대로다 — 끌지 않은 누르기만.
 * 끄는 장치는 순서 바꾸기 공용 끌기(`useReorder`, 포인터 이벤트) — 목록 · ① «쪽 순서»와 한 벌.
 * 지면은 jsdom 에서 배치가 없으므로 문항 덩어리(`[data-measure-idx]`)의 상자를 손으로 준다.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { WorksheetPrint } from "@/components/unified/print/WorksheetPrint";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type ProblemReview,
} from "@/components/unified/print/types";
import type { StudioProblem } from "@/components/unified/types";
import { box, drag, dropMark, pointer } from "../helpers/reorderPointer";

// 두 쪽 × 두 문항 — 1쪽 [0, 1] · 2쪽 [2, 3]. `split` 이면 2번 문항이 «이어 싣기»로 1쪽 끝 · 2쪽 머리에 쪼개진다.
const layout = vi.hoisted(() => ({ split: false }));
vi.mock("@/components/unified/print/useMeasuredPages", () => ({
  useMeasuredPages: (_template: unknown, problems: ProblemReview[]) => ({
    pages: !problems.length
      ? []
      : layout.split
        ? [
            {
              indices: [0, 1],
              scales: [1, 1],
              pieces: [undefined, { from: 0, to: 80, scale: 1 }],
            },
            {
              indices: [1, 2],
              scales: [1, 1],
              pieces: [{ from: 80, to: 160, scale: 1 }, undefined],
            },
          ]
        : [
            { indices: [0, 1], scales: [1, 1] },
            { indices: [2, 3], scales: [1, 1] },
          ],
    ready: true,
    layoutError: false,
    fontError: false,
    fontStyle: {},
    measureNode: null,
  }),
}));
vi.mock("@/components/unified/print/useMeasuredAnswerPages", () => ({
  useMeasuredAnswerPages: () => ({
    pages: [],
    ready: true,
    layoutError: false,
    layoutMessage: "",
    fontError: false,
    fontStyle: {},
    measureNode: null,
  }),
}));

const problem = (id: string): StudioProblem => ({
  id,
  content: `문제 ${id}`,
  answer: "1",
  solution: "",
  grade: "중1",
  chapter: "수와 연산",
  section: "",
  difficulty: "기본",
  problemCode: "",
  figureUrls: [],
  figureSvg: null,
  figureDims: [],
  figureSourceMm: [],
});
const selected = ["a", "b", "c", "d"].map(problem);

const dialogMethods = ["showModal", "close"] as const;
const originalDialogMethods = dialogMethods.map((name) =>
  Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name),
);
beforeAll(() => {
  for (const name of dialogMethods)
    Object.defineProperty(HTMLDialogElement.prototype, name, {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        if (name === "showModal") this.setAttribute("open", "");
        else this.removeAttribute("open");
      },
    });
});
afterAll(() => {
  dialogMethods.forEach((name, index) => {
    const original = originalDialogMethods[index];
    if (original)
      Object.defineProperty(HTMLDialogElement.prototype, name, original);
    else
      delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>)[name];
  });
});

/** 지면 띠 — 1쪽은 x 0~380, 2쪽은 x 400~780. 각 쪽에 문항 둘(y 50~150 · 170~270). */
function setup(onMove?: (index: number, offset: number) => void) {
  const view = render(
    <WorksheetPrint
      selected={selected}
      title="시험지"
      options={{ ...DEFAULT_PRINT_OPTIONS, showAnswers: false }}
      printMeta={DEFAULT_PRINT_META}
      onReady={vi.fn()}
      onMove={onMove}
    />,
  );
  const desk = screen.getByRole("region", { name: "시험지 미리보기" });
  box(desk, 0, 0, 800, 600);
  box(desk.parentElement!.parentElement!, 0, 0, 800, 640);
  const figures = [...desk.querySelectorAll("figure")];
  const blocks = figures.map((figure) =>
    [...figure.querySelectorAll<HTMLElement>("[data-measure-idx]")].filter(
      (el) => !el.parentElement?.closest("[data-measure-idx]"),
    ),
  );
  expect(blocks.map((page) => page.length)).toEqual([2, 2]);
  box(blocks[0][0], 20, 50, 360, 150);
  box(blocks[0][1], 20, 170, 360, 270);
  box(blocks[1][0], 420, 50, 760, 150);
  box(blocks[1][1], 420, 170, 760, 270);
  const buttons = figures.map((figure) =>
    figure.querySelector<HTMLButtonElement>("button")!,
  );
  return { ...view, desk, buttons, blocks };
}

describe("미리보기에서 끌어 옮기기 — «문제 순서» 탭일 때만", () => {
  it("문항 위에서만 끌 수 있다 — 잡는 손은 문항 위에서만(D-30)", () => {
    const { buttons } = setup(vi.fn());
    pointer("pointerMove", buttons[0], 100, 20); // 머리 · 여백
    expect(buttons[0]).not.toHaveAttribute("data-reorder-handle");
    pointer("pointerMove", buttons[0], 100, 100); // 1번 문항
    expect(buttons[0]).toHaveAttribute("data-reorder-handle");
    pointer("pointerMove", buttons[0], 100, 160); // 문항 사이 틈
    expect(buttons[0]).not.toHaveAttribute("data-reorder-handle");
  });

  it("2쪽 마지막 문항의 아래쪽 반에 놓으면 그 뒤로 — 왼쪽 목록과 같은 move", () => {
    const onMove = vi.fn();
    const { buttons, blocks } = setup(onMove);
    pointer("pointerDown", buttons[0], 100, 100);
    pointer("pointerMove", buttons[0], 300, 180);
    // 끄는 문항은 흐리게(① 의 0.35 — 표지 data-reorder-dragging)
    expect(blocks[0][0]).toHaveAttribute("data-reorder-dragging");
    pointer("pointerMove", buttons[0], 500, 250);
    const mark = dropMark()!;
    expect(mark).not.toBeNull();
    expect(mark.dataset.reorderDrop).toBe("after");
    expect(mark.dataset.reorderTarget).toBe("3");
    // 문항 폭에서 양 끝 4px 안 · 위 틈(150~170)만큼 띄운 4px 막대
    expect(mark.style.left).toBe("424px");
    expect(mark.style.width).toBe("332px");
    expect(mark.style.top).toBe("278px");
    pointer("pointerUp", buttons[0], 500, 250);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(0, 3);
    expect(dropMark()).toBeNull();
    expect(blocks[0][0]).not.toHaveAttribute("data-reorder-dragging");
  });

  it("단 안의 틈 · 여백에 놓으면 가까운 문항의 앞 · 뒤로", () => {
    const onMove = vi.fn();
    const { buttons } = setup(onMove);
    pointer("pointerDown", buttons[1], 500, 200);
    pointer("pointerMove", buttons[1], 100, 156); // 1번 문항 바로 아래 틈
    expect(dropMark()).toHaveAttribute("data-reorder-drop", "after");
    pointer("pointerUp", buttons[1], 100, 156);
    expect(onMove).toHaveBeenCalledWith(3, -2);
  });

  it("제자리에는 놓을 자리를 그리지 않고 move 도 부르지 않는다", () => {
    const onMove = vi.fn();
    const { buttons } = setup(onMove);
    pointer("pointerDown", buttons[0], 100, 100);
    pointer("pointerMove", buttons[0], 100, 110); // 1번 문항 아래쪽 반 = 제 앞 틈
    expect(dropMark()).toBeNull();
    pointer("pointerUp", buttons[0], 100, 110);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("끌기가 몇 px 움직인 뒤에 시작돼도 누른 그 문항을 잡는다", () => {
    const { buttons, blocks } = setup(vi.fn());
    pointer("pointerDown", buttons[0], 100, 146); // 1번 문항 맨 아래
    pointer("pointerMove", buttons[0], 100, 158); // 틈으로 나간 뒤
    expect(blocks[0][0]).toHaveAttribute("data-reorder-dragging");
    pointer("pointerUp", buttons[0], 100, 158);
  });

  it("띠 밖(안내 줄 등)에는 놓지 않는다", () => {
    const onMove = vi.fn();
    const { buttons } = setup(onMove);
    pointer("pointerDown", buttons[0], 100, 100);
    pointer("pointerMove", buttons[0], 500, 250);
    pointer("pointerMove", buttons[0], 500, 620); // 띠(0~600) 아래
    expect(dropMark()).toBeNull();
    pointer("pointerUp", buttons[0], 500, 620);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("문항 밖에서 시작한 끌기는 막는다", () => {
    const onMove = vi.fn();
    const { buttons } = setup(onMove);
    drag(buttons[0], [100, 20], [500, 250]);
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
    expect(onMove).not.toHaveBeenCalled();
  });

  it("끌지 않고 누르면 그 쪽을 크게 본다 · 끈 뒤에 따라오는 누르기는 무시한다", () => {
    const { buttons } = setup(vi.fn());
    drag(buttons[0], [100, 100], [100, 120]);
    fireEvent.click(buttons[0], { detail: 1 });
    expect(screen.queryByRole("dialog")).toBeNull();
    pointer("pointerDown", buttons[0], 100, 100);
    pointer("pointerUp", buttons[0], 100, 100);
    fireEvent.click(buttons[0], { detail: 1 });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("손가락은 길게 눌러야 끌린다 — 바로 쓸면 옆 쪽으로 넘기기", () => {
    vi.useFakeTimers();
    try {
      const onMove = vi.fn();
      const { buttons, blocks } = setup(onMove);
      const touch = { pointerType: "touch" } as const;
      pointer("pointerDown", buttons[0], 100, 100, touch);
      pointer("pointerMove", buttons[0], 60, 100, touch); // 길게 누르기 전에 쓸었다
      act(() => vi.advanceTimersByTime(400));
      pointer("pointerMove", buttons[0], 500, 250, touch);
      expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
      pointer("pointerUp", buttons[0], 500, 250, touch);
      expect(onMove).not.toHaveBeenCalled();
      pointer("pointerDown", buttons[0], 100, 100, touch);
      act(() => vi.advanceTimersByTime(400));
      expect(blocks[0][0]).toHaveAttribute("data-reorder-dragging");
      pointer("pointerMove", buttons[0], 500, 250, touch);
      pointer("pointerUp", buttons[0], 500, 250, touch);
      expect(onMove).toHaveBeenCalledWith(0, 3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("안내 줄이 끌기를 알린다", () => {
    setup(vi.fn());
    expect(
      screen.getByText(
        "문제를 끌어 순서를 바꾸고, 쪽을 누르면 크게 볼 수 있어요.",
      ),
    ).toBeInTheDocument();
  });
});

describe("미리보기에서 끌어 옮기기 — «문제 이어 싣기»로 쪼개진 문항", () => {
  it("조각마다 한 덩어리 — 첫 조각은 그 문항의 앞, 뒷 조각은 그 문항의 뒤", () => {
    layout.split = true;
    try {
      const onMove = vi.fn();
      const { buttons, desk } = setup(onMove);
      // 쪽마다 [1번, 2번 첫 조각] · [2번 뒷 조각, 3번] — 조각은 창(`[data-flow-piece]`)의 상자로 잰다.
      const pieces = desk.querySelectorAll("[data-flow-piece]");
      expect(pieces).toHaveLength(2);
      box(pieces[0], 20, 170, 360, 270);
      box(pieces[1], 420, 50, 760, 150);
      // 창 안의 문항은 통째로 그려져 창 밖으로 넘친다(높이 160 · 뒷 조각은 80 끌어올림) — 재는 것은 창이다.
      const inner = [...pieces].map((piece) =>
        piece.querySelector("[data-measure-idx]")!,
      );
      box(inner[0], 20, 170, 360, 330);
      box(inner[1], 420, -30, 760, 130);
      pointer("pointerDown", buttons[1], 500, 200); // 3번(index 2)
      // 2번의 첫 조각(1쪽 아래) 어디에 놓아도 2번의 앞 — 막대는 첫 조각 위 틈(150~170)의 가운데에
      pointer("pointerMove", buttons[1], 100, 260);
      const before = dropMark()!;
      expect(before.dataset.reorderDrop).toBe("before");
      expect(before.style.top).toBe("158px");
      pointer("pointerUp", buttons[1], 100, 260);
      expect(onMove).toHaveBeenLastCalledWith(2, -1);
      // 2번의 뒷 조각(2쪽 머리) 위쪽 반에 놓아도 2번의 뒤 — 막대는 뒷 조각 아래 틈(150~170)의 가운데에
      pointer("pointerDown", buttons[0], 100, 100); // 1번(index 0)
      pointer("pointerMove", buttons[1], 500, 60);
      const after = dropMark()!;
      expect(after.dataset.reorderDrop).toBe("after");
      expect(after.style.top).toBe("158px");
      pointer("pointerUp", buttons[0], 500, 60);
      expect(onMove).toHaveBeenLastCalledWith(0, 1);
    } finally {
      layout.split = false;
    }
  });
});

describe("미리보기에서 끌어 옮기기 — 서식 설정 탭(onMove 없음)에서는 지금처럼", () => {
  it("끌 수 없고 안내 줄도 그대로다", () => {
    const { buttons } = setup(undefined);
    pointer("pointerMove", buttons[0], 100, 100);
    expect(buttons[0]).not.toHaveAttribute("data-reorder-handle");
    drag(buttons[0], [100, 100], [500, 250]);
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
    expect(dropMark()).toBeNull();
    const hint = screen.getByText(
      "옆으로 넘겨 보고, 쪽을 누르면 크게 볼 수 있어요.",
    );
    expect(hint).toBeInTheDocument();
    // «미리보기 · A4 · …»와 안내가 한 줄에(원장님 2026-12-26 «이거 1행으로 해서 행절약»)
    expect(hint.closest("[data-paper-strip-head]")).toHaveTextContent(
      /미리보기 · A4 · 1단 · 4문항 · 2쪽/,
    );
  });

  it("탭을 닫으면 끌 수 있던 단추를 되돌린다", () => {
    const { buttons, rerender } = setup(vi.fn());
    pointer("pointerMove", buttons[0], 100, 100);
    expect(buttons[0]).toHaveAttribute("data-reorder-handle");
    rerender(
      <WorksheetPrint
        selected={selected}
        title="시험지"
        options={{ ...DEFAULT_PRINT_OPTIONS, showAnswers: false }}
        printMeta={DEFAULT_PRINT_META}
        onReady={vi.fn()}
      />,
    );
    expect(buttons[0]).not.toHaveAttribute("data-reorder-handle");
  });
});
