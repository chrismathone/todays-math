import "@testing-library/jest-dom/vitest";
import { StrictMode, useState, type ComponentProps } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  box,
  drag,
  dropMark,
  pointer,
} from "@/__tests__/helpers/reorderPointer";
import ExamBuilder from "./ExamBuilder";
import ScopePicker from "./ScopePicker";
import type { ExamBuilderSource, ExamBuilderStep } from "./types";

type Item = {
  id: string;
  scope: string;
  difficulty: string;
  family?: string;
  format?: string;
};
const questions: Item[] = [
  { id: "a", scope: "u1", difficulty: "기본" },
  { id: "b", scope: "u1", difficulty: "심화" },
  { id: "c", scope: "u2", difficulty: "기본" },
];
const scopes = Array.from({ length: 35 }, (_, i) => ({
  id: `u${i + 1}`,
  label: `범위 ${i + 1}`,
  group: i < 20 ? "중1" : "중2",
}));
function source(
  overrides: Partial<ExamBuilderSource<Item>> = {},
): ExamBuilderSource<Item> {
  return {
    loadScopes: vi.fn().mockResolvedValue(scopes),
    list: vi.fn().mockResolvedValue({
      items: [{ id: "d", scope: "u1", difficulty: "심화" }],
      total: 1,
    }),
    compose: vi.fn().mockResolvedValue(questions),
    info: (item) => ({
      id: item.id,
      scopeId: item.scope,
      scopeLabel: `범위 ${item.scope.slice(1)}`,
      difficulty: item.difficulty,
      ...(item.family ? { familyId: item.family } : {}),
      ...(item.format ? { format: item.format } : {}),
    }),
    prepareOutput: vi.fn(async (items) => items),
    ...overrides,
  };
}
function Harness({
  adapter,
  initial = [],
  initialStep,
  onStepChange,
  canOutput = true,
  renderAnswer,
  reviewSorting,
}: {
  adapter: ExamBuilderSource<Item>;
  initial?: Item[];
  initialStep?: ExamBuilderStep;
  onStepChange?: (step: ExamBuilderStep) => void;
  canOutput?: boolean;
  renderAnswer?: (item: Item) => React.ReactNode;
  reviewSorting?: boolean;
}) {
  const [items, setItems] = useState(initial);
  const [title, setTitle] = useState("단원 평가");
  return (
    <>
      <output aria-label="문항 순서">
        {items.map((item) => item.id).join(",")}
      </output>
      <ExamBuilder
        source={adapter}
        initialStep={initialStep}
        onStepChange={onStepChange}
        canOutput={canOutput}
        questions={items}
        onQuestionsChange={setItems}
        title={title}
        onTitleChange={setTitle}
        difficulties={["기본", "심화"]}
        maxQuestions={80}
        renderQuestion={(item) => <p>문항 내용 {item.id}</p>}
        renderAnswer={renderAnswer}
        reviewSorting={reviewSorting}
        renderOutput={({
          questions: current,
          title: heading,
          onTitleChange,
          onQuestionsChange,
          onStep,
        }) => (
          <section aria-label="실제 출력 연결">
            <input
              aria-label="출력 제목"
              value={heading}
              onChange={(e) => onTitleChange(e.target.value)}
            />
            <button onClick={() => onQuestionsChange([...current].reverse())}>
              출력 순서 변경
            </button>
            <button onClick={() => onStep("scope")}>범위로 돌아가기</button>
            <button onClick={() => onStep("review")}>검토로 돌아가기</button>
          </section>
        )}
      />
    </>
  );
}
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(cleanup);
/** 1단계 «범위 고르기»는 제어 부품이다 — 시험에서는 고른 것을 들고 있는 껍데기로 띄운다. */
function Picker({
  selected = [],
  onChange,
  ...props
}: Omit<ComponentProps<typeof ScopePicker>, "selected" | "onChange"> & {
  selected?: string[];
  onChange?: (ids: string[]) => void;
}) {
  const [ids, setIds] = useState(selected);
  return (
    <ScopePicker
      {...props}
      selected={ids}
      onChange={(next) => {
        setIds(next);
        onChange?.(next);
      }}
    />
  );
}
const pickerPanel = () =>
  within(screen.getByRole("region", { name: "범위 고르기" }));
