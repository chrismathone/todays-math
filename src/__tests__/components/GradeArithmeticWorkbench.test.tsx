import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GradeArithmeticWorkbench from "@/components/arithmetic/GradeArithmeticWorkbench";
import { ArithmeticGradeSelect } from "@/components/arithmetic/ArithmeticGradeSelect";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import {
  ARITHMETIC_V2_ENGINE_VERSION,
  ARITHMETIC_V2_CATALOG_VERSION,
  type ArithmeticV2GenerateRequest,
} from "@/contracts/arithmeticV2.contract";
import {
  listArithmeticV2Types,
  buildArithmeticV2Sheet,
} from "@/lib/arithmetic-v2";
import { ARITHMETIC_GRADES } from "@/lib/arithmetic-v2/types";
import type { PrivateDocument } from "@/contracts/privateWorkspace.contract";
import { previewFetch } from "@/app/dev/workspace-alignment/previewData";

vi.mock("@/components/unified/WorksheetEditor", () => ({
  default: (
    props: import("react").ComponentProps<
      typeof import("@/components/unified/WorksheetEditor").default
    >,
  ) => (
    <section aria-label="공통 출력 편집기">
      {props.stepNavigation?.items.map((item) => (
        <button key={item.id} disabled={item.disabled} onClick={item.onSelect}>
          {item.label}
        </button>
      ))}
      <select
        aria-label="공통 양식"
        value={props.printOptions?.template}
        onChange={(event) =>
          props.setPrintOptions?.({ template: event.target.value as "modern" })
        }
      >
        <option value="yuhyung">유형</option>
        <option value="modern">모던</option>
      </select>
      <output aria-label="공통 정답 방식">
        {props.printOptions?.quickAnswerOnly ? "답만" : "해설 포함"}
      </output>
      <output aria-label="공통 문항 수">{props.selected.length}</output>
      {props.outputNotice}
    </section>
  ),
}));

const types = listArithmeticV2Types();
const requests: ArithmeticV2GenerateRequest[] = [];
const build = (rounds: ArithmeticV2GenerateRequest["rounds"]) =>
  buildArithmeticV2Sheet({
    engineVersion: ARITHMETIC_V2_ENGINE_VERSION,
    catalogVersion: ARITHMETIC_V2_CATALOG_VERSION,
    seed: "reopen-grade-ui",
    rounds,
  });
const make = () =>
  fireEvent.click(
    screen.getByRole("button", {
      name: /^(연습지 만들기|모든 회차 숫자 바꾸기)$/,
    }),
  );
