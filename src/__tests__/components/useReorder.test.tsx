/**
 * 순서 바꾸기 공용 끌기 `useReorder` — 원장님 2026-12-08 «끌어 옮기기 방식이 두 가지 남았다 — 하나로 합쳐».
 *
 * 끄는 장치는 포인터 이벤트 하나(마우스 · 손가락 · 펜이 한 길). 모양은 ① «쪽 순서»의 것(4px 강조색 막대 ·
 * 끄는 것 0.35). 키보드는 손잡이에서 Alt+방향키 한 칸. 놓기의 셈은 `reorderMath` 하나.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { moveItem } from "@/components/reorder/reorderMath";
import { useReorder, type ReorderMove } from "@/components/reorder/useReorder";
import { box, drag, dropMark, pointer } from "../helpers/reorderPointer";

type Props = {
  initial?: string[];
  surface?: boolean;
  canDrag?: (index: number) => boolean;
  canDrop?: (move: ReorderMove & { target: number }) => boolean;
  onClick?: (item: string) => void;
};

function Harness({
  initial = ["a", "b", "c", "d"],
  surface,
  canDrag,
  canDrop,
  onClick,
}: Props) {
  const [items, setItems] = useState(initial);
  const root = useRef<HTMLOListElement>(null);
  const reorder = useReorder({
    axis: "y",
    count: items.length,
    root,
    canDrag,
    canDrop,
    label: (index) => `${index + 1}번`,
    onMove: ({ from, offset }) =>
      setItems((list) => moveItem(list, from, offset)),
  });
  return (
    <div>
      <ol ref={root} aria-label="목록">
        {items.map((item, index) => (
          <li key={item} {...reorder.itemProps(index)}>
            <button
              type="button"
              aria-label={`${item} 끌기`}
              {...reorder.handleProps(index, { surface })}
              onClick={() => onClick?.(item)}
            >
              ⠿
            </button>
            {item}
          </li>
        ))}
      </ol>
      {reorder.overlay}
      <p aria-label="순서">{items.join(",")}</p>
    </div>
  );
}

/** 목록 0~200 × 0~200, 항목은 34px 마다 30px 높이 — DOM 차례대로. */
function layout() {
  const list = screen.getByRole("list", { name: "목록" });
  box(list, 0, 0, 200, 200);
  within(list)
    .getAllByRole("listitem")
    .forEach((row, index) => box(row, 0, index * 34, 200, index * 34 + 30));
}
const handle = (item: string) =>
  screen.getByRole("button", { name: `${item} 끌기` });
const statusRole = () => screen.getByRole("status", { hidden: true });
const orderText = () => screen.getByLabelText("순서").textContent;
const live = () =>
  document.querySelector<HTMLElement>("[data-reorder-live]")!.textContent;

afterEach(() => vi.useRealTimers());

