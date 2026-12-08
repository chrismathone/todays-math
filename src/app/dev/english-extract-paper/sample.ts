/**
 * 영어 «문제 추출» ④ 지면 견본(`/dev/english-extract-paper` · print-check `english-extract-paper`)의 문항.
 * 🔴 **지어낸 짧은 영어 글이다** — 영진고 원문(학생 손글씨가 든 스캔)을 싣지 않는다. 시험도 이 견본을 쓴다.
 *
 * 한 장에서 다 보이게 넣은 것: [3~4] 같이 쓰는 머리(발문 줄 · 공통 지문 · 각주)가 붙은 두 문항, 밑줄(머리 지문 ·
 * 발문 · 보기), 주어진 문장 상자, 표 보기(머리줄 (A)(B)), 빈칸 · 고르기 표기, (A)(B) 문단 · 대화 줄바꿈, 그림 모드 문항,
 * 다시 그린 도표가 든 글 모드 문항(2026-12-08 — 수학 도형 경로 · print-check `english-extract-figures`).
 * 배점은 «배점 숨기기»를 끄면 수학처럼 발문 끝에 찍힌다(2026-12-08 원장님 — 문제 추출 ④ 는 수학처럼).
 *
 * 정답 · 해설(2026-12-08 «영어도 전체 해설 생성» · print-check `english-extract-answer-20261208`)은 `withEnglishExtractSolutions`
 * 가 붙인다 — 견본 화면은 해설이 붙은 판을 담는다(«정답 · 해설지 포함»을 켜면 정답지가 선다). 해석 · 해설도 지어낸 글이다.
 */
