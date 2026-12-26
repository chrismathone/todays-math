import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { AutoCreatePanel } from "@/components/textbook/AutoCreatePanel";
import type { QuickCreateApi } from "@/lib/textbook/quickCreateClient";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  quickCreateInputSchema,
  type QuickCreateCatalog,
  type QuickCreateInput,
  type QuickCreateResult,
} from "@/contracts/textbookQuickCreate.contract";

const ids = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
  "33333333-3333-4333-8333-333333333333",
];
const catalog: QuickCreateCatalog = {
  units: ["유리수와 소수", "순환소수", "지수법칙"].map((section, index) => ({
    id: ids[index]!,
    label: section,
    chapter: "수와 식",
    section,
    problemCount: 12,
    conceptCount: 3,
  })),
};
const result: QuickCreateResult = {
  conceptFormat: "dialogue",
  book: {
    id: "44444444-4444-4444-8444-444444444444",
    ownerId: ids[0]!,
    ownerName: "교사",
    isOwner: true,
    title: "중2 수와 식",
    visibility: "private",
    sharedBranchId: null,
    archivedAt: null,
    createdAt: "2026-10-04T00:00:00.000Z",
    updatedAt: "2026-10-04T00:00:00.000Z",
    draftEditionId: ids[1]!,
    latestPublishedEditionId: null,
  },
  problemCount: 8,
  conceptCount: 3,
  warnings: [],
};
const api = (overrides: Partial<QuickCreateApi> = {}): QuickCreateApi => ({
  listUnits: vi.fn(async () => catalog),
  create: vi.fn(async () => result),
  ...overrides,
});
type CatalogWithAvailability = {
  units: (QuickCreateCatalog["units"][number] & {
    availability?: Record<
      QuickCreateInput["difficulty"],
      { total: number; written: number }
    >;
  })[];
};
function availableCatalog(
  total: number,
  written: number,
): CatalogWithAvailability {
  return {
    units: [
      {
        ...catalog.units[0]!,
        // Raw bank counts and other difficulties must not inflate the summary.
        problemCount: 100,
        availability: {
          basic: { total: 40, written: 10 },
          standard: { total, written },
          challenge: { total: 0, written: 0 },
        },
      },
    ],
  };
}
beforeAll(() => {
  // jsdom has no modal dialogs: the cast picker (PickerDialog) opens with showModal.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});
/** The scope has loaded: the range pickers are open (2026-12-09 H1 — the range is a PickerDialog). */
async function loaded(label = "유리수와 소수") {
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "시작 범위 고르기" }),
    ).toBeEnabled(),
  );
  expect(screen.getAllByText(label).length).toBeGreaterThan(0);
}
function pickEnd(label: string) {
  fireEvent.click(screen.getByRole("button", { name: "끝 범위 고르기" }));
  fireEvent.click(screen.getByRole("radio", { name: new RegExp(label) }));
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
}
const NEXT_REVIEW = "다음 — 구성 확인";
/**
 * Step 1's button no longer makes the book: it opens «2 구성 확인», whose «초안 담기» makes it
 * (2026-12-10 — the third step is «세부 편집», drawn by the studio after the draft exists).
 */
async function review() {
  fireEvent.click(screen.getByRole("button", { name: NEXT_REVIEW }));
  return screen.findByRole("button", { name: "초안 담기" });
}
function startFromReview() {
  fireEvent.click(screen.getByRole("button", { name: "초안 담기" }));
}
async function reviewAndStart() {
  await review();
  startFromReview();
}
/** The cast moved from step 1 to the review's top line (E안). */
function chooseCast(choose: () => void) {
  fireEvent.click(screen.getByRole("button", { name: "등장인물 바꾸기" }));
  choose();
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
}
const LECTURE_QR_SWITCH = /^강의 QR 삽입/;
const DAILY_LINK_SWITCH = /^일일테스트 연계/;
function componentSwitches() {
  const lectureQr = screen.getByRole("switch", { name: LECTURE_QR_SWITCH });
  const dailyLink = screen.getByRole("switch", { name: DAILY_LINK_SWITCH });
  return screen
    .getAllByRole("switch")
    .filter((control) => control !== lectureQr && control !== dailyLink);
}
function enableAllComponents() {
  const controls = componentSwitches();
  expect(controls).toHaveLength(28);
  for (const control of controls)
    if (control.getAttribute("aria-checked") !== "true")
      fireEvent.click(control);
}

