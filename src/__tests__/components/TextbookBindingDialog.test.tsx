/**
 * «제본소 파일» 창 — Hi-fi H1 확정판(2026-12-21).
 * 왼쪽: 판 표(본문 · 책등 켜고 끄기 · 두께) · 종이 · 글자 방향 · 책등 꼴 견본 넷 · 뒷표지 항목.
 * 오른쪽: 판 탭 · 큰 표지 펼침(제품과 같은 HTML) · 책등 크게 · 만든 뒤 판마다 «묶음 내려받기».
 */
import "@testing-library/jest-dom/vitest";
import { useRef } from "react";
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
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  BindingDialog,
  BindingFilesButton,
} from "@/components/textbook/binding/BindingDialog";
import {
  bindingStorageKey,
  decodeBindingSettings,
  defaultBindingSettings,
  type BindingEdition,
  type TextbookBindingInfo,
} from "@/contracts/textbookBinding.contract";
import type { BindingCoverFields } from "@/lib/textbook/binding/spread";

const EDITION = "22222222-2222-4222-8222-222222222222";
const cover: BindingCoverFields = {
  title: "중2 부등식과 연립방정식",
  displayCode: "M2-1·B",
  schoolLevel: "middle",
  grade: 2,
  semester: 1,
  volume: 2,
  academy: undefined,
};
const editions: TextbookBindingInfo["editions"] = [
  { edition: "student", pageCount: 213, coverIsFirstPage: true },
  { edition: "teacher", pageCount: 213, coverIsFirstPage: true },
  { edition: "solutions", pageCount: 49, coverIsFirstPage: true },
];

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  URL.createObjectURL = vi.fn(() => "blob:made");
  URL.revokeObjectURL = vi.fn();
});
beforeEach(() => {
  window.localStorage.clear();
});
afterEach(cleanup);

function Opened({
  fetchBundle = vi.fn(async () => new Blob(["zip"])),
  onClose = vi.fn(),
}: {
  fetchBundle?: (
    editionId: string,
    edition: BindingEdition,
    token: string,
  ) => Promise<Blob>;
  onClose?: () => void;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={opener}>열기</button>
      <BindingDialog
        editionId={EDITION}
        cover={cover}
        editions={editions}
        fetchBundle={fetchBundle}
        onClose={onClose}
        returnFocus={opener}
      />
    </>
  );
}

const row = (name: string) =>
  screen.getByRole("row", { name: new RegExp(`^${name}`) });

describe("판 표 — 발행 PDF 의 실제 쪽 수", () => {
  it("본문은 앞표지 쪽을 뺀 쪽 수 · 장 수 · 80g 두께", () => {
    render(<Opened />);
    expect(within(row("학생용")).getByText("212쪽")).toBeInTheDocument();
    expect(within(row("학생용")).getByText("· 106장")).toBeInTheDocument();
    expect(within(row("학생용")).getByText("11.1mm")).toBeInTheDocument();
    expect(within(row("정답과 해설")).getByText("48쪽")).toBeInTheDocument();
    expect(within(row("정답과 해설")).getByText("2.9mm")).toBeInTheDocument();
    expect(
      within(row("정답과 해설")).getByText("5mm 미만 · 글자 없음"),
    ).toBeInTheDocument();
  });
  it("정답과 해설만 책등이 꺼져 있다(기본) · 꺼 둔 안내 한 줄", () => {
    render(<Opened />);
    const toggle = (name: string) =>
      screen.getByRole("switch", { name: `${name} 책등` });
    expect(toggle("학생용")).toHaveAttribute("aria-checked", "true");
    expect(toggle("교사용")).toHaveAttribute("aria-checked", "true");
    expect(toggle("정답과 해설")).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByText(/책등을 꺼 두었습니다\(기본\)/),
    ).toBeInTheDocument();
    fireEvent.click(toggle("정답과 해설"));
    expect(toggle("정답과 해설")).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByText(/무선 제본이 되는지 제본소에 확인하세요/),
    ).toBeInTheDocument();
  });
  it("종이를 바꾸면 세 판의 두께가 같이 바뀐다", () => {
    render(<Opened />);
    fireEvent.click(screen.getByRole("button", { name: /100g/ }));
    expect(within(row("학생용")).getByText("13.2mm")).toBeInTheDocument();
    expect(within(row("교사용")).getByText("13.2mm")).toBeInTheDocument();
  });
  it("바닥 줄은 «대략» 값이라고 적는다", () => {
    render(<Opened />);
    expect(screen.getByText(/종이 두께는 대략 값입니다/)).toBeInTheDocument();
  });
});

