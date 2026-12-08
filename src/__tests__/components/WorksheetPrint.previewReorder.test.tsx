/**
 * 미리보기에서 바로 끌어 옮기기 — 원장님 2026-12-08 «미리보기에서 이동시키는 것도 아주 시안성이 좋은 것».
 *
 * «문제 순서» 탭이 열려 있을 때만(`onMove` 가 올 때만) 미리보기 지면의 문항을 끌어 다른 문항의 앞 · 뒤에 놓는다.
 * 놓으면 왼쪽 목록과 **같은** `move(index, offset)` 를 부른다. 쪽을 누르면 크게 보기는 그대로다 — 끌지 않은 누르기만.
 * 지면은 jsdom 에서 배치가 없으므로 문항 덩어리(`[data-measure-idx]`)의 상자를 손으로 준다.
 */
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { WorksheetPrint } from "@/components/unified/print/WorksheetPrint";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type ProblemReview,
} from "@/components/unified/print/types";
import type { StudioProblem } from "@/components/unified/types";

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

function box(
  el: Element,
  left: number,
  top: number,
  right: number,
  bottom: number,
) {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    left,
    top,
    right,
    bottom,
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
    toJSON: () => ({}),
  } as DOMRect);
}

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
  return { ...view, desk, buttons };
}

const transfer = () => ({
  setData: vi.fn(),
  setDragImage: vi.fn(),
  effectAllowed: "",
  dropEffect: "",
});
/** jsdom 에는 PointerEvent · DragEvent 의 좌표가 없다 — 쪽 순서 시험처럼 좌표를 따로 넣는다. */
function at(
  type: "pointerMove" | "pointerDown" | "dragStart" | "dragOver" | "drop",
  target: Element,
  x: number,
  y: number,
  dataTransfer?: object,
) {
  const event = createEvent[type](target, dataTransfer ? { dataTransfer } : {});
  Object.defineProperty(event, "clientX", { value: x });
  Object.defineProperty(event, "clientY", { value: y });
  fireEvent(target, event);
  return event;
}
const dropMark = (container: HTMLElement) =>
  container.querySelector("[data-preview-drop]");

