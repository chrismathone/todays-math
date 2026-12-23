import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import EnglishStudio from "@/components/english/EnglishStudio";
import ListeningMaker from "@/components/english/maker/ListeningMaker";
import ListeningStudio from "@/components/english/listening/ListeningStudio";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import { englishListeningFixture } from "@/mocks/englishListeningFixture";

const base = "/api/english/listening";

/** 저장한 것을 그대로 돌려주는 서버 */
function server(opened?: ListeningSetDetail["document"]) {
  const document = englishListeningFixture();
  let detail: ListeningSetDetail = {
    id: document.id,
    revision: 1,
    document: opened ?? {
      ...document,
      title: "",
      groups: [],
      rightsReview: null,
    },
    publications: [],
    mediaUrlsByAssetId: {},
  };
  const writes: { url: string; method: string; body: any }[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  const fetcher = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    if (method !== "GET") {
      const body = JSON.parse(init.body as string);
      writes.push({ url, method, body });
      if (method === "PATCH")
        detail = {
          ...detail,
          revision: detail.revision + 1,
          document: {
            ...detail.document,
            title: body.title,
            level: body.level,
            rights: body.rights,
            rightsReview: null,
            provenance: { ...detail.document.provenance, basis: body.basis },
            groups: body.groups.map((group: object) => ({
              ...group,
              reviews: { content: null, audio: null, alignment: null },
            })),
          },
        };
      if (url.endsWith("/review"))
        detail = {
          ...detail,
          revision: detail.revision + 1,
          document: {
            ...detail.document,
            rightsReview: {
              confirmedBy: detail.document.ownerId,
              confirmedAt: "2026-12-22T00:00:00.000Z",
              basis: body.basis,
            },
          },
        };
      if (url.endsWith("/ready"))
        detail = {
          ...detail,
          revision: detail.revision + 1,
          publications: [
            { document: detail.document },
          ] as ListeningSetDetail["publications"],
        };
      return Response.json({ data: detail });
    }
    if (url.startsWith(`${base}/sets/`)) return Response.json({ data: detail });
    return Response.json({ data: [] });
  });
  vi.stubGlobal("fetch", fetcher);
  return { writes, fetcher, id: document.id };
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(window, "confirm").mockReturnValue(false);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const writeByHand = () => fireEvent.click(screen.getByLabelText("직접 쓰기"));

