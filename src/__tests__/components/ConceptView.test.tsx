/** 오늘 개념 H3 · 실제 교육과정 전량을 사용한 화면 회귀 시험. */
import { installDialogPolyfill } from "../helpers/textbookContentPicker";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ConceptView from "@/components/unified/ConceptView";
import { ConceptChecks } from "@/components/unified/ConceptChecks";
import ConceptUnitTree from "@/components/unified/ConceptUnitTree";
import {
  projectQuestion,
  sourceSchema,
} from "../../../scripts/import/lectureChecks/projection";
import primeSource from "../../../scripts/lecture-pilot/checks/m1-1-1-prime-power.json";
import graphSource from "../../../scripts/lecture-pilot/checks/m1-4-3-graph.json";
import {
  PlayerFactoryContext,
  type CreatePlayer,
  type PlayerEvent,
} from "@/components/learn/playerAdapter";
import {
  conceptBoardResponseSchema,
  conceptUnitsResponseSchema,
  type ConceptBoard,
} from "@/contracts/conceptAdmin.contract";
import {
  HIFI_DISCLOSURE,
  HIFI_LONGEST_UNIT,
  hifiBoard,
  hifiUnitLectures,
  hifiUnits,
  type HifiOptions,
} from "@/app/dev/concept-hifi/fixture";

installDialogPolyfill();
type Call = { method: string; url: string; body: unknown };
let calls: Call[] = [];
let boardOptions: HifiOptions = {};
let nextWrite: { status: number; body: unknown } | null = null;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** 픽스처를 **계약으로 검사한 뒤** 내준다 — 계약에 없는 모양으로 화면을 시험하지 않게 */
function boardBody(options: HifiOptions = boardOptions) {
  return conceptBoardResponseSchema.parse({ data: hifiBoard(options) });
}

