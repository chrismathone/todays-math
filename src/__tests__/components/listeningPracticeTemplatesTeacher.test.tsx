/**
 * 듣기평가 연습 교사 화면 — 과제 틀 · 문제풀이 단계 편집(원장님 2026-12-22 «단계 커스텀을 원하는대로 … 과제 출제할 수 있게»).
 *
 *  - 기본 틀 셋은 고치거나 지울 수 없고 복사해서 쓴다 · 저장한 틀은 출제 · 고치기 · 복사 · 삭제.
 *  - 단계는 차례가 있는 칸 — 넣기 · 빼기 · 앞뒤로 옮기기 · 같은 단계 여러 번. 말이 안 되는 짝은 까닭을 말하고 저장을 막는다.
 *  - 미리보기는 실제 학생 화면(`PracticeItemFlow`)이다 — 고른 칸까지 학생이 보내는 사건으로 빨리 감는다.
 *  - 출제 폼은 틀로 채우고 이번만 고칠 수 있다. 담은 문항은 틀을 골라도 남는다.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  PRACTICE_BLOCKS_MAX,
  PRACTICE_BUILTIN_TEMPLATES,
  PRACTICE_DEFAULT_STEPS,
} from "@/contracts/listeningPracticeSteps.contract";
import { HomeworkForm } from "@/components/english/listening/practice-teacher/HomeworkForm";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";
import { DEMO_CLASSES } from "@/components/english/listening/practice-teacher/demoData";
import { pickedPrefill } from "@/components/english/listening/practice-teacher/itemsModel";

beforeAll(() => {
  const proto = HTMLDialogElement.prototype as unknown as Record<
    string,
    unknown
  >;
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const click = (el: HTMLElement) => fireEvent.click(el);
const button = (name: string | RegExp, root: HTMLElement = document.body) =>
  within(root).getByRole("button", { name });
const seg = (group: string, name: string, root: HTMLElement = document.body) =>
  click(button(name, within(root).getByRole("group", { name: group })));

async function openTemplates(source = createLocalTeacherSource()) {
  render(<PracticeTeacher source={source} />);
  await screen.findByRole("heading", { name: /출제한 과제/ });
  click(screen.getByRole("tab", { name: "과제 틀" }));
  return source;
}
const rowOf = (name: string) =>
  screen.getByText(name, { selector: "b" }).closest("tr") as HTMLElement;
/** 단계 줄의 자유 칸(차례대로) */
const chips = (root: HTMLElement = document.body) =>
  within(within(root).getByRole("list", { name: "단계 차례" }))
    .getAllByRole("button")
    .filter((b) => b.closest("[data-reorder-index]"));
const chipTexts = (root?: HTMLElement) =>
  chips(root).map((b) => b.textContent!.replace(/^\d+/, ""));
async function addStep(name: RegExp, root: HTMLElement = document.body) {
  click(button("단계 넣기", root));
  const dialog = await screen.findByRole("dialog", { name: "단계 넣기" });
  click(button(name, dialog));
  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "단계 넣기" })).toBeNull(),
  );
}
const path = (name: string, root: HTMLElement = document.body) =>
  within(root).getByRole("group", { name }).textContent;

describe("과제 틀 목록", () => {
  it("기본 틀 셋은 출제 · 복사만, 저장한 틀은 출제 · 고치기 · 복사 · 삭제", async () => {
    await openTemplates();
    for (const t of PRACTICE_BUILTIN_TEMPLATES)
      expect(
        within(rowOf(t.name))
          .getAllByRole("button")
          .map((b) => b.textContent),
      ).toEqual(["출제", "복사"]);
    const mine = rowOf("중2 평일 — 해석까지 두 번 듣기");
    expect(
      within(mine)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual(["출제", "고치기", "복사", "삭제"]);
    expect(mine).toHaveTextContent(
      "틀림 안내 → 다시 듣기(영문) → 다시 풀기(한 번) → 다시 듣기(영문과 해석)",
    );
    expect(rowOf("시험 전날 빠르게")).toHaveTextContent("범위 정하지 않음");
  });

  it("삭제는 되묻고, 지운 틀은 목록에서 사라진다", async () => {
    await openTemplates();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    click(button("삭제", rowOf("시험 전날 빠르게")));
    expect(rowOf("시험 전날 빠르게")).toBeInTheDocument();
    confirm.mockReturnValueOnce(true);
    click(button("삭제", rowOf("시험 전날 빠르게")));
    await waitFor(() =>
      expect(screen.queryByText("시험 전날 빠르게")).toBeNull(),
    );
    expect(confirm.mock.calls[1]![0]).toContain(
      "이미 낸 과제는 바뀌지 않습니다",
    );
  });

  it("표가 아직 없는 서버 — 틀 화면만 «준비 중»이고 과제 출제는 지금 꼴 그대로 간다", async () => {
    const source = await openTemplates(
      createLocalTeacherSource({ templates: "closed" }),
    );
    expect(screen.getByText(/과제 틀은 준비 중입니다/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "새 틀 만들기" })).toBeNull();
    click(screen.getByRole("tab", { name: "과제" }));
    click(button("과제 출제"));
    expect(screen.queryByRole("button", { name: "틀 고르기" })).toBeNull();
    await pickClass();
    seg("받아쓰기", "없음");
    seg("과제 요일", "월");
    click(button("출제하기"));
    await waitFor(() => expect(source.created).toHaveLength(1));
    expect(source.created[0]).not.toHaveProperty("steps");
    expect(source.created[0]!.settings.dictationScope).toBe("none");
  });
});

