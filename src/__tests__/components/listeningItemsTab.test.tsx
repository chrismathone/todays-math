/**
 * 교사 «듣기 문항»(2026-12-22 · 옛 «회차» 자리) — 찾기 · 담기 · 묶음 · 고른 문항. 서버 없는 원천(`localSource.ts`)으로 돈다.
 * 기대하는 수는 원천에 같은 조건으로 다시 물어 맞춘다(손으로 적은 수를 두지 않는다).
 */
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  englishItemPaths,
  englishPickedItemsSchema,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import { ItemsTab } from "@/components/english/listening/practice-teacher/ItemsTab";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import type { PickedPrefill } from "@/components/english/listening/practice-teacher/HomeworkForm";
import {
  PracticeRequestError,
  createHttpTeacherSource,
  type TeacherPracticeSource,
} from "@/components/english/listening/practice-teacher/source";

const play = vi.fn().mockResolvedValue(undefined);
const pause = vi.fn();
beforeAll(() => {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
    close(this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
  for (const [name, value] of Object.entries({ play, pause, load: vi.fn() }))
    Object.defineProperty(HTMLMediaElement.prototype, name, {
      configurable: true,
      value,
    });
});
beforeEach(() => {
  play.mockClear();
  pause.mockClear();
});
afterEach(() => cleanup());

const voiced = () =>
  createLocalTeacherSource({
    fabricatedAudioUrl: (set) => `/소리/${set.setId}`,
  });
const ask = (source: TeacherPracticeSource, query: Partial<EnglishItemQuery>) =>
  source.items({ skill: "listening", sort: "recent", ...query });

/** 탭 본체만 — 담은 문항으로 과제를 낼 수 있을 때 */
async function open(
  source: TeacherPracticeSource = voiced(),
  over: Partial<Parameters<typeof ItemsTab>[0]> = {},
) {
  const props: Parameters<typeof ItemsTab>[0] = {
    source,
    active: true,
    refresh: 0,
    sets: await source.previewSets(),
    homeworks: [],
    details: new Map(),
    classes: [],
    today: source.today(),
    clearedPicks: 0,
    onUseRound: vi.fn(),
    onUsePicked: vi.fn(),
    onEditMaterial: vi.fn(),
    ...over,
  };
  const view = render(<ItemsTab {...props} />);
  return {
    source,
    props,
    again: (next: Partial<typeof props>) =>
      view.rerender(<ItemsTab {...props} {...next} />),
  };
}
const list = () => screen.findByRole("list", { name: "듣기 문항" });
const lines = async () => within(await list()).getAllByRole("listitem");
const pickIn = (line: HTMLElement) =>
  within(line).getByRole("button", { name: / 담기$/ });
const pickable = async () =>
  (await lines()).filter((line) =>
    within(line).queryByRole("button", { name: / 담기$/ }),
  );
const bar = () => screen.getByRole("region", { name: "담은 문항" });
const detail = () => screen.getByRole("region", { name: "고른 문항" });
const seg = (group: string, button: string) =>
  fireEvent.click(
    within(screen.getByRole("group", { name: group })).getByRole("button", {
      name: button,
    }),
  );
const countText = (n: number, unit = "문항") =>
  `${unit} ${n.toLocaleString("ko-KR")}개`;

describe("듣기 문항 — 찾기", () => {
  it("고르기 전에 개수가 보이고, 고른 조건은 지울 수 있는 칸으로 모인다", async () => {
    const { source } = await open();
    const all = await ask(source, {});
    await screen.findByText(countText(all.total));
    const national = screen.getByRole("checkbox", { name: /^실제 기출/ });
    expect(national.closest("label")).toHaveTextContent(
      all.facets.origins.national!.toLocaleString("ko-KR"),
    );

    fireEvent.click(national);
    const only = await ask(source, { origins: ["national"] });
    await screen.findByText(countText(only.total));
    expect(only.total).toBeLessThan(all.total);
    // 실제 기출에는 난이도가 없다 — 0개인 값은 고를 수 없다
    expect(screen.getByRole("checkbox", { name: /^하\s*0/ })).toBeDisabled();
    // 같은 칸은 «또는»이라 다른 출처는 그대로 고를 수 있다
    expect(
      screen.getByRole("checkbox", { name: /^AI로 만든 것/ }),
    ).toBeEnabled();

    const chips = screen.getByRole("group", { name: "고른 조건" });
    fireEvent.click(
      within(chips).getByRole("button", { name: "실제 기출 조건 지우기" }),
    );
    await screen.findByText(countText(all.total));
    expect(screen.queryByRole("group", { name: "고른 조건" })).toBeNull();
  });

  it("찾는 말은 문항 코드까지 — [모두 지우기]로 처음으로 돌아간다", async () => {
    const { source } = await open();
    const all = await ask(source, {});
    const one = all.items[3]!;
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: one.code },
    });
    await screen.findByText(countText(1));
    expect(await lines()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "모두 지우기" }));
    await screen.findByText(countText(all.total));
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("이어서 읽는다 — 같은 줄이 두 번 서지 않는다", async () => {
    await open();
    const first = await lines();
    fireEvent.click(screen.getByRole("button", { name: "이어서 보기" }));
    await waitFor(async () =>
      expect((await lines()).length).toBe(first.length * 2),
    );
    const keys = (await lines()).map((line) => line.dataset.row);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it.each([
    [
      "표가 아직 없으면(503) 지금 되는 길을 말한다",
      new PracticeRequestError("준비 중", 503, "INTERNAL_ERROR"),
      /아직 쓸 수 없습니다/,
      /«과제 출제»에서 회차로/,
    ],
    [
      "못 읽으면 서버의 글을 보인다",
      new PracticeRequestError("잠시 뒤 다시 하세요.", 500, "INTERNAL_ERROR"),
      /불러오지 못했습니다/,
      /잠시 뒤 다시 하세요/,
    ],
  ])("%s", async (_, error, title, detailText) => {
    const local = voiced();
    let fail = true;
    await open({
      ...local,
      items: async (...args) => {
        if (fail) throw error;
        return local.items(...args);
      },
    });
    await screen.findByRole("heading", { name: title });
    expect(screen.getByText(detailText)).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    expect((await lines()).length).toBeGreaterThan(10);
  });

  it("자료가 없을 때와 조건에 맞는 것이 없을 때를 가른다", async () => {
    const local = voiced();
    const page = await ask(local, {});
    await open({
      ...local,
      items: async () => ({
        ...page,
        items: [],
        sets: [],
        total: 0,
        nextCursor: null,
      }),
    });
    await screen.findByRole("heading", { name: "듣기 문항이 없습니다." });
    fireEvent.click(screen.getByRole("checkbox", { name: /^실제 기출/ }));
    await screen.findByRole("heading", {
      name: "조건에 맞는 문항이 없습니다.",
    });
  });
});

