import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StudioView from "@/components/unified/StudioView";
import { DevAiProvider } from "@/components/unified/useDevAi";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";
import type { StudioCrop } from "@/components/unified/studioHelpers";

/**
 * 원장님 2026-12-08 «시험지 축소 확대가 되도록 … 컨트롤+스크롤 (맥윈도우 관계없이) … 시험지 파일명을
 * 축소하고 그 우측에 확대비율을 수기로도 지정가능하게 하고 컨트롤 + 휠(스크롤)로 크기 축소 손쉽게».
 * 수학 · 영어 «문제 추출»은 같은 부품(`StudioView`)이라 한 번에 바뀐다 — 여기서는 수학판으로 본다.
 *
 * ⑴ 확대 칸은 파일 고르기 바로 오른쪽(학년보다 앞) — ② 잘라내기에서만. 쪽 이동 묶음에는 없다
 * ⑵ 숫자 입력(25~400) — Enter · blur 로 적용, 잘못된 값은 직전 값으로 되돌린다
 * ⑶ 고르기 «전체 보기 · 너비 맞춤 · …» 는 그대로, 직접 넣은 값은 «직접 n%» 로 드러낸다
 * ⑷ Ctrl(맥 ⌘) + 휠 — 브라우저 확대를 막고(비수동 리스너) 곱셈으로 바꾼다. 그냥 휠은 스크롤
 * ⑸ 포인터 아래 지면 점이 제자리에 머문다
 * ⑹ 자른 영역은 지면에 대한 비율이라 확대와 무관하다
 */
const saved: { current: Promise<unknown> } = { current: new Promise(() => {}) };
vi.mock("@/components/unified/studioSessionStore", () => ({
  StudioSessionStore: class {
    documentId = "doc-1";
    load = () => saved.current;
    save = () => Promise.resolve();
    clear = () => Promise.resolve();
    retain() {}
    release() {}
  },
}));
vi.mock("@/components/math/ProblemContent", () => ({
  ProblemContent: ({ content }: { content: string }) => <div>{content}</div>,
}));

function crop(id: string, patch: Partial<StudioCrop> = {}): StudioCrop {
  return {
    id,
    sourceId: "s1",
    sourceLabel: "예제",
    page: 1,
    rect: { x: 0.1, y: 0.1, width: 0.8, height: 0.3 },
    image: "data:image/png;base64,Y3JvcA==",
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "중2",
    mode: "image",
    added: false,
    ...patch,
  };
}

const observers: {
  target: Element;
  callback: (entries: unknown[]) => void;
}[] = [];
beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(readonly callback: (entries: unknown[]) => void) {}
      observe(target: Element) {
        observers.push({ target, callback: this.callback });
      }
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy({}, { get: () => vi.fn() }) as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/png;base64,c291cmNl",
  );
  // 유료 AI 는 부르지 않는다 — POST 는 끝나지 않는 약속으로 붙잡아 둔다.
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") return new Promise<Response>(() => {});
      return Response.json({
        enabled: true,
        mode: "subscription-cli",
        defaultProvider: "codex",
        providers: [
          {
            id: "codex",
            label: "Codex",
            status: "ready",
            detail: "사용 가능",
            image: true,
          },
        ],
      });
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  saved.current = new Promise(() => {});
});

async function openStudio(patch: Partial<StudioSessionData> = {}) {
  saved.current = Promise.resolve({
    data: {
      sources: [
        {
          id: "s1",
          name: "경명여고1-1기말.pdf",
          kind: "sample",
          pages: 1,
        },
      ],
      crops: [crop("c1")],
      sourceId: "s1",
      pageNumber: 1,
      activeCropId: "c1",
      inspectedPages: {},
      step: "crop",
      grade: "중2",
      level: "secondary",
      ...patch,
    } satisfies StudioSessionData,
    originals: new Map(),
  });
  const view = render(
    <DevAiProvider>
      <StudioView
        onAdd={() => {}}
        onExport={() => {}}
        canExport
        storageScope="owner-a"
      />
    </DevAiProvider>,
  );
  await screen.findByText("이전 문제 추출 작업을 복원했습니다.");
  // 검수 단계에는 자르기 지면이 없다 — 잘라내기에서만 쪽 그림이 서기를 기다린다.
  if (patch.step !== "review")
    await screen.findByRole("group", { name: "문제 자르기 영역" });
  return view;
}