import type {
  EnglishExtractGroupFields,
  EnglishExtractHeadSolution,
  EnglishExtractQuestionFields,
  EnglishExtractSolution,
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

/**
 * 서술형 — 〈보기〉·〈조건〉 상자와 답 줄(print-check `english-extract-descriptive` · 2026-12-08 원장님 «보기가 제대로 구현 안됨 ·
 * 수학의 보기 구현 참고» · «조건도» · «You 뒤에 밑줄이 길어야 하는데 짧게 끝남»). 지어낸 글이다(경명여고 원문 없음).
 * 견본 화면은 도표 문항 뒤에 붙인다. 시험의 넷(`englishExtractSample`)은 그대로 둔다.
 */
export function englishExtractDescriptiveSample(): StudioProblem[] {
  return [
    problem("sample-d3", 2, {
      mode: "text",
      label: "서술형 3",
      heads: [],
      question: question({
        prompt:
          "다음 글을 읽고, 밑줄 친 우리말과 같은 뜻이 되도록 <보기>에 주어진 어휘를 모두 활용하여 완전한 영어 문장을 쓰시오.",
        points: 6,
        passage:
          "A short video helps people learn about a new club. <u>여러분은 그 동아리가 여러분에게 얼마나 중요한지를 표현할 필요가 있다.</u> Keep the video short and clear.",
        boxes: [{ label: "보기", text: "need / express / important" }],
        options: [],
        answerLines: ["➡ You _____."],
      }),
    }),
    problem("sample-d4", 2, {
      mode: "text",
      label: "서술형 4",
      heads: [],
      question: question({
        prompt:
          "다음 글을 읽고, 주어진 조건에 따라 빈칸에 알맞은 문장을 쓰시오.",
        points: 6,
        passage:
          "Before the trip, one student asked whether the tent was necessary. In response, the teacher _____.",
        boxes: [
          {
            label: "조건",
            text: "1. 'recommend that 주어+동사' 구조를 사용할 것\n2. '텐트를 꼭 가져와야 한다고 권했다'는 내용으로 쓸 것",
          },
        ],
        options: [],
        answerLines: ["➡ In response, the teacher _____", "_____."],
      }),
    }),
    problem("sample-d5", 2, {
      mode: "text",
      label: "서술형 5",
      heads: [],
      question: question({
        prompt: "다음 글을 읽고, 물음에 대한 답을 완전한 영어 문장으로 쓰시오.",
        points: 6,
        passage: "My grandparents sell jam at the market every weekend.",
        options: [],
        answerLines: [
          "1) What do the writer's grandparents do every weekend?",
          "➡ _____",
        ],
      }),
    }),
  ];
}

/** 머리 [3~4] 의 해석 · 어휘 — 각주(torch)에 있는 낱말은 어휘에 넣지 않는다. */
const HEAD_SOLUTION: EnglishExtractHeadSolution = {
  translation:
    "사자들은 (a) 움직이는 횃불 가까이에는 오려 하지 않았기 때문에 농장에서 멀리 떨어져 있었다. " +
    "한 소년이 울타리를 따라 깜빡이는 불빛을 달았고, 소들은 마침내 안전해졌다.\n\n" +
    "그의 이웃들은 곧 자기 농장에도 같은 불빛을 만들어 달라고 그에게 부탁했다.",
  vocabulary: [
    { term: "blinking", meaning: "깜빡이는" },
    { term: "fence", meaning: "울타리" },
    { term: "at last", meaning: "마침내" },
  ],
  warnings: [],
};

const solution = (
  patch: Partial<EnglishExtractSolution> &
    Pick<EnglishExtractSolution, "answer">,
): EnglishExtractSolution => ({
  kind: "",
  translation: "",
  explanation: "",
  evidence: [],
  distractors: [],
  vocabulary: [],
  warnings: [],
  ...patch,
});

/** 견본 문항 id → 지어낸 정답 · 해설. `$15` · `<u>` 가 글자 그대로 나가는지 같이 본다. */
const SOLUTIONS: Record<string, EnglishExtractSolution> = {
  "sample-3": solution({
    answer: "②",
    kind: "내용 일치",
    explanation:
      "발문의 <u>NOT</u> 에 맞춰 글과 어긋나는 보기를 찾는다. 불빛 하나의 값($15)은 글에 나오지 않는다. " +
      "따라서 글의 내용과 일치하지 않는 것은 ②이다.",
    evidence: ["A boy set up blinking lights along the fence"],
    distractors: [
      { mark: "①", reason: "울타리를 따라 깜빡이는 불빛을 달았다고 했다." },
      { mark: "④", reason: "불빛을 단 뒤 소들이 마침내 안전해졌다고 했다." },
      { mark: "⑤", reason: "이웃들이 같은 불빛을 만들어 달라고 부탁했다." },
    ],
    vocabulary: [{ term: "according to", meaning: "~에 따르면" }],
  }),
  "sample-4": solution({
    answer: "②",
    kind: "요약문 완성",
    translation:
      "움직이는 불빛은 사자들을 (A) 떠나게 했고, 농장은 (B) 안전해졌다.",
    explanation:
      "사자들은 움직이는 횃불 가까이에 오지 않았고, 불빛을 단 뒤 소들이 안전해졌다. " +
      "(A)에는 leave, (B)에는 safe 가 들어가야 하므로 가장 적절한 것은 ②이다.",
    distractors: [
      {
        mark: "①",
        reason: "rise(오르다)는 사자들이 물러난 내용과 맞지 않는다.",
      },
      { mark: "③", reason: "stay(머무르다)는 사자들이 떠난 내용과 반대다." },
      { mark: "④", reason: "noisy(시끄러운)는 안전해진 결과와 맞지 않는다." },
      { mark: "⑤", reason: "rise · noisy 둘 다 글과 맞지 않는다." },
    ],
    vocabulary: [
      { term: "calm", meaning: "고요한" },
      { term: "noisy", meaning: "시끄러운" },
    ],
  }),
  "sample-5": solution({
    answer: "①",
    kind: "글의 순서",
    translation:
      "두 친구가 방과 후에 역에서 만났다.\n" +
      "(A) 첫 문단은 여기서 시작하고, 여기서 끝난다.\n" +
      "(B) W: 안녕. / M: 안녕. / W: ( ① ) 표는 가져왔니?",
    explanation:
      "주어진 글에서 두 친구가 만났으므로, 만난 장면을 잇는 (A)가 먼저 오고 둘의 대화인 (B)가 뒤에 온다. " +
      "따라서 가장 적절한 것은 ①이다.",
    distractors: [
      {
        mark: "②",
        reason: "(B)의 대화는 만난 뒤의 일이라 (A)보다 앞설 수 없다.",
      },
    ],
    vocabulary: [{ term: "station", meaning: "역" }],
  }),
  "sample-19": solution({
    answer: "③",
    kind: "도표",
    explanation:
      "도표에서 2021년의 읽기 시간은 2020년보다 줄었다. 따라서 도표의 내용과 일치하지 않는 것은 ③이다.",
  }),
  "sample-25": solution({
    answer: "⑤",
    kind: "도표",
    translation:
      "위 도표는 2019년부터 2021년까지 학생들의 주간 읽기 시간을 보여 준다.",
    explanation:
      "2019년의 읽기 시간(100)은 2020년(130)보다 적다. 따라서 도표의 내용과 일치하지 않는 것은 ⑤이다.",
    distractors: [
      { mark: "①", reason: "2019년 100에서 2020년 130으로 늘었다." },
      { mark: "②", reason: "2020년이 130으로 가장 높다." },
      { mark: "③", reason: "2020년 130에서 2021년 70으로 줄었다." },
      { mark: "④", reason: "2021년 70은 2019년 100보다 낮다." },
    ],
    vocabulary: [{ term: "weekly", meaning: "주간의" }],
  }),
};

/**
 * 견본 문항에 정답 · 해설을 붙인다 — 작업실이 담는 꼴 그대로(정답은 겉칸 `answer` 와 `englishExtract.solution.answer`,
 * 머리 해석은 머리마다 `solution`). 해설이 없는 id 는 그대로 둔다.
 */
export function withEnglishExtractSolutions(
  problems: readonly StudioProblem[],
): StudioProblem[] {
  return problems.map((item) => {
    const made = SOLUTIONS[item.id];
    if (!made || !item.englishExtract) return item;
    return {
      ...item,
      answer: made.answer,
      englishExtract: {
        ...item.englishExtract,
        heads: item.englishExtract.heads.map((head) =>
          head.key === HEAD_KEY ? { ...head, solution: HEAD_SOLUTION } : head,
        ),
        solution: made,
      },
    };
  });
}
