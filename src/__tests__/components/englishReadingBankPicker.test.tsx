/**
 * 과제 내기의 «문항 고르기» — 지문 문항 은행에서 지문을 찾아 문항을 담고 과제로 낸다. 원천은 서버 없는 시연의 것이고 글은 은행의
 * 표본이다(`bankFixture.json` 열 편 · 스물두 문항).
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  READING_DEV_ITEMS,
  searchReadingDevItems,
} from "@/app/dev/english-reading/bankItems";
import ITEM_FIXTURE from "@/app/dev/english-reading/bankItemFixture.json";
import { READING_DEV_UNITS } from "@/app/dev/english-reading/bankUnits";
import { createLocalReadingTaskSource } from "@/app/dev/english-reading-teacher/localSource";
import { createHttpReadingTaskSource } from "@/components/english/reading-task/httpSource";
import { ReadingTaskTeacher } from "@/components/english/reading-task/ReadingTaskTeacher";
import {
  ReadingRequestError,
  type ReadingTaskSource,
} from "@/components/english/reading-task/source";
import {
  englishItemPageSchema,
  englishItemPaths,
} from "@/contracts/englishItem.contract";
import { readingUnitItemDrafts } from "@/lib/english/reading-bank/itemDrafts";

import { installDialogShim } from "./EnglishStudio.harness";

const TODAY = "2026-12-23";
const unitOf = (name: string) =>
  READING_DEV_UNITS.find(({ unit }) => unit.slot.id === name)!;
/** 여섯 문항에서 골라 내는 지문 · 늘 같이 내는 지문 · 한 문항짜리 둘 */
const BRIDGE = unitOf("고1-5-37");
const GRANDMA = unitOf("고1-5-36");
const CHART = unitOf("고1-5-15");
const NOTEBOOK = unitOf("고1-5-07");
/** 같은 공책 글로 코드가 만든 어법 문항 */
const NOTEBOOK_GRAMMAR = unitOf("고1-5-07-grammar");
/** 줄의 이름 — 같은 글의 두 지문은 유형으로 가린다 */
const named = (unit: typeof BRIDGE) =>
  `${unit.unit.title}(${READING_DEV_ITEMS.filter(
    ({ ref }) => ref.setId === unit.id,
  )
    .map(({ type }) => type)
    .join(" · ")})`;
const ref = (unit: typeof BRIDGE, q: number) => ({
  store: "reading_unit",
  setId: unit.id,
  version: 1,
  itemId: `q${q}`,
});

let complaints: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  installDialogShim();
  complaints = vi.spyOn(console, "error");
});
afterEach(() => {
  cleanup();
  // React 의 경고도 결함이다 — 문항의 정답 칸 이름이 `key` 라 통째로 펼치면 목록 열쇠로 읽힌다
  const said = complaints.mock.calls.map(([first]: unknown[]) =>
    String(first).slice(0, 200),
  );
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  expect(said).toEqual([]);
});

async function openForm(patch: Partial<ReadingTaskSource> = {}) {
  const local = createLocalReadingTaskSource(TODAY);
  const create = vi.fn(local.create);
  render(<ReadingTaskTeacher source={{ ...local, create, ...patch }} />);
  fireEvent.click(await screen.findByRole("button", { name: "과제 내기" }));
  await screen.findByRole("button", { name: "문항 고르기" });
  return { create };
}
const click = (name: string | RegExp, within_ = screen as unknown as Queries) =>
  fireEvent.click(within_.getByRole("button", { name }));
type Queries = ReturnType<typeof within>;
const dialog = () =>
  within(screen.getByRole("dialog", { name: "문항 고르기" }));
const list = () => within(dialog().getByRole("list", { name: "은행 지문" }));
const facets = () => within(dialog().getByRole("search"));
const panel = () => within(dialog().getByRole("region", { name: "고른 지문" }));
async function openPicker() {
  click("문항 고르기");
  await waitFor(() =>
    expect(list().getAllByRole("listitem").length).toBeGreaterThan(0),
  );
}
const show = async (unit: typeof BRIDGE) => {
  fireEvent.click(list().getByRole("button", { name: `${named(unit)} 보기` }));
  await waitFor(() =>
    expect(
      panel().getByRole("heading", { name: unit.unit.title }),
    ).toBeVisible(),
  );
};
const question = (name: RegExp) => panel().getByRole("checkbox", { name });
function pickClass(name: string) {
  click("대상 고르기");
  const target = screen.getByRole("dialog", { name: "대상 고르기" });
  fireEvent.click(
    within(target).getByRole("button", { name: new RegExp(name) }),
  );
  fireEvent.click(within(target).getByRole("button", { name: "적용" }));
}

