import type { DevAiResult } from "@/lib/dev-ai/contracts";
import type { SchoolLevel, StudioProblem } from "./types";

export interface StudioRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StudioFigure {
  id: string;
  /** Source PAGE coordinates normalized to 0–1, bounded by the problem. */
  rect: StudioRect;
  image: string;
  originalImage?: string;
  svg?: string;
  spec?: DevAiResult["spec"];
  engine?: DevAiResult["engine"];
  figureReview?: DevAiResult["figureReview"];
  /**
   * 오늘 영어 «문제 추출»(2026-12-08) — 도형이 놓인 본문 조각의 열쇠(`StudioEnglishPart.key`). 영어 문항은 단 · 쪽을 넘는
   * 조각의 묶음이라 `rect` 가 어느 쪽의 좌표인지 이것이 정한다(`rect` 는 그 조각 안). 수학 도형에는 없다(크롭의 쪽 위).
   */
  part?: string;
  /**
   * 오늘 영어 — 쪽 인식이 찾은 그대로인 도형(`studioEnglishFigures.ts`). 쪽을 다시 인식하면 다시 그리지 않은 이 도형만
   * 새 결과로 바뀐다. 원장님이 도형 상자를 옮기면 지운다(손댄 도형은 지킨다). 수학 도형에는 없다.
   */
  detected?: true;
}

export interface StudioCrop {
  ocr?: import("@/lib/mathgen/contracts").MathgenProblemData;
  id: string;
  sourceId: string;
  sourceLabel: string;
  page: number;
  rect: StudioRect;
  image: string;
  figures?: StudioFigure[];
  reviewed?: boolean;
  /** Original page canvas pixel dimensions, when available. */
  sourceSize?: { width: number; height: number };
  /** Measured original page width; omit when physical dimensions are unknown. */
  sourceWidthMm?: number;
  content: string;
  answer: string;
  solution: string;
  level: SchoolLevel;
  grade: string;
  mode: "image" | "text";
  /** Explicit output choice takes precedence over later automatic OCR. */
  modeManual?: boolean;
  /**
   * @deprecated 옛 판의 «담음» 칸 — **아무도 읽지 않는다**(트랙 44, 2026-09-21). 담았는지는 시험지의
   * 담은 목록이 정한다(`studioCart.ts`). 옛 세션·시험지에 남아 있어 칸만 둔다. 시험지 스냅숏에는
   * `studioProblem` 이 `true` 로 적는다 — 이 판 전 배포본의 `draftStore` 가 boolean 이어야 시험지를 읽는다.
   */
  added?: boolean;
  /**
   * Monotonic edit generation, including changes that restore the old text.
   * 내용을 바꾸는 고침만 올린다 — 시험지의 담은 판과 견줘 «고친 뒤 반영 전»을 가른다(`studioCart.ts`).
   */
  revision?: number;
  aiWarnings?: string[];
  questionType?: "multiple-choice" | "short-answer" | "descriptive";
  /**
   * 문항 인식이 판정한 난이도(원장님 2026-11-11 «초고난이도면 opus»). 해설 요청에 실어 보내 «심화상»이면 서버가
   * Opus 로 푼다. 화면 · 시험지 · 문제은행에는 쓰지 않는다(AI 판정이라 저장 난이도로 삼지 않는다).
   */
  difficulty?: import("@/contracts/difficulty").Difficulty;
  /**
   * 오늘 영어 «문제 추출»(2026-12-07)의 문항 — 수학 크롭에는 없다. 한 문항이 단 · 쪽을 넘고 [n~m] 머리를
   * 같이 쓰므로 조각이 여럿이다. `page` · `rect` 는 첫 본문 조각, `image` 는 조각들을 이어 붙인 한 장이다.
   */
  english?: StudioEnglishCrop;
  /**
   * 오늘 영어 «문제 추출» ③ 해설(2026-12-08 «영어도 전체 해설 생성»). 정답은 `answer` 칸이다(빠른 채점표 · 담기 견주기가 그 칸을
   * 본다). 여기에는 해석 · 해설 · 근거 · 오답 풀이 · 어휘 · 경고와 해설을 만든 읽은 글의 지문(`basis`)을 둔다 — 읽은 칸을 고치면
   * 지문이 달라져 «다시 생성 필요»다(`studioEnglishSolution.ts`). 맨 위 칸이다 — 묶기(`studioEnglishCrops`)가 `english` 를 다시
   * 짓는다. 수학 크롭에는 없다.
   */
  englishSolution?: StudioEnglishSolution;
}

