/**
 * 그림의 **인쇄 크기** — 「얼마로 그린다」를 정하는 **한 곳**.
 *
 * ## 왜 이 파일이 생겼나
 *
 * 2026-08-19 이전 규칙은 「픽셀 폭이 264.567(=70mm)을 넘으면 70mm 로 줄이고, 아니면
 * 픽셀 그대로(96dpi)」뿐이었다. **넘치면 줄인다는 있는데 얼마로 그린다가 없다.**
 * 원본 가로 픽셀이 41~7,343px(중앙 425)이라 **같은 삼각형이 문항마다 다른 크기**로
 * 인쇄된다(`docs/planning/tracks/figure-quality-brief.md` §9).
 *
 * 원장님 지시(2026-08-19): 「모든 그림이나 도형 크기가 **일관성이 있어야** 하니까」.
 *
 * 규격 — 원본 지면에서 그 그림이 차지하던 물리 크기가 곧 출제자가 정한 크기다:
 *
 * ```
 * 인쇄 폭(mm) = min(70, 원본 rect 폭(pt) / 72 * 25.4)
 * ```
 *
 * ## 🔴 지금은 그 값을 아무도 안 들고 있다
 *
 * `figure-manifest.json` 에 `rect` 키가 **0건**이고 RPM 의 `source_coords` 는 발문
 * 상자다(같은 문서 §13). 그림 칸은 `map_exam()`·`figure_rect()` 가 런타임에 만들고
 * **버린다.** 그 값을 되찾는 일은 `그림벡터` 트랙이 맡는다
 * (산출물 `scripts/qa/reports/figure-rect-ledger.json`).
 *
 * **그래서 이 파일의 첫째 계약은 «모르면 오늘 그대로»다.** 값이 들어오기 전까지
 * 지면은 한 픽셀도 달라지면 안 된다(회귀 0). `sourceMm` 이 `null`/`undefined` 인
 * 경로가 2026-08-19 이전 동작 그대로인 것을 테스트가 잠근다.
 *
 * ## 🔴 자와 지면이 **같은 함수**를 부른다
 *
 * 인쇄 넘침 판정(`printOverflow.estimateFigureBlockPx`)과 지면 컴포넌트
 * (`ProblemContent`)가 둘 다 여기를 부른다. 규칙이 두 벌이 되면 한쪽만 옮겨도
 * 아무도 모른다 — 이 저장소가 실제로 그랬다(해설 자에만 「세로 수식」 항을 넣어
 * 문제지 쪽 과소평가가 17.6% 였다. CLAUDE.md 2026-08-18).
 */
import {
  FIGURE_SVG_PRINT_MM,
  figureSvgSize,
  figureSvgViewBox,
  figureSvgAngleDrillWidthMm,
} from "@/lib/figure/figureSvgFrame";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import {
  MATHJAX_CAP_HEIGHT_EM,
  svgLabelSize,
} from "@/lib/figure/figureLabelSize";
import {
  svgRepeatedUnit,
  type FigureUnitKind,
  type SvgRepeatedUnit,
} from "@/lib/figure/figureUnitSize";

/**
 * 그림 한 장의 **원본 픽셀 치수**와, 알면 **원본 지면 물리 폭(mm)**.
 *
 * 둘은 **다른 근거**다 — 픽셀은 «비율», mm 는 «크기»를 안다. 파일에서 읽는 값과
 * 원본 PDF 에서 읽는 값이라 출처도 다르다. 그래서 한쪽만 알 수 있다.
 */
export interface FigureDimension {
  width: number;
  height: number;
  /** Explicit arithmetic presentation frame; ordinary figures keep the 70mm cap. */
  maxWidthMm?: number;
  /**
   * 원본 지면에서 그 그림이 차지하던 **물리 폭(mm)**. 모르면 없다.
   *
   * ⚠️ 여기 담기는 것은 **원본 크기**이지 인쇄 폭이 아니다. 70mm 상한은 **제품
   *    정책**이라 `figurePrintWidthMm` 이 인쇄 시점에 건다. 측정값과 정책을 같은
   *    칸에 담으면, 정책이 바뀔 때 측정값이 이미 잘려 있어 되돌릴 수 없다.
   */
  sourceMm?: number;
}

