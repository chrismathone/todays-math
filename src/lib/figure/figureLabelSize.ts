/**
 * 그림 속 **라벨 글자 크기** — 엔진 SVG 한 장이 «라벨을 몇 단위 글꼴로 그렸나»를 읽는 한 곳.
 *
 * ## 왜 생겼나 (원장님 2026-12-17)
 *
 * 교재 칸 배치 시안에서 «도형 크기 왜 다 제각각. 일치하게 해야지. 이미 도형 내부의 문자 크기부터
 * 다르잖아». 교재 렌더러는 엔진 SVG 를 폭 없이 `<img>` 로 넣어 **칸 폭(86mm)으로 늘렸다** —
 * 그림의 크기가 «칸이 얼마나 넓은가»로 정해지고, 라벨 글자는 viewBox 폭에 따라 떠다녔다
 * (같은 함정 2026-08-23 «그림 폭을 안 박으면 지면 글자가 갈린다» · 09 §4-25).
 *
 * 그래서 **그림의 인쇄 폭을 라벨 글자 크기에서 거꾸로 정한다** — 모든 그림의 라벨이 종이에서
 * 같은 크기가 되게. 이 파일은 그 셈의 입력(«이 그림의 라벨은 몇 단위인가»)만 읽는다.
 *
 * ## 무엇을 읽나
 *
 * 엔진은 라벨을 두 길로 낸다(09 §4-26):
 * - **MathJax 로 조판한 라벨** — `<g data-label … data-fs="16.800" transform="… scale(0.0168)">` 안의
 *   글리프 경로. `data-fs` 가 그 라벨의 글꼴 크기(부모 좌표계의 단위)다 — 엔진이 그릴 때 아는 값을
 *   그대로 적어 둔 것이라 다시 잴 필요가 없다.
 * - **`<text font-size>`** — 한글 라벨(TeX 글꼴에 한글이 없다)과 옛 경로.
 *
 * 조상 `<g transform="… scale(s)">` 의 축척은 곱한다(삽화 장면이 라벨째 줄여 그린 것이 있다).
 *
 * 한 그림에 크기가 여럿이면 **가장 많은 라벨의 크기**(같으면 큰 쪽)를 그 그림의 글자 크기로 본다 —
 * 눈금 숫자 스무 개와 축 이름 둘이면 눈에 들어오는 글자는 눈금 숫자다. 래스터 쪽 측정
 * (`scripts/qa/textbook-figure-size/rasterLabel.ts`)도 «가장 많은 글자 높이»를 고른다 — 두 자가
 * 같은 물음을 묻는다.
 *
 * 라벨이 하나도 없는 그림(무늬 · 수 모형 · 전개도 일부)은 `null` 이다 — «모른다»는 «작다»가 아니다
 * (QA 점검표 §1). 그 그림의 폭은 부르는 쪽이 따로 정한다.
 *
 * ⚠️ 읽기만 한다. SVG 를 고치지 않는다.
 */

/**
 * MathJax TeX 글꼴(Computer Modern)의 **대문자 높이 ÷ 글꼴 크기**. `B`·`D`·`H` 의 높이 683/1000.
 * 교과서 그림 라벨(Times 계열 명조)도 같은 꼴이라, 래스터에서 잰 대문자 높이를 이 비로 글꼴 크기로 옮긴다.
 * 엔진 SVG 의 `data-a`(MathJax 가 잰 라벨 위 높이)가 `B` 에서 정확히 `0.683 × data-fs` 다.
 */
export const MATHJAX_CAP_HEIGHT_EM = 0.683;

export interface SvgLabelSize {
  /** 그 그림을 대표하는 라벨 글꼴 크기(viewBox 사용자 단위 · 조상 축척을 곱한 값). */
  emUnits: number;
  /** 그 크기의 라벨 수. */
  count: number;
  /** 글자가 있는 라벨 전체 수. */
  total: number;
  /** 대표 크기 라벨이 MathJax 조판인가 `<text>` 인가(둘 다면 mixed). */
  kind: "mathjax" | "text" | "mixed";
}

const TAG =
  /<(\/?)([A-Za-z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|<!--[\s\S]*?-->/g;

function attr(attrs: string, name: string): string | null {
  const match = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)')`,
  ).exec(attrs);
  return match ? (match[2] ?? match[3] ?? null) : null;
}

