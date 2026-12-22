import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ListeningStudio from "@/components/english/listening/ListeningStudio";
import ListeningMaker from "@/components/english/maker/ListeningMaker";
import {
  LISTENING_AI_BASIS,
  type ListeningScriptItem,
} from "@/contracts/englishListeningGenerate.contract";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import { englishListeningFixture } from "@/mocks/englishListeningFixture";

const base = "/api/english/listening";
const uuid = () => crypto.randomUUID();
function item(): ListeningScriptItem {
  const lines = (
    [
      ["W", "Where are you going?", "어디 가?"],
      ["M", "To the library.", "도서관에."],
      ["W", "I will join you.", "같이 갈게."],
    ] as const
  ).map(([speaker, text, translation]) => ({
    id: uuid(),
    speaker,
    text,
    translation,
  }));
  return {
    type: "detail",
    prompt: "남자가 가는 곳은?",
    lines,
    choices: ["학교", "도서관", "공원", "집", "병원"],
    answer: 2,
    explanation: "도서관에 간다고 했다.",
    evidenceLineIds: [lines[1].id],
  };
}

type Group = ListeningSetDetail["document"]["groups"][number];
/** 저장 · 권리 · 음성까지 흉내 낸 서버 — 음성은 산 횟수를 센다 */
function server({ items = 1 } = {}) {
  const document = englishListeningFixture();
  let detail: ListeningSetDetail | null = null;
  const log: string[] = [];
  const speech: { groupId: string; difficulty: string; grade: string }[] = [];
  const control = {
    generate: null as Response | null,
    speech: [] as (() => Response | Promise<Response>)[],
    /** 사기는 했는데 응답만 잃는다 */
    loseSpeechResponse: false,
  };
  const fail = (code: string, message: string, status: number, more = {}) =>
    Response.json({ error: { code, message, ...more } }, { status });
  const fetcher = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = String(input);
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body as string) : null;
    log.push(`${method} ${url.replace(base, "").replace(document.id, "ID")}`);
    if (url === `${base}/generate`)
      return (
        control.generate ??
        Response.json({
          data: { title: "도서관", items: Array.from({ length: items }, item) },
          model: { name: "model-x", promptVersion: "v1" },
        })
      );
    if (url === `${base}/generate/speech`) {
      speech.push(body);
      const planned = control.speech.shift();
      if (planned) return planned();
      const group = detail!.document.groups.find(
        ({ id }) => id === body.groupId,
      )!;
      const lines = group.transcript.lines!.map((line, index) => ({
        ...line,
        time: { startMs: index * 1000, endMs: index * 1000 + 800 },
        clipKey: "a".repeat(64),
      }));
      const transcript = { ...group.transcript };
      delete transcript.linesStale;
      const next: Group = {
        ...group,
        audio: { assetId: uuid(), sha256: "b".repeat(64), durationMs: 3000 },
        transcript: { ...transcript, lines },
        questions: group.questions.map((question) => ({
          ...question,
          evidence: [{ startMs: 1000, endMs: 1800 }],
        })),
      };
      detail = {
        ...detail!,
        revision: detail!.revision + 1,
        document: {
          ...detail!.document,
          groups: detail!.document.groups.map((old) =>
            old.id === group.id ? next : old,
          ),
        },
      };
      if (control.loseSpeechResponse) {
        control.loseSpeechResponse = false;
        throw new TypeError("network");
      }
      return Response.json({
        data: {
          setId: detail.id,
          revision: detail.revision,
          group: next,
          boughtLines: 3,
          reusedLines: 0,
          boughtChars: 40,
          voice: { vendor: "x", model: "y" },
        },
      });
    }
    if (url === `${base}/sets` && method === "POST") {
      detail = {
        id: document.id,
        revision: 1,
        document: {
          ...document,
          title: body.title,
          groups: [],
          rightsReview: null,
        },
        publications: [],
        mediaUrlsByAssetId: {},
      };
      return Response.json({ data: detail });
    }
    if (url.endsWith("/review")) {
      detail = {
        ...detail!,
        revision: detail!.revision + 1,
        document: {
          ...detail!.document,
          rightsReview: {
            confirmedBy: document.ownerId,
            confirmedAt: "2026-12-22T00:00:00.000Z",
            basis: body.basis,
          },
        },
      };
      return Response.json({ data: detail });
    }
    if (method === "PATCH") {
      expect(body.expectedRevision).toBe(detail!.revision);
      detail = {
        ...detail!,
        revision: detail!.revision + 1,
        document: {
          ...detail!.document,
          title: body.title,
          level: body.level,
          rights: body.rights,
          provenance: { ...detail!.document.provenance, basis: body.basis },
          groups: body.groups.map((group: Group) => {
            // 서버처럼 «음성을 만든 뒤 글을 고쳤다»를 매긴다
            const old = detail!.document.groups.find(
              ({ id }) => id === group.id,
            );
            const said = (value?: Group) =>
              value?.transcript.lines?.map(({ text }) => text).join("|");
            return {
              ...group,
              transcript: {
                ...group.transcript,
                ...(group.audio && said(old) !== said(group)
                  ? { linesStale: true as const }
                  : {}),
              },
              reviews: { content: null, audio: null, alignment: null },
            };
          }),
        },
      };
      return Response.json({ data: detail });
    }
    if (url === `${base}/sets/${document.id}`)
      return detail
        ? Response.json({ data: detail })
        : fail("NOT_FOUND", "없음", 404);
    return Response.json({ data: [] });
  });
  vi.stubGlobal("fetch", fetcher);
  return {
    log,
    speech,
    control,
    fail,
    id: document.id,
    detail: () => detail!,
  };
}

