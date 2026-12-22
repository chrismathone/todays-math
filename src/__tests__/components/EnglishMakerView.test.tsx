/**
 * 오늘 영어 — «문제 제작» 만들기 · 지문 (D-148 · Hi-fi H3 2026-12-22).
 *
 * 원문 → 조건 → 만들기 → 결과 검토 → 시험을 골라 초안 저장. MSW 핸들러는 shell 소유라 이 시험은 `fetch` 를
 * `vi.stubGlobal` 로 세운다. 표본 지문은 우리가 지은 짧은 글이다(교재·출판사 지문 아님).
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installDialogShim } from "./EnglishStudio.harness";
import EnglishMakerView from "@/components/english/EnglishMakerView";
import type {
  EnglishExam,
  EnglishMaterial,
} from "@/contracts/english.contract";
import type { EnglishBankMakerSeed } from "@/contracts/englishBank.contract";

const passage =
  "Haru walks to school with her younger brother every morning. On the way they count the red cars and guess how many they will see tomorrow. Their guesses are rarely correct, but the game makes the long walk feel short. Their mother says that small games are the easiest way to practice patience.";

const exam: EnglishExam = {
  id: "20000000-0000-4000-8000-000000000001",
  school: "한빛중학교",
  grade: "중2",
  title: "2학기 중간고사",
  examDate: null,
  types: ["주제", "어법"],
  materialCount: 1,
  setCount: 0,
  reviewedCount: 0,
  createdAt: "2026-09-30T00:00:00.000Z",
  updatedAt: "2026-09-30T00:00:00.000Z",
};

const materials: EnglishMaterial[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    examId: exam.id,
    name: "3과 지문",
    mimeType: "text/plain",
    size: passage.length,
    hasFile: false,
    content: passage,
    createdAt: "2026-09-30T00:00:00.000Z",
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    examId: exam.id,
    name: "시험 범위.pdf",
    mimeType: "application/pdf",
    size: 1024,
    hasFile: true,
    content: null,
    createdAt: "2026-09-30T00:00:00.000Z",
  },
];

const goodDraft = {
  title: "등굣길의 놀이",
  passage,
  questions: [
    {
      type: "주제",
      prompt: "윗글의 주제로 가장 적절한 것은?",
      options: [
        "small games make waiting easier",
        "how to count cars",
        "why brothers argue",
        "the best road to school",
        "a mother's rules",
      ],
      answer: "1",
      explanation: "작은 놀이가 긴 길을 짧게 느끼게 한다는 글입니다.",
      evidence: "small games are the easiest way to practice patience",
    },
    {
      type: "어법",
      prompt:
        "다음 밑줄 친 부분 중 어법상 틀린 것은?\nHaru ① walks to school ② with her younger brother. On the way they ③ counts the red cars and ④ guess how many they ⑤ will see tomorrow.",
      options: ["①", "②", "③", "④", "⑤"],
      answer: "3",
      explanation: "주어가 복수(they)이므로 count 가 맞습니다.",
      evidence: "On the way they count the red cars",
    },
    {
      type: "주제",
      prompt: "윗글의 제목으로 가장 적절한 것은?",
      options: [
        "Counting Red Cars",
        "A Long Vacation",
        "The Fastest Runner",
        "Homework at Night",
        "A New Bicycle",
      ],
      answer: "1",
      explanation: "빨간 차 세기 놀이가 글의 소재입니다.",
      evidence: "they count the red cars",
    },
  ],
};

const savedSet = (id: string, source: string) => ({
  data: {
    id,
    examId: exam.id,
    title: "저장된 세트",
    status: "초안",
    source,
    questionCount: 1,
    types: ["주제"],
    revision: 1,
    createdAt: "2026-09-30T00:00:00.000Z",
    updatedAt: "2026-09-30T00:00:00.000Z",
    passage,
    questions: goodDraft.questions.slice(0, 1),
  },
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const fetchMock = vi.fn();
const onSaved = vi.fn();
const onNotice = vi.fn();

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const pickCount = (count: number) =>
  fireEvent.click(screen.getByLabelText(`${count}문항`));
const typePassage = (value: string) =>
  fireEvent.change(screen.getByLabelText("원문", { selector: "textarea" }), {
    target: { value },
  });
const passageBox = () =>
  screen.getByLabelText("원문", { selector: "textarea" });
const press = (name: string) =>
  act(async () => {
    fireEvent.click(button(name));
  });

function setup(nextExam: EnglishExam | null = exam) {
  return render(
    <EnglishMakerView
      exam={nextExam}
      materials={materials}
      onSaved={onSaved}
      onNotice={onNotice}
    />,
  );
}

/** «AI로 쓰기»에 주제를 넣는다 — 결과가 떠 있으면 조건부터 편다 */
function fillTopic(value = "등굣길") {
  const unfold = screen.queryByRole("button", { name: "조건 펴기" });
  if (unfold) fireEvent.click(unfold);
  fireEvent.click(button("AI로 쓰기"));
  fireEvent.change(screen.getByLabelText("원문의 주제와 요청"), {
    target: { value },
  });
}

async function lastRequestBody() {
  const call = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return JSON.parse(String(call[1].body)) as Record<string, unknown>;
}