describe("simple textbook creation", () => {
  it("creates an inclusive range without title, curriculum code or page-budget entry", async () => {
    const client = api();
    const onCreated = vi.fn(async () => {});
    render(<AutoCreatePanel api={client} onCreated={onCreated} />);
    await loaded();
    expect(
      screen.getByRole("switch", { name: LECTURE_QR_SWITCH }),
    ).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByText(
        "선택한 난이도의 사용 가능한 문제 수는 만들 때 확인합니다.",
      ),
    ).toBeVisible();
    expect(screen.queryByText(/난이도 사용 가능/)).not.toBeInTheDocument();
    pickEnd("지수법칙");
    fireEvent.change(screen.getByRole("combobox", { name: "난이도" }), {
      target: { value: "challenge" },
    });
    await review();
    expect(client.create).not.toHaveBeenCalled();
    startFromReview();
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(result));
    expect(client.create).toHaveBeenCalledWith(
      expect.objectContaining({
        schoolLevel: "middle",
        grade: 2,
        semester: 1,
        startUnitId: ids[0],
        endUnitId: ids[2],
        difficulty: "challenge",
        problemCountPerUnit: 8,
        includeConcepts: true,
      }),
    );
    // An untouched order and colour send nothing: the request is today's.
    for (const field of [
      "title",
      "componentOrder",
      "theme",
      "conceptFormat",
      "linkDailyTests",
    ])
      expect(vi.mocked(client.create).mock.calls[0]![0]).not.toHaveProperty(
        field,
      );
  });

  it("일일테스트 연계 — 강의 QR 아래 스위치, 켜면 요청에 linkDailyTests 를 싣는다", async () => {
    const client = api();
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    const link = screen.getByRole("switch", { name: DAILY_LINK_SWITCH });
    expect(link).toHaveAttribute("aria-checked", "false");
    expect(link).toHaveTextContent(
      "차시마다 일일테스트와 같은 유형을 담고, 시험지 문항은 뺍니다.",
    );
    // 강의 QR 스위치 바로 다음 자리
    const switches = screen.getAllByRole("switch");
    expect(
      switches.indexOf(link) -
        switches.indexOf(
          screen.getByRole("switch", { name: LECTURE_QR_SWITCH }),
        ),
    ).toBe(1);
    fireEvent.click(link);
    expect(link).toHaveAttribute("aria-checked", "true");
    pickEnd("지수법칙");
    await reviewAndStart();
    await waitFor(() => expect(client.create).toHaveBeenCalled());
    const sent = vi.mocked(client.create).mock.calls[0]![0];
    expect(quickCreateInputSchema.safeParse(sent).success).toBe(true);
    expect(sent.linkDailyTests).toBe(true);
  });

  it("submits component switches and the selected character", async () => {
    const client = api();
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    fireEvent.click(screen.getByRole("switch", { name: /개념 대화/ }));
    fireEvent.click(screen.getByRole("switch", { name: /쉬어가기/ }));
    expect(screen.queryByText("등장인물 선택")).not.toBeInTheDocument();
    await review();
    chooseCast(() => {
      const teacherChoices = screen.getAllByRole("button", {
        name: /^선생님 /,
      });
      expect(teacherChoices).toHaveLength(10);
      fireEvent.click(teacherChoices[9]!);
      const firstStudentChoices = screen.getAllByRole("button", {
        name: /^첫 번째 학생 /,
      });
      const secondStudentChoices = screen.getAllByRole("button", {
        name: /^두 번째 학생 /,
      });
      expect(firstStudentChoices).toHaveLength(10);
      expect(secondStudentChoices).toHaveLength(10);
      fireEvent.click(firstStudentChoices[9]!);
      fireEvent.click(secondStudentChoices[8]!);
    });
    startFromReview();
    await waitFor(() => expect(client.create).toHaveBeenCalled());
    expect(client.create).toHaveBeenCalledWith(
      expect.objectContaining({
        components: expect.objectContaining({ dialogue: false, rest: true }),
        cast: expect.objectContaining({
          teacherId: "teacher-m5",
          student1Id: "student-m5",
          student2Id: "student-m4",
        }),
      }),
    );
  });

  it.each([0, 1])(
    "creates with all 28 components and an eight-question maximum when only %i written questions are available",
    async (written) => {
      const adjustedResult = {
        ...result,
        warnings: ["서술형 부족분을 다른 문제 구성에 배분했습니다."],
      };
      const client = api({
        listUnits: vi.fn(async () => availableCatalog(8, written)),
        create: vi.fn(async () => adjustedResult),
      });
      const onCreated = vi.fn(async () => {});
      render(<AutoCreatePanel api={client} onCreated={onCreated} />);
      await loaded();
      enableAllComponents();
      const count = screen.getByRole("spinbutton", {
        name: "소단원당 최대 문제 수",
      });
      expect(count).toHaveValue(8);
      expect(
        screen.getByText(
          `표준 난이도 사용 가능 8문제 · 서술형 ${written}문제 포함`,
        ),
      ).toBeVisible();
      expect(
        screen.getByText(
          /서술형이 부족하면 부족한 수만큼 켜 둔 .*자동 배분합니다/,
        ),
      ).toBeVisible();
      expect(screen.getByText(/28가지 구성 · 최대 8문제/)).toBeVisible();
      const submit = screen.getByRole("button", {
        name: NEXT_REVIEW,
      });
      expect(submit).toBeEnabled();
      await review();
      chooseCast(() =>
        fireEvent.click(
          screen.getAllByRole("button", { name: /^선생님 / })[9]!,
        ),
      );
      startFromReview();
      await waitFor(() =>
        expect(onCreated).toHaveBeenCalledWith(adjustedResult),
      );
      expect(client.create).toHaveBeenCalledWith(
        expect.objectContaining({
          difficulty: "standard",
          problemCountPerUnit: 8,
          includeConcepts: true,
          components: Object.fromEntries(
            Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [
              key,
              true,
            ]),
          ),
          cast: expect.objectContaining({ teacherId: "teacher-m5" }),
          requestId: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
          ),
        }),
      );
      // «이전» once (the bottom bar of step 2 — the last step before drafting) returns to step 1
      // with every selection kept.
      fireEvent.click(screen.getByRole("button", { name: "이전" }));
      expect(
        screen.queryByRole("button", { name: "이전" }),
      ).not.toBeInTheDocument();
      const controls = componentSwitches();
      for (const control of controls)
        expect(control).toHaveAttribute("aria-checked", "true");
      expect(controls).toHaveLength(28);
      expect(
        screen.getByRole("spinbutton", { name: "소단원당 최대 문제 수" }),
      ).toHaveValue(8);
    },
  );

  it("keeps the requested maximum when the selected difficulty has fewer eligible questions", async () => {
    const client = api({
      listUnits: vi.fn(async () => availableCatalog(3, 1)),
      create: vi.fn(async () => ({ ...result, problemCount: 3 })),
    });
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    enableAllComponents();
    expect(
      screen.getByText("표준 난이도 사용 가능 3문제 · 서술형 1문제 포함"),
    ).toBeVisible();
    expect(screen.getByText(/문제가 부족한 1개 소단원/)).toBeVisible();
    const submit = screen.getByRole("button", {
      name: NEXT_REVIEW,
    });
    expect(submit).toBeEnabled();
    await reviewAndStart();
    await waitFor(() =>
      expect(client.create).toHaveBeenCalledWith(
        expect.objectContaining({
          difficulty: "standard",
          problemCountPerUnit: 8,
        }),
      ),
    );
  });

  it("still creates concepts and selected content when there are zero eligible questions", async () => {
    const conceptResult = {
      ...result,
      problemCount: 0,
      warnings: ["사용 가능한 문제가 없어 문제 구성을 생략했습니다."],
    };
    const client = api({
      listUnits: vi.fn(async () => availableCatalog(0, 0)),
      create: vi.fn(async () => conceptResult),
    });
    const onCreated = vi.fn(async () => {});
    render(<AutoCreatePanel api={client} onCreated={onCreated} />);
    await loaded();
    enableAllComponents();
    expect(
      screen.getByText(/사용 가능한 문제가 없어 문제 구성은 생략합니다/),
    ).toBeVisible();
    expect(
      screen.getByText(/켜 둔 개념과 다른 구성은 그대로 담습니다/),
    ).toBeVisible();
    const submit = screen.getByRole("button", {
      name: NEXT_REVIEW,
    });
    expect(submit).toBeEnabled();
    await reviewAndStart();
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(conceptResult));
    expect(client.create).toHaveBeenCalledWith(
      expect.objectContaining({
        difficulty: "standard",
        problemCountPerUnit: 8,
        includeConcepts: true,
        components: expect.objectContaining({
          dialogue: true,
          concepts: true,
          written: true,
        }),
      }),
    );
  });

  it("updates availability with difficulty and checks shortages per unit across the range", async () => {
    const first = availableCatalog(12, 4).units[0]!;
    const second = {
      ...availableCatalog(2, 0).units[0]!,
      id: ids[1]!,
      label: "순환소수",
    };
    const client = api({
      listUnits: vi.fn(async () => ({ units: [first, second] })),
    });
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    pickEnd("순환소수");
    expect(
      screen.getByText("표준 난이도 사용 가능 14문제 · 서술형 4문제 포함"),
    ).toBeVisible();
    expect(screen.getByText(/문제가 부족한 1개 소단원/)).toBeVisible();
    fireEvent.change(screen.getByRole("combobox", { name: "난이도" }), {
      target: { value: "basic" },
    });
    expect(
      screen.getByText("기초 난이도 사용 가능 80문제 · 서술형 20문제 포함"),
    ).toBeVisible();
    expect(
      screen.queryByText(/문제가 부족한 \d개 소단원/),
    ).not.toBeInTheDocument();
  });

  it.each([false, true])(
    "blocks zero-question creation without learning content, including written-only mode %s",
    async (writtenOnly) => {
      const client = api({
        listUnits: vi.fn(async () => availableCatalog(writtenOnly ? 12 : 0, 0)),
      });
      render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
      await loaded();
      fireEvent.click(screen.getByRole("button", { name: "모두 끄기" }));
      fireEvent.click(
        screen.getByRole("switch", {
          name: writtenOnly ? /서술형/ : /유형·실전 문제/,
        }),
      );
      expect(screen.getByRole("alert")).toHaveTextContent(
        "사용 가능한 문제가 없습니다. 범위나 난이도를 바꾸거나 개념 구성을 켜 주세요.",
      );
      const submit = screen.getByRole("button", {
        name: NEXT_REVIEW,
      });
      expect(submit).toBeDisabled();
      fireEvent.click(submit);
      expect(client.create).not.toHaveBeenCalled();
      expect(
        screen.queryByText(/다른 구성은 그대로 담습니다/),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("switch", { name: /개념 정리/ }));
      expect(submit).toBeEnabled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(
        screen.getByText(/켜 둔 개념과 다른 구성은 그대로 담습니다/),
      ).toBeVisible();
    },
  );

  it("does not promise redistribution to disabled problem stages", async () => {
    const client = api({
      listUnits: vi.fn(async () => availableCatalog(12, 0)),
    });
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    fireEvent.click(screen.getByRole("switch", { name: /유형·실전 문제/ }));
    fireEvent.click(screen.getByRole("switch", { name: /대표예제와 풀이/ }));
    fireEvent.click(screen.getByRole("switch", { name: /서술형/ }));
    expect(screen.getByText(/준비된 서술형만 담고/)).toBeVisible();
    expect(
      screen.getByText(/사용 가능한 문제가 없어 문제 구성은 생략합니다/),
    ).toBeVisible();
    expect(screen.queryByText(/자동 배분합니다/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: /복습 문제/ }));
    expect(
      screen.getByText(
        "서술형이 부족하면 부족한 수만큼 켜 둔 복습 문제에 자동 배분합니다.",
      ),
    ).toBeVisible();
  });

  it("offers 공통수학1 as one first-semester course with its real stock, and restores the middle-school choices", async () => {
    const high: QuickCreateCatalog = {
      units: catalog.units.map((unit, index) => ({
        ...unit,
        problemCount: index === 2 ? 0 : 30,
        availability: {
          basic: { total: 0, written: 0 },
          standard: { total: index === 2 ? 0 : 30, written: 0 },
          challenge: { total: 0, written: 0 },
        },
        families: { basic: 0, standard: index === 2 ? 0 : 3, challenge: 0 },
      })),
    };
    const listUnits = vi.fn(async (scope: { schoolLevel: string }) =>
      scope.schoolLevel === "high" ? high : catalog,
    );
    const client = api({ listUnits });
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    fireEvent.change(screen.getByRole("combobox", { name: "학기" }), {
      target: { value: "2" },
    });
    await loaded();
    fireEvent.click(screen.getByRole("switch", { name: LECTURE_QR_SWITCH }));
    const grade = screen.getByRole("combobox", { name: "학년" });
    fireEvent.change(grade, { target: { value: "공통수학1" } });
    await waitFor(() =>
      expect(listUnits.mock.calls.at(-1)![0]).toMatchObject({
        schoolLevel: "high",
        grade: 1,
        semester: 1,
      }),
    );
    await loaded();
    const semester = screen.getByRole("combobox", { name: "학기" });
    expect(semester).toBeDisabled();
    expect(semester).toHaveValue("1");
    pickEnd("지수법칙");
    expect(screen.getByText(/공통수학1 · 소단원 3개/)).toBeVisible();
    // 60문항이 있어도 유형은 6가지다. 담을 수 있는 양은 유형 수로 말한다.
    expect(screen.getByText(/서로 다른 유형 6가지/)).toHaveTextContent(
      "공통수학1 소단원 3개 중 2개에 문제가 준비되어 있습니다.",
    );
    expect(screen.getByText(/최대 6문제/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "모두 켜기" }));
    for (const name of [
      /개념 대화/,
      /개념 정리/,
      /대표예제와 풀이/,
      /쉬어가기/,
    ])
      expect(screen.getByRole("switch", { name })).toBeDisabled();
    expect(
      screen.getByRole("switch", { name: LECTURE_QR_SWITCH }),
    ).toHaveAttribute("aria-checked", "false");
    await reviewAndStart();
    await waitFor(() => expect(client.create).toHaveBeenCalled());
    const sent = vi.mocked(client.create).mock.calls[0]![0];
    expect(quickCreateInputSchema.safeParse(sent).success).toBe(true);
    expect(sent).toMatchObject({
      schoolLevel: "high",
      grade: 1,
      semester: 1,
      components: { dialogue: false, workedExamples: false, practice: true },
    });
    expect(sent.insertLectureQr ?? false).toBe(false);
  });

  it("keeps the semester, components and lecture QR chosen before visiting 공통수학1", async () => {
    render(<AutoCreatePanel api={api()} onCreated={async () => {}} />);
    await loaded();
    fireEvent.change(screen.getByRole("combobox", { name: "학기" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("switch", { name: LECTURE_QR_SWITCH }));
    const states = () =>
      screen.getAllByRole("switch").map((c) => c.getAttribute("aria-checked"));
    const before = states();
    const grade = screen.getByRole("combobox", { name: "학년" });
    fireEvent.change(grade, { target: { value: "공통수학1" } });
    await loaded();
    expect(states()).not.toEqual(before);
    fireEvent.change(grade, { target: { value: "중2" } });
    await loaded();
    expect(states()).toEqual(before);
    expect(screen.getByRole("combobox", { name: "학기" })).toHaveValue("2");
  });

  it("prevents creating an empty manuscript when every component is off", async () => {
    render(<AutoCreatePanel api={api()} onCreated={async () => {}} />);
    await loaded();
    for (const control of componentSwitches())
      if (control.getAttribute("aria-checked") === "true")
        fireEvent.click(control);
    expect(screen.getByRole("button", { name: NEXT_REVIEW })).toBeDisabled();
    expect(
      screen.getByText("표지 외에 구성을 하나 이상 켜 주세요."),
    ).toBeVisible();
  });

  it("ignores stale semester responses and prevents using the previous scope while loading", async () => {
    let resolveOld!: (value: QuickCreateCatalog) => void;
    const client = api({
      listUnits: vi
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveOld = resolve;
            }),
        )
        .mockResolvedValueOnce({
          units: [{ ...catalog.units[2]!, id: ids[2]!, label: "2학기 단원" }],
        }),
    });
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    fireEvent.change(screen.getByRole("combobox", { name: "학기" }), {
      target: { value: "2" },
    });
    await loaded("2학기 단원");
    await act(async () => {
      resolveOld(catalog);
    });
    expect(screen.queryByText("유리수와 소수")).not.toBeInTheDocument();
    expect(client.listUnits).toHaveBeenLastCalledWith({
      schoolLevel: "middle",
      grade: 2,
      semester: 2,
    });
  });

  it("retries an unchanged failed creation with the same request ID", async () => {
    const create = vi
      .fn()
      .mockRejectedValueOnce(new Error("연결이 끊겼습니다."))
      .mockResolvedValueOnce(result);
    render(
      <AutoCreatePanel api={api({ create })} onCreated={async () => {}} />,
    );
    await loaded();
    await reviewAndStart();
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "초안 담기" }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    expect(create.mock.calls[0]![0].requestId).toBe(
      create.mock.calls[1]![0].requestId,
    );
    expect(create.mock.calls[1]![0].components).toEqual(
      RECOMMENDED_QUICK_CREATE_COMPONENTS,
    );
  });
});