const input = () =>
  screen.getByLabelText<HTMLInputElement>("원본 확대 비율(%)");
const select = () => screen.getByLabelText<HTMLSelectElement>("원본 확대 비율");
/** 쪽 그림 칸(`pageSizer`) — 폭이 확대 비율이다. */
const sizer = () =>
  screen.getByRole("group", { name: "문제 자르기 영역" }).parentElement!;
/** 스크롤 칸(`pageViewport`) — 휠을 받는다. */
const viewport = () => sizer().parentElement!;

/** 숫자 칸에 적고 Enter. */
function typeZoom(text: string, commit: "Enter" | "blur" = "Enter") {
  fireEvent.focus(input());
  fireEvent.change(input(), { target: { value: text } });
  if (commit === "Enter") fireEvent.keyDown(input(), { key: "Enter" });
  else fireEvent.blur(input());
}

/** 확대를 바꾸는 휠 — fireEvent 는 취소되지 않았을 때만 true 를 돌려준다. */
const wheel = (init: WheelEventInit, target: Element = viewport()) =>
  fireEvent.wheel(target, init);

describe("⑴ 확대 칸은 파일 고르기 바로 오른쪽", () => {
  it("파일 고르기의 바로 뒤 형제 칸이고, 학년이 그 뒤에 온다", async () => {
    const { container } = await openStudio();
    const picker = container.querySelector<HTMLElement>(
      "[data-studio-band-tools]",
    )!;
    const zoomBox = picker.nextElementSibling as HTMLElement;
    expect(zoomBox).not.toBeNull();
    expect(within(zoomBox).getByLabelText("원본 확대 비율(%)")).toBe(input());
    expect(within(zoomBox).getByLabelText("원본 확대 비율")).toBe(select());
    const grade = zoomBox.nextElementSibling as HTMLElement;
    expect(within(grade).getByLabelText("시험지 학년")).toBeInTheDocument();
  });

  it("쪽 이동 묶음에는 확대 칸이 없다", async () => {
    const { container } = await openStudio();
    const tools = container.querySelector<HTMLElement>(
      "[data-studio-page-tools]",
    )!;
    expect(within(tools).queryByLabelText("원본 확대 비율")).toBeNull();
    expect(within(tools).queryByLabelText("원본 확대 비율(%)")).toBeNull();
  });

  it("② 문항 검토 단계에는 없다 — 잘라내기에서만 선다", async () => {
    await openStudio({ step: "review" });
    expect(screen.queryByLabelText("원본 확대 비율")).toBeNull();
    expect(screen.queryByLabelText("원본 확대 비율(%)")).toBeNull();
  });

  it("처음은 너비 맞춤(100)이다", async () => {
    await openStudio();
    expect(input()).toHaveValue("100");
    expect(select()).toHaveValue("100");
    expect(sizer().style.width).toBe("100%");
  });

  it("숫자 칸은 숫자 자판을 띄운다", async () => {
    await openStudio();
    expect(input()).toHaveAttribute("inputmode", "numeric");
  });
});

describe("⑵ 숫자 입력", () => {
  it("150 + Enter 로 쪽 그림 폭이 150% 가 된다", async () => {
    await openStudio();
    typeZoom("150");
    expect(sizer().style.width).toBe("150%");
    expect(input()).toHaveValue("150");
    expect(select()).toHaveValue("150");
  });

  it("칸을 벗어날 때(blur)도 적용한다", async () => {
    await openStudio();
    typeZoom("75", "blur");
    expect(sizer().style.width).toBe("75%");
  });

  it("«%» 를 붙여 적어도 받는다", async () => {
    await openStudio();
    typeZoom("180%");
    expect(sizer().style.width).toBe("180%");
  });

  it("경계 25 · 400 은 받는다", async () => {
    await openStudio();
    typeZoom("25");
    expect(sizer().style.width).toBe("25%");
    typeZoom("400");
    expect(sizer().style.width).toBe("400%");
  });

  it.each(["401", "500", "24", "0", "abc", "", "-50", "1e2"])(
    "범위 밖 · 글자 «%s» 는 직전 값으로 되돌린다",
    async (bad) => {
      await openStudio();
      typeZoom("150");
      typeZoom(bad);
      expect(sizer().style.width).toBe("150%");
      expect(input()).toHaveValue("150");
    },
  );

  it("Esc 는 적던 것을 버리고 직전 값을 보인다", async () => {
    await openStudio();
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: "33" } });
    expect(input()).toHaveValue("33");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input()).toHaveValue("100");
    expect(sizer().style.width).toBe("100%");
  });

  it("적는 동안에는 적용하지 않는다 — Enter · blur 에서만", async () => {
    await openStudio();
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: "2" } });
    expect(sizer().style.width).toBe("100%");
    fireEvent.change(input(), { target: { value: "20" } });
    expect(sizer().style.width).toBe("100%");
  });
});