beforeEach(() => {
  fetchMock.mockReset();
  onSaved.mockReset();
  onNotice.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  installDialogShim();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("만들기 전 화면", () => {
  it("원문과 조건이 나란히 서고, 원문이 없으면 [만들기]가 꺼져 있다 — 학교 고르기 · 외부 자료 입구는 없다", () => {
    setup();
    expect(
      screen.getByRole("heading", { level: 1, name: "문제 제작" }),
    ).toBeVisible();
    expect(button("붙여넣기")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("AI로 만들기")).toBeChecked();
    expect(screen.getByLabelText("학년")).toHaveValue("중2");
    expect(button("만들기")).toBeDisabled();
    expect(screen.queryByLabelText("저장할 시험")).toBeNull();
    expect(screen.queryByText(/ChatGPT|외부 자료/)).toBeNull();
    typePassage(passage);
    expect(button("만들기")).toBeEnabled();
  });

  it("이 시험의 글 자료를 창에서 고른다 — 파일 자료는 목록에 없다", () => {
    setup();
    fireEvent.click(button("자료함"));
    expect(button("만들기")).toBeDisabled();
    fireEvent.click(button("원문 고르기"));
    expect(screen.queryByText("시험 범위.pdf")).toBeNull();
    fireEvent.click(button(/3과 지문/));
    expect(passageBox()).toHaveValue(passage);
    expect(screen.getByText("3과 지문")).toBeVisible();
    expect(button("바꾸기")).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("출제 설정을 다시 불러온다", () => {
    setup();
    fireEvent.click(screen.getByLabelText("서술형"));
    fireEvent.click(screen.getByLabelText("주제"));
    fireEvent.click(button("2학기 중간고사 출제 설정 불러오기"));
    expect(screen.getByLabelText("주제")).toBeChecked();
    expect(screen.getByLabelText("서술형")).not.toBeChecked();
  });
});

describe("첫 시험이 나중에 들어올 때", () => {
  const props = { materials, onSaved, onNotice };
  const six: EnglishExam = {
    ...exam,
    types: ["주제", "내용 일치", "어법", "빈칸 추론", "문장 삽입", "서술형"],
  };

  it("조건을 안 건드렸으면 그 시험의 유형과 문항 수를 한 번 채운다 — 시험을 또 바꿔도 덮지 않는다", () => {
    const view = render(<EnglishMakerView exam={null} {...props} />);
    expect(screen.getByLabelText("서술형")).not.toBeChecked();
    view.rerender(<EnglishMakerView exam={six} {...props} />);
    for (const type of six.types)
      expect(screen.getByLabelText(type)).toBeChecked();
    expect(screen.getByLabelText("6문항")).toBeChecked();
    view.rerender(
      <EnglishMakerView
        exam={{
          ...exam,
          id: "20000000-0000-4000-8000-000000000002",
          types: ["해석"],
        }}
        {...props}
      />,
    );
    expect(screen.getByLabelText("해석")).not.toBeChecked();
    expect(screen.getByLabelText("서술형")).toBeChecked();
  });

  it("먼저 고른 유형은 그대로 둔다", () => {
    const view = render(<EnglishMakerView exam={null} {...props} />);
    fireEvent.click(screen.getByLabelText("해석"));
    view.rerender(<EnglishMakerView exam={six} {...props} />);
    expect(screen.getByLabelText("해석")).toBeChecked();
    expect(screen.getByLabelText("서술형")).not.toBeChecked();
    expect(screen.getByLabelText("5문항")).toBeChecked();
  });
});

describe("시험은 저장할 때 고른다", () => {
  const generated = () =>
    jsonResponse({ data: { ...goodDraft, source: "deepseek" } });
  const other: EnglishExam = {
    ...exam,
    id: "20000000-0000-4000-8000-000000000002",
    school: "다른중학교",
  };
  const props = { materials, onSaved, onNotice };

  it("시험이 없어도 학년으로 만들고, 등록한 뒤 저장한다 — 초안은 남는다", async () => {
    fetchMock
      .mockResolvedValueOnce(generated())
      .mockResolvedValueOnce(jsonResponse(savedSet("first", "deepseek"), 201));
    const onNewExam = vi.fn();
    const view = render(
      <EnglishMakerView exam={null} onNewExam={onNewExam} {...props} />,
    );
    fireEvent.change(screen.getByLabelText("학년"), {
      target: { value: "고1" },
    });
    typePassage(passage);
    pickCount(3);
    fireEvent.click(screen.getByLabelText("어법"));
    await press("만들기");
    const body = await lastRequestBody();
    expect(body.grade).toBe("고1");
    expect(body).not.toHaveProperty("examId");
    expect(button("초안 저장")).toBeDisabled();
    fireEvent.click(button("새 시험 등록"));
    expect(onNewExam).toHaveBeenCalledTimes(1);

    view.rerender(<EnglishMakerView exam={exam} exams={[exam]} {...props} />);
    expect(screen.getByText("저장 전 초안")).toBeVisible();
    await press("초안 저장");
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      `/api/english/exams/${exam.id}/sets`,
    );
    expect(onSaved).toHaveBeenCalledWith("first");
  });

  it("저장하기 전에는 시험을 바꿔도 결과가 남고, 고른 시험으로 저장한다", async () => {
    fetchMock
      .mockResolvedValueOnce(generated())
      .mockResolvedValueOnce(jsonResponse(savedSet("moved", "deepseek"), 201));
    const onSelectExam = vi.fn();
    const more = { ...props, exams: [exam, other], onSelectExam };
    const view = render(<EnglishMakerView exam={exam} {...more} />);
    typePassage(passage);
    pickCount(3);
    await press("만들기");
    fireEvent.change(screen.getByLabelText("저장할 시험"), {
      target: { value: other.id },
    });
    expect(onSelectExam).toHaveBeenCalledWith(other.id);
    view.rerender(<EnglishMakerView exam={other} {...more} />);
    expect(screen.getByText("저장 전 초안")).toBeVisible();
    await press("초안 저장");
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      `/api/english/exams/${other.id}/sets`,
    );
  });

  it("들어갔는지 모르는 저장은 그 시험에 묶는다 — 고르기가 잠기고, 다른 시험에서는 돌아갈 길만 보인다", async () => {
    fetchMock
      .mockResolvedValueOnce(generated())
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: "저장 응답이 끊겼습니다." } }, 503),
      );
    const onSelectExam = vi.fn();
    const more = { ...props, exams: [exam, other], onSelectExam };
    const view = render(<EnglishMakerView exam={exam} {...more} />);
    typePassage(passage);
    pickCount(3);
    await press("만들기");
    await press("초안 저장");
    expect(screen.getByLabelText("저장할 시험")).toBeDisabled();
    expect(button("교사 수정")).toBeDisabled();
    view.rerender(<EnglishMakerView exam={other} {...more} />);
    expect(screen.queryByRole("button", { name: "다시 저장" })).toBeNull();
    fireEvent.click(button("그 시험으로"));
    expect(onSelectExam).toHaveBeenCalledWith(exam.id);
  });

  it("서버가 분명히 거절한 저장은 묶지 않는다 — 고치거나 다른 시험을 고를 수 있다", async () => {
    fetchMock
      .mockResolvedValueOnce(generated())
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: "시험을 찾을 수 없습니다." } }, 404),
      );
    render(
      <EnglishMakerView
        exam={exam}
        exams={[exam, other]}
        onSelectExam={vi.fn()}
        {...props}
      />,
    );
    typePassage(passage);
    pickCount(3);
    await press("만들기");
    await press("초안 저장");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "시험을 찾을 수 없습니다.",
    );
    expect(screen.getByLabelText("저장할 시험")).toBeEnabled();
    expect(button("교사 수정")).toBeEnabled();
  });

  it("조건은 한 줄로 접히고, 펴서 보다가 결과로 돌아온다", async () => {
    fetchMock.mockResolvedValueOnce(generated());
    setup();
    typePassage(passage);
    pickCount(3);
    await press("만들기");
    expect(screen.getByLabelText("만든 조건")).toHaveTextContent(
      "AI로 만들기 · 원문 유지 · 중2 · 표준 · 3문항 · 주제 · 어법",
    );
    expect(screen.queryByLabelText("제작 조건")).toBeNull();
    fireEvent.click(button("조건 펴기"));
    expect(passageBox()).toHaveValue(passage);
    expect(button("초안 저장")).toBeEnabled();
    fireEvent.click(button("결과 보기"));
    expect(screen.getByLabelText("1번 문항")).toBeVisible();
  });
});

