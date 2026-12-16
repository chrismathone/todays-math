import {
  cleanup,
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
import reviewStyles from "@/components/textbook/QuickCreateReview.module.css";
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
import { box, dropMark, pointer } from "../helpers/reorderPointer";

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
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "끝 범위 고르기" }),
    ).toBeEnabled(),
  );
  fireEvent.click(screen.getByRole("button", { name: "끝 범위 고르기" }));
  fireEvent.click(screen.getByRole("radio", { name: /정수와 유리수/ }));
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  for (const name of switches)
    fireEvent.click(screen.getByRole("switch", { name: new RegExp(name) }));
  fireEvent.click(screen.getByRole("button", { name: "다음 — 구성 확인" }));
  await screen.findByRole("button", { name: "초안 담기" });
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
/**
 * jsdom 에는 배치가 없다 — 카드를 한 줄에 110px 마다 폭 100 · 높이 140 으로 놓는다(카드 i 는 x 110i ~ 110i+100).
 * 끌기는 순서 바꾸기 공용 끌기(`useReorder`) — 포인터 이벤트, 카드의 왼쪽 · 오른쪽 반으로 앞 · 뒤.
 */
function layout() {
  const figures = [...grid().querySelectorAll("figure")];
  box(grid(), 0, 0, figures.length * 110, 400);
  figures.forEach((item, index) =>
    box(item, index * 110, 0, index * 110 + 100, 140),
  );
  return (name: string) =>
    figures.findIndex((item) =>
      item.querySelector("figcaption")!.textContent!.startsWith(name),
    );
}
const left = (index: number) => index * 110 + 20;
const right = (index: number) => index * 110 + 80;
async function start(client: ReturnType<typeof api>) {
  fireEvent.click(screen.getByRole("button", { name: "초안 담기" }));
  await waitFor(() => expect(client.create).toHaveBeenCalled());
  return client.create.mock.calls.at(-1)![0];
}

