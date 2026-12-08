import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import WorksheetEditor from "@/components/unified/WorksheetEditor";
import type { StudioProblem } from "@/components/unified/types";
import type { StudioCrop } from "@/components/unified/studioHelpers";

vi.mock("@/components/unified/print/PrintOptionsPanel", () => ({
  PrintOptionsPanel: () => null,
}));
/** 미리보기에 넘긴 끌어 옮기기(`onMove`) — «문제 순서» 탭일 때만 온다. */
const printMove = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock("@/components/unified/print/WorksheetPrint", () => ({
  WorksheetPrint: ({ onMove }: { onMove?: unknown }) => {
    printMove.current = onMove;
    return <div data-mathgen-document />;
  },
}));

const FILE = "[경신중][2][25-2-중간][미래엔] (원본).pdf";

function crop(page: number, sourceId = "source-a"): StudioCrop {
  return {
    id: `${sourceId}-${page}`,
    sourceId,
    sourceLabel: FILE,
    page,
    rect: { x: 0, y: 0, width: 1, height: 1 },
    image: "data:image/png;base64,AA==",
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "중2",
    mode: "image",
    added: true,
  };
}

function problem(
  id: string,
  page: number,
  number?: number,
  sourceId?: string,
): StudioProblem {
  return {
    id,
    content: "",
    answer: "",
    solution: "",
    grade: "중2",
    chapter: "직접 가져온 문제",
    section: "",
    difficulty: "",
    problemCode: "",
    figureUrls: [],
    figureSvg: null,
    figureDims: [],
    figureSourceMm: [],
    studioCrop: crop(page, sourceId),
    sourceLabel: `${FILE} · ${page}쪽`,
    ...(number === undefined
      ? {}
      : {
          ocr: {
            number,
            blocks: [],
            choiceGroups: [],
            subQuestions: [],
            confidence: "high" as const,
            choicesLayout: "auto" as const,
            bodyMissing: false,
            choicesMissing: false,
          },
        }),
  };
}

function setup(
  selected: StudioProblem[],
  arithmetic = false,
  builderScrollFrame = false,
  overrides: { fixedComposition?: boolean } = {},
) {
  const reorder = vi.fn();
  const props = {
    builderScrollFrame,
    selected,
    title: "시험지",
    columns: 2,
    answers: true,
    savedAt: "",
    setTitle: vi.fn(),
    setColumns: vi.fn(),
    setAnswers: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    download: vi.fn(),
    toggle: vi.fn(),
    move: vi.fn(),
    reorder,
    navigate: vi.fn(),
    onEditSource: vi.fn(),
    fixedComposition: arithmetic,
    ...overrides,
  };
  render(<WorksheetEditor {...props} />);
  fireEvent.click(
    screen.getByRole("tab", { name: arithmetic ? /유형별 구성/ : /문제 순서/ }),
  );
  return { reorder, props };
}

describe("문제 순서 칸 — 이름", () => {
  it("opts only the builder into a measured output frame", () => {
    setup([problem("frame", 1)], false, true);
    const inspector = screen.getByRole("complementary", {
      name: "시험지 설정",
    });
    expect(inspector.parentElement).toHaveAttribute("data-output-layout");
    expect(inspector.closest("main")?.className).toContain("builderFrame");
    expect(inspector.parentElement?.children).toHaveLength(2);
  });
  it("keeps the shared editor outside the builder frame by default", () => {
    setup([problem("default", 1)]);
    const inspector = screen.getByRole("complementary", {
      name: "시험지 설정",
    });
    expect(inspector.parentElement).not.toHaveAttribute("data-output-layout");
    expect(inspector.closest("main")?.className).not.toContain("builderFrame");
  });
  it("shows type counts and number ranges once per group for arithmetic", () => {
    const selected = Array.from({ length: 6 }, (_, index) => ({
      ...problem(`arithmetic-${index}`, 1),
      arithmetic: {
        round: index < 4 ? 1 : 2,
        number: index + 1,
        groupKey: index < 2 ? "add" : "subtract",
        groupTitle: index < 2 ? "두 자리 덧셈" : "두 자리 뺄셈",
      },
    }));
    setup(selected, true);
    expect(screen.getByRole("heading", { name: "유형별 구성" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "1회차" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "2회차" })).toBeVisible();
    expect(screen.getByText("두 자리 덧셈")).toBeVisible();
    expect(screen.getAllByText("두 자리 뺄셈")).toHaveLength(2);
    expect(screen.getAllByText("2문항")).toHaveLength(3);
    for (const range of ["1–2번", "3–4번", "5–6번"])
      expect(screen.getByText(range)).toBeVisible();
    expect(screen.queryByRole("button", { name: "순서 초기화" })).toBeNull();
    expect(screen.queryByRole("button", { name: /문제 위로/ })).toBeNull();
  });
  it("«N쪽 M번» 만 글자로 쓰고 파일 이름은 title 에만 둔다", () => {
    setup([problem("a", 1, 3)]);
    const name = screen.getByText("1쪽 3번");
    expect(name.textContent).not.toContain(".pdf");
    expect(name).toHaveAttribute("title", `${FILE} · 1쪽`);
  });
  it("번호를 모르면 쪽만 쓴다", () => {
    setup([problem("a", 12)]);
    expect(screen.getByText("12쪽")).toBeVisible();
  });
  it("학년·출처는 그대로 둔다", () => {
    setup([problem("a", 1, 3)]);
    expect(screen.getByText("중2 · 내 자료")).toBeVisible();
  });
});