beforeEach(() => {
  calls = [];
  boardOptions = {};
  nextWrite = null;
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      calls.push({
        method,
        url,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (method !== "GET") {
        const reply = nextWrite ?? { status: 200, body: { data: {} } };
        return json(reply.body, reply.status);
      }
      if (url === "/api/concept") return json(boardBody());
      if (url === "/api/concept/units")
        return json(
          conceptUnitsResponseSchema.parse({
            data: hifiUnits(boardOptions.canEdit ?? true),
          }),
        );
      const unitId = new URL(url, "http://localhost").searchParams.get(
        "unitId",
      );
      if (unitId) {
        const data = hifiUnitLectures(unitId);
        return data
          ? json({ data })
          : json(
              {
                error: {
                  code: "NOT_FOUND",
                  message: "차시를 찾을 수 없습니다.",
                },
              },
              404,
            );
      }
      return json({ error: { code: "NOT_FOUND", message: "없음" } }, 404);
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

async function renderView(options: HifiOptions = {}, props = {}) {
  boardOptions = options;
  render(<ConceptView videoEmbed={false} {...props} />);
  await screen.findByRole("table", { name: "반별 이번 주 차시" });
}
const table = () =>
  within(screen.getByRole("table", { name: "반별 이번 주 차시" }));
const panel = () =>
  within(screen.getByRole("complementary", { name: "차시 판" }));
const board = (): ConceptBoard => hifiBoard(boardOptions);
const gets = (url: string) =>
  calls.filter((c) => c.method === "GET" && c.url === url).length;

const statusTab = () =>
  screen.getByRole("tab", { name: "전체 강의 현황 735차시" });
async function searchUnit() {
  fireEvent.click(statusTab());
  const tree = within(
    await screen.findByRole("region", { name: "전체 강의 현황" }),
  );
  fireEvent.click(tree.getByRole("button", { name: "차시 찾기" }));
  const chooser = within(screen.getByRole("dialog", { name: "차시 찾기" }));
  fireEvent.change(chooser.getByRole("searchbox"), {
    target: { value: "공배수와 최소공배수" },
  });
  fireEvent.click(
    chooser.getAllByRole("button", { name: "공배수와 최소공배수" })[0]!,
  );
}

describe("첫 화면 — H3 교재 머리띠", () => {
  it("머리 · 요약 · 반별 표 · 오른쪽 차시 판", async () => {
    await renderView();
    expect(
      screen.getByRole("heading", { level: 1, name: "오늘 개념" }),
    ).toBeVisible();
    expect(
      screen.getByRole("tablist", { name: "오늘 개념 보기" }),
    ).toBeVisible();
    expect(screen.getByText(/9월 15일 \(화\) · 공통 진도 있음/)).toBeVisible();
    expect(statusTab()).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tab", { name: "이번 주 진도" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.queryByRole("button", { name: "강의 묶음 등록" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/새 강의를 만들지 않습니다/),
    ).not.toBeInTheDocument();
    const { summary } = board();
    const sum = screen.getByRole("region", { name: "이번 주 요약" });
    expect(sum).toHaveTextContent(`${summary.units}차시`);
    expect(sum).toHaveTextContent(`게시 ${summary.published}`);
    expect(sum).toHaveTextContent(`초안만 ${summary.draftOnly}`);
    expect(sum).toHaveTextContent(`미등록·내림 ${summary.none}`);
    expect(
      table()
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["반 · 인원", "최근 진도", "다음 차시", "끝까지 본 학생"]);
    expect(
      table().getAllByRole("button", { pressed: false }).length,
    ).toBeGreaterThan(0);
  });

  it("처음 고른 반은 최근 진도 차시에 강의가 있는 첫 반이다 — 그 차시가 오른쪽 판에 선다", async () => {
    await renderView();
    const selected = table().getByRole("button", { pressed: true });
    expect(selected).toHaveAccessibleName(/^중1 A반/);
    expect(
      panel().getByRole("heading", { name: "공약수와 최대공약수" }),
    ).toBeVisible();
    // 강의 목록 — 게시 한 편 · 초안 한 편, 처음엔 손볼 것(초안)을 고른다
    expect(
      panel().getByRole("button", { name: "최대공약수 구하기", pressed: true }),
    ).toBeVisible();
    expect(
      panel().getByRole("button", {
        name: "공약수와 최대공약수, 그리고 서로소",
        pressed: false,
      }),
    ).toBeVisible();
  });

  it("반 이름을 누르면 그 반의 최근 진도 차시로 판이 바뀐다 — 행은 옅은 면으로 표시된다", async () => {
    await renderView();
    fireEvent.click(table().getByRole("button", { name: "중1 B반" }));
    expect(table().getByRole("button", { name: "중1 B반" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(panel().getByRole("heading", { name: "소인수분해" })).toBeVisible();
    expect(panel().getByText(/중1 B반 · 9.12 진도/)).toBeVisible();
  });
});

describe("① 관리자가 아니면 쓰기 단추가 없다", () => {
  const WRITE = [
    "강의 묶음 등록",
    "한 편만 등록",
    "제작 목록 보기",
    "끝까지 봤다",
    "게시",
    "게시 내리기",
    "다시 게시",
    "주소 넣기",
  ];

  it("🔴 단추 대신 «관리자만 바꿀 수 있습니다» 한 줄", async () => {
    await renderView({ canEdit: false });
    for (const name of WRITE)
      expect(
        screen.queryByRole("button", { name }),
        name,
      ).not.toBeInTheDocument();
    expect(panel().getByText("관리자만 바꿀 수 있습니다.")).toBeVisible();
    // 게시된 강의만 있는 반 · 강의가 없는 반에서도
    fireEvent.click(table().getByRole("button", { name: "중1 B반" }));
    for (const name of WRITE)
      expect(
        screen.queryByRole("button", { name }),
        name,
      ).not.toBeInTheDocument();
    fireEvent.click(table().getByRole("button", { name: "초3 A반" }));
    for (const name of WRITE)
      expect(
        screen.queryByRole("button", { name }),
        name,
      ).not.toBeInTheDocument();
    expect(panel().getByText("관리자만 바꿀 수 있습니다.")).toBeVisible();
  });

  it("관리자는 같은 자리에서 단추를 본다 — 게시는 권장 조건을 기다리지 않는다(D-124 ⑻)", async () => {
    await renderView({ canEdit: true });
    expect(panel().getByRole("button", { name: "끝까지 봤다" })).toBeEnabled();
    expect(panel().getByRole("button", { name: "게시" })).toBeEnabled();
    expect(
      panel().getByText("끝까지 보지 않아도 게시할 수 있습니다 — 권장입니다."),
    ).toBeVisible();
    expect(
      panel().queryByText("관리자만 바꿀 수 있습니다."),
    ).not.toBeInTheDocument();
  });
});

describe("③ 끝까지 본 학생 — n/m 을 누르면 아직 안 본 학생 이름", () => {
  it("🔴 모든 반 × 게시 강의에서 펼친 이름 수 = m − n, 이름은 서버가 낸 그대로", async () => {
    await renderView();
    const lines = board().rows.flatMap((r) => r.watch.map((w) => ({ r, w })));
    expect(lines.length).toBe(3); // 중1 A반 한 편 · 중1 B반 두 편 — 분모를 못 박는다
    const titleOf = (id: string) =>
      board().lectures.find((l) => l.id === id)!.title;
    for (const { w } of lines) {
      const button = table().getByRole("button", {
        name: `«${titleOf(w.lectureId)}» 끝까지 본 학생 ${w.watched}/${w.total}명`,
      });
      expect(button).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");
      const list = screen.getByRole("list", {
        name: `«${titleOf(w.lectureId)}» 아직 끝까지 안 본 학생`,
      });
      const names = within(list)
        .getAllByRole("listitem")
        .map((li) => li.textContent);
      expect(names).toHaveLength(w.total - w.watched);
      expect(names).toEqual(w.pending.map((p) => p.name));
      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("시안의 수 — 중1 A반 7/12명(퇴원 한 명은 분모에 없다)", async () => {
    await renderView();
    expect(table().getByRole("button", { name: /7\/12명$/ })).toBeVisible();
  });

  it("학생 시청 기록이 하나도 없으면 빈 상태 문구 — 0/m 이 정상이다", async () => {
    await renderView({ views: false });
    expect(table().getByRole("button", { name: /0\/12명$/ })).toBeVisible();
    expect(
      screen.getByText(
        "아직 학생 시청 기록이 없습니다. 학생 로그인이 열리면 끝까지 본 학생이 여기에 쌓입니다.",
      ),
    ).toBeVisible();
  });

  it("시청 기록이 있으면 그 문구는 없다", async () => {
    await renderView();
    expect(
      screen.queryByText(/아직 학생 시청 기록이 없습니다/),
    ).not.toBeInTheDocument();
  });
});

describe("④ 가장 긴 차시 이름 · 반 여럿", () => {
  it("🔴 가장 긴 차시 이름(41자)이 잘리지 않고 전부 나온다 — 반 스물다섯이 전부 표에 선다", async () => {
    await renderView({ stress: true });
    expect(HIFI_LONGEST_UNIT.section.length).toBe(41);
    const cells = table().getAllByText(HIFI_LONGEST_UNIT.section);
    expect(cells.length).toBeGreaterThanOrEqual(1);
    for (const cell of cells)
      expect(cell.textContent).toBe(HIFI_LONGEST_UNIT.section);
    expect(table().getAllByRole("row")).toHaveLength(
      board().rows.filter((r) => r.progress).length + 1,
    );
    const className = "공통수학1 심화 주말 특별반 (토 · 일 오전 9시)";
    const classButton = table().getByRole("button", { name: className });
    expect(within(classButton).getByText(className)).toBeVisible();
    expect(board().rows).toHaveLength(25);
  });

  it("공통 진도가 없는 반을 펼치면 에이와의 반 진도 기준과 인원을 보여 준다", async () => {
    await renderView({ stress: true });
    const empty = board().rows.filter((r) => !r.progress);
    const toggle = screen.getByRole("button", {
      name: `반 공통 진도 없음 ${empty.length}개 반`,
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("진도 없는 반")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(
      screen.getByText(/수강생 전원의 최근 차시가 같을 때만/),
    ).toBeVisible();
    const region = within(
      screen.getByRole("table", { name: "공통 진도가 없는 반" }),
    );
    for (const row of empty)
      expect(region.getByText(row.className)).toBeVisible();
    fireEvent.click(toggle);
    expect(
      screen.queryByRole("table", { name: "공통 진도가 없는 반" }),
    ).not.toBeInTheDocument();
  });
  it("다음 차시를 누르면 오른쪽 판이 바뀌고 최근 진도 학생 수를 섞지 않는다", async () => {
    await renderView();
    const row = board().rows.find((r) => r.className === "중1 A반")!;
    const next = board().units.find((u) => u.id === row.nextUnitId)!;
    fireEvent.click(
      table().getByRole("button", {
        name: `중1 A반 다음 차시 ${next.section}`,
      }),
    );
    expect(panel().getByRole("heading", { name: next.section })).toBeVisible();
    expect(panel().queryByText("끝까지 본 학생")).not.toBeInTheDocument();
  });
});

describe("오른쪽 차시 판 — 게시 조건은 관문 결과 그대로", () => {
  it("✓ 통과한 조건 · ! 알리는 것(권장) — 문구는 서버 관문의 것", async () => {
    await renderView();
    const checks = within(panel().getByRole("list", { name: "게시 조건" }));
    const items = checks.getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual([
      "✓제목 · 길이 1:44",
      "✓유튜브 주소",
      `✓AI 고지 «${HIFI_DISCLOSURE}»`,
      "!아직 끝까지 시청하지 않았습니다. 게시 전 시청을 권장합니다.",
    ]);
  });

  it("✗ 막는 것 — 주소 없는 초안은 게시 단추가 잠기고 «주소 넣기»가 앞선다", async () => {
    await renderView({ stress: true });
    fireEvent.click(table().getByRole("button", { name: "중1 C반" }));
    expect(
      panel().getByRole("heading", { name: "공배수와 최소공배수" }),
    ).toBeVisible();
    const checks = within(panel().getByRole("list", { name: "게시 조건" }));
    expect(
      checks
        .getByText("영상 주소가 없습니다. 업로드한 뒤 주소를 넣으세요.")
        .closest("li"),
    ).toHaveAttribute("data-kind", "bad");
    expect(panel().getByRole("button", { name: "게시" })).toBeDisabled();
    expect(panel().getByRole("button", { name: "주소 넣기" })).toBeEnabled();
    expect(
      panel().getByText("올린 영상의 주소를 넣으면 게시할 수 있습니다."),
    ).toBeVisible();
  });

  it.each(["wait", "attach"] as const)(
    "제작 목록의 초안 %s에는 영상 자동 연결을 안내한다",
    async (productionAction) => {
      const data = hifiBoard({ stress: true });
      const draft = data.lectures.find(
        (l) => l.title === "공배수와 최소공배수",
      )!;
      draft.productionAction = productionAction;
      vi.stubGlobal("fetch", async (url: string) =>
        json({ data: url === "/api/concept" ? data : null }),
      );
      await renderView({ stress: true });
      fireEvent.click(table().getByRole("button", { name: "중1 C반" }));
      expect(panel().getByRole("button", { name: "게시" })).toBeDisabled();
      expect(
        panel().queryByRole("button", { name: "주소 넣기" }),
      ).not.toBeInTheDocument();
      expect(
        panel().queryByRole("button", { name: /업로드 확인|묶음 등록/ }),
      ).not.toBeInTheDocument();
      expect(
        panel().getByText(
          "제작본과 일치하는 영상이 확인되면 자동으로 연결됩니다.",
        ),
      ).toBeVisible();
    },
  );

  it("게시된 강의 — «게시 내리기» 와 게시한 날 · 이 반의 끝까지 본 학생", async () => {
    await renderView();
    fireEvent.click(
      panel().getByRole("button", {
        name: "공약수와 최대공약수, 그리고 서로소",
      }),
    );
    expect(panel().getByRole("button", { name: "게시 내리기" })).toBeEnabled();
    expect(panel().getByRole("button", { name: /7\/12명/ })).toBeVisible();
    expect(panel().getByText("확인 문제 준비 중")).toBeVisible();
    expect(
      panel().queryByRole("button", { name: "게시" }),
    ).not.toBeInTheDocument();
  });

  it("강의가 없는 차시는 등록 상태를 안내한다", async () => {
    await renderView();
    fireEvent.click(table().getByRole("button", { name: "초3 A반" }));
    expect(
      panel().getByRole("heading", { name: HIFI_LONGEST_UNIT.section }),
    ).toBeVisible();
    expect(
      panel().getByText("이 차시에는 등록한 강의가 없습니다."),
    ).toBeVisible();
    expect(
      panel().getByText(/제작 목록이 없어 유튜브 업로드 여부/),
    ).toBeVisible();
    expect(
      panel().queryByRole("button", { name: "제작 목록 보기" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [false, "제작 목록에 유튜브 업로드 기록이 있습니다."],
    [true, "유튜브에 올린 영상과 현재 제작본이 다릅니다."],
  ] as const)(
    "유튜브에 올린 미등록 차시는 영상 일치 여부를 구분한다 — 불일치 %s",
    async (mismatch, message) => {
      const body = boardBody();
      const unit = body.data.units.find((u) => u.id === HIFI_LONGEST_UNIT.id)!;
      unit.production = { produced: true, uploaded: true, mismatch };
      vi.stubGlobal("fetch", async () => json(body));
      await renderView();
      fireEvent.click(table().getByRole("button", { name: "초3 A반" }));
      expect(
        panel().getByText("이 차시에는 등록한 강의가 없습니다."),
      ).toBeVisible();
      expect(panel().getByText(message)).toBeVisible();
      expect(
        panel().queryByRole("button", { name: "게시" }),
      ).not.toBeInTheDocument();
    },
  );

  it("«AI 보충 강의» 고지는 이 화면에만 — 판 아래 한 줄", async () => {
    await renderView();
    expect(
      panel().getByText(HIFI_DISCLOSURE, { exact: false, selector: "p" }),
    ).toBeVisible();
  });

  it("확인 문제 번호와 실린 교재의 최근 발행본·전체 권수·판본별 쪽을 연다", async () => {
    const original = globalThis.fetch;
    const data = board();
    const draft = data.lectures.find((l) => l.title === "최대공약수 구하기")!;
    const edition = {
      bookId: "30000000-0000-4000-8000-000000000001",
      editionId: "30000000-0000-4000-8000-000000000002",
      title: "예시 연습",
      label: "2판",
      publishedAt: "2026-12-31T16:00:00.000Z",
      pages: ["028"],
    };
    const enriched = {
      ...draft,
      checks: [
        { number: 1, content: "두 수의 공약수를 쓰시오." },
        {
          number: 2,
          content: "최대공약수를 구하시오.",
          figureSvg:
            '<svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg"><path d="M0 0 L30 30" /></svg>',
        },
      ],
      books: [
        edition,
        {
          ...edition,
          editionId: "30000000-0000-4000-8000-000000000003",
          label: "1판",
          publishedAt: "2026-12-01T09:00:00.000Z",
          pages: ["007"],
        },
      ],
    };
    vi.stubGlobal(
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) =>
        String(input) === "/api/concept"
          ? json({
              data: {
                ...data,
                lectures: data.lectures.map((l) =>
                  l.id === draft.id ? enriched : l,
                ),
              },
            })
          : original(input, init),
    );
    await renderView();
    expect(
      panel().getByRole("heading", { name: "강의와 함께 풀기" }),
    ).toBeVisible();
    expect(panel().getByText("확인 문제 2문항")).toBeVisible();
    fireEvent.click(panel().getByRole("button", { name: "확인 문제 2번" }));
    expect(
      panel().getByRole("button", { name: "확인 문제 2번" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen
        .getByRole("complementary", { name: "차시 판" })
        .querySelector("[data-figure-svg] svg"),
    ).toBeInTheDocument();
    fireEvent.click(
      panel().getByRole("button", {
        name: /최근 발행본 예시 연습 · 028쪽, 총 1권/,
      }),
    );
    const dialog = within(
      screen.getByRole("dialog", { name: "확인 문제와 실린 교재" }),
    );
    expect(dialog.getByText("2027년 1월 1일 발행 · 028쪽")).toBeVisible();
    fireEvent.change(dialog.getByRole("combobox", { name: "발행본" }), {
      target: { value: "30000000-0000-4000-8000-000000000003" },
    });
    expect(dialog.getByRole("combobox")).toHaveDisplayValue(/1판.*007쪽/);
  });
  it("차시 카드와 전체 보기에서 은행의 번호 보기와 그림이 연결된 〈보기〉 상자를 그린다", () => {
    const prime = sourceSchema.parse(primeSource);
    const graph = sourceSchema.parse(graphSource);
    const first = projectQuestion(prime, prime.problems[0]).row;
    const second = projectQuestion(graph, graph.problems[1]).row;
    const lecture = {
      ...board().lectures[0],
      checks: [
        { number: 1, content: first.content },
        { number: 2, content: second.content, figureUrls: second.figure_urls },
      ],
    };
    render(<ConceptChecks lecture={lecture} />);
    const card = screen
      .getByRole("heading", { name: "강의와 함께 풀기" })
      .closest("section")!;
    const numberedChoices = (root: HTMLElement) => {
      const grid = root.querySelector("[data-hwpx-grid]");
      expect(grid?.children).toHaveLength(6);
      expect(Array.from(grid!.children, (child) => child.textContent)).toEqual([
        "①1",
        "②9",
        "③13",
        "④21",
        "⑤29",
        "⑥39",
      ]);
    };
    const figureChoices = (root: HTMLElement) => {
      expect(within(root).getByText("〈보기〉")).toBeVisible();
      const cells = Array.from(root.querySelectorAll("[data-box-item]"));
      expect(cells.map((cell) => cell.textContent?.trim())).toEqual([
        "ㄱ.",
        "ㄴ.",
        "ㄷ.",
      ]);
      expect(
        cells.map((cell) => cell.querySelector("img")?.getAttribute("src")),
      ).toEqual(second.figure_urls);
      expect(root.querySelectorAll("img")).toHaveLength(3);
    };
    numberedChoices(card);
    fireEvent.click(
      within(card).getByRole("button", { name: "확인 문제 2번" }),
    );
    figureChoices(card);
    fireEvent.click(within(card).getByRole("button", { name: "전체 보기" }));
    const dialog = screen.getByRole("dialog", {
      name: "확인 문제와 실린 교재",
    });
    numberedChoices(dialog);
    figureChoices(dialog);
  });
  it.each([true, false])(
    "보류 영상에는 관리자 여부(%s)와 무관하게 재생기나 빈 영상 칸을 그리지 않는다",
    async (canEdit) => {
      const data = hifiBoard({ canEdit });
      const held = data.lectures.find((l) => l.title === "최대공약수 구하기")!;
      const gate = {
        ...held.gate,
        canPublish: false,
        blockers: [
          {
            code: "video_missing",
            message: "영상 주소가 없습니다. 업로드한 뒤 주소를 넣으세요.",
          },
        ],
      };
      const lectures = data.lectures.map((l) =>
        l === held
          ? {
              ...l,
              videoUrl: null,
              gate,
              productionHeld: true,
              ...(canEdit ? { productionIssue: "일부 공개 확인 필요" } : {}),
            }
          : l,
      );
      vi.stubGlobal("fetch", async () => json({ data: { ...data, lectures } }));
      await renderView({ canEdit }, { videoEmbed: true });
      expect(
        screen
          .getByRole("complementary", { name: "차시 판" })
          .querySelector("iframe"),
      ).toBeNull();
      expect(panel().queryByRole("button", { name: "재생" })).toBeNull();
      expect(panel().queryByText("영상 주소가 아직 없습니다")).toBeNull();
      expect(panel().queryByText(/업로드한 뒤 주소를 넣으세요/)).toBeNull();
      if (canEdit) {
        expect(panel().getByText("일부 공개 확인 필요")).toBeVisible();
        expect(panel().getByRole("button", { name: "게시" })).toBeDisabled();
      } else {
        expect(panel().queryByText("일부 공개 확인 필요")).toBeNull();
        expect(panel().getByText("영상 공개 보류")).toBeVisible();
      }
    },
  );
  it("이전 응답에 보류 사유와 주소가 함께 남아도 재생기·시청 확인·게시를 열지 않는다", async () => {
    const data = hifiBoard({ canEdit: true });
    const held = data.lectures.find((l) => l.title === "최대공약수 구하기")!;
    const lectures = data.lectures.map((l) =>
      l === held
        ? { ...l, productionIssue: "일부 공개 확인 필요", reviewedAt: null }
        : l,
    );
    vi.stubGlobal("fetch", async () => json({ data: { ...data, lectures } }));
    await renderView({ canEdit: true }, { videoEmbed: true });
    expect(panel().getByText("일부 공개 확인 필요")).toBeVisible();
    expect(
      screen
        .getByRole("complementary", { name: "차시 판" })
        .querySelector("iframe"),
    ).toBeNull();
    expect(panel().queryByRole("button", { name: "재생" })).toBeNull();
    expect(panel().queryByRole("button", { name: "끝까지 봤다" })).toBeNull();
    expect(panel().getByRole("button", { name: "게시" })).toBeDisabled();
  });
  it("처음 재생할 때 미리보기를 만들고 멈춤·다시 재생을 처리하며 강의 변경 때 제거한다", async () => {
    let emit: (event: PlayerEvent) => void = () => {};
    const play = vi.fn(() => emit("playing"));
    const pause = vi.fn(() => emit("paused"));
    const seekTo = vi.fn();
    const destroy = vi.fn();
    const create = vi.fn<CreatePlayer>(async ({ onEvent }) => {
      emit = onEvent;
      return {
        play,
        pause,
        seekTo,
        destroy,
        currentTime: () => 0,
        duration: () => 104,
        setRate: () => {},
      };
    });
    render(
      <PlayerFactoryContext.Provider value={create}>
        <ConceptView />
      </PlayerFactoryContext.Provider>,
    );
    await screen.findByRole("table", { name: "반별 이번 주 차시" });
    const playButton = panel().getByRole("button", { name: "재생" });
    expect(playButton.closest("aside")?.querySelector("iframe")).toBeNull();
    expect(create).not.toHaveBeenCalled();
    fireEvent.click(playButton);
    const pauseButton = await panel().findByRole("button", { name: "멈춤" });
    expect(create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        videoUrl: "https://www.youtube.com/watch?v=hifiLect006",
        start: 0,
      }),
    );
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent.click(pauseButton);
    expect(pause).toHaveBeenCalledTimes(1);
    expect(panel().getByRole("button", { name: "재생" })).toBeVisible();
    fireEvent.click(playButton);
    expect(seekTo).not.toHaveBeenCalled();
    act(() => emit("ended"));
    fireEvent.click(panel().getByRole("button", { name: "재생" }));
    expect(seekTo).toHaveBeenCalledExactlyOnceWith(0);
    expect(play).toHaveBeenCalledTimes(3);
    fireEvent.click(
      panel().getByRole("button", {
        name: "공약수와 최대공약수, 그리고 서로소",
      }),
    );
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect(panel().getByRole("button", { name: "재생" })).toBeVisible();
    expect(calls.every((call) => call.method === "GET")).toBe(true);
  });

  it("미리보기 실패 때 재생으로 다시 시도하고 메뉴를 떠나면 재생기를 제거한다", async () => {
    const destroy = vi.fn();
    const play = vi.fn();
    const create = vi
      .fn<CreatePlayer>()
      .mockRejectedValueOnce(new Error("영상 연결 실패"))
      .mockResolvedValue({
        play,
        destroy,
        pause: () => {},
        seekTo: () => {},
        currentTime: () => 0,
        duration: () => 104,
        setRate: () => {},
      });
    const view = (active: boolean) => (
      <PlayerFactoryContext.Provider value={create}>
        <ConceptView active={active} />
      </PlayerFactoryContext.Provider>
    );
    const { rerender } = render(view(true));
    await screen.findByRole("table", { name: "반별 이번 주 차시" });
    fireEvent.click(panel().getByRole("button", { name: "재생" }));
    expect(await panel().findByRole("alert")).toHaveTextContent(
      "영상을 불러오지 못했습니다.",
    );
    fireEvent.click(panel().getByRole("button", { name: "재생" }));
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    expect(panel().queryByRole("alert")).toBeNull();
    rerender(view(false));
    expect(destroy).toHaveBeenCalledTimes(1);
    rerender(view(true));
    expect(panel().getByRole("button", { name: "재생" })).toBeVisible();
    expect(create).toHaveBeenCalledTimes(2);
  });
});

describe("쓰기 — 누르면 서버에 묻고 다시 불러온다", () => {
  it("keeps publish success when GET fails and retries reads without repeating PATCH", async () => {
    await renderView();
    const fetchBefore = globalThis.fetch;
    let failRead = true;
    vi.stubGlobal(
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) => {
        if (
          String(input) === "/api/concept" &&
          (!init?.method || init.method === "GET") &&
          failRead
        )
          return json({}, 503);
        return fetchBefore(input, init);
      },
    );
    fireEvent.click(panel().getByRole("button", { name: "게시" }));
    expect(
      await screen.findByText(
        "변경은 저장했습니다. 최신 조회에 실패해 화면이 이전 상태일 수 있습니다.",
      ),
    ).toBeVisible();
    expect(screen.getByText("게시했습니다.")).toBeVisible();
    expect(calls.filter((call) => call.method === "PATCH")).toHaveLength(1);
    failRead = false;
    fireEvent.click(
      screen.getByRole("button", { name: "최신 상태 다시 조회" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByText(
          "변경은 저장했습니다. 최신 조회에 실패해 화면이 이전 상태일 수 있습니다.",
        ),
      ).not.toBeInTheDocument(),
    );
    expect(calls.filter((call) => call.method === "PATCH")).toHaveLength(1);
  });
  it("게시 → PATCH { action: publish } 뒤 표를 다시 불러온다", async () => {
    await renderView();
    const before = gets("/api/concept");
    fireEvent.click(panel().getByRole("button", { name: "게시" }));
    await waitFor(() => expect(gets("/api/concept")).toBe(before + 1));
    const write = calls.find((c) => c.method === "PATCH")!;
    expect(write.url).toMatch(
      /^\/api\/concept\/lectures\/5f000000-0000-4000-8000-000000000006$/,
    );
    expect(write.body).toEqual({ action: "publish" });
  });

  it("서버가 거절하면 그 문구를 그대로 보인다", async () => {
    await renderView();
    nextWrite = {
      status: 422,
      body: {
        error: {
          code: "VALIDATION_ERROR",
          message: "영상 주소가 없습니다. 업로드한 뒤 주소를 넣으세요.",
        },
      },
    };
    fireEvent.click(panel().getByRole("button", { name: "게시" }));
    expect(await panel().findByRole("alert")).toHaveTextContent(
      "영상 주소가 없습니다. 업로드한 뒤 주소를 넣으세요.",
    );
  });

  it("주소 넣기 → PATCH { action: video, videoUrl }", async () => {
    await renderView({ stress: true });
    fireEvent.click(table().getByRole("button", { name: "중1 C반" }));
    fireEvent.click(panel().getByRole("button", { name: "주소 넣기" }));
    fireEvent.change(panel().getByRole("textbox", { name: "영상 주소" }), {
      target: { value: "https://youtu.be/dQw4w9WgXcQ" },
    });
    fireEvent.click(panel().getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true),
    );
    expect(calls.find((c) => c.method === "PATCH")!.body).toEqual({
      action: "video",
      videoUrl: "https://youtu.be/dQw4w9WgXcQ",
    });
  });
});

describe("전체 차시 735 — 학년 › 단원 › 차시", () => {
  it("학년·단원별 제작·등록·미등록·업로드·게시와 전체 검색을 연다", async () => {
    const transport = globalThis.fetch;
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== "/api/concept/units") return transport(input, init);
      const data = hifiUnits();
      data.units.find((unit) => unit.grade === "중2")!.production = {
        produced: true,
        uploaded: true,
        mismatch: false,
      };
      return Promise.resolve(json({ data }));
    });
    await renderView();
    fireEvent.click(statusTab());
    const tree = within(
      await screen.findByRole("region", { name: "전체 강의 현황" }),
    );
    expect(tree.getByText("전체 735차시")).toBeVisible();
    const counts = within(
      tree.getByRole("table", { name: "학년별 강의 현황" }),
    );
    expect(
      counts.getAllByRole("columnheader").map((h) => h.textContent),
    ).toEqual(["학년", "제작", "등록", "미등록", "업로드", "게시"]);
    const middle = tree.getByRole("tab", { name: "중등 130" });
    for (const name of ["초등 360", "고등 245"]) {
      const tab = tree.getByRole("tab", { name });
      expect(tab).toBeDisabled();
      expect(tab).toHaveTextContent(name.replace(" ", ""));
      fireEvent.click(tab);
      expect(middle).toHaveAttribute("aria-selected", "true");
    }
    fireEvent.click(tree.getByRole("button", { name: /중2 56차시/ }));
    const chapters = within(
      tree.getByRole("table", { name: "중2 단원별 현황" }),
    );
    fireEvent.click(chapters.getByRole("button", { name: "6. 도형의 닮음" }));
    const dialog = screen.getByRole("dialog", { name: "중2 · 6. 도형의 닮음" });
    expect(within(dialog).getAllByText("확인 전").length).toBeGreaterThan(0);
    expect(within(dialog).queryByText("기록 없음")).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "삼각형의 닮음 조건" }),
    ).toBeVisible();
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await searchUnit();
    await waitFor(() =>
      expect(
        panel().getByRole("heading", { name: "공배수와 최소공배수" }),
      ).toBeVisible(),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "닫기" }),
    );
    fireEvent.click(screen.getByRole("tab", { name: "이번 주 진도" }));
    expect(
      await screen.findByRole("table", { name: "반별 이번 주 차시" }),
    ).toBeVisible();
  });
  it("초기 학년군을 열 수 없으면 업로드된 첫 학년군부터 열고 방향키가 비활성 탭을 건너뛴다", () => {
    const units = hifiUnits().units;
    const initial = units.find((u) => u.grade === "중2")!;
    for (const grade of ["초3", "공통수학1"]) {
      units.find((u) => u.grade === grade)!.production = {
        produced: true,
        uploaded: true,
        mismatch: false,
      };
    }
    render(
      <ConceptUnitTree
        units={units}
        initial={initial}
        selectedId={null}
        onSelect={vi.fn()}
        panel={null}
        busy={false}
      />,
    );
    const elementary = screen.getByRole("tab", { name: "초등 360" });
    const middle = screen.getByRole("tab", { name: "중등 130" });
    const high = screen.getByRole("tab", { name: "고등 245" });
    expect(elementary).toHaveAttribute("aria-selected", "true");
    expect(middle).toBeDisabled();
    fireEvent.keyDown(elementary, { key: "ArrowRight" });
    expect(high).toHaveFocus();
    expect(high).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(high, { key: "Home" });
    expect(elementary).toHaveFocus();
  });
});

describe("불러오기 실패", () => {
  it("처음 불러올 때와 서버의 오류 문구가 없을 때도 메뉴 이름을 안내한다", async () => {
    vi.stubGlobal("fetch", async () => json({}, 503));
    render(<ConceptView videoEmbed={false} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "오늘 개념" }),
    ).toBeVisible();
    expect(
      screen.getByRole("progressbar", {
        name: "오늘 개념을 불러오는 중입니다…",
      }),
    ).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "오늘 개념을 불러오지 못했습니다. 다시 시도해 주세요.",
    );
  });

  it("recovers the full unit tree from its own error panel", async () => {
    const transport = globalThis.fetch;
    let failed = false;
    vi.stubGlobal(
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input) === "/api/concept/units" && !failed) {
          failed = true;
          return json({ error: { message: "차시 목록 연결 실패" } }, 503);
        }
        return transport(input, init);
      },
    );
    await renderView();
    fireEvent.click(statusTab());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "차시 목록 연결 실패",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "전체 차시 다시 불러오기" }),
    );
    expect(
      await screen.findByRole("region", { name: "전체 강의 현황" }),
    ).toBeVisible();
  });

  it("shows a selected unit load failure and retries that unit", async () => {
    const transport = globalThis.fetch;
    let failed = false;
    vi.stubGlobal(
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input).startsWith("/api/concept/lectures?") && !failed) {
          failed = true;
          return json({ error: { message: "강의 연결 실패" } }, 503);
        }
        return transport(input, init);
      },
    );
    await renderView();
    await searchUnit();
    expect(await panel().findByRole("alert")).toHaveTextContent(
      "강의 연결 실패",
    );
    fireEvent.click(
      panel().getByRole("button", { name: "차시 강의 다시 불러오기" }),
    );
    await waitFor(() =>
      expect(
        panel().getByRole("heading", { name: "공배수와 최소공배수" }),
      ).toBeVisible(),
    );
  });

  it("로그인이 풀리면 서버 문구와 다시 불러오기", async () => {
    vi.stubGlobal("fetch", async () =>
      json(
        { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
        401,
      ),
    );
    render(<ConceptView videoEmbed={false} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "로그인이 필요합니다.",
    );
    expect(screen.getByRole("button", { name: "다시 불러오기" })).toBeVisible();
  });
});