async function pickClass() {
  click(button("대상 고르기"));
  const picker = await screen.findByRole("dialog", { name: "대상 고르기" });
  click(button(/^중2 화목반/, picker));
  click(button("적용", picker));
  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "대상 고르기" })).toBeNull(),
  );
}

describe("틀 고치기 — 단계 칸", () => {
  it("넣고 · 옮기고 · 빼고 · 값을 고쳐 저장한다(같은 단계 두 번)", async () => {
    const source = await openTemplates();
    const create = vi.spyOn(source, "createTemplate");
    click(button("새 틀 만들기"));
    expect(chipTexts()).toEqual(["받아쓰기기본형 · 맞힐 때까지틀린 문항만"]);

    // 고른 칸이 없으면 맨 끝에 — 넣은 칸이 골라진다
    await addStep(/^다시 듣기/);
    seg("대본", "영문과 해석");
    seg("넘어가기", "저절로");
    click(button("앞으로"));
    expect(chipTexts()).toEqual([
      "다시 듣기영문과 해석 · 저절로틀린 문항만",
      "받아쓰기기본형 · 맞힐 때까지틀린 문항만",
    ]);
    expect(button("앞으로")).toBeDisabled();
    // 고른 칸 바로 뒤에 들어간다
    await addStep(/^다시 듣기/);
    seg("누가", "모든 문항");
    await addStep(/^틀림 안내/);
    expect(chipTexts().map((t) => t.slice(0, 5))).toEqual([
      "다시 듣기",
      "다시 듣기",
      "틀림 안내",
      "받아쓰기기",
    ]);
    click(button("빼기"));
    expect(chips()).toHaveLength(3);

    fireEvent.change(screen.getByRole("textbox", { name: "틀 이름" }), {
      target: { value: "  두 번 듣기 " },
    });
    seg("범위", "정하지 않음");
    click(button("저장하기"));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0]![0]).toMatchObject({
      name: "두 번 듣기",
      settings: { start: null, itemsPerDay: 5, weekdays: [], passMark: 70 },
      steps: {
        v: 1,
        listen: "together",
        blocks: [
          { kind: "relisten", who: "wrong", text: "enKo", advance: "auto" },
          { kind: "relisten", who: "all", text: "en", advance: "manual" },
          { kind: "dictation", who: "wrong", form: "basic", until: "correct" },
        ],
      },
    });
    const ids = create.mock.calls[0]![0].steps.blocks.map((b) => b.id);
    expect(new Set(ids).size).toBe(3);
    await screen.findByRole("heading", { name: /저장한 틀 3개/ });
    expect(screen.getByRole("status")).toHaveTextContent("틀을 저장했습니다");
  });

  it("칸째 끌기 — Alt+화살표로도 옮긴다 · 손잡이 표지는 없다", async () => {
    await openTemplates();
    click(button("고치기", rowOf("중2 평일 — 해석까지 두 번 듣기")));
    const before = chipTexts();
    chips()[0]!.focus();
    fireEvent.keyDown(chips()[0]!, { key: "ArrowRight", altKey: true });
    expect(chipTexts()).toEqual([before[1], before[0], ...before.slice(2)]);
    expect(
      screen.getByRole("list", { name: "단계 차례" }).textContent,
    ).not.toMatch(/[⠿≡]/);
  });

  it("다시 볼 것 없는 «다시 풀기»는 까닭을 말하고 저장을 막는다", async () => {
    await openTemplates();
    click(button("새 틀 만들기"));
    fireEvent.change(screen.getByRole("textbox", { name: "틀 이름" }), {
      target: { value: "막힘" },
    });
    expect(button("저장하기")).toBeEnabled();
    await addStep(/^다시 풀기/);
    // 받아쓰기 뒤 — 다시 볼 것이 있다
    expect(button("저장하기")).toBeEnabled();
    click(button("앞으로"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "다시 풀기 앞에 다시 듣기 · 받아쓰기 · 정답 해설 가운데 하나를 넣어 주세요",
    );
    expect(chips()[0]).toHaveAttribute("data-bad");
    expect(button("저장하기")).toBeDisabled();
  });

  it("받아쓰기 — «맞힐 때까지»면 단추가 없고, 다른 마침을 고르면 학생 화면에 두 단추가 나온다고 적는다", async () => {
    await openTemplates();
    click(button("복사", rowOf("받아쓰기 집중")));
    await addStep(/^받아쓰기/);
    const none = "맞힐 때까지 문장을 되풀이해 들려줍니다.";
    const some = "학생 화면에 «다시 재생»과 «넘기기» 단추가 나옵니다.";
    expect(screen.getByText(none)).toBeInTheDocument();
    expect(screen.queryByText(some)).toBeNull();
    const until = screen.getByRole("group", { name: "언제 마치나" });
    click(within(until).getByText("합격선까지"));
    expect(screen.getByText(some)).toBeInTheDocument();
    expect(screen.queryByText(none)).toBeNull();
  });

  it("틀린 학생 · 맞힌 학생의 차례를 나눠 보이고, 다시 풀기 규칙을 말로 적는다", async () => {
    await openTemplates();
    click(button("복사", rowOf("받아쓰기 집중")));
    expect(screen.getByRole("textbox", { name: "틀 이름" })).toHaveValue(
      "받아쓰기 집중 사본",
    );
    expect(path("틀린 학생이 지나는 차례")).toBe(
      "틀린 학생듣기 · 문제 → 받아쓰기(기본형 · 맞힐 때까지) → 받아쓰기(심화형 · 맞힐 때까지) → 정답 · 해설 → 다음 문항",
    );
    expect(path("맞힌 학생이 지나는 차례")).toBe(
      "맞힌 학생듣기 · 문제 → 받아쓰기(기본형 · 맞힐 때까지) → 다음 문항",
    );
    expect(screen.queryByText(/다시 풀기에서 맞히면/)).toBeNull();
    await addStep(/^다시 풀기/);
    expect(screen.getByText(/다시 풀기에서 맞히면/)).toBeInTheDocument();
  });

  it(`칸은 ${PRACTICE_BLOCKS_MAX}개까지`, async () => {
    await openTemplates();
    click(button("새 틀 만들기"));
    for (let i = chips().length; i < PRACTICE_BLOCKS_MAX; i++)
      await addStep(/^정답 · 해설/);
    expect(chips()).toHaveLength(PRACTICE_BLOCKS_MAX);
    expect(button("단계 넣기")).toBeDisabled();
  });

  it("칸을 고르면 실제 학생 화면이 그 칸으로 간다", async () => {
    await openTemplates();
    click(button("고치기", rowOf("중2 평일 — 해석까지 두 번 듣기")));
    const student = async () => {
      const frame = (await screen.findByTitle(
        "학생 화면 미리보기",
      )) as HTMLIFrameElement;
      return frame.contentDocument!.body;
    };
    click(chips()[0]!);
    await waitFor(async () =>
      expect(await student()).toHaveTextContent("틀렸습니다"),
    );
    click(chips()[4]!);
    await waitFor(async () =>
      expect(await student()).toHaveTextContent(/받아쓰기/),
    );
    expect((await student()).querySelectorAll("input").length).toBeGreaterThan(
      0,
    );
    click(chips()[6]!);
    await waitFor(async () =>
      expect(await student()).toHaveTextContent(/정답/),
    );
    // 보기만 할 때는 초점 · 누름이 학생 화면으로 넘어가지 않는다
    expect(await screen.findByTitle("학생 화면 미리보기")).toHaveAttribute(
      "inert",
    );
    expect((await student()).ownerDocument.activeElement?.tagName).toBe("BODY");
    click(button("눌러 보기"));
    await waitFor(() =>
      expect(screen.getByTitle("학생 화면 미리보기")).not.toHaveAttribute(
        "inert",
      ),
    );
  });

  it("다른 화면에서 먼저 고친 틀은 409 를 그 자리에서 알리고 고친 것을 버리지 않는다", async () => {
    const source = await openTemplates();
    click(button("고치기", rowOf("시험 전날 빠르게")));
    const [saved] = (await source.templates()).filter(
      (t) => t.name === "시험 전날 빠르게",
    );
    const { settings, steps, revision } = saved!;
    await source.updateTemplate(saved!.templateId, {
      revision,
      name: "남이 고침",
      settings,
      steps,
    });
    fireEvent.change(screen.getByRole("textbox", { name: "틀 이름" }), {
      target: { value: "내가 고침" },
    });
    click(button("저장하기"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "다른 화면에서 바뀌었습니다",
    );
    expect(screen.getByRole("textbox", { name: "틀 이름" })).toHaveValue(
      "내가 고침",
    );
  });
});