describe("useReorder — 포인터로 끌어 옮기기", () => {
  it("누르고 끌어 아래 항목의 아래쪽 반에서 떼면 그 뒤로 — 막대 · 흐림 · 알림", () => {
    render(<Harness />);
    layout();
    pointer("pointerDown", handle("a"), 10, 15);
    pointer("pointerMove", handle("a"), 10, 40);
    // 끄는 항목은 흐리게(① 의 0.35 — 표시는 data-reorder-dragging)
    expect(handle("a").closest("li")).toHaveAttribute("data-reorder-dragging");
    pointer("pointerMove", handle("a"), 10, 90); // c(68~98)의 아래쪽 반
    const mark = dropMark()!;
    expect(mark).toHaveAttribute("data-reorder-drop", "after");
    expect(mark).toHaveAttribute("data-reorder-target", "2");
    // c 와 d 사이 틈(98~102)의 가운데 4px, 양 끝 4px 안으로
    expect(mark.style.top).toBe("98px");
    expect(mark.style.height).toBe("4px");
    expect(mark.style.left).toBe("4px");
    expect(mark.style.width).toBe("192px");
    pointer("pointerUp", handle("a"), 10, 90);
    expect(orderText()).toBe("b,c,a,d");
    expect(dropMark()).toBeNull();
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
    expect(live()).toContain("1번, 3번째로 옮겼습니다.");
  });

  it("위쪽 반에서 떼면 그 항목 앞으로", () => {
    render(<Harness />);
    layout();
    drag(handle("d"), [10, 115], [10, 70]); // c(68~98)의 위쪽 반
    expect(orderText()).toBe("a,b,d,c");
  });

  it("제자리 틈에는 막대를 그리지 않고 옮기지 않는다", () => {
    render(<Harness />);
    layout();
    pointer("pointerDown", handle("b"), 10, 45);
    pointer("pointerMove", handle("b"), 10, 25); // a 의 아래쪽 반 = b 의 제 앞 틈
    expect(dropMark()).toBeNull();
    pointer("pointerUp", handle("b"), 10, 25);
    expect(orderText()).toBe("a,b,c,d");
  });

  it("움직이지 않고 떼면 끌기가 아니다 — 누르기는 원래 동작", () => {
    const onClick = vi.fn();
    render(<Harness onClick={onClick} />);
    layout();
    pointer("pointerDown", handle("a"), 10, 15);
    pointer("pointerMove", handle("a"), 12, 16); // 흔들림(4px 아래)
    pointer("pointerUp", handle("a"), 12, 16);
    fireEvent.click(handle("a"), { detail: 1 });
    expect(onClick).toHaveBeenCalledWith("a");
    expect(orderText()).toBe("a,b,c,d");
  });

  it("끈 뒤 따라오는 누르기는 무시하고, 다음 누르기 · 키보드 누르기는 받는다", () => {
    const onClick = vi.fn();
    render(<Harness onClick={onClick} />);
    layout();
    drag(handle("a"), [10, 15], [10, 90]);
    fireEvent.click(handle("a"), { detail: 1 });
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(handle("b"), { detail: 0 }); // 키보드 누르기
    expect(onClick).toHaveBeenLastCalledWith("b");
    pointer("pointerDown", handle("c"), 10, 15);
    pointer("pointerUp", handle("c"), 10, 15);
    fireEvent.click(handle("c"), { detail: 1 });
    expect(onClick).toHaveBeenLastCalledWith("c");
  });

  it("Esc · pointercancel 로 그만두면 옮기지 않고 표시를 걷는다", () => {
    render(<Harness />);
    layout();
    pointer("pointerDown", handle("a"), 10, 15);
    pointer("pointerMove", handle("a"), 10, 90);
    expect(dropMark()).not.toBeNull();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(dropMark()).toBeNull();
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
    pointer("pointerUp", handle("a"), 10, 90);
    expect(orderText()).toBe("a,b,c,d");

    pointer("pointerDown", handle("a"), 10, 15);
    pointer("pointerMove", handle("a"), 10, 90);
    pointer("pointerCancel", handle("a"), 10, 90);
    expect(dropMark()).toBeNull();
    pointer("pointerUp", handle("a"), 10, 90);
    expect(orderText()).toBe("a,b,c,d");
  });

  it("목록 밖에서 떼면 옮기지 않는다", () => {
    render(<Harness />);
    layout();
    pointer("pointerDown", handle("a"), 10, 15);
    pointer("pointerMove", handle("a"), 10, 90);
    pointer("pointerMove", handle("a"), 10, 260); // 목록(0~200) 아래
    expect(dropMark()).toBeNull();
    pointer("pointerUp", handle("a"), 10, 260);
    expect(orderText()).toBe("a,b,c,d");
  });

  it("끌 수 없는 항목은 잡히지 않고 · 놓을 수 없는 자리에는 막대가 없다", () => {
    render(
      <Harness
        canDrag={(index) => index !== 0}
        canDrop={({ to }) => to !== 3}
      />,
    );
    layout();
    // D-30 — 끌 수 있는 손잡이에만 표지(잡는 손 커서)
    expect(handle("a")).not.toHaveAttribute("data-reorder-handle");
    expect(handle("b")).toHaveAttribute("data-reorder-handle");
    drag(handle("a"), [10, 15], [10, 90]);
    expect(orderText()).toBe("a,b,c,d");
    pointer("pointerDown", handle("b"), 10, 45);
    pointer("pointerMove", handle("b"), 10, 125); // d 뒤 → 자리 3 — 막는다
    expect(dropMark()).toBeNull();
    pointer("pointerUp", handle("b"), 10, 125);
    expect(orderText()).toBe("a,b,c,d");
  });

  it("손가락 — 작은 손잡이는 바로 끌린다", () => {
    render(<Harness />);
    layout();
    drag(handle("a"), [10, 15], [10, 40], [10, 90]);
    expect(orderText()).toBe("b,c,a,d");
    layout();
    pointer("pointerDown", handle("a"), 10, 85, { pointerType: "touch" });
    pointer("pointerMove", handle("a"), 10, 60, { pointerType: "touch" });
    pointer("pointerMove", handle("a"), 10, 10, { pointerType: "touch" });
    pointer("pointerUp", handle("a"), 10, 10, { pointerType: "touch" });
    expect(orderText()).toBe("a,b,c,d");
  });

  it("손가락 — 넓은 판(surface)은 길게 눌러야 끌린다 · 바로 쓸면 끌지 않는다(넘기기)", () => {
    vi.useFakeTimers();
    render(<Harness surface />);
    layout();
    const touch = { pointerType: "touch" } as const;
    pointer("pointerDown", handle("a"), 10, 15, touch);
    pointer("pointerMove", handle("a"), 10, 40, touch); // 길게 누르기 전에 움직임 — 넘기기
    pointer("pointerMove", handle("a"), 10, 90, touch);
    expect(dropMark()).toBeNull();
    pointer("pointerUp", handle("a"), 10, 90, touch);
    expect(orderText()).toBe("a,b,c,d");

    pointer("pointerDown", handle("a"), 10, 15, touch);
    act(() => vi.advanceTimersByTime(400));
    expect(handle("a").closest("li")).toHaveAttribute("data-reorder-dragging");
    pointer("pointerMove", handle("a"), 10, 90, touch);
    expect(dropMark()).not.toBeNull();
    pointer("pointerUp", handle("a"), 10, 90, touch);
    expect(orderText()).toBe("b,c,a,d");
  });

  it("마우스는 넓은 판도 바로 끌린다", () => {
    render(<Harness surface />);
    layout();
    drag(handle("a"), [10, 15], [10, 90]);
    expect(orderText()).toBe("b,c,a,d");
  });

  it("목록이 스크롤되면 가장자리에서 저절로 넘긴다", () => {
    render(<Harness />);
    layout();
    const list = screen.getByRole("list", { name: "목록" });
    list.style.overflowY = "auto";
    let top = 0;
    Object.defineProperty(list, "scrollHeight", { value: 600 });
    Object.defineProperty(list, "clientHeight", { value: 200 });
    Object.defineProperty(list, "scrollTop", {
      get: () => top,
      set: (value: number) => (top = value),
    });
    pointer("pointerDown", handle("a"), 10, 15);
    pointer("pointerMove", handle("a"), 10, 195); // 아래 가장자리
    expect(top).toBeGreaterThan(0);
    pointer("pointerUp", handle("a"), 10, 195);
  });
});

