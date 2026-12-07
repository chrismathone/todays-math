import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AdminExamAnalysisPage from "@/app/admin/exam-analysis/page";

import {
  adminAccount,
  approvedAccount,
  pendingAccount,
  rejectedAccount,
} from "./adminFixtures";

/**
 * 관리 콘솔 «기출분석 관리» 페이지의 문 — 최고관리자만(관문과 따로 페이지 스스로도 막는다).
 * 머리의 «기출분석 관리» 링크는 아직 켜지 않는다(`showExamAnalysis` — 리드가 여는 날 켠다).
 */

const access = vi.hoisted(() => vi.fn());
const header = vi.hoisted(() => vi.fn());
const screenProps = vi.hoisted(() => vi.fn());
vi.mock("@/lib/accountAccess", () => ({ getAccountAccess: access }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/components/admin/AdminHeader", () => ({
  default: (props: Record<string, unknown>) => {
    header(props);
    return <span>admin-header</span>;
  },
}));
vi.mock("@/components/exam-analysis/admin/AnalysisAdmin", () => ({
  AnalysisAdmin: (props: Record<string, unknown>) => {
    screenProps(props);
    return <span>exam-analysis-admin</span>;
  },
}));

const BRANCH = "55555555-5555-4555-8555-555555555555";
const page = (query: Record<string, string> = {}) =>
  AdminExamAnalysisPage({ searchParams: Promise.resolve(query) });

beforeEach(() => {
  access.mockReset();
  header.mockReset();
  screenProps.mockReset();
});

describe("exam analysis administrator page", () => {
  it("lets only an approved highest administrator in", async () => {
    access.mockResolvedValue(null);
    await expect(page()).rejects.toThrow(
      "redirect:/login?callbackUrl=%2Fadmin%2Fexam-analysis",
    );
    for (const account of [pendingAccount, rejectedAccount]) {
      access.mockResolvedValue(account);
      await expect(page()).rejects.toThrow("redirect:/approval-pending");
    }
    access.mockResolvedValue(approvedAccount);
    await expect(page()).rejects.toThrow("redirect:/");
    access.mockResolvedValue({
      ...adminAccount,
      isSuperAdmin: false,
      branchId: BRANCH,
      branchRole: "owner",
    });
    await expect(page()).rejects.toThrow("redirect:/");
    expect(screenProps).not.toHaveBeenCalled();

    access.mockResolvedValue(adminAccount);
    render(await page());
    expect(
      screen.getByRole("heading", { name: "기출분석 관리" }),
    ).toBeInTheDocument();
    expect(screen.getByText("exam-analysis-admin")).toBeInTheDocument();
  });

  it("marks the header slot without switching the header link on", async () => {
    access.mockResolvedValue(adminAccount);
    render(await page());
    const props = header.mock.calls[0][0] as Record<string, unknown>;
    expect(props.active).toBe("examAnalysis");
    expect(props.showExamAnalysis).toBeUndefined();
  });

  it("reopens the tab and branch from the address and ignores unknown values", async () => {
    access.mockResolvedValue(adminAccount);
    render(await page({ tab: "teachers", branchId: BRANCH }));
    expect(screenProps).toHaveBeenLastCalledWith({
      initialTab: "teachers",
      initialBranchId: BRANCH,
    });
    render(await page({ tab: "other", branchId: "not-a-uuid" }));
    expect(screenProps).toHaveBeenLastCalledWith({
      initialTab: "references",
      initialBranchId: null,
    });
  });
});