describe("⑶ 고르기", () => {
  it("선택지는 전체 보기 · 75% · 너비 맞춤 · 125% · 150% · 200% 그대로다", async () => {
    await openStudio();
    expect(
      within(select())
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["전체 보기", "75%", "너비 맞춤", "125%", "150%", "200%"]);
  });

  it("200% 를 고르면 폭이 200% 이고 숫자 칸도 따라간다", async () => {
    await openStudio();
    fireEvent.change(select(), { target: { value: "200" } });
    expect(sizer().style.width).toBe("200%");
    expect(input()).toHaveValue("200");
  });

  it("직접 넣은 값이 목록에 없으면 «직접 n%» 가 골라진 채 보인다", async () => {
    await openStudio();
    typeZoom("110");
    const chosen = within(select()).getByRole("option", { selected: true });
    expect(chosen).toHaveTextContent("직접 110%");
    // 목록 차례를 지킨다 — 너비 맞춤(100) 과 125% 사이
    expect(
      within(select())
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "전체 보기",
      "75%",
      "너비 맞춤",
      "직접 110%",
      "125%",
      "150%",
      "200%",
    ]);
  });

  it("목록에 있는 값을 적으면 «직접» 선택지는 서지 않는다", async () => {
    await openStudio();
    typeZoom("125");
    expect(within(select()).queryByText(/^직접/)).toBeNull();
    expect(select()).toHaveValue("125");
  });

  it("전체 보기는 지금처럼 쪽 전체가 칸에 들어오는 픽셀 폭이고, 숫자 칸은 그때의 비율을 보인다", async () => {
    await openStudio();
    // 스크롤 칸 안쪽이 800 x 600 — 예제 지면은 3:4 (세로로 긴 쪽)
    act(() => {
      for (const { target, callback } of observers)
        if (target === viewport())
          callback([{ contentRect: { width: 800, height: 600 } }]);
    });
    fireEvent.change(select(), { target: { value: "0" } });
    // min(800 - 24, (600 - 24) * 0.75) = 432 → 너비 맞춤(800)의 54% — 높이가 먼저 막혀 쪽 한 장이 다 보인다
    expect(sizer().style.width).toBe("432px");
    expect(select()).toHaveValue("0");
    expect(input()).toHaveValue("54");
  });
});

