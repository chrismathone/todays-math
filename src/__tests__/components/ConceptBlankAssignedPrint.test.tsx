import { webcrypto } from "node:crypto";
import { beforeEach, afterEach, vi, expect, it } from "vitest";
import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import {
  printBank,
  printSelection,
  printNames,
} from "../helpers/conceptBlankPrintPaper";
import ConceptBlankView from "@/components/concept-blank/ConceptBlankView";
import { encodeSelection } from "@/lib/concept-blank/selectionCodec";

const group = { id: crypto.randomUUID(), name: "솔빛반", grade: "초5" };
const pupils = printNames
  .slice(0, 6)
  .map((name) => ({ id: crypto.randomUUID(), name }));
const issued = crypto.randomUUID();
const received: Record<string, unknown>[] = [];
const request = vi.fn(async (_: string, options?: RequestInit) => {
  const { action, input } = JSON.parse(String(options?.body ?? "{}"));
  let data: unknown = { enabled: true, classes: [group] };
  if (action === "roster")
    data = { group, students: pupils, rosterDigest: "a".repeat(64) };
  if (action === "issue") {
    received.push(input);
    data = { id: issued };
  }
  return Response.json({ data });
});
beforeEach(() => {
  received.length = 0;
  request.mockClear();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("crypto", webcrypto);
  vi.spyOn(window, "open").mockReturnValue(null);
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    },
  });
  window.history.replaceState(
    null,
    "",
    "/?blank=" + encodeSelection(printSelection) + "#conceptBlank",
  );
});
afterEach(() => {
  delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
  delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).close;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});
const press = (name: string, box: HTMLElement = document.body) =>
  fireEvent.click(within(box).getByRole("button", { name }));