describe("미리보기에서 끌어 옮기기 — «문제 순서» 탭일 때만", () => {
  it("문항 위에서만 끌 수 있다 — 잡는 손은 문항 위에서만(D-30)", () => {
    const { buttons } = setup(vi.fn());
    at("pointerMove", buttons[0], 100, 20); // 머리 · 여백
    expect(buttons[0]).not.toHaveAttribute("draggable", "true");
    at("pointerMove", buttons[0], 100, 100); // 1번 문항
    expect(buttons[0]).toHaveAttribute("draggable", "true");
    at("pointerMove", buttons[0], 100, 160); // 문항 사이 틈
    expect(buttons[0]).not.toHaveAttribute("draggable", "true");
  });

  it("2쪽 마지막 문항의 아래쪽 반에 놓으면 그 뒤로 — 왼쪽 목록과 같은 move", () => {
    const onMove = vi.fn();
    const { buttons, container } = setup(onMove);
    const dataTransfer = transfer();
    at("pointerMove", buttons[0], 100, 100);
    at("dragStart", buttons[0], 100, 100, dataTransfer);
    expect(dataTransfer.setData).toHaveBeenCalled();
    expect(dataTransfer.setDragImage).toHaveBeenCalled();
    // 끄는 문항은 흐리게 덮는다
    expect(container.querySelectorAll("[data-preview-dragging]")).toHaveLength(
      1,
    );
    at("dragOver", buttons[1], 500, 250, dataTransfer);
    const mark = dropMark(container) as HTMLElement;
    expect(mark).not.toBeNull();
    expect(mark.dataset.previewDrop).toBe("after");
    expect(mark.style.left).toBe("420px");
    expect(mark.style.width).toBe("340px");
    at("drop", buttons[1], 500, 250, dataTransfer);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(0, 3);
    expect(dropMark(container)).toBeNull();
    expect(container.querySelectorAll("[data-preview-dragging]")).toHaveLength(
      0,
    );
  });

  it("단 안의 틈 · 여백에 놓으면 가까운 문항의 앞 · 뒤로", () => {
    const onMove = vi.fn();
    const { buttons, container } = setup(onMove);
    const dataTransfer = transfer();
    at("pointerMove", buttons[1], 500, 200);
    at("dragStart", buttons[1], 500, 200, dataTransfer);
    at("dragOver", buttons[0], 100, 156, dataTransfer); // 1번 문항 바로 아래 틈
    expect(dropMark(container)).toHaveAttribute("data-preview-drop", "after");
    at("drop", buttons[0], 100, 156, dataTransfer);
    expect(onMove).toHaveBeenCalledWith(3, -2);
  });

  it("제자리에는 놓을 자리를 그리지 않고 move 도 부르지 않는다", () => {
    const onMove = vi.fn();
    const { buttons, container } = setup(onMove);
    const dataTransfer = transfer();
    at("pointerMove", buttons[0], 100, 100);
    at("dragStart", buttons[0], 100, 100, dataTransfer);
    const over = at("dragOver", buttons[0], 100, 110, dataTransfer); // 1번 문항 아래쪽 반 = 제 앞 틈
    expect(over.defaultPrevented).toBe(false);
    expect(dropMark(container)).toBeNull();
    at("drop", buttons[0], 100, 110, dataTransfer);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("끌기가 몇 px 움직인 뒤에 시작돼도 누른 그 문항을 잡는다", () => {
    const { buttons } = setup(vi.fn());
    const dataTransfer = transfer();
    at("pointerDown", buttons[0], 100, 146); // 1번 문항 맨 아래
    const start = at("dragStart", buttons[0], 100, 158, dataTransfer); // 틈으로 나간 뒤
    expect(start.defaultPrevented).toBe(false);
    expect(dataTransfer.setData).toHaveBeenCalledWith(
      "text/plain",
      "preview:0",
    );
  });

  it("띠 밖(안내 줄 등)에는 놓지 않는다", () => {
    const onMove = vi.fn();
    const { buttons, container } = setup(onMove);
    const dataTransfer = transfer();
    at("pointerDown", buttons[0], 100, 100);
    at("dragStart", buttons[0], 100, 100, dataTransfer);
    const root =
      buttons[0].closest("[data-paper-desk]")!.parentElement!.parentElement!;
    at("dragOver", root, 500, 620, dataTransfer); // 띠(0~600) 아래
    expect(dropMark(container)).toBeNull();
    at("drop", root, 500, 620, dataTransfer);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("문항 밖에서 시작한 끌기는 막는다", () => {
    const { buttons } = setup(vi.fn());
    const dataTransfer = transfer();
    const start = at("dragStart", buttons[0], 100, 20, dataTransfer);
    expect(start.defaultPrevented).toBe(true);
    expect(dataTransfer.setData).not.toHaveBeenCalled();
  });

  it("끌지 않고 누르면 그 쪽을 크게 본다 · 끈 뒤에 따라오는 누르기는 무시한다", () => {
    const { buttons } = setup(vi.fn());
    const dataTransfer = transfer();
    at("pointerDown", buttons[0], 100, 100);
    at("dragStart", buttons[0], 100, 100, dataTransfer);
    fireEvent.dragEnd(buttons[0], { dataTransfer });
    fireEvent.click(buttons[0], { detail: 1 });
    expect(screen.queryByRole("dialog")).toBeNull();
    at("pointerDown", buttons[0], 100, 100);
    fireEvent.click(buttons[0], { detail: 1 });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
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
      const { buttons, container, desk } = setup(onMove);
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
      const dataTransfer = transfer();
      at("pointerMove", buttons[1], 500, 200);
      at("dragStart", buttons[1], 500, 200, dataTransfer); // 3번(index 2)
      // 2번의 첫 조각(1쪽 아래) 어디에 놓아도 2번의 앞 — 막대는 첫 조각 위에
      at("dragOver", buttons[0], 100, 260, dataTransfer);
      const before = dropMark(container) as HTMLElement;
      expect(before.dataset.previewDrop).toBe("before");
      expect(before.style.top).toBe("168px");
      at("drop", buttons[0], 100, 260, dataTransfer);
      expect(onMove).toHaveBeenLastCalledWith(2, -1);
      // 2번의 뒷 조각(2쪽 머리) 위쪽 반에 놓아도 2번의 뒤 — 막대는 뒷 조각 아래에
      at("pointerMove", buttons[0], 100, 100);
      at("dragStart", buttons[0], 100, 100, dataTransfer); // 1번(index 0)
      at("dragOver", buttons[1], 500, 60, dataTransfer);
      const after = dropMark(container) as HTMLElement;
      expect(after.dataset.previewDrop).toBe("after");
      expect(after.style.top).toBe("148px");
      at("drop", buttons[1], 500, 60, dataTransfer);
      expect(onMove).toHaveBeenLastCalledWith(0, 1);
    } finally {
      layout.split = false;
    }
  });
});

describe("미리보기에서 끌어 옮기기 — 서식 설정 탭(onMove 없음)에서는 지금처럼", () => {
  it("끌 수 없고 안내 줄도 그대로다", () => {
    const { buttons } = setup(undefined);
    at("pointerMove", buttons[0], 100, 100);
    expect(buttons[0]).not.toHaveAttribute("draggable", "true");
    const dataTransfer = transfer();
    at("dragStart", buttons[0], 100, 100, dataTransfer);
    expect(dataTransfer.setData).not.toHaveBeenCalled();
    expect(
      screen.getByText("옆으로 넘겨 보고, 쪽을 누르면 크게 볼 수 있어요."),
    ).toBeInTheDocument();
  });

  it("탭을 닫으면 끌 수 있던 단추를 되돌린다", () => {
    const { buttons, rerender } = setup(vi.fn());
    at("pointerMove", buttons[0], 100, 100);
    expect(buttons[0]).toHaveAttribute("draggable", "true");
    rerender(
      <WorksheetPrint
        selected={selected}
        title="시험지"
        options={{ ...DEFAULT_PRINT_OPTIONS, showAnswers: false }}
        printMeta={DEFAULT_PRINT_META}
        onReady={vi.fn()}
      />,
    );
    expect(buttons[0]).not.toHaveAttribute("draggable", "true");
  });
});
