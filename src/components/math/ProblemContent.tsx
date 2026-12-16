/**
 * 문제 본문(지문 + 보기) 렌더러 — mathgen `ProblemDisplay` 의 question/choices 레이아웃 이식.
 *
 * mathgen 정본: 보기는 `①②③④⑤` 마커 + 2열 그리드, 각 보기는 MarkdownRenderer 로 렌더.
 * 문제은행·검수·인쇄가 모두 이 컴포넌트를 쓴다 (렌더 경로 분기 금지).
 *
 * 보기 마커가 없는 문항(OCR 유실 등)은 지문만 렌더한다 — 임의로 쪼개지 않는다.
 */
import { Fragment, type ReactNode } from "react";

import { MarkdownRenderer } from "@/components/math/MarkdownRenderer";
import { MathText } from "@/components/math/MathText";
import { MATH_TEXT_WRAP } from "@/components/math/mathTextWrap";
import { PracticeProblemText } from "@/components/math/PracticeProblemText";
import {
  figureSvgFrameClass,
  figureSvgSize,
} from "@/lib/figure/figureSvgFrame";
import { figureWidthStyle, parseFigureDimensions } from "@/lib/figurePrintSize";
import {
  CHOICE_COLUMN_CLASS,
  choiceColumnCount,
  type PrintChoiceLayout,
} from "@/lib/math/choiceLayout";
import { fitsTwoColumns } from "@/lib/math/displayWidth";
import { CHOICE_MARKS } from "@/lib/math/circledNumber";
import { UNLINKED_FIGURE_CHOICES_NOTICE } from "@/lib/problem/choiceFigureIndex";
import { slottedProblem, type FigureSlotItem } from "@/lib/problem/figureSlots";

/**
 * 오려 온 그림은 배경이 **순백(#FFFFFF)** 인데 지면은 `--paper-warm`(#FCFCF8) 이다.
 * 그대로 두면 그림 자리마다 **더 밝은 사각형**이 떠 보인다
 * (원장님 2026-08-20: 「그림은 배경이 흰색인데, 문제지는 배경이 흰색이 아니라」).
 *
 * 곱셈 혼합은 흰색을 곱해도 바탕이 그대로 남으므로 **흰 배경이 사라지고** 검은 획·
 * 글자는 진하게 남는다. 그림 파일은 하나도 안 건드리고, 되돌릴 때도 이 상수만 지운다.
 *
 * ⚠️ **클래스로 건다.** 인라인 `style` 에 넣으면 「mm 를 모르면 `style` 속성이 아예
 *    없다」는 불변식이 깨진다(`problemFigures.test.tsx`).
 * ⚠️ 화면(흰 배경)에서는 곱셈이 **아무 일도 안 한다** — 흰색 × 흰색은 흰색이다.
 *    그래서 문제은행·검수 화면은 오늘 그대로다.
 * 🔴 인쇄에서 혼합 처리는 프린터·드라이버마다 다를 수 있다 — 실물 검수 대상이다
 *    (절대 규칙 6, `/dev/print-check`).
 */
export const FIGURE_BLEND_CLASS = "mix-blend-multiply";

