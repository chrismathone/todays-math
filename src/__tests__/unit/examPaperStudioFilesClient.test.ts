// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { loadExamPaperStudioFiles } from "@/components/exam-analysis/studioBridgeClient";

/**
 * 기출분석 → 문제 추출: 시험지 원본을 «문제 추출»이 여는 파일로 가져온다(검토서 §6 A안).
 * 서버가 낸 서명된 읽기 주소를 저장된 차례대로 읽고, 이름은 시험지 제목(문제 추출의 자료 이름이 첫 파일 이름을 따른다).
 * 못 가져오면 조용히 빼지 않고 까닭을 알린다 — 문제 추출 화면이 «복원 실패» 자리에 보인다.
 * 실제 서버 · Supabase 를 부르지 않는다 — fetch 를 갈아 끼운다.
 */
const paperId = "cmb1x2y3z0000abcd1234efgh";
const signed = (name: string) =>
  `https://abcdefghijklmnopqrst.supabase.co/storage/v1/object/sign/exam-analysis-private/exam-analysis/b/${name}?token=t`;

function server(
  files: { name: string; type: string; body: string }[],
  over: {
    listStatus?: number;
    listBody?: unknown;
    failAt?: string;
    api?: string;
  } = {},
) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input);
    if (url === `${over.api ?? "/api/exam-analysis"}/${paperId}/files`)
      return Response.json(
        over.listBody ?? {
          data: {
            title: "가람중 2026 1학기 중간",
            files: files.map((f) => ({ url: signed(f.name), name: f.name })),
          },
        },
        { status: over.listStatus ?? 200 },
      );
    const file = files.find((f) => url === signed(f.name));
    if (!file || file.name === over.failAt)
      return new Response("no", { status: 400 });
    return new Response(file.body, { headers: { "content-type": file.type } });
  });
}

describe("시험지 원본 → 문제 추출 파일", () => {
  it("영어 기출분석은 영어 주소에서 읽는다(한 주소가 두 과목을 섞지 않는다)", async () => {
    const api = "/api/exam-analysis/english";
    const fetchMock = server(
      [{ name: "u1.pdf", type: "application/pdf", body: "1" }],
      {
        api,
      },
    );
    const files = await loadExamPaperStudioFiles(paperId, fetchMock, api);
    expect(files.map((f) => f.name)).toEqual(["가람중 2026 1학기 중간.pdf"]);
    expect(String(fetchMock.mock.calls[0]![0])).toBe(`${api}/${paperId}/files`);
  });

  it("저장된 차례대로 · 제목 이름 · 형식 그대로", async () => {
    const fetchMock = server([
      { name: "u1.jpg", type: "image/jpeg", body: "1" },
      { name: "u2.png", type: "image/png", body: "2" },
    ]);
    const files = await loadExamPaperStudioFiles(paperId, fetchMock);
    expect(files.map((f) => f.name)).toEqual([
      "가람중 2026 1학기 중간 (1).jpg",
      "가람중 2026 1학기 중간 (2).png",
    ]);
    expect(files.map((f) => f.type)).toEqual(["image/jpeg", "image/png"]);
    expect(await files[1]!.text()).toBe("2");
    // 서명 주소에는 쿠키 · 출처를 싣지 않는다
    const init = fetchMock.mock.calls[1]![1]!;
    expect(init.credentials).toBe("omit");
    expect(init.referrerPolicy).toBe("no-referrer");
  });

  it("저장소가 형식을 안 알려 주면 이름의 확장자로 — PDF 를 그림으로 열지 않게", async () => {
    const fetchMock = server([
      { name: "old.pdf", type: "application/octet-stream", body: "%PDF" },
    ]);
    const [file] = await loadExamPaperStudioFiles(paperId, fetchMock);
    expect(file!.name).toBe("가람중 2026 1학기 중간.pdf");
    expect(file!.type).toBe("application/pdf");
  });

  it("서버가 거절하면 그 문장을 그대로 알린다", async () => {
    const fetchMock = server([], {
      listStatus: 404,
      listBody: {
        error: {
          code: "NOT_FOUND",
          message: "시험지 원본을 찾을 수 없습니다.",
        },
      },
    });
    await expect(loadExamPaperStudioFiles(paperId, fetchMock)).rejects.toThrow(
      "시험지 원본을 찾을 수 없습니다.",
    );
  });

  it("🔴 한 장이라도 못 읽으면 실패 — 한 장 빠진 시험지를 열지 않는다", async () => {
    const fetchMock = server(
      [
        { name: "u1.jpg", type: "image/jpeg", body: "1" },
        { name: "u2.jpg", type: "image/jpeg", body: "2" },
      ],
      { failAt: "u2.jpg" },
    );
    await expect(loadExamPaperStudioFiles(paperId, fetchMock)).rejects.toThrow(
      "시험지 원본을 불러오지 못했습니다.",
    );
  });

  it("망이 끊기거나 답이 비었으면 같은 문장으로", async () => {
    const offline = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(loadExamPaperStudioFiles(paperId, offline)).rejects.toThrow(
      "시험지 원본을 불러오지 못했습니다.",
    );
    const empty = server([], { listBody: { data: { title: "x", files: [] } } });
    await expect(loadExamPaperStudioFiles(paperId, empty)).rejects.toThrow(
      "시험지 원본을 불러오지 못했습니다.",
    );
  });

  it("시험지 id 를 주소에 그대로 싣지 않는다(인코딩)", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json({ error: { message: "x" } }, { status: 404 }),
    );
    await expect(
      loadExamPaperStudioFiles("a/../b", fetchMock),
    ).rejects.toThrow();
    expect(String(fetchMock.mock.calls[0]![0])).toBe(
      "/api/exam-analysis/a%2F..%2Fb/files",
    );
  });
});