describe("듣기 문항 — 담기", () => {
  it("이어서 담고(Shift), 차례를 바꾸고, 담은 차례대로 과제 폼에 넘긴다", async () => {
    const onUsePicked = vi.fn<(fill: PickedPrefill) => void>();
    const { source, again } = await open(undefined, { onUsePicked });
    expect(
      within(bar()).getByRole("button", { name: "과제로 출제" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /^기출 변형/ }));
    const { items: all, total } = await ask(source, {
      origins: ["national_variant"],
    });
    await screen.findByText(countText(total));
    const at = all.findIndex((_, i) =>
      all.slice(i, i + 4).every((r) => r.assignable),
    );
    const rows = await lines();
    fireEvent.click(pickIn(rows[at]!));
    fireEvent.click(pickIn(rows[at + 3]!), { shiftKey: true });
    expect(bar()).toHaveTextContent(/담은 문항 4문항 · \d+분 \d+초/);
    expect(screen.getByText("3문항을 담았습니다.")).toBeInTheDocument();
    // 다시 누르면 뺀다
    fireEvent.click(pickIn(rows[at + 1]!));
    expect(bar()).toHaveTextContent("담은 문항 3문항");

    fireEvent.click(
      within(bar()).getByRole("button", { name: "담은 문항 보기" }),
    );
    const dialog = screen.getByRole("dialog", { name: "담은 문항" });
    fireEvent.click(within(dialog).getByRole("button", { name: "3번 앞으로" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    fireEvent.click(within(bar()).getByRole("button", { name: "과제로 출제" }));
    const fill = onUsePicked.mock.calls[0]![0];
    expect(fill.items).toEqual(
      [all[at]!, all[at + 3]!, all[at + 2]!].map((r) => r.ref),
    );
    expect(englishPickedItemsSchema.parse(fill.items)).toEqual(fill.items);
    expect(fill.summary).toMatch(/^3문항 · \d+분 \d+초$/);

    // 과제를 냈으면 비운다
    again({ clearedPicks: 1, onUsePicked });
    expect(bar()).toHaveTextContent("담은 문항이 없습니다");
  });

  it("과제로 못 내는 문항은 담기 자리에 까닭이 선다", async () => {
    const { source } = await open();
    const blocked = (await ask(source, {})).items.findIndex(
      (r) => !r.assignable,
    );
    const line = (await lines())[blocked]!;
    expect(line).toHaveTextContent("음성을 아직 만들지 않았습니다");
    expect(within(line).queryByRole("button", { name: / 담기$/ })).toBeNull();
    expect(within(line).getByRole("button", { name: / 재생$/ })).toBeDisabled();
  });

  it("키보드 — Tab 은 목록에 한 줄만 멈추고, ↓ 는 같은 단추의 다음 줄로 간다", async () => {
    await open();
    const rows = await pickable();
    const stops = (await list()).querySelectorAll('[tabindex="0"]');
    expect(new Set([...stops].map((b) => b.closest("[data-row]"))).size).toBe(
      1,
    );
    pickIn(rows[0]!).focus();
    fireEvent.click(pickIn(rows[0]!));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    const next = (await lines())[
      (await lines()).findIndex((l) => l === rows[0]) + 1
    ]!;
    expect(next).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toHaveAttribute("tabindex", "0");
  });
});

describe("듣기 문항 — 묶음", () => {
  it("회차 하나가 한 줄 · 네 칸이고, 칸을 열어 문항을 보고 통째로 담거나 과제에 쓴다", async () => {
    const onUseRound = vi.fn();
    const { source } = await open(undefined, { onUseRound });
    await list();
    seg("보기", "묶음");
    fireEvent.click(screen.getByRole("checkbox", { name: /^실제 기출/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /^기출 변형/ }));
    const page = await ask(source, {
      view: "sets",
      origins: ["national", "national_variant"],
    });
    await screen.findByText(countText(page.total, "묶음"));
    const sets = await screen.findByRole("list", { name: "듣기 묶음" });
    const low = page.sets.find((x) => x.difficulty === "low")!;
    const cell = within(sets).getByRole("button", {
      name: new RegExp(`^${low.title} 문항 보기`),
    });
    const line = cell.closest("li")!;
    for (const kind of ["실제 기출", "변형 하", "변형 중", "변형 상"])
      expect(line).toHaveTextContent(kind);

    fireEvent.click(cell);
    const opened = await screen.findByRole("region", {
      name: `${low.title} 문항`,
    });
    await waitFor(() =>
      expect(within(opened).getAllByRole("listitem")).toHaveLength(20),
    );
    fireEvent.click(
      within(line).getByRole("button", {
        name: `${low.title} 20문항 모두 담기`,
      }),
    );
    await waitFor(() => expect(bar()).toHaveTextContent("담은 문항 20문항"));

    fireEvent.click(
      within(opened).getByRole("button", { name: "과제에 쓰기" }),
    );
    const summary = (await source.previewSets()).find(
      (x) => x.setId === low.setId,
    )!;
    expect(onUseRound).toHaveBeenCalledWith({
      grade: summary.grade,
      year: summary.year,
      round: summary.round,
      kind: "low",
    });
  });

  it("거른 채 열면 맞는 문항만 보이고 그것만 담을 수 있다", async () => {
    const { source } = await open();
    await list();
    seg("보기", "묶음");
    fireEvent.click(screen.getByRole("checkbox", { name: /^기출 변형/ }));
    fireEvent.click(
      screen.getByRole("checkbox", { name: /^말하는 목적|^목적/ }),
    );
    const query = {
      origins: ["national_variant"],
      types: ["purpose"],
    } satisfies Partial<EnglishItemQuery>;
    const page = await ask(source, { view: "sets", ...query });
    await screen.findByText(countText(page.total, "묶음"));
    const set = page.sets[0]!;
    expect(set.matched).toBeLessThan(set.itemCount);
    fireEvent.click(
      await screen.findByRole("button", {
        name: new RegExp(`^${set.title} 문항 보기`),
      }),
    );
    const opened = await screen.findByRole("region", {
      name: `${set.title} 문항`,
    });
    const some = await within(opened).findByRole("button", {
      name: `맞는 ${set.matched}문항 담기`,
    });
    await waitFor(() => expect(some).toBeEnabled());
    fireEvent.click(some);
    expect(bar()).toHaveTextContent(`담은 문항 ${set.matched}문항`);
  });
});

describe("듣기 문항 — 고른 문항", () => {
  it("A 를 틀고 곧 B 를 틀면 늦게 온 A 의 음원은 버린다", async () => {
    const local = voiced();
    const [a, b] = (await ask(local, { origins: ["national"] })).items.filter(
      (r, i, all) => all.findIndex((x) => x.ref.setId === r.ref.setId) === i,
    );
    let releaseA!: () => void;
    const urls: string[] = [];
    await open({
      ...local,
      items: async (q, signal) => ({
        ...(await local.items(q, signal)),
        items: [a!, b!],
        nextCursor: null,
      }),
      body: async (store, setId, signal) => {
        const set = await local.body(store, setId, signal);
        if (setId === a!.ref.setId)
          await new Promise<void>((done) => {
            releaseA = done;
          });
        return {
          ...set,
          audioUrl: (assetId) => {
            urls.push(setId);
            return set.audioUrl(assetId);
          },
        };
      },
    });
    const rows = await lines();
    fireEvent.click(within(rows[0]!).getByRole("button", { name: / 재생$/ }));
    fireEvent.click(within(rows[1]!).getByRole("button", { name: / 재생$/ }));
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    await act(async () => releaseA());
    expect(play).toHaveBeenCalledTimes(1);
    expect(urls).toEqual([b!.ref.setId]);
    expect(detail()).toHaveTextContent(b!.setTitle);
    expect(
      within(rows[1]!).getByRole("button", { name: / 멈춤$/ }),
    ).toBeInTheDocument();
  });

  it("문장 하나만 듣고 그 끝에서 멈춘다 · 대본과 해석을 접고 편다", async () => {
    const { source } = await open(undefined, {});
    const first = (await ask(source, {})).items.find((r) => r.assignable)!;
    fireEvent.click(
      within(await list()).getByRole("button", {
        name: new RegExp(
          `${first.prompt.slice(0, 8)}.*${first.setTitle}.*${first.number}번`,
        ),
      }),
    );
    const item = (await source.previewSet(first.ref.setId)).set.items.find(
      (i) => i.itemId === first.ref.itemId,
    )!;
    const line = item.sentences[1]!;
    fireEvent.click(
      await within(detail()).findByRole("button", { name: "2번째 문장 듣기" }),
    );
    await waitFor(() => expect(play).toHaveBeenCalled());
    const audio = document.querySelector("audio")!;
    expect(audio.currentTime).toBeCloseTo(line.startMs / 1000, 3);
    Object.defineProperty(audio, "paused", {
      configurable: true,
      value: false,
    });
    pause.mockClear();
    audio.currentTime = line.endMs / 1000 + 0.01;
    fireEvent.timeUpdate(audio);
    expect(pause).toHaveBeenCalled();

    const script = within(detail()).getByRole("region", { name: "대본" });
    expect(script).toHaveTextContent(line.ko);
    fireEvent.click(within(script).getByRole("button", { name: "해석" }));
    expect(script).not.toHaveTextContent(line.ko);
    expect(script).toHaveTextContent(line.en);
    fireEvent.click(within(script).getByRole("button", { name: "대본 접기" }));
    expect(script).not.toHaveTextContent(line.en);
  });

  it("난이도 · 주제어를 고치면 목록에도 서고, 못 고치면 값을 두고 까닭을 말한다", async () => {
    const local = voiced();
    let fail = false;
    const { source } = await open({
      ...local,
      patchItem: async (...args) => {
        if (fail)
          throw new PracticeRequestError(
            "내 자료만 고칠 수 있습니다.",
            403,
            "FORBIDDEN",
          );
        return local.patchItem(...args);
      },
    });
    const target = (await ask(source, {})).items[0]!;
    await list();
    const classify = () =>
      within(detail()).getByRole("region", { name: "분류" });
    const level = (name: string) =>
      within(classify()).getByRole("button", { name });
    const next = target.difficulty === "high" ? "하" : "상";
    fireEvent.click(level(next));
    await within(classify()).findByText("저장 완료");
    expect(level(next)).toHaveAttribute("aria-pressed", "true");
    expect(within(classify()).getByText("직접 고침")).toBeInTheDocument();
    expect(
      (await lines())[0]!.querySelector('[class*="level"]'),
    ).toHaveTextContent(next);
    expect((await source.item(target.code)).difficulty).toBe(
      next === "상" ? "high" : "low",
    );

    fireEvent.change(within(classify()).getByRole("textbox"), {
      target: { value: " 새 낱말 " },
    });
    fireEvent.click(within(classify()).getByRole("button", { name: "더하기" }));
    await within(classify()).findByRole("button", {
      name: "주제어 새 낱말 지우기",
    });

    fail = true;
    fireEvent.click(level("중"));
    expect(await within(classify()).findByRole("alert")).toHaveTextContent(
      "내 자료만 고칠 수 있습니다.",
    );
    expect(level(next)).toHaveAttribute("aria-pressed", "true");
  });

  it("내 자료만 [자료 고치기]가 서고, 같은 묶음의 다른 문항으로 옮겨 간다", async () => {
    const onEditMaterial = vi.fn();
    const local = voiced();
    const all = (await ask(local, { limit: 100 })).items;
    const mine = all.find(
      (r) => r.mine && r.ref.store === "listening_set" && r.setItemCount > 2,
    )!;
    const others = (await ask(local, { origins: ["national"] })).items[0]!;
    await open(
      {
        ...local,
        items: async (q, signal) =>
          q.setId
            ? local.items(q, signal)
            : {
                ...(await local.items(q, signal)),
                items: [mine, others],
                nextCursor: null,
              },
      },
      { onEditMaterial },
    );
    await list();
    fireEvent.click(
      within(detail()).getByRole("button", { name: "자료 고치기" }),
    );
    expect(onEditMaterial).toHaveBeenCalledWith(mine.ref.setId);
    const select = within(detail()).getByRole("combobox", {
      name: "묶음의 문항",
    });
    await waitFor(() => expect(select).toBeEnabled());
    const set = (await local.previewSet(mine.ref.setId)).set.items;
    const other = set.find((i) => i.itemId !== mine.ref.itemId)!;
    fireEvent.change(select, { target: { value: other.itemId } });
    await waitFor(() =>
      expect(
        within(detail()).getByRole("heading", {
          name: `${mine.setTitle} · ${other.number}번`,
        }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(
      within((await lines())[1]!).getByRole("button", { name: /번$/ }),
    );
    expect(
      within(detail()).queryByRole("button", { name: "자료 고치기" }),
    ).toBeNull();
  });
});

describe("듣기 문항 — 운영 원천", () => {
  it("계약의 주소로 묻고 봉투를 벗긴다 · 표가 없으면 503 을 그대로 올린다", async () => {
    const demo = createLocalTeacherSource();
    const page = await ask(demo, {});
    const row = page.items[0]!;
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url) =>
        Response.json({ data: String(url).includes("query=") ? page : row }),
      );
    const source = createHttpTeacherSource();
    const query = { skill: "listening", origins: ["ai"] } as const;
    expect(
      (await source.items({ ...query, origins: [...query.origins] })).total,
    ).toBe(page.total);
    expect(fetch.mock.calls[0]![0]).toBe(
      englishItemPaths.list({ ...query, origins: [...query.origins] }),
    );
    expect((await source.patchItem(row.code, { theme: null })).code).toBe(
      row.code,
    );
    expect(fetch.mock.calls[1]![0]).toBe(englishItemPaths.item(row.code));
    expect(fetch.mock.calls[1]![1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ theme: null }),
    });
    fetch.mockImplementation(async () =>
      Response.json(
        { error: { code: "INTERNAL_ERROR", message: "준비되지 않았습니다." } },
        { status: 503 },
      ),
    );
    await expect(source.item(row.code)).rejects.toMatchObject({ status: 503 });
    fetch.mockRestore();
  });
});

describe("듣기 문항 — 운영 자료의 모양", () => {
  it("만든 자료는 만든 자료의 길로 연다 — 못 열면 까닭을 말하고, 발문과 메타데이터는 보인다", async () => {
    const local = voiced();
    const first = (await ask(local, {})).items[0]!;
    expect(first.ref.store).toBe("listening_set");
    const body = vi.fn(async () => {
      throw new PracticeRequestError("세트가 없습니다.", 404, "NOT_FOUND");
    });
    await open({ ...local, body });
    await within(
      await screen.findByRole("region", { name: "고른 문항" }),
    ).findByText("세트가 없습니다.");
    expect(body).toHaveBeenCalledWith("made", first.ref.setId);
    expect(detail()).toHaveTextContent(first.prompt);
    expect(
      within(detail()).getByRole("heading", { name: "음성" }),
    ).toBeInTheDocument();
  });

  it("문장마다 시각이 없는 자료는 대본을 글로만 보이고, 음원은 통째로 듣는다", async () => {
    const { source } = await open(voiced());
    fireEvent.click(
      screen.getByRole("checkbox", { name: /^문제지에서 가져온/ }),
    );
    const only = await ask(source, { origins: ["pdf"] });
    await screen.findByText(countText(only.total));
    const row = only.items.find((r) => r.assignable)!;
    fireEvent.click(
      (await lines())
        .map((line) =>
          within(line).queryByRole("button", {
            name: new RegExp(`${row.setTitle}.*${row.number}번$`),
          }),
        )
        .find(Boolean)!,
    );
    const script = await within(detail()).findByRole("region", {
      name: "대본",
    });
    const { items } = await source.body("made", row.ref.setId);
    const item = items.find((i) => i.itemId === row.ref.itemId)!;
    expect(item.sentences).toEqual([]);
    expect(script).toHaveTextContent(
      ("script" in item && item.script![0]!.en) || "대본 없음",
    );
    expect(
      within(script).queryByRole("button", { name: /번째 문장/ }),
    ).toBeNull();
    fireEvent.click(within(detail()).getByRole("button", { name: "재생" }));
    await waitFor(() => expect(play).toHaveBeenCalled());
  });

  it("분류를 돌리기 전이라 소재 · 상황이 비면 그 줄을 그리지 않고, 고르는 칸은 그대로 고칠 수 있다", async () => {
    const { source } = await open(voiced());
    await list();
    fireEvent.click(
      screen.getByRole("checkbox", { name: /^문제지에서 가져온/ }),
    );
    const only = await ask(source, { origins: ["pdf"] });
    expect(only.items.every((r) => r.theme === null)).toBe(true);
    await screen.findByText(countText(only.total));
    fireEvent.click(
      within((await lines())[0]!).getByRole("button", { name: /번$/ }),
    );
    for (const label of ["상황", "사이", "기능", "문법"])
      expect(within(detail()).queryByText(label)).toBeNull();
    expect(detail()).not.toHaveTextContent(/null|undefined|—/);
    expect(
      within(detail()).getByRole("combobox", { name: /소재/ }),
    ).toHaveValue("");
    // 하나도 없는 소재는 흐리게 — 눌러서 빈 목록이 되지 않는다
    for (const box of within(
      screen.getByRole("group", { name: "소재" }),
    ).getAllByRole("checkbox"))
      expect(box).toBeDisabled();
  });

  it("모두가 같이 쓰는 문항은 분류를 읽기만 하고, 재지 않은 빠르기는 자리를 비운다", async () => {
    const { source } = await open();
    await list();
    fireEvent.click(screen.getByRole("checkbox", { name: /^실제 기출/ }));
    const only = await ask(source, { origins: ["national"] });
    await screen.findByText(countText(only.total));
    fireEvent.click(
      within((await lines())[0]!).getByRole("button", { name: /번$/ }),
    );
    expect(within(detail()).queryByRole("region", { name: "분류" })).toBeNull();
    expect(
      within(detail()).getByRole("heading", { name: "분류" }),
    ).toBeInTheDocument();
    expect(detail()).not.toHaveTextContent("분당");
    expect((await lines())[0]).not.toHaveTextContent("분당");

    // 빠르기로 거르면 실제 기출이 빠지는 까닭을 말한다
    expect(screen.queryByText(/빠르기를 잰 문항만/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "더 보기" }));
    fireEvent.change(screen.getByRole("combobox", { name: "빠르기" }), {
      target: { value: "slow" },
    });
    expect(screen.getByText(/빠르기를 잰 문항만/)).toBeInTheDocument();
    await screen.findByRole("heading", {
      name: "조건에 맞는 문항이 없습니다.",
    });
  });
});

describe("영어듣기 안에서", () => {
  it("탭을 옮겨도 담은 문항 · 조건이 남고, 회차는 과제 폼을 채워 연다", async () => {
    const source = voiced();
    render(<PracticeTeacher source={source} />);
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    expect(screen.queryByRole("tab", { name: "회차" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "듣기 문항" }));
    fireEvent.click(pickIn((await pickable())[0]!));
    // 맨 위는 AI 로 만든 문항이다 — 회차 문항과 똑같이 낸다
    expect(
      within(bar()).getByRole("button", { name: "과제로 출제" }),
    ).toBeEnabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /^실제 기출/ }));
    fireEvent.click(screen.getByRole("tab", { name: "과제" }));
    await screen.findByRole("heading", { name: "출제한 과제 3개" });
    fireEvent.click(screen.getByRole("tab", { name: "듣기 문항" }));
    expect(bar()).toHaveTextContent("담은 문항 1문항");
    expect(screen.getByRole("checkbox", { name: /^실제 기출/ })).toBeChecked();

    // 진행 중인 과제가 쓰는 묶음에는 대상 이름이 선다
    const live = (await source.homeworks())[0]!;
    seg("보기", "묶음");
    fireEvent.click(screen.getByRole("button", { name: "모두 지우기" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /^기출 변형/ }));
    expect(live.setIds.length).toBeGreaterThan(0);
    expect(
      (await screen.findAllByText(/쓰는 과제 .*반/)).length,
    ).toBeGreaterThan(0);

    const sets = await ask(source, {
      view: "sets",
      origins: ["national_variant"],
    });
    const set = sets.sets[0]!;
    fireEvent.click(
      await screen.findByRole("button", {
        name: new RegExp(`^${set.title} 문항 보기`),
      }),
    );
    fireEvent.click(
      within(
        await screen.findByRole("region", { name: `${set.title} 문항` }),
      ).getByRole("button", { name: "과제에 쓰기" }),
    );
    expect(screen.getByRole("tab", { name: "과제" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const summary = (await source.previewSets()).find(
      (x) => x.setId === set.setId,
    )!;
    expect(screen.getByRole("combobox", { name: "시작 회차" })).toHaveValue(
      `${summary.year}-${summary.round}`,
    );
    // 학년 · 시작 회차 · 난이도만 채운다 — 대상과 요일은 비어 있다
    const pressed = (name: string) =>
      within(screen.getByRole("group", { name }))
        .getAllByRole("button")
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => b.textContent);
    expect(pressed("학년")).toEqual([set.grade]);
    expect(pressed("난이도")).toEqual([
      { low: "하", mid: "중", high: "상" }[set.difficulty!],
    ]);
    expect(pressed("과제 요일")).toEqual([]);
    expect(screen.getByRole("button", { name: "출제하기" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "듣기 문항" }));
    expect(screen.getByRole("tab", { name: "듣기 문항" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
