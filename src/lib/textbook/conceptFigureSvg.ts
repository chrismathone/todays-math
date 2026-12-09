import { figureSvgViewBox } from "../figure/figureSvgFrame";
import { assertSafeSvg } from "./assets";

const SVG_ROOT = /^\s*<svg\b[^>]*>/;
const SVG_TAG = /<[A-Za-z][^<>]*>/g;
const ATTRIBUTE = /\s+([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g;
const SOLID_FILL =
  /^<path\b[^>]*\sdata-region=["']solid-fill-(blue|yellow|gray|orange)["']/;
const INK = /^(?:#000(?:000)?|#111(?:111)?|black)$/i;
const WHITE = /^(?:#fff(?:f|fff(?:ff)?)?|white)$/i;
const LIGHT_NAMED_COLORS: Record<string, string> = {
  aqua: "#00ffff",
  pink: "#ffc0cb",
  yellow: "#ffff00",
};
// 초등 입체 엔진의 옆면 색(elem_advanced FACE_SIDE). 밝기 0.76 이라 문턱 아래로 떨어져
// 직육면체 옆면만 엔진의 황갈색으로 칠판 · 책에 남았다(2026-12-09 엔진 4차에서 발견).
// 문턱은 FigureSpec v2 와 같이 쓰는 값이라 내리지 않고 이 색만 받는다.
const ENGINE_SOLID_FACES = new Set(["d4c09e"]);
const THEME_FILLS = [
  "var(--tb-figure-fill)",
  "var(--tb-figure-fill-2)",
  "var(--tb-figure-fill-3)",
] as const;

// Chromium print ink heights at this scale: MathJax 3 at 16.8 engine units is
// 3.00 mm, KaTeX 3 in 10.6 pt book prose is 2.88 mm (+4.3%).
export const CONCEPT_FIGURE_MM_PER_UNIT = 0.26;
export const CONCEPT_FIGURE_WIDTH_UNITS = {
  small: 240,
  medium: 340,
  wide: 480,
};
export const CONCEPT_FIGURE_MAX_SVG_CHARS = 1024 * 1024;

function lightFill(color: string) {
  if (WHITE.test(color)) return;
  const value = color.toLowerCase();
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(
    LIGHT_NAMED_COLORS[value] ?? value,
  )?.[1];
  if (!hex) return;
  const full = hex.length <= 4 ? hex.replace(/./g, "$&$&") : hex;
  if (full.slice(6) === "00") return;
  const rgb = Number.parseInt(full.slice(0, 6), 16);
  // FigureSpec v2's REGION_MIN_LUMINANCE. The same cutoff covers light palette
  // colors from the elementary and graph renderers.
  const luminance =
    (0.2126 * (rgb >> 16) +
      0.7152 * ((rgb >> 8) & 255) +
      0.0722 * (rgb & 255)) /
    255;
  if (luminance >= 0.78 || ENGINE_SOLID_FACES.has(full.slice(0, 6))) {
    return {
      key: full.slice(6) === "ff" ? full.slice(0, 6) : full,
      luminance,
    };
  }
}

function themeFills(svg: string) {
  const fills = new Map<string, number>();
  for (const [tag] of svg.matchAll(SVG_TAG)) {
    if (SOLID_FILL.test(tag)) continue;
    for (const [, name, quoted] of tag.matchAll(ATTRIBUTE)) {
      if (name !== "fill") continue;
      const paint = lightFill(quoted!.slice(1, -1).trim());
      if (paint) fills.set(paint.key, paint.luminance);
    }
  }
  // Rank the engine's distinct paints from lightest to darkest. Keep the
  // original variable for a single shade and cap larger palettes at three.
  // Exactly two paints take the first and third shade: on the first and
  // second (18% · 30% in the book) the two things a ratio picture compares
  // read as one paint (2026-12-09, grade 6 1-4-1).
  const tiers = fills.size === 2 ? [0, 2] : [0, 1, 2];
  return new Map(
    [...fills]
      .sort(([a, aLight], [b, bLight]) => bLight - aLight || a.localeCompare(b))
      .map(([key], index) => [
        key,
        THEME_FILLS[tiers[Math.min(index, tiers.length - 1)]!]!,
      ]),
  );
}

export function isSafeConceptFigureSvg(svg: string): boolean {
  if (svg.length > CONCEPT_FIGURE_MAX_SVG_CHARS) return false;
  const root = SVG_ROOT.exec(svg)?.[0];
  if (!root || !figureSvgViewBox(root) || /url\s*\(/i.test(svg)) return false;
  try {
    assertSafeSvg(svg, { inlineFigure: true });
    return true;
  } catch {
    return false;
  }
}

/** Called on server-generated SVG at authoring time. The stored result is shared by all formats. */
const FIGURE_FONT_FALLBACK = "Batang, Nanum Myeongjo, NanumMyeongjo, serif";

export function styleConceptFigureSvg(svg: string): string {
  const root = SVG_ROOT.exec(svg)?.[0];
  const box = root && figureSvgViewBox(root);
  if (!root || !box || !isSafeConceptFigureSvg(svg))
    throw new Error("교재에 넣을 수 없는 SVG입니다.");
  const mm = (units: number) =>
    Number((units * CONCEPT_FIGURE_MM_PER_UNIT).toFixed(4));
  const sized = svg.replace(SVG_ROOT, (tag) => {
    const attributes = tag.replace(ATTRIBUTE, (attribute, name: string) =>
      name === "width" || name === "height" ? "" : attribute,
    );
    // SVG's default fill is black. graph-1 emits untypeset Korean labels as
    // <text> without fill, so the root hands down the text color instead.
    const inheritFill = /\sfill\s*=/.test(attributes)
      ? ""
      : ' fill="currentColor"';
    return attributes.replace(
      /(\/?>)$/,
      ` width="${mm(box.width)}mm" height="${mm(box.height)}mm"${inheritFill}$1`,
    );
  });
  const fillVariables = themeFills(sized);
  const styled = sized.replace(SVG_TAG, (tag) => {
    // The engine puts a canvas-sized white rect immediately inside the root.
    if (/^<rect\b[^>]*\/>$/.test(tag)) {
      const attrs = new Map(
        [...tag.matchAll(ATTRIBUTE)].map(([, name, value]) => [
          name,
          value!.slice(1, -1),
        ]),
      );
      if (
        attrs.size === 3 &&
        (attrs.get("width") === "100%" ||
          Number(attrs.get("width")) === box.width) &&
        (attrs.get("height") === "100%" ||
          Number(attrs.get("height")) === box.height) &&
        WHITE.test(attrs.get("fill") ?? "")
      )
        return "";
    }
    const emphasis = tag.includes("data-figure-emphasis")
      ? [...tag.matchAll(ATTRIBUTE)]
          .find(([, name]) => name === "data-figure-emphasis")?.[2]
          ?.slice(1, -1)
      : undefined;
    const tone =
      /\sdata-figure-tone=["'](hatch|muted|ball-light|ball-dark|paper)["']/.exec(
        tag,
      )?.[1];
    const solidFill = SOLID_FILL.exec(tag)?.[1];
    // The math label group supplies color to its currentColor glyphs.
    const emphasizedPaint =
      tag.startsWith("<path ") || tag.startsWith("<line ")
        ? "stroke"
        : tag.startsWith("<text ")
          ? "fill"
          : "color";
    return tag.replace(ATTRIBUTE, (attribute, name: string, quoted: string) => {
      // 확정 글꼴 Batang 이 없는 기계에서 serif 대체(AppleMyungjo)가 한글 글자 사이를 벌렸다 —
      // Batang 은 맨 앞 그대로 두고 나눔명조로 물러서게 한다(2026-12-09).
      if (name === "font-family")
        return /^["']\s*Batang,\s*serif\s*["']$/.test(quoted)
          ? ` font-family="${FIGURE_FONT_FALLBACK}"`
          : attribute;
      if (name !== "stroke" && name !== "fill" && name !== "color")
        return attribute;
      if (name === "fill" && solidFill)
        return ` fill="var(--tb-figure-solid-${solidFill})"`;
      if (tone === "hatch" && name === "stroke")
        return ' stroke="var(--tb-figure-hatch)"';
      if (tone === "muted" && name === emphasizedPaint)
        return ` ${name}="var(--tb-figure-muted)"`;
      // 겹쳐 그리는 입체의 면 바탕 — 칠이 반투명이라 종이색으로 가린다(쌓기나무 판, 2026-12-09).
      if (tone === "paper" && name === "fill")
        return ' fill="var(--tb-figure-halo)"';
      if ((tone === "ball-light" || tone === "ball-dark") && name === "fill")
        return ` fill="var(--tb-figure-${tone})"`;
      if (emphasis && name === emphasizedPaint)
        return ` ${name}="var(--tb-figure-emphasis${emphasis === "2" ? "-2" : ""})"`;
      const value = quoted.slice(1, -1).trim();
      if (INK.test(value)) return ` ${name}="currentColor"`;
      if (WHITE.test(value))
        return name === "stroke"
          ? ' stroke="var(--tb-figure-halo)"'
          : ` ${name}="none"`;
      if (name === "fill") {
        const paint = lightFill(value);
        const fill = paint && fillVariables.get(paint.key);
        if (fill) return ` fill="${fill}"`;
      }
      return attribute;
    });
  });
  if (styled.length > CONCEPT_FIGURE_MAX_SVG_CHARS)
    throw new Error("교재에 넣을 SVG가 너무 큽니다.");
  return styled;
}

/** IDs in inline SVG share the print page's document. Scope each local glyph reference to its placement. */
export function scopeConceptFigureSvg(
  svg: string,
  placementId: string,
  escapedAlt: string,
): string {
  const prefix = `tb-figure-${placementId.replace(/[^a-z\d-]/gi, (char) => `_${char.charCodeAt(0).toString(16)}_`)}-`;
  return svg.replace(SVG_TAG, (tag) => {
    const root = tag.startsWith("<svg");
    const scoped = tag.replace(
      ATTRIBUTE,
      (attribute, name: string, quoted: string) => {
        const value = quoted.slice(1, -1);
        if (name === "id") return ` id="${prefix}${value}"`;
        // data: 그림(PNG 에셋)은 바깥 참조가 아니다 — 안쪽 #참조만 자리 이름을 붙인다.
        if ((name === "href" || name === "xlink:href") && value.startsWith("#"))
          return ` ${name}="#${prefix}${value.slice(1)}"`;
        if (root && (name === "role" || name === "aria-label")) return "";
        return attribute;
      },
    );
    return root
      ? scoped.replace(/(\/?>)$/, ` role="img" aria-label="${escapedAlt}"$1`)
      : scoped;
  });
}