describe("원문 복원", () => {
  it("고른 자료로 만들어 보고 저장한다 — 최대 문항 수 · 자료 이름이 남고 AI 를 부르지 않는다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(savedSet("set-2", "cloze"), 201));
    setup();
    fireEvent.click(screen.getByLabelText("원문 복원"));
    expect(button("AI로 쓰기")).toBeDisabled();
    fireEvent.click(button("자료함"));
    fireEvent.click(button("원문 고르기"));
    fireEvent.click(button(/3과 지문/));
    pickCount(3);
    await press("만들기");
    expect(fetchMock).not.toHaveBeenCalled();
    await press("초안 저장");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = await lastRequestBody();
    expect(body.source).toBe("cloze");
    expect(body.title).toContain("원문 복원");
    const questions = body.questions as { type: string }[];
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.length).toBeLessThanOrEqual(3);
    expect(questions.every((q) => q.type === "원문 복원")).toBe(true);
    expect(body.meta).toEqual({
      path: "cloze",
      count: 3,
      materialName: "3과 지문",
      clientKey: expect.any(String),
    });
    expect(onSaved).toHaveBeenCalledWith("set-2");
  });

  it("쓸 만한 문장이 없으면 사유를 보인다", async () => {
    setup();
    fireEvent.click(screen.getByLabelText("원문 복원"));
    typePassage("Go now.");
    await press("만들기");
    expect(screen.getByRole("alert")).toHaveTextContent("7단어 이상");
    expect(screen.queryByText("저장 전 초안")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("API 직접 생성", () => {
  it("503 후 입력을 유지한 채 같은 화면에서 연결을 다시 시도할 수 있다", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "AI_GENERATION_FAILED",
            message: "AI 연결이 설정되지 않았습니다.",
          },
        },
        503,
      ),
    );
    setup();
    fillTopic();
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
    expect(button("만들기")).not.toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "AI 연결이 설정되지 않았습니다.",
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다시 저장" })).toBeNull();
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(
      fetchMock.mock.calls[0]?.[1]?.body,
    );
  });

  it("200 결과를 먼저 보여주고 명시적 초안 저장 후 onSaved", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          data: { ...goodDraft, source: "deepseek" },
          model: { name: "gpt-6-luna", promptVersion: "v3" },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(savedSet("set-3", "deepseek"), 201));
    setup();
    fillTopic("등굣길의 놀이");
    pickCount(3);
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
    expect(onSaved).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [generateUrl, generateInit] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(generateUrl).toBe("/api/english/generate");
    const generateBody = JSON.parse(String(generateInit.body)) as Record<
      string,
      unknown
    >;
    expect(generateBody.grade).toBe(exam.grade);
    expect(generateBody).not.toHaveProperty("examId");
    expect(generateBody.topic).toBe("등굣길의 놀이");
    expect(generateBody.count).toBe(3);
    expect(generateBody.types).toEqual(["주제", "어법"]);
    const saveBody = await lastRequestBody();
    expect(saveBody.source).toBe("deepseek");
    // 만든 조건 — 서버가 알려 준 모델 · 프롬프트 판까지
    expect(saveBody.meta).toEqual({
      path: "api",
      mode: "new",
      topic: "등굣길의 놀이",
      difficulty: "표준",
      count: 3,
      words: 200,
      types: ["주제", "어법"],
      model: "gpt-6-luna",
      promptVersion: "v3",
      clientKey: expect.any(String),
    });
    expect(onSaved).toHaveBeenCalledWith("set-3");
  });

  it("검증기에 걸린 502 는 문구와 문항별 사유를 보인다", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "ENGLISH_DRAFT_REJECTED",
            message: "AI 가 만든 초안이 검증을 통과하지 못했습니다.",
            details: {
              issues: [
                { question: 1, message: "보기는 5개여야 합니다 (지금 4개)." },
              ],
            },
          },
        },
        502,
      ),
    );
    setup();
    fillTopic();
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("검증을 통과하지 못했습니다");
    expect(alert).toHaveTextContent("2번 문항");
    expect(alert).toHaveTextContent("5개");
    expect(button("만들기")).not.toBeDisabled();
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다시 저장" })).toBeNull();
  });

  it("저장이 503 이어도 연결 대기로 바꾸지 않고, 다시 저장은 생성을 다시 하지 않는다", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          data: { ...goodDraft, source: "deepseek" },
          model: { name: "gpt-6-luna", promptVersion: "v3" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { error: { code: "INTERNAL", message: "저장 응답이 끊겼습니다." } },
          503,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(savedSet("set-4", "deepseek"), 201));
    setup();
    fillTopic("등굣길의 놀이");
    pickCount(3);
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
    expect(onSaved).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/연결 대기/)).toBeNull();
    const first = await lastRequestBody();
    fillTopic("바꾼 소재");
    await act(async () => {
      fireEvent.click(button("다시 저장"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/english/generate");
    expect(fetchMock.mock.calls[2]?.[0]).toBe(
      `/api/english/exams/${exam.id}/sets`,
    );
    const retryInit = fetchMock.mock.calls[2]?.[1] as RequestInit;
    expect(JSON.parse(String(retryInit.body))).toEqual(first);
    expect(
      (JSON.parse(String(retryInit.body)) as { meta: { topic: string } }).meta
        .topic,
    ).toBe("등굣길의 놀이");
    expect(onSaved).toHaveBeenCalledWith("set-4");
    expect(screen.queryByRole("button", { name: "다시 저장" })).toBeNull();
  });

  it("저장이 끊긴 뒤 시험을 바꾸면 «다시 저장»이 숨고, 돌아오면 묶음을 지은 시험으로 보낸다 (D-153 검토 #2)", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          data: { ...goodDraft, source: "deepseek" },
          model: { name: "gpt-6-luna", promptVersion: "v5" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          { error: { code: "INTERNAL", message: "저장 응답이 끊겼습니다." } },
          503,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(savedSet("set-5", "deepseek"), 201));
    const view = setup();
    fillTopic("등굣길의 놀이");
    pickCount(3);
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
    expect(onSaved).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(button("다시 저장")).toBeInTheDocument();

    // 다른 시험으로 — 그 시험에 이 초안이 들어가면 안 된다. 단추가 없으니 보낼 길도 없다
    const other: EnglishExam = {
      ...exam,
      id: "20000000-0000-4000-8000-000000000002",
      school: "다른중학교",
    };
    const props = { materials, onSaved, onNotice };
    view.rerender(<EnglishMakerView exam={other} {...props} />);
    expect(screen.queryByRole("button", { name: "다시 저장" })).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // 제 시험으로 돌아오면 묶음이 그대로 — 그 시험 주소로만 나간다
    view.rerender(<EnglishMakerView exam={exam} {...props} />);
    await act(async () => {
      fireEvent.click(button("다시 저장"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2]?.[0]).toBe(
      `/api/english/exams/${exam.id}/sets`,
    );
    expect(onSaved).toHaveBeenCalledWith("set-5");
  });
});

describe("AI 제작 — 저장 전 검토와 비동기 보호", () => {
  async function generate() {
    fillTopic();
    pickCount(3);
    await act(async () => {
      fireEvent.click(button("만들기"));
    });
  }
  const generated = () =>
    jsonResponse({ data: { ...goodDraft, source: "deepseek" } });
  const otherExam = {
    ...exam,
    id: "20000000-0000-4000-8000-000000000009",
    grade: "중3" as const,
  };
  const props = { materials, onSaved, onNotice };

  it("생성 전 입력도 새로고침 시 보호한다", () => {
    setup();
    const clean = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
    fillTopic();
    const dirty = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("저장 실패 후에도 결과와 교사 수정은 명시적인 폐기 확인 전까지 보존한다", async () => {
    fetchMock
      .mockResolvedValueOnce(generated())
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: "저장 응답이 끊겼습니다." } }, 503),
      );
    setup();
    await generate();
    fireEvent.click(button("교사 수정"));
    fireEvent.change(screen.getByLabelText("초안 제목"), {
      target: { value: "교사가 수정한 제목" },
    });
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    try {
      fireEvent.click(button("결과 버리기"));
      expect(confirm).toHaveBeenCalledWith(
        "저장하지 않은 제작 결과를 버리시겠습니까?",
      );
      expect(screen.getByLabelText("초안 제목")).toHaveValue(
        "교사가 수정한 제목",
      );
      expect(button("다시 저장")).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(2);
      confirm.mockReturnValue(true);
      fireEvent.click(button("결과 버리기"));
      expect(screen.queryByLabelText("초안 제목")).toBeNull();
    } finally {
      confirm.mockRestore();
    }
  });

  it("생성만으로 저장하지 않고 원문·보기·정답·해설·근거를 보여준다", async () => {
    fetchMock.mockResolvedValueOnce(generated());
    setup();
    expect(screen.queryByText("형식 검사 통과")).toBeNull();
    await generate();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "원문" })).toBeVisible();
    expect(screen.getByText(passage)).toBeVisible();
    expect(screen.getByText(goodDraft.questions[0]!.options[0]!)).toBeVisible();
    expect(screen.getAllByText("정답")).toHaveLength(3);
    expect(screen.getByText(goodDraft.questions[0]!.explanation)).toBeVisible();
    expect(screen.getByText(goodDraft.questions[0]!.evidence)).toBeVisible();
    expect(button("초안 저장")).toBeEnabled();
  });

  it("실제 검증 실패를 보이고 교사 수정 뒤 다시 검사해 저장한다", async () => {
    const invalid = {
      ...goodDraft,
      source: "deepseek",
      questions: goodDraft.questions.map((q, i) =>
        i === 0 ? { ...q, evidence: "not in the source" } : q,
      ),
    };
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: invalid }))
      .mockResolvedValueOnce(
        jsonResponse(savedSet("corrected", "deepseek"), 201),
      );
    setup();
    await generate();
    expect(screen.queryByText("형식 검사 통과")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("1번 문항");
    expect(button("초안 저장")).toBeDisabled();
    fireEvent.click(button("교사 수정"));
    fireEvent.change(screen.getByLabelText("1번 근거"), {
      target: { value: goodDraft.questions[0]!.evidence },
    });
    fireEvent.change(screen.getByLabelText("1번 보기 1"), {
      target: { value: "small games help us practice patience" },
    });
    expect(screen.getByText("형식 검사 통과")).toBeVisible();
    expect(button("초안 저장")).toBeEnabled();
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    const saved = await lastRequestBody();
    expect(saved.passage).toBe(passage);
    expect(saved.source).toBe("deepseek");
    expect(saved.questions).toEqual(
      invalid.questions.map((q, i) =>
        i === 0
          ? {
              ...q,
              evidence: goodDraft.questions[0]!.evidence,
              options: [
                "small games help us practice patience",
                ...q.options.slice(1),
              ],
            }
          : q,
      ),
    );
    expect(onSaved).toHaveBeenCalledExactlyOnceWith("corrected");
  });

  it.each(["시험 변경", "만들기 취소", "화면 이탈"])(
    "%s 뒤 늦은 생성 결과는 저장하거나 표시하지 않는다",
    async (action) => {
      let resolve!: (response: Response) => void;
      fetchMock.mockImplementationOnce(
        () =>
          new Promise<Response>((done) => {
            resolve = done;
          }),
      );
      const view = setup();
      await generate();
      const signal = fetchMock.mock.calls[0]![1].signal as AbortSignal;
      if (action === "시험 변경") {
        view.rerender(<EnglishMakerView exam={otherExam} {...props} />);
        view.rerender(<EnglishMakerView exam={exam} {...props} />);
      } else if (action === "만들기 취소")
        fireEvent.click(button("만들기 취소"));
      else view.unmount();
      expect(signal.aborted).toBe(true);
      await act(async () => {
        resolve(generated());
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(onSaved).not.toHaveBeenCalled();
      expect(screen.queryByRole("button", { name: "초안 저장" })).toBeNull();
      expect(screen.queryByText("저장 전 초안")).toBeNull();
    },
  );

  it("저장 응답 중 시험을 바꾸면 이전 시험의 saved callback을 실행하지 않는다", async () => {
    let resolve!: (response: Response) => void;
    fetchMock
      .mockResolvedValueOnce(generated())
      .mockImplementationOnce(
        () =>
          new Promise<Response>((done) => {
            resolve = done;
          }),
      )
      .mockResolvedValueOnce(
        jsonResponse(savedSet("saved-once", "deepseek"), 201),
      );
    const view = setup();
    await generate();
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    const first = await lastRequestBody();
    view.rerender(<EnglishMakerView exam={otherExam} {...props} />);
    await act(async () => {
      resolve(jsonResponse(savedSet("saved-once", "deepseek"), 201));
    });
    expect(onSaved).not.toHaveBeenCalled();
    view.rerender(<EnglishMakerView exam={exam} {...props} />);
    await act(async () => {
      fireEvent.click(button("초안 저장"));
    });
    expect(await lastRequestBody()).toEqual(first);
    expect(onSaved).toHaveBeenCalledExactlyOnceWith("saved-once");
  });

  it("미저장 결과의 재생성을 취소하면 원래 결과를 유지한다", async () => {
    fetchMock.mockResolvedValueOnce(generated());
    setup();
    await generate();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    try {
      fireEvent.click(button("다시 만들기"));
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText("저장 전 초안")).toBeVisible();
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    } finally {
      confirm.mockRestore();
    }
  });
});