/*
 * 줄째 끌기 — 원장님 2026-12-08 «손잡이 없어도 드래그드랍가능하게» · «점 여섯개도 넣지마».
 * 손잡이(⠿) 없이 줄(행 · 카드) 전체가 끄는 판이다. 줄 안의 단추 · 고르기 칸 · 링크를 누르면 끌지 않고 그 컨트롤이
 * 제 일을 한다. 마우스는 4px 움직여야, 손가락은 길게 눌러야 끌린다(쓸어 넘기기는 그대로). 키보드는 줄 안
 * 어디에서든 Alt+↑ ↓.
 */
type RowProps = {
  initial?: string[];
  canDrag?: (index: number) => boolean;
  onRemove?: (item: string) => void;
  /** 줄이 초점을 받을 수 있나(tabIndex -1) — 기본 참 */
  focusable?: boolean;
  /** 열쇠에 자리를 넣어 옮길 때마다 줄을 새로 그린다(시험지 만들기 검토 목록처럼) */
  remount?: boolean;
};

function RowHarness({
  initial = ["a", "b", "c", "d"],
  canDrag,
  onRemove,
  focusable = true,
  remount = false,
}: RowProps) {
  const [items, setItems] = useState(initial);
  const root = useRef<HTMLOListElement>(null);
  const reorder = useReorder({
    axis: "y",
    count: items.length,
    root,
    canDrag,
    label: (index) => `${index + 1}번`,
    onMove: ({ from, offset }) =>
      setItems((list) => moveItem(list, from, offset)),
  });
  return (
    <div>
      <ol ref={root} aria-label="목록">
        {items.map((item, index) => (
          <li
            key={remount ? `${item}:${index}` : item}
            {...(focusable ? { tabIndex: -1 } : {})}
            {...reorder.itemProps(index)}
            {...reorder.handleProps(index, { surface: true })}
          >
            <span>{item} 글</span>
            <span data-reorder-ignore="">{item} 메모</span>
            <select aria-label={`${item} 표현`} defaultValue="가">
              <option>가</option>
            </select>
            <button
              type="button"
              aria-label={`${item} 위로`}
              disabled={index === 0}
              onClick={() => setItems((list) => moveItem(list, index, -1))}
            >
              ↑
            </button>
            <button
              type="button"
              aria-label={`${item} 빼기`}
              onClick={() => onRemove?.(item)}
            >
              ×
            </button>
          </li>
        ))}
      </ol>
      {reorder.overlay}
      <p aria-label="순서">{items.join(",")}</p>
    </div>
  );
}