/**
 * 인쇄 그림 폭 **상한(mm)**. 지면 CSS `print:max-w-[70mm]` 와 같은 수다 —
 * 둘이 갈라지면 `printGeometryPin.test.ts` 가 빨개진다.
 *
 * 상한을 **mm 에서** 거는 것이 요점이다. 픽셀에서 걸면 지면 CSS(mm)와 자(px)가
 * 서로 다른 지점에서 잘라 조용히 어긋난다.
 */
export const FIGURE_MAX_WIDTH_MM = 70;

/**
 * 물리 폭으로 받을 수 있는 범위.
 *
 * ⚠️ **이 둘은 실측 문턱이 아니다.** 원장으로 전량을 재 보니 가장 작은 그림은
 *    8.78mm 이고, 1mm 미만·210mm 초과는 **0장**이다. 그래도 1~210 을 유지한다 —
 *    「이 값이 흔한가」가 아니라 **「물리적으로 가능한가」** 만 본다:
 *      · 1mm 미만 — 300dpi 에서 12점(화면 4px)이다. 그림일 수 없다.
 *      · 210mm 초과 — A4 폭이다. 쪽 안의 그림이 쪽보다 넓을 수 없다.
 *
 *    좁게 잡으면 **진짜 작은 그림**(8.78mm 짜리 정육면체 삽화)을 버리게 된다.
 *    바닥값(최소 15mm 같은)은 제품 상수가 아니라 **원장님이 정하실 정책**이다.
 *
 * 덤으로 **단위 착오를 잡는다** — 이 컬럼을 1/100mm 정수로 오해해 7000 을 적어
 * 보내면 210 을 넘어 «모른다» 가 된다. 그림이 조용히 0.7mm 로 나가지 않는다.
 */
export const MIN_FIGURE_MM = 1;
export const MAX_FIGURE_MM = 210;

/** CSS 의 1인치는 인쇄 매체에서도 96px 다 (`print:max-w-[70mm]` 가 264.567px 인 근거). */
const CSS_PX_PER_INCH = 96;
const MM_PER_INCH = 25.4;

/** mm → CSS px. **환산은 여기 한 줄뿐이다.** */
export function mmToCssPx(mm: number): number {
  return (mm * CSS_PX_PER_INCH) / MM_PER_INCH;
}

/**
 * CSS px → mm. 옛 규칙이 그린 폭을 **사람이 읽는 단위**로 되돌릴 때만 쓴다
 * (전후 비교 화면이 「지금 몇 mm 로 나가나」를 적는 자리).
 *
 * ⚠️ 지면은 이 함수를 안 쓴다 — 옛 경로는 여전히 픽셀 그대로다. 96 을 두 곳이
 *    적어 두면 한쪽만 옮겨도 아무도 모르므로 여기 한 곳에 둔다.
 */
export function cssPxToMm(px: number): number {
  return (px * MM_PER_INCH) / CSS_PX_PER_INCH;
}

/** 값 하나가 물리 폭으로 말이 되는가. 적재와 읽기가 **같은 술어**를 쓴다. */
function isValidFigureMm(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= MIN_FIGURE_MM &&
    value <= MAX_FIGURE_MM
  );
}

export interface FigureSourceMmCheck {
  ok: boolean;
  /** 왜 못 받는지. `ok` 면 빈 문자열. */
  reason: string;
}

/**
 * **적재 쪽** 검사 — 한 자리라도 손상되면 배열째 막는다.
 *
 * 읽기(`parseFigureSourceMm`)는 자리마다 가르는데 적재는 통째로 막는 것이
 * 의도다: 읽기는 「모르는 자리는 오늘 그대로」로 안전하게 미끄러지지만, 적재는
 * 손상된 값을 **공유 DB 에 굳힌다.** 굳기 전에 멈추는 쪽이 싸다.
 * (`checkChoiceFigureIndex` 와 같은 꼴 — 부르는 쪽이 「고쳐야 할 것」과
 * 「아직 없는 것」을 갈라 볼 수 있어야 한다.)
 */