describe("문항 수", () => {
  const six = [
    "주제",
    "내용 일치",
    "어법",
    "빈칸 추론",
    "문장 삽입",
    "서술형",
  ] as const;

  it("유형이 여섯이면 처음 문항 수는 6이고 선택지에 6문항이 있다", () => {
    setup({ ...exam, types: [...six] });
    expect(screen.getByLabelText("6문항")).toBeChecked();
  });

  it("출제 설정을 불러오면 유형 수를 담도록 문항 수를 올린다", () => {
    setup({ ...exam, types: [...six] });
    pickCount(3);
    fireEvent.click(button("2학기 중간고사 출제 설정 불러오기"));
    expect(screen.getByLabelText("6문항")).toBeChecked();
    for (const type of six) expect(screen.getByLabelText(type)).toBeChecked();
  });

  it("유형을 더 고르면 그 수를 담는 가장 작은 문항 수로 올린다", () => {
    setup();
    pickCount(3);
    fireEvent.click(screen.getByLabelText("내용 일치"));
    expect(screen.getByLabelText("3문항")).toBeChecked();
    fireEvent.click(screen.getByLabelText("빈칸 추론"));
    expect(screen.getByLabelText("5문항")).toBeChecked();
    fireEvent.click(screen.getByLabelText("문장 삽입"));
    expect(screen.getByLabelText("5문항")).toBeChecked();
    fireEvent.click(screen.getByLabelText("서술형"));
    expect(screen.getByLabelText("6문항")).toBeChecked();
  });
});