export interface ProblemContentProps {
  content: string;
  /**
   * 원본 시험지에서 오려 온 그림 경로들 (`/figures/<examId>/qNN.jpg`).
   * 여러 장인 이유: 선택지마다 그림인 문항이 있다(실측 한 문항 최대 6장).
   * 순서는 지면에 나온 순서다. 참조: docs/planning/09-figure-engine-guide.md
   */
  figureUrls?: string[];
  /**
   * 그림 순서대로 0 = 발문, 1부터 = 보기 번호, `null` = 아직 안 봤다(발문도 ① 도 아니다).
   * 비면 예전 조판 그대로다. 읽는 법은 두 갈래 — 아래 `choiceFigures` · `mapped` 의 주석.
   */
  choiceFigureIndex?: (number | null)[];
  /**
   * 도형 SVG (엔진 산출물, inline). `figureUrls`(스캔 래스터)와 **다른 갈래**다 —
   * 이쪽은 벡터라 화면·인쇄가 같은 것을 쓰고 해상도 손실이 없다.
   * AI 변형이 만드는 도형이 여기로 들어온다(D-55).
   *
   * ⚠️ 마크업을 그대로 붙인다. **서버(`renderFigureSpec`)만 이 값을 만든다** —
   *    엔진이 그리고 `sanitize_svg` 를 통과한 것이다. 클라이언트가 SVG 를 실어 보내는
   *    경로는 계약에 없다(채택 시 되돌아가는 것은 스펙뿐).
   */
  figureSvg?: string | null;
  /**
   * `figureUrls` 와 **같은 순서**로 짝지은 원본 픽셀 치수 `[w1,h1,w2,h2,…]`
   * (`Problem.figureDims`). 여기서는 **비율**의 근거로만 쓴다 —
   * 치수를 모르면 물리 폭도 안 쓴다(자와 지면이 같이 모른다).
   */
  figureDims?: (number | null)[];
  /**
   * `figureUrls` 와 **같은 순서·같은 길이**로 짝지은 **원본 지면 물리 폭(mm)**
   * (`Problem.figureSourceMm`). 「얼마로 그린다」의 유일한 근거다.
   *
   * ⚠️ **비면 «모른다»이고, 모르면 오늘 그대로 픽셀로 그린다**(회귀 0).
   *    규칙은 `src/lib/figurePrintSize.ts` 한 곳에 있고 넘침 판정도 같은 함수를 쓴다.
   */
  figureSourceMm?: (number | null)[];
  className?: string;
  /**
   * 그림을 지연 로딩할지. 화면 목록(문제은행·검수)은 true —
   * `public/figures` 는 12,129장에 최대 1.95MB 라 화면 밖 그림까지 원본 크기로
   * 내려받아 디코딩하면 목록이 통째로 느려진다.
   *
   * **인쇄 지면은 false** 로 온다(`PaperProblemView`가 `framed`로 판단).
   * 인쇄 시점에 아직 안 그려진 그림이 빠지면 학생이 못 푸는 시험지가 나간다
   * (절대 규칙 6). false 면 `loading`/`decoding` 을 **아예 붙이지 않아**
   * 인쇄 지면의 `<img>` 마크업이 수리 전과 한 글자도 다르지 않다.
   */
  deferFigures?: boolean;
  /**
   * 보기 번호 배치 — 원장님이 시험지 설정에서 고른 값(D-07, 2026-09-20).
   * 「5행」=`5x1` · 「3열 2행」=`2x3` · 「2열 3행」=`3x2` · 「자동」=`auto`.
   *
   * ⚠️ **없거나 `"auto"` 면 오늘 그대로**다 — 클래스 문자열이 한 글자도 안 바뀐다
   *    (`renderParity` 잠금과 `choiceLayoutRender.test.tsx` 가 지킨다).
   *    규칙은 `src/lib/math/choiceLayout.ts` 한 곳에 있고 `NativeProblem` 도 같은 함수를 쓴다.
   */
  choiceLayout?: PrintChoiceLayout;
  /** Readable formula lists in the student practice frame; source/print stay unchanged. */
  practiceLayout?: boolean;
  staticLayout?: boolean;
  /**
   * 발문 부정어의 굵은 밑줄(원장님 2026-12-08 — 규칙은 `lib/promptNegation.ts`). 이 렌더러는 **발문**이라 기본이 켜짐이다 —
   * 문제은행 · 시험지 지면(인쇄 · PDF · HWPX) · 학생 연습 · 관리자 미리보기가 모두 이 자리를 지난다. 보기 칸은 늘 끈 채다.
   * 정답처럼 발문이 아닌 글을 이 렌더러로 그리는 자리(검수 카드의 «정답»)만 `false` 를 준다.
   */
  emphasizeNegation?: boolean;
}