describe("미리보기 — 제품과 같은 HTML", () => {
  const preview = () =>
    document.querySelector<HTMLElement>("[data-binding-preview]")!;
  it("처음: 학생용 · 판 색 띠 · 눕힌 글 · 펼침 치수", () => {
    render(<Opened />);
    expect(preview().querySelector('[data-bind-style="band"]')).not.toBeNull();
    expect(screen.getByText("437.1 × 303mm")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /판 색 띠/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
  it("꼴 · 글자 방향을 누르면 바로 바뀐다", () => {
    render(<Opened />);
    fireEvent.click(screen.getByRole("radio", { name: /권 번호 띠/ }));
    fireEvent.click(screen.getByRole("button", { name: /세운 글/ }));
    expect(
      preview().querySelector('[data-bind-style="volume"]'),
    ).not.toBeNull();
    expect(preview().querySelector('[data-dir="upright"]')).not.toBeNull();
    expect(preview().innerHTML).toContain(
      '중<span class="tb-bind-cell"><span>2</span></span>',
    );
  });
  it("판 탭: 책등을 끈 판은 지금 PDF 그대로(앞표지만)", () => {
    render(<Opened />);
    fireEvent.click(screen.getByRole("button", { name: /정답과 해설 꺼짐/ }));
    expect(
      screen.getByText(/지금 PDF 그대로\(앞표지가 첫 쪽\)/),
    ).toBeInTheDocument();
    expect(preview().querySelector("[data-bind-slot]")).toBeNull();
  });
});

describe("뒷표지 항목 — 켜고 끄면 펼침이 바로 바뀐다", () => {
  const items = () =>
    [
      ...document.querySelectorAll<HTMLElement>(
        "[data-binding-preview] [data-back-item]",
      ),
    ].map((el) => el.dataset.backItem);
  it("처음은 앞의 다섯만", () => {
    render(<Opened />);
    const check = (name: string) => screen.getByRole("checkbox", { name });
    for (const name of [
      "학원 이름",
      "교재 이름",
      "권 코드",
      "학년 학기 권",
      "판 이름",
    ])
      expect(check(name)).toHaveAttribute("aria-checked", "true");
    for (const name of ["학원 연락처", "교재 소개 글", "바코드 · QR 자리"])
      expect(check(name)).toHaveAttribute("aria-checked", "false");
    expect(items()).toEqual(["academy", "title", "meta"]);
  });
  it("연락처를 켜면 칸이 서고, 적은 글이 펼침에 바로 든다 — 40자", () => {
    render(<Opened />);
    expect(
      screen.queryByLabelText(/학원 연락처/, { selector: "input" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "학원 연락처" }));
    const input = screen.getByLabelText(/학원 연락처/, { selector: "input" });
    expect(input).toHaveAttribute("maxlength", "40");
    fireEvent.change(input, { target: { value: "02-000-0000" } });
    expect(items()).toContain("contact");
    expect(screen.getByText("11/40")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "학원 이름" }));
    expect(items()).not.toContain("academy");
  });
});

describe("표지 펼침 만들기 — 판마다 묶음", () => {
  it("책등을 켠 판만 설정을 실어 묶음을 받고, 판마다 «묶음 내려받기»", async () => {
    const fetchBundle = vi.fn<
      (
        editionId: string,
        edition: BindingEdition,
        token: string,
      ) => Promise<Blob>
    >(async () => new Blob(["zip"]));
    render(<Opened fetchBundle={fetchBundle} />);
    fireEvent.click(screen.getByRole("button", { name: "표지 펼침 만들기" }));
    await waitFor(() =>
      expect(screen.getByText(/표지 펼침을 만들었습니다/)).toBeInTheDocument(),
    );
    expect(fetchBundle.mock.calls.map((call) => call[1])).toEqual([
      "student",
      "teacher",
    ]);
    expect(decodeBindingSettings(fetchBundle.mock.calls[0][2])).toEqual(
      defaultBindingSettings(),
    );
    const links = screen.getAllByRole("link", { name: "묶음 내려받기" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "blob:made");
    expect(links[0]).toHaveAttribute(
      "download",
      "M2-1·B 학생용 제본소 묶음.zip",
    );
    expect(screen.getByText(/책등 꺼짐 — 지금 PDF 그대로/)).toBeInTheDocument();
    // 설정을 바꾸면 만든 것은 낡는다
    fireEvent.click(screen.getByRole("button", { name: /90g/ }));
    expect(
      screen.queryAllByRole("link", { name: "묶음 내려받기" }),
    ).toHaveLength(0);
  });
  it("서버가 거절하면 그 까닭을 창 안에 알린다", async () => {
    const fetchBundle = vi.fn(async () => {
      throw new Error(
        "교재 글꼴에 없는 글자가 있습니다: ○ — 다른 글자로 바꿔 주세요.",
      );
    });
    render(<Opened fetchBundle={fetchBundle} />);
    fireEvent.click(screen.getByRole("button", { name: "표지 펼침 만들기" }));
    expect(
      await screen.findByText(/교재 글꼴에 없는 글자가 있습니다/),
    ).toBeInTheDocument();
    expect(
      screen.queryAllByRole("link", { name: "묶음 내려받기" }),
    ).toHaveLength(0);
  });
});

describe("설정은 이 브라우저에 판본마다 기억한다", () => {
  it("바꾼 설정을 다시 열면 그대로", () => {
    const { unmount } = render(<Opened />);
    fireEvent.click(screen.getByRole("radio", { name: /제목 중심/ }));
    unmount();
    expect(
      JSON.parse(window.localStorage.getItem(bindingStorageKey(EDITION))!)
        .style,
    ).toBe("title");
    render(<Opened />);
    expect(screen.getByRole("radio", { name: /제목 중심/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});

describe("«제본소 파일» 단추 — 스위치가 닫혀 있으면 서지 않는다", () => {
  function Host({ info }: { info: TextbookBindingInfo }) {
    return (
      <BindingFilesButton
        api={{
          readBinding: async () => info,
          fetchBindingBundle: async () => new Blob([]),
        }}
        editionId={EDITION}
        cover={cover}
        className="b"
      />
    );
  }
  it("닫힘이면 아무것도 그리지 않는다", async () => {
    const { container } = render(
      <Host info={{ enabled: false, editions: [] }} />,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container).toBeEmptyDOMElement();
  });
  it("열림이면 단추 — 누르면 창", async () => {
    render(<Host info={{ enabled: true, editions }} />);
    fireEvent.click(await screen.findByRole("button", { name: "제본소 파일" }));
    expect(
      screen.getByRole("dialog", { name: "제본소 파일" }),
    ).toBeInTheDocument();
  });
});
