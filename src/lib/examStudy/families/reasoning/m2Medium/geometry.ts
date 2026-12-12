// Raw TeX fragments, always used inside a single pair of math delimiters.
export const point = (label: string) => `\\mathrm{${label}}`;
export const segment = (ends: string) => `\\overline{${point(ends)}}`;
export const triangle = (vertices: string) => `\\triangle ${point(vertices)}`;
export const angle = (vertices: string) => `\\angle ${point(vertices)}`;

// A # stands for up to two digits, ## for up to four. Match the full notation
// literally, including all TeX commands, delimiters, and segment endpoints.
export function sentence(...alternatives: string[]) {
  const grammar = alternatives.map((line) =>
    line
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replaceAll("##", "[1-9]\\d{0,3}")
      .replaceAll("#", "[1-9]\\d?"),
  );
  return new RegExp(`(${grammar.join("|")})`);
}