describe("문항 고르기 — 찾기", () => {
  it("지문마다 한 줄이고, 유형을 고르면 그 문항이 든 지문만 남는다", async () => {
    await openForm();
    await openPicker();
    expect(list().getAllByRole("listitem")).toHaveLength(11);
    expect(dialog().getByText("지문 11편")).toBeVisible();
    const row = list()
      .getByRole("button", { name: `${named(BRIDGE)} 보기` })
      .closest("li")!;
    expect(row).toHaveTextContent(/주제 · 어법 · 어휘/);
    expect(row).toHaveTextContent("6문항");
    fireEvent.click(facets().getByRole("checkbox", { name: /^어법/ }));
    await waitFor(() =>
      expect(list().getAllByRole("listitem")).toHaveLength(3),
    );
    // 여섯 문항 가운데 하나만 맞는다
    expect(
      list()
        .getByRole("button", { name: `${named(BRIDGE)} 보기` })
        .closest("li")!,
    ).toHaveTextContent("1 / 6문항");
  });

  it("거르기의 개수를 보고 고른다 — 이 은행에 없는 유형은 고를 수 없다", async () => {
    await openForm();
    await openPicker();
    expect(facets().getByRole("checkbox", { name: /^도표/ })).toBeEnabled();
    expect(facets().getByRole("checkbox", { name: /^심경/ })).toBeDisabled();
    fireEvent.click(
      facets().getByRole("checkbox", { name: "과제로 낸 적 없는 것만" }),
    );
    await waitFor(() =>
      expect(list().getAllByRole("listitem")).toHaveLength(10),
    );
    expect(
      list().queryByRole("button", { name: `${named(CHART)} 보기` }),
    ).toBeNull();
  });

  it("찾는 것이 없거나 못 읽으면 까닭이 선다", async () => {
    await openForm({
      items: async () => {
        throw new ReadingRequestError(
          "저장소 준비 중입니다.",
          503,
          "UNAVAILABLE",
        );
      },
    });
    click("문항 고르기");
    expect(await dialog().findByRole("alert")).toHaveTextContent(
      "저장소 준비 중입니다.",
    );
    expect(dialog().getByRole("button", { name: "다시 읽기" })).toBeVisible();
  });
});