async function ready() {
  render(<ConceptBlankView assignedPrint bank={printBank} />);
  press("반 고르기");
  const dialog = await screen.findByRole("dialog", { name: "반 고르기" });
  fireEvent.click(
    await within(dialog).findByRole("button", { name: /솔빛반/ }),
  );
  await screen.findByText(/전원 6명/);
}
it("전원·일부와 이름·여분·문제 구성을 바꾸면 같은 미리보기와 합계를 쓴다", async () => {
  await ready();
  expect(screen.getByText("15쪽")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "같게" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: "인쇄" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  press("학생 고르기");
  const picker = screen.getByRole("dialog", { name: "학생 고르기" });
  const search = within(picker).getByRole("searchbox");
  fireEvent.change(search, { target: { value: "권예찬" } });
  fireEvent.click(within(picker).getByRole("checkbox", { name: /권예찬/ }));
  fireEvent.change(search, { target: { value: "김다울" } });
  fireEvent.click(within(picker).getByRole("checkbox", { name: /김다울/ }));
  press("선택 완료", picker);
  expect(screen.getByText("11쪽")).toBeInTheDocument();
  press("나도윤 학생지 보기");
  expect(
    screen.getByRole("button", { name: "나도윤 학생지 보기" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(document.querySelector("[data-cb-name]")?.textContent).toContain(
    "나도윤",
  );
  press("학생 바꾸기");
  fireEvent.click(screen.getByRole("button", { name: /여분 01/ }));
  expect(document.querySelector("[data-cb-head]")?.textContent).toContain(
    "여분",
  );
  press("여분 한 부 줄이기");
  press("빈칸");
  press("다르게");
  // 4명의 학생지 8쪽과 새 조합 채점표 1+1+2+1쪽이다.
  expect(screen.getByText("13쪽")).toBeInTheDocument();
  expect(document.querySelector("[data-cb-name]")?.textContent).toBe("");
  press("인쇄하기");
  press("인쇄 시작", screen.getByRole("dialog", { name: "인쇄 확인" }));
  await waitFor(() => expect(received).toHaveLength(1));
  expect(received[0]).toMatchObject({
    spareCount: 0,
    printName: false,
    variants: true,
    studentIds: pupils.slice(0, 4).map((x) => x.id),
  });
  expect(JSON.stringify(received[0])).not.toContain("강하린");
  expect(
    (await screen.findByRole("link", { name: "인쇄 창 열기" }))
      .getAttribute("href")
      ?.includes(issued),
  ).toBe(true);
});
it("인쇄 직전 부별 대조표에서 같은 이름의 명단 순번과 배정 순서를 구별하고 여분을 확인한다", async () => {
  const original = pupils[2].name;
  try {
    pupils[2].name = pupils[1].name;
    await ready();
    press("학생 고르기");
    const picker = screen.getByRole("dialog", { name: "학생 고르기" });
    fireEvent.click(within(picker).getByRole("checkbox", { name: /명단 01/ }));
    press("선택 완료", picker);
    press("빈칸");
    press("다르게");
    press("인쇄하기");
    const table = screen.getByRole("table", { name: "부별 대조표" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(7);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["순서", "학생", "반", "문제", "이름 칸", "연결 방식"]);
    for (const i of [1, 2]) {
      expect(rows[i]).toHaveTextContent("나도윤");
      expect(rows[i]).toHaveTextContent("명단 0" + (i + 1));
      expect(rows[i].children[0]).toHaveTextContent("0" + i);
      expect(rows[i]).toHaveTextContent("문제 0" + i);
      expect(rows[i]).toHaveTextContent("빈칸");
      expect(rows[i]).toHaveTextContent("배정 QR");
    }
    expect(rows[6]).toHaveTextContent("여분 01");
    expect(rows[6]).toHaveTextContent("문제 01");
    expect(rows[6]).toHaveTextContent("이름 읽기");
    expect(received).toHaveLength(0);
    press("취소", screen.getByRole("dialog", { name: "인쇄 확인" }));
  } finally {
    pupils[2].name = original;
  }
});
it("응답이 끊겨도 같은 요청 번호로 다시 열고, 인쇄 창 이동이 차단돼도 저장된 지면으로 이동한다", async () => {
  await ready();
  press("인쇄하기");
  let requestId: string | undefined;
  request.mockImplementationOnce(async (_, options) => {
    requestId = JSON.parse(String(options?.body)).input.requestId;
    return Response.json({ error: { message: "통신 오류" } }, { status: 503 });
  });
  const dialog = screen.getByRole("dialog", { name: "인쇄 확인" });
  press("인쇄 시작", dialog);
  await within(dialog).findByText("통신 오류");
  expect(requestId).toBeTruthy();
  vi.mocked(window.open).mockReturnValueOnce({
    document: { body: {} },
    location: {
      replace: () => {
        throw new Error("인쇄 창 차단");
      },
    },
    close: vi.fn(),
  } as unknown as Window);
  press("인쇄 시작", dialog);
  await screen.findByRole("link", { name: "인쇄 창 열기" });
  expect(received[0].requestId).toBe(requestId);
  expect(screen.queryByRole("dialog", { name: "인쇄 확인" })).toBeNull();
});
it("채점표만 인쇄할 때는 학생 배정을 발행하지 않는다", async () => {
  await ready();
  press("채점표");
  expect(screen.getByText("1쪽")).toBeInTheDocument();
  press("인쇄하기");
  press("인쇄 시작", screen.getByRole("dialog", { name: "인쇄 확인" }));
  const href = (
    await screen.findByRole("link", { name: "인쇄 창 열기" })
  ).getAttribute("href")!;
  expect(href).toContain("view=key");
  expect(href).not.toContain(group.id);
  expect(received).toHaveLength(0);
});
it("기본 꺼짐에서는 기존 출제·인쇄를 유지하고 명단을 요청하지 않는다", () => {
  render(<ConceptBlankView bank={printBank} />);
  expect(screen.queryByRole("button", { name: "반 고르기" })).toBeNull();
  expect(screen.getByRole("link", { name: "인쇄하기" })).toHaveAttribute(
    "href",
    expect.stringContaining("/concept-blank/print?s="),
  );
  expect(request).not.toHaveBeenCalled();
});
