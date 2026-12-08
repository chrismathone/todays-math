import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

const html = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock("@/lib/textbook/quickCreatePreviewHtml", () => ({
  quickCreatePreviewHtml: (...args: unknown[]) => {
    html.calls.push(args);
    return `<main class="tb-measure" data-component="${String(args[1])}">${String(args[1])} 원고</main>`;
  },
}));
import { AutoCreatePanel } from "@/components/textbook/AutoCreatePanel";
import type {
  QuickCreateApi,
  QuickCreatePreview,
} from "@/lib/textbook/quickCreateClient";
import {
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  type QuickCreateCatalog,
  type QuickCreateResult,
} from "@/contracts/textbookQuickCreate.contract";
import {
  QUICK_CREATE_ORDER_RULES,
  TEXTBOOK_THEME_PRESETS,
} from "@/contracts/textbookQuickCreateLayout.contract";
import { estimateQuickCreatePages } from "@/lib/textbook/quickCreateEstimate";

/**
 * 교재 만들기 «2 구성 확인»(원장님 확정 2026-12-08 E안).
 */
const ids = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
  "33333333-3333-4333-8333-333333333333",
];
const catalog: QuickCreateCatalog = {
  units: [
    ["1. 소인수분해", "소수와 거듭제곱"],
    ["1. 소인수분해", "소인수분해"],
    ["2. 정수와 유리수", "정수와 유리수"],
  ].map(([chapter, section], index) => ({
    id: ids[index]!,
    label: `${chapter} · ${section}`,
    chapter: chapter!,
    section: section!,
    problemCount: 12,
    conceptCount: 3,
  })),
};
const result = { book: { id: "b" } } as unknown as QuickCreateResult;
const preview = {
  lesson: { unitTitle: "1. 소인수분해", sectionTitle: "소수와 거듭제곱" },
  conceptFormatReady: true,
  warnings: [],
} as unknown as QuickCreatePreview;
function api(): QuickCreateApi & {
  create: ReturnType<typeof vi.fn>;
  preview: ReturnType<typeof vi.fn>;
} {
  return {
    listUnits: vi.fn(async () => catalog),
    create: vi.fn(async () => result),
    preview: vi.fn(async () => preview),
  };
}
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

async function open(client = api(), switches: string[] = []) {
  render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
  await screen.findAllByRole("option", { name: /정수와 유리수/ });
  fireEvent.change(screen.getByRole("combobox", { name: "끝 범위" }), {
    target: { value: ids[2] },
  });
  if (switches.length) {
    fireEvent.click(screen.getByText("교재 구성 선택"));
    for (const name of switches)
      fireEvent.click(screen.getByRole("switch", { name: new RegExp(name) }));
  }
  fireEvent.click(
    screen.getByRole("button", { name: "이 범위로 교재 만들기" }),
  );
  await screen.findByRole("button", { name: "이 구성으로 조판 시작" });
  return client;
}
const grid = () => screen.getByRole("region", { name: "구성 미리보기" });
const card = (name: string) =>
  within(grid()).getByRole("button", { name: `${name} 크게 보기` });
const figure = (name: string) => card(name).closest("figure")!;
const captions = (group: string) =>
  within(within(grid()).getByRole("group", { name: group }))
    .getAllByRole("figure")
    .map((item) => item.querySelector("figcaption")!.textContent);
async function start(client: ReturnType<typeof api>) {
  fireEvent.click(
    screen.getByRole("button", { name: "이 구성으로 조판 시작" }),
  );
  await waitFor(() => expect(client.create).toHaveBeenCalled());
  return client.create.mock.calls.at(-1)![0];
}

