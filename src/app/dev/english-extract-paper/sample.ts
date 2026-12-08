/**
 * 영어 «문제 추출» ④ 지면 견본(`/dev/english-extract-paper` · print-check `english-extract-paper`)의 문항.
 * 🔴 **지어낸 짧은 영어 글이다** — 영진고 원문(학생 손글씨가 든 스캔)을 싣지 않는다. 시험도 이 견본을 쓴다.
 *
 * 한 장에서 다 보이게 넣은 것: [3~4] 같이 쓰는 머리(발문 줄 · 공통 지문 · 각주)가 붙은 두 문항, 밑줄(머리 지문 ·
 * 발문 · 보기), 주어진 문장 상자, 표 보기(머리줄 (A)(B)), 빈칸 · 고르기 표기, (A)(B) 문단 · 대화 줄바꿈, 그림 모드 문항,
 * 다시 그린 도표가 든 글 모드 문항(2026-12-08 — 수학 도형 경로 · print-check `english-extract-figures`).
 * 배점은 데이터에만 있다(지면에 안 찍힌다).
 */
import type {
  EnglishExtractGroupFields,
  EnglishExtractQuestionFields,
} from "@/contracts/englishExtract.contract";
import type {
  StudioEnglishExtract,
  StudioProblem,
} from "@/components/unified/types";

const HEAD_KEY = '["sample",1]#head-3-4';
const HEAD: EnglishExtractGroupFields = {
  instruction: "[3~4] 다음 글을 읽고, 물음에 답하시오.",
  passage:
    "Lions kept away from the farm because they (a)<u>would</u> not come near a moving torch. " +
    "A boy set up blinking lights along the fence, and the cows were safe at last.\n\n" +
    "His neighbors soon asked him to build the same lights for their farms.",
  notes: ["*torch 횃불"],
  warnings: [],
};

const question = (
  patch: Partial<EnglishExtractQuestionFields>,
): EnglishExtractQuestionFields => ({
  prompt: "",
  points: null,
  given: "",
  passage: "",
  notes: [],
  options: [],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...patch,
});

/** 영어판 작업실이 담는 꼴 그대로(`studioEnglishExtractProblem`) — 겉칸 · 크롭 스냅숏 · 영어 칸. */
function problem(
  id: string,
  page: number,
  englishExtract: StudioEnglishExtract,
  croppedImage?: string,
): StudioProblem {
  return {
    id,
    studioCrop: {
      id,
      sourceId: "sample",
      sourceLabel: "견본 시험지.pdf",
      page,
      rect: { x: 0, y: 0, width: 0.5, height: 0.3 },
      image: croppedImage ?? "",
      content: "",
      answer: "",
      solution: "",
      level: "secondary",
      grade: "고1",
      mode: englishExtract.mode,
      added: true,
      english: { label: englishExtract.label, groupKeys: [], parts: [] },
    },
    content: "",
    answer: "",
    solution: "",
    grade: "고1",
    chapter: "직접 가져온 문제",
    section: "",
    difficulty: "",
    problemCode: "",
    figureUrls: [],
    figureSvg: null,
    figureDims: [],
    figureSourceMm: [],
    sourceLabel: `견본 시험지.pdf · ${page}쪽`,
    ...(croppedImage ? { croppedImage } : {}),
    englishExtract,
  };
}