describe("유형 확장 (D-158)", () => {
  it("새 유형 여섯의 체크박스가 있고, 고르면 문항 수가 따라 오른다", () => {
    setup();
    for (const type of [
      "언급 없음",
      "해석",
      "영영풀이",
      "공통 빈칸",
      "문장 전환",
      "단어 배열",
    ])
      expect(screen.getByLabelText(type)).not.toBeChecked();
    pickCount(3);
    for (const type of ["언급 없음", "해석", "단어 배열"])
      fireEvent.click(screen.getByLabelText(type));
    for (const type of ["언급 없음", "해석", "단어 배열"])
      expect(screen.getByLabelText(type)).toBeChecked();
    // 처음 고른 유형(주제 · 어법 둘)에 셋을 더해 다섯 — 다섯을 담는 가장 작은 선택은 5문항
    expect(screen.getByLabelText("5문항")).toBeChecked();
  });

  it("유형은 여덟까지만 고른다 — 아홉째는 받지 않고 알린다 (검토 #4)", () => {
    setup();
    // 처음에 둘(주제 · 어법)이 골라져 있다. 여섯을 더해 여덟
    for (const type of [
      "내용 일치",
      "빈칸 추론",
      "문장 삽입",
      "서술형",
      "언급 없음",
      "해석",
    ])
      fireEvent.click(screen.getByLabelText(type));
    expect(screen.getByLabelText("8문항")).toBeChecked();
    expect(onNotice).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText("공통 빈칸"));
    expect(screen.getByLabelText("공통 빈칸")).not.toBeChecked();
    expect(onNotice).toHaveBeenCalledWith(
      "유형은 한 세트에 8개까지 고를 수 있습니다",
      "alert",
    );
    // 하나를 빼면 다시 고를 수 있다
    fireEvent.click(screen.getByLabelText("해석"));
    fireEvent.click(screen.getByLabelText("공통 빈칸"));
    expect(screen.getByLabelText("공통 빈칸")).toBeChecked();
  });

  it("출제 설정의 유형이 아홉이면 앞의 여덟만 고른 채로 연다 (검토 #4)", () => {
    const nine = [
      "주제",
      "내용 일치",
      "빈칸 추론",
      "문장 삽입",
      "서술형",
      "언급 없음",
      "해석",
      "영영풀이",
      "공통 빈칸",
    ] as const;
    setup({ ...exam, types: [...nine] });
    for (const type of nine.slice(0, 8))
      expect(screen.getByLabelText(type)).toBeChecked();
    expect(screen.getByLabelText("공통 빈칸")).not.toBeChecked();
    expect(screen.getByLabelText("8문항")).toBeChecked();
    fireEvent.click(screen.getByLabelText("주제"));
    fireEvent.click(button("2학기 중간고사 출제 설정 불러오기"));
    expect(screen.getByLabelText("주제")).toBeChecked();
    expect(screen.getByLabelText("공통 빈칸")).not.toBeChecked();
    expect(onNotice).toHaveBeenCalledWith(
      "유형은 한 세트에 8개까지 고를 수 있습니다",
      "alert",
    );
  });

  it("원문 칸의 안내는 지금 하한(20자)을 말한다", () => {
    setup();

    expect(
      screen.getByPlaceholderText("영어 원문을 붙여 넣으세요 (20자 이상)."),
    ).toBeInTheDocument();
  });

  it("짧은 실용문을 위한 지문 길이 40 · 60 · 80 단어가 있다", () => {
    setup();
    fireEvent.click(button("AI로 쓰기"));
    for (const words of [40, 60, 80])
      expect(
        screen.getByRole("option", { name: `약 ${words}단어` }),
      ).toBeInTheDocument();
  });
});