export function checkFigureSourceMm(
  figureCount: number,
  flat: readonly number[] | null | undefined,
): FigureSourceMmCheck {
  if (!flat || flat.length === 0) return { ok: false, reason: "모른다" };
  if (flat.length !== figureCount)
    return {
      ok: false,
      reason: `길이가 다르다 (그림 ${figureCount}장 · 배열 ${flat.length})`,
    };
  for (const value of flat) {
    if (!isValidFigureMm(value))
      return {
        ok: false,
        reason: `물리 폭으로 받을 수 없는 값이다 (${value}) — ${MIN_FIGURE_MM}~${MAX_FIGURE_MM}mm`,
      };
  }
  return { ok: true, reason: "" };
}

/**
 * `figureUrls` 와 같은 길이로 편다. **모르는 자리는 `null`** 이다.
 *
 * `parseFigureDimensions`(printOverflow.ts)와 **같은 규약**이다:
 *   · 길이가 안 맞으면 어느 그림에 붙는지 알 수 없으므로 **통째로** 모른다
 *   · 길이는 맞는데 값이 손상됐으면 **그 자리만** 모른다
 *
 * 모르는 자리는 지면에서 «오늘 그대로»가 된다 — 그게 안전한 미끄러짐이다.
 */
export function parseFigureSourceMm(
  figureCount: number,
  flat: readonly (number | null)[] | null | undefined,
): (number | null)[] {
  if (figureCount <= 0) return [];
  const unknown = (): (number | null)[] =>
    Array.from({ length: figureCount }, () => null);
  if (!flat || flat.length !== figureCount) return unknown();

  return Array.from({ length: figureCount }, (_, index) => {
    const value = flat[index]!;
    return isValidFigureMm(value) ? value : null;
  });
}

/**
 * DB 의 평탄 배열(`problem.figure_dims` = `[w1,h1,w2,h2,…]`)을 그림 수에 맞춰 짝짓고,
 * 알면 `problem.figure_source_mm`(같은 순서·같은 길이)을 옆에 싣는다.
 *
 * ⚠️ **손상된 입력은 «작은 그림»이 아니라 «모른다»로 받는다.** 길이가 안 맞으면
 *    어느 그림에 붙는 값인지 알 수 없으므로 전부 `null` 이다. 짝은 맞는데 값이
 *    0·음수·NaN 이면 그 자리만 `null` 이다. 여기서 0을 그대로 흘리면 넘치는
 *    문항이 «높이 0» 으로 읽힌다(CLAUDE.md 2026-08-16).
 *
 * ## 두 배열은 서로를 무너뜨리지 않는다
 *
 * · **mm 이 손상돼도 치수는 살아남는다** → 그 그림은 오늘 그대로 픽셀로 나간다(회귀 0).
 * · **치수를 모르면 mm 도 버린다** → 비율을 모르면 높이를 못 재는데, 폭만 mm 로 좁혀
 *   잡으면 그림 둘이 한 줄에 들어가는 것으로 계산돼 **높이가 줄어든다.** 과소평가는
 *   곧 놓침이고, 놓침은 겹쳐 찍힌 시험지로 간다.
 *
 * ## 🔴 자와 지면이 **이 함수 하나**를 부른다
 *
 * 넘침 판정(`printOverflow`)과 지면 컴포넌트(`ProblemContent`)가 둘 다 여기를 거친다.
 * 그래서 「어느 그림이 mm 를 쓰는가」가 두 벌이 될 수 없다 — 한쪽만 mm 로 그리면
 * 자가 재는 지면과 실제 지면이 갈라지는데, 그건 아무도 모르게 어긋난다.
 */