const text = (item: string) => screen.getByText(`${item} 글`);
const row = (item: string) => text(item).closest("li")!;
const control = (name: string) => screen.getByRole("button", { name });
const picker = (item: string) =>
  screen.getByRole("combobox", { name: `${item} 표현` });

describe("useReorder — 줄째 끌기(손잡이 없음)", () => {
  it("줄의 글자에서 4px 넘게 움직이면 끌린다 — 손잡이 단추가 없어도", () => {
    render(<RowHarness />);
    layout();
    // 마우스 누르기는 글자 고르기 · 그림 끌기를 막는다(기본 동작 취소)
    expect(pointer("pointerDown", text("a"), 10, 15)).toBe(false);
    pointer("pointerMove", text("a"), 12, 16); // 흔들림 — 아직 끌기가 아니다
    expect(row("a")).not.toHaveAttribute("data-reorder-dragging");
    pointer("pointerMove", text("a"), 10, 90);
    expect(row("a")).toHaveAttribute("data-reorder-dragging");
    expect(dropMark()).toHaveAttribute("data-reorder-target", "2");
    pointer("pointerUp", text("a"), 10, 90);
    expect(orderText()).toBe("b,c,a,d");
    expect(live()).toContain("1번, 3번째로 옮겼습니다.");
    expect(screen.queryByRole("button", { name: /끌기|끌어서/ })).toBeNull();
  });

  it("줄을 누르기만 하고 떼면 아무 일도 없다 — 줄 안 단추는 이어서 그대로 눌린다", () => {
    const onRemove = vi.fn();
    render(<RowHarness onRemove={onRemove} />);
    layout();
    pointer("pointerDown", text("b"), 10, 45);
    pointer("pointerUp", text("b"), 10, 45);
    fireEvent.click(text("b"), { detail: 1 });
    expect(orderText()).toBe("a,b,c,d");
    fireEvent.click(control("b 빼기"), { detail: 1 });
    expect(onRemove).toHaveBeenCalledWith("b");
  });

  it("줄 안의 단추 · 고르기 칸 · 표지한 곳을 누르면 끌지 않고, 단추는 제 일을 한다", () => {
    const onRemove = vi.fn();
    render(<RowHarness onRemove={onRemove} />);
    layout();
    for (const target of [
      control("a 빼기"),
      control("b 위로"),
      picker("a"),
      screen.getByText("a 메모"),
    ]) {
      // 기본 동작(초점 · 고르기 칸 열기)을 막지 않는다
      expect(pointer("pointerDown", target, 10, 15)).toBe(true);
      pointer("pointerMove", target, 10, 90);
      expect(dropMark()).toBeNull();
      expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
      pointer("pointerUp", target, 10, 90);
    }
    expect(orderText()).toBe("a,b,c,d");
    fireEvent.click(control("a 빼기"), { detail: 1 });
    expect(onRemove).toHaveBeenCalledWith("a");
    fireEvent.click(control("b 위로"), { detail: 1 });
    expect(orderText()).toBe("b,a,c,d");
  });

  it("손가락 — 줄을 길게 누르면 끌리고, 바로 쓸면 끌지 않는다(목록 넘기기) · 단추 위 길게 누르기도 끌지 않는다", () => {
    vi.useFakeTimers();
    render(<RowHarness />);
    layout();
    const touch = { pointerType: "touch" } as const;
    // 바로 쓸기 — 넘기기
    pointer("pointerDown", text("a"), 10, 15, touch);
    pointer("pointerMove", text("a"), 10, 40, touch);
    pointer("pointerMove", text("a"), 10, 90, touch);
    expect(dropMark()).toBeNull();
    pointer("pointerUp", text("a"), 10, 90, touch);
    expect(orderText()).toBe("a,b,c,d");
    // 단추 위에서 길게 — 끌지 않는다
    pointer("pointerDown", control("a 빼기"), 10, 15, touch);
    act(() => vi.advanceTimersByTime(400));
    expect(row("a")).not.toHaveAttribute("data-reorder-dragging");
    pointer("pointerUp", control("a 빼기"), 10, 15, touch);
    // 줄 글자 위에서 길게 — 끌린다
    pointer("pointerDown", text("a"), 10, 15, touch);
    act(() => vi.advanceTimersByTime(400));
    expect(row("a")).toHaveAttribute("data-reorder-dragging");
    pointer("pointerMove", text("a"), 10, 90, touch);
    expect(dropMark()).not.toBeNull();
    pointer("pointerUp", text("a"), 10, 90, touch);
    expect(orderText()).toBe("b,c,a,d");
  });

  it("끌 수 없는 줄은 잡히지 않고 잡는 손 표지도 없다(D-30)", () => {
    render(<RowHarness canDrag={(index) => index !== 0} />);
    layout();
    expect(row("a")).not.toHaveAttribute("data-reorder-handle");
    expect(row("b")).toHaveAttribute("data-reorder-handle");
    drag(text("a"), [10, 15], [10, 90]);
    expect(orderText()).toBe("a,b,c,d");
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
  });

  it("Alt+↓ 를 줄 안 단추에서 누르면 그 줄이 옮겨지고, 초점은 옮긴 줄의 같은 단추에 남는다", () => {
    render(<RowHarness />);
    control("a 빼기").focus();
    fireEvent.keyDown(control("a 빼기"), { key: "ArrowDown", altKey: true });
    expect(orderText()).toBe("b,a,c,d");
    expect(control("a 빼기")).toHaveFocus();
    // 줄 자체(마우스로 누른 뒤)에서도
    row("c").focus();
    fireEvent.keyDown(row("c"), { key: "ArrowUp", altKey: true });
    expect(orderText()).toBe("b,c,a,d");
    expect(row("c")).toHaveFocus();
  });

  it("줄을 새로 그리는 목록에서도 초점은 옮긴 줄의 같은 단추로 되돌아온다", () => {
    render(<RowHarness remount />);
    const before = control("a 빼기");
    before.focus();
    fireEvent.keyDown(before, { key: "ArrowDown", altKey: true });
    expect(orderText()).toBe("b,a,c,d");
    expect(before.isConnected).toBe(false);
    expect(control("a 빼기")).toHaveFocus();
    expect(control("a 빼기").closest("li")).toHaveAttribute(
      "data-reorder-index",
      "1",
    );
  });

  it("옮긴 줄의 그 단추가 흐려지면(맨 위의 ↑) 초점은 줄로 간다", () => {
    render(<RowHarness />);
    control("b 위로").focus();
    fireEvent.keyDown(control("b 위로"), { key: "ArrowUp", altKey: true });
    expect(orderText()).toBe("b,a,c,d");
    expect(control("b 위로")).toBeDisabled();
    expect(row("b")).toHaveFocus();
  });

  it("줄이 초점을 못 받으면 초점을 억지로 옮기지 않는다 — 오류도 없다", () => {
    render(<RowHarness focusable={false} />);
    control("b 위로").focus();
    expect(() =>
      fireEvent.keyDown(control("b 위로"), { key: "ArrowUp", altKey: true }),
    ).not.toThrow();
    expect(orderText()).toBe("b,a,c,d");
    expect(document.activeElement).not.toBe(row("b"));
    control("a 빼기").focus();
    fireEvent.keyDown(control("a 빼기"), { key: "ArrowDown", altKey: true });
    expect(orderText()).toBe("b,c,a,d");
    expect(control("a 빼기")).toHaveFocus();
  });

  it("고르기 칸의 Alt+↓ 는 칸의 것 — 줄을 옮기지 않는다", () => {
    render(<RowHarness />);
    expect(
      fireEvent.keyDown(picker("a"), { key: "ArrowDown", altKey: true }),
    ).toBe(true);
    expect(orderText()).toBe("a,b,c,d");
  });
});

