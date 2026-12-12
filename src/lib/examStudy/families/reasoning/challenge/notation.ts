// A point stands alone in prose. Segment, angle and other names are
// fragments that can also take part in an inline mathematical expression.
export const roman = (name: string) => `\\mathrm{${name}}`;
export const point = (name: string) => `$${roman(name)}$`;
export const segment = (name: string) => `\\overline{${roman(name)}}`;
export const angle = (name: string) => `\\angle ${roman(name)}`;