/**
 * mm 를 **모를 때** 픽셀에서 환산할 dpi.
 *
 * 🔴 왜 필요한가: 예전 기본값은 「모르면 70mm」였다 — 상한, 곧 **최대 크기**다.
 *    그런데 mm 를 아는 8,549자리의 인쇄 폭 중앙은 **47.3mm** 이고 상한에 걸린 것은
 *    14.5% 뿐이다. 즉 «모르는 것»이 «아는 것의 85%»보다 크게 그려지고 있었다 —
 *    크기 일관성이 목표인데 정반대다. 원장님이 종이에서 「그림이 너무 거대해」로
 *    찾아 주셨다(2026-08-20).
 *
 * 값은 **데이터에서 나왔다.** mm 를 아는 자리에서 「가로 픽셀 ÷ 인쇄 폭」을 재니
 *    · RPM(`/figures/rpm/…`, PDF 에서 오려 낸 것) — **72**dpi 에 뭉쳐 있다(±20% 안 81%)
 *    · 기출 스캔본                                 — 흩어져 있고 중앙 **253**dpi
 * 상한(70mm)에 걸린 자리는 뺐다 — 그 mm 는 원본 크기가 아니라 **잘린 값**이라
 * 환산의 근거가 못 된다(넣으면 dpi 가 위로 끌려간다).
 *
 * 환산 결과의 중앙은 **44.8mm** 로 아는 값의 중앙(47.3mm)과 맞는다 — 눈금이 맞았다.
 *
 * 2026-08-21 재측정(공유 DB 는 다른 트랙이 계속 바꾼다): 그림 자리 11,077 중
 * mm 를 아는 9,312 · 모르는 1,765(문항 1,565). 모르는 자리의 **73.5%(1,297)**
 * 가 예전에는 상한(=최대)으로 그려지고 있었다. 환산 중앙 43.1mm ↔ 아는 값
 * 중앙 45.9mm — 눈금은 그대로 맞는다. 환산 뒤에도 상한에 걸리는 자리 444.
 */
export const FALLBACK_DPI = { vector: 72, scan: 253 } as const;

/**
 * 환산 폭의 **바닥**. 아는 자리의 10% 분위(28.2mm)에서 왔다 —
 * 이보다 작으면 종이에서 눈금·라벨을 못 읽는다. 문턱이 아니라 **읽힘의 한계**다.
 */
export const FALLBACK_MIN_MM = 28;

/**
 * 이 그림이 **벡터에서 온 것인가**(72dpi) 스캔본인가(253dpi).
 *
 * 경로가 곧 출처다 — 실측으로 `transformed` 1,862자리가 **전부** `/figures/rpm/`
 * 아래이고, `past_exam` 9,215자리는 **하나도** 거기 없다. 그래서 `source` 컬럼을
 * 컴포넌트까지 끌고 오지 않아도 된다(끌고 오면 계약이 넓어지고, 넓어진 계약은 샌다).
 *
 * ## `/figures-svg/<번호>/` 는 여기 안 온다 — 확인했다 (2026-09-21)
 *
 * 2026-09-20 에 「엔진이 그린 그림이 스캔 자를 탔다」를 고친 뒤, **파일 경로** SVG
 * (`/figures-svg/1318/q10.svg` 2,467장 — `rpm/` 밖이 888장)도 같은 함정에 빠져
 * 있는지 의심했다. 그 그림들은 제 안에 `width="70.000mm"` 를 들고 있는데 viewBox 는
 * 238.7 이라, 여기로 흘러오면 253dpi 환산 23.96mm → 바닥 28mm 로 **2.5배 작아진다.**
 *
 * 흘러오지 않는다. 채택기(`scripts/qa/adopt-figure-svg.ts` `decideAdoption`)가
 * `sourceMm` 이 없는 자리를 **거부**하고, 그 사유를 「mm 를 모른다 — SVG 내장 70mm 가
 * 거짓 크기를 만든다」로 적어 둔다. 그래서 `/figures-svg/` 로 갈아 끼운 1,118문항은
 * 예외 없이 mm 를 들고 오고, `parseFigureDimensions` 가 그 값을 먼저 쓴다.
 * 그 계약은 `adoptFigureSvg.test.ts` 의 `slot({ sourceMm: null })` 이 잠근다.
 *
 * 다시 의심할 일이 생기면 **채택기의 그 거부부터** 보라. 거기가 풀리는 날 이 함수가
 * 조용히 2.5배를 먹는다.
 */
