import type { UnitEntity } from "@/contracts/unit.contract";
import type { ProblemSourceReference } from "@/contracts/problemSourceReference.contract";
import type { MathgenProblemData } from "@/lib/mathgen/contracts";
import type { StudioCrop } from "./studioHelpers";
import type { EnglishBankQuestion } from "@/contracts/englishQuestionBank.contract";
import type { QuestionRepresentation } from "@/contracts/questionFormats.contract";
import type { NativeDescriptivePrint } from "@/lib/print/descriptive";
// 계약은 zod 만 부른다 — 영어 모듈이 아니다(영어 울타리 밖)
import type {
  EnglishExtractGroupFields,
  EnglishExtractHeadSolution,
  EnglishExtractQuestionFields,
  EnglishExtractSolution,
} from "@/contracts/englishExtract.contract";

export type SchoolLevel = "elementary" | "secondary";

/** 오늘 영어 «문제 추출»의 같이 쓰는 머리 — 열쇠는 묶기의 머리 열쇠. */
/**
 * 지면에 그리는 같이 쓰는 머리([n~m] 발문 · 공통 지문 · 각주). 문항 크롭에는 머리가 없다 — 머리는 묶음 위에 한 번 찍는다
 * (원장님 2026-12-08 «[11~12] 같은 것 크롭하지 않게» → «문항 크롭에서 빼고 한 번만»).
 * ③ 에서 지금 조각을 읽었으면 글(`fields`), 아니면 ② 의 머리 상자 그림 그대로(`images` — 위에서 아래로).
 */
export interface StudioEnglishExtractHead {
  key: string;
  fields: EnglishExtractGroupFields | null;
  /** 읽은 칸이 없을 때 그리는 원본 머리 조각 그림. */
  images?: string[];
  /** 머리 조각 지문 — 담은 판과 견줄 때 그림 글자 대신 쓴다(`studioEnglishPartsSignature`). */
  source?: string;
  /**
   * ③ 에서 만든 공통 지문의 해석 · 어휘(2026-12-08) — 정답지에서 묶음 첫 문항의 해설 앞에 한 번. 머리 글을 고친 뒤로
   * 다시 만들지 않았어도 싣는다(수학 해설과 같다 — 카드가 «다시 생성 필요»를 알린다).
   */
  solution?: EnglishExtractHeadSolution;
}

/**
 * 오늘 영어 «문제 추출» 문항(2026-12-08 «수학과 동일한 프로그래스»)의 지면 칸. 은행 문항(`english`)과 다른 칸이다.
 * 글 모드는 영어 렌더러(`EnglishPrintRenderer` 의 `ExtractQuestion` · `ExtractHeads`)만 그린다 — 영어 글은
 * `content` 에 넣지 않아 수학 파서 · KaTeX 를 타지 않는다. 그림 모드는 `croppedImage`(이어 붙인 한 장)다.
 */
export interface StudioEnglishExtract {
  mode: "text" | "image";
  /** 인쇄된 이름 — "5" · "서술형 1" · ""(모름). */
  label: string;
  /** 글 모드의 문항 칸 — 그림 모드는 null. 배점(`points`)은 수학처럼 발문 끝에 찍는다(2026-12-08 · «배점 숨기기»면 숨는다). */
  question: EnglishExtractQuestionFields | null;
  /** 이 문항에 붙는 머리(차례대로) — 글 · 그림 모드 둘 다(크롭 그림에는 머리가 없다). */
  heads: StudioEnglishExtractHead[];
  /** 지면에서 이 문항 앞에 그리는 머리 — ④ 가 지면 차례로 정한다(범위는 지면 번호). 없으면 안 그린다. */
  drawHeads?: StudioEnglishExtractHead[];
  /**
   * 글 모드 문항의 도표 · 그림(2026-12-08 — 수학 도형 경로) — 도형 차례대로 ③ 에서 다시 그린 SVG, 아직 못 그렸으면 잘라 둔
   * 원본(수학 `studioProblem` 의 `figureUrls` 와 같은 규칙). 지면은 주어진 문장 뒤 · 지문 앞에 그린다. 없으면 칸이 없다.
   */
  figures?: string[];
  /**
   * ③ 에서 만든 해설(2026-12-08 «영어도 전체 해설 생성») — 정답은 크롭의 정답 칸(`answer`) 그대로. 정답지는 «번호 · 정답 →
   * [해석] → [해설] → [오답 풀이] → [어휘]» 차례로 영어 렌더러(`ExtractAnswer`)가 그린다. 유형명(`kind`)은 데이터에만 있다.
   * 읽은 글을 고친 뒤로 다시 만들지 않았어도 싣는다(수학 해설과 같다 — 카드가 «다시 생성 필요»를 알린다). 그림 모드 문항도 싣는다.
   */
  solution?: EnglishExtractSolution;
}

