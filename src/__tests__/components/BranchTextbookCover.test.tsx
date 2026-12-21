import {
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
import BranchTextbookCover from "@/components/branch/BranchTextbookCover";

/**
 * 지점관리 → 교재 표지(2026-12-21 · Hi-fi H3). 상한을 넘으면 글은 그대로 · 셈 빨강 · 저장만 막음,
 * 영문은 대문자로 바꿔 보임, 영문을 비우면 영문 줄이 빠진다는 줄, 409 는 최신 설정 불러오기.
 */
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const cover = (name: string, latin: string | null, saved = true) => ({
  branchName: "인재원 침산",
  name,
  latin,
  saved,
});

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

async function open(initial = cover("인재원 수학", "INJAEWON")) {
  fetchMock.mockResolvedValueOnce(json({ data: initial }));
  render(<BranchTextbookCover />);
  return {
    name: (await screen.findByLabelText("학원 이름")) as HTMLInputElement,
    latin: screen.getByLabelText("영문 표지") as HTMLInputElement,
    save: screen.getByRole("button", { name: "교재 표지 저장" }),
  };
}

describe("지점관리 → 교재 표지", () => {
  it("지금 값과 셈 · 쓰이는 자리 · 찍히는 자리 여덟을 실제 지면으로 보인다", async () => {
    const { name, latin, save } = await open();
    expect(name.value).toBe("인재원 수학");
    expect(latin.value).toBe("INJAEWON");
    expect(screen.getByText("6 / 20")).toBeInTheDocument();
    expect(screen.getByText("8 / 16")).toBeInTheDocument();
    expect(save).toBeDisabled();
    expect(screen.getByText(/저장하지 않은 변경 없음/)).toBeInTheDocument();
    const slots = document.querySelectorAll("[data-academy-slot]");
    expect(
      [...slots].map((slot) => slot.getAttribute("data-academy-slot")),
    ).toEqual([
      "cover-line",
      "head",
      "spine",
      "back",
      "cover-top",
      "cover-bottom",
      "foot",
      "mark",
    ]);
    // 조각은 교재 렌더 함수가 그린 지면이다
    const line = document.querySelector('[data-academy-slot="cover-line"]')!;
    // 미리보기는 늦춘 값(useDeferredValue)으로 그린다 — 다 그려질 때까지 기다린다
    await waitFor(() =>
      expect(line.querySelector(".tb-cover-title>p")?.textContent).toBe(
        "인재원 수학",
      ),
    );
    const top = document.querySelector('[data-academy-slot="cover-top"]')!;
    expect(top.querySelector(".tb-cover-top")?.textContent).toContain(
      "INJAEWON MATHEMATICS",
    );
    const spine = document.querySelector('[data-academy-slot="spine"]')!;
    expect(spine.querySelector(".tb-bind-spine")?.textContent).toContain(
      "인재원 수학",
    );
    // 조각은 누르는 곳이 아니다(D-30)
    for (const slot of slots)
      expect(within(slot as HTMLElement).queryByRole("button")).toBeNull();
  });

  it("상한을 넘으면 글을 자르지 않고 셈을 빨갛게 · 저장만 막는다", async () => {
    const { name, save } = await open();
    const long = "인재원 수학학원 대구광역시 북구 침산캠퍼스";
    fireEvent.change(name, { target: { value: long } });
    expect(name.value).toBe(long);
    expect(name).not.toHaveAttribute("maxLength");
    const count = screen.getByText("23 / 20");
    expect(count.className).toMatch(/countBad/);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "20자를 넘었습니다. 3자를 줄여 주세요.",
    );
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(save).toBeDisabled();
    expect(
      screen.getByText(/저장하지 않은 변경이 있습니다/),
    ).toBeInTheDocument();
  });

  it("영문은 치는 대로 대문자로 보이고, 소문자로 쳤다고 알린다", async () => {
    const { latin } = await open();
    fireEvent.change(latin, { target: { value: "momentum" } });
    expect(latin.value).toBe("MOMENTUM");
    expect(
      screen.getByText("«momentum» 로 적어도 대문자로 바꿔 적습니다."),
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-academy-slot="cover-top"] .tb-cover-top')
        ?.textContent,
    ).toContain("MOMENTUM MATHEMATICS");
  });

  it("영문을 비우면 영문 줄이 빠졌다고 알리고, 조각에서도 빠진다", async () => {
    const { latin } = await open();
    fireEvent.change(latin, { target: { value: "" } });
    expect(
      screen.getByText("영문을 비워서 아래 네 자리의 영문 줄이 빠졌습니다."),
    ).toBeInTheDocument();
    expect(screen.getByText("0 / 16")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        document.querySelector('[data-academy-slot="foot"] .tb-footer-brand')
          ?.textContent,
      ).toBe(""),
    );
  });

  it("저장 — 고친 글과 받은 값을 보내고, 저장했다고 알린다", async () => {
    const { name, latin, save } = await open(cover("데모 지점", null, false));
    fireEvent.change(name, { target: { value: "모멘텀 수학" } });
    fireEvent.change(latin, { target: { value: "MOMENTUM" } });
    fetchMock.mockResolvedValueOnce(
      json({ data: cover("모멘텀 수학", "MOMENTUM") }),
    );
    fireEvent.click(save);
    await screen.findByText(
      "교재 표지를 저장했습니다. 이 뒤에 만드는 교재부터 바뀝니다. 만든 교재 · 발행한 교재는 그대로입니다.",
    );
    const [url, init] = fetchMock.mock.calls[1]!;
    expect(url).toBe("/api/branch/textbook-cover");
    expect(init!.method).toBe("PATCH");
    expect(JSON.parse(String(init!.body))).toEqual({
      name: "모멘텀 수학",
      latin: "MOMENTUM",
      expected: { name: "데모 지점", latin: null },
    });
  });

  it("다른 곳에서 먼저 바꿨으면 409 를 알리고 최신 설정을 불러온다", async () => {
    const { name } = await open();
    fireEvent.change(name, { target: { value: "새 이름" } });
    fetchMock.mockResolvedValueOnce(
      json(
        {
          error: {
            message:
              "다른 곳에서 교재 표지를 변경했습니다. 최신 설정을 불러와 다시 확인해 주세요.",
          },
        },
        409,
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "교재 표지 저장" }));
    const reload = await screen.findByRole("button", {
      name: "최신 설정 불러오기",
    });
    expect(screen.getByLabelText("학원 이름")).toBeDisabled();
    fetchMock.mockResolvedValueOnce(json({ data: cover("먼저 저장", null) }));
    fireEvent.click(reload);
    await screen.findByText("최신 지점 설정을 불러왔습니다.");
    expect((screen.getByLabelText("학원 이름") as HTMLInputElement).value).toBe(
      "먼저 저장",
    );
  });

  it("지면 전체 보기 — 공용 지면 띠 창에 네 쪽", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "지면 전체 보기" }));
    const dialog = await screen.findByRole("dialog", {
      name: "지면 전체 보기",
    });
    for (const caption of ["앞표지", "본문 쪽", "정답과 해설 표지", "뒷표지"])
      expect(within(dialog).getByText(caption)).toBeInTheDocument();
  });
});