describe("어법과 어휘", () => {
  it("어법이 선택된 채 어휘를 누르면 선택을 받지 않고 알린다", () => {
    setup();
    fireEvent.click(screen.getByLabelText("어휘"));
    expect(screen.getByLabelText("어휘")).not.toBeChecked();
    expect(screen.getByLabelText("어법")).toBeChecked();
    expect(onNotice).toHaveBeenCalledWith(
      "어법과 어휘는 한 세트에 넣지 않습니다",
      "alert",
    );
  });

  it("출제 설정에 둘이 같이 있으면 상수 순서에서 앞인 어법만 남긴다", () => {
    setup({ ...exam, types: ["어휘", "어법", "주제"] });
    expect(screen.getByLabelText("어법")).toBeChecked();
    expect(screen.getByLabelText("어휘")).not.toBeChecked();
    expect(screen.getByLabelText("주제")).toBeChecked();
    fireEvent.click(screen.getByLabelText("어법"));
    expect(screen.getByLabelText("어법")).not.toBeChecked();
    fireEvent.click(button("2학기 중간고사 출제 설정 불러오기"));
    expect(screen.getByLabelText("어법")).toBeChecked();
    expect(screen.getByLabelText("어휘")).not.toBeChecked();
    expect(onNotice).not.toHaveBeenCalled();
  });
});

