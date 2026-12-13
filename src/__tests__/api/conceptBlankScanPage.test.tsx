import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
const mock = vi.hoisted(() => ({
  auth: vi.fn(),
  session: vi.fn(),
  query: vi.fn(),
}));
vi.mock("@/lib/session", () => ({ getSessionUser: mock.session }));
vi.mock("@/lib/concept-blank/scan/database.server", () => ({
  scanDatabase: { query: mock.query },
}));
import RecordsPage from "@/app/(main)/concept-blank/records/page";
vi.mock("@/lib/auth", () => ({ auth: mock.auth }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
import Page from "@/app/(main)/concept-blank/scan/page";
import ScanApp from "@/components/concept-blank/scan/ScanApp";
const query = {
  p: "00000000-0000-4000-8000-000000000001",
  page: "3",
  part: "student",
};
const call = (params: Record<string, string | string[]> = query) =>
  Page({ searchParams: Promise.resolve(params) });
beforeEach(() => mock.auth.mockResolvedValue(null));
it("쓰기를 다시 닫아도 이미 학생지를 발행한 교사에게 학생별 기록으로 가는 길이 남는다", async () => {
  mock.session.mockResolvedValue({ id: query.p, menus: ["conceptBlank"] });
  mock.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ found: 1 }]);
  vi.stubEnv("CONCEPT_BLANK_ASSIGNED_PRINT", undefined);
  try {
    expect((await RecordsPage()).props.printHistory).toBe(false);
    expect((await RecordsPage()).props.printHistory).toBe(true);
  } finally {
    vi.unstubAllEnvs();
  }
});
describe("public QR landing and authenticated scan page", () => {
  it("배정 QR을 익명으로 열거나 첫 비밀번호를 바꿔도 같은 부와 쪽으로 돌아온다", async () => {
    const params = { a: query.p, page: query.page, part: query.part };
    const dest = encodeURIComponent(
      "/concept-blank/scan?a=" + params.a + "&page=3&part=student",
    );
    const html = renderToStaticMarkup(await call(params));
    expect(html).toContain(dest);
    expect(html).not.toContain("배정 학생");
    mock.auth.mockResolvedValue({
      student: { studentId: "student", mustChangePassword: true },
    });
    await expect(call(params)).rejects.toThrow(
      "REDIRECT /learn/password?returnTo=" + dest,
    );
    mock.auth.mockResolvedValue({
      student: { studentId: "student", mustChangePassword: false },
    });
    expect((await call(params)).props.destination).toEqual({
      ...params,
      page: 3,
    });
  });
  it("shows login with an exact return destination without looking up questions", async () => {
    const html = renderToStaticMarkup(await call());
    expect(html).toContain("로그인 후 촬영");
    expect(html).toContain("returnTo=");
    expect(html).toContain("page%3D3");
    expect(html).not.toContain("답안 주인");
  });
  it("rejects answer-key and old/unissued links without mounting the student app", async () => {
    expect(
      renderToStaticMarkup(await call({ ...query, part: "key" })),
    ).toContain("채점표");
    expect(renderToStaticMarkup(await call({ code: "old" }))).toContain(
      "새로 발행",
    );
    expect(
      renderToStaticMarkup(await call({ ...query, p: [query.p, query.p] })),
    ).toContain("새로 발행");
  });
  it("preserves the QR through mandatory password change", async () => {
    mock.auth.mockResolvedValue({
      student: { studentId: "student", mustChangePassword: true },
    });
    await expect(call()).rejects.toThrow("REDIRECT /learn/password?returnTo=");
  });
  it("mounts authenticated students and approved teachers with the existing menu", async () => {
    mock.auth.mockResolvedValue({
      student: { studentId: "student", mustChangePassword: false },
    });
    expect((await call()).type).toBe(ScanApp);
    mock.auth.mockResolvedValue({
      user: {
        id: "teacher",
        role: "director",
        approvalStatus: "approved",
        menus: ["conceptBlank"],
      },
    });
    expect((await call()).type).toBe(ScanApp);
    mock.auth.mockResolvedValue({
      user: {
        id: "teacher",
        role: "director",
        approvalStatus: "approved",
        menus: [],
      },
    });
    await expect(call()).rejects.toThrow("NOT_FOUND");
  });
});