/** 글꼴 크기 — 속성 또는 style 의 수(px 이거나 단위 없음). em · % 는 모른다(null). */
function fontSizeOf(attrs: string): number | null {
  const raw =
    attr(attrs, "font-size") ??
    /(?:^|;)\s*font-size\s*:\s*([^;]+)/.exec(attr(attrs, "style") ?? "")?.[1] ??
    null;
  if (raw === null) return null;
  const match = /^\s*([\d.]+)\s*(px)?\s*$/.exec(raw);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * transform 한 줄의 **세로 축척**(글자 높이를 바꾸는 몫). translate · rotate 는 1.
 * `scale(a)` → a · `scale(a,b)` → |b| · `matrix(a,b,c,d,e,f)` → √(c²+d²).
 */
export function transformYScale(transform: string | null): number {
  if (!transform) return 1;
  let scale = 1;
  for (const match of transform.matchAll(/(scale|matrix)\s*\(([^)]*)\)/g)) {
    const nums = match[2]!
      .split(/[\s,]+/)
      .filter((part) => part !== "")
      .map(Number);
    if (nums.some((n) => !Number.isFinite(n))) continue;
    if (match[1] === "scale") {
      if (nums.length === 1) scale *= Math.abs(nums[0]!);
      else if (nums.length >= 2) scale *= Math.abs(nums[1]!);
    } else if (nums.length === 6) {
      scale *= Math.hypot(nums[2]!, nums[3]!);
    }
  }
  return scale;
}

interface Frame {
  name: string;
  /** 이 요소 좌표계의 누적 세로 축척(자기 transform 포함). */
  scale: number;
  /** 상속되는 글꼴 크기(자기 좌표계 단위). */
  fontSize: number | null;
  inLabel: boolean;
}

/**
 * 엔진 SVG 의 대표 라벨 글꼴 크기. 라벨이 없으면 `null`.
 *
 * 빈 `<text/>`(엔진이 자리만 잡아 둔 것)는 세지 않는다. MathJax 라벨 안의 글리프 경로 ·
 * 위첨자 축척은 라벨 하나로 센다(`data-fs` 가 그 라벨의 크기다).
 */
export function svgLabelSize(svg: string): SvgLabelSize | null {
  const stack: Frame[] = [
    { name: "#root", scale: 1, fontSize: null, inLabel: false },
  ];
  const tally = new Map<
    number,
    { count: number; mathjax: number; text: number }
  >();
  let total = 0;
  const add = (em: number, kind: "mathjax" | "text") => {
    // 반올림한 값으로 센다 — 0 이 되는 크기(0.0005 미만)는 버린다. 폭 셈이 이 값으로 나눈다(0 나누기 → Infinity mm).
    const key = Math.round(em * 1000) / 1000;
    if (!Number.isFinite(key) || key <= 0) return;
    const entry = tally.get(key) ?? { count: 0, mathjax: 0, text: 0 };
    entry.count += 1;
    entry[kind] += 1;
    tally.set(key, entry);
    total += 1;
  };

  for (const match of svg.matchAll(TAG)) {
    if (match[2] === undefined) continue; // comment
    const closing = match[1] === "/";
    const name = match[2].toLowerCase();
    const attrs = match[3] ?? "";
    const selfClosing = match[4] === "/";
    if (closing) {
      const at = stack.map((frame) => frame.name).lastIndexOf(name);
      if (at > 0) stack.length = at;
      continue;
    }
    const parent = stack[stack.length - 1]!;
    const ownScale = transformYScale(attr(attrs, "transform"));
    const frame: Frame = {
      name,
      scale: parent.scale * ownScale,
      fontSize: fontSizeOf(attrs) ?? parent.fontSize,
      inLabel: parent.inLabel,
    };
    if (!parent.inLabel) {
      const dataFs = attr(attrs, "data-fs");
      if (name === "g" && attr(attrs, "data-label") !== null && dataFs) {
        // data-fs 는 부모 좌표계 단위다 — 자기 transform 의 scale 은 글리프 1000 단위 → data-fs 환산이다.
        add(Number(dataFs) * parent.scale, "mathjax");
        frame.inLabel = true;
      } else if (name === "text" && !selfClosing) {
        const end = svg.indexOf(
          "</text>",
          (match.index ?? 0) + match[0].length,
        );
        const body =
          end < 0
            ? ""
            : svg
                .slice((match.index ?? 0) + match[0].length, end)
                .replace(/<[^>]*>/g, "")
                .trim();
        if (body !== "" && frame.fontSize !== null)
          add(frame.fontSize * frame.scale, "text");
        frame.inLabel = true; // tspan 은 같은 라벨이다
      }
    }
    if (!selfClosing) stack.push(frame);
  }

  let best: {
    em: number;
    count: number;
    mathjax: number;
    text: number;
  } | null = null;
  for (const [em, entry] of tally) {
    if (
      !best ||
      entry.count > best.count ||
      (entry.count === best.count && em > best.em)
    )
      best = { em, ...entry };
  }
  if (!best) return null;
  return {
    emUnits: best.em,
    count: best.count,
    total,
    kind:
      best.mathjax > 0 && best.text > 0
        ? "mixed"
        : best.mathjax > 0
          ? "mathjax"
          : "text",
  };
}
