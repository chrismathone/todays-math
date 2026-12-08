import { figureSvgViewBox } from "../figure/figureSvgFrame";
import { assertSafeSvg } from "./assets";

const SVG_ROOT = /^\s*<svg\b[^>]*>/;
const ATTRIBUTE = /\s+([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g;
const INK = /^(?:#000(?:000)?|#111(?:111)?|black)$/i;
const WHITE = /^(?:#fff(?:f|fff(?:ff)?)?|white)$/i;
const LIGHT_NAMED_COLORS: Record<string, string> = {
  aqua: "#00ffff",
  pink: "#ffc0cb",
  yellow: "#ffff00",
};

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
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(
    LIGHT_NAMED_COLORS[color.toLowerCase()] ?? color,
  )?.[1];
  if (!hex) return false;
  const full = hex.length <= 4 ? hex.replace(/./g, "$&$&") : hex;
  if (full.slice(6) === "00") return false;
  const rgb = Number.parseInt(full.slice(0, 6), 16);
  // FigureSpec v2's REGION_MIN_LUMINANCE. The same cutoff covers light palette
  // colors from the elementary and graph renderers.
  return (
    (0.2126 * (rgb >> 16) +
      0.7152 * ((rgb >> 8) & 255) +
      0.0722 * (rgb & 255)) /
      255 >=
    0.78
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
  const styled = sized.replace(/<[A-Za-z][^<>]*>/g, (tag) => {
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
    return tag.replace(ATTRIBUTE, (attribute, name: string, quoted: string) => {
      if (name !== "stroke" && name !== "fill" && name !== "color")
        return attribute;
      const value = quoted.slice(1, -1).trim();
      if (INK.test(value)) return ` ${name}="currentColor"`;
      if (WHITE.test(value))
        return name === "stroke"
          ? ' stroke="var(--tb-figure-halo)"'
          : ` ${name}="none"`;
      if (name === "fill" && lightFill(value))
        return ' fill="var(--tb-figure-fill)"';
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
  return svg.replace(/<[A-Za-z][^<>]*>/g, (tag) => {
    const root = tag.startsWith("<svg");
    const scoped = tag.replace(
      ATTRIBUTE,
      (attribute, name: string, quoted: string) => {
        const value = quoted.slice(1, -1);
        if (name === "id") return ` id="${prefix}${value}"`;
        if (name === "href" || name === "xlink:href")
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
