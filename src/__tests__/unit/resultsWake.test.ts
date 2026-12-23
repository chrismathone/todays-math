// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  after: vi.fn(),
  find: vi.fn(),
  student: vi.fn(),
  binding: vi.fn(),
  configs: vi.fn(),
  request: vi.fn(),
}));
vi.mock("next/server", () => ({ after: mocks.after }));
vi.mock("@/lib/db", () => ({
  db: {
    test: { findUnique: mocks.find },
    student: { findUnique: mocks.student },
    eywaBinding: { findUnique: mocks.binding },
  },
}));
vi.mock("@/lib/eywa/managedTransport", () => ({
  bindingConfigs: mocks.configs,
  sourceRequest: mocks.request,
}));
import {
  RESULTS_WAKE_PATH,
  wakeEywaBranchResults,
  wakeEywaResults,
  wakeEywaStudentResults,
} from "@/lib/eywa/resultsWake";

const config = { bindingId: "binding" };
const run = async () => {
  wakeEywaResults("test");
  await mocks.after.mock.calls.at(-1)?.[0]();
};
const runStudent = async () => {
  wakeEywaStudentResults("student");
  await mocks.after.mock.calls.at(-1)?.[0]();
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.configs.mockReturnValue([config]);
  mocks.find.mockResolvedValue({
    predictionRunId: null,
    class: { eywaBindingId: "binding" },
  });
  mocks.student.mockResolvedValue({ eywaBindingId: "binding" });
});

describe("aywa results wake (2026-10-17)", () => {
  it("signals the fixed binding after the response, with no result content", async () => {
    await run();
    expect(mocks.request).toHaveBeenCalledWith(
      config,
      "control",
      RESULTS_WAKE_PATH,
      { bindingId: "binding" },
    );
  });
  it("skips unlinked classes, prediction papers and unconfigured bindings", async () => {
    mocks.find.mockResolvedValueOnce({
      predictionRunId: null,
      class: { eywaBindingId: null },
    });
    await run();
    mocks.find.mockResolvedValueOnce({
      predictionRunId: "run",
      class: { eywaBindingId: "binding" },
    });
    await run();
    mocks.configs.mockReturnValueOnce([]);
    await run();
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("never throws into grading — outages and calls outside a request are swallowed", async () => {
    mocks.request.mockRejectedValueOnce(new Error("source_unavailable"));
    await expect(run()).resolves.toBeUndefined();
    mocks.after.mockImplementationOnce(() => {
      throw new Error("outside request scope");
    });
    expect(() => wakeEywaResults("test")).not.toThrow();
  });
});

describe("지문 과제의 «가져가라» 신호 — 학생의 연결로 같은 신호를 보낸다 (2026-12-23)", () => {
  it("응답 뒤에 그 학생의 연결 번호만 보낸다 — 학생 · 과제 · 점수는 싣지 않는다", async () => {
    wakeEywaStudentResults("student");
    expect(mocks.student).not.toHaveBeenCalled();
    await mocks.after.mock.calls.at(-1)?.[0]();
    expect(mocks.student).toHaveBeenCalledWith({
      where: { id: "student" },
      select: { eywaBindingId: true },
    });
    expect(mocks.request).toHaveBeenCalledWith(
      config,
      "control",
      RESULTS_WAKE_PATH,
      { bindingId: "binding" },
    );
  });
  it("에이와에 없는 학생 · 없는 학생 · 설정이 없는 연결은 보내지 않는다", async () => {
    mocks.student.mockResolvedValueOnce({ eywaBindingId: null });
    await runStudent();
    mocks.student.mockResolvedValueOnce(null);
    await runStudent();
    expect(mocks.configs).not.toHaveBeenCalled();
    mocks.configs.mockReturnValueOnce([]);
    await runStudent();
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("실패는 제출로 새지 않는다", async () => {
    mocks.student.mockRejectedValueOnce(new Error("db down"));
    await expect(runStudent()).resolves.toBeUndefined();
    mocks.request.mockRejectedValueOnce(new Error("source_unavailable"));
    await expect(runStudent()).resolves.toBeUndefined();
    mocks.after.mockImplementationOnce(() => {
      throw new Error("outside request scope");
    });
    expect(() => wakeEywaStudentResults("student")).not.toThrow();
  });
});

describe("지문 과제를 취소한 뒤의 신호 — 과제의 지점에 이어진 연결로 보낸다 (2026-12-23)", () => {
  const live = {
    id: "binding",
    retiredAt: null,
    enabled: true,
    mode: "active",
  };
  const runBranch = async () => {
    wakeEywaBranchResults("branch");
    await mocks.after.mock.calls.at(-1)?.[0]();
  };

  it("응답 뒤에 그 지점의 연결 번호만 보낸다", async () => {
    mocks.binding.mockResolvedValue(live);
    wakeEywaBranchResults("branch");
    expect(mocks.binding).not.toHaveBeenCalled();
    await mocks.after.mock.calls.at(-1)?.[0]();
    expect(mocks.binding).toHaveBeenCalledWith(
      expect.objectContaining({ where: { targetBranchId: "branch" } }),
    );
    expect(mocks.request).toHaveBeenCalledWith(
      config,
      "control",
      RESULTS_WAKE_PATH,
      { bindingId: "binding" },
    );
  });
  it("연결이 없는 지점 · 끊겼거나 꺼졌거나 시험 중인 연결 · 설정이 없는 연결은 보내지 않는다", async () => {
    for (const binding of [
      null,
      { ...live, retiredAt: new Date("2026-12-01T00:00:00.000Z") },
      { ...live, enabled: false },
      { ...live, mode: "shadow" },
    ]) {
      mocks.binding.mockResolvedValueOnce(binding);
      await runBranch();
    }
    expect(mocks.configs).not.toHaveBeenCalled();
    mocks.binding.mockResolvedValueOnce(live);
    mocks.configs.mockReturnValueOnce([]);
    await runBranch();
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("실패는 취소로 새지 않는다", async () => {
    mocks.binding.mockRejectedValueOnce(new Error("db down"));
    await expect(runBranch()).resolves.toBeUndefined();
    mocks.after.mockImplementationOnce(() => {
      throw new Error("outside request scope");
    });
    expect(() => wakeEywaBranchResults("branch")).not.toThrow();
  });
});