/** 그림 모드 문항의 이어 붙인 한 장 — 지어낸 막대 도표(SVG). */
const FIGURE_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="260" viewBox="0 0 520 260">',
    '<rect width="520" height="260" fill="#fff"/>',
    '<text x="12" y="26" font-family="serif" font-size="17">19. Which is NOT true about the chart? [2.4점]</text>',
    '<text x="200" y="58" font-family="serif" font-size="14">Weekly Reading Time</text>',
    '<line x1="70" y1="220" x2="480" y2="220" stroke="#222"/>',
    '<rect x="110" y="120" width="60" height="100" fill="#888"/>',
    '<rect x="230" y="90" width="60" height="130" fill="#888"/>',
    '<rect x="350" y="150" width="60" height="70" fill="#888"/>',
    '<text x="122" y="240" font-family="serif" font-size="13">2019</text>',
    '<text x="242" y="240" font-family="serif" font-size="13">2020</text>',
    '<text x="362" y="240" font-family="serif" font-size="13">2021</text>',
    "</svg>",
  ].join(""),
)}`;

/**
 * 글 모드 문항의 다시 그린 도표 — 지어낸 막대 도표(엔진 SVG 꼴 · viewBox 만). 지면은 «발문 → 도표 → 지문 → 보기».
 * 작업실이 다시 그린 도형처럼 data URL 로 싣는다(`studioEnglishExtractFields` — 그린 도형은 `image` 가 SVG 다).
 */
const CHART_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220">',
    '<text x="140" y="20" font-family="serif" font-size="14">Weekly Reading Time</text>',
    '<line x1="40" y1="190" x2="400" y2="190" stroke="#222"/>',
    '<line x1="40" y1="30" x2="40" y2="190" stroke="#222"/>',
    '<rect x="80" y="90" width="50" height="100" fill="#888"/>',
    '<rect x="190" y="60" width="50" height="130" fill="#888"/>',
    '<rect x="300" y="120" width="50" height="70" fill="#888"/>',
    '<text x="90" y="208" font-family="serif" font-size="12">2019</text>',
    '<text x="200" y="208" font-family="serif" font-size="12">2020</text>',
    '<text x="310" y="208" font-family="serif" font-size="12">2021</text>',
    '<text x="8" y="94" font-family="serif" font-size="11">100</text>',
    '<text x="8" y="64" font-family="serif" font-size="11">130</text>',
    "</svg>",
  ].join(""),
)}`;

/** 지면 차례 — 3 · 4번(같은 머리) · 5번 · 19번(그림 모드). 머리를 몇 번 그릴지는 ④ 가 정한다. */
export function englishExtractSample(): StudioProblem[] {
  return [
    problem("sample-3", 1, {
      mode: "text",
      label: "3",
      heads: [{ key: HEAD_KEY, fields: HEAD }],
      question: question({
        prompt: "Which is <u>NOT</u> true according to the passage?",
        points: 2.7,
        options: [
          "The lights were <u>moving</u> at night.",
          "Each light cost about $15.",
          "<script>alert(1)</script> is printed as text.",
          "The cows _____ safe after that.",
          "The neighbors [were/was] interested.",
        ],
      }),
    }),
    problem("sample-4", 1, {
      mode: "text",
      label: "4",
      heads: [{ key: HEAD_KEY, fields: HEAD }],
      question: question({
        prompt: "빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?",
        points: 3.2,
        given:
          "Moving lights made the lions (A) _____ , and the farm became (B) _____ .",
        options: [
          "rise … calm",
          "leave … safe",
          "stay … safe",
          "leave … noisy",
          "rise … noisy",
        ],
        optionHeader: ["(A)", "(B)"],
      }),
    }),
    problem("sample-5", 1, {
      mode: "text",
      label: "5",
      heads: [],
      question: question({
        prompt: "주어진 글 다음에 이어질 글의 순서로 가장 적절한 것은?",
        points: 2.3,
        given: "Two friends met at the station after school.",
        passage:
          "(A) The first paragraph begins here, and it ends here.\n\n" +
          "(B) W: Hi.\nM: Hello.\nW: Did you bring the ( ① ) tickets?",
        options: ["(A) - (B)", "(B) - (A)"],
      }),
    }),
    problem(
      "sample-19",
      2,
      { mode: "image", label: "19", heads: [], question: null },
      FIGURE_IMAGE,
    ),
  ];
}

/**
 * 다시 그린 도표가 든 글 모드 문항(print-check `english-extract-figures` — 2026-12-08 수학 도형 경로). 견본 화면은 위 넷 뒤에
 * 이것을 붙인다. 시험의 넷(`englishExtractSample`)은 그대로 둔다 — 문항 수 · 차례를 재는 시험이 그 넷을 쓴다.
 */
export function englishExtractFigureSample(): StudioProblem[] {
  return [
    problem("sample-25", 2, {
      mode: "text",
      label: "25",
      heads: [],
      figures: [CHART_IMAGE],
      question: question({
        prompt: "다음 도표의 내용과 일치하지 않는 것은?",
        points: 2.5,
        passage:
          "The above graph shows the weekly reading time of students from 2019 to 2021.",
        options: [
          "Reading time rose from 2019 to 2020.",
          "Reading time was the highest in 2020.",
          "Reading time fell from 2020 to 2021.",
          "Reading time in 2021 was lower than in 2019.",
          "Reading time in 2019 was higher than in 2020.",
        ],
        figure: "Weekly Reading Time (bar graph)",
      }),
    }),
  ];
}