describe("문항 고르기 — 담기", () => {
  it("줄의 [담기]는 지금 조건에 맞는 문항만 담고, 다시 누르면 뺀다", async () => {
    await openForm();
    await openPicker();
    fireEvent.click(facets().getByRole("checkbox", { name: /^어법/ }));
    await waitFor(() =>
      expect(list().getAllByRole("listitem")).toHaveLength(3),
    );
    click(`${named(BRIDGE)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 1개 · 지문 1편/)).toBeVisible(),
    );
    await show(BRIDGE);
    expect(question(/^어법/)).toBeChecked();
    expect(question(/^주제/)).not.toBeChecked();
    click(`${named(BRIDGE)} 빼기`, list());
    expect(dialog().getByText(/담은 문항 0개/)).toBeVisible();
    expect(question(/^어법/)).not.toBeChecked();
  });

  it("문항을 고르면 글에 그 문항의 표시만 남는다 — 정답과 해설이 같이 보인다", async () => {
    await openForm();
    await openPicker();
    await show(BRIDGE);
    const passage = () => panel().getByRole("article", { name: "지문" });
    // 아직 안 골랐으면 이 지문의 표시가 다 보인다
    expect(passage().querySelectorAll("u").length).toBeGreaterThan(5);
    fireEvent.click(question(/^어법/));
    expect(passage().querySelectorAll("u")).toHaveLength(5);
    expect(passage()).toHaveTextContent("①");
    expect(passage().textContent).not.toMatch(/<\/?u>|_{5}/);
    const card = question(/^어법/).closest("li")!;
    expect(card).toHaveTextContent(/정답 [①-⑤]/);
    const { explanation } = BRIDGE.unit.draft.questions.find(
      ({ q }) => q === 2,
    )!;
    expect(card).toHaveTextContent(explanation.slice(0, 20));
  });

  it("늘 같이 내는 지문은 하나를 눌러도 모두 담기고, 그렇다고 알린다", async () => {
    await openForm();
    await openPicker();
    await show(GRANDMA);
    expect(panel().getByText(/문항 3개는 늘 같이 냅니다/)).toBeVisible();
    const boxes = panel().getAllByRole("checkbox");
    fireEvent.click(boxes[1]!);
    for (const box of boxes) expect(box).toBeChecked();
    fireEvent.click(boxes[2]!);
    for (const box of boxes) expect(box).not.toBeChecked();
    // 유형을 걸러 하나만 맞아도 줄의 [담기]는 다 담는다
    fireEvent.click(facets().getByRole("checkbox", { name: /^글의 순서/ }));
    await waitFor(() =>
      expect(list().getAllByRole("listitem")).toHaveLength(2),
    );
    click(`${named(GRANDMA)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 3개 · 지문 1편/)).toBeVisible(),
    );
  });

  it("같은 글로 만든 다른 지문은 같이 담지 못한다 — 서로 답을 보여 준다", async () => {
    await openForm();
    await openPicker();
    click(`${named(NOTEBOOK)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 1개/)).toBeVisible(),
    );
    click(`${named(NOTEBOOK_GRAMMAR)} 1문항 담기`, list());
    expect(
      await dialog().findByText(/같은 글로 만든 문항이 이미 담겨 있습니다/),
    ).toBeVisible();
    expect(dialog().getByText(/담은 문항 1개 · 지문 1편/)).toBeVisible();
  });

  it("[담기]가 문항을 읽는 사이에 고른 것도 남는다", async () => {
    const local = createLocalReadingTaskSource(TODAY);
    let release = () => {};
    await openForm({
      items: async (query, signal) => {
        // 줄의 [담기]만 붙잡아 둔다 — 도표 지문의 문항
        if (query.setId === CHART.id && query.view === "items")
          await new Promise<void>((done) => (release = done));
        return local.items(query, signal);
      },
    });
    await openPicker();
    await show(BRIDGE);
    click(`${named(CHART)} 1문항 담기`, list());
    fireEvent.click(question(/^어법/));
    expect(dialog().getByText(/담은 문항 1개/)).toBeVisible();
    release();
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 2개 · 지문 2편/)).toBeVisible(),
    );
    expect(question(/^어법/)).toBeChecked();
  });

  it("[취소]는 담은 것을 버리고, 다시 열면 적용해 둔 것이 그대로다", async () => {
    await openForm();
    await openPicker();
    click(`${named(CHART)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 1개/)).toBeVisible(),
    );
    click("취소", dialog());
    expect(screen.queryByRole("list", { name: "고른 은행 문항" })).toBeNull();
    await openPicker();
    expect(dialog().getByText(/담은 문항 0개/)).toBeVisible();
    click(`${named(CHART)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 1개/)).toBeVisible(),
    );
    click("적용", dialog());
    await openPicker();
    expect(dialog().getByText(/담은 문항 1개/)).toBeVisible();
  });
});

describe("은행 문항으로 과제 내기", () => {
  /** 어법 · 어형 바꾸기 → 도표 */
  async function pickThree() {
    await openPicker();
    await show(BRIDGE);
    fireEvent.click(question(/^어형 바꾸기/));
    fireEvent.click(question(/^어법/));
    click(`${named(CHART)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 3개 · 지문 2편/)).toBeVisible(),
    );
    click("적용", dialog());
  }

  it("담은 차례로 내고, 제목을 비우면 글의 내용이 드러나지 않는 제목이 된다", async () => {
    const { create } = await openForm();
    await pickThree();
    const chosen = screen.getByRole("list", { name: "고른 은행 문항" });
    expect(
      within(chosen)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringMatching(/다리.*어법 · 어형 바꾸기/),
      expect.stringMatching(/수영장.*도표/),
    ]);
    expect(screen.getByLabelText("제목")).toHaveAttribute(
      "placeholder",
      "지문 문항 3개",
    );
    pickClass("중2 화목반");
    click("과제 내기");
    expect(
      await screen.findByText("과제를 냈습니다. 학생 4명 · 3문항."),
    ).toBeVisible();
    expect(create.mock.calls[0]![0]).toMatchObject({
      title: "지문 문항 3개",
      setIds: [],
      items: [ref(BRIDGE, 2), ref(BRIDGE, 6), ref(CHART, 1)],
    });
  });

  it("지문을 빼면 그 문항들이 빠진다", async () => {
    await openForm();
    await pickThree();
    click(`${BRIDGE.unit.title} 빼기`);
    expect(
      within(screen.getByRole("list", { name: "고른 은행 문항" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(1);
    expect(screen.getByLabelText("제목")).toHaveAttribute(
      "placeholder",
      "지문 문항 1개",
    );
  });

  it("은행 문항이 있으면 «종이로 풀고 답만 넣기»를 쓸 수 없고, 빼면 고른 값이 되살아난다", async () => {
    const { create } = await openForm();
    const paper = () =>
      screen.getByRole("switch", { name: /종이로 풀고 답만 넣기/ });
    fireEvent.click(paper());
    expect(paper()).toBeChecked();
    await openPicker();
    click(`${named(CHART)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 1개/)).toBeVisible(),
    );
    click("적용", dialog());
    expect(paper()).toBeDisabled();
    expect(paper()).not.toBeChecked();
    expect(
      screen.getByText(/은행 문항이 든 과제는 화면에서 풉니다/),
    ).toBeVisible();
    // 빼면 고른 값 그대로 — 다시 담고 낸다
    click(`${CHART.unit.title} 빼기`);
    expect(paper()).toBeEnabled();
    expect(paper()).toBeChecked();
    await openPicker();
    click(`${named(CHART)} 1문항 담기`, list());
    await waitFor(() =>
      expect(dialog().getByText(/담은 문항 1개/)).toBeVisible(),
    );
    click("적용", dialog());
    pickClass("중2 화목반");
    click("과제 내기");
    await screen.findByText(/과제를 냈습니다/);
    expect(create.mock.calls[0]![0].rules).toMatchObject({ answerOnly: false });
  });

  it("고른 뒤에 바뀐 지문이면 어느 것인지 알리고 담은 것에서 뺀다", async () => {
    await openForm({
      create: async () => {
        throw new ReadingRequestError(
          "고른 뒤에 바뀐 지문이 있습니다. 문항을 다시 골라 주세요.",
          409,
          "ITEM_CHANGED",
          [
            {
              set: 0,
              question: null,
              message: "고른 뒤에 지문이 고쳐졌습니다.",
            },
          ],
        );
      },
    });
    await pickThree();
    pickClass("중2 화목반");
    click("과제 내기");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("문항을 다시 골라 주세요");
    expect(alert).toHaveTextContent(
      `${BRIDGE.unit.title} — 고른 뒤에 지문이 고쳐졌습니다. 담은 것에서 뺐습니다.`,
    );
    const chosen = screen.getByRole("list", { name: "고른 은행 문항" });
    expect(within(chosen).getAllByRole("listitem")).toHaveLength(1);
    expect(chosen).toHaveTextContent("수영장");
  });

  it("세트와 같이 내면 세트가 앞이고, 바뀐 지문의 자리를 세트 뒤부터 센다", async () => {
    await openForm({
      create: async () => {
        throw new ReadingRequestError(
          "다시 골라 주세요.",
          409,
          "ITEM_CHANGED",
          [
            {
              set: 2,
              question: null,
              message: "고른 뒤에 지문이 고쳐졌습니다.",
            },
          ],
        );
      },
    });
    click("세트 고르기");
    const sets = await screen.findByRole("dialog", { name: "세트 고르기" });
    fireEvent.click(
      await within(sets).findByRole("checkbox", { name: /산속의 작은 개구리/ }),
    );
    fireEvent.click(within(sets).getByRole("button", { name: "적용" }));
    await pickThree();
    // 제목은 세트의 것이 먼저다
    expect(screen.getByLabelText("제목")).toHaveAttribute(
      "placeholder",
      "산속의 작은 개구리",
    );
    pickClass("중2 화목반");
    click("과제 내기");
    // 0 은 세트, 1 은 다리, 2 는 수영장
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${CHART.unit.title} — 고른 뒤에`,
    );
    const chosen = screen.getByRole("list", { name: "고른 은행 문항" });
    expect(within(chosen).getAllByRole("listitem")).toHaveLength(1);
    expect(chosen).toHaveTextContent("다리");
  });
});

describe("원천", () => {
  it("운영 원천은 문항 찾기와 은행 지문의 주소를 부른다", async () => {
    const page = searchReadingDevItems({ skill: "reading", view: "sets" });
    const fetcher = vi.fn<(url: string) => Promise<Response>>(async () =>
      Response.json({ data: page }),
    );
    vi.stubGlobal("fetch", fetcher);
    const http = createHttpReadingTaskSource();
    const query = { skill: "reading", view: "sets" } as const;
    expect(await http.items(query)).toEqual(page);
    await http.bankUnit(BRIDGE.id);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      englishItemPaths.list(query),
      `/api/english/reading/bank/${BRIDGE.id}`,
    ]);
  });

  it("시연의 문항 줄은 제품 함수가 만드는 것과 같고, 찾기의 답은 계약을 지킨다", () => {
    READING_DEV_UNITS.forEach((stored, index) => {
      const drafts = readingUnitItemDrafts(stored).items;
      expect(ITEM_FIXTURE[index]).toEqual(
        drafts.map(
          ({ itemId, number, type, difficulty, theme, prompt, metadata }) => ({
            itemId,
            number,
            type,
            difficulty,
            theme,
            prompt,
            metadata,
          }),
        ),
      );
    });
    expect(READING_DEV_ITEMS).toHaveLength(23);
    for (const view of ["items", "sets"] as const)
      expect(
        englishItemPageSchema.safeParse(
          searchReadingDevItems({ skill: "reading", view }),
        ).success,
      ).toBe(true);
  });
});