let confirm: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
async function made() {
  press("만들기");
  await screen.findByLabelText("묶음 1 문장 1 영어");
}

describe("듣기 «AI로 만들기»", () => {
  it("처음 열면 AI로 만들기이고, 고른 조건을 보내 편집 칸을 채운다 — 주제는 비워도 된다", async () => {
    const { log } = server();
    render(<ListeningMaker active defaultGrade="중3" />);
    expect(screen.getByLabelText("AI로 만들기")).toBeChecked();
    expect(screen.getByText("비워도 됩니다")).toBeVisible();
    await made();
    const [, init] = vi.mocked(fetch).mock.calls.at(-1)!;
    const body = JSON.parse(init!.body as string);
    expect(body).toMatchObject({ grade: "중3", difficulty: "mid", count: 5 });
    expect(body).not.toHaveProperty("topic");
    expect(screen.getByLabelText("묶음 1 문장 2 영어")).toHaveValue(
      "To the library.",
    );
    expect(screen.getByLabelText("묶음 1 문장 2 해석")).toHaveValue(
      "도서관에.",
    );
    expect(screen.getByLabelText("묶음 1 문항 1 정답 2")).toBeChecked();
    expect(screen.getByLabelText("묶음 1 문항 1 근거 문장 2")).toBeChecked();
    expect(log).toEqual(["POST /generate"]); // 저장은 하지 않았다
  });

  it("유형이 문항 수보다 많으면 요청하지 않고 까닭을 보인다", () => {
    const { log } = server();
    render(<ListeningMaker active />);
    fireEvent.click(screen.getByLabelText("1문항"));
    press("만들기");
    expect(screen.getByRole("alert")).toHaveTextContent("문항 수는");
    expect(log).toEqual([]);
  });

  it("거절되면 사유가 보이고 주제는 남는다", async () => {
    const { control, fail } = server();
    control.generate = fail("ENGLISH_DRAFT_REJECTED", "거절", 502, {
      details: { issues: [{ question: 1, message: "보기가 겹칩니다." }] },
    });
    render(<ListeningMaker active />);
    type("주제나 상황", "도서관 약속");
    press("만들기");
    expect(await screen.findByText("보기가 겹칩니다.")).toBeVisible();
    expect(screen.getByLabelText("주제나 상황")).toHaveValue("도서관 약속");
  });

  it("저장하지 않은 초안은 묻고 바꾼다 — 직접 쓰던 글은 건드리지 않는다", async () => {
    const { log } = server();
    render(<ListeningMaker active />);
    fireEvent.click(screen.getByLabelText("직접 쓰기"));
    await screen.findByLabelText("묶음 1 영어 대본");
    type("묶음 1 영어 대본", "손으로 쓴 대본");
    fireEvent.click(screen.getByLabelText("AI로 만들기"));
    await made();
    expect(confirm).not.toHaveBeenCalled();
    press("조건 펴기");
    press("다시 만들기");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(log).toEqual(["POST /generate"]);
    fireEvent.click(screen.getByLabelText("직접 쓰기"));
    expect(screen.getByLabelText("묶음 1 영어 대본")).toHaveValue(
      "손으로 쓴 대본",
    );
  });

  it("저장하면 출처와 사용 권리를 선생님께 묻지 않고 같이 기록한다", async () => {
    const { log, detail } = server();
    render(<ListeningMaker active />);
    await made();
    press("초안 저장");
    await screen.findByText("초안을 저장했습니다.");
    expect(log.slice(1)).toEqual([
      "POST /sets",
      "PATCH /sets/ID",
      "POST /sets/ID/review",
      "GET /sets/ID",
    ]);
    expect(detail().document.provenance.basis).toBe(LISTENING_AI_BASIS);
    expect(detail().document.rightsReview).not.toBeNull();
  });

  it("빈 문장은 빼고 저장한다", async () => {
    const { detail } = server();
    render(<ListeningMaker active />);
    await made();
    press("묶음 1 문장 3 아래에 문장 추가");
    press("초안 저장");
    await screen.findByText("초안을 저장했습니다.");
    expect(detail().document.groups[0].transcript.lines).toHaveLength(3);
  });
});