describe("세 단계 흐름 (2026-12-09 Hi-fi H1)", () => {
  const steps = () =>
    screen
      .getByRole("list", { name: "교재 만들기 단계" })
      .querySelector('[aria-current="step"]')?.textContent;

  it("keeps one step bar and one bottom bar: 취소 · 다음, then 이전 · 초안 담기", async () => {
    const onCancel = vi.fn();
    render(
      <AutoCreatePanel
        api={api()}
        onCreated={async () => {}}
        onCancel={onCancel}
      />,
    );
    await loaded();
    expect(steps()).toContain("범위와 구성");
    const bar = screen.getByRole("group", { name: "교재 만들기 진행" });
    expect(bar).toHaveTextContent("중2 1학기 · 소단원 1개");
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(onCancel).toHaveBeenCalledOnce();

    await review();
    expect(steps()).toContain("구성 확인");
    // 구성을 켜고 끄는 일은 1단계에만 · 돌아가기는 아래 바 하나뿐
    for (const gone of [
      "이 구성 빼기",
      "범위 바꾸기",
      "범위로 돌아가기",
      "이 구성으로 조판 시작",
    ])
      expect(
        screen.queryByRole("button", { name: gone }),
      ).not.toBeInTheDocument();
    expect(screen.queryAllByRole("switch")).toHaveLength(0);
    expect(screen.getAllByRole("button", { name: "이전" })).toHaveLength(1);

    // 2단계가 마지막 판이다 — «초안 담기»가 담고, 3단계 «세부 편집»은 교재 화면이 그린다(2026-12-10)
    const chips = screen
      .getByRole("list", { name: "교재 만들기 단계" })
      .querySelectorAll("li");
    expect(chips[2]).toHaveTextContent("세부 편집");
    expect(screen.queryByText(/조판/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "교재 제목" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/되돌릴 수 없/)).toHaveLength(1);
    expect(
      within(screen.getByRole("group", { name: "교재 만들기 진행" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["이전", "초안 담기"]);
    expect(screen.getByRole("button", { name: "초안 담기" })).toBeEnabled();
  });

  it("picks the range in a picker and the format in step 1, and drafts with the automatic title", async () => {
    const client = api();
    render(<AutoCreatePanel api={client} onCreated={async () => {}} />);
    await loaded();
    expect(screen.getByRole("radiogroup", { name: "형태" })).toBeVisible();
    pickEnd("순환소수");
    await review();
    // 2단계 아래 바는 1단계와 같은 요약(고른 소단원 수)에 형태를 더한다 — 담기 전 마지막 확인
    const bar = screen.getByRole("group", { name: "교재 만들기 진행" });
    expect(within(bar).getByText(/소단원 2개/)).toBeVisible();
    expect(bar).toHaveTextContent(/대화형/);
    fireEvent.click(screen.getByRole("button", { name: "초안 담기" }));
    await waitFor(() =>
      expect(client.create).toHaveBeenCalledWith(
        expect.objectContaining({
          startUnitId: ids[0],
          endUnitId: ids[1],
        }),
      ),
    );
    // 제목은 담은 뒤 3단계 아래 바의 «제목 바꾸기»로 — 담을 때는 서버의 자동 제목
    expect(vi.mocked(client.create).mock.calls[0]![0]).not.toHaveProperty(
      "title",
    );
  });

  it("첫 단계에 표지 학원 이름 한 줄 — 영문이 없으면 한글만 · 못 읽으면 줄이 없다", async () => {
    const first = render(
      <AutoCreatePanel
        api={api({
          academy: vi.fn(async () => ({
            name: "인재원 수학",
            latin: "INJAEWON",
          })),
        })}
        onCreated={vi.fn(async () => {})}
      />,
    );
    await loaded();
    expect(
      await screen.findByText(
        "표지 학원 이름: 인재원 수학 · INJAEWON(지점관리에서 바꿈)",
      ),
    ).toBeVisible();
    first.unmount();

    const second = render(
      <AutoCreatePanel
        api={api({
          academy: vi.fn(async () => ({ name: "데모 지점", latin: null })),
        })}
        onCreated={vi.fn(async () => {})}
      />,
    );
    await loaded();
    expect(
      await screen.findByText("표지 학원 이름: 데모 지점(지점관리에서 바꿈)"),
    ).toBeVisible();
    second.unmount();

    render(
      <AutoCreatePanel
        api={api({
          academy: vi.fn(async () => {
            throw new Error("실패");
          }),
        })}
        onCreated={vi.fn(async () => {})}
      />,
    );
    await loaded();
    expect(screen.queryByText(/표지 학원 이름/)).not.toBeInTheDocument();
  });
});
