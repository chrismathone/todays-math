/**
 * «개발 화면 바로가기» — 떠 있는 단추와 목록(원장님 2026-12-11).
 *
 *   «플로팅버튼으로 아직 메뉴에 없는 /dev/ 에 있는 기능들을 들어갈 수 있게 · 리스트형태로 ·
 *    버튼 위치는 마음대로 옮기게 · 주소를 다 외우지 못해»
 *
 * 단추를 누르면 공용 고르기 창(`PickerDialog`, D-159)에 목록이 서고, 줄은 그 주소로 가는 링크다.
 * 단추는 그대로 잡아 끈다(손잡이 표지 없음) — 놓은 자리는 가까운 모서리에서의 거리로 이 브라우저에 남는다.
 * 키보드는 Alt+방향키(공용 끌기 `useReorder` 와 같은 꼴).
 */
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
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

import DevLauncher, {
  DEV_LAUNCHER_SPOT_KEY,
} from "@/components/dev-launcher/DevLauncher";
import type { DevPage } from "@/lib/devLauncher/registry";
import { box, pointer } from "../helpers/reorderPointer";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});

const GROUPS = [
  { id: "feature", label: "만드는 중인 기능" },
  { id: "check", label: "검수 도구" },
  { id: "mockup", label: "시안" },
] as const;

const PAGES: DevPage[] = [
  {
    path: "/dev/stepwise",
    title: "단계별 풀이 고르기",
    group: "feature",
    prod: true,
  },
  {
    path: "/dev/blender",
    title: "직육면체 전개도",
    group: "feature",
    prod: false,
  },
  {
    path: "/dev/print-check",
    title: "실물 출력 검수 목록",
    group: "check",
    prod: true,
  },
  {
    path: "/dev/exam-wire",
    title: "기출 2단 폼 Wire",
    group: "mockup",
    prod: false,
  },
];

/** 화면 1000 × 800 — jsdom 은 배치가 없어 손으로 준다. */
function viewport(width = 1000, height = 800) {
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
    width,
  );
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
    height,
  );
}

const opener = () => screen.getByRole("button", { name: "개발 화면" });
const dialog = () =>
  screen.queryByRole("dialog", { name: "개발 화면 바로가기" });
const savedSpot = () =>
  JSON.parse(window.localStorage.getItem(DEV_LAUNCHER_SPOT_KEY) ?? "null");

