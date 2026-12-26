/**
 * 공용 고르기 창(`PickerDialog`, D-159) — 시험지 만들기의 «구성 조건»(W4)과 «문항 교체»(W3)를 위해 넓힌 것.
 *
 *   머리 단추 둘(취소 · 적용) · 적용을 끄기 · 바닥 줄 · 내용만큼의 높이 · 밝은 닫기 단추.
 *   넓히지 않은 쓰임(단원 고르기)은 지금과 같아야 한다 — 단추 하나 · 초점 · Esc.
 */
import "@testing-library/jest-dom/vitest";
import { useRef } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
afterEach(cleanup);

function Opened(props: Partial<React.ComponentProps<typeof PickerDialog>>) {
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={opener}>열기</button>
      <PickerDialog
        title="구성 조건"
        onClose={vi.fn()}
        returnFocus={opener}
        {...props}
      >
        {props.children ?? <p>내용</p>}
      </PickerDialog>
    </>
  );
}

describe("PickerDialog", () => {
  it("offers an opt-in wide frame and a title-side count without changing its accessible name", () => {
    render(<Opened width="wide" titleAside={<span>고름 3</span>} />);
    expect(screen.getByRole("dialog", { name: "구성 조건" })).toHaveAttribute(
      "data-width",
      "wide",
    );
    expect(screen.getByText("고름 3")).toBeInTheDocument();
  });
  it("offers a full-width frame for side-by-side comparison (문항 교체)", () => {
    render(<Opened width="full" />);
    expect(screen.getByRole("dialog", { name: "구성 조건" })).toHaveAttribute(
      "data-width",
      "full",
    );
  });
  it("keeps the one-button form for existing pickers (focus on done · Esc closes)", () => {
    const onClose = vi.fn();
    render(<Opened onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { name: "구성 조건" });
    const buttons = dialog.querySelectorAll("header button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("닫기");
    expect(buttons[0]).toHaveFocus();
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialog.querySelector("footer")).toBeNull();
    expect(dialog).toHaveAttribute("data-size", "fill");
  });

  it("puts a cancel button beside done that discards, and done can be turned off", () => {
    const onClose = vi.fn();
    const onCancel = vi.fn();
    render(
      <Opened
        doneLabel="적용"
        cancelLabel="취소"
        doneDisabled
        onClose={onClose}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(onCancel).toHaveBeenCalledOnce();
    const done = screen.getByRole("button", { name: "적용" });
    expect(done).toBeDisabled();
    fireEvent.click(done);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("draws a footer line, a plain done button and a content-height size when asked", () => {
    render(
      <Opened doneTone="plain" size="fit" footer={<span>바닥 줄</span>} />,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("footer")).toHaveTextContent("바닥 줄");
    expect(screen.getByRole("button", { name: "닫기" })).toHaveAttribute(
      "data-tone",
      "plain",
    );
    expect(dialog).toHaveAttribute("data-size", "fit");
  });

  // 교재 세부 편집 검토(2026-12-10) — F1 창 안의 알림 · F2 머리 단추가 폼을 보낸다 · F3 되돌릴 수 없는 창의 첫 초점 · S5 제목 옆
  it("opens an irreversible confirm with focus on cancel, not on the red button", () => {
    render(<Opened doneLabel="빼기" doneTone="danger" cancelLabel="취소" />);
    expect(screen.getByRole("button", { name: "취소" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "빼기" })).not.toHaveFocus();
  });

  it("keeps the first focus on done when the two-button window is not irreversible", () => {
    render(<Opened doneLabel="적용" cancelLabel="취소" />);
    expect(screen.getByRole("button", { name: "적용" })).toHaveFocus();
  });

  it("keeps the header action independent of apply and Esc", () => {
    const onClear = vi.fn();
    const onClose = vi.fn();
    const onCancel = vi.fn();
    render(
      <Opened
        doneLabel="적용"
        headerAction={{ label: "모두 취소", onClick: onClear }}
        onClose={onClose}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole("button", { name: "적용" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "모두 취소" }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("draws the result of work done inside the window right under its head — warn or done", () => {
    const { rerender } = render(<Opened />);
    const dialog = screen.getByRole("dialog", { name: "구성 조건" });
    expect(dialog.querySelector('[role="status"]')).toBeNull();
    rerender(<Opened notice="제목이 필요합니다." noticeTone="warn" />);
    const line = screen.getByRole("status");
    expect(dialog).toContainElement(line);
    expect(line).toHaveTextContent("제목이 필요합니다.");
    expect(line).toHaveAttribute("data-tone", "warn");
    // 몸통(스크롤) 밖 — 머리 바로 다음
    expect(dialog.querySelector("header")?.nextElementSibling).toBe(line);
    rerender(<Opened notice="저장했습니다." />);
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "done");
  });

  it("makes the head button submit a form when asked — Enter in the form does the same", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const onClose = vi.fn();
    render(
      <Opened
        doneLabel="저장"
        cancelLabel="취소"
        doneForm="config-form"
        onClose={onClose}
      >
        <form id="config-form" onSubmit={onSubmit}>
          <input aria-label="제목" />
        </form>
      </Opened>,
    );
    const save = screen.getByRole("button", { name: "저장" });
    expect(save).toHaveAttribute("type", "submit");
    expect(save).toHaveAttribute("form", "config-form");
    fireEvent.click(save);
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("puts the title-side count right beside the title, before the buttons", () => {
    render(<Opened titleAside={<span>26구획</span>} />);
    const head = screen.getByRole("dialog").querySelector("header");
    const kids = [...(head?.children ?? [])];
    expect(kids[0]?.tagName).toBe("H2");
    expect(kids[1]).toHaveTextContent("26구획");
    expect(kids[2]).toHaveTextContent("닫기");
  });
});