describe("만들기 · 듣기", () => {
  it("빈 묶음과 보기 다섯짜리 문항으로 시작해 대본 · 문항 · 정답을 저장하고 영어듣기로 잇는다", async () => {
    const { writes, id } = server();
    const open = vi.fn();
    render(<ListeningMaker active onOpenListening={open} />);
    writeByHand();
    await screen.findByLabelText("묶음 1 영어 대본");
    expect(
      screen.queryByRole("button", { name: "영어듣기에서 열기" }),
    ).toBeNull();
    type("자료 제목", "토요일 약속");
    type("묶음 1 영어 대본", "M: Are you free?");
    type("묶음 1 문항 1 문제", "남자가 묻는 것은?");
    for (const n of [1, 2, 3, 4, 5])
      type(`묶음 1 문항 1 보기 ${n}`, `보기 ${n}`);
    fireEvent.click(screen.getByLabelText("묶음 1 문항 1 정답 2"));
    fireEvent.click(
      screen.getByRole("button", { name: "묶음 1 문항 1 근거 구간 추가" }),
    );
    type("묶음 1 문항 1 근거 1 시작", "0:07");
    type("묶음 1 문항 1 근거 1 끝", "0:14");
    fireEvent.click(screen.getByRole("button", { name: "초안 저장" }));
    expect(await screen.findByText("초안을 저장했습니다.")).toBeVisible();

    const patch = writes.find((write) => write.method === "PATCH")!.body;
    expect(patch.expectedRevision).toBe(1);
    expect(patch.groups).toHaveLength(1);
    expect(patch.groups[0].transcript).toMatchObject({
      text: "M: Are you free?",
      spokenText: "M: Are you free?",
    });
    const [question] = patch.groups[0].questions;
    expect(question.choices).toHaveLength(5);
    expect(question.answerChoiceId).toBe(question.choices[1].id);
    expect(question.evidence).toEqual([{ startMs: 7000, endMs: 14000 }]);

    fireEvent.click(screen.getByRole("button", { name: "영어듣기에서 열기" }));
    expect(open).toHaveBeenCalledWith(id);
  });

  it("«확인 끝 · 과제에 쓰기» 한 번으로 끝낸다 — 모자란 것이 있으면 무엇인지 알리고 보내지 않는다", async () => {
    const full = englishListeningFixture();
    const { writes } = server(full);
    render(<ListeningMaker active openRequest={{ id: full.id, version: 1 }} />);
    const button = await screen.findByRole("button", {
      name: "확인 끝 · 과제에 쓰기",
    });
    fireEvent.click(button);
    expect(
      await screen.findByText(/영어듣기 «듣기 문항»에서 담아 출제하세요/),
    ).toBeVisible();
    expect(screen.getByText("과제에 쓸 수 있음")).toBeVisible();
    expect(writes.map(({ url }) => url)).toEqual([
      `${base}/sets/${full.id}/ready`,
    ]);

    // 고치면 다시 확인해야 한다 — 정답이 빠졌으니 저장만 하고 까닭을 알린다
    type("묶음 1 문항 1 문제", "");
    fireEvent.click(
      screen.getByRole("button", { name: "확인 끝 · 과제에 쓰기" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "자료 정보에서 출처와 사용 권리를 먼저 확인해 주세요.",
    );
    expect(writes.filter(({ url }) => url.endsWith("/ready"))).toHaveLength(1);
  });

  it("발음용 대본은 따로 쓴 뒤에는 영어 대본을 따라가지 않는다", async () => {
    server();
    render(<ListeningMaker active />);
    writeByHand();
    await screen.findByLabelText("묶음 1 영어 대본");
    type("묶음 1 영어 대본", "A");
    fireEvent.click(screen.getByRole("button", { name: "따로 쓰기" }));
    type("묶음 1 발음용 대본", "ei");
    type("묶음 1 영어 대본", "B");
    expect(screen.getByLabelText("묶음 1 발음용 대본")).toHaveValue("ei");
  });

  it("음원은 원본 보관과 사용 권리를 확인한 뒤에만 올린다 — 근거를 고치면 다시 닫힌다", async () => {
    const { writes } = server();
    render(<ListeningMaker active />);
    writeByHand();
    await screen.findByLabelText("묶음 1 영어 대본");
    const upload = () => screen.getByRole("button", { name: "음원 올리기" });
    expect(upload()).toBeDisabled();
    type("제작 출처·사용 허락 근거", "직접 작성 · 직접 녹음");
    fireEvent.click(screen.getByLabelText("원본 보관"));
    const confirm = screen.getByRole("button", { name: "저장하고 권리 확인" });
    expect(confirm).toBeDisabled();
    fireEvent.click(
      screen.getByLabelText("적은 출처와 사용 허락을 직접 확인했습니다"),
    );
    fireEvent.click(confirm);
    expect(await screen.findByText("사용 권리 확인됨")).toBeVisible();
    expect(writes.at(-1)).toMatchObject({
      body: { kind: "rights", basis: "직접 작성 · 직접 녹음" },
    });
    await waitFor(() => expect(upload()).toBeEnabled());
    type("제작 출처·사용 허락 근거", "바꾼 근거");
    expect(upload()).toBeDisabled();
  });

  it("방식을 문제지 PDF 로 바꿔도 쓰던 대본이 남는다", async () => {
    server();
    render(<ListeningMaker active />);
    writeByHand();
    await screen.findByLabelText("묶음 1 영어 대본");
    type("묶음 1 영어 대본", "남길 대본");
    fireEvent.click(screen.getByLabelText("문제지 PDF"));
    expect(
      await screen.findByRole("heading", {
        name: "직접 제작한 듣기 자료 등록",
      }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "초안 저장" })).toBeNull();
    fireEvent.click(screen.getByLabelText("직접 쓰기"));
    expect(screen.getByLabelText("묶음 1 영어 대본")).toHaveValue("남길 대본");
  });
});

describe("문제 제작의 지문 | 듣기", () => {
  function studio(menus: WorkspaceMenu[]) {
    render(
      <EnglishStudio
        view="english-maker"
        allowedMenus={menus}
        newExamOpen={false}
        onNavigate={vi.fn()}
        onNewExam={vi.fn()}
        onNewExamClose={vi.fn()}
        onSetOpened={vi.fn()}
        onNotice={vi.fn()}
      />,
    );
  }
  it("영어듣기 권한이 없으면 듣기가 없다", async () => {
    server();
    studio(["english-maker"]);
    await screen.findByRole("heading", { name: "문제 제작" });
    expect(screen.queryByRole("group", { name: "만들 문제" })).toBeNull();
  });
  it("듣기로 갔다 와도 쓰던 지문이 남는다", async () => {
    server();
    studio(["english-maker", "english-listening"]);
    const source = await screen.findByRole("textbox", { name: /원문/ });
    fireEvent.change(source, { target: { value: "Keep this passage." } });
    fireEvent.click(screen.getByRole("button", { name: "듣기" }));
    fireEvent.click(await screen.findByLabelText("직접 쓰기"));
    type(
      (await screen.findByLabelText("묶음 1 영어 대본")).getAttribute(
        "aria-label",
      )!,
      "Keep this script.",
    );
    fireEvent.click(screen.getByRole("button", { name: "지문" }));
    expect(screen.getByRole("textbox", { name: /원문/ })).toHaveValue(
      "Keep this passage.",
    );
    fireEvent.click(screen.getByRole("button", { name: "듣기" }));
    expect(screen.getByLabelText("묶음 1 영어 대본")).toHaveValue(
      "Keep this script.",
    );
  });
});

it("연습 스위치가 켜져도 연 자료에서 «과제와 결과»로 갈 수 있다", async () => {
  const { id, fetcher } = server();
  render(<ListeningStudio practice openSetRequest={{ id, version: 1 }} />);
  await screen.findByRole("heading", { name: "교사 검수와 발행" });
  fireEvent.click(screen.getByRole("button", { name: "과제와 결과" }));
  await waitFor(() =>
    expect(
      fetcher.mock.calls.some(([url]) => String(url) === `${base}/assignments`),
    ).toBe(true),
  );
  expect(screen.getByRole("button", { name: "듣기 자료" })).toBeVisible();
});
