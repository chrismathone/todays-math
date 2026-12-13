/**
 * 시연 원본 — 원장님 2026-11-11 «"[경명여고][1][공수2][26-2-중간] (원본) (꾸쌤).pdf" 를 데모 파일로,
 * 실제로 분석하지 않고 시연용으로 속도 조절해서 마치 진짜 분석하는 것처럼». 2026-12-13 «[경명여고][1][공수1][26-1-기말]
 * (원본).pdf 를 기출분석에 올리거나 문제 추출로 열면 미리 돌려 둔 결과를 지금 분석하는 것처럼» — 원본이 목록이 됐다.
 * 같은 날 «이전 만든 문제 추출 시연은 지워버려. 이번 새 파일만» — 옛 공수2 원본과 녹화본을 걷었다.
 * 원본 PDF 는 저장소(git)에 두지 않는다 — 여기에는 알아보는 크기 · 지문만 둔다. 원장님 2026-11-11 «어디서든 아이디로
 * 접속해 시연»에 따라 PDF 자체는 운영 DB(`app_setting` «studio-demo-pdf:»)에 올려 두고 시연 계정에게만 내준다
 * (`scripts/studio-demo/upload-pdf.ts` · 업로드 화면의 «시연 시험지 열기»). PC 에서 같은 파일을 올려도 똑같이 알아본다.
 * 크기는 지문을 셀 파일을 고르는 데만 쓴다(모든 PDF 의 지문을 세지 않으려고).
 */

/** 녹화한 응답을 얼마 뒤에 돌려주나 — `실제 걸린 시간 × speed` 를 [minMs, maxMs] 안으로 자른다. */
export interface StudioDemoPace {
  speed: number;
  minMs: number;
  maxMs: number;
}

/**
 * 🔧 문제 추출 시연의 기본 빠르기 — 원장님 2026-12-13 «실제 분석을 그대로 기다리면 너무 오래 걸린다». 호출 하나마다
 * 실제 걸린 시간 × 0.2, 그래도 1.5초는 머물고(진행 표시가 보이게) 6초를 넘기지 않는다. 바꾸려면 이 세 값만 고친다.
 */
export const STUDIO_DEMO_FAST_PACE: StudioDemoPace = {
  speed: 0.2,
  minMs: 1_500,
  maxMs: 6_000,
};

/**
 * 🔧 문제 추출 시연에서 작업 종류마다 따로 둔 빠르기 — 원장님 2026-12-13 «전체 문제를 20초 정도 · 전체 그림을 10초».
 * 작업실은 AI 요청을 둘씩 동시에 보낸다(`StudioAiQueue` concurrency 2) — 문자 인식 20문항 = 10차례 × 2초 ≈ 20초,
 * 그림 서너 개 = 2차례 × 4~5초 ≈ 10초. 여기 없는 종류(쪽 인식 · 해설)는 원본의 빠르기(`STUDIO_DEMO_FAST_PACE`)를 쓴다.
 */
export const STUDIO_DEMO_ACTION_PACE: Partial<Record<string, StudioDemoPace>> =
  {
    ocr: { speed: 1, minMs: 2_000, maxMs: 2_000 },
    "figure-redraw": { speed: 0.3, minMs: 4_000, maxMs: 5_000 },
  };

/** 기출분석의 녹화 응답은 분석 · 메타 · 총평 모두 호출당 5초다. */
export const STUDIO_DEMO_EXAM_PACE: StudioDemoPace = {
  speed: 1,
  minMs: 5_000,
  maxMs: 5_000,
};

/**
 * 기출분석 녹화본은 시작부터 완료까지 30~40초를 목표로 한다.
 * 네 단계에 각 7초 + 녹화 응답 5초 = 33초. 문항 누락으로 한 번 재시도하면 38초다.
 * 녹화본을 처음 만드는 동안에는 실호출이 있어 기존 단계 표시 시간만 둔다.
 */
export const STUDIO_DEMO_EXAM_STEP_HOLD_MS = 7_000;
export const STUDIO_DEMO_EXAM_RECORD_STEP_HOLD_MS = 1_500;

export interface StudioDemoSource {
  /** 알아보기 쉬운 이름(화면에 안 나온다 — 업로드 스크립트 · 보고용) */
  label: string;
  bytes: number;
  sha256: string;
  pace: StudioDemoPace;
}

/** 자르지 않는 빠르기의 상한 — 녹화 한 칸의 최대 시간(`studioDemo.contract` 의 ms 상한)과 같다. */
export const STUDIO_DEMO_NO_CAP_MS = 900_000;

/** 새 시연(2026-12-13) — 문제 추출 · 기출분석 둘 다. */
export const STUDIO_DEMO_SOURCE_FINAL: StudioDemoSource = {
  label: "[경명여고][1][공수1][26-1-기말] (원본).pdf",
  bytes: 4_075_259,
  sha256: "574c24db46b96e25f0fdd1247507e5b317ce797ed6158742e9f762c5584691cb",
  pace: STUDIO_DEMO_FAST_PACE,
};

/**
 * 시연 원본 목록 — 앞의 것이 기본이다(«시연 시험지 열기»는 서버에 올려 둔 것 가운데 맨 앞을 연다).
 * 녹화본 · PDF 의 `app_setting` 열쇠는 원본 지문마다 따로다(`store.ts`).
 */
export const STUDIO_DEMO_SOURCES: readonly StudioDemoSource[] = [
  STUDIO_DEMO_SOURCE_FINAL,
];

/** 기본 시연 원본(새 PDF). */
export const STUDIO_DEMO_SOURCE = STUDIO_DEMO_SOURCES[0];

export function findStudioDemoSource<T extends { sha256: string }>(
  sha256: unknown,
  sources: readonly T[],
): T | null;
export function findStudioDemoSource(sha256: unknown): StudioDemoSource | null;
export function findStudioDemoSource(
  sha256: unknown,
  sources: readonly { sha256: string }[] = STUDIO_DEMO_SOURCES,
) {
  return sources.find((source) => source.sha256 === sha256) ?? null;
}

/** 녹화된 호출 하나를 재생할 때 기다릴 시간(ms). */
export function studioDemoDelayMs(pace: StudioDemoPace, recordedMs: number) {
  const scaled = Math.max(0, recordedMs) * pace.speed;
  return Math.round(Math.min(pace.maxMs, Math.max(pace.minMs, scaled)));
}