describe("구성 확인", () => {
  it("shows the steps, the range, the format, the cast and the book's groups, first lesson only", async () => {
    await open();
    const steps = screen.getByRole("list", { name: "교재 만들기 단계" });
    expect(
      within(steps)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["1범위와 구성 · 끝", "2구성 확인", "3조판"]);
    expect(within(steps).getByText("구성 확인").closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(
      screen.getByText("중2 1학기 · 소수와 거듭제곱 ~ 정수와 유리수"),
    ).toBeVisible();
    expect(screen.getByText("표준 · 소단원 3개")).toBeVisible();
    const formats = screen.getByRole("radiogroup", { name: "형태" });
    expect(
      within(formats).getByRole("radio", { name: "대화형" }),
    ).toHaveAttribute("aria-checked", "true");
    // TEXTBOOK_CONCEPT_FORMATS_OPEN is closed until the formats lane is merged.
    expect(
      within(formats).getByRole("radio", { name: "강의형" }),
    ).toBeDisabled();
    expect(
      within(formats).getByRole("radio", { name: "개념서형" }),
    ).toBeDisabled();
    expect(
      screen.getByText("강의형 · 개념서형은 준비 중입니다."),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "등장인물 바꾸기" }),
    ).toBeVisible();

    expect(
      within(grid())
        .getAllByRole("group")
        .map((group) => group.getAttribute("aria-label")),
    ).toEqual(["책 앞", "1단원 · 소인수분해", "…"]);
    expect(captions("책 앞")).toEqual([
      "표지 ×1고정",
      "목차 ×1고정",
      "학습 안내 ×1",
    ]);
    expect(captions("1단원 · 소인수분해")).toEqual([
      "단원 도입 ×2단원 처음 · 고정",
      "개념 설명 · 대화형 ×5",
      "개념 정리 ×2",
      "개념 학습 ×1",
      "빈칸 개념 암기 ×1",
      "책 없이 답 쓰기 ×3",
      "대표예제와 풀이 ×1",
      "유형·실전 문제 ×1",
      " ",
    ]);
    expect(
      within(grid()).getByText("소단원 1개 더 — 같은 차례로"),
    ).toBeInTheDocument();
    expect(
      within(grid()).getByText(
        "2단원 · 정수와 유리수 — 소단원 1개, 같은 차례로",
      ),
    ).toBeInTheDocument();
    // D-30: fixed cards are not controls; movable ones are dragged directly, without a handle.
    for (const fixed of ["표지", "목차", "단원 도입"])
      expect(
        within(grid()).queryByRole("button", { name: `${fixed} 크게 보기` }),
      ).toBeNull();
    expect(card("유형·실전 문제")).toHaveAttribute("draggable", "true");
    expect(grid().textContent).not.toContain("⠿");
    const estimate = estimateQuickCreatePages({
      components: RECOMMENDED_QUICK_CREATE_COMPONENTS,
      lessons: 3,
      units: 2,
      problemCount: 8,
    });
    expect(screen.getByText(`대략 ${estimate.total}쪽`)).toBeVisible();
  });

  it("draws the concept card in the shape of the chosen format", async () => {
    const { render: draw } = await import("@testing-library/react");
    const { QuickCreateMiniPage } =
      await import("@/components/textbook/QuickCreateMiniPage");
    const shape = (format?: "dialogue" | "lecture" | "book") => {
      const { container, unmount } = draw(
        <QuickCreateMiniPage component="dialogue" format={format} />,
      );
      const page = container.querySelector("[data-mini]")!;
      const result = {
        format: page.getAttribute("data-format"),
        speakers: page.querySelectorAll("[data-speaker]").length,
        board: page.querySelectorAll("[data-board]").length,
        boxes: page.querySelectorAll("[data-concept-box]").length,
      };
      unmount();
      return result;
    };
    // 대화형: two students and the teacher; 강의형: the teacher alone at the board; 개념서형: no speakers.
    expect(shape()).toEqual({
      format: "dialogue",
      speakers: 4,
      board: 1,
      boxes: 0,
    });
    expect(shape("lecture")).toMatchObject({
      format: "lecture",
      board: 1,
      boxes: 0,
    });
    expect(shape("lecture").speakers).toBeGreaterThan(0);
    expect(shape("book")).toMatchObject({
      format: "book",
      speakers: 0,
      board: 0,
    });
    expect(shape("book").boxes).toBeGreaterThan(0);
  });

  it("draws the chosen card with the product renderer from a read-only first-lesson preview", async () => {
    html.calls.length = 0;
    const client = await open();
    await waitFor(() => expect(client.preview).toHaveBeenCalled());
    const body = client.preview.mock.calls[0]![0];
    expect(body).toMatchObject({
      startUnitId: ids[0],
      endUnitId: ids[2],
      cast: { teacherId: "teacher-f1" },
      componentOrder: expect.objectContaining({ section: expect.any(Array) }),
    });
    expect(body).not.toHaveProperty("conceptFormat");
    const aside = screen.getByRole("complementary", { name: "선택한 쪽" });
    await within(aside).findByText("dialogue 원고");
    expect(within(aside).getByText("개념 설명 · 대화형")).toBeVisible();
    expect(
      within(aside).getByText(/쪽 나눔은 조판할 때 정해집니다/),
    ).toBeVisible();
    fireEvent.click(card("유형·실전 문제"));
    expect(await within(aside).findByText("practice 원고")).toBeVisible();
    expect(card("유형·실전 문제")).toHaveAttribute("aria-pressed", "true");
    // Colours repaint the large view without asking the server again.
    const calls = client.preview.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /바다/ }));
    await waitFor(() =>
      expect(html.calls.at(-1)).toEqual([
        preview,
        "practice",
        TEXTBOOK_THEME_PRESETS.ocean.theme,
      ]),
    );
    expect(client.preview.mock.calls.length).toBe(calls);
  });

  it("moves a card with «앞으로 · 뒤로» inside its group and sends the order for every lesson", async () => {
    const client = await open();
    fireEvent.click(card("유형·실전 문제"));
    fireEvent.click(screen.getByRole("button", { name: "앞으로" }));
    expect(
      screen.getByText(
        "차례를 바꿨습니다. 모든 소단원에 같은 차례로 들어갑니다.",
      ),
    ).toBeVisible();
    expect(captions("1단원 · 소인수분해").slice(6, 8)).toEqual([
      "유형·실전 문제 ×1",
      "대표예제와 풀이 ×1",
    ]);
    // The first card of a group has nothing to step over.
    fireEvent.click(card("학습 안내"));
    expect(screen.getByRole("button", { name: "앞으로" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "뒤로" })).toBeDisabled();
    const body = await start(client);
    const section = body.componentOrder.section as string[];
    expect(section.indexOf("practice")).toBeLessThan(
      section.indexOf("workedExamples"),
    );
    expect(body.componentOrder.front).toEqual([
      "learningGuide",
      "learningPlan",
      "questionLog",
    ]);
  });

  it("drags a card with a blue drop line and a translucent card, never into another group", async () => {
    const client = await open();
    const practice = card("유형·실전 문제");
    fireEvent.pointerDown(practice);
    fireEvent.dragStart(practice, {
      dataTransfer: { setData: vi.fn(), setDragImage: vi.fn() },
    });
    expect(figure("유형·실전 문제")).toHaveAttribute("data-dragging", "true");
    const target = figure("개념 설명");
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({
      left: 100,
      width: 100,
      top: 0,
      height: 140,
      right: 200,
      bottom: 140,
      x: 100,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.dragOver(target, {
      clientX: 110,
      dataTransfer: { dropEffect: "" },
    });
    expect(target).toHaveAttribute("data-drop", "before");
    // Another group takes no drop.
    const guide = figure("학습 안내");
    fireEvent.dragOver(guide, {
      clientX: 10,
      dataTransfer: { dropEffect: "" },
    });
    expect(guide).not.toHaveAttribute("data-drop");
    fireEvent.drop(target, { clientX: 110, dataTransfer: {} });
    expect(figure("유형·실전 문제")).not.toHaveAttribute(
      "data-dragging",
      "true",
    );
    expect(captions("1단원 · 소인수분해")[1]).toBe("유형·실전 문제 ×1");
    const body = await start(client);
    expect((body.componentOrder.section as string[]).slice(0, 2)).toEqual([
      "practice",
      "dialogue",
    ]);
  });

  it("blocks only the dependent pair and says why", async () => {
    const client = await open(api(), ["대화 읽기 확인"]);
    const rule = QUICK_CREATE_ORDER_RULES[0];
    const check = card("대화 읽기 확인");
    fireEvent.dragStart(check, {
      dataTransfer: { setData: vi.fn(), setDragImage: vi.fn() },
    });
    const dialogue = figure("개념 설명");
    vi.spyOn(dialogue, "getBoundingClientRect").mockReturnValue({
      left: 100,
      width: 100,
      top: 0,
      height: 140,
      right: 200,
      bottom: 140,
      x: 100,
      y: 0,
      toJSON: () => ({}),
    });
    fireEvent.dragOver(dialogue, {
      clientX: 110,
      dataTransfer: { dropEffect: "" },
    });
    expect(dialogue).not.toHaveAttribute("data-drop");
    expect(screen.getByText(rule.reason)).toBeVisible();
    fireEvent.dragEnd(check);
    // «앞으로» walks back to the dialogue and is refused there, with the same reason.
    fireEvent.click(card("대화 읽기 확인"));
    for (let step = 0; step < 8; step++) {
      const forward = screen.getByRole("button", { name: "앞으로" });
      if (forward.hasAttribute("disabled")) break;
      fireEvent.click(forward);
    }
    const labels = captions("1단원 · 소인수분해").map(
      (text) => text!.split(" ×")[0],
    );
    expect(labels.indexOf("개념 설명 · 대화형")).toBeLessThan(
      labels.indexOf("대화 읽기 확인"),
    );
    expect(labels.indexOf("대화 읽기 확인")).toBe(
      labels.indexOf("개념 설명 · 대화형") + 1,
    );
    expect(screen.getByText(rule.reason)).toBeVisible();
    const body = await start(client);
    const section = body.componentOrder.section as string[];
    expect(section.indexOf("dialogue")).toBeLessThan(
      section.indexOf("dialogueCheck"),
    );
  });

  it("picks colours by preset or slot, refusing a colour the text cannot be read on", async () => {
    const client = await open();
    fireEvent.click(screen.getByRole("button", { name: /노을/ }));
    expect(screen.getByRole("button", { name: /노을/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "칸마다 고르기" }));
    const board = screen.getByLabelText("칠판");
    fireEvent.change(board, { target: { value: "#f0f0f0" } });
    expect(screen.getByRole("alert")).toHaveTextContent(
      /분필 글자와의 대비가 \d\.\d:1이라 고를 수 없습니다\. 4\.5:1 이상인 색을 고르세요\./,
    );
    expect(board).toHaveValue(TEXTBOOK_THEME_PRESETS.sunset.theme.board);
    fireEvent.change(screen.getByLabelText("개념 상자"), {
      target: { value: "#fff8e8" },
    });
    expect(screen.queryByRole("alert")).toBeNull();
    // The cards follow at once.
    const root = grid().closest("[style*='--qc-concept']") as HTMLElement;
    expect(root.style.getPropertyValue("--qc-concept")).toBe("#fff8e8");
    expect(screen.getByRole("button", { name: /노을/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    const body = await start(client);
    expect(body.theme).toEqual({
      ...TEXTBOOK_THEME_PRESETS.sunset.theme,
      conceptBox: "#fff8e8",
    });
  });

  it("returns to the range keeping the order and colours, and takes a card out", async () => {
    const client = await open();
    fireEvent.click(card("유형·실전 문제"));
    fireEvent.click(screen.getByRole("button", { name: "앞으로" }));
    fireEvent.click(screen.getByRole("button", { name: /흑백 인쇄/ }));
    fireEvent.click(screen.getByRole("button", { name: "범위로 돌아가기" }));
    expect(
      screen.getByRole("button", { name: "이 범위로 교재 만들기" }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "이 범위로 교재 만들기" }),
    );
    await screen.findByRole("button", { name: "이 구성으로 조판 시작" });
    expect(screen.getByRole("button", { name: /흑백 인쇄/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(card("개념 학습"));
    fireEvent.click(screen.getByRole("button", { name: "이 구성 빼기" }));
    expect(
      within(grid()).queryByRole("button", { name: "개념 학습 크게 보기" }),
    ).toBeNull();
    const body = await start(client);
    expect(body.components.conceptStudy).toBe(false);
    expect(body.theme).toEqual(TEXTBOOK_THEME_PRESETS.mono.theme);
    const section = body.componentOrder.section as string[];
    expect(section.indexOf("practice")).toBeLessThan(
      section.indexOf("workedExamples"),
    );
  });
});