describe("듣기 음성", () => {
  it("두 번 눌러도 한 번만 산다 — 저장하고 만들고, 근거 구간이 채워진다", async () => {
    const { speech } = server();
    render(<ListeningMaker active defaultGrade="중1" />);
    fireEvent.click(screen.getByLabelText("상"));
    await made();
    const button = screen.getByRole("button", { name: "음성 만들기" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(await screen.findByText(/음성을 만들었습니다/)).toBeVisible();
    expect(speech).toHaveLength(1);
    expect(speech[0]).toMatchObject({ grade: "중1", difficulty: "high" });
    expect(screen.getByText("0:01 ~ 0:01.8")).toBeVisible();
    expect(screen.queryByRole("button", { name: "음성 만들기" })).toBeNull();
  });

  it("만드는 동안에는 중단 단추가 없고, 문장을 고치면 다시 만들 수 있다", async () => {
    const { speech, control } = server();
    let open = () => {};
    control.speech.push(
      () =>
        new Promise<Response>((resolve) => {
          open = () =>
            resolve(
              Response.json(
                { error: { code: "AI_GENERATION_FAILED", message: "실패" } },
                { status: 502 },
              ),
            );
        }),
    );
    render(<ListeningMaker active />);
    await made();
    press("음성 만들기");
    expect(await screen.findByText(/묶음 1 음성을 만드는 중/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "작업 중단" })).toBeNull();
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("묶음 1 · 실패");
    press("음성 만들기");
    await screen.findByText(/음성을 만들었습니다/);
    type("묶음 1 문장 1 해석", "해석만 고침");
    expect(
      screen.queryByRole("button", { name: "고친 문장만 다시" }),
    ).toBeNull();
    type("묶음 1 문장 1 영어", "Where are you off to?");
    press("고친 문장만 다시");
    await waitFor(() => expect(speech).toHaveLength(3));
  });

  it("목소리가 없는 서버에서도 대본은 저장되고 까닭이 보인다", async () => {
    const { control, fail, detail } = server();
    control.speech.push(() =>
      fail(
        "AI_GENERATION_FAILED",
        "읽어 줄 목소리가 아직 정해지지 않았습니다.",
        503,
      ),
    );
    render(<ListeningMaker active />);
    await made();
    press("음성 만들기");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "읽어 줄 목소리가 아직 정해지지 않았습니다.",
    );
    expect(detail().document.groups).toHaveLength(1);
    expect(screen.getByLabelText("묶음 1 문장 1 영어")).toBeEnabled();
  });

  it("응답만 잃은 뒤 다시 누르면 저장본을 보고 또 사지 않는다", async () => {
    const { speech, control } = server();
    control.loseSpeechResponse = true;
    render(<ListeningMaker active />);
    await made();
    press("음성 만들기");
    await screen.findByRole("alert");
    press("음성 만들기");
    expect(await screen.findByText("음성이 준비되어 있습니다.")).toBeVisible();
    expect(speech).toHaveLength(1);
  });

  it("남은 묶음을 차례로 만든다 — 가운데가 실패하면 앞의 것은 남는다", async () => {
    const { speech, control, fail, detail } = server({ items: 3 });
    render(<ListeningMaker active />);
    await made();
    press("음성 만들기");
    await screen.findByText(/음성을 만들었습니다/);
    control.speech.push(() => fail("AI_GENERATION_FAILED", "막힘", 502));
    press("2묶음 모두 만들기");
    expect(await screen.findByRole("alert")).toHaveTextContent("묶음 2 · 막힘");
    expect(speech).toHaveLength(2);
    press("2묶음 모두 만들기");
    await waitFor(() => expect(speech).toHaveLength(4));
    await screen.findByText(/음성을 만들었습니다/);
    expect(detail().document.groups.every(({ audio }) => audio)).toBe(true);
  });

  it("직접 녹음으로 바꾸면 문장 나눔이 풀리고 권리를 다시 확인받는다", async () => {
    server();
    confirm.mockReturnValue(true);
    render(<ListeningMaker active />);
    await made();
    press("직접 녹음");
    expect(screen.getByLabelText("묶음 1 영어 대본")).toHaveValue(
      "W: Where are you going?\nM: To the library.\nW: I will join you.",
    );
    expect(screen.getByRole("button", { name: "음원 올리기" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "저장하고 권리 확인" }),
    ).toBeDisabled();
  });
});

