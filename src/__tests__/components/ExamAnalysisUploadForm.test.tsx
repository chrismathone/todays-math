import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UploadForm } from "@/components/exam-analysis/UploadForm";
import { examPaperCreateRequestSchema } from "@/contracts/examAnalysis.contract";

const filename = "[경명여고][1][공수1][26-1-기말] (원본)(쫀쫀).pdf";
const title = "경명여고 1학년 공통수학1 2026년 1학기 기말고사";
const dropdown = (name: string | RegExp) =>
  screen.getByRole("combobox", { name });

afterEach(() => vi.unstubAllGlobals());

// 실제 업로드 양식과 클라이언트를 거쳐 시험지 만들기 요청까지 확인한다.
async function pickFirstFile(name: string) {
  const user = userEvent.setup();
  const onDone = vi.fn();
  const uploadUrl = "https://s.example/upload";
  let submitted: unknown;
  const request = vi.fn<typeof fetch>(async (url, init) => {
    if (url === "/api/exam-analysis/signed-upload-urls")
      return Response.json({
        data: [
          {
            key: "exam-analysis/b/k.pdf",
            uploadUrl,
            contentType: "application/pdf",
          },
        ],
      });
    if (url === uploadUrl && init?.method === "PUT") return new Response();
    if (url === "/api/exam-analysis" && init?.method === "POST") {
      submitted = JSON.parse(String(init.body));
      return Response.json({ data: { id: "p1" } });
    }
    throw new Error(`예상하지 않은 요청: ${init?.method} ${url}`);
  });
  vi.stubGlobal("fetch", request);
  render(<UploadForm onDone={onDone} onCancel={vi.fn()} />);
  const file = new File(["%PDF-1.7"], name, { type: "application/pdf" });
  await user.upload(screen.getByLabelText(/클릭하거나 파일을 드래그/), file);
  expect(request).not.toHaveBeenCalled();

  async function submit() {
    await user.click(screen.getByRole("button", { name: "업로드" }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith("p1"));
    return examPaperCreateRequestSchema.parse(submitted);
  }
  return { user, submit };
}

describe("기출분석 수학 시험지 업로드", () => {
  it.each(["NFC", "NFD"])(
    "%s 파일명에서 시험 정보를 채우고 괄호 접미사를 뺀 제목으로 제출한다",
    async (form) => {
      const original = filename.normalize(form);
      const { submit } = await pickFirstFile(original);
      expect(screen.getByTitle(original)).toBeVisible();
      expect(screen.getByRole("textbox", { name: "학교명" })).toHaveValue(
        "경명여고",
      );
      expect(dropdown(/학년/)).toHaveValue("고1");
      expect(dropdown("세부 과목")).toHaveValue("공통수학1");
      expect(dropdown("연도")).toHaveDisplayValue("2026년");
      expect(dropdown("학기")).toHaveDisplayValue("1학기");
      expect(dropdown("시험 종류")).toHaveDisplayValue("기말고사");
      expect(screen.getByRole("textbox", { name: /제목/ })).toHaveValue(title);

      expect(await submit()).toMatchObject({
        schoolName: "경명여고",
        grade: "고1",
        category: "공통수학1",
        examYear: 2026,
        examSemester: 1,
        examCategory: "FINAL",
        examScope: null,
        title,
      });
    },
  );

  it("자동으로 채운 항목을 직접 수정하면 수정한 값으로 제출한다", async () => {
    const { user, submit } = await pickFirstFile(filename);
    const titleInput = screen.getByRole("textbox", { name: /제목/ });
    await user.clear(titleInput);
    await user.type(titleInput, "가람고 중간고사");
    const school = screen.getByRole("textbox", { name: "학교명" });
    await user.clear(school);
    await user.type(school, "가람고");
    await user.selectOptions(dropdown(/학년/), "고2");
    await user.selectOptions(dropdown("세부 과목"), "대수");
    await user.selectOptions(dropdown("연도"), "2025");
    await user.selectOptions(dropdown("학기"), "2");
    await user.selectOptions(dropdown("시험 종류"), "MIDTERM");

    expect(await submit()).toMatchObject({
      schoolName: "가람고",
      grade: "고2",
      category: "대수",
      examYear: 2025,
      examSemester: 2,
      examCategory: "MIDTERM",
      title: "가람고 중간고사",
    });
  });
});
