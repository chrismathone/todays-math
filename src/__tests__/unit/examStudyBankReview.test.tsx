// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExamPracticeWorkspace } from "@/components/exam-practice/ExamPracticeWorkspace";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { studyCatalog, studyGeneration } from "./examStudyFixtures";
import type { AccountAccess } from "@/contracts/accountAccess.contract";

vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/unified/UnifiedProblem", () => ({ default: () => null }));
vi.mock("@/components/math/MathText", () => ({
  MathText: () => null,
  SolutionText: () => null,
}));
const url = "/api/problems/reasoning/adopt";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
// Keep an advanced problem in the same preview. Selecting the new basic
// problem must never save its neighbour together with it.
const rows = [
  REASONING_STUDY_FAMILIES.find(
    (f) =>
      f.course === "중1" &&
      f.difficulties.includes("심화중") &&
      f.representation === "text",
  )!,
  REASONING_STUDY_FAMILIES.find(
    (f) => f.id === "reasoning-m1-foundation-change",
  )!,
];
async function open(menus: AccountAccess["menus"] = ["bank"]) {
  const user = userEvent.setup();
  const save = vi
    .fn()
    .mockResolvedValue(json({ data: { created: 1, existing: 0 } }));
  let seed = 1;
  const fetcher = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === url) return save(JSON.parse(String(init?.body)));
    if (init?.method === "POST") {
      const recipe = JSON.parse(String(init.body));
      const result = studyGeneration({ ...recipe, seed: seed++ });
      return json({
        data: {
          ...result,
          status: "complete",
          recipe,
          deliveredCount: rows.length,
          questions: rows.map((f, i) => ({
            ...result.questions[0],
            ...f.generate(0, seed - 2),
            id: "item-" + i,
            familyId: f.id,
            logicalKey: "key" + i + "-" + seed,
          })),
        },
      });
    }
    return json({
      data: {
        ...studyCatalog,
        families: rows.map((f) => ({
          ...studyCatalog.families[0],
          id: f.id,
          course: f.course,
          formats: f.formats,
          difficulties: f.difficulties,
          practiceGroup: f.practiceGroup,
          title: f.title,
        })),
      },
    });
  });
  vi.stubGlobal("fetch", fetcher);
  render(<ExamPracticeWorkspace allowedMenus={menus} />);
  await user.click(screen.getByRole("button", { name: "서술형 추론" }));
  const generate = screen.getByRole("button", { name: "연습 문제 만들기" });
  await waitFor(() => expect(generate).toBeEnabled());
  await user.click(generate);
  await screen.findByRole("heading", { name: "대비 문제 2" });
  return { user, save, fetcher, generate };
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("서술형 추론 문항의 검수 대기 담기", () => {
  it("문제은행 메뉴가 있는 승인된 원장의 요청만 허용한다", () => {
    const a: AccountAccess = {
      name: "검사",
      id: "t",
      role: "director",
      isAdmin: false,
      email: "",
      menus: ["bank"],
      approvalStatus: "approved",
    };
    expect(accountRouteAllowed(a, "POST", url)).toBe(true);
    for (const role of ["reviewer", undefined] as const)
      expect(
        accountRouteAllowed(
          { ...a, isSuperAdmin: true, isAdmin: true, role } as AccountAccess,
          "POST",
          url,
        ),
      ).toBe(false);
    expect(accountRouteAllowed({ ...a, menus: ["studio"] }, "POST", url)).toBe(
      false,
    );
    expect(
      accountRouteAllowed({ ...a, approvalStatus: "pending" }, "POST", url),
    ).toBe(false);
    for (const method of ["GET", "HEAD", "DELETE", "PUT", "PATCH"])
      expect(accountRouteAllowed(a, method, url)).toBe(false);
  });
  it("출력만 가능한 계정에는 검수 선택을 노출하지 않는다", async () => {
    const { save } = await open(["studio"]);
    expect(screen.queryByText("문제은행 검수 대기")).not.toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });
  it("생성과 검수 담기를 분리하고 선택한 ID와 재현 정보만 보낸다", async () => {
    const { user, save, fetcher, generate } = await open();
    expect(save).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "0문항 검수 대기에 담기" }),
    ).toBeDisabled();
    await user.click(screen.getByLabelText("2번 검수 선택"));
    await user.click(
      screen.getByRole("button", { name: "1문항 검수 대기에 담기" }),
    );
    expect(
      await screen.findByText("1문항을 검수 대기에 담았습니다."),
    ).toBeVisible();
    const request = fetcher.mock.calls.find(
      ([path, init]) =>
        path === "/api/exam/practice" && init?.method === "POST",
    )![1]!;
    expect(save).toHaveBeenCalledWith({
      recipe: JSON.parse(String(request.body)),
      expectedDigest: "a".repeat(64),
      itemIds: ["item-1"],
    });
    expect(screen.queryByLabelText("2번 검수 선택")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "검수 전체 선택" }));
    expect(screen.getByLabelText("1번 검수 선택")).toBeChecked();
    await user.click(generate);
    await waitFor(() =>
      expect(screen.getByLabelText("2번 검수 선택")).not.toBeChecked(),
    );
    expect(screen.getByLabelText("1번 검수 선택")).not.toBeChecked();
    expect(save).toHaveBeenCalledTimes(1);
  });
  it("충돌이나 수 불일치 때 선택을 유지하며 다시 시도해도 기존 문항은 승인했다고 표시하지 않는다", async () => {
    const { user, save } = await open();
    save
      .mockResolvedValueOnce(
        json({ error: { message: "문항이 바뀌었습니다." } }, 409),
      )
      .mockResolvedValueOnce(json({ data: { created: 1, existing: 0 } }))
      .mockResolvedValueOnce(json({ data: { created: 0, existing: 2 } }));
    await user.click(screen.getByRole("button", { name: "검수 전체 선택" }));
    const button = screen.getByRole("button", {
      name: "2문항 검수 대기에 담기",
    });
    await user.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "문항이 바뀌었습니다.",
    );
    await user.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "담은 수를 확인할 수 없습니다",
    );
    expect(screen.getByLabelText("2번 검수 선택")).toBeChecked();
    await user.click(button);
    expect(
      await screen.findByText("이미 담긴 2문항은 기존 상태를 유지했습니다."),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /문항 검수 대기에 담기/ }),
    ).toBeNull();
  });
});