describe("shared exam builder workflow", () => {
  it("disables empty and unconfirmed math grades without calling unknown inventory empty", () => {
    render(
      <Picker
        scopes={[
          { id: "empty", label: "빈 차시", group: "초2", count: 0 },
          { id: "unknown", label: "미확인 차시", group: "초3" },
          { id: "mixed-empty", label: "빈 차시", group: "초4", count: 0 },
          { id: "mixed-unknown", label: "미확인 차시", group: "초4" },
          { id: "ready", label: "준비된 차시", group: "초5", count: 2 },
          { id: "ready-unknown", label: "미확인 차시", group: "초5" },
        ]}
        requireCounts
      />,
    );
    const grades = within(screen.getByLabelText("학년·과정"));
    expect(
      grades.getByRole("option", { name: "초2 · 출제 가능 문항 없음" }),
    ).toBeDisabled();
    expect(
      grades.getByRole("option", { name: "초3 · 출제 가능 수 확인 필요" }),
    ).toBeDisabled();
    expect(
      grades.getByRole("option", { name: "초4 · 출제 가능 수 확인 필요" }),
    ).toBeDisabled();
    expect(grades.getByRole("option", { name: "초5" })).toBeEnabled();
    expect(grades.getByRole("option", { name: "전체" })).toBeEnabled();
  });
  it("distinguishes repeated unit names by grade, semester and course without changing search or selections", () => {
    const onChange = vi.fn();
    render(
      <Picker
        scopes={[
          {
            id: "a",
            label: "수와 연산 A",
            group: "초2",
            detail: "1-1 수와 연산",
            count: 4,
          },
          {
            id: "b",
            label: "수와 연산 B",
            group: "초3",
            detail: "1-1 수와 연산",
            count: 4,
          },
          {
            id: "d",
            label: "수와 연산 D",
            group: "초2",
            detail: "2-1 수와 연산",
            count: 4,
          },
          {
            id: "c",
            label: "수와 연산 C",
            group: "공통수학1",
            detail: "1. 수와 연산",
            count: 4,
          },
        ]}
        selected={["a"]}
        onChange={onChange}
      />,
    );
    const units = screen.getByLabelText("단원·자료 묶음");
    expect(within(units).getAllByRole("group")).toHaveLength(3);
    expect(
      within(units).getByRole("option", { name: "초2 · 2-1 수와 연산" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("범위 검색"), {
      target: { value: "수와 연산" },
    });
    const option = within(units).getByRole("option", {
      name: "초3 · 1-1 수와 연산",
    }) as HTMLOptionElement;
    fireEvent.change(units, { target: { value: option.value } });
    expect(
      screen.queryByRole("checkbox", { name: /수와 연산 A/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: /수와 연산 C/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: /수와 연산 D/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /수와 연산 B/ }));
    expect(screen.getByLabelText("학년·과정")).toHaveValue("");
    expect(screen.getByLabelText("범위 검색")).toHaveValue("수와 연산");
    // «적용» 단추가 없다 — 체크가 곧 고른 것이다.
    expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
  });
  it("keeps uncounted non-math groups usable and resets the selected-only review when emptied", () => {
    render(<Picker scopes={scopes.slice(0, 2)} />);
    expect(screen.getByRole("option", { name: "중1" })).toBeEnabled();
    const review = screen.getByRole("checkbox", { name: "담은 범위만 보기" });
    expect(review).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "범위 1 중1" }));
    fireEvent.click(review);
    expect(
      screen.queryByRole("checkbox", { name: "범위 2 중1" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "범위 1 중1" }));
    expect(review).toBeDisabled();
    expect(review).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "범위 2 중1" }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("checkbox", { name: "현재 결과 전체 선택" }),
    );
    fireEvent.click(review);
    fireEvent.click(screen.getByRole("button", { name: "선택 비우기" }));
    expect(review).toBeDisabled();
    expect(review).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "범위 2 중1" }),
    ).toBeInTheDocument();
  });
  it("composes from the table footer and removes a scope immediately without discarding questions or undo history", async () => {
    const adapter = source();
    render(<Harness adapter={adapter} initial={questions} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "문항 검토 →" })).toBeEnabled(),
    );
    const table = within(screen.getByRole("region", { name: "출제 구성표" }));
    expect(
      table.getByRole("button", { name: "문항 검토 →" }).closest("footer"),
    ).toHaveTextContent("합계 3문항");
    expect(screen.getAllByRole("button", { name: "문항 검토 →" })).toHaveLength(
      1,
    );
    fireEvent.change(
      table.getByRole("spinbutton", { name: "범위 2 구성 수" }),
      { target: { value: "7" } },
    );
    // 1단계와 2단계는 다른 화면이다 — 문항은 2단계에서 옮기고, 범위는 1단계에서 뺀다.
    expect(
      screen.queryByRole("region", { name: "문항 검토" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    expect(
      screen.queryByRole("region", { name: "출제 구성표" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "1번 문항 아래로" }));
    fireEvent.click(screen.getByRole("button", { name: "범위 설정 고치기" }));
    const again = within(screen.getByRole("region", { name: "출제 구성표" }));
    fireEvent.click(again.getByRole("button", { name: "범위 1 범위 제거" }));
    expect(
      again.queryByRole("spinbutton", { name: "범위 1 구성 수" }),
    ).not.toBeInTheDocument();
    expect(
      again.getByRole("spinbutton", { name: "범위 2 구성 수" }),
    ).toHaveValue(7);
    expect(again.getByText("합계 7문항")).toBeInTheDocument();
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("b,a,c");
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    expect(adapter.compose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "1 범위 설정" }));
    const last = within(screen.getByRole("region", { name: "출제 구성표" }));
    fireEvent.click(last.getByRole("button", { name: "범위 2 범위 제거" }));
    expect(last.getByRole("button", { name: "문항 검토 →" })).toBeDisabled();
    expect(last.getByText("합계 0문항")).toBeInTheDocument();
  });
  it("preserves allocated counts when reviewing or adding scopes", async () => {
    render(<Harness adapter={source()} initial={questions} />);
    await screen.findByRole("spinbutton", { name: "범위 1 구성 수" });
    fireEvent.change(
      screen.getByRole("spinbutton", { name: "범위 1 구성 수" }),
      { target: { value: "60" } },
    );
    const review = screen.getByRole("checkbox", { name: "담은 범위만 보기" });
    fireEvent.click(review);
    expect(
      pickerPanel().getAllByRole("checkbox", { checked: true }),
    ).toHaveLength(4);
    expect(
      screen.getByRole("spinbutton", { name: "범위 1 구성 수" }),
    ).toHaveValue(60);
    fireEvent.click(review);
    fireEvent.click(screen.getByRole("checkbox", { name: "범위 3 중1" }));
    expect(
      screen.getByRole("spinbutton", { name: "범위 1 구성 수" }),
    ).toHaveValue(60);
    expect(
      screen.getByRole("spinbutton", { name: "범위 2 구성 수" }),
    ).toHaveValue(1);
    expect(
      screen.getByRole("spinbutton", { name: "범위 3 구성 수" }),
    ).toHaveValue(5);
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
  });
  it("has one global add action and explicitly scoped add actions", async () => {
    const adapter = source();
    render(
      <Harness adapter={adapter} initial={questions} initialStep="review" />,
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "+ 문항 추가" })).toBeEnabled(),
    );
    expect(screen.getAllByRole("button", { name: "+ 문항 추가" })).toHaveLength(
      1,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "범위 2 범위에 문항 추가" }),
    );
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ scopeIds: ["u2"] }),
        expect.any(AbortSignal),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "완료" }));
    fireEvent.click(screen.getByRole("button", { name: "+ 문항 추가" }));
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ scopeIds: ["u1", "u2"] }),
        expect.any(AbortSignal),
      ),
    );
  });
  it("does not report a stage or prepare output on blank mount", async () => {
    const onStepChange = vi.fn();
    const adapter = source();
    render(
      <StrictMode>
        <Harness
          adapter={adapter}
          initialStep="output"
          onStepChange={onStepChange}
        />
      </StrictMode>,
    );
    await screen.findByRole("button", { name: "문항 검토 →" });
    expect(onStepChange).not.toHaveBeenCalled();
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
  });
  it("restores review and reports subsequent scope/review/output transitions", async () => {
    const onStepChange = vi.fn();
    render(
      <Harness
        adapter={source()}
        initial={questions}
        initialStep="review"
        onStepChange={onStepChange}
      />,
    );
    expect(screen.getByRole("button", { name: "2 문항 검토" })).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(onStepChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "1 범위 설정" }));
    expect(onStepChange).toHaveBeenLastCalledWith("scope");
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    expect(onStepChange).toHaveBeenLastCalledWith("review");
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    await screen.findByRole("region", { name: "실제 출력 연결" });
    expect(onStepChange).toHaveBeenLastCalledWith("output");
  });
  it("validates explicitly resumed output before rendering it, including StrictMode", async () => {
    let finish!: (items: Item[]) => void;
    const adapter = source({
      prepareOutput: vi.fn(
        () =>
          new Promise<Item[]>((resolve) => {
            finish = resolve;
          }),
      ),
    });
    render(
      <StrictMode>
        <Harness adapter={adapter} initial={questions} initialStep="output" />
      </StrictMode>,
    );
    expect(
      screen.queryByRole("region", { name: "실제 출력 연결" }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "출력 문항 확인" })).getByRole(
        "status",
      ),
    ).toHaveTextContent("확인하는 중");
    finish(questions);
    await screen.findByRole("region", { name: "실제 출력 연결" });
    expect(adapter.prepareOutput).toHaveBeenCalled();
  });
  it("keeps resumed output closed on validation failure or missing output permission", async () => {
    const onStepChange = vi.fn();
    const adapter = source({
      prepareOutput: vi
        .fn()
        .mockRejectedValue(new Error("원본이 변경되었습니다.")),
    });
    const view = render(
      <Harness
        adapter={adapter}
        initial={questions}
        initialStep="output"
        onStepChange={onStepChange}
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "원본이 변경되었습니다.",
    );
    expect(onStepChange).toHaveBeenCalledWith("review");
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    view.unmount();
    const denied = source();
    render(
      <Harness
        adapter={denied}
        initial={questions}
        initialStep="output"
        canOutput={false}
      />,
    );
    expect(
      screen.queryByRole("region", { name: "실제 출력 연결" }),
    ).not.toBeInTheDocument();
    expect(denied.prepareOutput).not.toHaveBeenCalled();
  });
  it("does not select unknown math inventory through select-all or an individual row", async () => {
    const adapter = source({
      requireScopeCounts: true,
      loadScopes: vi
        .fn()
        .mockResolvedValue([
          { ...scopes[0], count: 0 },
          scopes[1],
          { ...scopes[2], count: 3 },
        ]),
    });
    render(<Harness adapter={adapter} />);
    await screen.findByRole("region", { name: "범위 고르기" });
    const panel = pickerPanel();
    fireEvent.click(await panel.findByRole("button", { name: "중1" }));
    fireEvent.click(panel.getByRole("button", { name: "전체" }));
    expect(panel.getByRole("checkbox", { name: /범위 2/ })).toBeDisabled();
    expect(panel.getByText("출제 가능 수 확인 필요")).toBeInTheDocument();
    fireEvent.click(panel.getByRole("checkbox", { name: /범위 3/ }));
    fireEvent.click(screen.getByRole("button", { name: "문항 검토로" }));
    await waitFor(() =>
      expect(adapter.compose).toHaveBeenCalledWith(
        [{ scopeId: "u3", count: 3 }],
        expect.any(AbortSignal),
      ),
    );
  });
  it("removes a restored empty scope without discarding saved questions", async () => {
    const adapter = source({
      requireScopeCounts: true,
      loadScopes: vi.fn().mockResolvedValue([{ ...scopes[0], count: 0 }]),
    });
    render(<Harness adapter={adapter} initial={[questions[0]]} />);
    await screen.findByText(/없는 1개 범위를 구성에서 제외/);
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "문항 검토로" })).toBeDisabled();
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a");
    expect(adapter.compose).not.toHaveBeenCalled();
  });
  it("marks empty curriculum scopes unavailable and caps requests to actual bank counts", async () => {
    const available = [
      { ...scopes[0], count: 0 },
      { ...scopes[1], count: 2 },
    ];
    const adapter = source({
      loadScopes: vi.fn().mockResolvedValue(available),
    });
    render(<Harness adapter={adapter} />);
    await screen.findByRole("region", { name: "범위 고르기" });
    const panel = pickerPanel();
    expect(panel.getByRole("checkbox", { name: /범위 1/ })).toBeDisabled();
    expect(panel.getByText("출제 가능 문항 없음")).toBeInTheDocument();
    fireEvent.click(panel.getByRole("checkbox", { name: /범위 2/ }));
    expect(
      screen.getByRole("spinbutton", { name: "범위 2 구성 수" }),
    ).toHaveValue(2);
    expect(screen.getByText(/출제 가능 2문항/)).toBeInTheDocument();
  });
  it("keeps a long scope catalog paged, unchecking takes a scope back out, and composes only selected scopes", async () => {
    const adapter = source();
    render(<Harness adapter={adapter} />);
    expect(screen.getByRole("button", { name: "1 범위 설정" })).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.getByRole("button", { name: "2 문항 검토" })).toBeDisabled();
    await screen.findByRole("region", { name: "범위 고르기" });
    expect(pickerPanel().getAllByRole("checkbox")).toHaveLength(22);
    fireEvent.click(
      pickerPanel().getByRole("checkbox", { name: "범위 1 중1" }),
    );
    expect(
      screen.getByRole("spinbutton", { name: "범위 1 구성 수" }),
    ).toHaveValue(5);
    expect(screen.getByRole("button", { name: "문항 검토 →" })).toBeEnabled();
    fireEvent.click(
      pickerPanel().getByRole("checkbox", { name: "범위 1 중1" }),
    );
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "문항 검토 →" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("범위 검색"), {
      target: { value: "범위 35" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "범위 35 중2" }));
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "2 문항 검토" }),
      ).toHaveAttribute("aria-current", "step"),
    );
    expect(adapter.compose).toHaveBeenCalledWith(
      [{ scopeId: "u35", count: 5 }],
      expect.any(AbortSignal),
    );
    expect(screen.getByText(/요청한 5문항 중 3문항/)).toBeInTheDocument();
  });
  it("starts at scope with restored questions and keeps them when continuing review", async () => {
    const adapter = source();
    render(<Harness adapter={adapter} initial={questions} />);
    expect(screen.getByRole("button", { name: "1 범위 설정" })).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(
      screen.getByRole("button", { name: "2 문항 검토" }),
    ).not.toHaveAttribute("aria-current");
    await screen.findByRole("region", { name: "범위 고르기" });
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    expect(adapter.compose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    expect(screen.getByRole("button", { name: "2 문항 검토" })).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
  });
  it("shows provided scopes before the asynchronous refresh settles", () => {
    const pendingRefresh = () => new Promise<never>(() => {});
    const baseline = source({ loadScopes: vi.fn(pendingRefresh) });
    const before = render(<Harness adapter={baseline} initial={questions} />);
    expect(
      screen.getByText("출제 범위를 불러오는 중입니다…"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "범위 고르기" }),
    ).not.toBeInTheDocument();
    before.unmount();

    const adapter = source({
      initialScopes: scopes,
      loadScopes: vi.fn(pendingRefresh),
    });
    render(<Harness adapter={adapter} initial={questions} />);

    expect(
      screen.queryByText("출제 범위를 불러오는 중입니다…"),
    ).not.toBeInTheDocument();
    expect(
      pickerPanel().getByRole("checkbox", { name: "범위 1 중1" }),
    ).toBeChecked();
    expect(screen.getAllByText("범위 1").length).toBeGreaterThan(0);
  });
  it("shows the initial curriculum while counts are pending and enables it only after confirmed counts arrive", async () => {
    let finish!: (value: typeof scopes) => void;
    const adapter = source({
      requireScopeCounts: true,
      initialScopes: scopes.map((scope) => ({ ...scope, count: undefined })),
      loadScopes: vi.fn(
        () =>
          new Promise<typeof scopes>((resolve) => {
            finish = resolve;
          }),
      ),
    });
    render(<Harness adapter={adapter} />);
    expect(
      pickerPanel().getByRole("button", {
        name: "중1 · 출제 가능 수 확인 필요",
      }),
    ).toBeDisabled();
    expect(pickerPanel().queryByRole("checkbox")).toBeNull();
    await act(async () =>
      finish(scopes.map((scope) => ({ ...scope, count: 6 }))),
    );
    fireEvent.click(pickerPanel().getByRole("button", { name: "중1" }));
    fireEvent.click(pickerPanel().getByRole("button", { name: "전체" }));
    expect(
      pickerPanel().getByRole("checkbox", { name: /^범위 1 출제/ }),
    ).toBeEnabled();
    expect(pickerPanel().queryByText("출제 가능 수 확인 필요")).toBeNull();
  });
  it("moves, deletes, undoes and keeps edits across output and scope navigation", async () => {
    render(
      <Harness adapter={source()} initial={questions} initialStep="review" />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "1번 문항 아래로" }),
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("b,a,c");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    fireEvent.click(screen.getAllByRole("button", { name: "삭제" })[1]);
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    await screen.findByRole("region", { name: "실제 출력 연결" });
    fireEvent.change(screen.getByLabelText("출력 제목"), {
      target: { value: "바뀐 제목" },
    });
    fireEvent.click(screen.getByRole("button", { name: "출력 순서 변경" }));
    fireEvent.click(screen.getByRole("button", { name: "범위로 돌아가기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("c,a");
    expect(screen.getByLabelText("제목")).toHaveValue("바뀐 제목");
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("c,a");
  });
  it("adds matching difficulty candidates once and replaces in the original position", async () => {
    const adapter = source();
    render(
      <Harness adapter={adapter} initial={questions} initialStep="review" />,
    );
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "+ 문항 추가" })[0],
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "+ 문항 추가" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "심화" }));
    fireEvent.change(screen.getByLabelText("문항 검색"), {
      target: { value: "문제 내용" },
    });
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          difficulty: "심화",
          query: "문제 내용",
          scopeIds: ["u1", "u2"],
          excludeIds: ["a", "b", "c"],
        }),
        expect.any(AbortSignal),
      ),
    );
    fireEvent.click(await screen.findByRole("button", { name: "문항 추가" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c,d");
    expect(screen.getByRole("button", { name: "추가됨" })).toBeDisabled();
    expect(screen.getByLabelText("문항 검색")).toHaveValue("문제 내용");
    expect(screen.getByRole("button", { name: "심화" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "완료" }));
    fireEvent.click(screen.getAllByRole("button", { name: "삭제" })[3]);
    fireEvent.click(screen.getAllByRole("button", { name: "교체" })[1]);
    fireEvent.click(
      await screen.findByRole("button", { name: "이 문항으로 교체" }),
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,d,c");
  });
  it("blocks output on source revision errors without losing the draft", async () => {
    render(
      <Harness
        adapter={source({
          prepareOutput: vi
            .fn()
            .mockRejectedValue(new Error("원본이 변경되었습니다.")),
        })}
        initial={questions}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "원본이 변경되었습니다.",
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    expect(
      screen.queryByRole("region", { name: "실제 출력 연결" }),
    ).not.toBeInTheDocument();
  });
  /*
   * 순서 바꾸기 공용 끌기(`useReorder`) — 키보드는 Alt+↑ ↓ 한 칸(① «쪽 순서» · ④ «문제 순서»와 한 꼴),
   * 끌기는 포인터 이벤트. 들고(Space) 화살표로 옮기던 꼴은 없앴다(원장님 2026-12-08 «하나로 합쳐»).
   * 같은 날 «손잡이 없어도 드래그드랍가능하게» · «점 여섯개도 넣지마» — 손잡이 ⠿ 를 걷고 문항 카드 전체가 판이다.
   */
  const review = () => screen.getByRole("region", { name: "문항 검토" });
  /** n번(전역 차례) 문항 카드 — 카드 전체가 끄는 판. */
  const card = (n: number) =>
    review().querySelector<HTMLElement>(
      `article[data-reorder-index="${n - 1}"]`,
    )!;
  /** 카드의 본문 글자 — 카드의 글자에서 끈다. */
  const cardText = (n: number) => within(card(n)).getByText(/^문항 내용/);
  /** 검토 목록 0~800 × 0~600, 문항은 120px 마다 100px 높이(전역 번호 차례) */
  const layoutReview = () => {
    box(review(), 0, 0, 800, 600);
    for (const article of within(review()).getAllByRole("article")) {
      const index = Number(article.dataset.reorderIndex);
      box(article, 0, 100 + index * 120, 800, 200 + index * 120);
    }
  };
  it("moves by Alt+arrow keys and pointer dragging, cancels with Escape, and undoes", async () => {
    render(
      <Harness adapter={source()} initial={questions} initialStep="review" />,
    );
    const order = () => screen.getByLabelText("문항 순서");
    expect(screen.queryByRole("button", { name: /위치 이동/ })).toBeNull();
    expect(review().textContent).not.toMatch(/[⠿⋮]/);
    fireEvent.keyDown(card(1), { key: " " });
    fireEvent.keyDown(card(1), { key: "ArrowDown" });
    expect(order()).toHaveTextContent("a,b,c");
    // 카드 안 단추(교체 · 삭제 · ↑ ↓)에 초점이 있어도 Alt+↓ 는 그 카드를 옮긴다
    fireEvent.keyDown(
      within(card(1)).getByRole("button", { name: "1번 문항 아래로" }),
      { key: "ArrowDown", altKey: true },
    );
    expect(order()).toHaveTextContent("b,a,c");
    expect(
      within(card(1)).getByRole("button", { name: "1번 문항 위로" }),
    ).toHaveAttribute("aria-keyshortcuts", "Alt+ArrowUp");
    expect(
      within(card(1)).getByRole("button", { name: "1번 문항 아래로" }),
    ).toHaveAttribute("aria-keyshortcuts", "Alt+ArrowDown");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(order()).toHaveTextContent("a,b,c");
    fireEvent.keyDown(card(1), { key: "ArrowDown", altKey: true });
    expect(order()).toHaveTextContent("b,a,c");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(order()).toHaveTextContent("a,b,c");
    // 끌기 — 카드의 글자에서
    layoutReview();
    pointer("pointerDown", cardText(1), 20, 120);
    pointer("pointerMove", cardText(1), 20, 400); // 3번(340~440)의 아래쪽 반
    expect(dropMark()).toHaveAttribute("data-reorder-drop", "after");
    expect(card(1)).toHaveAttribute("data-reorder-dragging");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(dropMark()).toBeNull();
    pointer("pointerUp", cardText(1), 20, 400);
    expect(order()).toHaveTextContent("a,b,c");
    drag(cardText(1), [20, 120], [20, 400]);
    expect(order()).toHaveTextContent("b,c,a");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(order()).toHaveTextContent("a,b,c");
  });
  it("순서표 — 줄 아무 데서나 끌리고 반투명 사본이 따라온다 · Alt+↓ 는 한 칸만", () => {
    render(
      <Harness adapter={source()} initial={questions} initialStep="review" />,
    );
    const order = () => screen.getByLabelText("문항 순서");
    const panel = screen.getByRole("region", { name: "문항 순서표" });
    const rows = () => [
      ...panel.querySelectorAll<HTMLElement>("tr[data-reorder-index]"),
    ];
    const ghost = () =>
      document.querySelector<HTMLElement>("[data-reorder-ghost]");
    const layout = () => {
      box(panel.querySelector("table")!, 0, 0, 400, 300);
      rows().forEach((row, i) => {
        box(row, 0, i * 60, 400, i * 60 + 60);
        [...row.children].forEach((cell, c) =>
          box(cell, c * 100, i * 60, c * 100 + 100, i * 60 + 60),
        );
      });
    };
    layout();
    const cell = rows()[0].children[3];
    pointer("pointerDown", cell, 320, 20);
    pointer("pointerMove", cell, 320, 170);
    expect(rows()).toHaveLength(3);
    expect(rows()[0]).toHaveAttribute("data-reorder-dragging");
    expect(ghost()).toHaveTextContent("01");
    expect(ghost()!.style.transform).toBe("translate(0px, 150px)");
    expect((ghost()!.children[3] as HTMLElement).style.width).toBe("100px");
    pointer("pointerUp", cell, 320, 170);
    expect(ghost()).toBeNull();
    expect(order()).toHaveTextContent("b,c,a");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    // 번호 단추에서도 그대로 끌린다
    layout();
    const number = within(rows()[0]).getByRole("button");
    drag(number, [20, 20], [20, 170]);
    expect(order()).toHaveTextContent("b,c,a");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    fireEvent.keyDown(within(rows()[0]).getByRole("button"), {
      key: "ArrowDown",
      altKey: true,
    });
    expect(order()).toHaveTextContent("b,a,c");
    expect(document.activeElement).toBe(within(rows()[1]).getByRole("button"));
  });
  it("카드 안의 ↑ · 삭제를 누르면 끌지 않고 그 단추가 제 일을 한다", () => {
    render(
      <Harness adapter={source()} initial={questions} initialStep="review" />,
    );
    const order = () => screen.getByLabelText("문항 순서");
    layoutReview();
    const up = within(card(2)).getByRole("button", { name: "2번 문항 위로" });
    expect(pointer("pointerDown", up, 700, 240)).toBe(true);
    pointer("pointerMove", up, 700, 520);
    expect(dropMark()).toBeNull();
    expect(document.querySelector("[data-reorder-dragging]")).toBeNull();
    pointer("pointerUp", up, 700, 520);
    expect(order()).toHaveTextContent("a,b,c");
    fireEvent.click(up, { detail: 1 });
    expect(order()).toHaveTextContent("b,a,c");
    layoutReview();
    const remove = within(card(1)).getByRole("button", { name: "삭제" });
    expect(pointer("pointerDown", remove, 700, 180)).toBe(true);
    pointer("pointerMove", remove, 700, 420);
    expect(dropMark()).toBeNull();
    pointer("pointerUp", remove, 700, 420);
    fireEvent.click(remove, { detail: 1 });
    expect(order()).toHaveTextContent("a,c");
  });
  it("손가락 — 카드를 길게 눌러야 끌린다 · 바로 쓸면 목록 넘기기", () => {
    vi.useFakeTimers();
    try {
      render(
        <Harness adapter={source()} initial={questions} initialStep="review" />,
      );
      const order = () => screen.getByLabelText("문항 순서");
      layoutReview();
      const touch = { pointerType: "touch" } as const;
      pointer("pointerDown", cardText(1), 20, 120, touch);
      pointer("pointerMove", cardText(1), 20, 200, touch);
      pointer("pointerMove", cardText(1), 20, 400, touch);
      expect(dropMark()).toBeNull();
      pointer("pointerUp", cardText(1), 20, 400, touch);
      expect(order()).toHaveTextContent("a,b,c");
      pointer("pointerDown", cardText(1), 20, 120, touch);
      act(() => vi.advanceTimersByTime(400));
      expect(card(1)).toHaveAttribute("data-reorder-dragging");
      pointer("pointerMove", cardText(1), 20, 400, touch);
      pointer("pointerUp", cardText(1), 20, 400, touch);
      expect(order()).toHaveTextContent("b,c,a");
    } finally {
      vi.useRealTimers();
    }
  });
  it("keeps one problem family per sheet when adding (D-111)", async () => {
    const sheet: Item[] = [
      { id: "a", scope: "u1", difficulty: "기본", family: "u1 A" },
      { id: "b", scope: "u1", difficulty: "기본", family: "u1 B" },
    ];
    const adapter = source({
      loadScopes: vi
        .fn()
        .mockResolvedValue([{ ...scopes[0], count: 4, countUnit: "갈래" }]),
      list: vi.fn().mockResolvedValue({
        items: [
          { id: "a2", scope: "u1", difficulty: "기본", family: "u1 A" },
          { id: "c1", scope: "u1", difficulty: "기본", family: "u1 C" },
          { id: "c2", scope: "u1", difficulty: "기본", family: "u1 C" },
        ],
        total: 3,
      }),
    });
    render(<Harness adapter={adapter} initial={sheet} />);
    expect(await screen.findByText(/출제 가능 4갈래/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "+ 문항 추가" })[0],
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "+ 문항 추가" })[0]);
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          excludeIds: ["a", "b"],
          excludeFamiliesOf: ["a", "b"],
        }),
        expect.any(AbortSignal),
      ),
    );
    const dialog = await screen.findByRole("dialog");
    const buttons = await within(dialog).findAllByRole("button", {
      name: /문항 추가|같은 문항류 있음/,
    });
    // a2 is a sibling of a — shown but not addable
    expect(buttons[0]).toHaveTextContent("같은 문항류 있음");
    expect(buttons[0]).toBeDisabled();
    fireEvent.click(buttons[1]);
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c1");
    // c2 became a sibling of what was just added
    expect(
      within(dialog).getAllByRole("button", { name: "같은 문항류 있음" }),
    ).toHaveLength(2);
  });
  it("lets a replacement come from the replaced slot's own family but not another slot's (D-111 ⑷)", async () => {
    const sheet: Item[] = [
      { id: "a", scope: "u1", difficulty: "기본", family: "u1 A" },
      { id: "b", scope: "u1", difficulty: "기본", family: "u1 B" },
    ];
    const adapter = source({
      loadScopes: vi.fn().mockResolvedValue([{ ...scopes[0], count: 4 }]),
      list: vi.fn().mockResolvedValue({
        items: [
          { id: "b2", scope: "u1", difficulty: "기본", family: "u1 B" },
          { id: "a2", scope: "u1", difficulty: "기본", family: "u1 A" },
        ],
        total: 2,
      }),
    });
    render(<Harness adapter={adapter} initial={sheet} initialStep="review" />);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "교체" })[0]).toBeEnabled(),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "교체" })[0]);
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          excludeIds: ["a", "b"],
          excludeFamiliesOf: ["b"],
        }),
        expect.any(AbortSignal),
      ),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByRole("button", { name: "같은 문항류 있음" }),
    ).toBeDisabled();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "이 문항으로 교체" }),
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a2,b");
  });
  it("shows composition counts and reveals answers only through the existing toggle", async () => {
    const summarize = vi.fn(
      (items: Item[]) => `단원 1개 · ${items.length}문항 요약`,
    );
    render(
      <Harness
        adapter={source({ summarize })}
        initial={questions}
        initialStep="review"
        renderAnswer={(item) => <p>정답 {item.id}</p>}
      />,
    );
    const review = screen.getByRole("region", { name: "문항 검토" });
    expect(
      within(review).getByText("단원 1개 · 3문항 요약"),
    ).toBeInTheDocument();
    expect(summarize).toHaveBeenLastCalledWith(questions);
    const cards = review.querySelectorAll("[data-exam-question]");
    expect(cards).toHaveLength(3);
    expect(within(review).queryByText("정답 a")).toBeNull();
    fireEvent.click(
      within(review).getByRole("button", { name: "정답·해설 보기" }),
    );
    expect(
      within(cards[0] as HTMLElement).getByText("정답 a"),
    ).toBeInTheDocument();
  });
  it("adds no summary or answer column for a source without them (English path)", () => {
    render(
      <Harness adapter={source()} initial={questions} initialStep="review" />,
    );
    const review = screen.getByRole("region", { name: "문항 검토" });
    expect(review.querySelector("[data-exam-summary]")).toBeNull();
    expect(review.querySelector("[data-exam-answer]")).toBeNull();
  });
});