export function figureFallbackDpi(url: string | undefined): number {
  if (url && /^\/figures(-svg)?\/rpm\//.test(url)) return FALLBACK_DPI.vector;
  return FALLBACK_DPI.scan;
}

/** mm 를 모를 때 픽셀에서 환산한 폭. 상한·바닥은 여기서 건다. */
export function fallbackSourceMm(
  widthPx: number,
  url: string | undefined,
): number {
  const mm = (widthPx / figureFallbackDpi(url)) * MM_PER_INCH;
  return Math.min(FIGURE_MAX_WIDTH_MM, Math.max(FALLBACK_MIN_MM, mm));
}

/**
 * data URL 에 담긴 **SVG 본문**. 아니면 `null`.
 *
 * 작업실이 다시 그린 도형은 `svgDataUrl()` 로 **`figureUrls` 에 실려** 온다
 * (`studioHelpers.studioProblem` — `figureSvg` 는 `null` 이다). 그래서 그 도형은
 * 지면에서 「스캔 그림」 취급을 받아 왔다. 주소만 보고는 못 가르니 **본문을 꺼내**
 * 엔진 SVG 자로 넘긴다.
 */
export function figureSvgFromUrl(
  url: string | null | undefined,
): string | null {
  if (!url || !url.startsWith("data:image/svg+xml")) return null;
  const comma = url.indexOf(",");
  if (comma < 0) return null;
  const meta = url.slice(0, comma);
  const body = url.slice(comma + 1);
  try {
    const svg = meta.includes(";base64")
      ? atob(body)
      : decodeURIComponent(body);
    return svg.includes("<svg") ? svg : null;
  } catch {
    // 망가진 주소는 «모른다»로 미끄러진다 — 예전 길(픽셀 환산)이 받는다.
    return null;
  }
}

/**
 * 엔진이 그린 SVG 한 장의 **인쇄 폭(mm)** — 등급표(`FIGURE_SVG_PRINT_MM`)를 그대로 읽는다.
 *
 * 🔴 **자를 합치는 자리다.** 인라인 `figureSvg`(초등·중등 엔진 문항)는 예전부터 이 표를
 *    탔고, 넘침 판정(`printOverflow.estimateFigureSvgPx`)도 이 표를 읽는다. 작업실이
 *    다시 그린 SVG 만 `fallbackSourceMm`(스캔 253dpi · 바닥 28mm)를 타고 있었다 —
 *    같은 엔진 그림에 자가 두 벌이었다(2026-09-20 원장님 «hwpx 로 내보내면 도형만 작아진다»).
 *
 * ⚠️ 표의 `pair`(97mm)는 `figurePrintWidthMm` 의 정책 상한(70mm)보다 크다. 짝은
 *    초등 `elem_advanced` 의 인라인 SVG 로만 나오고 `figureUrls` 로는 오지 않아 오늘은
 *    닿지 않는 자리다 — 시험이 그 사실을 적어 둔다. 짝이 data URL 로 오게 되는 날에는
 *    상한을 등급표와 같이 봐야 한다.
 */
export function figureSvgUrlPrintMm(url: string | null | undefined): {
  widthMm: number;
  width: number;
  height: number;
  maxWidthMm?: number;
} | null {
  const svg = figureSvgFromUrl(url);
  if (!svg) return null;
  const box = figureSvgViewBox(svg);
  if (!box) return null;
  return {
    widthMm:
      figureSvgAngleDrillWidthMm(svg) ??
      FIGURE_SVG_PRINT_MM[figureSvgSize(svg)],
    width: box.width,
    height: box.height,
    ...(svg.includes("<desc>arithmetic-geometry-presentation-v1</desc>")
      ? { maxWidthMm: cssPxToMm(280) }
      : {}),
  };
}

export function parseFigureDimensions(
  figureCount: number,
  flat: readonly (number | null)[] | null | undefined,
  sourceMmFlat?: readonly (number | null)[] | null,
  /**
   * 그림 경로 — **mm 를 모를 때만** 쓴다(벡터인지 스캔인지 가른다).
   * 안 주면 예전 그대로 «모른다»로 둔다 — 부르는 쪽을 한꺼번에 안 고쳐도 된다.
   */
  urls?: readonly string[] | null,
): (FigureDimension | null)[] {
  if (figureCount <= 0) return [];
  const sourceMm = parseFigureSourceMm(figureCount, sourceMmFlat);
  const paired = !!flat && flat.length === figureCount * 2;

  return Array.from({ length: figureCount }, (_, index) => {
    // 🔴 **엔진 SVG 는 제 치수와 제 자를 같이 들고 온다.** `figureDims`(스캔 크롭의
    //    픽셀)와 짝이 안 맞아도, 아예 없어도 비율과 폭을 알 수 있다 — 그래서 치수
    //    계약(«짝이 안 맞으면 통째로 모른다»)보다 먼저 본다.
    const engine = figureSvgUrlPrintMm(urls?.[index]);
    if (engine)
      return {
        width: engine.width,
        height: engine.height,
        sourceMm: engine.widthMm,
        ...(engine.maxWidthMm ? { maxWidthMm: engine.maxWidthMm } : {}),
      };
    if (!paired) return null;
    const width = flat![index * 2];
    const height = flat![index * 2 + 1];
    if (
      typeof width !== "number" ||
      typeof height !== "number" ||
      !Number.isFinite(width) ||
      !Number.isFinite(height)
    )
      return null;
    if (width <= 0 || height <= 0) return null;
    const mm = sourceMm[index];
    if (mm != null) return { width, height, sourceMm: mm };
    // 모르면 **최대**가 아니라 픽셀에서 환산한다. 경로를 모르면 예전 그대로.
    if (!urls) return { width, height };
    return { width, height, sourceMm: fallbackSourceMm(width, urls[index]) };
  });
}

/**
 * 지면에 실제로 그리는 폭(mm) — **정책이 걸리는 한 지점.**
 *
 * 원본이 상한보다 넓으면 70mm 로 줄인다. 원본이 좁으면 **그 크기 그대로** 그린다 —
 * 이게 「얼마로 그린다」이고, 오늘 규칙에 없던 부분이다.
 */
export function figurePrintWidthMm(
  sourceMm: number,
  maxWidthMm = FIGURE_MAX_WIDTH_MM,
): number {
  return Math.min(sourceMm, maxWidthMm);
}

/**
 * 그림 한 장이 지면에서 차지하는 **가로 CSS px** — 자(`estimateFigureBlockPx`)가 쓴다.
 *
 * ⚠️ `sourceMm` 이 없는 경로는 **2026-08-19 이전과 한 글자도 다르지 않다.**
 *    `Math.min(원본 픽셀, JASEUP_MEASURED_PX.figureMaxWidth)` 그대로다 — 상한 px 도
 *    새로 계산하지 않고 실측 상수를 그대로 읽는다. 회귀 0 이 이 트랙의 합격 조건이다.
 */
export function figurePrintWidthPx(figure: FigureDimension): number {
  if (figure.sourceMm == null)
    return Math.min(figure.width, JASEUP_MEASURED_PX.figureMaxWidth);
  return mmToCssPx(figurePrintWidthMm(figure.sourceMm, figure.maxWidthMm));
}

/**
 * 지면 컴포넌트가 `<img>` 에 붙이는 인라인 style — **자와 같은 수**에서 나온다.
 *
 * ⚠️ **인라인 style 은 Tailwind 를 이긴다.** 예전에 카드 폭을 인라인으로 박았다가
 *    `print:w-auto` 가 죽어 인쇄가 깨진 적이 있다. 여기서는
 *    (1) `mm` 를 모르면 **style 을 아예 만들지 않고**(마크업이 오늘 그대로),
 *    (2) 만들 때도 값 자체를 70mm 로 잘라 **CSS 상한 한쪽만 믿지 않는다.**
 *    (`max-width` 가 `width` 를 이기므로 CSS 상한도 여전히 살아 있다 — 이중이다.)
 *
 * 소수 둘째 자리까지만 적는다. 0.01mm 는 300dpi 에서 0.12점이라 지면에서 뜻이 없고,
 * 부동소수 꼬리가 마크업에 그대로 찍히면 스냅숏이 헛되이 흔들린다.
 */
export function figureWidthStyle(
  sourceMm: number | null | undefined,
  maxWidthMm?: number,
): { width: string } | undefined {
  if (sourceMm == null) return undefined;
  return { width: `${figurePrintWidthMm(sourceMm, maxWidthMm).toFixed(2)}mm` };
}

/**
 * 그림 라벨의 **종이 위 대문자 높이(mm)** — 모든 엔진 그림의 라벨이 이 크기가 되게 폭을 정한다.
 *
 * 원장님(2026-12-17, 교재 칸 배치 시안 042쪽): «도형 크기 왜 다 제각각 · 도형 내부의 문자 크기부터
 * 다르다 · **3번 정도 크기가 딱 맞음**». 3번 = J20505-A74-001(교과서 그림 494×248px · 원본 41.91mm).
 * 그 그림의 평평한 대문자 B · D 가 잉크 문턱 150 에서 29px — 29 × 41.91 ÷ 494 = **2.46mm**
 * (둥근 O · C 는 넘침으로 31px · 숫자 8 · 5 는 26~27px · 소문자 c · m · x 는 20~21px).
 * 문턱 128 ~ 235 사이에서 2.46 ~ 2.63mm 로 움직인다 — 가장자리 반쯤에서 끊은 값을 쓴다.
 * 잰 도구 `scripts/qa/textbook-figure-size/probe-threshold.ts`.
 *
 * 글꼴 크기로는 2.46 ÷ 0.683 = 3.60mm(10.2pt) — 교재 본문 9.6pt 와 같은 급이다.
 *
 * 🔴 2.21mm 가 아니다(리드 확정 2026-12-17): 칸 배치 시안(slot-wire)의 2.21 은 같은 그림의 글자 덩어리 13개 높이의
 * **중앙값**(소문자 · 숫자 · 대문자가 섞여 숫자 높이 26px)이다. 엔진 SVG 는 대문자 윗선(`data-a` = 0.683em)으로 재므로
 * 같은 것끼리 견주려면 대문자 높이를 써야 한다 — 2.21 을 쓰면 엔진 대문자가 3번 대문자보다 10% 작게 나온다.
 * 칸 판 · 재작도 · 크기 등급 재기는 모두 이 상수 하나를 쓴다.
 */
export const FIGURE_LABEL_CAP_MM = 2.46;
/** 위 대문자 높이를 내는 **글꼴 크기(mm)**. MathJax TeX 글꼴의 대문자 높이 비(0.683)로 옮긴다. */
export const FIGURE_LABEL_EM_MM = FIGURE_LABEL_CAP_MM / MATHJAX_CAP_HEIGHT_EM;

/**
 * 라벨이 **없는** 엔진 그림(무늬 · 수 모형 · 조각 원 …)이 쓸 글꼴 단위.
 *
 * 라벨이 없으면 글자로 폭을 정할 수 없다. 그 그림은 «그 엔진이 라벨을 그렸다면 쓸 크기»로 본다 —
 * 같은 엔진 좌표계의 라벨 있는 그림과 **단위당 mm 가 같아진다.** 2026-12-17 운영 전수(교재 문항 풀
 * 엔진 SVG 19,583장): 라벨 없는 3,504장 가운데 3,414장(97%)이 초등이고, 초등 라벨 있는 7,608장의
 * 대표 크기는 13(2,377장)이 가장 많다(중등은 16.8). 전수 `scripts/qa/textbook-figure-size/measure.ts` 의 `census.json`(행마다 `emUnits`).
 *
 * 이 폭은 **바닥**이다 — 그림 안 반복 단위(쌓기나무 모서리 · 모눈 칸 …)가 `FIGURE_UNIT_FLOOR_MM` 아래로 내려가면 그 하한이 폭을
 * 정한다(2026-12-17 리드: 13 만으로는 쌓기나무 모서리 4.4mm). 단위를 못 찾는 그림(원 · 원뿔 · 구 · 한 도형 · 선)만 이 폭 그대로다.
 */
export const FIGURE_SVG_DEFAULT_LABEL_UNITS = 13;

/**
 * 라벨 없는 그림의 **반복 단위 하한(mm)** — 단위가 종이에서 이보다 작으면 그림을 키운다(`figureSvgLabelWidthMm`).
 *
 * 리드(2026-12-17): 기본 글꼴 단위(13)만 쓰면 쌓기나무 모서리 4.4mm · 모눈 한 칸 4.4mm 가 되어 세기 · 그리기가 어렵다.
 * 근거(`docs/planning/tracks/reports/textbook-figure-size-20261217.md` §7):
 * - 학습지 · 시험지 크기 등급표(지금 인쇄되는 지면)로 같은 그림을 재면 쌓기나무 모서리 p10 5.9 · 중앙 7.0 ~ 7.9mm,
 *   모눈 한 칸 p10 4.7 · 중앙 5.7mm, 전개도 면 · 무늬 · 분수 띠 칸 p10 5.3 ~ 5.9mm.
 * - 출판사 교과서 지면(중등 스캔 · 원본 mm 앎): 쌓기나무 모서리 3.3mm(5 × 5 × 5 겉면 세기), 모눈 한 칸 2.6 ~ 3.5mm.
 *   초등 교재(큐브수학 3-1 진도북 150dpi 오림): 수 모형 일 모형 1.7mm — 떨어진 물건은 작아도 센다.
 * - 초등 모눈 문항(대칭 · 밀기 · 뒤집기)은 학생이 칸에 **그린다** — 흔한 모눈종이 한 칸 5mm.
 * 하한은 학습지 p10 을 반올림했다: 지금 학습지가 내는 가장 작은 단위보다 교재가 작지 않게. 쌓기나무는 숨은 쌓기나무를
 * 면으로 세므로 6mm(학습지 p10 5.9), 모눈 · 칸은 5mm.
 */
export const FIGURE_UNIT_FLOOR_MM: Readonly<Record<FigureUnitKind, number>> = {
  solid: 6,
  grid: 5,
  cells: 5,
};

/**
 * 엔진 SVG 한 장의 **교재 인쇄 폭(mm)**.
 *
 * - 라벨이 있으면 라벨 대문자가 종이에서 `FIGURE_LABEL_CAP_MM` 가 되는 폭 — `폭 = viewBox 폭 × FIGURE_LABEL_EM_MM ÷ 라벨 글꼴 단위`.
 * - 라벨이 없으면 기본 글꼴 단위(`FIGURE_SVG_DEFAULT_LABEL_UNITS`)로 셈한 폭과, 그림 안 반복 단위(`svgRepeatedUnit`)가
 *   `FIGURE_UNIT_FLOOR_MM` 이 되는 폭 가운데 **큰 쪽**. 단위를 못 찾으면 기본 폭.
 *
 * 상한(칸 폭 · 지면 상한)은 여기서 걸지 않는다 — 측정값과 정책을 같은 칸에 담지 않는다(`FigureDimension.sourceMm`
 * 머리말과 같은 까닭). 여기서는 줄이지 않는다 — 칸보다 넓은 그림은 교재 고르기에서 빼기로 했다(`textbookFigureExclusion`).
 * 🔴 그 빼기는 **아직 제품에 배선돼 있지 않다**(전수 도구 `scripts/qa/textbook-figure-size` 만 쓴다 — 배선은 따로).
 * 그때까지 폭이 칸을 넘는 그림은 지면에서 칸 폭으로 줄어 찍힌다(`<img>` 의 `max-width:100%`).
 *
 * `basis`: `label` 라벨 · `unit` 반복 단위 하한이 폭을 정함 · `default` 기본 글꼴 단위. viewBox 를 못 읽으면 `null`.
 */
export function figureSvgLabelWidthMm(svg: string): {
  widthMm: number;
  basis: "label" | "unit" | "default";
  emUnits: number;
  unit: SvgRepeatedUnit | null;
} | null {
  const box = figureSvgViewBox(svg);
  if (!box) return null;
  const label = svgLabelSize(svg);
  if (label) {
    return {
      widthMm: (box.width * FIGURE_LABEL_EM_MM) / label.emUnits,
      basis: "label",
      emUnits: label.emUnits,
      unit: null,
    };
  }
  const emUnits = FIGURE_SVG_DEFAULT_LABEL_UNITS;
  const defaultMm = (box.width * FIGURE_LABEL_EM_MM) / emUnits;
  const unit = svgRepeatedUnit(svg);
  const floorMm = unit
    ? (box.width * FIGURE_UNIT_FLOOR_MM[unit.kind]) / unit.unit
    : 0;
  return floorMm > defaultMm
    ? { widthMm: floorMm, basis: "unit", emUnits, unit }
    : { widthMm: defaultMm, basis: "default", emUnits, unit };
}
