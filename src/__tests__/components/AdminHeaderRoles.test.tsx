import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AdminHeader from "@/components/admin/AdminHeader";
const identity = { name: "관리자", email: "manager@example.test" };
describe("Eywa administrator shell", () => {
  it("shows highest administrator branch and SRS links with active Eywa navigation", () => {
    render(<AdminHeader identity={identity} active="eywa" isSuperAdmin />);
    expect(screen.getByRole("link", { name: "에이와 연결" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: /지점 관리/ })).toHaveAttribute(
      "href",
      "/admin/branches",
    );
    expect(screen.getByRole("link", { name: /SRS 현황/ })).toHaveAttribute(
      "href",
      "/admin/math-srs",
    );
  });
  it("returns a branch manager to its own branch without platform links", () => {
    render(
      <AdminHeader identity={identity} active="eywa" isSuperAdmin={false} />,
    );
    expect(screen.getByRole("link", { name: "에이와 연결" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: /내 지점 관리/ })).toHaveAttribute(
      "href",
      "/branch",
    );
    expect(
      screen.queryByRole("link", { name: /SRS 현황/ }),
    ).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/admin/branches"]')).toBeNull();
  });
  it("shows the exam analysis console link only to a highest administrator when it is switched on", () => {
    const { unmount } = render(
      <AdminHeader
        identity={identity}
        active="examAnalysis"
        isSuperAdmin
        showExamAnalysis
      />,
    );
    const link = screen.getByRole("link", { name: /기출분석 관리/ });
    expect(link).toHaveAttribute("href", "/admin/exam-analysis");
    expect(link).toHaveAttribute("aria-current", "page");
    unmount();
    // 기본은 꺼져 있다 — 기출분석 메뉴를 열기 전에는 운영 콘솔에 링크가 서지 않는다
    const { unmount: unmountDefault } = render(
      <AdminHeader identity={identity} isSuperAdmin />,
    );
    expect(
      screen.queryByRole("link", { name: /기출분석 관리/ }),
    ).not.toBeInTheDocument();
    unmountDefault();
    render(
      <AdminHeader identity={identity} isSuperAdmin={false} showExamAnalysis />,
    );
    expect(
      screen.queryByRole("link", { name: /기출분석 관리/ }),
    ).not.toBeInTheDocument();
  });
});