describe("구성 조건 (W4 · Hi-fi 2)", () => {
  // 최근 출제를 빼면 범위 1 은 3갈래 · 범위 2 는 10갈래, 넣으면 6 · 12.
  const counted = (recent?: boolean) => [
    { ...scopes[0], count: recent ? 3 : 6, countUnit: "갈래" },
    { ...scopes[1], count: recent ? 10 : 12, countUnit: "갈래" },
  ];
  const conditioned = (overrides: Partial<ExamBuilderSource<Item>> = {}) =>
    source({
      conditions: { ladder: ["기본", "심화"], recentDays: 14 },
      loadScopes: vi.fn(
        async (_signal: AbortSignal, options?: { excludeRecent?: boolean }) =>
          counted(options?.excludeRecent),
      ),
      ...overrides,
    });
  const summaryOf = () =>
    within(document.querySelector("[data-compose-summary]") as HTMLElement);
  async function ready() {
    await waitFor(() =>
      expect(
        screen.getByText(/출제 가능 3갈래\(최근 출제 뺀 뒤\)/),
      ).toBeInTheDocument(),
    );
  }
  async function openDialog() {
    fireEvent.click(screen.getByRole("button", { name: "구성 조건" }));
    return screen.findByRole("dialog", { name: "구성 조건" });
  }

  it("starts from the current table with no counts of its own, recent exclusion on, and uses it for counts · candidates · composition", async () => {
    const adapter = conditioned();
    render(<Harness adapter={adapter} initial={questions} />);
    await ready();
    expect(adapter.loadScopes).toHaveBeenCalledWith(expect.any(AbortSignal), {
      excludeRecent: true,
    });
    const chips = summaryOf();
    expect(chips.getByText("행의 합 3문항")).toBeInTheDocument();
    expect(chips.getByText("난이도 지정 없음")).toBeInTheDocument();
    expect(chips.getByText("최근 14일 출제 뺌")).toBeInTheDocument();
    expect(chips.getByText("0행")).toBeInTheDocument();
    // 낱칸은 누르는 것이 아니다 — 단추는 [구성 조건] 하나
    expect(chips.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    // 2단계 맨 위 요약 줄 — 1단계에서 정한 것을 글 한 줄로(Hi-fi H1).
    expect(
      document.querySelector("[data-exam-step-summary]"),
    ).toHaveTextContent(
      "2개 범위 · 3문항 · 난이도 지정 없음 · 형식 지정 없음 · 객관식 먼저 · 최근 14일 출제 뺌",
    );
    fireEvent.click(screen.getAllByRole("button", { name: "+ 문항 추가" })[0]);
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ excludeRecent: true }),
        expect.any(AbortSignal),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "완료" }));
    // 검토에서 c(범위 2)를 지우고 1단계로 — 다시 구성하면 남은 a · b 는 두고 범위 2 의 한 자리만 뽑는다.
    fireEvent.click(screen.getAllByRole("button", { name: "삭제" })[2]);
    fireEvent.click(screen.getByRole("button", { name: "1 범위 설정" }));
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(adapter.compose).toHaveBeenCalledWith(
        [{ scopeId: "u2", count: 1 }],
        expect.any(AbortSignal),
        { excludeRecent: true, difficulty: undefined, excludeIds: ["a", "b"] },
      ),
    );
  });

  it("marks a hand-edited row fixed and redistributes only the other rows on apply, capped by what is left", async () => {
    render(<Harness adapter={conditioned()} initial={questions} />);
    await ready();
    fireEvent.click(
      screen.getByRole("button", { name: "범위 1 문항 수 늘리기" }),
    );
    expect(
      within(screen.getByRole("table")).getByText("고정"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "범위 1 고정 풀기" }),
    ).toBeEnabled();
    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText("총 문항"), {
      target: { value: "15" },
    });
    // 범위 1 은 고정(3) — 범위 2 가 12 를 달라지만 10 뿐이다. 다른 범위에서 채우지 않는다.
    expect(within(dialog).getByText("10 / 12")).toBeInTheDocument();
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "범위 2 — 최근 출제를 빼면 10갈래뿐이라 2문항 모자랍니다. 다른 범위에서 채우지 않습니다.",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "구성 조건" })).toBeNull(),
    );
    expect(screen.getByLabelText("범위 1 구성 수")).toHaveValue(3);
    expect(screen.getByLabelText("범위 2 구성 수")).toHaveValue(10);
    expect(summaryOf().getByText("행의 합 13문항")).toBeInTheDocument();
    expect(summaryOf().getByText("1행")).toBeInTheDocument();
  });

  it("explains a blocking mismatch in one place and turns off [적용]", async () => {
    render(<Harness adapter={conditioned()} initial={questions} />);
    await ready();
    fireEvent.click(
      screen.getByRole("button", { name: "범위 1 문항 수 늘리기" }),
    );
    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText("총 문항"), {
      target: { value: "2" },
    });
    expect(within(dialog).getByRole("button", { name: "적용" })).toBeDisabled();
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "고정한 행의 합(3)이 총 문항(2)보다 큽니다.",
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "지정 없음으로" }),
    );
    fireEvent.change(within(dialog).getByLabelText("기본 문항 수"), {
      target: { value: "9" },
    });
    expect(within(dialog).getByRole("button", { name: "적용" })).toBeDisabled();
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "난이도 합(9)이 총 문항(4)보다 큽니다.",
    );
    // 취소는 아무것도 바꾸지 않는다
    fireEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    expect(summaryOf().getByText("난이도 지정 없음")).toBeInTheDocument();
  });

  it("turning recent exclusion off reuses both loaded counts and stops asking the server to drop them", async () => {
    const adapter = conditioned();
    render(<Harness adapter={adapter} initial={questions} />);
    await ready();
    const dialog = await openDialog();
    // 반대쪽 수도 센다 — «지금 해당»은 (6-3)+(12-10) = 5갈래
    expect(
      await within(dialog).findByText("지금 해당 5갈래"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/오늘\(\d+\/\d+\) 기준 최근 14일/),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByLabelText(/최근 출제 문항 빼기/));
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(
        screen.getByText(/출제 가능 6갈래 ·|출제 가능 6갈래$/),
      ).toBeInTheDocument(),
    );
    expect(adapter.loadScopes).toHaveBeenCalledWith(expect.any(AbortSignal), {
      excludeRecent: false,
    });
    expect(summaryOf().getByText("최근 출제 포함")).toBeInTheDocument();
    expect(adapter.loadScopes).toHaveBeenCalledTimes(2);
    fireEvent.click(
      screen.getByRole("button", { name: "범위 2 문항 수 늘리기" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(adapter.compose).toHaveBeenCalledWith(
        [{ scopeId: "u2", count: 1 }],
        expect.any(AbortSignal),
        {
          excludeRecent: false,
          difficulty: undefined,
          excludeIds: ["a", "b", "c"],
        },
      ),
    );
  });

  it("sends the difficulty intent and redraws everything when the kept questions cannot meet it", async () => {
    const adapter = conditioned({
      compose: vi.fn().mockResolvedValue({
        items: questions,
        notes: [
          "심화 1문항 중 0문항만 구성했습니다 — 다른 난이도로 채우지 않았습니다.",
        ],
      }),
    });
    render(<Harness adapter={adapter} initial={questions} />);
    await ready();
    const dialog = await openDialog();
    // 검토하던 a · c 는 기본, b 는 심화 — «기본 1 · 심화 2»는 남긴 문항으로 맞출 수 없어 전부 새로 뽑는다.
    fireEvent.change(within(dialog).getByLabelText("기본 문항 수"), {
      target: { value: "1" },
    });
    fireEvent.change(within(dialog).getByLabelText("심화 문항 수"), {
      target: { value: "2" },
    });
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "총 문항 · 난이도 · 범위 행이 서로 맞습니다.",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    expect(summaryOf().getByText("기본 1 · 심화 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(adapter.compose).toHaveBeenCalledWith(
        expect.any(Array),
        expect.any(AbortSignal),
        { excludeRecent: true, difficulty: { 기본: 1, 심화: 2 } },
      ),
    );
    expect(
      await screen.findByText(/심화 1문항 중 0문항만 구성했습니다/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /난이도 · 형식 조건에 맞추려고 문항을 모두 새로 뽑았습니다/,
      ),
    ).toBeInTheDocument();
  });

  it("keeps the reviewed questions that still fit and asks only for the missing slots, minus their difficulty", async () => {
    const adapter = conditioned({
      compose: vi
        .fn()
        .mockResolvedValue([{ id: "e", scope: "u2", difficulty: "심화" }]),
    });
    render(<Harness adapter={adapter} initial={questions} />);
    await ready();
    fireEvent.click(
      screen.getByRole("button", { name: "범위 2 문항 수 늘리기" }),
    );
    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText("기본 문항 수"), {
      target: { value: "2" },
    });
    fireEvent.change(within(dialog).getByLabelText("심화 문항 수"), {
      target: { value: "2" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(adapter.compose).toHaveBeenCalledWith(
        [{ scopeId: "u2", count: 1 }],
        expect.any(AbortSignal),
        {
          excludeRecent: true,
          difficulty: { 기본: 0, 심화: 1 },
          excludeIds: ["a", "b", "c"],
        },
      ),
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c,e");
    expect(
      screen.getByText(/검토하던 3문항은 그대로 두고 1문항을 새로 채웠습니다/),
    ).toBeInTheDocument();
  });

  it("blocks composing when hand edits leave the difficulty out of step with the rows", async () => {
    render(<Harness adapter={conditioned()} initial={questions} />);
    await ready();
    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText("기본 문항 수"), {
      target: { value: "2" },
    });
    fireEvent.change(within(dialog).getByLabelText("심화 문항 수"), {
      target: { value: "1" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    fireEvent.click(
      screen.getByRole("button", { name: "범위 2 문항 수 늘리기" }),
    );
    expect(summaryOf().getByRole("status")).toHaveTextContent(
      "난이도 합(3)이 총 문항(4)과 다릅니다.",
    );
    expect(screen.getByRole("button", { name: "문항 검토 →" })).toBeDisabled();
  });

  it("M3 — a step fills the difficulty cells for the rows' total, counts by format go to the server, and multiple choice comes first", async () => {
    const adapter = conditioned({
      conditions: {
        ladder: ["연산", "기본", "응용", "심화하", "심화중", "심화상"],
        recentDays: 14,
      },
      compose: vi.fn().mockResolvedValue({
        items: [
          { id: "s1", scope: "u1", difficulty: "응용", format: "단답형" },
          { id: "m1", scope: "u1", difficulty: "심화하", format: "객관식" },
          { id: "s2", scope: "u2", difficulty: "기본", format: "단답형" },
          { id: "m2", scope: "u2", difficulty: "기본", format: "객관식" },
        ],
        notes: [
          "객관식 3문항 중 2문항만 구성했습니다 — 다른 형식으로 채우지 않았습니다.",
        ],
      }),
    });
    render(<Harness adapter={adapter} />);
    await screen.findByRole("region", { name: "범위 고르기" });
    fireEvent.click(screen.getByRole("checkbox", { name: /범위 1/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /범위 2/ }));
    const dialog = await openDialog();
    // 행의 합 8(범위 1 은 출제 가능 3 · 범위 2 는 기본 5) — 4단계(0 · 5 · 11 · 10 · 4 · 0)는 기본 1 · 응용 3 · 심화하 3 · 심화중 1
    fireEvent.click(within(dialog).getByRole("button", { name: "4단계" }));
    expect(
      within(dialog).getByRole("button", { name: "4단계" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByLabelText("응용 문항 수")).toHaveValue("3");
    // 단계를 고른 채로 총 문항을 바꾸면 칸이 따라간다(6문항 4단계 = 기본 1 · 응용 2 · 심화하 2 · 심화중 1)
    fireEvent.change(within(dialog).getByLabelText("총 문항"), {
      target: { value: "6" },
    });
    expect(within(dialog).getByLabelText("응용 문항 수")).toHaveValue("2");
    expect(within(dialog).getByLabelText("심화중 문항 수")).toHaveValue("1");
    fireEvent.change(within(dialog).getByLabelText("총 문항"), {
      target: { value: "" },
    });
    expect(within(dialog).getByLabelText("응용 문항 수")).toHaveValue("3");
    expect(within(dialog).getByLabelText("연산 문항 수")).toHaveValue("0");
    // 손으로 고치면 «직접»
    fireEvent.click(
      within(dialog).getByRole("button", { name: "응용 문항 수 하나 더하기" }),
    );
    expect(within(dialog).getByText("직접")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "4단계" }));
    fireEvent.change(within(dialog).getByLabelText("객관식 문항 수"), {
      target: { value: "9" },
    });
    expect(within(dialog).getByRole("button", { name: "적용" })).toBeDisabled();
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "형식 합(9)이 총 문항(8)보다 큽니다.",
    );
    fireEvent.change(within(dialog).getByLabelText("객관식 문항 수"), {
      target: { value: "3" },
    });
    expect(
      within(dialog).getByRole("checkbox", { name: /객관식을 앞에/ }),
    ).toBeChecked();
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    expect(summaryOf().getByText("객관식 3 · 객관식 먼저")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(adapter.compose).toHaveBeenCalledWith(
        expect.any(Array),
        expect.any(AbortSignal),
        expect.objectContaining({
          difficulty: {
            연산: 0,
            기본: 1,
            응용: 3,
            심화하: 3,
            심화중: 1,
            심화상: 0,
          },
          formats: { 객관식: 3 },
        }),
      ),
    );
    // 객관식 먼저 · 그 안에서는 쉬운 것부터(기본 → 심화하), 그다음 나머지도 쉬운 것부터
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("m2,m1,s2,s1");
    expect(
      screen.getByText(/객관식 3문항 중 2문항만 구성했습니다/),
    ).toBeInTheDocument();
  });

  it("M3 — with «객관식을 앞에» off the server order stays", async () => {
    const adapter = conditioned({
      compose: vi.fn().mockResolvedValue([
        { id: "s1", scope: "u1", difficulty: "기본", format: "단답형" },
        { id: "m1", scope: "u1", difficulty: "기본", format: "객관식" },
      ]),
    });
    render(<Harness adapter={adapter} />);
    await screen.findByRole("region", { name: "범위 고르기" });
    fireEvent.click(screen.getByRole("checkbox", { name: /범위 1/ }));
    const dialog = await openDialog();
    fireEvent.click(
      within(dialog).getByRole("checkbox", { name: /객관식을 앞에/ }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "적용" }));
    fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
    await waitFor(() =>
      expect(screen.getByLabelText("문항 순서")).toHaveTextContent("s1,m1"),
    );
  });

  it("leaves a source without conditions untouched (English path)", async () => {
    const adapter = source();
    render(<Harness adapter={adapter} initial={questions} />);
    await screen.findByRole("region", { name: "범위 고르기" });
    expect(document.querySelector("[data-compose-summary]")).toBeNull();
    expect(screen.queryByRole("button", { name: "구성 조건" })).toBeNull();
    expect(adapter.loadScopes).toHaveBeenCalledWith(
      expect.any(AbortSignal),
      undefined,
    );
  });
});

describe("문항 교체 (W3 · Hi-fi 1)", () => {
  const sheet: Item[] = [
    { id: "a", scope: "u1", difficulty: "기본", family: "u1 A" },
    { id: "b", scope: "u1", difficulty: "심화", family: "u1 B" },
    { id: "c", scope: "u2", difficulty: "기본" },
  ];
  type ListRequest = Parameters<ExamBuilderSource<Item>["list"]>[0];
  const comparing = (
    siblings: Item[] = [
      { id: "a2", scope: "u1", difficulty: "기본", family: "u1 A" },
      { id: "a3", scope: "u1", difficulty: "기본", family: "u1 A" },
    ],
  ) =>
    source({
      compareReplace: true,
      conditions: { ladder: ["기본", "심화"], recentDays: 14 },
      loadScopes: vi.fn().mockResolvedValue([
        { ...scopes[0], count: 9 },
        { ...scopes[1], count: 9 },
      ]),
      list: vi.fn(async (request: ListRequest) =>
        request.familyOf
          ? { items: siblings, total: siblings.length }
          : {
              items: [
                {
                  id: `o-${request.difficulty || "전체"}`,
                  scope: "u1",
                  difficulty: request.difficulty || "기본",
                },
              ],
              total: 1,
            },
      ),
    });
  async function openReplace(adapter: ExamBuilderSource<Item>) {
    render(<Harness adapter={adapter} initial={sheet} initialStep="review" />);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "교체" })[0]).toBeEnabled(),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "교체" })[0]);
    return screen.findByRole("dialog", { name: "문항 교체 · 01번" });
  }

  it("puts the original beside the compared candidate and starts on the same problem family", async () => {
    const adapter = comparing();
    const dialog = await openReplace(adapter);
    // 좌우 대조(원장님 2026-12-26) — 창 하나에 «바꿀 문항 | 대조할 후보 | 후보 목록» 세 칸, 창 크기는 후보를 바꿔도 그대로
    expect(dialog).toHaveAttribute("data-width", "full");
    expect(dialog).toHaveAttribute("data-size", "fill");
    const panes = dialog.querySelector("[data-compare-panes]")!;
    expect(
      [...panes.children].map((pane) => pane.getAttribute("aria-label")),
    ).toEqual(["바꿀 문항", "대조할 후보"]);
    expect(panes.nextElementSibling).toHaveAttribute("aria-label", "후보 목록");
    await waitFor(() =>
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          familyOf: "a",
          scopeIds: ["u1"],
          excludeIds: ["a", "b", "c"],
          excludeFamiliesOf: ["b", "c"],
          excludeRecent: true,
        }),
        expect.any(AbortSignal),
      ),
    );
    const original = within(dialog).getByRole("region", { name: "바꿀 문항" });
    expect(original).toHaveTextContent("바꿀 문항 · 01번");
    expect(original).toHaveTextContent("문항 내용 a");
    const compare = within(dialog).getByRole("region", { name: "대조할 후보" });
    expect(
      await within(compare).findByText("문항 내용 a2"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: /같은 문항류 2/ }),
    ).toHaveAttribute("aria-pressed", "true");
    // 대조는 단추로만 — 줄을 누르는 곳은 없다(D-30)
    fireEvent.click(within(dialog).getByRole("button", { name: "대조" }));
    expect(within(compare).getByText("문항 내용 a3")).toBeInTheDocument();
    expect(within(dialog).getByText("대조 중")).toBeInTheDocument();
  });

  it("the second layer keeps the scope and starts at the replaced problem's difficulty", async () => {
    const adapter = comparing();
    const dialog = await openReplace(adapter);
    await within(dialog).findByText("대조 중");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /같은 차시의 다른 문항/ }),
    );
    await waitFor(() =>
      expect(adapter.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          scopeIds: ["u1"],
          difficulty: "기본",
          excludeFamiliesOf: ["b", "c"],
          excludeRecent: true,
        }),
        expect.any(AbortSignal),
      ),
    );
    expect(
      (vi.mocked(adapter.list).mock.lastCall![0] as ListRequest).familyOf,
    ).toBeUndefined();
    expect(
      within(dialog).getByRole("button", { name: "기본" }),
    ).toHaveAttribute("aria-pressed", "true");
    const compare = within(dialog).getByRole("region", { name: "대조할 후보" });
    expect(
      await within(compare).findByText("문항 내용 o-기본"),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "심화" }));
    expect(
      await within(compare).findByText("문항 내용 o-심화"),
    ).toBeInTheDocument();
  });

  it("replaces in place after comparing, says so, and undo brings the original back", async () => {
    const dialog = await openReplace(comparing());
    const compare = within(dialog).getByRole("region", { name: "대조할 후보" });
    await within(compare).findByText("문항 내용 a2");
    fireEvent.click(
      within(compare).getByRole("button", { name: "이 문항으로 교체" }),
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a2,b,c");
    expect(
      screen.queryByRole("dialog", { name: "문항 교체 · 01번" }),
    ).toBeNull();
    expect(
      screen.getByText("01번을 바꿨습니다 — 자리와 순서는 그대로입니다."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
  });

  it("a problem standing alone (no family) has no first layer — it opens on the second", async () => {
    const adapter = comparing([]);
    const dialog = await openReplace(adapter);
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: /같은 차시의 다른 문항/ }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(
      within(dialog).getByRole("button", { name: /같은 문항류 0/ }),
    ).toBeInTheDocument();
  });

  it("closing changes nothing", async () => {
    const dialog = await openReplace(comparing());
    fireEvent.click(within(dialog).getAllByRole("button", { name: "취소" })[0]);
    expect(
      screen.queryByRole("dialog", { name: "문항 교체 · 01번" }),
    ).toBeNull();
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
  });
});

