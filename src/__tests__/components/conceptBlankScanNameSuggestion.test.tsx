import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
vi.mock("@/components/concept-blank/scan/image", async (load) => ({
  ...(await load<typeof import("@/components/concept-blank/scan/image")>()),
  encodeScanPhoto: vi.fn(async () => ({
    dataUrl: "data:image/jpeg;base64,AA",
  })),
}));
import { ScanNameCapture } from "@/components/concept-blank/scan/ScanNameCapture";
import type { ScanSource } from "@/components/concept-blank/scan/api";
import type { ScanNameCaptureView } from "@/contracts/conceptBlankScanName.contract";

const issueId = "11111111-1111-4111-8111-111111111111";
const captureId = "22222222-2222-4222-8222-222222222222";
const near = "33333333-3333-4333-8333-333333333333";
const other = "44444444-4444-4444-8444-444444444444";
const view: ScanNameCaptureView = {
  id: captureId,
  printedSheetId: issueId,
  submissionId: null,
  job: null,
  lastError: null,
  writtenName: { text: "긴재윤", status: "read" },
  result: "none",
  suggestion: { id: near, name: "김재윤", className: "중2A" },
  students: [
    {
      id: near,
      name: "김재윤",
      className: "중2A",
      candidate: false,
      similar: true,
    },
    {
      id: other,
      name: "홍길동",
      className: "중2A",
      candidate: false,
      similar: false,
    },
  ],
  hasMoreStudents: false,
};
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it("offers the one similar roster name as a single tap and links only when pressed", async () => {
  window.history.replaceState(
    null,
    "",
    `/concept-blank/scan?nameCapture=${captureId}`,
  );
  const nameAction = vi.fn(async () => ({
    id: "55555555-5555-4555-8555-555555555555",
  }));
  const source = {
    nameGet: vi.fn(async () => view),
    nameAction,
  } as unknown as ScanSource;
  const onLinked = vi.fn(async () => {});
  render(
    <ScanNameCapture issueId={issueId} source={source} onLinked={onLinked} />,
  );
  const link = await screen.findByRole("button", {
    name: "김재윤 학생으로 연결",
  });
  // 권할 이름이 있으면 고르기 창을 저절로 열어 단추를 가리지 않는다.
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("button", { name: "다른 학생 고르기" })).toBeTruthy();
  expect(nameAction).not.toHaveBeenCalled();
  fireEvent.click(link);
  await waitFor(() =>
    expect(nameAction).toHaveBeenCalledWith(captureId, {
      action: "choose",
      studentId: near,
    }),
  );
  await waitFor(() => expect(onLinked).toHaveBeenCalled());
});

it("shows why the first-page photo was refused in a card over the screen", async () => {
  // 원장님 2026-12-04 «왜 거절되었는지 촬영하는 사용자 입장에선 이유도 알 수 없는데»
  const reason =
    "사진 속 QR을 읽지 못했습니다. QR과 네 모서리가 모두 보이게 다시 찍어 주세요.";
  const source = {
    nameStart: vi.fn(async () => {
      throw new Error(reason);
    }),
  } as unknown as ScanSource;
  const { container } = render(
    <ScanNameCapture issueId={issueId} source={source} onLinked={vi.fn()} />,
  );
  fireEvent.change(container.querySelector('input[capture="environment"]')!, {
    target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] },
  });
  const card = await screen.findByRole("alertdialog");
  expect(card.textContent).toContain("사진을 저장하지 못했습니다");
  expect(card.textContent).toContain(reason);
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});