describe("useReorder — 키보드는 한 꼴: 손잡이에서 Alt+↑ ↓", () => {
  it("Alt+↓ · Alt+↑ 로 한 칸 — 끝에서는 그대로, Alt 없는 화살표는 손대지 않는다", () => {
    render(<Harness />);
    layout();
    fireEvent.keyDown(handle("a"), { key: "ArrowDown", altKey: true });
    expect(orderText()).toBe("b,a,c,d");
    expect(live()).toContain("1번, 2번째로 옮겼습니다.");
    // 손잡이는 옮긴 자리에서 초점을 지킨다 — 이어서 누를 수 있다
    expect(handle("a")).toHaveFocus();
    fireEvent.keyDown(handle("a"), { key: "ArrowUp", altKey: true });
    expect(orderText()).toBe("a,b,c,d");
    fireEvent.keyDown(handle("a"), { key: "ArrowUp", altKey: true });
    fireEvent.keyDown(handle("d"), { key: "ArrowDown", altKey: true });
    fireEvent.keyDown(handle("b"), { key: "ArrowDown" });
    fireEvent.keyDown(handle("b"), { key: " " });
    expect(orderText()).toBe("a,b,c,d");
  });

  it("놓을 수 없는 자리로는 키보드로도 못 간다", () => {
    render(<Harness canDrop={({ to }) => to !== 0} />);
    fireEvent.keyDown(handle("b"), { key: "ArrowUp", altKey: true });
    expect(orderText()).toBe("a,b,c,d");
  });

  it("알림 칸은 늘 있고 역할(status)을 겹쳐 세우지 않는다", () => {
    render(<Harness />);
    expect(document.querySelector("[data-reorder-live]")).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(() => statusRole()).toThrow();
  });
});