export interface StudioProblem {
  /** Render-only r2 author payload; not part of saved worksheet schemas. */
  nativeDescriptive?: NativeDescriptivePrint;
  /** Optional for old saved payloads, local crops and English; id remains actual UUID. */
  questionId?: string;
  questionFormats?: QuestionRepresentation[];
  /** Display-only arithmetic grouping; the saved item remains untouched in source. */
  arithmetic?: {
    round: number;
    number: number;
    groupKey: string;
    groupTitle: string;
    /** One shared question for the contiguous group, printed as "[11~20] …". */
    groupInstruction?: string;
  };
  /** Lossless English output adapter. Never feed English prose through the math parser. */
  english?: {
    item: EnglishBankQuestion;
    displayNumber: number;
    includePassage: boolean;
  };
  /** 오늘 영어 «문제 추출» 문항 — 위 은행 문항(`english`)과 따로다. */
  englishExtract?: StudioEnglishExtract;
  ocr?: MathgenProblemData;
  /** Full, nonrecursive source/edit snapshot; printable URLs remain derived output. */
  studioCrop?: StudioCrop;
  questionType?: "multiple-choice" | "short-answer" | "descriptive";
  id: string;
  content: string;
  answer: string;
  solution: string;
  grade: string;
  chapter: string;
  section: string;
  difficulty: string;
  problemCode: string;
  figureUrls: string[];
  figureSvg: string | null;
  figureDims: number[];
  figureSourceMm: number[];
  /** 옛 저장본에는 없다. 없는 연결은 렌더러가 [] 와 똑같이 받는다. */
  choiceFigureIndex?: number[];
  /** Whole-problem image from a local crop; used when text has not been transcribed. */
  croppedImage?: string;
  sourceLabel?: string;
  /** Optional on imported/local crops; retained when a bank problem is selected. */
  sourceReference?: ProblemSourceReference | null;
  source?: unknown;
  /** Bank inspection can include shared rows that cannot be issued. */
  eligible?: boolean;
  ineligibleReason?: string | null;
  reviewStatus?: string;
  problemType?: string;
}

export interface BankProblem extends StudioProblem {
  source?: string;
  /**
   * 출처 배지(`provenanceBadges`)의 판정 근거 — 엔진이 적는 자기 유형 정체(D-105).
   *
   * 🔴 **옵셔널로 만들지 말 것.** 빠지면 초등·중등 엔진 문항이 통째로 `[?] 미분류`로
   *    나오는데 **에러가 안 난다**(`problem.contract.ts` 가 적어 둔 경고 그대로이고,
   *    2026-09-14 에 이 화면에서 실제로 그렇게 됐다 — 변환부가 이 값을 꺼내 쓰고
   *    돌려놓지 않았고, 카드에 배지가 아예 없어 아무도 못 봤다).
   */
  familyKey: string | null;
  /**
   * 변형본의 원본. `source === "transformed"` 안에서 **[변] AI 변형과 [문] 문제집을
   * 가르는 유일한 값**이다. 널이 될 수는 있어도 빠질 수는 없다.
   */
  originProblemId: string | null;
  /**
   * DB 에 기록된 **원본** 출제 형식(`객관식`·`단답형`·`서술형` 또는 null).
   *
   * 🔴 `questionType` 과 **다른 값**이다 — 그쪽은 서버가 판정해 영문으로 덮어쓴
   *    파생값이고, 형식 판정(`classifyFormat`)은 한글 원본과 견준다. 화면이 파생값으로
   *    다시 판정하면 서버와 답이 갈린다. 옵셔널로 만들지 말 것 — 빠지면 에러 없이
   *    `[?형식]` 으로 조용히 떨어진다.
   */
  questionTypeRaw: string | null;
  /**
   * 자료 안 번호(교과서) · 시험지 번호(기출) — 서버 목록(`UNIFIED_PROBLEM_SELECT`)이 싣는다(문제은행 P0 2026-10-14).
   * 자료 안에서도 겹칠 수 있다 — 번호만으로 문항을 가리키지 말고 문항 코드와 함께 보인다. 옛 저장 초안에는 없다.
   */
  questionNumber?: number | null;
}

export interface BankData {
  version?: 2;
  countUnit?: "question";
  queryKey?: string;
  /** Exact-ID recovery may include multiple stored representations; never use its rows as inventory. */
  queryMode?: "exact_ids";
  problems: BankProblem[];
  total: number;
  page: number;
  pageSize: number;
  grades: { grade: string; count: number }[];
  chapters: string[];
  /** Full curriculum for the same range picker used by ProblemBank. */
  units?: UnitEntity[];
  /** Issuable problem counts keyed by curriculum unit ID. */
  unitCounts?: Record<string, number>;
  error?: string;
}

export interface BankViewProps {
  initialData: BankData;
  initialFilters?: { q?: string; grade?: string };
  selected: StudioProblem[];
  onToggle: (problem: StudioProblem) => void;
  /** Commit additions, replacements, and order changes as one selection update. */
  onSelectionChange?: (problems: StudioProblem[]) => void;
  onExport: () => void;
}

export interface StudioViewProps {
  onAdd: (problems: StudioProblem[]) => void;
  onExport: () => void;
  importRequest?: { id: number; files: File[] };
}