describe("문제 순서 칸 — 단추 넷", () => {
  it("넷이 한 줄에 같은 부모로 나란히 선다", () => {
    setup([problem("a", 1, 1), problem("b", 2, 1)]);
    const names = [
      "1번 원본 편집",
      "1번 문제 위로",
      "1번 문제 아래로",
      "1번 문제 빼기",
    ];
    const buttons = names.map((name) => screen.getByRole("button", { name }));
    const row = buttons[0].parentElement;
    expect(row?.tagName).toBe("DIV");
    for (const button of buttons) expect(button.parentElement).toBe(row);
    expect([...(row?.children ?? [])]).toEqual(buttons);
  });
  it("원본 편집은 줄바꿈을 막는 제 클래스를 갖는다", () => {
    setup([problem("a", 1, 1)]);
    const edit = screen.getByRole("button", { name: "1번 원본 편집" });
    expect(edit.className).toMatch(/orderEdit/);
  });
  it("위로·아래로·빼기는 같은 정사각형 클래스를 함께 쓴다", () => {
    setup([problem("a", 1, 1), problem("b", 2, 1)]);
    const squares = ["1번 문제 위로", "1번 문제 아래로", "1번 문제 빼기"].map(
      (name) => screen.getByRole("button", { name }).className,
    );
    expect(new Set(squares).size).toBe(1);
    expect(squares[0]).toMatch(/orderStep/);
  });
});

