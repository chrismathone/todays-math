import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ConceptView from "@/components/unified/ConceptView";
import { hifiBoard } from "@/app/dev/concept-hifi/fixture";
import { randomBytes } from "node:crypto";
import { signProduction } from "@/lib/concept/productionSignature";
import {
  PRODUCTION_MAX_BYTES,
  type BatchRequest,
} from "@/contracts/conceptProduction.contract";
import { planProduction, selectBatch } from "@/lib/concept/productionPlan";
import {
  fakeEntry,
  fakeList,
  fakeUnit,
  generatedAt,
} from "../helpers/conceptProduction";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
const ready = fakeEntry(),
  draft = fakeEntry("m2-7-3", { title: "주소 대기 강의", upload: null });
const mismatch = fakeEntry("m2-7-4", {
  title: "다시 제작한 강의",
  videoSha256: "b".repeat(64),
  upload: {
    ...ready.upload!,
    url: "https://www.youtube.com/watch?v=MOCKVIDEO04",
  },
});
const plan = planProduction(
  fakeList([ready, draft, mismatch]),
  [fakeUnit],
  [],
  {},
);
const revision = "a".repeat(64);
let writes: BatchRequest[], conflict: boolean, reads: number;
let productionRows: typeof plan.rows;
beforeEach(() => {
  writes = [];
  productionRows = plan.rows;
  conflict = false;
  reads = 0;
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url === "/api/concept") {
      reads++;
      return Response.json({ data: hifiBoard({}) });
    }
    if (url === "/api/concept/production")
      return Response.json({
        data: { revision, receivedAt: generatedAt, rows: productionRows },
      });
    if (url === "/api/concept/batch") {
      const req = JSON.parse(String(init?.body)) as BatchRequest;
      writes.push(req);
      if (req.action === "import")
        return Response.json({ data: { count: 3, receivedAt: generatedAt } });
      if (conflict)
        return Response.json(
          { error: { message: "제작 목록이 바뀌었습니다." } },
          { status: 409 },
        );
      const selection = selectBatch(plan, req.ids)!;
      return Response.json({
        data: {
          rows: selection.rows.map((r) =>
            r.ready ? { ...r, checkCount: 3 } : r,
          ),
          planId: selection.planId,
          published: req.action === "apply" && req.publish ? 1 : 0,
        },
      });
    }
    throw new Error("예상하지 못한 요청");
  });
});
afterEach(() => vi.unstubAllGlobals());
const button = (name: string) => screen.getByRole("button", { name });
async function start() {
  render(<ConceptView videoEmbed={false} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "강의 묶음 등록" }),
  );
  expect(await screen.findByText("1편 기본 선택")).toBeVisible();
}
function choose() {
  fireEvent.click(button("선택 바꾸기"));
  return within(screen.getByRole("dialog", { name: "강의 고르기" }));
}
describe("강의 묶음 등록 H3", () => {
  it("업로드가 모두 불일치하면 0편으로 시작하고 직접 고른 미업로드 강의만 초안으로 미리 본다", async () => {
    productionRows = plan.rows.filter((r) => !r.ready);
    render(<ConceptView videoEmbed={false} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "강의 묶음 등록" }),
    );
    expect(
      await screen.findByText("게시 가능한 강의가 없습니다."),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "미리 보기" }),
    ).not.toBeInTheDocument();
    fireEvent.click(button("다른 제작본 확인"));
    const picker = within(screen.getByRole("dialog", { name: "강의 고르기" }));
    expect(picker.getByText(mismatch.title)).toBeVisible();
    expect(picker.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(picker.getByRole("button", { name: "선택 완료" })).toBeDisabled();
    fireEvent.change(picker.getByRole("combobox", { name: "보기" }), {
      target: { value: "초안만 가능" },
    });
    const item = picker.getByRole("checkbox", { name: draft.title });
    expect(item).not.toBeChecked();
    fireEvent.click(item);
    fireEvent.click(button("1편 선택 완료"));
    expect(writes).toEqual([]);
    fireEvent.click(button("미리 보기"));
    expect(
      await screen.findByRole("button", { name: "게시할 강의 없음" }),
    ).toBeDisabled();
    expect(writes).toEqual([
      { action: "preview", revision, ids: [draft.lectureId] },
    ]);
  });
  it("게시 가능만 기본 선택하고 영상 불일치는 선택할 수 없다. 닫기는 선택을 버린다", async () => {
    await start();
    const picker = choose();
    expect(picker.getByRole("checkbox", { name: ready.title })).toBeChecked();
    const other = picker.getByRole("checkbox", { name: draft.title });
    expect(other).not.toBeChecked();
    expect(
      picker.queryByRole("checkbox", { name: mismatch.title }),
    ).not.toBeInTheDocument();
    fireEvent.click(other);
    fireEvent.change(picker.getByRole("searchbox"), {
      target: { value: "주소 대기" },
    });
    expect(picker.getAllByRole("checkbox")).toHaveLength(1);
    fireEvent.click(picker.getByRole("button", { name: "닫기" }));
    expect(screen.getByText("1편 기본 선택")).toBeVisible();
    expect(writes).toEqual([]);
  });
  it("주소 없는 강의를 따로 고르면 함께 등록하되 한 편만 게시한다. 미리 본 판만 확정한다", async () => {
    await start();
    const picker = choose();
    fireEvent.click(picker.getByRole("checkbox", { name: draft.title }));
    fireEvent.click(button("2편 선택 완료"));
    fireEvent.click(button("미리 보기"));
    expect(
      await screen.findByRole("heading", { name: "미리 보기 · 2편" }),
    ).toBeVisible();
    expect(screen.getByText(/주소 없는 1편은 초안으로 남습니다/)).toBeVisible();
    expect(screen.getByText(/확인 문제 3문항/)).toBeVisible();
    const ids = [ready.lectureId, draft.lectureId];
    expect(writes).toEqual([{ action: "preview", revision, ids }]);
    fireEvent.click(button("2편 등록 · 1편 게시"));
    expect(await screen.findByText("강의 1편을 게시했습니다.")).toBeVisible();
    expect(writes[1]).toEqual({
      action: "apply",
      revision,
      ids,
      planId: selectBatch(plan, ids)!.planId,
      publish: true,
    });
    await waitFor(() => expect(reads).toBe(2));
    expect(
      screen.queryByRole("button", { name: "2편 등록 · 1편 게시" }),
    ).not.toBeInTheDocument();
  });
  it("주소 없는 강의만 고르면 초안 저장만 가능하다", async () => {
    await start();
    const picker = choose();
    fireEvent.click(button("선택 해제"));
    fireEvent.click(picker.getByRole("checkbox", { name: draft.title }));
    fireEvent.click(button("1편 선택 완료"));
    fireEvent.click(button("미리 보기"));
    expect(
      await screen.findByRole("button", { name: "게시할 강의 없음" }),
    ).toBeDisabled();
    fireEvent.click(button("초안으로 저장"));
    expect(await screen.findByText("초안으로 저장했습니다.")).toBeVisible();
    expect(writes[1]).toMatchObject({
      action: "apply",
      publish: false,
      ids: [draft.lectureId],
    });
  });
  it("예외 경로는 크기와 서명 형식을 먼저 확인하고 목록만 가져온다", async () => {
    await start();
    fireEvent.click(button("제작 목록을 쓸 수 없을 때"));
    fireEvent.click(button("목록 파일 가져오기"));
    function upload(raw: string) {
      const file = new File([raw], "제작목록.json", {
        type: "application/json",
      });
      Object.defineProperty(file, "text", { value: async () => raw });
      fireEvent.change(screen.getByLabelText("서명한 제작 목록"), {
        target: { files: [file] },
      });
      fireEvent.click(button("목록 가져오기"));
    }
    upload(" ".repeat(PRODUCTION_MAX_BYTES + 1));
    await screen.findByText(/제작 목록 파일은 1MiB/);
    upload(JSON.stringify(fakeList()));
    await screen.findByText(/서명한 제작 목록 파일을 선택하세요/);
    expect(writes).toEqual([]);
    const document = signProduction(
      fakeList(),
      randomBytes(32).toString("hex"),
    );
    upload(JSON.stringify(document));
    await waitFor(() => expect(reads).toBe(2));
    expect(writes).toEqual([{ action: "import", document }]);
    expect(await screen.findByText("1편 기본 선택")).toBeVisible();
  });
  it("선택을 바꾸면 옛 미리 보기를 버린다. 판이 바뀌면 다시 조회하기 전에는 확정하지 않는다", async () => {
    await start();
    fireEvent.click(button("미리 보기"));
    await screen.findByRole("heading", { name: "미리 보기 · 1편" });
    const picker = choose();
    fireEvent.click(picker.getByRole("checkbox", { name: draft.title }));
    fireEvent.click(button("2편 선택 완료"));
    expect(
      screen.queryByRole("button", { name: "1편 등록 · 게시" }),
    ).not.toBeInTheDocument();
    conflict = true;
    fireEvent.click(button("미리 보기"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "제작 목록이 바뀌었습니다.",
    );
    fireEvent.click(button("목록 다시 불러오기"));
    expect(await screen.findByText("1편 기본 선택")).toBeVisible();
    expect(writes.every((req) => req.action === "preview")).toBe(true);
  });
});