/** 크롭에 두는 영어 해설 — 계약의 해설에서 정답(크롭의 `answer`)을 뺀 칸 + 만든 글의 지문. */
export type StudioEnglishSolution = Omit<
  import("@/contracts/englishExtract.contract").EnglishExtractSolution,
  "answer"
> & {
  /** 해설을 만든 읽은 칸(문항 + 붙은 머리)의 지문 — `studioEnglishSolutionBasis` */
  basis: string;
};

/** 오늘 영어 «문제 추출» — 문항을 이루는 조각 하나(쪽 위 상자 하나). */
export interface StudioEnglishPart {
  /**
   * 영역 열쇠 «쪽 열쇠 #영역 열쇠»(`studioEnglishRegionKey` — 영역 열쇠는 화면이 받을 때 붙인 `StudioEnglishRegion.id`,
   * 쪽 안 자리 번호가 아니다). 손으로 그린 문항은 크롭 id 다.
   * 같이 쓰는 머리 조각은 그 머리를 쓰는 문항끼리 열쇠가 같다 — 고치면 그 문항들을 다 다시 이어 붙인다.
   */
  key: string;
  sourceId: string;
  page: number;
  rect: StudioRect;
  role: "group" | "own";
  /** 머리 조각이면 그 머리의 열쇠(묶기의 `group.key`). */
  group?: string;
}

export interface StudioEnglishCrop {
  /** 묶기가 만든 문항의 열쇠(첫 본문 조각의 영역 열쇠). 손으로 그린 문항은 없다. */
  key?: string;
  /** 인쇄된 이름 — "6" · "서술형 1" · ""(모름 · 손으로 그린 문항). */
  label: string;
  /** 이 문항에 붙는 머리들(차례대로). */
  groupKeys: string[];
  /** 읽는 차례 — 머리 조각들, 그다음 본문 조각들. */
  parts: StudioEnglishPart[];
  /**
   * 크롭 그림(`image`)을 만든 본문 조각 묶음의 지문(`studioEnglishImageSignature`) — 크롭 그림에 머리는 없다(2026-12-08
   * «문항 크롭에서 빼고 한 번만»). 지금 본문 조각과 다르면 다시 만든다 — 이어 붙이기가 실패했거나 끝나기 전에 닫혀 첫 조각
   * 그림만 저장된 크롭 · 머리까지 이어 붙이던 때 저장된 크롭도 되살린 뒤 바로잡힌다.
   */
  imageParts?: string;
  /**
   * ③ 읽기 결과(2026-12-08) — 본문 조각만 이어 붙여 읽은 칸(`POST /api/english/extract/read` · kind question)과
   * 그때 읽은 본문 조각 묶음의 지문(`studioEnglishPartsSignature`). 지금 본문 조각과 지문이 다르면 «다시 읽기 필요».
   * 같이 쓰는 머리의 칸은 여기 없다 — 머리 열쇠마다 영어 작업(`StudioEnglishWork.heads`)에 한 벌.
   * 손으로 고쳐 저장한 칸도 여기 둔다(그때의 지문을 적어 자동 읽기가 덮지 않는다).
   */
  read?: StudioEnglishRead<
    import("@/contracts/englishExtract.contract").EnglishExtractQuestionFields
  >;
  /**
   * 쪽 인식이 찾은 도형 가운데 이 문항이 이미 받은 것의 id(`StudioEnglishRegion.figureSeeds` — 2026-12-08). 원장님이 지운
   * 도형을 다시 묶을 때 되살리지 않는다. 지금 영역에 없는 id 는 걷는다. 받은 것이 없으면 칸이 없다.
   */
  figureSeeds?: string[];
}

/** 읽은 칸과, 그 칸을 읽은 조각 묶음의 지문 — 문항 본문과 같이 쓰는 머리가 같은 꼴을 쓴다. */
export interface StudioEnglishRead<Fields> {
  fields: Fields;
  /** 읽은 조각 묶음의 지문(`studioEnglishPartsSignature`) */
  parts: string;
  /**
   * 원장님이 손으로 고친 칸 — 자동 읽기 · «전체 문자 인식»은 조각이 바뀌어도 덮지 않는다(수학 «전체 디지털화»가
   * 내용이 있는 문항을 다시 읽지 않는 것과 같다). 카드의 «다시 인식»만 덮는다.
   */
  edited?: true;
}