describe("문제 순서 칸 — 순서 초기화", () => {
  it("제목 줄에 서고 원본 차례로 되돌린다", () => {
    const list = [problem("c", 3, 1), problem("a", 1, 2), problem("b", 1, 5)];
    const { reorder } = setup(list);
    const button = screen.getByRole("button", { name: "순서 초기화" });
    expect(button.closest("div")).toContainElement(
      screen.getByRole("heading", { name: "문제 순서" }),
    );
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(reorder).toHaveBeenCalledTimes(1);
    expect(reorder.mock.calls[0][0].map((p: StudioProblem) => p.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
  it("원본 자리를 모르는 문항만 있으면 되돌릴 차례가 없어 흐리다", () => {
    const bank: StudioProblem = {
      ...problem("bank", 1, 1),
      section: "일차방정식",
    };
    delete (bank as { studioCrop?: unknown }).studioCrop;
    delete (bank as { ocr?: unknown }).ocr;
    delete (bank as { sourceLabel?: unknown }).sourceLabel;
    setup([bank, { ...bank, id: "bank2", section: "부등식" }]);
    expect(screen.getByText("일차방정식")).toBeVisible();
    expect(screen.getByRole("button", { name: "순서 초기화" })).toBeDisabled();
  });
  it("이미 원본 차례이면 흐리다", () => {
    setup([problem("a", 1, 1), problem("b", 2, 1)]);
    expect(screen.getByRole("button", { name: "순서 초기화" })).toBeDisabled();
  });
});

const CSS = readFileSync(
  join(__dirname, "../../components/unified/WorksheetEditor.module.css"),
  "utf8",
);
/** CSS 모듈에서 그 선택자 하나의 선언 묶음(첫 번째)을 읽는다. */
function rule(selector: string) {
  const at = CSS.indexOf(`${selector} {`);
  if (at < 0) return "";
  return CSS.slice(at, CSS.indexOf("}", at));
}
const rows = () =>
  within(screen.getByRole("tabpanel", { name: /문제 순서/ })).getAllByRole(
    "listitem",
  );
const grip = (n: number) =>
  screen.getByRole("button", { name: `${n}번 문제 끌어서 옮기기` });
const transfer = () => ({
  setData: vi.fn(),
  setDragImage: vi.fn(),
  effectAllowed: "",
  dropEffect: "",
});
// jsdom 에는 DragEvent 가 없다 — 쪽 순서 시험(StudioPageOrder.test.tsx)처럼 좌표를 따로 넣는다.
const dragAt = (
  type: "dragOver" | "drop",
  target: HTMLElement,
  clientY: number,
  dataTransfer: object,
) => {
  const event = createEvent[type](target, { dataTransfer });
  Object.defineProperty(event, "clientY", { value: clientY });
  fireEvent(target, event);
};
const four = () => [
  problem("a", 1, 1),
  problem("b", 1, 2),
  problem("c", 2, 1),
  problem("d", 2, 2),
];

/*
 * 원장님 2026-12-08 «너무 카드가 거대하다. 한 행으로 해도 충분할 듯» — 세 줄짜리 상자(이름 / 학년 · 출처 /
 * 단추)를 한 줄로 접는다. 단추 줄이 따로 서던 까닭은 `.orderActions { grid-column: 2 }` 와 이름 · 부가 정보를
 * 감싼 `<div>` 였다.
 */
describe("문제 순서 칸 — 한 행", () => {
  it("손잡이 · 번호 · 이름 · 부가 정보 · 단추가 li 바로 아래 형제로 차례로 선다", () => {
    setup([problem("a", 1, 1), problem("b", 2, 1)]);
    const [first] = rows();
    const children = [...first.children];
    expect(children.map((child) => child.tagName)).toEqual([
      "BUTTON",
      "SPAN",
      "STRONG",
      "SMALL",
      "DIV",
    ]);
    expect(children[0]).toBe(grip(1));
    expect(children[1]).toHaveTextContent("01");
    expect(children[2]).toHaveTextContent("1쪽 1번");
    expect(children[3]).toHaveTextContent("중2 · 내 자료");
    expect(children[4]).toContainElement(
      screen.getByRole("button", { name: "1번 문제 빼기" }),
    );
  });
  it("행은 줄바꿈 없는 한 줄 flex 이고 단추 칸이 둘째 줄로 내려가지 않는다", () => {
    const row = rule(".orderList li");
    expect(row).toMatch(/display:\s*flex;/);
    expect(row).not.toMatch(/flex-wrap:\s*wrap/);
    expect(rule(".orderActions")).not.toMatch(/grid-column/);
    expect(rule(".orderActions")).toMatch(/margin-left:\s*auto/);
    // 부가 정보는 좁으면 말줄임 — 줄을 바꾸지 않는다
    expect(rule(".orderList small")).toMatch(/text-overflow:\s*ellipsis/);
    expect(rule(".orderList small")).toMatch(/white-space:\s*nowrap/);
  });
});

/*
 * 끌어 옮기기 — ① «쪽 순서»(`StudioPageOrderStep`)와 같은 방식: 끄는 것은 HTML 끌어 놓기, 놓을 자리는
 * 대상의 반을 넘었나로 앞 · 뒤를 가르고, 제자리 틈이면 아무것도 안 한다. 놓으면 ↑ ↓ 와 **같은** `move` 를 부른다.
 */
describe("문제 순서 칸 — 끌어 옮기기", () => {
  it("손잡이를 끌어 아래 문항의 아래쪽 반에 놓으면 그 뒤로 — ↑ ↓ 와 같은 move", () => {
    const { props } = setup(four());
    const list = rows();
    vi.spyOn(list[2], "getBoundingClientRect").mockReturnValue({
      top: 100,
      height: 30,
    } as DOMRect);
    const dataTransfer = transfer();
    fireEvent.dragStart(grip(1), { dataTransfer });
    expect(dataTransfer.setData).toHaveBeenCalledWith("text/plain", "a");
    expect(dataTransfer.setDragImage).toHaveBeenCalledWith(list[0], 16, 16);
    expect(list[0]).toHaveAttribute("data-dragging", "true");
    dragAt("dragOver", list[2], 120, dataTransfer);
    expect(list[2]).toHaveAttribute("data-drop", "after");
    dragAt("drop", list[2], 120, dataTransfer);
    expect(props.move).toHaveBeenCalledTimes(1);
    expect(props.move).toHaveBeenCalledWith(0, 2);
    expect(list[2]).not.toHaveAttribute("data-drop");
    expect(list[0]).not.toHaveAttribute("data-dragging");
  });
  it("위쪽 반에 놓으면 그 문항 앞으로", () => {
    const { props } = setup(four());
    const list = rows();
    vi.spyOn(list[1], "getBoundingClientRect").mockReturnValue({
      top: 40,
      height: 30,
    } as DOMRect);
    const dataTransfer = transfer();
    fireEvent.dragStart(grip(4), { dataTransfer });
    dragAt("dragOver", list[1], 45, dataTransfer);
    expect(list[1]).toHaveAttribute("data-drop", "before");
    dragAt("drop", list[1], 45, dataTransfer);
    expect(props.move).toHaveBeenCalledWith(3, -2);
  });
  it("제자리 틈에는 놓을 자리를 그리지 않고 move 도 부르지 않는다", () => {
    const { props } = setup(four());
    const list = rows();
    vi.spyOn(list[0], "getBoundingClientRect").mockReturnValue({
      top: 0,
      height: 30,
    } as DOMRect);
    const dataTransfer = transfer();
    fireEvent.dragStart(grip(2), { dataTransfer });
    dragAt("dragOver", list[0], 25, dataTransfer);
    expect(list[0]).not.toHaveAttribute("data-drop");
    dragAt("drop", list[0], 25, dataTransfer);
    expect(props.move).not.toHaveBeenCalled();
  });
  it("목록 밖에서 끌려 온 것(파일 등)은 받지 않는다", () => {
    const { props } = setup(four());
    const list = rows();
    dragAt("dragOver", list[1], 5, transfer());
    expect(list[1]).not.toHaveAttribute("data-drop");
    dragAt("drop", list[1], 5, transfer());
    expect(props.move).not.toHaveBeenCalled();
  });
  it("끌기를 그만두면 표시를 걷는다", () => {
    setup(four());
    const list = rows();
    vi.spyOn(list[3], "getBoundingClientRect").mockReturnValue({
      top: 90,
      height: 30,
    } as DOMRect);
    const dataTransfer = transfer();
    fireEvent.dragStart(grip(1), { dataTransfer });
    dragAt("dragOver", list[3], 100, dataTransfer);
    expect(list[3]).toHaveAttribute("data-drop", "before");
    fireEvent.dragEnd(grip(1), { dataTransfer });
    expect(list[3]).not.toHaveAttribute("data-drop");
    expect(list[0]).not.toHaveAttribute("data-dragging");
  });
  it("키보드 — 손잡이에서 Alt+↓ · Alt+↑ 로 한 칸씩 옮긴다(쪽 순서의 Alt+← → 와 같은 짝)", () => {
    const { props } = setup(four());
    fireEvent.keyDown(grip(1), { key: "ArrowDown", altKey: true });
    expect(props.move).toHaveBeenLastCalledWith(0, 1);
    fireEvent.keyDown(grip(3), { key: "ArrowUp", altKey: true });
    expect(props.move).toHaveBeenLastCalledWith(2, -1);
    // 끝에서는 더 못 간다 · Alt 없는 화살표는 손대지 않는다
    fireEvent.keyDown(grip(1), { key: "ArrowUp", altKey: true });
    fireEvent.keyDown(grip(4), { key: "ArrowDown", altKey: true });
    fireEvent.keyDown(grip(2), { key: "ArrowDown" });
    expect(props.move).toHaveBeenCalledTimes(2);
  });
  it("D-30 — 끄는 것은 손잡이뿐: 행은 끌리지 않고, 잡는 손 커서는 손잡이 선택자에만 있다", () => {
    setup(four());
    const [first] = rows();
    expect(grip(1)).toHaveAttribute("draggable", "true");
    expect(first).not.toHaveAttribute("draggable");
    const grabs = [...CSS.matchAll(/([^{}]+)\{[^}]*cursor:\s*grab/g)].map(
      (match) => match[1].trim(),
    );
    expect(grabs.length).toBeGreaterThan(0);
    for (const selector of grabs) expect(selector).toMatch(/\.orderHandle/);
  });
  it("고정 구성(저장한 되풀이 계획)에는 손잡이가 없다", () => {
    setup(four(), false, false, { fixedComposition: true });
    expect(screen.queryByRole("button", { name: /끌어서 옮기기/ })).toBeNull();
    for (const row of rows()) expect(row).not.toHaveAttribute("data-drop");
  });
});

describe("미리보기에서 끌어 옮기기 — 켜는 조건", () => {
  it("«문제 순서» 탭일 때만 미리보기에 목록과 같은 move 를 넘긴다", () => {
    const { props } = setup(four());
    expect(printMove.current).toBe(props.move);
    fireEvent.click(screen.getByRole("tab", { name: "서식 설정" }));
    expect(printMove.current).toBeUndefined();
  });
  it("고정 구성 · 연산 묶음에는 넘기지 않는다", () => {
    setup(four(), false, false, { fixedComposition: true });
    expect(printMove.current).toBeUndefined();
  });
});