describe("자료은행 → 만들기", () => {
  const seed: EnglishBankMakerSeed = {
    requestId: "40000000-0000-4000-8000-000000000001",
    examId: exam.id,
    path: "api",
    title: "은행 원문",
    text: passage,
    passageRef: {
      passageId: "50000000-0000-4000-8000-000000000001",
      textRevision: 1,
      snapshotHash: "a".repeat(64),
    },
  };
  const handled = vi.fn();
  const accepted = vi.fn();
  const props = { exam, materials, onSaved, onNotice };
  const prepare = (next = seed) => jsonResponse({ data: next });
  const conflict = (reason = "RIGHTS_REQUIRED") =>
    jsonResponse(
      {
        error: {
          code: "CONFLICT",
          message: "은행 이용 근거를 다시 확인해 주세요.",
          details: { reason },
        },
      },
      409,
    );
  async function bankSetup(bankSeed = seed) {
    const view = render(
      <EnglishMakerView
        {...props}
        bankSeed={bankSeed}
        onBankSeedHandled={handled}
      />,
    );
    await act(async () => {});
    return view;
  }
  beforeEach(() => {
    handled.mockReset();
    accepted.mockReset();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("처음 온 씨앗의 원문·제목을 보존하고 같은 requestId 는 다시 덮지 않는다", async () => {
    const exact = { ...seed, text: `  ${passage}\n\n` };
    const view = await bankSetup(exact);
    expect(passageBox()).toHaveValue(exact.text);
    expect(screen.getByLabelText("원문 유지")).toBeChecked();
    expect(screen.getByText("은행 원문")).toBeVisible();
    typePassage("수정한 원문");
    view.rerender(
      <EnglishMakerView
        {...props}
        bankSeed={{ ...exact }}
        onBankSeedHandled={handled}
      />,
    );
    expect(passageBox()).toHaveValue("수정한 원문");
    expect(handled).toHaveBeenCalledExactlyOnceWith(seed.requestId);
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it("옛 «chatgpt» 씨앗은 AI로 만들기로, 시험 없는 씨앗도 받는다", async () => {
    const { examId: _examId, ...free } = seed;
    void _examId;
    await bankSetup({ ...free, path: "chatgpt" });
    expect(screen.getByLabelText("AI로 만들기")).toBeChecked();
    expect(passageBox()).toHaveValue(passage);
  });

  it("다른 시험 씨앗은 인계 callback 없이는 보류한다", async () => {
    const other = { ...seed, examId: "20000000-0000-4000-8000-000000000099" };
    const view = await bankSetup(other);
    expect(passageBox()).toHaveValue("");
    expect(handled).not.toHaveBeenCalled();
    view.rerender(
      <EnglishMakerView
        {...props}
        exam={{ ...exam, id: other.examId }}
        bankSeed={other}
        onBankSeedHandled={handled}
      />,
    );
    await act(async () => {});
    expect(passageBox()).toHaveValue(passage);
    expect(handled).toHaveBeenCalledExactlyOnceWith(other.requestId);
  });

  it("덮어쓰기 취소는 입력과 현재 시험을 보존하고 handled 만 부른다", async () => {
    const view = setup();
    fillTopic("기존 소재");
    vi.mocked(window.confirm).mockReturnValue(false);
    const other = { ...seed, examId: "20000000-0000-4000-8000-000000000099" };
    view.rerender(
      <EnglishMakerView
        {...props}
        bankSeed={other}
        onBankSeedAccepted={accepted}
        onBankSeedHandled={handled}
      />,
    );
    await act(async () => {});
    expect(screen.getByLabelText("원문의 주제와 요청")).toHaveValue(
      "기존 소재",
    );
    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(accepted).not.toHaveBeenCalled();
    expect(handled).toHaveBeenCalledExactlyOnceWith(seed.requestId);
  });

  it("다른 시험 인계 수락은 accepted 를 handled 보다 먼저 부른다", async () => {
    const other = { ...seed, examId: "20000000-0000-4000-8000-000000000099" };
    render(
      <EnglishMakerView
        {...props}
        bankSeed={other}
        onBankSeedAccepted={accepted}
        onBankSeedHandled={handled}
      />,
    );
    await act(async () => {});
    expect(accepted).toHaveBeenCalledExactlyOnceWith(other.examId);
    expect(accepted.mock.invocationCallOrder[0]).toBeLessThan(
      handled.mock.invocationCallOrder[0]!,
    );
  });

  it("만들 때마다 이용 근거를 다시 확인하고, 막히면 AI 를 부르지 않는다", async () => {
    await bankSetup();
    fetchMock.mockResolvedValueOnce(conflict());
    await press("만들기");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]![0]).toBe(
      `/api/english/passages/${seed.passageRef.passageId}/prepare`,
    );
    expect(await lastRequestBody()).toEqual({ path: "api", textRevision: 1 });
    expect(passageBox()).toHaveValue(passage);
    expect(screen.getByRole("alert")).toHaveTextContent("은행 이용 근거");
    expect(button("만들기")).toBeEnabled();
  });

  it.each(["text", "textRevision", "snapshotHash"])(
    "준비 응답의 %s 변경은 원문을 바꾸거나 만들지 않는다",
    async (field) => {
      await bankSetup();
      const changed = { ...seed, passageRef: { ...seed.passageRef } };
      if (field === "text") changed.text += " Updated.";
      else if (field === "textRevision") changed.passageRef.textRevision = 2;
      else changed.passageRef.snapshotHash = "b".repeat(64);
      fetchMock.mockResolvedValue(prepare(changed));
      await press("만들기");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(passageBox()).toHaveValue(passage);
      expect(screen.getByRole("alert")).toHaveTextContent("변경");
    },
  );

  it("원문을 고치면 연결을 풀고 ref 없이 만든다 — 되돌려 써도 다시 붙지 않는다", async () => {
    await bankSetup();
    typePassage(passage + " Edited.");
    expect(screen.getByText(/연결을 해제/)).toBeVisible();
    typePassage(passage);
    pickCount(3);
    fetchMock.mockResolvedValue(
      jsonResponse({ data: { ...goodDraft, source: "deepseek" } }),
    );
    await press("만들기");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/english/generate");
    expect(await lastRequestBody()).not.toHaveProperty("passageRef");
  });

  it("18k 초과 24k 이하 원문 복원은 준비 뒤 은행 ref 를 저장하고 sourcePassage 에는 넣지 않는다", async () => {
    const longSeed = {
      ...seed,
      path: "cloze" as const,
      text: `${passage}\n`.repeat(65),
    };
    expect(longSeed.text.length).toBeGreaterThan(18_000);
    expect(longSeed.text.length).toBeLessThan(24_000);
    await bankSetup(longSeed);
    fetchMock
      .mockResolvedValueOnce(prepare(longSeed))
      .mockResolvedValueOnce(
        jsonResponse(savedSet("bank-cloze", "cloze"), 201),
      );
    await press("만들기");
    await press("초안 저장");
    const saved = await lastRequestBody();
    expect(saved.meta).toMatchObject({
      path: "cloze",
      passageRef: seed.passageRef,
      materialName: seed.title,
    });
    expect(saved.meta).not.toHaveProperty("sourcePassage");
    expect(String(saved.passage).trim()).toBe(longSeed.text.trim());
    expect(onSaved).toHaveBeenCalledWith("bank-cloze");
  });

  it("저장 충돌 재시도는 같은 묶음, 명시적 연결 해제는 새 키를 쓴다", async () => {
    await bankSetup();
    pickCount(3);
    fetchMock
      .mockResolvedValueOnce(prepare())
      .mockResolvedValueOnce(
        jsonResponse({ data: { ...goodDraft, source: "deepseek" } }),
      )
      .mockResolvedValueOnce(conflict("PASSAGE_UNAVAILABLE"))
      .mockResolvedValueOnce(conflict("PASSAGE_TEXT_MISMATCH"))
      .mockResolvedValueOnce(
        jsonResponse(savedSet("unlinked", "deepseek"), 201),
      );
    await press("만들기");
    await press("초안 저장");
    const first = await lastRequestBody();
    expect(first.meta).toMatchObject({
      passageRef: seed.passageRef,
      materialName: seed.title,
    });
    await press("다시 저장");
    expect(await lastRequestBody()).toEqual(first);
    await press("은행 연결 해제 후 새 사본 저장");
    const unlinked = await lastRequestBody();
    expect(unlinked.meta).not.toHaveProperty("passageRef");
    expect((unlinked.meta as { clientKey: string }).clientKey).not.toBe(
      (first.meta as { clientKey: string }).clientKey,
    );
    expect(unlinked.passage).toBe(first.passage);
    expect(unlinked.questions).toEqual(first.questions);
    expect(onSaved).toHaveBeenCalledWith("unlinked");
  });

  it("StrictMode 재실행과 새 callback 에도 씨앗을 한 번만 처리한다", async () => {
    const view = render(
      <StrictMode>
        <EnglishMakerView
          {...props}
          bankSeed={seed}
          onBankSeedHandled={handled}
        />
      </StrictMode>,
    );
    await act(async () => {});
    expect(handled).toHaveBeenCalledExactlyOnceWith(seed.requestId);
    typePassage(passage + " Edited.");
    view.rerender(
      <StrictMode>
        <EnglishMakerView
          {...props}
          bankSeed={{ ...seed }}
          onBankSeedHandled={(id) => handled(id)}
        />
      </StrictMode>,
    );
    await act(async () => {});
    expect(handled).toHaveBeenCalledTimes(1);
    expect(passageBox()).toHaveValue(passage + " Edited.");
  });

  it("만드는 중 온 씨앗은 보류하고, 덮어쓰기를 취소하면 기존 결과를 그대로 저장한다", async () => {
    let finish!: (response: Response) => void;
    fetchMock
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve;
          }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: "저장 실패" } }, 503),
      )
      .mockResolvedValueOnce(
        jsonResponse(savedSet("old-draft", "deepseek"), 201),
      );
    const view = setup();
    fillTopic("진행 중인 소재");
    pickCount(3);
    await press("만들기");
    view.rerender(
      <EnglishMakerView
        {...props}
        bankSeed={seed}
        onBankSeedHandled={handled}
      />,
    );
    await act(async () => {});
    expect(handled).not.toHaveBeenCalled();
    vi.mocked(window.confirm).mockReturnValue(false);
    await act(async () => {
      finish(jsonResponse({ data: { ...goodDraft, source: "deepseek" } }));
    });
    expect(handled).toHaveBeenCalledExactlyOnceWith(seed.requestId);
    expect(window.confirm).toHaveBeenCalledTimes(1);
    await press("초안 저장");
    const bundle = await lastRequestBody();
    await press("다시 저장");
    expect(await lastRequestBody()).toEqual(bundle);
    expect(onSaved).toHaveBeenCalledWith("old-draft");
  });

  it("원문 변형은 준비·생성·저장에 ref 를 전달하며 sourcePassage 는 입력 원문이다", async () => {
    await bankSetup();
    fireEvent.click(screen.getByLabelText("원문 변형"));
    pickCount(3);
    const generated = {
      ...goodDraft,
      source: "deepseek",
      passage: passage + " The family enjoyed their afternoon.",
    };
    fetchMock
      .mockResolvedValueOnce(prepare())
      .mockResolvedValueOnce(jsonResponse({ data: generated }))
      .mockResolvedValueOnce(
        jsonResponse(savedSet("variation", "deepseek"), 201),
      );
    await press("만들기");
    expect(onSaved).not.toHaveBeenCalled();
    fireEvent.click(button("교사 수정"));
    fireEvent.change(screen.getByLabelText("1번 해설"), {
      target: { value: "교사가 원문과 대조한 해설" },
    });
    await press("초안 저장");
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `/api/english/passages/${seed.passageRef.passageId}/prepare`,
      "/api/english/generate",
      `/api/english/exams/${exam.id}/sets`,
    ]);
    expect(JSON.parse(String(fetchMock.mock.calls[1]![1].body))).toMatchObject({
      mode: "variation",
      passage,
      passageRef: seed.passageRef,
    });
    const saved = await lastRequestBody();
    expect(saved.passage).toBe(generated.passage);
    expect(
      (saved.questions as typeof goodDraft.questions)[0]!.explanation,
    ).toBe("교사가 원문과 대조한 해설");
    expect(saved.meta).toMatchObject({
      path: "api",
      mode: "variation",
      sourcePassage: passage,
      passageRef: seed.passageRef,
      materialName: seed.title,
    });
  });

  it.each(["api", "cloze"] as const)(
    "%s 길이 초과 원문은 입력에 전부 남기고 동작을 막는다",
    async (path) => {
      const length = path === "api" ? 18_001 : 24_001;
      const longSeed = {
        ...seed,
        path,
        text: passage + " ".repeat(length - passage.length),
      };
      await bankSetup(longSeed);
      await press("만들기");
      expect(passageBox()).toHaveValue(longSeed.text);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent(
        path === "api" ? "18,000" : "24,000",
      );
    },
  );

  it("창에서 고른 은행 지문을 준비해 싣는다 — 이용 근거가 없는 지문은 못 고른다", async () => {
    const row = (id: string, title: string, confirmed: boolean) => ({
      id,
      title,
      grade: "중3",
      source: { label: "직접 작성", url: null },
      revision: 1,
      textRevision: 1,
      textLength: passage.length,
      snapshotHash: "a".repeat(64),
      rights: confirmed
        ? {
            status: "confirmed",
            basis: "직접 씀",
            allowedUses: ["generation_input", "external_model"],
            confirmedBy: "60000000-0000-4000-8000-000000000001",
            confirmedAt: "2026-09-30T00:00:00.000Z",
          }
        : {
            status: "unconfirmed",
            basis: "",
            allowedUses: [],
            confirmedBy: null,
            confirmedAt: null,
          },
      archivedAt: null,
      createdAt: "2026-09-30T00:00:00.000Z",
      updatedAt: "2026-09-30T00:00:00.000Z",
    });
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("/prepare")
        ? prepare()
        : jsonResponse({
            data: [
              row(seed.passageRef.passageId, "은행 원문", true),
              row(
                "50000000-0000-4000-8000-000000000002",
                "확인 전 지문",
                false,
              ),
            ],
            meta: { nextCursor: null },
          }),
    );
    render(<EnglishMakerView {...props} canBank />);
    fireEvent.click(button("자료함"));
    fireEvent.click(button("원문 고르기"));
    const pick = await screen.findByRole("button", { name: /^은행 원문/ });
    expect(button(/확인 전 지문/)).toBeDisabled();
    await act(async () => {
      fireEvent.click(pick);
    });
    expect(passageBox()).toHaveValue(passage);
    expect(button("바꾸기")).toBeVisible();
  });
});