it("영어듣기의 «자료 수정»은 문장 대본이면 문제 제작으로 보내고, 거기서 연다", async () => {
  const { id } = server();
  const first = render(<ListeningMaker active />);
  await made();
  press("초안 저장");
  await screen.findByText("초안을 저장했습니다.");
  first.unmount();

  const edit = vi.fn();
  const second = render(
    <ListeningStudio
      openSetRequest={{ id, version: 1 }}
      onEditInMaker={edit}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "자료 수정" }));
  expect(edit).toHaveBeenCalledWith(id);
  second.unmount();

  const opened = vi.fn();
  render(
    <ListeningMaker
      active
      openRequest={{ id, version: 7 }}
      onOpened={opened}
    />,
  );
  expect(await screen.findByLabelText("묶음 1 문장 1 영어")).toHaveValue(
    "Where are you going?",
  );
  expect(opened).toHaveBeenCalledWith(7);
});

it("다시 연 자료는 만들 때의 난이도로 읽는다 — «중»으로 돌아가면 산 문장을 모두 다시 산다", async () => {
  const { id, speech } = server();
  const first = render(<ListeningMaker active defaultGrade="중1" />);
  fireEvent.click(screen.getByLabelText("상"));
  await made();
  press("초안 저장");
  await screen.findByText("초안을 저장했습니다.");
  first.unmount();

  render(<ListeningMaker active openRequest={{ id, version: 1 }} />);
  await screen.findByLabelText("묶음 1 문장 1 영어");
  expect(screen.getByLabelText("읽는 빠르기")).toHaveValue("high");
  press("음성 만들기");
  await screen.findByText(/음성을 만들었습니다/);
  expect(speech[0]).toMatchObject({ grade: "중1", difficulty: "high" });
});