describe("구성 확인", () => {
  it("shows the steps, the range, the format, the cast and the book's groups, first lesson only", async () => {
    // 형태는 1단계에서 고른다(H1) — 고르기 칸을 먼저 본다
    render(<AutoCreatePanel api={api()} onCreated={async () => {}} />);
    const formats = await screen.findByRole("radiogroup", { name: "형태" });
    expect(
      within(formats).getByRole("radio", { name: "대화형" }),
    ).toHaveAttribute("aria-checked", "true");
    // TEXTBOOK_CONCEPT_FORMATS_OPEN 을 켰다(2026-12-13) — 세 형태 모두 고를 수 있다.
    expect(
      within(formats).getByRole("radio", { name: "강의형" }),
    ).toBeEnabled();
    expect(
      within(formats).getByRole("radio", { name: "개념서형" }),
    ).toBeEnabled();
    cleanup();
    await open();
    const steps = screen.getByRole("list", { name: "교재 만들기 단계" });
    expect(
      within(steps)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["✓범위와 구성 · 끝", "2구성 확인", "3세부 편집"]);
    expect(within(steps).getByText("구성 확인").closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
    // 요약은 아래 바 한 줄에만 있다
    expect(
      screen.getByRole("group", { name: "교재 만들기 진행" }),
    ).toHaveTextContent("중2 1학기 · 소단원 3개 · 표준 · 대화형");
    expect(
      screen.queryByRole("radiogroup", { name: "형태" }),
    ).not.toBeInTheDocument();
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
    // 원장님 2026-12-08: 손잡이(⠿ · ≡) 없이 카드째 끈다 — 브라우저 끌기가 아니라 공용 끌기의 판.
    expect(card("유형·실전 문제")).not.toHaveAttribute("draggable");
    expect(card("유형·실전 문제")).toHaveAttribute("data-reorder-handle");
    expect(grid().querySelectorAll("[data-reorder-handle]")).toHaveLength(
      grid().querySelectorAll("figure button").length,
    );
    expect(grid().textContent).not.toMatch(/[⠿≡]/);
    expect(
      [...grid().querySelectorAll("figure")].every(
        (el) =>
          !el.hasAttribute("data-wide") &&
          el
            .querySelector("figcaption > span")
            ?.classList.contains(reviewStyles.caption),
      ),
    ).toBe(true);
    expect(figure("개념 설명")).toHaveAttribute(
      "title",
      "개념 설명 · 대화형 ×5",
    );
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

  it("첫 소단원에서 게시 강의의 일감이 다르면 한 번 알리고 초안 담기는 계속 허용한다", async () => {
    const client = api();
    const warning =
      "«소수와 거듭제곱» 게시 강의의 일감이 확인 문제 원천과 달라 담지 않았습니다.";
    client.preview.mockResolvedValueOnce({ ...preview, warnings: [warning] });
    await open(client);
    const aside = screen.getByRole("complementary", { name: "선택한 쪽" });
    await within(aside).findByText("dialogue 원고");
    expect(within(aside).getByRole("status")).toHaveTextContent(warning);
    expect(screen.getAllByText(warning)).toHaveLength(1);
    expect(screen.getByRole("button", { name: "초안 담기" })).toBeEnabled();
    fireEvent.click(card("유형·실전 문제"));
    fireEvent.click(screen.getByRole("button", { name: "앞으로" }));
    await waitFor(() =>
      expect(screen.queryByText(warning)).not.toBeInTheDocument(),
    );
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
      within(aside).getByText(/쪽 나눔은 PDF를 만들 때 정해집니다/),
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
    // Alt+← · → on the card itself does the same (the shared keyboard of the reorder hook).
    fireEvent.keyDown(card("유형·실전 문제"), {
      key: "ArrowRight",
      altKey: true,
    });
    expect(captions("1단원 · 소인수분해").slice(6, 8)).toEqual([
      "대표예제와 풀이 ×1",
      "유형·실전 문제 ×1",
    ]);
    fireEvent.keyDown(card("유형·실전 문제"), {
      key: "ArrowLeft",
      altKey: true,
    });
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

  it("drags the card itself with the shared drop bar and a faded card, never into another group", async () => {
    const client = await open();
    const at = layout();
    const practice = card("유형·실전 문제");
    pointer("pointerDown", practice, left(at("유형·실전 문제")), 50);
    pointer("pointerMove", practice, left(at("개념 설명")), 50);
    expect(figure("유형·실전 문제")).toHaveAttribute("data-reorder-dragging");
    expect(dropMark()).toHaveAttribute("data-reorder-drop", "before");
    expect(dropMark()).toHaveAttribute(
      "data-reorder-target",
      String(at("개념 설명")),
    );
    // Another group, or ahead of the fixed unit intro, takes no drop.
    pointer("pointerMove", practice, right(at("학습 안내")), 50);
    expect(dropMark()).toBeNull();
    pointer("pointerMove", practice, left(at("단원 도입")), 50);
    expect(dropMark()).toBeNull();
    pointer("pointerMove", practice, left(at("개념 설명")), 50);
    pointer("pointerUp", practice, left(at("개념 설명")), 50);
    expect(figure("유형·실전 문제")).not.toHaveAttribute(
      "data-reorder-dragging",
    );
    expect(dropMark()).toBeNull();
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
    const at = layout();
    const check = card("대화 읽기 확인");
    pointer("pointerDown", check, left(at("대화 읽기 확인")), 50);
    pointer("pointerMove", check, left(at("개념 설명")), 50);
    expect(dropMark()).toBeNull();
    expect(screen.getByText(rule.reason)).toBeVisible();
    pointer("pointerUp", check, left(at("개념 설명")), 50);
    expect(captions("1단원 · 소인수분해")[1]).toBe("개념 설명 · 대화형 ×5");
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

  it("returns to the range keeping the order and colours; a card is taken out only in step 1", async () => {
    const client = await open();
    fireEvent.click(card("유형·실전 문제"));
    fireEvent.click(screen.getByRole("button", { name: "앞으로" }));
    fireEvent.click(screen.getByRole("button", { name: /흑백 인쇄/ }));
    expect(
      screen.queryByRole("button", { name: "이 구성 빼기" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "이전" }));
    fireEvent.click(screen.getByRole("switch", { name: /개념 학습/ }));
    fireEvent.click(screen.getByRole("button", { name: "다음 — 구성 확인" }));
    await screen.findByRole("button", { name: "초안 담기" });
    expect(screen.getByRole("button", { name: /흑백 인쇄/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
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