export const STUDIO_QUESTION_TYPES = {
  "multiple-choice": "객관식",
  "short-answer": "단답형",
  descriptive: "서술형",
} as const;

export const STUDIO_GRADES: Record<SchoolLevel, string[]> = {
  elementary: ["초1", "초2", "초3", "초4", "초5", "초6"],
  secondary: ["중1", "중2", "중3", "고1", "고2", "고3"],
};

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

/**
 * 수학 문제의 화면 번호 — 카드 제목 «문제 N 인식 결과» 와 ③ 문제 고르기가 같이 쓴다(원장님 2026-12-08 «문제도 드랍다운으로»).
 * 문자 인식이 읽은 인쇄 번호, 없으면 목록 차례(`position` — 1부터). 영어는 `studioEnglishTitle`.
 */
export const studioCropNumber = (
  crop: Pick<StudioCrop, "ocr">,
  position: number,
) => crop.ocr?.number ?? position;

/**
 * 도형 번호 — 원장님 2026-09-19 «도형 {문제번호}-{그 문제 안 순번}». 문제번호는 문제 크롭 라벨과 같은
 * 자른 문제 목록 차례(`crops.indexOf(crop) + 1`)다. 문제마다 1부터 다시 세면 두 문제에 «도형 1»이 둘 붙는다.
 */
export function studioFigureLabel(
  problemNumber: number | string,
  figureIndex: number,
) {
  return `도형 ${problemNumber}-${figureIndex + 1}`;
}

/**
 * 도형 이름의 문제 자리 — 수학은 목록 차례(«도형 3-1»), 오늘 영어는 인쇄된 번호(«도형 6-1» · «도형 서술형 1-1»).
 * 영어 문항의 화면 이름이 인쇄된 번호라 도형도 그것을 따른다(2026-12-08). 이름 없는 영어 문항은 목록 차례.
 */
export function studioFigureOwner(
  crops: readonly StudioCrop[],
  problemIndex: number,
): number | string {
  return crops[problemIndex]?.english?.label || problemIndex + 1;
}

/** 작업(job)에는 cropId·figureId 만 있다 — 지금 목록에서 자리를 찾는다. 사라진 도형은 undefined. */
function studioFigurePosition(
  crops: StudioCrop[],
  cropId: string,
  figureId: string,
) {
  const problem = crops.findIndex((crop) => crop.id === cropId);
  const figure =
    problem < 0
      ? -1
      : (crops[problem].figures ?? []).findIndex(
          (item) => item.id === figureId,
        );
  return figure < 0 ? undefined : { problem, figure };
}

/**
 * «SVG 도형 생성 중» 진행 칸의 설명 줄 — 몇 번 도형을 만드는지 적는다.
 * «도형 9-1, 11-1 생성 중 · 11개 대기», 도는 것이 없으면 «12개 대기». 실패 꼬리는 그대로.
 */
