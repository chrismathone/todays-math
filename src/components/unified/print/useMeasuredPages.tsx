import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
} from "react";
import { columnContentWidth } from "./geometry";
import { getFontPack } from "./fontPacks";
import type { FlowInfo } from "./flowCuts";
import { measureFlowInfo } from "./flowMeasure";
import { packFlowing } from "./flowPack";
import { loadPrintFonts } from "./loadFonts";
import { packMeasured } from "./pack";
import type {
  PrintMeta,
  PrintOptions,
  PrintTemplateProps,
  ProblemReview,
} from "./types";
import s from "./WorksheetPrint.module.css";

const frame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Measure exactly the same template, body renderer, width, metadata and loaded fonts as output. */
export function useMeasuredPages(
  Template: ComponentType<PrintTemplateProps>,
  problems: ProblemReview[],
  options: PrintOptions,
  meta: PrintMeta,
  answer = false,
) {
  const host = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{
    key: string;
    contentKey: string;
    heights: number[];
    openingHeight?: number;
    /** 이어 싣기 문항의 자를 자리(그 밖의 문항 · 이어 싣기를 안 쓰면 `undefined`). */
    flows: (FlowInfo | undefined)[];
    avail: { first: number; cont: number };
    fontError: boolean;
  } | null>(null);
  const key = useMemo(
    () => JSON.stringify([problems, options, meta, answer]),
    [problems, options, meta, answer],
  );
  // Metadata changes must update existing headers immediately without unmounting
  // every sheet. Content/format changes still require a fresh set of pages.
  const contentKey = useMemo(
    () => JSON.stringify([problems, options, answer]),
    [problems, options, answer],
  );
  // 오늘 영어 «문제 이어 싣기» — 글 모드 문항만 글줄 경계로 잘라 단 · 쪽을 잇는다. 정답 쪽 · 문항 수 지정 배치는 대상이 아니다.
  // 글 모드 문항 자리를 «1» · 나머지를 «0» 으로 적은 글 — 문자열이라 내용이 같으면 효과가 다시 돌지 않는다.
  const flowSignature = useMemo(
    () =>
      !answer && options.englishFlow !== false && options.layoutMode !== "count"
        ? problems
            .map((problem) =>
              problem.variant.englishExtract?.mode === "text" ? "1" : "0",
            )
            .join("")
        : "",
    [problems, answer, options.englishFlow, options.layoutMode],
  );
  const font = getFontPack(options.fontPack);
  const fontStyle = useMemo(
    () =>
      ({
        "--paper-font-serif": font.serif,
        "--paper-font-sans":
          options.fontPack === "pretendard"
            ? `var(--font-pretendard), ${font.sans}`
            : font.sans,
      }) as CSSProperties,
    [font, options.fontPack],
  );
  const width = columnContentWidth(
    answer ? "jeongtong" : options.template,
    options.columns,
    options.marginPreset,
    answer ? "off" : options.solvingArea,
  );

  useEffect(() => {
    let cancelled = false;
    let scheduled = 0;
    let observer: ResizeObserver | undefined;
    const measure = () => {
      const root = host.current;
      // The screen measurement host is display:none in print media. Keep the
      // prepared pagination while printing instead of replacing it with zeros.
      if (cancelled || !root || !root.getClientRects().length) return;
      const items = Array.from(
        root.querySelectorAll<HTMLElement>(
          "[data-measure-items] [data-measure-idx]",
        ),
      );
      const heights = items.map((item) => item.getBoundingClientRect().height);
      const openingHeight = root
        .querySelector<HTMLElement>("[data-measure-opening] [data-measure-idx]")
        ?.getBoundingClientRect().height;
      const flows = flowSignature.includes("1")
        ? items.map((item, index) =>
            flowSignature[index] === "1" ? measureFlowInfo(item) : undefined,
          )
        : [];
      const availableHeight = (page: "first" | "cont") => {
        const body = root.querySelector<HTMLElement>(
          `[data-measure-probe="${page}"] .measure-body`,
        );
        if (!body) return 0;
        const style = getComputedStyle(body);
        // Bounding rectangles include template padding (e.g. pyeongga's 16px
        // below the questions), which is not available to question content.
        return (
          body.getBoundingClientRect().height -
          (parseFloat(style.paddingTop) || 0) -
          (parseFloat(style.paddingBottom) || 0)
        );
      };
      const first = availableHeight("first");
      const cont = availableHeight("cont");
      setMeasured((previous) => {
        const next = {
          key,
          contentKey,
          heights,
          openingHeight,
          flows,
          avail: { first, cont },
          fontError,
        };
        return previous && JSON.stringify(previous) === JSON.stringify(next)
          ? previous
          : next;
      });
    };
    let fontError = false;
    void (async () => {
      try {
        await loadPrintFonts(options.fontPack);
      } catch {
        fontError = true;
      }
      if (cancelled) return;
      const images = Array.from(host.current?.querySelectorAll("img") ?? []);
      await Promise.all(
        images.map(async (img) => {
          try {
            if (img.decode) await img.decode();
          } catch {
            /* Broken images remain visible as alt text. */
          }
        }),
      );
      await frame();
      await frame();
      if (cancelled) return;
      measure();
      if (typeof ResizeObserver !== "undefined" && host.current) {
        observer = new ResizeObserver(() => {
          cancelAnimationFrame(scheduled);
          scheduled = requestAnimationFrame(measure);
        });
        host.current
          .querySelectorAll<HTMLElement>("[data-measure-idx], .measure-body")
          .forEach((item) => observer!.observe(item));
      }
    })();
    return () => {
      cancelled = true;
      observer?.disconnect();
      cancelAnimationFrame(scheduled);
    };
  }, [key, contentKey, options.fontPack, flowSignature]);

  const ready = measured?.key === key;
  const layoutError =
    ready && (measured.avail.first < 40 || measured.avail.cont < 40);
  const pages = useMemo(
    () =>
      measured?.contentKey === contentKey && !layoutError
        ? measured.flows.some(Boolean)
          ? packFlowing(
              measured.heights,
              measured.flows,
              measured.avail,
              options,
            )
          : packMeasured(
              measured.heights,
              measured.avail,
              answer
                ? {
                    ...options,
                    template: "jeongtong",
                    layoutMode: "spacing",
                    smartSpacing: false,
                  }
                : options,
              problems.flatMap((problem, index) =>
                index > 0 &&
                problem.variant.arithmetic?.round !==
                  problems[index - 1].variant.arithmetic?.round
                  ? [index]
                  : [],
              ),
              !answer,
              measured.openingHeight === undefined
                ? undefined
                : {
                    height: measured.openingHeight,
                    descriptive: problems.map(
                      (problem) => !!problem.variant.nativeDescriptive,
                    ),
                  },
            )
        : [],
    [contentKey, layoutError, measured, options, answer, problems],
  );
  const base = {
    columns: options.columns,
    meta,
    options: answer ? { ...options, solvingArea: "off" as const } : options,
    startingNumber: 1,
    totalPages: 2,
    totalProblems: problems.length,
    round: problems[0]?.variant.arithmetic?.round,
  };
  const measureNode = (
    <div
      className={`${s.measureHost} ${s.document}`}
      ref={host}
      aria-hidden="true"
      style={fontStyle}
    >
      <div data-measure-items>
        <Template
          {...base}
          page={1}
          problems={problems}
          measure={{ columnWidthPx: width }}
        />
      </div>
      {!answer &&
        options.smartSpacing &&
        options.layoutMode === "spacing" &&
        options.columns === 2 &&
        options.template !== "pyeongga" &&
        !!problems[0]?.variant.nativeDescriptive && (
          <div data-measure-opening>
            <Template
              {...base}
              page={1}
              problems={[problems[0]]}
              columns={1}
              options={{ ...options, columns: 1, solvingArea: "off" }}
              measure={{
                columnWidthPx: columnContentWidth(
                  options.template,
                  1,
                  options.marginPreset,
                ),
              }}
            />
          </div>
        )}
      <div data-measure-probe="first">
        <Template {...base} page={1} problems={[]} />
      </div>
      <div data-measure-probe="cont">
        <Template {...base} page={2} problems={[]} />
      </div>
    </div>
  );
  return {
    pages,
    ready,
    layoutError,
    fontError: ready && measured.fontError,
    measureNode,
    fontStyle,
  };
}
