import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PrivateLibrary from "@/components/unified/PrivateLibrary";
import { PrivateCloudClient } from "@/components/unified/privateCloudClient";
import { privateServer, sessionData } from "../fixtures/privateCloud";

/**
 * 영어 «내 시험지»의 계정 자료(2026-12-08 원장님 승인 «영어 작업도 계정에»). 수학 내 시험지와 같은 부품(`PrivateLibrary`)을
 * 영어 종류만 보이게 띄운다 — 줄 · 정보 · 수정 · 삭제 · 이어서 작업이 수학과 같다. 수학 자료는 영어 목록에, 영어 자료는
 * 수학 목록에 서지 않는다. 영어에 없는 것(태그 · 반에 내기 · 작업 파일 불러오기 · 새 시험지)은 세우지 않는다.
 */
beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
const row = (title: string) =>
  within(screen.getByRole("button", { name: `${title} 열기` }).closest("tr")!);

async function seed() {
  const server = privateServer();
  const client = new PrivateCloudClient("owner-a", server.transport);
  await client.save(
    "math-sheet",
    "draft",
    "수학 시험지",
    { problems: [] },
    null,
  );
  await client.save(
    "math-work",
    "extraction",
    "수학 추출",
    { data: sessionData(), assets: {} },
    null,
  );
  await client.save(
    "en-sheet",
    "englishDraft",
    "영어 시험지 한 장",
    { problems: [{ id: "p1" }, { id: "p2" }] },
    null,
  );
  await client.save(
    "en-work",
    "englishExtraction",
    "영진고 영어 추출",
    { data: sessionData("영진고.pdf"), assets: {} },
    null,
  );
  vi.stubGlobal("fetch", server.transport);
  return server;
}

describe("영어 «내 시험지» — 계정에 저장한 영어 작업 · 시험지", () => {
  it("영어 종류만 수학과 같은 줄로 보이고, 열면 영어 작업 · 영어 ④ 로 연다", async () => {
    await seed();
    const openDraft = vi.fn();
    const openExtraction = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={openDraft}
        onOpenExtraction={openExtraction}
      />,
    );
    await screen.findByRole("button", { name: "영진고 영어 추출 열기" });
    expect(
      screen.getByRole("region", { name: "계정에 저장한 영어 자료" }),
    ).toBeVisible();
    // 수학 자료는 영어 목록에 없다
    expect(
      screen.queryByRole("button", { name: "수학 시험지 열기" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "수학 추출 열기" })).toBeNull();
    expect(row("영진고 영어 추출").getByText("추출한 자료")).toBeVisible();
    expect(row("영어 시험지 한 장").getByText("시험지")).toBeVisible();
    // 문항 수는 담은 문항 수(수학 시험지와 같은 셈)
    expect(row("영어 시험지 한 장").getAllByRole("cell")[3]).toHaveTextContent(
      "2문항",
    );
    // 종류는 영어 둘 · 태그 칸은 없다(영어 자료에는 태그가 없다)
    const kind = screen.getByRole("combobox", { name: "자료 종류" });
    expect(
      within(kind)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["전체 자료 (2)", "시험지 (1)", "추출한 자료 (1)"]);
    expect(screen.queryByRole("combobox", { name: "태그" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "작업 파일 불러오기" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "새 시험지" })).toBeNull();
    expect(screen.queryByRole("button", { name: "반에 내기" })).toBeNull();
    fireEvent.change(kind, { target: { value: "englishExtraction" } });
    expect(
      screen.queryByRole("button", { name: "영어 시험지 한 장 열기" }),
    ).toBeNull();
    fireEvent.change(kind, { target: { value: "all" } });

    fireEvent.click(
      row("영진고 영어 추출").getByRole("button", { name: /열기$/ }),
    );
    await waitFor(() => expect(openExtraction).toHaveBeenCalledWith("en-work"));
    fireEvent.click(
      row("영어 시험지 한 장").getByRole("button", { name: /열기$/ }),
    );
    await waitFor(() => expect(openDraft).toHaveBeenCalledWith("en-sheet"));
    // 수정 아이콘의 풀이 — 수학 같은 종류와 같다
    expect(
      row("영진고 영어 추출").getByRole("button", {
        name: "영진고 영어 추출 수정",
      }),
    ).toHaveAttribute("title", "수정 · 문항 검토 열기");
    expect(
      row("영어 시험지 한 장").getByRole("button", {
        name: "영어 시험지 한 장 수정",
      }),
    ).toHaveAttribute("title", "수정 · 출력 설정 열기");
  });

  it("수학 «내 시험지»에는 영어 자료가 없다", async () => {
    await seed();
    render(
      <PrivateLibrary
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
      />,
    );
    await screen.findByRole("button", { name: "수학 추출 열기" });
    expect(
      screen.getByRole("button", { name: "수학 시험지 열기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "영진고 영어 추출 열기" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "영어 시험지 한 장 열기" }),
    ).toBeNull();
  });

  it("이름 바꾸기 · 삭제는 수학과 같다 — 삭제한 뒤 뒷정리에 영어 종류가 간다", async () => {
    const server = await seed();
    const deleted = vi.fn();
    render(
      <PrivateLibrary
        product="english"
        storageScope="owner-a"
        canExport
        canStudio
        onOpenDraft={vi.fn()}
        onOpenExtraction={vi.fn()}
        onDeleted={deleted}
      />,
    );
    await screen.findByRole("button", { name: "영어 시험지 한 장 열기" });
    fireEvent.click(
      row("영어 시험지 한 장").getByRole("button", {
        name: "영어 시험지 한 장 정보",
      }),
    );
    const name = await screen.findByRole("textbox", { name: "자료 이름" });
    // 시험지 이름 상한은 수학 시험지와 같은 80자
    expect(name).toHaveAttribute("maxLength", "80");
    expect(screen.getByRole("dialog")).toHaveTextContent("시험지");
    fireEvent.change(name, { target: { value: "1학기 영어" } });
    fireEvent.click(screen.getByRole("button", { name: "이름 저장" }));
    await screen.findByRole("button", { name: "1학기 영어 열기" });
    expect(server.documents.get("owner-a:en-sheet")?.title).toBe("1학기 영어");
    expect(server.documents.get("owner-a:en-sheet")?.payload.title).toBe(
      "1학기 영어",
    );

    fireEvent.click(
      row("영진고 영어 추출").getByRole("button", {
        name: "영진고 영어 추출 삭제",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "삭제 확인" }));
    await waitFor(() =>
      expect(deleted).toHaveBeenCalledWith(
        expect.objectContaining({ id: "en-work", kind: "englishExtraction" }),
      ),
    );
    expect(server.documents.has("owner-a:en-work")).toBe(false);
    expect(server.documents.has("owner-a:math-work")).toBe(true);
  });
});