beforeEach(() => {
  requests.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url, init) => {
      if (String(url) === "/api/arithmetic/v2/catalog")
        return Response.json({
          data: {
            engineVersion: ARITHMETIC_V2_ENGINE_VERSION,
            catalogVersion: ARITHMETIC_V2_CATALOG_VERSION,
            writerEnabled: true,
            types,
          },
        });
      if (String(url) === "/api/arithmetic/v2/generate") {
        const request = JSON.parse(String(init?.body));
        requests.push(request);
        return Response.json({ data: buildArithmeticV2Sheet(request) });
      }
      if (String(url).endsWith("/labels"))
        return Response.json({ error: "unavailable" }, { status: 503 });
      throw new Error("Unexpected URL: " + url);
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const ready = () =>
  waitFor(() =>
    expect(screen.getByRole("button", { name: "연습지 만들기" })).toBeEnabled(),
  );

describe("grade arithmetic user flow", () => {
  it("keeps the legacy grade options identical to the existing catalog", () => {
    render(<ArithmeticGradeSelect value="기초 연산" onChange={vi.fn()} />);
    expect(
      within(screen.getByRole("combobox", { name: "학년" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "전체",
      "기초 연산",
      ...ARITHMETIC_GRADES.filter((grade) =>
        types.some((type) => type.grade === grade),
      ),
    ]);
  });

  it("고등 과목을 고르면 학기 칸이 없고, 앞서 고른 학기로 거르지 않는다", async () => {
    render(<GradeArithmeticWorkbench canOutput storageScope="teacher" />);
    await ready();
    fireEvent.change(screen.getByLabelText("학기"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("학년"), {
      target: { value: "공통수학1" },
    });
    expect(screen.queryByLabelText("학기")).toBeNull();
    const count = types.filter((type) => type.grade === "공통수학1").length;
    expect(
      screen.getByRole("heading", { name: `연산 유형 ${count}개` }),
    ).toBeTruthy();
    const cards = within(screen.getByLabelText("학년별 연산 유형"));
    expect(cards.getAllByText("공통수학1").length).toBeGreaterThan(0);
    expect(cards.queryByText(/학기/)).toBeNull();
  });

  it("uses the returned catalog instead of rebuilding the browser's full catalog", async () => {
    const type = {
      ...types[0],
      title: "서버 응답의 연산 유형",
      defaultCount: 3,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (url) =>
        String(url) === "/api/arithmetic/v2/catalog"
          ? Response.json({
              data: {
                engineVersion: ARITHMETIC_V2_ENGINE_VERSION,
                catalogVersion: ARITHMETIC_V2_CATALOG_VERSION,
                types: [type],
                writerEnabled: false,
              },
            })
          : Response.json({}, { status: 503 }),
      ),
    );
    render(<GradeArithmeticWorkbench canOutput />);
    await ready();
    const cards = within(
      screen.getByLabelText("학년별 연산 유형"),
    ).getAllByRole("button");
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveTextContent(type.title);
    expect(screen.getByLabelText(type.title + " 문항 수")).toHaveValue(3);
    expect(
      within(screen.getByLabelText("학년"))
        .getAllByRole("option")
        .map((node) => node.textContent),
    ).toEqual(["전체", type.grade]);
  });

  it("keeps the catalog error and explicit retry when types are unavailable", async () => {
    let attempts = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (url) => {
        if (String(url) !== "/api/arithmetic/v2/catalog")
          return Response.json({}, { status: 503 });
        attempts++;
        return Response.json({
          data: {
            engineVersion: ARITHMETIC_V2_ENGINE_VERSION,
            catalogVersion: ARITHMETIC_V2_CATALOG_VERSION,
            ...(attempts > 1 ? { types } : {}),
            writerEnabled: false,
          },
        });
      }),
    );
    render(<GradeArithmeticWorkbench canOutput />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "연산 목록을 불러오지 못했습니다.",
    );
    expect(screen.queryByRole("button", { name: "연습지 만들기" })).toBeNull();
    expect(attempts).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "다시 확인" }));
    await ready();
    expect(attempts).toBe(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("generates the reported ten origin-reflection questions through the actual workspace preview adapter", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>((input, init) =>
        previewFetch(new URL(String(input), "http://localhost"), init),
      ),
    );
    render(
      <GradeArithmeticWorkbench canOutput storageScope="workspace-preview" />,
    );
    await ready();
    fireEvent.click(
      screen.getByRole("button", { name: types[0].title + " 빼기" }),
    );
    fireEvent.change(screen.getByLabelText("연산 영역"), {
      target: { value: "함수" },
    });
    fireEvent.change(screen.getByLabelText("유형 찾기"), {
      target: { value: "원점 대칭점의 y좌표" },
    });
    fireEvent.click(
      within(screen.getByLabelText("학년별 연산 유형")).getByRole("button"),
    );
    expect(screen.getByLabelText("학년")).toHaveValue("전체");
    expect(screen.getByLabelText("원점 대칭점의 y좌표 문항 수")).toHaveValue(
      10,
    );
    expect(screen.getByLabelText("회차")).toHaveValue(1);
    expect(screen.getByRole("button", { name: "연습지 만들기" })).toBeEnabled();
    make();
    await screen.findByText(/10문항을 생성하고/);
    expect(
      within(
        await screen.findByRole("region", { name: "생성한 문항 검토" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(10);
    expect(
      screen.queryByRole("button", { name: "내 시험지에 저장" }),
    ).toBeNull();
  });
  it("shows type cards with school placement and filters the trigonometry unit without problem previews", async () => {
    render(<GradeArithmeticWorkbench canOutput preview />);
    await ready();
    fireEvent.change(screen.getByRole("combobox", { name: "학년" }), {
      target: { value: "중3" },
    });
    fireEvent.change(screen.getByRole("searchbox", { name: "유형 찾기" }), {
      target: { value: "삼각비" },
    });
    const cards = screen.getByLabelText("학년별 연산 유형");
    expect(within(cards).getByText("직각삼각형의 삼각비")).toBeInTheDocument();
    expect(within(cards).queryAllByRole("img")).toHaveLength(0);
    expect(within(cards).queryByText("답:")).not.toBeInTheDocument();
    expect(within(cards).getAllByText("2학기").length).toBeGreaterThan(0);
    expect(within(cards).queryByText("원의 성질")).not.toBeInTheDocument();
  });
  it("filters by 학년 / 학기 / 영역 separately and lists units in textbook order", async () => {
    render(<GradeArithmeticWorkbench canOutput preview />);
    await ready();
    fireEvent.change(screen.getByLabelText("학년"), {
      target: { value: "중3" },
    });
    fireEvent.change(screen.getByLabelText("학기"), {
      target: { value: "2" },
    });
    const cards = screen.getByLabelText("학년별 연산 유형");
    expect(within(cards).queryByText("1학기")).not.toBeInTheDocument();
    expect(within(cards).getAllByText("2학기").length).toBeGreaterThan(0);
    // The area list only offers what the chosen grade and semester contain.
    const areas = within(screen.getByLabelText("연산 영역"))
      .getAllByRole("option")
      .map((option) => option.textContent);
    const secondSemester = types.filter(
      (type) => type.grade === "중3" && type.curriculum.semester === 2,
    );
    expect(new Set(areas)).toEqual(
      new Set(["전체", ...secondSemester.map((type) => type.strand)]),
    );
    // Units come in textbook order across pages: 삼각비 → 원의 성질 → 통계.
    const seen: string[] = [];
    for (;;) {
      within(screen.getByLabelText("학년별 연산 유형"))
        .getAllByRole("button")
        .forEach((card) => {
          const unit = within(card).getAllByText(/./).at(-1)?.textContent ?? "";
          if (seen.at(-1) !== unit) seen.push(unit);
        });
      const next = screen.getByRole("button", { name: "다음" });
      if ((next as HTMLButtonElement).disabled) break;
      fireEvent.click(next);
    }
    const order = ["삼각비", "원의 성질", "통계"].filter((unit) =>
      seen.includes(unit),
    );
    expect(seen).toEqual(order);
    fireEvent.change(screen.getByLabelText("연산 영역"), {
      target: { value: areas[1] },
    });
    expect(screen.getByLabelText("학기")).toHaveValue("2");
    expect(screen.getByLabelText("학년")).toHaveValue("중3");
  });
  it("generates two full rounds and explains the per-round limit before generating", async () => {
    render(<GradeArithmeticWorkbench canOutput preview />);
    await ready();
    const quantity = screen.getByLabelText(types[0].title + " 문항 수");
    expect(quantity).toHaveAttribute("max", "200");
    expect(screen.getByLabelText("회차")).toHaveAttribute("max", "10");
    fireEvent.change(quantity, { target: { value: "201" } });
    expect(screen.getByText(/한 회차에는 200문항까지/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "연습지 만들기" }),
    ).toBeDisabled();
    fireEvent.change(quantity, { target: { value: "200" } });
    fireEvent.change(screen.getByLabelText("회차"), { target: { value: "2" } });
    expect(screen.getByRole("button", { name: "연습지 만들기" })).toBeEnabled();
    make();
    await screen.findByText(/400문항을 생성하고/);
    expect(
      within(
        screen.getByRole("region", { name: "생성한 문항 검토" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(200);
    expect(
      screen.getByRole("tab", { name: "2회차 200문항" }),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("randomly adds the requested number only from current grade/strand/search, preserving existing quantities", async () => {
    render(<GradeArithmeticWorkbench canOutput preview />);
    await ready();
    fireEvent.change(screen.getByLabelText(types[0].title + " 문항 수"), {
      target: { value: "7" },
    });
    fireEvent.change(screen.getByLabelText("학년"), {
      target: { value: "초6" },
    });
    fireEvent.change(screen.getByLabelText("연산 영역"), {
      target: { value: "분수" },
    });
    fireEvent.change(screen.getByLabelText("유형 찾기"), {
      target: { value: "분수" },
    });
    fireEvent.change(screen.getByLabelText("무작위 유형 수"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "무작위로 담기" }));
    const quantities = screen.getAllByRole("spinbutton", { name: / 문항 수$/ });
    expect(quantities).toHaveLength(3);
    expect(screen.getByLabelText(types[0].title + " 문항 수")).toHaveValue(7);
    const allowed = types
      .filter((type) => type.grade === "초6" && type.strand === "분수")
      .map((type) => type.title + " 문항 수");
    for (const input of quantities.slice(1))
      expect(allowed).toContain(input.getAttribute("aria-label"));
    expect(
      new Set(quantities.map((input) => input.getAttribute("aria-label"))).size,
    ).toBe(3);
  });
  it("uses only implemented grade filters and generates with fresh seeds through the web endpoint", async () => {
    render(<GradeArithmeticWorkbench canOutput storageScope="teacher" />);
    await ready();
    const grade = screen.getByLabelText("학년") as HTMLSelectElement;
    expect([...grade.options].map((option) => option.value)).toEqual([
      "전체",
      ...ARITHMETIC_GRADES.filter((value) =>
        types.some((type) => type.grade === value),
      ),
    ]);
    make();
    await screen.findByText(/문항을 생성하고 정답을 확인했습니다/);
    const first = screen.getByRole("region", {
      name: "생성한 문항 검토",
    }).textContent;
    expect(screen.queryByLabelText("정답")).toBeNull();
    expect(screen.queryByLabelText("학년")).toBeNull();
    expect(
      within(
        screen.getByRole("navigation", { name: "연산 제작 단계" }),
      ).getByRole("button", { name: "2 문항 검토" }),
    ).toHaveAttribute("aria-current", "step");
    make();
    await waitFor(() => expect(requests).toHaveLength(2));
    await waitFor(() =>
      expect(
        screen.getByRole("region", { name: "생성한 문항 검토" }).textContent,
      ).not.toBe(first),
    );
    expect(requests[0].seed).not.toBe(requests[1].seed);
    expect(requests[0].rounds).toEqual(requests[1].rounds);
    expect(Object.keys(requests[0].rounds[0].allocations[0]).sort()).toEqual([
      "count",
      "typeId",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "정답 보기" }));
    expect(screen.getAllByLabelText("정답")).toHaveLength(
      requests[1].rounds[0].allocations[0].count,
    );
    fireEvent.click(screen.getByRole("button", { name: "정답 숨기기" }));
    expect(screen.queryByLabelText("정답")).toBeNull();
  });
  it("reopens different round snapshots intact, saves the same payload and preserves each round allocation for regeneration", async () => {
    const fraction = types.find(
      (type) => type.grade === "초6" && type.strand === "분수",
    )!;
    const radical = types.find((type) => type.strand === "근호")!;
    const payload = build([
      { allocations: [{ typeId: fraction.id, count: 3 }] },
      { allocations: [{ typeId: radical.id, count: 2 }] },
    ]);
    const savedDocument: PrivateDocument = {
      id: "saved-grade",
      kind: "arithmeticSheet",
      title: "분수와 근호 복습",
      revision: 4,
      problemCount: 5,
      createdAt: "2026-10-14",
      updatedAt: "2026-10-14",
      payload,
    };
    vi.spyOn(PrivateCloudClient.prototype, "get").mockResolvedValue(
      savedDocument,
    );
    const save = vi
      .spyOn(PrivateCloudClient.prototype, "save")
      .mockResolvedValue({ ...savedDocument, revision: 5 });
    render(
      <GradeArithmeticWorkbench
        canOutput
        storageScope="teacher"
        initialDocumentId={savedDocument.id}
        initialStep="output"
      />,
    );
    await screen.findByText(/저장된 식과 정답을 그대로 열었습니다/);
    expect(await screen.findByLabelText("공통 문항 수")).toHaveTextContent("5");
    expect(requests).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    expect(
      within(
        screen.getByRole("region", { name: "생성한 문항 검토" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
    fireEvent.click(screen.getByRole("tab", { name: "2회차 2문항" }));
    expect(
      within(
        screen.getByRole("region", { name: "생성한 문항 검토" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(2);
    expect(save).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "내 시험지에 저장" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    await screen.findByRole("region", { name: "공통 출력 편집기" });
    fireEvent.click(screen.getByRole("button", { name: "내 시험지에 저장" }));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        "saved-grade",
        "arithmeticSheet",
        savedDocument.title,
        expect.objectContaining({
          ...payload,
          presentation: expect.objectContaining({ step: "output" }),
        }),
        4,
      ),
    );
    expect(requests).toHaveLength(0);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "2 문항 검토" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "모든 회차 숫자 바꾸기" }),
      ).toBeEnabled(),
    );
    make();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].rounds).toEqual([
      { allocations: [{ typeId: fraction.id, count: 3 }] },
      { allocations: [{ typeId: radical.id, count: 2 }] },
    ]);
  });
  it("rejects a corrupted saved answer and never regenerates it silently", async () => {
    const payload = build([
      { allocations: [{ typeId: types[0].id, count: 1 }] },
    ]);
    payload.rounds[0].items[0].answer.text = "wrong";
    vi.spyOn(PrivateCloudClient.prototype, "get").mockResolvedValue({
      id: "bad",
      kind: "arithmeticSheet",
      title: "연산",
      revision: 1,
      problemCount: 1,
      createdAt: "2026-10-14",
      updatedAt: "2026-10-14",
      payload,
    });
    render(
      <GradeArithmeticWorkbench
        canOutput
        storageScope="teacher"
        initialDocumentId="bad"
      />,
    );
    await screen.findByRole("alert");
    expect(requests).toHaveLength(0);
    expect(document.querySelector('[data-page-kind="questions"]')).toBeNull();
  });
});