export function ProblemContent({
  content,
  figureUrls,
  choiceFigureIndex,
  figureSvg,
  figureDims,
  figureSourceMm,
  className = "",
  deferFigures = true,
  choiceLayout = "auto",
  practiceLayout = false,
  staticLayout = false,
  emphasizeNegation = true,
}: ProblemContentProps) {
  const figures = figureUrls ?? [];
  // 은행 〈보기〉의 `[그림N]`은 해당 보기 칸에서 그린다.
  const boxedFigures = new Set(
    figures.length && /^>[ \t]*<보기(?::cols=\d+)?>[ \t]*$/mu.test(content)
      ? [...content.matchAll(/^>[ \t]*[ㄱ-ㅎ]\.[ \t]+\[그림(\d+)\][ \t]*$/gmu)]
          .map((match) => Number(match[1]) - 1)
          .filter((index) => index >= 0 && index < figures.length)
      : [],
  );
  /**
   * 읽는 차례(그림 자리 `[그림:n]` 뽑기 → 파서 → `[그림]` 자국 가리기 → 보기 그림 짝 → 발문 자리 배치)는
   * `slottedProblem` 한 곳이다 — **넘침 자(`estimateProblemPx`)도 같은 함수를 부른다.** 한쪽만 고치면 높이가 갈라진다.
   *
   * 그림 자리(D-164 ③④)는 파서보다 먼저 뽑는다 — 파서가 캡션의 «⑴»을 소문항으로 갈라 그림과 떼어 놓는다.
   * 보기 쪽이 그리는 그림은 발문 자리로 못 쓰고, 제자리에 그린 그림은 뒤 모음에서 뺀다. 자리가 없으면 오늘 그대로다.
   *
   * 그림이 붙어 있는데 발문에 `[그림]` 자국이 남은 문항이 3,951건 있다
   * (원장님 2026-08-20). 그림은 바로 아래 그려지므로 그 글자는 군더더기다(`hideFigureMarker`).
   */
  const { choices, figureMode, slots } = slottedProblem(
    content,
    figures.length,
    choiceFigureIndex,
    figures.length > 0 || Boolean(figureSvg),
  );
  /**
   * 보기 그림의 짝을 읽는 갈래(`figureMode`) — 규칙은 `choiceFigureMode` 한 곳에 있다(자 `estimateProblemPx` 도 같은 함수를 부른다).
   *
   *  ㉠ `choiceFigures`(grid) — 짝이 온전하다(은행 · 3자 합의 B1): 그림이 `[그림]` 자리를 **대신해** 번호 칸 안에 서고 보기는 늘 2열.
   *  ㉡ `mapped`(loose) — 글 보기에 그림이 딸린 문항의 덜 된 짝(교재 스냅샷): 아는 그림은 그 보기의 글 **아래**에,
   *     모르는 그림은 문구 없이 발문 자리에.
   *  ㉢ 그 밖(none) — 예전 조판 그대로. 그림뿐인 보기가 있는데 짝이 온전하지 않으면(`unlinkedChoices`) 보기 위에
   *     «번호를 확인할 수 없는 문항»이라고 **한 번** 적는다(3자 합의 A2). 그림 없는 문항 · 글 보기 문항은 한 글자도 안 바뀐다.
   */
  const choiceFigures = figureMode.mode === "grid" ? figureMode.plan : null;
  const unlinkedChoices =
    figureMode.mode === "none" && figureMode.unlinkedFigureChoices;
  const stemFigures = (
    choiceFigures?.stem ?? figures.map((_, index) => index)
  ).filter((index) => !slots.used.has(index) && !boxedFigures.has(index));
  /**
   * 🔴 **넘침 판정과 같은 함수**다(`printOverflow` 도 이걸 부른다). 규칙이 두 벌이 되면
   * 자가 재는 지면과 실제 지면이 갈라지는데, 그건 아무도 모르게 어긋난다.
   * 모르는 자리는 `sourceMm` 이 없어 `figureWidthStyle` 이 `undefined` 를 돌려주고,
   * 그러면 React 가 `style` 속성 자체를 안 만든다 — 마크업이 오늘 그대로다.
   */
  // 경로를 같이 넘긴다 — mm 를 **모를 때** 벡터(72dpi)인지 스캔(253dpi)인지
  // 가르는 데만 쓴다. 「모르면 최대(70mm)」였던 기본값을 고치는 자리다
  // (원장님 2026-08-20: 「그림이 너무 거대해」). **자도 같이 넘긴다.**
  const placements = parseFigureDimensions(
    figures.length,
    figureDims,
    figureSourceMm,
    figures,
  );
  /**
   * 2열은 **들어갈 때만** 쓴다 (원장님 지적: "보기가 보기내에서 두줄처리되잖아").
   * 예전에는 `md:grid-cols-2 print:grid-cols-2` 로 강제해 조금만 긴 보기도 열 안에서
   * 접혔다. 한계값 근거는 `displayWidth.ts` 의 `TWO_COLUMN_WIDTH_LIMIT` 주석 —
   * 인쇄 문항 열 폭에서 실제로 접히는 지점이다. 실측 6.0% 가 1열로 내려온다.
   * **인쇄 지면도 같이 바뀐다**(절대 규칙 6 — 실물 출력 검수 대상).
   */
  const choicesInTwoColumns = fitsTwoColumns(choices);
  /**
   * 원장님이 고른 배치. «자동»이면 위 `choicesInTwoColumns` 가 그대로 정한다 —
   * 아래 클래스 문자열도 두 갈래로 갈라 **자동 쪽은 오늘의 글자 그대로** 남긴다.
   * 고른 값 쪽은 `md:` 를 쓰지 않는다: 시험지 지면은 창 폭과 무관한 고정 A4 라
   * 화면 폭에 따라 배치가 흔들리면 미리보기와 인쇄가 갈린다.
   */
  const chosenColumns = choiceColumnCount(choiceLayout, choices, true);
  // undefined 면 React 가 속성 자체를 만들지 않는다 — 인쇄 지면은 종전 그대로.
  const figureLoading = deferFigures ? "lazy" : undefined;
  const figureDecoding = deferFigures ? "async" : undefined;
  const mapped = figureMode.mode === "loose";
  const associations = figures.map((_, i) => {
    const n = choiceFigureIndex?.[i];
    return choiceFigureIndex?.length === figures.length &&
      n !== null &&
      Number.isInteger(n) &&
      n! >= 0 &&
      n! <= 100
      ? n!
      : null;
  });
  const mappedFigure = (url: string, index: number) => (
    <div
      key={`${index}:${url}`}
      data-figure-choice={associations[index] ?? "unknown"}
      className="mt-3 flex flex-col items-center print:break-inside-avoid"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={`문항 그림 ${index + 1}`}
        className={`h-auto w-auto max-w-full ${FIGURE_BLEND_CLASS}`}
        style={figureWidthStyle(placements[index]?.sourceMm)}
        loading={figureLoading}
        decoding={figureDecoding}
      />
    </div>
  );
  // 발문 그림 한 장 — 발문 뒤 그림 모음과 그림 자리(`[그림:n]`)가 같은 것을 그린다.
  const stemImage = (index: number) => (
    // 원본 비율·자연 크기를 그대로 써야 인쇄물이 원본 시험지와 같아진다.
    // next/image 는 리사이즈·포맷 변환을 하므로 여기선 쓰지 않는다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={figures[index]}
      src={figures[index]}
      alt={figures.length > 1 ? `문항 그림 ${index + 1}` : "문항 그림"}
      // 원본이 최대 1,423px 이라 자연 크기로 두면 본문을 압도한다(실측 표시폭 1,178px).
      // 작은 그림은 그대로 두고 큰 것만 줄인다.
      // ⚠️ 상한 클래스는 mm 를 알아도 **그대로 둔다** — mm 를 모르는 그림이
      //    같은 지면에 섞이고, `max-width` 는 인라인 `width` 도 이겨 이중 안전망이다.
      className={`h-auto w-auto max-w-full sm:max-w-[360px] print:max-w-[70mm] ${FIGURE_BLEND_CLASS}`}
      /**
       * 원본 지면에서 그 그림이 차지하던 **물리 폭**. 모르면 `undefined` 라
       * React 가 `style` 속성을 아예 안 만든다 — 마크업이 2026-08-19 이전 그대로다.
       * ⚠️ 인라인 style 은 Tailwind 를 이긴다. 그래서 값 자체를 70mm 로 잘라
       *    보낸다(`figureWidthStyle`) — CSS 상한 한쪽만 믿지 않는다.
       */
      style={figureWidthStyle(placements[index]?.sourceMm)}
      // height 는 넣지 않는다 — 폭만 정하고 높이는 비율대로 따라오게 둔다
      // (`h-auto`). 원본 치수를 모르는 채로 적으면 비율이 틀어진다.
      loading={figureLoading}
      decoding={figureDecoding}
    />
  );
  const questionText = (text: string) =>
    practiceLayout && !boxedFigures.size ? (
      <PracticeProblemText
        content={text}
        emphasizeNegation={emphasizeNegation}
      />
    ) : (
      <MarkdownRenderer
        content={text}
        nativeFigures={
          boxedFigures.size
            ? figures.map((src, index) => ({
                src,
                sourceMm: placements[index]?.sourceMm ?? undefined,
              }))
            : undefined
        }
        staticLayout={staticLayout}
        formulaLines
        emphasizeNegation={emphasizeNegation}
      />
    );
  /**
   * 그림 자리 묶음 — 발문 뒤 그림 모음과 같은 꼴(가로로 늘어서 가운데 · 지면에서 안 갈린다)에 그림마다 캡션을
   * **바로 아래**에 단다(D-164 ④). 캡션은 본문 글씨 그대로다 — 새 꾸밈이 없다(05 §0).
   * 자는 `estimateFigureSlotGroupPx` 가 같은 꼴(`mt-3` · `gap-4` · 캡션 `mt-1` 한 줄)로 센다.
   */
  const slotGroup = (
    items: readonly FigureSlotItem[],
    key: number,
  ): ReactNode => (
    <div
      key={key}
      data-figure-slots=""
      // HWPX 에 칸을 알린다 — 칸(그림 + 캡션)의 첫 줄끼리 · 둘째 줄끼리 한 문단이 된다(그림들 / 캡션들 — `writer.py` 의 `grid_rows`).
      // «top» — 가운데 맞춤 · 폭이 다른 칸은 다음 줄 첫 칸이 더 오른쪽일 수 있어 위쪽 끝으로 행을 가른다(`hwpxLayout.ts` `gridCellMarks`).
      data-hwpx-grid="top"
      className="mt-3 flex flex-wrap items-start justify-center gap-4 print:break-inside-avoid"
    >
      {items.map((item) => (
        <div
          key={item.index}
          data-figure-slot={item.index + 1}
          className="flex max-w-full flex-col items-center print:break-inside-avoid"
        >
          {stemImage(item.index)}
          {item.caption ? (
            <div
              data-figure-caption=""
              className="mt-1 text-center leading-relaxed"
            >
              <MathText text={item.caption} staticLayout={staticLayout} />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );

  return (
    <div
      className={className ? `${MATH_TEXT_WRAP} ${className}` : MATH_TEXT_WRAP}
    >
      {slots.parts.map((part, i) =>
        part.kind === "text" ? (
          <Fragment key={i}>{questionText(part.text)}</Fragment>
        ) : (
          slotGroup(part.items, i)
        ),
      )}
      {figureSvg ? (
        // 발문 뒤 — 스캔 그림과 같은 자리다. 장식 없음(05 §0).
        // 작은·중간 viewBox 는 360 으로 늘리지 않는다. 근거는 figureSvgFrame.ts.
        <div
          data-figure-svg
          data-figure-size={figureSvgSize(figureSvg)}
          // 크기 등급은 figureSvgFrame(초등 트랙), 곱셈 혼합은 지면 배경 때문이다
          // (원장님 2026-08-20). 둘은 서로 다른 것을 고친다 — 한쪽만 남기지 말 것.
          // `mx-auto` — 원장님 지시(2026-08-20): 「그림이 문제 중앙 정렬 되면 좋겠네」.
          // 크기 등급이 정한 max-width 안에서 **칸 가운데**로 놓는다.
          className={`mx-auto ${figureSvgFrameClass(figureSvg)} ${FIGURE_BLEND_CLASS}`}
          dangerouslySetInnerHTML={{ __html: figureSvg }}
        />
      ) : null}
      {mapped ? (
        figures.map((url, i) =>
          (associations[i] === 0 ||
            associations[i] === null ||
            associations[i]! > choices.length) &&
          !slots.used.has(i) &&
          !boxedFigures.has(i)
            ? mappedFigure(url, i)
            : null,
        )
      ) : stemFigures.length > 0 ? (
        // 발문 뒤·보기 앞 — 원본 지면 순서 그대로.
        // 장식 없음(05 §0: 유리·그림자·그라데이션 금지). 그림 자체가 내용이다.
        // `justify-center` — 원장님 지시(2026-08-20): 「그림이 문제 중앙 정렬 되면
        // 좋겠네」. 여러 장이면 줄마다 가운데로 모인다(원본 순서는 그대로).
        <div className="mt-3 flex flex-wrap items-start justify-center gap-4 print:break-inside-avoid">
          {stemFigures.map((index) => stemImage(index))}
        </div>
      ) : null}
      {unlinkedChoices ? (
        // 어느 그림이 몇 번 보기인지 모른다 — 학생이 못 푸는 문항이다. 감추지 않고 문항에 한 번 적는다.
        // 은행 적재기는 이런 문항의 출제 허용을 끄므로, 보통은 교사 화면(은행 카드 · 검수)에서만 보인다.
        <p data-figure-choice-notice="" className="mt-3 text-xs">
          {UNLINKED_FIGURE_CHOICES_NOTICE}
        </p>
      ) : null}
      {choices.length > 0 ? (
        <div
          // HWPX 에 칸을 알린다 — 분수 보기가 한글에서 번호와 다른 줄로 떨어지지 않게(트랙 46).
          data-hwpx-grid=""
          // 「자동」은 표식을 안 붙인다 — React 가 속성 자체를 안 만들어 마크업이 오늘 그대로다.
          data-choice-layout={
            choiceFigures
              ? "3x2"
              : choiceLayout === "auto"
                ? undefined
                : choiceLayout
          }
          style={
            staticLayout
              ? {
                  gridTemplateColumns: `repeat(${choiceFigures ? 2 : choiceLayout === "auto" ? (choicesInTwoColumns ? 2 : 1) : chosenColumns}, minmax(0, 1fr))`,
                }
              : undefined
          }
          // 글 칸은 기준선 맞춤, 그림 보기만 위쪽 — 분수 보기 옆 칸·번호가 분수의 기준선에 선다(트랙 51).
          className={
            choiceFigures
              ? "mt-4 grid grid-cols-2 items-start gap-x-8 gap-y-2"
              : choiceLayout === "auto"
                ? `mt-4 grid grid-cols-1 items-baseline gap-x-8 gap-y-2${
                    choicesInTwoColumns
                      ? " md:grid-cols-2 print:grid-cols-2"
                      : ""
                  }`
                : `mt-4 grid items-baseline gap-x-8 gap-y-2 ${CHOICE_COLUMN_CLASS[chosenColumns]}`
          }
        >
          {choices.map((choice, index) => (
            <div
              key={index}
              className={
                choiceFigures
                  ? "flex items-start gap-1.5 print:break-inside-avoid"
                  : "flex items-baseline gap-1.5 has-[img]:items-start has-[img]:self-start print:break-inside-avoid"
              }
            >
              <span className="flex-shrink-0 leading-relaxed">
                {CHOICE_MARKS[index] ?? `(${index + 1})`}
              </span>
              <div className="min-w-0 flex-1">
                {choiceFigures?.byChoice[index + 1] !== undefined ? (
                  // ㉠ 보기 그림은 통단 mm 폭이 아니라 같은 칸 폭을 쓴다. 높이는 원본 비율대로.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={figures[choiceFigures.byChoice[index + 1]]}
                    alt={`보기 ${CHOICE_MARKS[index] ?? index + 1} 그림`}
                    className={`h-auto w-full max-w-full ${FIGURE_BLEND_CLASS}`}
                    loading={figureLoading}
                    decoding={figureDecoding}
                  />
                ) : (
                  <>
                    <MarkdownRenderer
                      content={choice}
                      className="[&_p]:my-0"
                      staticLayout={staticLayout}
                    />
                    {/* ㉡ 글 보기에 딸린 그림 — 글 아래에 둔다. */}
                    {mapped
                      ? figures.map((url, i) =>
                          associations[i] === index + 1
                            ? mappedFigure(url, i)
                            : null,
                        )
                      : null}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