describe("⑷ Ctrl(맥 ⌘) + 휠", () => {
  it("Ctrl + 휠 위로 → 커지고 브라우저 확대는 막는다", async () => {
    await openStudio();
    const notPrevented = wheel({ ctrlKey: true, deltaY: -100 });
    expect(notPrevented).toBe(false);
    // 한 칸(100px) 에 약 10%
    expect(sizer().style.width).toBe("110%");
    expect(input()).toHaveValue("110");
  });

  it("Ctrl + 휠 아래로 → 작아진다", async () => {
    await openStudio();
    const notPrevented = wheel({ ctrlKey: true, deltaY: 100 });
    expect(notPrevented).toBe(false);
    expect(sizer().style.width).toBe("91%");
  });

  it("맥의 ⌘ + 휠도 받는다", async () => {
    await openStudio();
    const notPrevented = wheel({ metaKey: true, deltaY: -100 });
    expect(notPrevented).toBe(false);
    expect(sizer().style.width).toBe("110%");
  });

  it("그냥 휠은 막지 않고 배율도 안 바꾼다 — 지금처럼 스크롤한다", async () => {
    await openStudio();
    const notPrevented = wheel({ deltaY: -100 });
    expect(notPrevented).toBe(true);
    expect(sizer().style.width).toBe("100%");
  });

  it("Shift 만 눌렀을 때도 배율은 그대로다", async () => {
    await openStudio();
    expect(wheel({ shiftKey: true, deltaY: -100 })).toBe(true);
    expect(sizer().style.width).toBe("100%");
  });

  it("곱셈으로 바꾼다 — 같은 입력을 거듭하면 비율로 커진다", async () => {
    await openStudio();
    wheel({ ctrlKey: true, deltaY: -100 });
    wheel({ ctrlKey: true, deltaY: -100 });
    // 100 → 110 → 121
    expect(sizer().style.width).toBe("121%");
  });

  it("트랙패드 오므리기처럼 작은 deltaY 가 연달아 와도 쌓인다", async () => {
    await openStudio();
    for (let i = 0; i < 20; i += 1) wheel({ ctrlKey: true, deltaY: -5 });
    // 20 x 5 = 100px → 약 10% (소수는 쌓아 두었다가 반올림해 보인다)
    expect(sizer().style.width).toBe("110%");
  });

  it("범위는 25% ~ 400% 이고, 끝에서도 브라우저 확대는 막는다", async () => {
    await openStudio();
    for (let i = 0; i < 60; i += 1)
      expect(wheel({ ctrlKey: true, deltaY: -100 })).toBe(false);
    expect(sizer().style.width).toBe("400%");
    for (let i = 0; i < 80; i += 1)
      expect(wheel({ ctrlKey: true, deltaY: 100 })).toBe(false);
    expect(sizer().style.width).toBe("25%");
  });

  it("전체 보기에서 시작하면 그때 실제로 보이던 비율에서 출발한다", async () => {
    await openStudio();
    act(() => {
      for (const { target, callback } of observers)
        if (target === viewport())
          callback([{ contentRect: { width: 800, height: 600 } }]);
    });
    fireEvent.change(select(), { target: { value: "0" } });
    expect(input()).toHaveValue("54");
    wheel({ ctrlKey: true, deltaY: -100 });
    // 54 → 59.4 → 59 (너비 맞춤 100 에서가 아니라 보이던 54 에서 출발)
    expect(sizer().style.width).toBe("59%");
    expect(select()).toHaveValue("59");
  });

  it("줄 단위 휠(deltaMode 1 — 파이어폭스 마우스)도 한 칸 약 10% 다", async () => {
    await openStudio();
    wheel({ ctrlKey: true, deltaMode: 1, deltaY: -3 });
    expect(sizer().style.width).toBe("110%");
  });

  it("휠 한 번이 아무리 커도 한 번에 한 칸 남짓만 바뀐다", async () => {
    await openStudio();
    wheel({ ctrlKey: true, deltaY: -5000 });
    const next = Number.parseInt(sizer().style.width, 10);
    expect(next).toBeGreaterThan(100);
    expect(next).toBeLessThanOrEqual(140);
  });

  it("원본이 없으면 휠을 받는 칸 자체가 없어 아무 일도 없다", async () => {
    saved.current = Promise.resolve(null);
    render(
      <DevAiProvider>
        <StudioView
          onAdd={() => {}}
          onExport={() => {}}
          canExport
          storageScope="owner-a"
        />
      </DevAiProvider>,
    );
    expect(() =>
      fireEvent.wheel(document.body, { ctrlKey: true, deltaY: -100 }),
    ).not.toThrow();
  });
});