function show(props: Partial<React.ComponentProps<typeof DevLauncher>> = {}) {
  return render(
    <DevLauncher pages={PAGES} groups={GROUPS} hiddenCount={0} {...props} />,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  viewport();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("DevLauncher — 목록", () => {
  it("처음에는 단추 하나뿐이다 — 목록은 누른 뒤에 선다", () => {
    show();
    expect(opener()).toBeInTheDocument();
    expect(dialog()).toBeNull();
  });

  it("누르면 묶음별 목록이 서고, 줄은 그 주소로 가는 링크다", () => {
    show();
    fireEvent.click(opener());
    const list = within(dialog()!);
    expect(
      list.getByRole("heading", { name: /만드는 중인 기능/ }),
    ).toBeInTheDocument();
    expect(
      list.getByRole("heading", { name: /검수 도구/ }),
    ).toBeInTheDocument();
    expect(
      list.getByRole("link", { name: /단계별 풀이 고르기/ }),
    ).toHaveAttribute("href", "/dev/stepwise");
    expect(
      list.getByRole("link", { name: /기출 2단 폼 Wire/ }),
    ).toHaveAttribute("href", "/dev/exam-wire");
    expect(list.getAllByRole("link")).toHaveLength(PAGES.length);
  });

  it("줄에 주소가 같이 보인다 — 외우지 않아도 어디인지 안다", () => {
    show();
    fireEvent.click(opener());
    expect(
      within(dialog()!).getByRole("link", { name: /단계별 풀이 고르기/ }),
    ).toHaveTextContent("/dev/stepwise");
  });

  it("묶음은 준 차례대로, 화면이 없는 묶음은 그리지 않는다", () => {
    show({ pages: PAGES.filter((page) => page.group !== "check") });
    fireEvent.click(opener());
    const heads = within(dialog()!)
      .getAllByRole("heading", { level: 3 })
      .map((head) => head.textContent);
    expect(heads).toHaveLength(2);
    expect(heads[0]).toContain("만드는 중인 기능");
    expect(heads[1]).toContain("시안");
  });

  it("이름으로 찾는다 — 띄어쓰기 · 대소문자는 가리지 않는다", () => {
    show();
    fireEvent.click(opener());
    const list = within(dialog()!);
    fireEvent.change(list.getByRole("searchbox", { name: "개발 화면 찾기" }), {
      target: { value: "단계별풀이" },
    });
    expect(list.getAllByRole("link")).toHaveLength(1);
    expect(
      list.getByRole("link", { name: /단계별 풀이 고르기/ }),
    ).toBeInTheDocument();
    fireEvent.change(list.getByRole("searchbox"), {
      target: { value: "WIRE" },
    });
    expect(list.getAllByRole("link")).toHaveLength(1);
    expect(
      list.getByRole("link", { name: /기출 2단 폼 Wire/ }),
    ).toBeInTheDocument();
  });

  it("주소 · 묶음 이름으로도 찾는다", () => {
    show();
    fireEvent.click(opener());
    const list = within(dialog()!);
    const find = list.getByRole("searchbox");
    fireEvent.change(find, { target: { value: "print-check" } });
    expect(list.getAllByRole("link")).toHaveLength(1);
    fireEvent.change(find, { target: { value: "만드는 중" } });
    expect(list.getAllByRole("link")).toHaveLength(2);
  });

  it("찾는 것이 없으면 그렇다고 적는다", () => {
    show();
    fireEvent.click(opener());
    const list = within(dialog()!);
    fireEvent.change(list.getByRole("searchbox"), {
      target: { value: "없는화면" },
    });
    expect(list.queryAllByRole("link")).toHaveLength(0);
    expect(list.getByRole("status")).toHaveTextContent("찾는 화면이 없습니다.");
  });

  it("닫기를 누르면 목록이 걷히고, 다시 열면 찾던 말은 비어 있다", () => {
    show();
    fireEvent.click(opener());
    fireEvent.change(within(dialog()!).getByRole("searchbox"), {
      target: { value: "wire" },
    });
    fireEvent.click(within(dialog()!).getByRole("button", { name: "닫기" }));
    expect(dialog()).toBeNull();
    fireEvent.click(opener());
    expect(within(dialog()!).getByRole("searchbox")).toHaveValue("");
    expect(within(dialog()!).getAllByRole("link")).toHaveLength(PAGES.length);
  });

  it("줄을 누르면 목록을 걷는다 — 뒤로 돌아왔을 때 열린 채로 남지 않게", () => {
    show();
    fireEvent.click(opener());
    const link = within(dialog()!).getByRole("link", {
      name: /직육면체 전개도/,
    });
    // jsdom 은 다른 주소로 가지 못한다 — 가는 일은 브라우저 몫이고 여기서는 걷히는 것만 본다
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(dialog()).toBeNull();
  });

  it("새 탭으로 여는 누르기(⌘ · Ctrl)는 목록을 그대로 둔다 — 여러 장을 이어 연다", () => {
    show();
    fireEvent.click(opener());
    const link = within(dialog()!).getByRole("link", {
      name: /직육면체 전개도/,
    });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link, { metaKey: true });
    expect(dialog()).not.toBeNull();
    fireEvent.click(link, { ctrlKey: true });
    expect(dialog()).not.toBeNull();
  });

  it("운영에서는 «개발 서버에서만 열리는 수»를 바닥에 적는다", () => {
    show({ hiddenCount: 89 });
    fireEvent.click(opener());
    expect(dialog()!).toHaveTextContent(
      "나머지 89개는 개발 서버에서만 열립니다.",
    );
  });

  it("전부 열리는 곳(개발 서버)에서는 그 줄이 없다", () => {
    show({ hiddenCount: 0 });
    fireEvent.click(opener());
    expect(dialog()!).not.toHaveTextContent("개발 서버에서만");
  });

  it("목록의 수를 제목 옆에 적는다", () => {
    show();
    fireEvent.click(opener());
    expect(dialog()!).toHaveTextContent(`${PAGES.length}개`);
  });
});

describe("DevLauncher — 단추 옮기기", () => {
  /** 단추 92 × 40 을 오른쪽 아래(20px 띄움)에 둔다 — 화면 1000 × 800. */
  function place(left = 888, top = 740) {
    return box(opener(), left, top, left + 92, top + 40);
  }

  it("처음 자리는 오른쪽 아래 — 떠 있는 담기 바구니(아래 20 ~ 72px) 위다", () => {
    show();
    expect(opener()).toHaveAttribute("data-h", "right");
    expect(opener()).toHaveAttribute("data-v", "bottom");
    expect(opener().style.getPropertyValue("--dev-launcher-dx")).toBe("24px");
    expect(opener().style.getPropertyValue("--dev-launcher-dy")).toBe("88px");
  });

  it("손잡이 표지(⠿ · ≡)를 그리지 않는다 — 단추째 끈다", () => {
    show();
    expect(opener().textContent).toBe("개발 화면");
  });

  it("끌어 놓으면 그 자리가 가까운 모서리에서의 거리로 남는다", () => {
    show();
    place();
    pointer("pointerDown", opener(), 900, 760);
    pointer("pointerMove", opener(), 500, 400);
    // 끄는 동안은 손가락을 그대로 따라간다
    expect(opener()).toHaveAttribute("data-dragging");
    expect(opener().style.left).toBe("488px");
    expect(opener().style.top).toBe("380px");
    pointer("pointerMove", opener(), 112, 60);
    pointer("pointerUp", opener(), 112, 60);
    // 왼쪽에서 100 · 위에서 40
    expect(savedSpot()).toEqual({ h: "left", dx: 100, v: "top", dy: 40 });
    expect(opener()).not.toHaveAttribute("data-dragging");
    expect(opener()).toHaveAttribute("data-h", "left");
    expect(opener()).toHaveAttribute("data-v", "top");
    expect(opener().style.getPropertyValue("--dev-launcher-dx")).toBe("100px");
    expect(opener().style.getPropertyValue("--dev-launcher-dy")).toBe("40px");
    expect(opener().style.left).toBe("");
  });

  it("🔴 끈 뒤 따라오는 누르기는 목록을 열지 않는다", () => {
    show();
    place();
    pointer("pointerDown", opener(), 900, 760);
    pointer("pointerMove", opener(), 600, 500);
    pointer("pointerUp", opener(), 600, 500);
    fireEvent.click(opener(), { detail: 1 });
    expect(dialog()).toBeNull();
    // 그다음 누르기는 평소대로 연다
    fireEvent.click(opener(), { detail: 1 });
    expect(dialog()).not.toBeNull();
  });

  it("조금 흔들린 누르기(6px 아래)는 끌기가 아니다 — 자리는 그대로, 목록이 열린다", () => {
    show();
    place();
    pointer("pointerDown", opener(), 900, 760);
    pointer("pointerMove", opener(), 903, 762);
    pointer("pointerUp", opener(), 903, 762);
    expect(opener()).not.toHaveAttribute("data-dragging");
    expect(savedSpot()).toBeNull();
    fireEvent.click(opener(), { detail: 1 });
    expect(dialog()).not.toBeNull();
  });

  it("화면 밖으로는 못 나간다 — 가장자리 8px 안쪽에서 멈춘다", () => {
    show();
    place();
    pointer("pointerDown", opener(), 900, 760);
    pointer("pointerMove", opener(), -500, -500);
    expect(opener().style.left).toBe("8px");
    expect(opener().style.top).toBe("8px");
    pointer("pointerMove", opener(), 5000, 5000);
    expect(opener().style.left).toBe("900px"); // 1000 - 92 - 8
    expect(opener().style.top).toBe("752px"); // 800 - 40 - 8
    pointer("pointerUp", opener(), 5000, 5000);
    expect(savedSpot()).toEqual({ h: "right", dx: 8, v: "bottom", dy: 8 });
  });

  it("끌다가 끊기면(pointercancel) 제자리로 돌아간다", () => {
    show();
    place();
    pointer("pointerDown", opener(), 900, 760);
    pointer("pointerMove", opener(), 300, 300);
    pointer("pointerCancel", opener(), 300, 300);
    expect(opener()).not.toHaveAttribute("data-dragging");
    expect(savedSpot()).toBeNull();
    expect(opener()).toHaveAttribute("data-h", "right");
  });

  it("오른쪽 단추 · 둘째 손가락으로는 끌지 않는다", () => {
    show();
    place();
    pointer("pointerDown", opener(), 900, 760, { button: 2 });
    pointer("pointerMove", opener(), 300, 300);
    expect(opener()).not.toHaveAttribute("data-dragging");
  });

  it("남겨 둔 자리에서 다시 선다", () => {
    window.localStorage.setItem(
      DEV_LAUNCHER_SPOT_KEY,
      JSON.stringify({ h: "left", dx: 32, v: "top", dy: 120 }),
    );
    show();
    expect(opener()).toHaveAttribute("data-h", "left");
    expect(opener()).toHaveAttribute("data-v", "top");
    expect(opener().style.getPropertyValue("--dev-launcher-dx")).toBe("32px");
    expect(opener().style.getPropertyValue("--dev-launcher-dy")).toBe("120px");
  });

  it.each([
    ["깨진 글", "{"],
    ["모르는 모서리", JSON.stringify({ h: "middle", dx: 1, v: "top", dy: 1 })],
    ["수가 아닌 거리", JSON.stringify({ h: "left", dx: "x", v: "top", dy: 1 })],
    ["음수 거리", JSON.stringify({ h: "left", dx: -40, v: "top", dy: 1 })],
  ])("남긴 값이 이상하면(%s) 처음 자리로 선다", (_name, raw) => {
    window.localStorage.setItem(DEV_LAUNCHER_SPOT_KEY, raw);
    show();
    expect(opener()).toHaveAttribute("data-h", "right");
    expect(opener()).toHaveAttribute("data-v", "bottom");
    expect(opener().style.getPropertyValue("--dev-launcher-dx")).toBe("24px");
    expect(opener().style.getPropertyValue("--dev-launcher-dy")).toBe("88px");
  });

  it("키보드는 Alt+방향키 — 한 번에 24px", () => {
    show();
    place(888, 740);
    fireEvent.keyDown(opener(), { key: "ArrowLeft", altKey: true });
    // 왼쪽 864 → 오른쪽에서 44
    expect(savedSpot()).toEqual({ h: "right", dx: 44, v: "bottom", dy: 20 });
    place(864, 740);
    fireEvent.keyDown(opener(), { key: "ArrowUp", altKey: true });
    expect(savedSpot()).toEqual({ h: "right", dx: 44, v: "bottom", dy: 44 });
  });

  it("Alt 없는 방향키 · 다른 키는 옮기지 않는다", () => {
    show();
    place();
    fireEvent.keyDown(opener(), { key: "ArrowLeft" });
    fireEvent.keyDown(opener(), { key: "a", altKey: true });
    fireEvent.keyDown(opener(), {
      key: "ArrowLeft",
      altKey: true,
      metaKey: true,
    });
    expect(savedSpot()).toBeNull();
  });

  it("저장이 막힌 브라우저에서도 옮긴 자리에 선다(이 창이 떠 있는 동안)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("막힘");
    });
    show();
    place();
    pointer("pointerDown", opener(), 900, 760);
    pointer("pointerMove", opener(), 112, 60);
    pointer("pointerUp", opener(), 112, 60);
    expect(opener()).toHaveAttribute("data-h", "left");
    expect(opener().style.getPropertyValue("--dev-launcher-dx")).toBe("100px");
  });
});

describe("DevLauncher — 서지 않는 자리", () => {
  it("🔴 다른 화면 안에 실린 틀(iframe)에서는 그리지 않는다 — 한 걸음 문항 시안이 폰 틀 여럿을 싣는다", () => {
    vi.stubGlobal("self", {});
    show();
    expect(screen.queryByRole("button", { name: "개발 화면" })).toBeNull();
  });

  it("볼 화면이 하나도 없으면 단추도 없다", () => {
    show({ pages: [] });
    expect(screen.queryByRole("button", { name: "개발 화면" })).toBeNull();
  });
});