describe("math review sorting", () => {
  it("sorts the actual sheet, supports undo and manual moves, and keeps the order in output", async () => {
    const adapter = source();
    render(
      <Harness
        adapter={adapter}
        initial={questions}
        initialStep="review"
        reviewSorting
      />,
    );
    fireEvent.change(screen.getByLabelText("문항 정렬"), {
      target: { value: "difficulty-desc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("b,a,c");
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    const order = within(screen.getByRole("region", { name: "문항 순서표" }));
    fireEvent.keyDown(order.getByRole("button", { name: /^1번 문항 본문/ }), {
      altKey: true,
      key: "ArrowDown",
    });
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    await screen.findByRole("region", { name: "실제 출력 연결" });
    expect(vi.mocked(adapter.prepareOutput!).mock.lastCall![0]).toEqual([
      questions[1],
      questions[0],
      questions[2],
    ]);
    expect(vi.mocked(adapter.prepareOutput!).mock.lastCall![0][0]).toBe(
      questions[1],
    );
    fireEvent.click(screen.getByRole("button", { name: "검토로 돌아가기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("b,a,c");
  });

  it("sorts all pages by confirmed curriculum order and returns both lists to the first page", async () => {
    const sheet: Item[] = Array.from({ length: 8 }, (_, index) => ({
      id: `q${8 - index}`,
      scope: `u${8 - index}`,
      difficulty: "기본",
    }));
    const adapter = source();
    const baseInfo = adapter.info;
    adapter.info = (item) => ({
      ...baseInfo(item),
      scopeOrder: Number(item.scope.slice(1)),
    });
    render(
      <Harness
        adapter={adapter}
        initial={sheet}
        initialStep="review"
        reviewSorting
      />,
    );
    fireEvent.click(
      within(
        screen.getByRole("navigation", { name: "순서표 쪽 이동" }),
      ).getByRole("button", { name: "다음" }),
    );
    expect(screen.getByText("문항 내용 q1")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("문항 정렬"), {
      target: { value: "scope" },
    });
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent(
      "q1,q2,q3,q4,q5,q6,q7,q8",
    );
    expect(screen.getByText("문항 내용 q1")).toBeInTheDocument();
    expect(screen.queryByText("문항 내용 q8")).toBeNull();
    expect(
      within(
        screen.getByRole("navigation", { name: "순서표 쪽 이동" }),
      ).getByRole("button", { name: "이전" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent(
      "q8,q7,q6,q5,q4,q3,q2,q1",
    );
  });

  it("keeps unknown unit ordering and unchanged lists out of undo history", () => {
    render(
      <Harness
        adapter={source()}
        initial={questions}
        initialStep="review"
        reviewSorting
      />,
    );
    const undo = screen.getByRole("button", { name: "↶ 되돌리기" });
    fireEvent.change(screen.getByLabelText("문항 정렬"), {
      target: { value: "scope" },
    });
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    expect(
      screen.getByText("단원 정보를 확인한 뒤 정렬해 주세요."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    expect(undo).toBeDisabled();
    fireEvent.change(screen.getByLabelText("문항 정렬"), {
      target: { value: "difficulty-asc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,c,b");
    fireEvent.click(undo);
    expect(undo).toBeDisabled();
  });

  it("keeps the controls opt-in and disables sorting with only one question", () => {
    const view = render(
      <Harness adapter={source()} initial={questions} initialStep="review" />,
    );
    expect(screen.queryByLabelText("문항 정렬")).toBeNull();
    view.unmount();
    render(
      <Harness
        adapter={source()}
        initial={[questions[0]]}
        initialStep="review"
        reviewSorting
      />,
    );
    expect(screen.getByLabelText("문항 정렬")).toBeDisabled();
    expect(screen.getByRole("button", { name: "정렬" })).toBeDisabled();
  });

  it("does not announce a rejected sort or add it to undo history", () => {
    const adapter = source({
      info: (item) => ({
        id: item.id,
        questionId: "same-question",
        scopeId: item.scope,
        scopeLabel: "범위",
        difficulty: item.difficulty,
      }),
    });
    render(
      <Harness
        adapter={adapter}
        initial={questions}
        initialStep="review"
        reviewSorting
      />,
    );
    fireEvent.change(screen.getByLabelText("문항 정렬"), {
      target: { value: "difficulty-desc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "정렬" }));
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    expect(
      screen.getByText(
        "같은 문항의 형식이 함께 있습니다. 유지할 표현을 먼저 선택해 주세요.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/정렬했습니다|현재 문항은 이미/)).toBeNull();
    expect(screen.getByRole("button", { name: "↶ 되돌리기" })).toBeDisabled();
  });

  it("clears the current-order notice after a later manual move", () => {
    render(
      <Harness
        adapter={source()}
        initial={questions}
        initialStep="review"
        reviewSorting
      />,
    );
    const apply = screen.getByRole("button", { name: "정렬" });
    fireEvent.click(apply);
    fireEvent.click(apply);
    expect(
      screen.getByText("현재 문항은 이미 난이도 낮은 순입니다."),
    ).toBeInTheDocument();
    fireEvent.keyDown(
      within(screen.getByRole("region", { name: "문항 순서표" })).getByRole(
        "button",
        { name: /^2번 문항 본문/ },
      ),
      { altKey: true, key: "ArrowDown" },
    );
    expect(screen.getByLabelText("문항 순서")).toHaveTextContent("a,b,c");
    expect(
      screen.queryByText("현재 문항은 이미 난이도 낮은 순입니다."),
    ).toBeNull();
  });
});