describe("⑸ 포인터 아래 지면 점이 제자리에 머문다", () => {
  /**
   * 레이아웃 대역 — 스크롤 칸은 (0,0), 쪽 그림 칸은 폭 = 1000px x 배율, 높이 = 폭의 절반,
   * 위쪽 여백 50px, 왼쪽은 스크롤만큼 밀린다.
   */
  function fakeLayout() {
    const page = sizer();
    const scroller = viewport();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const rect = (
          left: number,
          top: number,
          width: number,
          height: number,
        ) =>
          ({
            x: left,
            y: top,
            left,
            top,
            right: left + width,
            bottom: top + height,
            width,
            height,
            toJSON() {},
          }) as DOMRect;
        if (this === page) {
          const width = (Number.parseFloat(page.style.width) / 100) * 1000;
          return rect(
            -scroller.scrollLeft,
            50 - scroller.scrollTop,
            width,
            width / 2,
          );
        }
        if (this === scroller) return rect(0, 0, 1000, 600);
        return rect(0, 0, 0, 0);
      },
    );
  }

  it("커질 때 포인터 아래 점이 그 자리에 있도록 스크롤을 보정한다", async () => {
    await openStudio();
    fakeLayout();
    // 포인터 (400, 100): 쪽 그림 칸 기준 (0.4, 0.1)
    wheel({ ctrlKey: true, deltaY: -100, clientX: 400, clientY: 100 });
    expect(sizer().style.width).toBe("110%");
    // 새 폭 1100 → 점의 화면 x = -scrollLeft + 440 = 400, y = 50 - scrollTop + 55 = 100
    expect(viewport().scrollLeft).toBeCloseTo(40, 5);
    expect(viewport().scrollTop).toBeCloseTo(5, 5);
  });

  it("작아질 때도 같다", async () => {
    await openStudio();
    typeZoom("200");
    fakeLayout();
    viewport().scrollLeft = 300;
    viewport().scrollTop = 80;
    // 포인터 (500, 200): 칸 위 x = 500 + 300 = 800 / 2000 = 0.4 · y = (200 + 80 - 50) / 1000 = 0.23
    wheel({ ctrlKey: true, deltaY: 100, clientX: 500, clientY: 200 });
    const percent = Number.parseFloat(sizer().style.width);
    expect(percent).toBe(182);
    const width = (percent / 100) * 1000;
    // 되돌아온 점의 화면 위치가 포인터와 같다
    expect(-viewport().scrollLeft + 0.4 * width).toBeCloseTo(500, 3);
    expect(50 - viewport().scrollTop + 0.23 * (width / 2)).toBeCloseTo(200, 3);
  });

  it("고르기로 바꿀 때는 보던 칸의 가운데를 지킨다", async () => {
    await openStudio();
    fakeLayout();
    // 가운데 (500, 300): 쪽 그림 칸 기준 (0.5, (300 - 50) / 500 = 0.5)
    fireEvent.change(select(), { target: { value: "200" } });
    expect(sizer().style.width).toBe("200%");
    expect(-viewport().scrollLeft + 0.5 * 2000).toBeCloseTo(500, 3);
    expect(50 - viewport().scrollTop + 0.5 * 1000).toBeCloseTo(300, 3);
  });
});

describe("⑹ 자른 영역은 확대와 무관한 비율이다", () => {
  it("확대 200% 에서 끌어 잘라도 영역은 지면 대비 비율로 선다", async () => {
    await openStudio({ crops: [], activeCropId: "" });
    typeZoom("200");
    const surface = screen.getByRole("group", { name: "문제 자르기 영역" });
    // 확대된 지면 — 화면에서 2000 x 1000
    vi.spyOn(surface, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 2000,
      bottom: 1000,
      width: 2000,
      height: 1000,
      toJSON() {},
    });
    surface.setPointerCapture = () => {};
    surface.releasePointerCapture = () => {};
    surface.hasPointerCapture = () => false;
    const pointer = (
      type: "pointerdown" | "pointermove",
      x: number,
      y: number,
    ) => {
      const event = createEvent[
        type === "pointerdown" ? "pointerDown" : "pointerMove"
      ](surface, { clientX: x, clientY: y, button: 0, pointerId: 1 });
      Object.defineProperty(event, "isPrimary", { value: true });
      Object.defineProperty(event, "pointerId", { value: 1 });
      Object.defineProperty(event, "clientX", { value: x });
      Object.defineProperty(event, "clientY", { value: y });
      Object.defineProperty(event, "button", { value: 0 });
      fireEvent(surface, event);
    };
    // 처음 도구는 «문제 추가»(드래그로 새 영역)다.
    pointer("pointerdown", 200, 100);
    pointer("pointermove", 1000, 500);
    const box = surface.querySelector<HTMLElement>("[style*='left']");
    // 200/2000 = 10% · 100/1000 = 10% · 폭 (1000-200)/2000 = 40% · 높이 (500-100)/1000 = 40%
    expect(box?.style.left).toBe("10%");
    expect(box?.style.top).toBe("10%");
    expect(box?.style.width).toBe("40%");
    expect(box?.style.height).toBe("40%");
  });
});