export function studioFigureProgressDetail(
  crops: StudioCrop[],
  jobs: { cropId: string; figureId: string; state: string }[],
  failed: number,
) {
  const running = jobs
    .filter((job) => job.state === "running")
    .flatMap((job) => {
      const position = studioFigurePosition(crops, job.cropId, job.figureId);
      return position ? [position] : [];
    })
    .sort((a, b) => a.problem - b.problem || a.figure - b.figure)
    .map(
      ({ problem, figure }) =>
        `${studioFigureOwner(crops, problem)}-${figure + 1}`,
    );
  const queued = jobs.filter((job) => job.state === "queued").length;
  return [
    running.length ? `도형 ${running.join(", ")} 생성 중` : "",
    queued ? `${queued}개 대기` : "",
    failed ? `실패 ${failed}개` : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 디지털화가 끝난 문제 — 문자 인식과 그 문제 도형의 SVG 가 모두 있다. 진행 요약과 «완료» 칩이 같은 기준을 쓴다. */
export function studioCropDigitized(crop: StudioCrop) {
  return (
    Boolean(crop.content.trim()) &&
    (crop.figures ?? []).every((figure) => Boolean(figure.svg))
  );
}

/** 숫자 끝소리에 맞는 «은/는» — 일·삼·육·칠·팔·영(십·백·천)은 받침이 있다. */
const topicParticle = (label: string) =>
  /[013678]$/.test(label) ? "은" : "는";

/**
 * 지우면 잃는 AI 결과가 있으면 확인 문구를, 없으면 null. 원장님 2026-09-19 «결과가 하나라도 있으면 경고» —
 * 문제 크롭은 문자 인식 결과나 그 문제 도형 SVG 중 하나라도, 도형 크롭은 그 도형의 SVG.
 */
export function studioDeleteWarning(crops: StudioCrop[], id: string) {
  const problem = crops.findIndex(
    (crop) =>
      crop.id === id || crop.figures?.some((figure) => figure.id === id),
  );
  if (problem < 0) return null;
  const crop = crops[problem];
  if (crop.id !== id) {
    const index = (crop.figures ?? []).findIndex((figure) => figure.id === id);
    if (!crop.figures?.[index]?.svg) return null;
    const label = studioFigureLabel(studioFigureOwner(crops, problem), index);
    return `${label}${topicParticle(label)} SVG 생성이 끝났습니다. 삭제하면 생성 결과도 지워집니다. 삭제할까요?`;
  }
  const read = Boolean(crop.content.trim());
  const drawn = (crop.figures ?? []).some((figure) => Boolean(figure.svg));
  if (!read && !drawn) return null;
  const lost =
    read && drawn
      ? "문자 인식과 SVG 도형 결과도"
      : read
        ? "문자 인식 결과도"
        : "SVG 도형 결과도";
  return `문제 ${problem + 1}에는 인식 결과가 있습니다. 삭제하면 ${lost} 함께 지워집니다. 삭제할까요?`;
}

/**
 * 화면에 내지 않는 옛 AI 경고. 원장님 2026-09-19 «원본 대조 멘트는 필요 없다» — 서버는 더 안 만들지만
 * 이미 저장된 초안에는 남아 있다. 경고를 보이거나 세는 자리는 모두 이 함수를 거친다.
 */
const HIDDEN_WARNING_PREFIXES = ["원본 대조 확인 필요"];
export function visibleStudioWarnings(warnings: string[] | undefined) {
  return (warnings ?? []).filter(
    (warning) =>
      !HIDDEN_WARNING_PREFIXES.some((prefix) =>
        warning.trimStart().startsWith(prefix),
      ),
  );
}

export function studioRectBetween(
  start: { x: number; y: number },
  end: { x: number; y: number },
): StudioRect {
  const x1 = clamp(start.x);
  const y1 = clamp(start.y);
  const x2 = clamp(end.x);
  const y2 = clamp(end.y);
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  };
}

export function studioPixelRect(
  rect: StudioRect,
  width: number,
  height: number,
) {
  const x = clamp(Math.floor(rect.x * width), 0, width - 1);
  const y = clamp(Math.floor(rect.y * height), 0, height - 1);
  return {
    x,
    y,
    width: clamp(Math.ceil((rect.x + rect.width) * width) - x, 1, width - x),
    height: clamp(
      Math.ceil((rect.y + rect.height) * height) - y,
      1,
      height - y,
    ),
  };
}

export function studioProblem(crop: StudioCrop): StudioProblem {
  const useText = crop.mode === "text" && Boolean(crop.content.trim());
  const figures = useText ? (crop.figures ?? []) : [];
  const sourceSize = crop.sourceSize;
  const hasSourceSize =
    sourceSize &&
    [sourceSize.width, sourceSize.height].every(
      (value) => Number.isFinite(value) && value > 0,
    );
  return {
    id: crop.id,
    ...(crop.ocr ? { ocr: structuredClone(crop.ocr) } : {}),
    // `added: true` 는 옛 배포본의 `draftStore` 를 위한 칸이다(위 `StudioCrop.added`). 작업실은 안 읽는다.
    studioCrop: { ...structuredClone(crop), added: true },
    ...(crop.questionType ? { questionType: crop.questionType } : {}),
    content: useText ? crop.content.trim() : "",
    answer: crop.answer.trim(),
    solution: crop.solution.trim(),
    grade: crop.grade,
    chapter: "직접 가져온 문제",
    section: "",
    difficulty: "",
    problemCode: "",
    figureUrls: figures.map((figure) => figure.image),
    figureSvg: null,
    figureDims: hasSourceSize
      ? figures.flatMap((figure) => {
          const pixels = studioPixelRect(
            figure.rect,
            sourceSize.width,
            sourceSize.height,
          );
          return [pixels.width, pixels.height];
        })
      : [],
    figureSourceMm:
      Number.isFinite(crop.sourceWidthMm) && crop.sourceWidthMm! > 0
        ? figures.map((figure) => figure.rect.width * crop.sourceWidthMm!)
        : [],
    croppedImage: useText ? undefined : crop.image,
    sourceLabel: `${crop.sourceLabel} · ${crop.page}쪽`,
  };
}

/** A real, locally drawn practice sheet. This is source artwork, never OCR output. */
export function drawStudioSample(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이 브라우저에서 예제 지면을 그릴 수 없습니다.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.fillStyle = "#176b5b";
  ctx.font = '600 22px "Malgun Gothic", sans-serif';
  ctx.fillText("오늘 수학  /  직접 잘라 보는 예제", 90, 85);
  ctx.fillStyle = "#202e28";
  ctx.font = '700 46px "Malgun Gothic", sans-serif';
  ctx.fillText("한 장으로 시작하는 수학", 90, 160);
  ctx.font = '22px "Malgun Gothic", sans-serif';
  ctx.fillStyle = "#68756e";
  ctx.fillText(
    "이름 ___________________        날짜 ___________________",
    90,
    215,
  );
  const line = (y: number) => {
    ctx.strokeStyle = "#dce4df";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(90, y);
    ctx.lineTo(1110, y);
    ctx.stroke();
  };
  line(255);
  const question = (n: string, text: string, y: number) => {
    ctx.fillStyle = "#176b5b";
    ctx.font = '700 30px "Malgun Gothic", sans-serif';
    ctx.fillText(n, 90, y);
    ctx.fillStyle = "#26332c";
    ctx.font = '26px "Malgun Gothic", sans-serif';
    ctx.fillText(text, 150, y);
  };
  question("01", "다음을 계산하시오.", 325);
  ctx.font = '34px "Malgun Gothic", sans-serif';
  ctx.fillText("(1)  125 + 348 =", 155, 405);
  ctx.fillText("(2)  72 ÷ 8 =", 660, 405);
  line(530);
  question("02", "가로가 8 cm, 세로가 5 cm인 직사각형의 넓이를 구하시오.", 605);
  ctx.fillStyle = "#eef5f1";
  ctx.fillRect(220, 675, 360, 210);
  ctx.strokeStyle = "#3a6857";
  ctx.lineWidth = 3;
  ctx.strokeRect(220, 675, 360, 210);
  ctx.fillStyle = "#26332c";
  ctx.font = '26px "Malgun Gothic", sans-serif';
  ctx.fillText("8 cm", 367, 925);
  ctx.fillText("5 cm", 605, 785);
  ctx.fillText("답: ____________________", 740, 885);
  line(990);
  question("03", "방정식 3x + 5 = 20을 풀고, 풀이 과정을 쓰시오.", 1065);
  ctx.fillStyle = "#7d8780";
  ctx.font = '23px "Malgun Gothic", sans-serif';
  ctx.fillText("풀이", 150, 1140);
  line(1220);
  line(1310);
  ctx.fillText("답: ____________________", 745, 1420);
  ctx.fillStyle = "#87938c";
  ctx.font = '19px "Malgun Gothic", sans-serif';
  ctx.fillText(
    "브라우저에서 그린 연습용 예제 · 영역을 드래그해 문제를 잘라 보세요.",
    90,
    1540,
  );
  return canvas;
}

/**
 * 수학 — 크롭을 고친 문제를 새 크롭으로 다시 읽을까(원장님 2026-12-13 «크롭 조정이 의미가 없다»). 문제 크롭이 실제로
 * 바뀌었고, 이미 읽었거나 읽는 중이며(읽는 중이면 옛 크롭이라 결과가 버려진다), 원장님이 글을 손으로 고치지 않았을 때.
 */
export function studioRereadAfterCrop(
  crop: {
    rect: StudioCrop["rect"];
    content: string;
    ocr?: { contentEdited?: boolean } | undefined;
  },
  nextRect: StudioCrop["rect"],
  { ocrBusy }: { ocrBusy: boolean },
): boolean {
  if (JSON.stringify(nextRect) === JSON.stringify(crop.rect)) return false;
  if (crop.ocr?.contentEdited) return false;
  return Boolean(crop.content.trim() || crop.ocr || ocrBusy);
}