describe("과제 출제 폼 — 틀로 채우기", () => {
  it("틀의 [출제] — 채워진 채 열려 대상과 기간만 고르면 나간다", async () => {
    const source = await openTemplates();
    click(button("출제", rowOf("중2 평일 — 해석까지 두 번 듣기")));
    expect(
      screen.getByText("중2 평일 — 해석까지 두 번 듣기", { selector: "b" }),
    ).toBeInTheDocument();
    expect(button("출제하기")).toBeDisabled();
    await pickClass();
    click(button("출제하기"));
    await waitFor(() => expect(source.created).toHaveLength(1));
    expect(source.created[0]).toMatchObject({
      settings: {
        start: { mode: "round", grade: "middle2", year: 2025, round: 1 },
        weekdays: [1, 2, 3, 4, 5],
        itemsPerDay: 5,
        dictationScope: "wrongOnly",
        passMark: 80,
      },
    });
    expect(source.created[0]!.steps!.blocks).toHaveLength(7);
    // 낸 과제는 그때의 단계를 들고 있다 — 틀을 고쳐도 그대로
    const [made] = (await source.homeworks()).filter(
      (h) => h.steps?.blocks.length === 7,
    );
    expect(made).toBeTruthy();
  });

  it("새 과제는 기본 틀로 시작하고, 틀을 골라 바꾸고 이번만 고칠 수 있다", async () => {
    const source = await openTemplates();
    click(screen.getByRole("tab", { name: "과제" }));
    click(button("과제 출제"));
    expect(
      screen.getByText("기본 — 지금 학생 화면", { selector: "b" }),
    ).toBeInTheDocument();
    click(button("틀 고르기"));
    const picker = await screen.findByRole("dialog", {
      name: "과제 틀 고르기",
    });
    click(button(/^차근차근/, picker));
    click(button("적용", picker));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "과제 틀 고르기" }),
      ).toBeNull(),
    );
    click(button("이번만 고치기"));
    const editor = await screen.findByRole("dialog", {
      name: "이번 과제의 단계",
    });
    click(chips(editor)[0]!);
    click(button("빼기", editor));
    click(button("적용", editor));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "이번 과제의 단계" }),
      ).toBeNull(),
    );
    expect(screen.getByText(/이번만 고침/)).toBeInTheDocument();
    await pickClass();
    seg("과제 요일", "월");
    click(button("출제하기"));
    await waitFor(() => expect(source.created).toHaveLength(1));
    expect(source.created[0]!.steps!.blocks.map((b) => b.kind)).toEqual([
      "relisten",
      "retry",
      "relisten",
      "retry",
      "dictation",
    ]);
  });

  it("[틀로 저장] — 이름을 넣으면 지금 단계와 조건이 새 틀이 된다", async () => {
    const source = await openTemplates();
    click(screen.getByRole("tab", { name: "과제" }));
    click(button("과제 출제"));
    seg("과제 요일", "화");
    click(button("틀로 저장"));
    const dialog = await screen.findByRole("dialog", { name: "틀로 저장" });
    expect(button("저장", dialog)).toBeDisabled();
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "화요일 틀" },
    });
    click(button("저장", dialog));
    await waitFor(async () =>
      expect((await source.templates()).map((t) => t.name)).toContain(
        "화요일 틀",
      ),
    );
    const made = (await source.templates()).find(
      (t) => t.name === "화요일 틀",
    )!;
    expect(made.settings).toMatchObject({ weekdays: [2], itemsPerDay: 5 });
    expect(made.steps).toEqual(PRACTICE_DEFAULT_STEPS);
    click(screen.getByRole("tab", { name: "과제 틀" }));
    expect(await screen.findByText("화요일 틀")).toBeInTheDocument();
  });

  it("담은 문항 — 요약 한 줄을 그대로 보이고, 틀을 골라도 남고, 차례대로 나간다", async () => {
    const source = createLocalTeacherSource();
    const sets = await source.previewSets();
    const set = sets.find((x) => x.grade === "middle2" && x.kind === "low")!;
    const items = [7, 3, 12].map((n) => ({
      store: "practice_set" as const,
      setId: set.setId,
      version: set.version,
      itemId: set.items.find((i) => i.number === n)!.itemId,
    }));
    render(
      <HomeworkForm
        source={source}
        classes={DEMO_CLASSES}
        live={[]}
        sets={sets}
        today={source.today()}
        prefill={{
          items,
          summary: "3문항 · 2분 10초",
          rows: [7, 3, 12].map((number) => ({
            title: "",
            number,
            timed: true,
          })),
        }}
        template={null}
        templates={await source.templates()}
        onTemplateSaved={() => {}}
        backLabel="듣기 문항"
        onBack={() => {}}
        onCreated={() => {}}
        known={[]}
      />,
    );
    expect(button("담은 문항 3개")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("3문항 · 2분 10초")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "학년" })).toBeNull();

    click(button("틀 고르기"));
    const picker = await screen.findByRole("dialog", {
      name: "과제 틀 고르기",
    });
    click(button(/^중2 평일/, picker));
    click(button("적용", picker));
    expect(await screen.findByText("3문항 · 2분 10초")).toBeInTheDocument();

    await pickClass();
    // 하루 5문항 — 세 문항이 첫날에 다 들어간다
    const plan = screen.getByRole("table", { name: "첫 주" });
    expect(within(plan).getAllByRole("row")).toHaveLength(1);
    click(button("출제하기"));
    await waitFor(() => expect(source.created).toHaveLength(1));
    expect(source.created[0]).toMatchObject({
      pickedItems: items,
      settings: {
        start: {
          mode: "round",
          grade: "middle2",
          year: set.year,
          round: set.round,
        },
        kind: "low",
        afterRounds: "stop",
      },
    });
    expect(source.created[0]!.steps!.blocks).toHaveLength(7);

    expect(screen.queryByText(/받아쓰기를 할 수 없는/)).toBeNull();

    // 범위로 바꾸면 담은 문항은 보내지 않는다
    click(button("범위로 고르기"));
    expect(screen.getByRole("group", { name: "학년" })).toBeInTheDocument();
  });

  it("담은 문항 — 만든 자료도 이름과 번호로 일정에 서고, 받아쓰기를 할 수 없는 문항을 알린다", async () => {
    const source = createLocalTeacherSource();
    const sets = await source.previewSets();
    const pick = async (origin: "pdf" | "national") =>
      (
        await source.items({ skill: "listening", origins: [origin] })
      ).items.find((r) => r.assignable)!;
    const picks = [await pick("pdf"), await pick("national")];
    const [made, national] = picks;
    const onCreated = vi.fn();
    render(
      <HomeworkForm
        source={source}
        classes={DEMO_CLASSES}
        live={[]}
        sets={sets}
        today={source.today()}
        prefill={pickedPrefill(picks)}
        template={null}
        templates={await source.templates()}
        onTemplateSaved={() => {}}
        backLabel="듣기 문항"
        onBack={() => {}}
        onCreated={onCreated}
        known={[]}
      />,
    );
    expect(
      screen.getByText(/^받아쓰기를 할 수 없는 문항 1개/),
    ).toBeInTheDocument();
    await pickClass();
    seg("과제 요일", "화");
    const [row] = within(
      screen.getByRole("table", { name: "첫 주" }),
    ).getAllByRole("row");
    expect(row).toHaveTextContent(made!.setTitle);
    expect(row).toHaveTextContent(`${made!.number}번 · ${national!.number}번`);
    click(button("출제하기"));
    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    const set = sets.find((x) => x.setId === national!.ref.setId)!;
    // 범위 칸은 회차가 있는 첫 문항의 것 — 서버와 같은 셈
    expect(source.created[0]).toMatchObject({
      pickedItems: picks.map(({ ref }) => ref),
      settings: {
        start: { mode: "round", year: set.year, round: set.round },
        afterRounds: "stop",
      },
    });
  });
});
