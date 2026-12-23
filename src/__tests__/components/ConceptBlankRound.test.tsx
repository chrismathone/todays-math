/** 개념 백지 화면의 회차 단추 — 표 아래(H1). */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ConceptBlankView from "@/components/concept-blank/ConceptBlankView";
import { SheetHead } from "@/components/concept-blank/paper/PaperParts";
import type { ConceptBlankSelection } from "@/contracts/conceptBlank.contract";
import { getConceptBlankBankForSections } from "@/lib/concept-blank/bank/runtime";
import { BLANK_SECTIONS } from "@/lib/concept-blank/sections";
import {
  decodeSelection,
  encodeSelection,
} from "@/lib/concept-blank/selectionCodec";

vi.mock("@/components/concept-blank/ConceptBlankPreview", () => ({
  default: () => null,
}));

const sections = BLANK_SECTIONS.filter((s) =>
  s.key.startsWith("초6::2-6 "),
).map((s) => s.key);
const bank = getConceptBlankBankForSections(sections);
const n = (v: number) => ({ 하: v, 중: v, 상: v });
const open = (extra: Partial<ConceptBlankSelection> = {}) => {
  const code = encodeSelection({
    sections,
    forms: [{ form: "term", counts: n(5), extras: n(4) }],
    ...extra,
  });
  window.history.replaceState(null, "", `/?blank=${code}#conceptBlank`);
  render(<ConceptBlankView bank={bank} />);
};
const group = () => screen.getByRole("group", { name: "회차" });
const button = (name: string) =>
  within(group()).getByRole("button", { name }) as HTMLButtonElement;
const printed = () =>
  decodeSelection(
    new URL(
      screen.getByRole("link", { name: "인쇄하기" }).getAttribute("href")!,
      "http://localhost",
    ).searchParams.get("s"),
  )!;

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});

describe("회차 단추", () => {
  it("2회를 누르면 인쇄 주소에 2회가 실리고, 1회는 지금까지의 주소 그대로다", () => {
    open();
    expect(button("1회")).toHaveAttribute("aria-pressed", "true");
    expect(printed()).not.toHaveProperty("round");
    fireEvent.click(button("2회"));
    expect(printed().round).toBe(2);
    expect(screen.getByText("1회에 나온 문항을 뺐습니다")).toBeInTheDocument();
    fireEvent.click(button("1회"));
    expect(printed()).not.toHaveProperty("round");
  });

  it("모자라는 회차는 눌리지 않고 까닭을 적는다", () => {
    open();
    expect(button("3회")).toBeEnabled();
    expect(button("4회")).toBeDisabled();
    expect(
      screen.getByText(/4회부터는 개념 질문 «상» 문항이 모자랍니다/),
    ).toBeInTheDocument();
  });

  it("주소의 회차를 되살린다", () => {
    open({ round: 3 });
    expect(button("3회")).toHaveAttribute("aria-pressed", "true");
    expect(printed().round).toBe(3);
  });

  it("문항 수나 단원을 바꾸면 1회로 돌아간다", () => {
    open({ round: 2 });
    fireEvent.change(
      screen.getByRole("spinbutton", { name: "개념 질문 질문 하" }),
      { target: { value: "4" } },
    );
    expect(button("1회")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button("2회"));
    fireEvent.click(screen.getByRole("button", { name: /단원/ }));
    fireEvent.click(screen.getAllByRole("checkbox", { checked: true })[1]!);
    expect(button("1회")).toHaveAttribute("aria-pressed", "true");
  });

  it("직접 고른 형식이 있으면 회차를 쓰지 않는다", () => {
    open({ round: 2 });
    fireEvent.click(
      within(
        screen.getByRole("group", { name: "개념 질문 싣는 방법" }),
      ).getByRole("button", { name: "직접" }),
    );
    expect(
      screen.getByText("직접 고른 형식이 있으면 회차를 나누지 않습니다"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "회차" })).toBeNull();
  });
});

describe("지면 머리", () => {
  const header = {
    title: "원기둥, 원뿔, 구",
    unitLabel: "초6",
    date: null,
    form: "term" as const,
  };
  it("제목 옆에 회차를 찍고, 회차가 없으면 찍지 않는다", () => {
    const { rerender } = render(<SheetHead header={{ ...header, round: 2 }} />);
    expect(screen.getByRole("heading")).toHaveTextContent(
      /^개념 백지 · 원기둥, 원뿔, 구 2회$/,
    );
    rerender(<SheetHead header={header} />);
    expect(screen.getByRole("heading")).toHaveTextContent(/구$/);
  });
});
