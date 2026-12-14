import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StudioView from "@/components/unified/StudioView";
import { DevAiProvider } from "@/components/unified/useDevAi";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";

/**
 * 문제 추출 ↔ 기출분석(검토서 §6 A안 · 원장님 2026-12-07 «길의 모양» 안 1).
 * - 문제 추출 → 기출분석 [기출분석 하기]는 걷었다(원장님 2026-12-14 «기출만 추출하는 게 아니다»). 원본이 있어도 없다.
 * - 기출분석 시험지에서 연 자료가 아직 없으면(`newDocumentFiles`) 시험지 원본으로 새 작업을 시작한다.
 * 유료 AI 는 부르지 않는다(AI 상태 응답만 돌려준다).
 */
const state = vi.hoisted(() => ({
  saved: null as unknown,
  options: [] as unknown[],
  documentIds: [] as unknown[],
}));
vi.mock("@/components/unified/studioSessionStore", () => ({
  StudioSessionStore: class {
    constructor(_scope?: string, documentId?: string, options?: unknown) {
      state.documentIds.push(documentId);
      state.options.push(options);
    }
    load = async () => state.saved;
    save = async () => {};
    clear = async () => {};
    retain() {}
    release() {}
  },
}));
vi.mock("pdfjs-dist", () => ({
  version: "test",
  GlobalWorkerOptions: {},
  OPS: {},
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async () => ({
        cleanup() {},
        getViewport: ({ scale }: { scale: number }) => ({
          width: 100 * scale,
          height: 140 * scale,
        }),
        getTextContent: async () => ({ items: [] }),
        getOperatorList: async () => ({ fnArray: [], argsArray: [] }),
        render: () => ({ promise: Promise.resolve(), cancel() {} }),
      }),
      loadingTask: { destroy: async () => {} },
    }),
    destroy: async () => {},
  }),
}));
vi.mock("@/components/math/ProblemContent", () => ({
  ProblemContent: ({ content }: { content: string }) => <div>{content}</div>,
}));

beforeEach(() => {
  state.saved = null;
  state.options = [];
  state.documentIds = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        enabled: true,
        mode: "subscription-cli",
        defaultProvider: "codex",
        providers: [
          { id: "codex", label: "Codex", status: "ready", image: true },
        ],
      }),
    ),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy({}, { get: () => vi.fn() }) as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/png;base64,c291cmNl",
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function pdf(name: string) {
  const file = new File(["%PDF"], name, { type: "application/pdf" });
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => new ArrayBuffer(8),
  });
  return file;
}

function open(props: Partial<Parameters<typeof StudioView>[0]> = {}) {
  return render(
    <DevAiProvider>
      <StudioView
        onAdd={vi.fn()}
        onExport={() => {}}
        storageScope="owner-a"
        {...props}
      />
    </DevAiProvider>,
  );
}

async function importPdfs(...names: string[]) {
  const input = screen.getByLabelText("PDF 또는 이미지 파일 가져오기");
  await waitFor(() => expect(input).toBeEnabled());
  await act(async () => {
    fireEvent.change(input, { target: { files: names.map(pdf) } });
  });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "이 순서로 시작 →" }),
    ).toBeEnabled(),
  );
}

const restart = () => screen.getByRole("button", { name: "새로 시작" });
const examButton = () => screen.queryByRole("button", { name: /기출분석/ });

describe("문제 추출에는 [기출분석 하기]가 없다(원장님 2026-12-14)", () => {
  it("원본을 가져와 시작해도 단계 띠에 기출분석 단추가 없다", async () => {
    open();
    await importPdfs("[가람중][2학년][중2-1][25-1-중간].pdf");
    fireEvent.click(screen.getByRole("button", { name: "이 순서로 시작 →" }));
    await waitFor(() => expect(restart()).toBeVisible());
    expect(examButton()).toBeNull();
  });

  it("영어판도 없다", async () => {
    open({ subject: "english" });
    await importPdfs("가람고 영어.pdf");
    fireEvent.click(screen.getByRole("button", { name: "이 순서로 시작 →" }));
    await waitFor(() => expect(restart()).toBeVisible());
    expect(examButton()).toBeNull();
  });
});

describe("기출분석 시험지에서 연 자료 — 없으면 시험지 원본으로 새로", () => {
  it("자료가 아직 없으면 시험지 원본을 가져와 새 작업으로 연다", async () => {
    const newDocumentFiles = vi.fn(async () => [pdf("가람중 중간.pdf")]);
    open({ documentId: "exam-cmb1x2y3z0000abcd1234efgh", newDocumentFiles });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "이 순서로 시작 →" }),
      ).toBeEnabled(),
    );
    expect(newDocumentFiles).toHaveBeenCalledTimes(1);
    expect(state.documentIds).toEqual(["exam-cmb1x2y3z0000abcd1234efgh"]);
    expect(state.options[0]).toMatchObject({
      autoResume: false,
      createIfMissing: true,
    });
    expect(screen.getByText(/원본 1개를 열었습니다/)).toBeInTheDocument();
  });

  it("전에 만든 자료가 있으면 그것을 열고 원본을 다시 가져오지 않는다", async () => {
    const saved: StudioSessionData = {
      sources: [{ id: "s1", name: "예제", kind: "sample", pages: 1 }],
      crops: [],
      sourceId: "s1",
      pageNumber: 1,
      activeCropId: "",
      inspectedPages: {},
      step: "crop",
      grade: "중2",
      level: "secondary",
    };
    state.saved = { data: saved, originals: new Map() };
    const newDocumentFiles = vi.fn(async () => [pdf("가람중 중간.pdf")]);
    open({ documentId: "exam-cmb1x2y3z0000abcd1234efgh", newDocumentFiles });
    await waitFor(() =>
      expect(
        screen.getByText("이전 문제 추출 작업을 복원했습니다."),
      ).toBeInTheDocument(),
    );
    expect(newDocumentFiles).not.toHaveBeenCalled();
  });

  it("원본을 못 가져오면 까닭을 알린다", async () => {
    const newDocumentFiles = vi.fn(async () => {
      throw new Error("시험지 원본을 불러오지 못했습니다.");
    });
    open({ documentId: "exam-cmb1x2y3z0000abcd1234efgh", newDocumentFiles });
    expect(
      await screen.findByText("시험지 원본을 불러오지 못했습니다."),
    ).toBeInTheDocument();
  });

  it("다른 길로 연 작업실은 지금처럼 — 없는 자료를 새로 만들지 않는다", async () => {
    open({ documentId: "doc-1" });
    await waitFor(() => expect(state.options).toHaveLength(1));
    expect(state.options[0]).toEqual({ autoResume: false });
  });
});

describe("영어 «문제 추출»(오늘 영어 · 계획 문서 §4 6단계) — 수학과 같은 규칙", () => {
  it("영어 기출분석 시험지에서 연 자료가 아직 없으면 그 원본으로 새로 — 영어 작업 종류 그대로", async () => {
    const newDocumentFiles = vi.fn(async () => [pdf("가람고 영어.pdf")]);
    open({
      subject: "english",
      documentId: "exam-cmb1x2y3z0000abcd1234efgh",
      newDocumentFiles,
    });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "이 순서로 시작 →" }),
      ).toBeEnabled(),
    );
    expect(newDocumentFiles).toHaveBeenCalledTimes(1);
    expect(state.documentIds).toEqual(["exam-cmb1x2y3z0000abcd1234efgh"]);
    expect(state.options[0]).toMatchObject({
      autoResume: false,
      kind: "englishExtraction",
      createIfMissing: true,
    });
  });
});
