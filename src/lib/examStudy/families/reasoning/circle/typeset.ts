/**
 * The two circle authors retain degree notation and named arcs in the
 * independently parsed text. Compose only their approved maths vocabulary
 * after role-aware romanisation. Preserve operators, signs and angle values.
 */
export function typesetCircleMath(roman: string) {
  return roman
    .replace(/\$[^$]*\$|(?:\([\d+x−±-]+\)|\d*x|\d+\/\d+|\d+)°?/g, (s) => {
      if (s.startsWith("$")) return s;
      const expr = s
        .replaceAll("°", "^{\\circ}")
        .replaceAll("−", "-")
        .replaceAll("±", "\\pm ");
      return `$${expr}$`;
    })
    .replace(/\$([=<>+−∥-])\$/g, (_, op: string) =>
      op === "∥" ? "\\parallel " : op === "−" ? "-" : op,
    );
}
